#!/usr/bin/env python3
"""
Builds the website into the `_site` folder.

You normally NEVER run this yourself: GitHub runs it automatically every time
you add or change files (see .github/workflows/deploy.yml).

What it does
  1. Looks inside the `photos` folder. Every folder becomes a page/menu item.
  2. Makes small, fast versions of every photo (your originals are not published).
  3. Reads your text from the `content` folder.
  4. Writes everything the website needs into `_site`.

To preview on your own computer:   python3 build.py   then   python3 -m http.server -d _site
(needs:  pip install pillow)
"""
import base64
import hashlib
import io
import json
import re
import shutil
import sys
from pathlib import Path

try:
    from PIL import Image, ImageOps
except ImportError:
    sys.exit("Pillow is missing. Run:  pip install pillow")

Image.MAX_IMAGE_PIXELS = None  # allow very large panoramas

ROOT = Path(__file__).resolve().parent
PHOTOS = ROOT / "photos"
CONTENT = ROOT / "content"
LOGO_DIR = ROOT / "logo"
OUT = ROOT / "_site"
OUT_PHOTOS = OUT / "photos"

IMG_EXT = {".jpg", ".jpeg", ".png", ".webp", ".tif", ".tiff"}
WIDTHS = [640, 1280, 2200]          # sizes made for every photo
SPECIAL = {"home", "about"}         # folders that are not menu items
CAMERA_NAME = re.compile(r"^(img|dsc|dscf|dji|gopr|pxl|_mg|p)[-_ ]?\d+", re.I)


# ---------- helpers -------------------------------------------------------
def natural_key(s):
    return [int(t) if t.isdigit() else t.lower() for t in re.split(r"(\d+)", s)]


def pretty(name, title=False):
    """'01-northern-lights' -> 'Northern lights'  (leading numbers = sort order)."""
    s = re.sub(r"^\s*\d+\s*[-_. ]+\s*", "", name)
    if not s:
        s = name
    s = re.sub(r"[-_]+", " ", s)
    s = re.sub(r"\s+", " ", s).strip()
    if s.islower():
        s = s.title() if title else s[:1].upper() + s[1:]
    return s


def slugify(name):
    s = re.sub(r"[^a-z0-9]+", "-", pretty(name).lower()).strip("-")
    return s or "item"


def images_in(folder):
    return sorted(
        (p for p in folder.iterdir()
         if p.is_file() and p.suffix.lower() in IMG_EXT and not p.name.startswith(".")),
        key=lambda p: natural_key(p.name),
    )


def subdirs_in(folder):
    return sorted(
        (p for p in folder.iterdir() if p.is_dir() and not p.name.startswith(".")),
        key=lambda p: natural_key(p.name),
    )


def read_text(path):
    try:
        return path.read_text(encoding="utf-8").strip()
    except FileNotFoundError:
        return ""


# ---------- image processing ---------------------------------------------
used_files = set()


def process_photo(path):
    key = hashlib.md5(str(path.relative_to(PHOTOS)).encode()).hexdigest()[:10]
    base = f"{slugify(path.stem)[:40]}-{key}"
    sidecar = OUT_PHOTOS / f"{base}.json"
    used_files.add(sidecar.name)

    if sidecar.exists() and sidecar.stat().st_mtime >= path.stat().st_mtime:
        info = json.loads(sidecar.read_text())
        for _, p in info["srcs"]:
            used_files.add(Path(p).name)
    else:
        with Image.open(path) as im:
            im = ImageOps.exif_transpose(im)
            if im.mode not in ("RGB", "L"):
                if "A" in im.getbands():
                    bg = Image.new("RGB", im.size, (0, 0, 0))
                    bg.paste(im.convert("RGBA"), mask=im.convert("RGBA").split()[3])
                    im = bg
                else:
                    im = im.convert("RGB")
            elif im.mode == "L":
                im = im.convert("RGB")
            w, h = im.size
            srcs = []
            widths = [t for t in WIDTHS if t < w] + [w if w <= WIDTHS[-1] else WIDTHS[-1]]
            for tw in dict.fromkeys(widths):
                th = round(h * tw / w)
                small = im if tw == w else im.resize((tw, th), Image.LANCZOS)
                fname = f"{base}-{tw}.webp"
                small.save(OUT_PHOTOS / fname, "WEBP", quality=82, method=4)
                srcs.append([tw, f"photos/{fname}"])
                used_files.add(fname)
            tiny = im.resize((24, max(1, round(24 * h / w))), Image.LANCZOS)
            buf = io.BytesIO()
            tiny.save(buf, "WEBP", quality=45)
            lqip = "data:image/webp;base64," + base64.b64encode(buf.getvalue()).decode()
            info = {"w": w, "h": h, "srcs": srcs, "lqip": lqip}
            sidecar.write_text(json.dumps(info))

    caption = "" if CAMERA_NAME.match(path.stem) else pretty(path.stem)
    return {"title": caption, **info}


