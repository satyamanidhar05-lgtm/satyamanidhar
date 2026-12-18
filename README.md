# Your Photography Website: Beginner's Guide

You never need to write code. Everything is done by **dragging photos into folders** and **editing a few text files**, all inside your web browser on github.com.

---

## Part 1. What is GitHub? (2-minute version)

- **GitHub** is a free website that stores folders of files online. Think "Google Drive for websites".
- A **repository** (people say "repo") is just *one project folder* stored on GitHub. Yours holds this website.
- **GitHub Pages** is a free GitHub feature that turns your repo into a real website with a public link.
- A **commit** is what GitHub calls "save". Whenever you add or change files, you press a green **Commit** button.
- Every time you commit, GitHub automatically rebuilds your website (about 1 to 3 minutes). You don't have to do anything else.

---

## Part 2. One-time setup (about 15 minutes)

### Step 1. Create a GitHub account
1. Go to **github.com** and click **Sign up**.
2. Pick a username. It becomes part of your website address, e.g. `janedoe` gives `janedoe.github.io`. Choose something professional.
3. Verify your email.

### Step 2. Create your repository
1. Click the **+** at the top right, then **New repository**.
2. **Repository name:** type `yourusername.github.io` (replace `yourusername` with your exact username). This gives you the cleanest link: `https://yourusername.github.io`.
   *(Or use any name, e.g. `portfolio`. Then your link will be `yourusername.github.io/portfolio`.)*
3. Choose **Public**.
4. Click **Create repository**.

### Step 3. Upload this website
1. On the new empty repository page, click **uploading an existing file**.
2. Open the website folder on your computer. **Select everything inside it** (not the folder itself) and drag it into the browser. This includes `index.html`, `build.py`, and the folders `assets`, `content`, `logo`, `photos` and `.github`.
   - **Important:** the `.github` folder is hidden on a Mac. In Finder press **Cmd + Shift + .** (full stop) to show hidden files. On Windows, tick **View → Hidden items**. Without it, the site will not publish.
   - If the browser skips the hidden folder, see "Fix: the site doesn't publish" at the bottom.
3. Wait for the upload bar to finish, scroll down and click the green **Commit changes**.

### Step 4. Turn on the website
1. In your repository click **Settings** (top row), then **Pages** (left menu).
2. Under **Build and deployment → Source**, choose **GitHub Actions**.
3. Click the **Actions** tab at the top. You'll see "Publish website" running (yellow dot). When it turns **green** (1 to 3 minutes) your site is live.
4. Go back to **Settings → Pages**. Your website link is shown at the top. **Copy it. That's the link for your résumé and LinkedIn.**

---

## Part 3. Everyday tasks

After any change, wait 1 to 3 minutes and refresh your website (hard refresh: Cmd/Ctrl + Shift + R). You can watch progress on the **Actions** tab.

### Add photos to an existing gallery
1. Open your repo on github.com. Click `photos`, then the gallery folder, e.g. `Landscape`.
2. Click **Add file → Upload files**.
3. Drag your photos in, then click **Commit changes**. Done.

### Create a new gallery (a new menu item)
1. Open the `photos` folder, then **Add file → Create new file**.
2. In the name box type the gallery name, then a slash, then any file name: `Wildlife/readme.txt`. The slash creates the folder.
3. Commit. Then open the new `Wildlife` folder and upload photos as above.
4. Your menu now shows **Wildlife**. You can delete `readme.txt` later (folders with no photos are hidden).

### Create a dropdown (like Travel → Iceland, Kenya...)
Make folders *inside* a gallery folder: `photos/Travel/Iceland`, `photos/Travel/Japan`. Each inner folder becomes a page in the dropdown, and the Travel page shows them as cover cards. New country? Just create `photos/Travel/Peru/` with photos.

