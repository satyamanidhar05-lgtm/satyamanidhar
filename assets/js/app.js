/* Portfolio app — you should not need to edit this file.
   Photos come from the `photos` folder, text from the `content` folder. */
(() => {
  'use strict';

  const $ = (s, r = document) => r.querySelector(s);
  const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const EASE = 'cubic-bezier(.22,1,.36,1)';
  const SLIDE = 420;   // ms, photo-to-photo slide in the full-screen viewer

  function h(tag, attrs, ...kids) {
    const n = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs || {})) {
      if (v == null || v === false) continue;
      if (k === 'class') n.className = v;
      else if (k === 'text') n.textContent = v;
      else if (k.startsWith('on')) n.addEventListener(k.slice(2), v);
      else n.setAttribute(k, v === true ? '' : v);
    }
    for (const k of kids.flat()) if (k != null) n.append(k.nodeType ? k : document.createTextNode(k));
    return n;
  }

  const srcset = p => p.srcs.map(([w, u]) => `${u} ${w}w`).join(', ');
  const biggest = p => p.srcs[p.srcs.length - 1][1];
  const mid = p => (p.srcs[1] || p.srcs[0])[1];
  const allOf = s => [...s.photos, ...s.children.flatMap(c => c.photos)];
  const cover = s => (s.cover || s.photos[0] || s.children[0].photos[0]);
  const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;

  /** resolves when an image is decoded and can be painted without a stutter (never waits more than 4s) */
  const ready = img => Promise.race([img.decode ? img.decode().catch(() => {}) : null, new Promise(r => setTimeout(r, 4000))]);

  /** an <img> that fades in once loaded */
  function fadeImg(p, { sizes, eager, alt } = {}) {
    const img = h('img', { srcset: srcset(p), sizes: sizes || '100vw', src: mid(p), alt: alt ?? p.title ?? '',
      width: p.w, height: p.h, decoding: 'async', loading: eager ? 'eager' : 'lazy' });
    const done = () => img.classList.add('loaded');
    if (img.complete && img.naturalWidth) done(); else img.addEventListener('load', done, { once: true });
    img.addEventListener('error', done, { once: true });
    return img;
  }

  let DATA, view, hdr, cleanups = [];
  const onCleanup = fn => cleanups.push(fn);

  /* ---------------------------------------------------------------- addresses */
  // every page has a clean address (…/travel/ladakh); ROOT is the folder the site lives in
  const baseEl = document.querySelector('base');
  baseEl.href = baseEl.href; // pin it, so it does not move when the address changes
  const ROOT = new URL(baseEl.href).pathname;
  const url = path => ROOT + path;
  // links shared before the addresses changed (…/#/travel) still work
  const fromOld = () => location.hash.startsWith('#/') && (history.replaceState(null, '', url(location.hash.slice(2))), true);
  fromOld();

  /* ---------------------------------------------------------------- boot */
  fetch('manifest.json', { cache: 'no-cache' })
    .then(r => r.json())
    .then(d => { DATA = d; init(); })
    .catch(() => { $('#view').innerHTML = '<p class="empty">The site is still being built. Please refresh in a minute.</p>'; });

  function init() {
    view = $('#view'); hdr = $('#hdr');
    const S = DATA.settings;
    buildHeader(); buildFooter();
    const first = $('#navlist');
    first.querySelectorAll('li').forEach((li, i) => li.style.setProperty('--i', i));

    $('#burger').addEventListener('click', () => toggleMenu());
    addEventListener('popstate', () => { fromOld(); navigate(); });
    document.addEventListener('click', onLink);
    addEventListener('keydown', e => { if (e.key === 'Escape') toggleMenu(false); });

    // header: transparent on top of home, solid elsewhere; hides when scrolling down
    let lastY = scrollY;
    const onScroll = () => {
      const y = scrollY;
      const home = isHome();
      hdr.classList.toggle('solid', !home || y > 40);
      hdr.classList.toggle('hide', y > lastY + 6 && y > 500 && !document.body.classList.contains('menu') && !LB.isOpen());
      if (y < lastY - 6 || y < 500) hdr.classList.remove('hide');
      lastY = y;
      heroParallax(y);
    };
    addEventListener('scroll', onScroll, { passive: true });
    window.__onScroll = onScroll;

    let rz; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => resizers.forEach(f => f()), 150); });

    navigate(true);
  }

  const resizers = new Set();
  const isHome = () => !parts().length;
  const parts = () => location.pathname.slice(ROOT.length).split('/').filter(x => x && x !== 'index.html').map(decodeURIComponent);

  // moving between our own pages swaps the content without reloading
  function onLink(e) {
    const a = e.target.closest('a');
    if (!a || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || a.target) return;
    const href = a.getAttribute('href');
    if (href.startsWith('#')) { e.preventDefault(); $(href)?.focus(); return; }
    if (a.origin !== location.origin || !a.pathname.startsWith(ROOT)) return;
    e.preventDefault();
    if (a.pathname !== location.pathname) history.pushState(null, '', a.pathname);
    navigate();
  }

  function toggleMenu(force) {
    const on = force ?? !document.body.classList.contains('menu');
    document.body.classList.toggle('menu', on);
    document.body.classList.toggle('locked', on);
    $('#burger').setAttribute('aria-expanded', on);
  }

  /* ---------------------------------------------------------------- header / footer */
  function buildHeader() {
    const S = DATA.settings;
    const brand = $('#brand');
    if (DATA.logo) brand.append(h('img', { src: DATA.logo, alt: S.name }));
    else brand.textContent = S.name;

    const ul = $('#navlist');
    const li = (label, href, kids) => h('li', { class: kids ? 'has-sub' : '' }, h('a', { class: 'top', href, 'data-nav': href }, label), kids);
    ul.append(li('Home', ROOT));
    DATA.sections.filter(s => s.menu !== false).forEach(s => {
      let sub = null;
      if (s.children.length) {
        const cols = s.children.length > 14 ? 3 : s.children.length > 6 ? 2 : 1;
        sub = [
          h('button', { class: 'chev', 'aria-label': `Show ${s.name} pages`, onclick: e => e.currentTarget.parentElement.classList.toggle('open') }, '⌄'),
          h('div', { class: 'sub', style: `--cols:${cols}` },
            s.children.map(c => h('a', { href: url(`${s.slug}/${c.slug}`), 'data-nav': url(`${s.slug}/${c.slug}`) }, c.name)))
        ];
      }
      ul.append(li(s.name, url(s.slug), sub));
    });
    ul.append(li('About', url('about')), li('Contact', url('contact')));
    ul.addEventListener('click', e => { if (e.target.closest('a')) toggleMenu(false); });
  }

  function buildFooter() {
    const S = DATA.settings, f = $('#ftr');
    const links = socials().map(([l, u]) => h('a', { href: u, target: '_blank', rel: 'noopener' }, l));
    f.append(h('span', {}, S.footer_text || `© ${new Date().getFullYear()} ${S.name}. All rights reserved.`),
      h('nav', { 'aria-label': 'Social' }, links));
  }

  function socials() {
    const S = DATA.settings, out = [];
    [['Instagram', 'instagram'], ['X', 'x'], ['YouTube', 'youtube'], ['LinkedIn', 'linkedin'], ['Facebook', 'facebook'], ['Website', 'website']]
      .forEach(([l, k]) => { if (S[k]) out.push([l, S[k]]); });
    return out;
  }

  /* ---------------------------------------------------------------- router */
  let current = null, first = true;
  function navigate(initial) {
    const key = location.pathname;
    if (!initial && key === current) return;
    current = key;
    LB.close(true);
    const swap = () => {
      cleanups.splice(0).forEach(f => f());
      resizers.clear();
      const { node, title } = resolve();
      view.replaceChildren(node);
      document.title = title;
      scrollTo({ top: 0, behavior: 'instant' });
      view.classList.remove('leave');
      view.classList.add('enter');
      setTimeout(() => view.classList.remove('enter'), 800);
      markActive(); reveal(); window.__onScroll && window.__onScroll();
      if (!first) view.focus({ preventScroll: true });
      first = false;
    };
    if (initial || REDUCED) swap();
    else { view.classList.add('leave'); setTimeout(swap, 220); }
  }

  function markActive() {
    const p = parts();
    const cur = url(p.join('/'));
    document.querySelectorAll('[data-nav]').forEach(a => {
      const href = a.getAttribute('data-nav');
      const topMatch = a.classList.contains('top') && (href === cur || (p.length && cur.startsWith(href + '/')) );
      a.classList.toggle('active', href === cur || topMatch);
    });
  }

  function resolve() {
    const S = DATA.settings, p = parts(), name = S.name;
    if (!p.length) return { node: homeView(), title: S.tagline ? `${name} | ${S.tagline}` : name };
    if (p[0] === 'about') return { node: aboutView(), title: `About | ${name}` };
    if (p[0] === 'contact') return { node: contactView(), title: `Contact | ${name}` };
    const sec = DATA.sections.find(s => s.slug === p[0]);
    if (sec && p[1]) {
      const ch = sec.children.find(c => c.slug === p[1]);
      if (ch) return { node: galleryView(ch.name, ch.photos, { parent: sec }), title: `${ch.name} | ${name}` };
    }
    if (sec) return { node: sectionView(sec), title: `${sec.name} | ${name}` };
    return { node: h('p', { class: 'empty' }, 'Page not found. ', h('a', { href: ROOT, style: 'text-decoration:underline' }, 'Back home')), title: name };
  }

  /* ---------------------------------------------------------------- reveal */
  let io;
  function reveal() {
    io && io.disconnect();
    const els = [...document.querySelectorAll('.reveal')];
    if (REDUCED || !('IntersectionObserver' in window)) { els.forEach(e => e.classList.add('in')); return; }
    io = new IntersectionObserver(entries => entries.forEach(en => {
      if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); }
    }), { rootMargin: '0px 0px -6% 0px', threshold: 0.05 });
    els.forEach(e => io.observe(e));
  }

  /* ---------------------------------------------------------------- views */
  function homeView() {
    const S = DATA.settings;
    const slides = DATA.home.length ? DATA.home
      : DATA.sections.flatMap(allOf).slice(0, 6);
    const root = h('div', {});
    if (slides.length) root.append(hero(slides));
    else root.append(h('div', { class: 'banner' }, h('h1', { text: S.name }), h('p', { text: S.tagline })));

    const work = h('section', { class: 'wrap', id: 'work' },
      h('p', { class: 'eyebrow reveal', text: 'Portfolio' }),
      h('h2', { class: 'h2 reveal', text: 'Explore the work' }),
      h('div', { class: 'cards one-row' }, DATA.sections.filter(s => !s.children.length).map((s, i) => card(url(s.slug), s.name, allOf(s).length, cover(s), i)))
    );
    root.append(work);

    // featured: the photos listed in content/featured.txt, otherwise round-robin across all galleries
    const pools = DATA.sections.map(allOf).filter(a => a.length);
    const feat = [...(DATA.featured || [])];
    if (!feat.length) for (let i = 0; feat.length < 12 && pools.some(p => i < p.length); i++) pools.forEach(p => { if (p[i] && feat.length < 12) feat.push(p[i]); });
    if (feat.length) {
      root.append(h('section', { class: 'wrap', style: 'padding-top:0' },
        h('p', { class: 'eyebrow reveal', text: 'Selected frames' }),
        h('h2', { class: 'h2 reveal', text: 'Featured' }),
        masonry(feat)));
    }
    return root;
  }

  function card(href, title, count, photo, i) {
    const c = h('a', { class: 'card reveal', href, style: `--d:${(i % 3) * 0.08}s; background-image:url(${photo.lqip})` },
      fadeImg(photo, { sizes: '(max-width:700px) 100vw, 33vw', alt: title }),
      h('div', { class: 'meta' }, h('h3', { text: title }), h('small', { text: plural(count, 'photo') })));
    return c;
  }

  /* hero slideshow */
  let heroEl = null, heroShift = 0;
  function hero(slides) {
    const S = DATA.settings;
    const dur = Math.max(3, parseFloat(S.slideshow_seconds) || 6);
    const wrap = h('section', { class: 'hero', 'aria-roledescription': 'carousel', 'aria-label': 'Featured photos' });
    wrap.style.setProperty('--dur', dur + 's');
    const slideEls = slides.map((p, i) => {
      const d = h('div', { class: 'slide', style: `background-image:url(${p.lqip})`, 'aria-hidden': i ? 'true' : 'false' });
      d._p = p; return d;
    });
    wrap.append(...slideEls);
    const dots = slides.map((_, i) => h('button', { class: 'dot', 'aria-label': `Photo ${i + 1}`, onclick: () => go(i, true) }));
    wrap.append(
      h('div', { class: 'hero-text' }, h('h1', { text: S.name }), S.tagline ? h('p', { text: S.tagline }) : null,
        h('a', { class: 'btn', href: '#work', onclick: e => { e.preventDefault(); $('#work').scrollIntoView({ behavior: 'smooth' }); } }, 'View the work')),
      slides.length > 1 ? h('button', { class: 'arrow prev', 'aria-label': 'Previous', onclick: () => go(i - 1, true) }, '‹') : null,
      slides.length > 1 ? h('button', { class: 'arrow next', 'aria-label': 'Next', onclick: () => go(i + 1, true) }, '›') : null,
      slides.length > 1 ? h('div', { class: 'dots' }, dots) : null,
      h('span', { class: 'scroll-cue', 'aria-hidden': 'true' }));

    let i = 0, shown = -1, turn = 0, timer = null;
    const load = k => {
      const s = slideEls[(k + slides.length) % slides.length];
      if (!s.querySelector('img')) s.append(fadeImg(s._p, { sizes: '100vw', eager: true, alt: '' }));
      return s.querySelector('img');
    };
    function show() {
      // the previous photo stays fully visible underneath while the new one fades in over it
      if (i !== shown) slideEls.forEach((s, k) => {
        s.classList.toggle('prev', k === shown);
        s.classList.toggle('on', k === i);
        s.setAttribute('aria-hidden', k === i ? 'false' : 'true');
      });
      shown = i;
      dots.forEach((d, k) => { d.classList.remove('on'); if (k === i) { void d.offsetWidth; d.classList.add('on'); } });
      clearTimeout(timer);
      if (slides.length > 1 && !REDUCED) timer = setTimeout(() => go(i + 1), dur * 1000);
    }
    function go(n) {
      i = (n + slides.length) % slides.length;
      clearTimeout(timer);
      const t = ++turn, img = load(i);
      load(i + 1); load(i - 1);
      if (shown < 0) show();
      else ready(img).then(() => { if (t === turn && wrap.isConnected) show(); });
    }
    go(0);
    wrap.addEventListener('keydown', e => { if (e.key === 'ArrowRight') go(i + 1, true); if (e.key === 'ArrowLeft') go(i - 1, true); });

    // swipe
    let sx = null, sy = 0;
    wrap.addEventListener('touchstart', e => { sx = e.touches[0].clientX; sy = e.touches[0].clientY; }, { passive: true });
    wrap.addEventListener('touchend', e => {
      if (sx == null) return;
      const dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy;
      if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) go(i + (dx < 0 ? 1 : -1), true);
      sx = null;
    }, { passive: true });

    // pause when tab hidden
    const vis = () => { if (document.hidden) clearTimeout(timer); else go(i); };
    document.addEventListener('visibilitychange', vis);
    onCleanup(() => { clearTimeout(timer); document.removeEventListener('visibilitychange', vis); heroEl = null; });
    heroEl = wrap;
    return wrap;
  }
  function heroParallax(y) {
    if (!heroEl || REDUCED) return;
    const hh = heroEl.offsetHeight;
    if (y > hh) return;
    const t = heroEl.querySelector('.hero-text');
    if (t) { t.style.transform = `translateY(${y * -0.18}px)`; t.style.opacity = Math.max(0, 1 - y / (hh * 0.7)); }
  }

  /* gallery pages */
  function sectionView(s) {
    const root = h('div', {});
    const total = allOf(s).length;
    root.append(h('div', { class: 'banner' }, h('h1', { text: s.name }), h('p', { text: plural(total, 'photo') })));
    root.append(...introBlock(s));
    const gal = h('div', { class: 'gal' });
    if (s.children.length) gal.append(h('div', { class: 'cards wide' }, s.children.map((c, i) => card(url(`${s.slug}/${c.slug}`), c.name, c.photos.length, c.photos[0], i))));
    if (s.photos.length) gal.append(masonry(s.photos));
    root.append(gal); return root;
  }

  function galleryView(title, photos, { parent } = {}) {
    const root = h('div', {});
    root.append(h('div', { class: 'banner' },
      parent ? h('a', { class: 'crumb', href: url(parent.slug) }, `← ${parent.name}`) : null,
      h('h1', { text: title }), h('p', { text: plural(photos.length, 'photo') })));
    root.append(h('div', { class: 'gal' }, masonry(photos)));
    return root;
  }

  function introBlock(s) {
    const S = DATA.settings, out = [];
    const isPrints = s.slug === 'prints';
    if (s.intro.length || (isPrints && S.prints_url)) {
      out.push(h('div', { class: 'intro reveal' }, s.intro.map(t => h('p', { text: t })),
        isPrints && S.prints_url ? h('a', { class: 'btn', href: S.prints_url, target: '_blank', rel: 'noopener' }, S.prints_button || 'Buy prints') : null));
    }
    return out;
  }

  /* masonry */
  function masonry(photos) {
    const wrap = h('div', { class: 'masonry' });
    const tiles = photos.map((p, i) => {
      const t = h('button', { class: 'tile reveal', 'aria-label': p.title ? `Open ${p.title}` : `Open photo ${i + 1}`,
        style: `aspect-ratio:${p.w}/${p.h}; background-image:url(${p.lqip})`, onclick: () => LB.open(photos, i) },
        fadeImg(p, { sizes: '33vw' }), p.title ? h('span', { class: 'cap', text: p.title }) : null);
      return { t, p, img: t.firstChild };
    });
    let cols = 0;
    const count = () => { const w = innerWidth; return w < 560 ? 1 : w < 960 ? 2 : w < 1500 ? 3 : 4; };
    function layout() {
      const n = count(); if (n === cols) return; cols = n;
      wrap.replaceChildren();
      const cs = Array.from({ length: n }, () => { const c = h('div', { class: 'mcol' }); wrap.append(c); return { c, h: 0 }; });
      tiles.forEach(({ t, p, img }, i) => {
        let m = cs[0]; for (const c of cs) if (c.h < m.h - 0.001) m = c;
        m.c.append(t); m.h += p.h / p.w;
        t.style.setProperty('--d', ((i % n) * 0.09) + 's');
        img.sizes = n === 1 ? '100vw' : `${Math.round(100 / n)}vw`;
      });
      if (io) wrap.querySelectorAll('.reveal:not(.in)').forEach(e => { io.unobserve(e); io.observe(e); });
    }
    layout(); resizers.add(layout);
    return wrap;
  }

  /* about / contact */
  function aboutView() {
    const S = DATA.settings, A = DATA.about;
    const txt = h('div', { class: 'txt' }, A.paragraphs.length ? A.paragraphs.map(t => h('p', { text: t }))
      : h('p', { text: 'Add your story in content/about.txt.' }));
    const col = h('div', { class: 'reveal' }, h('h1', { text: S.about_heading || 'About' }), txt);
    if (A.features.length) col.append(h('div', { class: 'feat' }, h('p', { class: 'eyebrow', text: 'Clients & Features' }),
      h('ul', {}, A.features.map(f => h('li', {}, f.url ? h('a', { href: f.url, target: '_blank', rel: 'noopener' }, f.label) : f.label)))));
    const root = h('div', { class: 'about' + (A.image ? '' : ' solo') });
    if (A.image) root.append(h('div', { class: 'pic reveal', style: `background-image:url(${A.image.lqip})` }, fadeImg(A.image, { sizes: '(max-width:820px) 100vw, 42vw', alt: S.name })));
    root.append(col); return root;
  }

  function contactView() {
    const S = DATA.settings;
    const root = h('div', { class: 'contact' }, h('h1', { class: 'reveal', text: S.contact_heading || 'Get in touch' }));
    if (S.contact_text) root.append(h('p', { class: 'lead reveal', text: S.contact_text }));
    if (S.email) {
      root.append(h('div', { class: 'reveal' }, h('a', { class: 'mail', href: `mailto:${S.email}` }, S.email)));
    }
    const soc = socials();
    if (soc.length) root.append(h('ul', { class: 'social reveal' }, soc.map(([l, u]) => h('li', {}, h('a', { href: u, target: '_blank', rel: 'noopener' }, l)))));
    if (S.email) {
      const f = h('form', { class: 'form reveal' },
        h('label', {}, 'Your name', h('input', { name: 'n', required: true, autocomplete: 'name' })),
        h('label', {}, 'Your email', h('input', { name: 'e', type: 'email', required: true, autocomplete: 'email' })),
        h('label', {}, 'Message', h('textarea', { name: 'm', required: true })),
        h('button', { class: 'btn', type: 'submit' }, 'Send message'));
      f.addEventListener('submit', e => {
        e.preventDefault();
        const d = new FormData(f);
        location.href = `mailto:${S.email}?subject=${encodeURIComponent('Message from ' + d.get('n'))}&body=${encodeURIComponent(d.get('m') + '\n\n— ' + d.get('n') + ' (' + d.get('e') + ')')}`;
      });
      root.append(f);
    }
    return root;
  }

  /* ---------------------------------------------------------------- lightbox */
  const LB = (() => {
    const box = $('#lb'), stage = $('#lbStage'), tEl = $('#lbTitle'), cEl = $('#lbCount');
    let list = [], idx = 0, open = false, zoomed = false, lastFocus = null;

    const picture = p => h('img', { class: 'lb-img', alt: p.title || '', draggable: 'false',
      sizes: '100vw', srcset: srcset(p), src: mid(p) });
    let turn = 0;

    // full-size photos fetched and decoded ahead of time, so the next one is ready before it is asked for
    const cache = new Map();
    function full(p) {
      let e = cache.get(p);
      if (e) return e;
      const img = picture(p);
      e = { img, done: false };
      e.promise = (img.decode ? img.decode() : ready(img)).then(() => { e.done = true; }, () => { cache.delete(p); });
      cache.set(p, e);
      if (cache.size > 12) cache.delete(cache.keys().next().value);
      return e;
    }
    /** the ready full photo, or else the small version at once, sharpened when the full one arrives */
    function frame(p, t) {
      const e = full(p);
      if (e.done) return e.img;
      const img = h('img', { class: 'lb-img', alt: p.title || '', draggable: 'false', src: p.srcs[0][1] });
      e.promise.then(() => { if (t === turn && e.done) { img.sizes = '100vw'; img.srcset = srcset(p); } });
      return img;
    }

    function show(i, dir = 0, from = 0) {
      idx = (i + list.length) % list.length;
      const p = list[idx], t = ++turn;
      zoom(false);
      const img = frame(p, t);
      tEl.textContent = p.title || ''; cEl.textContent = `${idx + 1} / ${list.length}`;
      const place = () => {
        if (t !== turn) return;
        const w = stage.clientWidth;
        stage.querySelectorAll('.lb-img').forEach(old => {
          if (old === img) return;   // a cached photo that is still on screen
          if (old.classList.contains('out')) return old.remove();
          old.classList.add('out');
          if (!dir || REDUCED) return old.remove();
          old.style.transition = 'none'; old.style.transform = '';
          old.animate([{ transform: `translateX(${from}px)` }, { transform: `translateX(${-dir * w}px)` }],
            { duration: SLIDE, easing: EASE, fill: 'forwards' });
          setTimeout(() => { if (old.classList.contains('out')) old.remove(); }, SLIDE);
        });
        // a cached photo may still carry the slide-away it left with last time: clear it
        img.className = 'lb-img'; img.removeAttribute('style');
        if (dir) img.classList.add('loaded');
        stage.append(img);
        img.getAnimations().forEach(a => a.cancel());   // only visible once the photo is back on the page
        if (dir && !REDUCED) img.animate([{ transform: `translateX(${dir * w + from}px)` }, { transform: 'none' }], { duration: SLIDE, easing: EASE });
        else requestAnimationFrame(() => requestAnimationFrame(() => img.classList.add('loaded')));
        // fetch the neighbours in the same size the screen will ask for
        [1, -1, 2, 3].forEach(k => full(list[(idx + k + list.length) % list.length]));
      };
      ready(img).then(place);
    }
    function zoom(on, ev) {
      const img = stage.querySelector('.lb-img:not(.out)');
      zoomed = on; box.classList.toggle('zoomed', on);
      if (!img) return;
      if (on) {
        // swap to the biggest file for crisp zoom
        if (img.getAttribute('src') !== biggest(list[idx])) img.src = biggest(list[idx]);
        if (ev) { const r = img.getBoundingClientRect(); img.style.transformOrigin = `${((ev.clientX - r.left) / r.width) * 100}% ${((ev.clientY - r.top) / r.height) * 100}%`; }
      }
      img.classList.toggle('zoom', on);
    }
    const api = {
      isOpen: () => open,
      open(photos, i) {
        list = photos; open = true; lastFocus = document.activeElement;
        box.hidden = false; document.body.classList.add('locked');
        stage.replaceChildren(); show(i);
        requestAnimationFrame(() => box.classList.add('show'));
        $('#lbClose').focus({ preventScroll: true });
      },
      close(now) {
        if (!open) return; open = false;
        turn++; box.classList.remove('show'); zoom(false);
        if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
        const fin = () => { box.hidden = true; stage.replaceChildren(); };
        if (now || REDUCED) fin(); else setTimeout(fin, 400);
        if (!document.body.classList.contains('menu')) document.body.classList.remove('locked');
        lastFocus && lastFocus.focus && lastFocus.focus({ preventScroll: true });
      },
      next(from) { if (open) show(idx + 1, 1, from); },
      prev(from) { if (open) show(idx - 1, -1, from); },
    };

    $('#lbClose').addEventListener('click', () => api.close());
    $('#lbNext').addEventListener('click', () => api.next());
    $('#lbPrev').addEventListener('click', () => api.prev());
    $('#lbFs').addEventListener('click', () => {
      if (document.fullscreenElement) document.exitFullscreen(); else box.requestFullscreen && box.requestFullscreen().catch(() => {});
    });
    addEventListener('keydown', e => {
      if (!open) return;
      if (e.key === 'Escape') api.close();
      else if (e.key === 'ArrowRight') api.next();
      else if (e.key === 'ArrowLeft') api.prev();
      else if (e.key === 'Tab') { e.preventDefault(); $('#lbClose').focus(); }
    });

    // pointer: click = zoom toggle / close on backdrop, drag/swipe = navigate or dismiss
    let sx = 0, sy = 0, dx = 0, dy = 0, down = false, lastTap = 0, moved = false;
    let t0 = 0;
    const settle = img => { if (img) { img.style.transition = ''; img.style.transform = ''; } };
    stage.addEventListener('pointerdown', e => { down = true; moved = false; sx = e.clientX; sy = e.clientY; dx = dy = 0; t0 = e.timeStamp; });
    stage.addEventListener('pointermove', e => {
      if (zoomed && e.pointerType === 'mouse') {
        const img = stage.querySelector('.lb-img:not(.out)'); if (!img) return;
        const r = stage.getBoundingClientRect();
        img.style.transformOrigin = `${(e.clientX - r.left) / r.width * 100}% ${(e.clientY - r.top) / r.height * 100}%`;
        return;
      }
      if (!down || zoomed) return;
      dx = e.clientX - sx; dy = e.clientY - sy;
      if (Math.abs(dx) > 8 || Math.abs(dy) > 8) moved = true;
      const img = stage.querySelector('.lb-img:not(.out)');
      // the photo follows the finger: sideways to change photo, down to close
      if (img && moved) { img.style.transition = 'none'; img.style.transform = Math.abs(dx) > Math.abs(dy) ? `translateX(${dx}px)` : `translateY(${Math.max(0, dy) * .6}px)`; }
    });
    const end = e => {
      if (!down) return; down = false;
      const img = stage.querySelector('.lb-img:not(.out)');
      const flick = Math.abs(dx) > 25 && Math.abs(dx) / Math.max(1, e.timeStamp - t0) > .4;
      if (!zoomed && (Math.abs(dx) > 60 || flick) && Math.abs(dx) > Math.abs(dy)) { dx < 0 ? api.next(dx) : api.prev(dx); return; }
      settle(img);
      if (zoomed) { if (e.target.classList && e.target.classList.contains('lb-img')) zoom(false); else api.close(); return; }
      if (dy > 110) { api.close(); return; }
      if (!moved) {
        const onImg = e.target.classList && e.target.classList.contains('lb-img');
        if (!onImg) { api.close(); return; }
        const now = Date.now();
        if (e.pointerType === 'touch') { if (now - lastTap < 320) zoom(true, e); lastTap = now; }
        else zoom(true, e);
      }
    };
    stage.addEventListener('pointerup', end);
    stage.addEventListener('pointercancel', () => { down = false; settle(stage.querySelector('.lb-img:not(.out)')); });
    return api;
  })();

  // discourage saving or copying photos: no right-click / long-press menu, no dragging images out
  document.addEventListener('contextmenu', e => e.preventDefault());
  document.addEventListener('dragstart', e => e.preventDefault());
})();