by_path = {}                         # "Travel/Ladakh/IMG_001.jpg" -> photo


def photos_of(folder):
    out = []
    for p in images_in(folder):
        try:
            out.append(process_photo(p))
            by_path[p.relative_to(PHOTOS).as_posix().lower()] = out[-1]
        except Exception as e:  # a broken file should not break the whole site
            print(f"  ! skipped {p.relative_to(ROOT)}: {e}")
    return out


# ---------- content -------------------------------------------------------
def parse_settings():
    s = {
        "name": "Your Name", "tagline": "Travel & Landscape Photographer",
        "description": "", "email": "", "instagram": "", "x": "", "youtube": "",
        "linkedin": "", "facebook": "", "website": "",
        "slideshow_seconds": "6", "prints_url": "", "prints_button": "Buy prints",
        "about_heading": "About", "contact_heading": "Get in touch",
        "contact_text": "", "footer_text": "",
        "cards_only": "", "ignore_folders": "", "covers": "",
    }
    for line in read_text(CONTENT / "settings.txt").splitlines():
        line = line.strip()
        if not line or line.startswith("#") or ":" not in line:
            continue
        k, v = line.split(":", 1)
        s[k.strip().lower()] = v.strip()
    return s


def paragraphs(text):
    return [re.sub(r"\s*\n\s*", " ", p).strip() for p in re.split(r"\n\s*\n", text) if p.strip()]


def featured_photos():
    """Photos listed in content/featured.txt (missing ones are reported and left out)."""
    out = []
    for line in read_text(CONTENT / "featured.txt").splitlines():
        line = line.strip()
        if not line or line.startswith("#"):
            continue
        if line.lower() in by_path:
            out.append(by_path[line.lower()])
        else:
            print(f"  ! featured.txt: no photo called {line}")
    return out


def parse_features():
    items = []
    for line in read_text(CONTENT / "features.txt").splitlines():
        line = line.strip()
        if not line or line.startswith("#"):
            continue
        label, _, url = line.partition("|")
        items.append({"label": label.strip(), "url": url.strip()})
    return items