### Choose the order and the captions
- **Photo order:** photos appear in file-name order. Start names with numbers: `01-sunrise.jpg`, `02-glacier.jpg`.
- **Photo caption:** the file name *is* the caption. `03-northern-lights.jpg` shows "Northern lights". Camera names like `IMG_1234.jpg` show no caption.
- **Menu order:** also by folder name. Rename a folder `1-Aerial`, `2-Landscape` to force an order (the numbers are hidden on the site).

### Home page slideshow
Photos in `photos/Home` are the big full-screen slideshow. Put your 5 to 10 best here.

### Your portrait on the About page
Put one photo in `photos/About`.

### Change your name, bio, email, social links
1. Open the `content` folder, then click `settings.txt`.
2. Click the **pencil icon** (top right of the file) to edit.
3. Change the text *after the colon*: `name: Jane Doe`, `email: jane@gmail.com` and so on. Leave a setting empty to hide it.
4. Click **Commit changes**, then **Commit changes** again in the box.

Same for the other text files in `content`:
| File | What it controls |
|---|---|
| `settings.txt` | Name, tagline, email, Instagram/X/LinkedIn, slideshow speed |
| `about.txt` | Your About-page story (blank line between paragraphs) |
| `features.txt` | "Clients & Features" list. Format: `Name | https://link` |
| `intro/Prints.txt` | Intro text for a gallery named exactly like the file (optional) |

### Your logo
Open the `logo` folder, delete `logo.svg` (click it, then the **...** menu, then **Delete file**), and upload your own logo (PNG, SVG or JPG; a transparent white-on-dark PNG looks best, about 400px wide). It also becomes the browser-tab icon. If you have no logo, delete the file and your name is shown as text.

### Prints / shop
Create a folder `photos/Prints` with the photos you sell. In `settings.txt` set `prints_url:` to your shop link. A "Buy prints" button appears on that page.

### Delete a photo
Open the photo in `photos/...`, click the **...** menu, then **Delete file**, then Commit.

### Remove the sample photos
The pictures that come with the site are placeholders. Delete them (open a file, **...**, **Delete file**) once you've added yours, or just upload yours into the same folders and delete the samples later.

---

## Part 4. Good to know

- **Photo size:** export JPEGs about **2500 to 4000 px on the long edge**, under **25 MB each**. GitHub's browser upload rejects files over 25 MB and limits each upload to 100 files, so upload in batches.
- **Your originals stay private-ish:** the website only publishes shrunken, web-optimised copies. Visitors can't download your full-resolution files from the site, though your repo itself is public. For full-resolution originals you want to keep fully private, don't upload them here.
- **Don't want strangers to copy your photos?** Nothing online is copy-proof. A faint watermark on photos before upload is the usual answer.
- **Link preview on LinkedIn:** when you paste your link, LinkedIn shows your name, tagline and first slideshow photo. If an old preview sticks, paste your link into LinkedIn's Post Inspector to refresh.
- **Custom domain** (e.g. `janedoe.com`): buy a domain, then in **Settings → Pages → Custom domain** type it and follow GitHub's instructions. Ask me and I'll walk you through it.

## Fix: the site doesn't publish
- **Actions tab shows nothing / no "Publish website":** the hidden `.github` folder wasn't uploaded. In your repo click **Add file → Create new file**, type `.github/workflows/deploy.yml` as the name, paste in the contents of that file from your computer, then Commit.
- **Red cross on Actions:** click the failed run, then the red step, to read the error. Usually it's a photo that is corrupted or the **Settings → Pages → Source** isn't set to *GitHub Actions*.
- **Site is blank or says "still being built":** wait 2 minutes and hard-refresh.

---

## For the curious: how it works
`build.py` (run automatically by GitHub) reads the `photos` and `content` folders, makes three sizes of every photo, and writes the finished site. `assets/css/style.css` controls colours and fonts (the `:root` block at the top). `assets/js/app.js` holds the interactions: fading slideshow, masonry galleries, fullscreen viewer with swipe/zoom, mobile menu.

Preview on your own computer (optional, needs Python): `pip install pillow`, then `python3 build.py`, then `python3 -m http.server -d _site` and open http://localhost:8000.