# ---------- build ---------------------------------------------------------
def main():
    OUT.mkdir(exist_ok=True)
    OUT_PHOTOS.mkdir(exist_ok=True)
    if not PHOTOS.exists():
        sys.exit("No `photos` folder found.")

    settings = parse_settings()
    names = lambda key: {pretty(n).lower() for n in re.split(r"[,;]", settings.get(key, "")) if n.strip()}
    cards_only, ignored = names("cards_only"), names("ignore_folders")
    slugs = set()

    def unique(slug):
        base, n = slug, 2
        while slug in slugs or slug in {"about", "contact", "home", "index", "404"}:
            slug, n = f"{base}-{n}", n + 1
        slugs.add(slug)
        return slug

    home, about_image, sections = [], None, []

    for folder in subdirs_in(PHOTOS):
        low = pretty(folder.name).lower()
        if low in ignored:
            continue
        if low == "home":
            print("Home slideshow ...")
            home = photos_of(folder)
            continue
        if low == "about":
            imgs = photos_of(folder)
            about_image = imgs[0] if imgs else None
            continue
        print(f"Section: {pretty(folder.name, True)} ...")
        children = []
        for sub in subdirs_in(folder):
            ph = photos_of(sub)
            if ph:
                children.append({"name": pretty(sub.name, True), "slug": unique(slugify(sub.name)),
                                 "photos": ph})
        own = photos_of(folder)
        if not own and not children:
            continue
        intro = paragraphs(read_text(CONTENT / "intro" / f"{folder.name}.txt")
                           or read_text(CONTENT / "intro" / f"{pretty(folder.name)}.txt"))
        sections.append({"name": pretty(folder.name, True), "slug": unique(slugify(folder.name)),
                         "photos": own, "children": children, "intro": intro,
                         "menu": low not in cards_only})

    # "covers: Aerial/IMG_020.jpg" picks the card picture for that folder (default: its first photo)
    for entry in re.split(r"[,;]", settings.get("covers", "")):
        path = entry.strip().lower()
        if not path:
            continue
        name = pretty(path.split("/")[0]).lower()
        section = next((s for s in sections if s["name"].lower() == name), None)
        if section and path in by_path:
            section["cover"] = by_path[path]
        else:
            print(f"  ! covers: no photo called {entry.strip()}")

    sections.sort(key=lambda s: not s["menu"])   # menu sections (Travel) first, card-only ones after

    # remove files of photos that were deleted
    for f in OUT_PHOTOS.iterdir():
        if f.name not in used_files:
            f.unlink()

    # logo
    logo = ""
    if LOGO_DIR.exists():
        cands = [p for p in sorted(LOGO_DIR.iterdir())
                 if p.suffix.lower() in IMG_EXT | {".svg", ".ico"} and not p.name.startswith(".")]
        if cands:
            for old in OUT.glob("logo.*"):
                old.unlink()
            logo = "logo" + cands[0].suffix.lower()
            shutil.copy(cands[0], OUT / logo)

    # static files
    shutil.rmtree(OUT / "assets", ignore_errors=True)
    shutil.copytree(ROOT / "assets", OUT / "assets")
    if (ROOT / "CNAME").exists():
        shutil.copy(ROOT / "CNAME", OUT / "CNAME")

    # social image for link previews (LinkedIn etc.)
    og = ""
    pool = home or [p for s in sections for p in s["photos"]] or \
        [p for s in sections for c in s["children"] for p in c["photos"]]
    if pool:
        og = pool[0]["srcs"][-1][1]

    manifest = {
        "settings": settings,
        "logo": logo,
        "home": home,
        "about": {"paragraphs": paragraphs(read_text(CONTENT / "about.txt")),
                  "image": about_image, "features": parse_features()},
        "sections": sections,
        "featured": featured_photos(),
    }
    (OUT / "manifest.json").write_text(json.dumps(manifest, ensure_ascii=False), encoding="utf-8")

    html = (ROOT / "index.html").read_text(encoding="utf-8")
    title = f'{settings["name"]} | {settings["tagline"]}' if settings["tagline"] else settings["name"]
    desc = settings["description"] or settings["tagline"] or settings["name"]
    esc = lambda t: t.replace("&", "&amp;").replace('"', "&quot;").replace("<", "&lt;")
    for k, v in {"TITLE": title, "DESCRIPTION": desc, "OGIMAGE": og, "ICON": logo, "NAME": settings["name"]}.items():
        html = html.replace("{{" + k + "}}", esc(v))

    # one file per page, so addresses like /travel/ladakh open directly (no "#")
    pages = ["index", "about", "contact"]
    for s in sections:
        pages += [s["slug"]] + [f'{s["slug"]}/{c["slug"]}' for c in s["children"]]
    for page in pages:
        path = OUT / f"{page}.html"
        path.parent.mkdir(exist_ok=True)
        path.write_text(html.replace("{{BASE}}", "../" * page.count("/") or "./"), encoding="utf-8")
    shutil.copy(ROOT / "assets" / "404.html", OUT / "404.html")

    n = len(home) + sum(len(s["photos"]) + sum(len(c["photos"]) for c in s["children"]) for s in sections)
    print(f"Done: {len(sections)} sections, {n} photos -> {OUT}")


if __name__ == "__main__":
    main()
