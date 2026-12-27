/* Page transitions: the engine (a/vt.css holds the motion). Loaded in each page's head so its listeners are in
   place before the first render.

   Shared pieces are carried, never crossfaded. Every page lists its slots under shared keys:
     h-renders / h-gallery / h-projects  a section heading and its page's counterpart (same text, same style)
     t-<piece>                           a tile; previews and walls share one proportional pattern, so same crop
     cov-<slug>                          a project's cover picture (the card shows the same file)
     ttl-, kick-, tag-<slug>             a project's title, kicker and tagline (same text, style and line breaks)
     sw-sky, sw-word, sw-c-<card>        an app's sky, name and cards, in its place on Home and Projects and on its own page
   The leaving page names its slots that matter for the destination and records them (text, line count, decoded
   image, the preview's soft edge); the arriving page names its own slots only where the key, text and line count
   match. Slots left without a partner leave with the page. Only the new capture of a pair is drawn (vt.css).

   Two rules keep every transition smooth on any machine:
   - Motion the main thread cannot stop: everything that moves animates transform and opacity only (carried pieces keep
     their final size and are scaled from their old box), so the compositor runs it whatever the page is doing.
   - A quiet arriving page: from its reveal until its transition is over and the page is idle, it starts no heavy work
     (the glass's GPU set-up, the B's turn frames, video loops, sharper pictures). window.__quiet(fn) runs fn then;
     window.__busy() says whether a transition is still under way.
   Also: html.vt on the arriving page while it reveals (its hover styles wait); transition types per navigation;
   "See all" lands with the wall where the preview was; ?vtslow=5 to review in slow motion. */
(() => {
  let done; window.__vtDone = new Promise((r) => { done = r; });
  const html = document.documentElement;
  // the app with a page of its own, once it may be named (scripts/build_site.py leaves out what is between the marks until then)
  let APP = /^$/;  APP = /\/projects\/semwise\/$/; 
  // ── the quiet gate: heavy work waits until the page has been revealed and any transition into it is over ──
  // busy from the start only on a page that arrives from another page of the site (it may come with a transition);
  // a page opened directly is quiet at once
  let busy = !!document.prerendering || (() => { try { const f = navigation.activation && navigation.activation.from; return !!f && new URL(f.url).origin === location.origin; } catch (e) { return false; } })();
  const quietQ = [];
  window.__busy = () => busy;
  window.__quiet = (fn) => { if (!busy) fn(); else quietQ.push(fn); };
  const release = () => {
    busy = false; dispatchEvent(new Event('vt:quiet'));
    quietQ.splice(0).forEach((fn) => { try { fn(); } catch (e) { console.error(e); } });
  };
  const idle = (fn) => (window.requestIdleCallback ? requestIdleCallback(fn, { timeout: 400 }) : setTimeout(fn, 120));
  // ?perf: heavy work that starts is logged, and flagged if it lands inside a transition (it must not)
  window.__heavy = (what) => { if (window.__plog) window.__plog(`  start: ${what}${busy && !document.prerendering ? ' DURING TRANSITION' : ''}`); };
  // Arriving from another page of the site: the first frame waits until the pieces a transition needs are parsed (the
  // home page whole, a full page's first 36 tiles), so the transition finds them laid out. Only then: a fresh visit
  // paints as soon as it can.
  try {
    const f = window.navigation && navigation.activation && navigation.activation.from;
    const id = APP.test(location.pathname) ? 'page-end' : /\/(renders|gallery)\/$/.test(location.pathname) ? 'wall-head' : /^\/(index\.html)?$/.test(location.pathname) ? 'page-end' : '';
    if (id && f && new URL(f.url).origin === location.origin) {
      const l = document.createElement('link'); l.rel = 'expect'; l.href = '#' + id; l.setAttribute('blocking', 'render'); document.head.appendChild(l);
    }
  } catch (e) { /* a plain first paint */ }
  // the hero's intro (a/hero.js ends it about 2.8 s after its first draw, or at once when there is none): heavy
  // follow-up work (loops, the B's turn frames) waits for it, so nothing competes with the first impression
  let introEnd; window.__introDone = new Promise((r) => { introEnd = r; }); window.__introEnd = () => introEnd();
  setTimeout(() => introEnd(), 6000);
  document.addEventListener('DOMContentLoaded', () => { if (!document.getElementById('glass')) introEnd(); });

  // ── ?perf: a recorder for real machines. Add ?perf to any URL: every page change (did its transition run, or why
  // not), every stutter with its cause, and the machine's details are kept for the tab; a/perf.js shows them with a
  // Copy button. Nothing of this runs without the flag. ──
  let PERF = false;
  try { if (/[?&]perf\b/.test(location.search)) sessionStorage.setItem('perf', '1'); PERF = sessionStorage.getItem('perf') === '1'; } catch (e) { /* no storage */ }
  // (a page prepared unseen has its own copy of sessionStorage, dropped when it is shown: its lines wait in memory)
  const held = [];
  const plog = window.__plog = (msg) => { if (!PERF) return; if (document.prerendering) { held.push([Date.now(), msg + ' (prepared unseen)']); return; } try {
    const a = JSON.parse(sessionStorage.getItem('perf-log') || '[]'); a.push(...held.splice(0), [Date.now(), msg]); sessionStorage.setItem('perf-log', JSON.stringify(a.slice(-500))); } catch (e) {} };
  document.addEventListener('prerenderingchange', () => { if (held.length) plog('page shown'); });
  if (PERF) {
    const ps = document.createElement('script'); ps.src = new URL('perf.js', document.currentScript.src).href; ps.async = true; document.head.appendChild(ps);
    const path = (u) => { try { return new URL(u, location.href).pathname; } catch (e) { return '?'; } };
    addEventListener('pageswap', (e) => plog(`swap ${location.pathname} -> ${e.activation && e.activation.entry ? path(e.activation.entry.url) : '?'} (${e.activation ? e.activation.navigationType : 'no activation'}) transition: ${e.viewTransition ? 'yes' : 'NONE'}`));
    addEventListener('pagereveal', (e) => {
      const nv = performance.getEntriesByType('navigation')[0] || {}, act = window.navigation && navigation.activation;
      let since = ''; try { const t = +sessionStorage.getItem('perf-nav'); if (t) since = `, click to reveal ${Date.now() - t} ms`; sessionStorage.removeItem('perf-nav'); } catch (er) {}
      plog(`reveal ${location.pathname} (${act ? act.navigationType : '?'}${act && act.from ? ' from ' + path(act.from.url) : ''}) prerendered: ${nv.activationStart > 0}, delivery: ${nv.deliveryType || 'network'}, ${nv.transferSize | 0} B, transition: ${e.viewTransition ? 'yes' : 'NONE'}${since}`);
      if (!e.viewTransition) return;
      const t0 = performance.now(); let last = 0, worst = 0, frames = 0, on = true;
      const tick = (t) => { if (!on) return; if (last) worst = Math.max(worst, t - last); last = t; frames++; requestAnimationFrame(tick); };
      e.viewTransition.ready.then(() => { plog('  transition ran'); requestAnimationFrame(tick); }, (er) => plog(`  transition SKIPPED: ${er && er.name}: ${er && er.message}`));
      e.viewTransition.finished.then(() => { on = false; const ms = performance.now() - t0;
        if (frames) plog(`  done in ${Math.round(ms)} ms: ${Math.round(frames / (ms / 1000))} fps, worst frame ${Math.round(worst)} ms (${[...e.viewTransition.types].join(' ')})`); });
    });
  }
  // Pages are prepared before the click: hovering a link to another page of the site (or pressing on it) has Chrome
  // prerender it, so a transition starts on a page that is already loaded, laid out and painted. Not with Save-Data.
  try {
    if (HTMLScriptElement.supports && HTMLScriptElement.supports('speculationrules') && !(navigator.connection && navigator.connection.saveData)) {
      const sr = document.createElement('script'); sr.type = 'speculationrules';
      const site = { and: [{ href_matches: '/*' }, { not: { href_matches: '/a/*' } }, { not: { href_matches: '*.*' } }, { not: { selector_matches: '[target=_blank], .m, [download]' } }] };
      // on hover (or press): fetched and prerendered. Nothing is fetched ahead without a hover: a click waits for a
      // fetch of its page already under way, and one started with the page's own pictures and loops could be slow to
      // answer (a first click once waited seconds on one)
      sr.textContent = JSON.stringify({
        prefetch: [{ where: site, eagerness: 'moderate' }],
        prerender: [{ where: site, eagerness: 'moderate' }] });
      document.head.appendChild(sr);
      // Chrome prepares each link once per set of rules: back on this page from the cache (See all, Back, See all
      // again), the set is renewed, or the second visit would arrive unprepared
      let cur = sr;
      addEventListener('pageshow', (e) => { if (!e.persisted) return; const n = document.createElement('script'); n.type = 'speculationrules'; n.textContent = cur.textContent; cur.remove(); setTimeout(() => { document.head.appendChild(n); cur = n; }, 100); });   // (removed, then added again a moment later: Chrome sees the set change)
    }
  } catch (e) { /* no prerendering */ }
  // Where the browser doesn't prerender (other browsers, Chrome's limits, Save-Data aside): on hover or press, the
  // destination's first pictures are fetched and decoded, so they are in the cache when its page draws and nothing
  // loads in the middle of the transition.
  // (Not in a browser that prerenders: the page itself is being prepared, pictures and all, and a second set of the
  // same requests would only compete with it, and be cut off half-way by the click.)
  const warmed = new Set(), prerenders = !!(HTMLScriptElement.supports && HTMLScriptElement.supports('speculationrules'));
  function warm(a) {
    if (!a || prerenders || a.target === '_blank' || a.hasAttribute('download') || (navigator.connection && navigator.connection.saveData)) return;
    let u; try { u = new URL(a.href, location.href); } catch (e) { return; }
    if (u.origin !== location.origin || /^\/a\//.test(u.pathname) || /\.[a-z0-9]{2,5}$/i.test(u.pathname) || u.pathname === location.pathname || warmed.has(u.pathname)) return;
    warmed.add(u.pathname);
    fetch(u.pathname, { credentials: 'same-origin' }).then((r) => (r.ok ? r.text() : '')).then((t) => {
      if (!t) return;
      const d = new DOMParser().parseFromString(t, 'text/html'), abs = (v) => v.split(',').map((p) => { const [s, ...w] = p.trim().split(/\s+/); return [new URL(s, u).href, ...w].join(' '); }).join(', ');
      [...d.querySelectorAll('main img')].filter((im) => im.getAttribute('loading') !== 'lazy').slice(0, 18).forEach((s) => {
        const im = new Image(), pic = s.parentElement && s.parentElement.tagName === 'PICTURE' ? document.createElement('picture') : null;
        if (pic) s.parentElement.querySelectorAll('source').forEach((so) => { const n = document.createElement('source');
          ['type', 'media', 'sizes'].forEach((k) => so.hasAttribute(k) && n.setAttribute(k, so.getAttribute(k))); if (so.getAttribute('srcset')) n.srcset = abs(so.getAttribute('srcset')); pic.appendChild(n); });
        if (s.getAttribute('sizes')) im.sizes = s.getAttribute('sizes');
        if (s.getAttribute('srcset')) im.srcset = abs(s.getAttribute('srcset'));
        if (pic) pic.appendChild(im);
        im.src = new URL(s.getAttribute('src') || '', u).href; im.decode().catch(() => {});
      });
    }).catch(() => {});
  }
  let hov = 0;
  const target = (e) => e.target && e.target.closest && e.target.closest('a[href]');
  addEventListener('pointerover', (e) => { const a = target(e); clearTimeout(hov); if (a) hov = setTimeout(() => warm(a), 70); }, { passive: true });
  addEventListener('pointerdown', (e) => warm(target(e)), { passive: true });
  addEventListener('focusin', (e) => warm(target(e)));

  // A page that takes a moment: a hairline in the accent grows along the top the moment a navigation starts (shown only
  // after 120 ms, so a prerendered page that is there at once never flashes it). It belongs to the old page and leaves
  // with it.
  let bar = null, barT = 0;
  const loading = () => {
    if (!document.body) return;
    if (!bar) { bar = document.createElement('div'); bar.className = 'vt-load'; bar.setAttribute('aria-hidden', 'true'); }
    bar.classList.remove('on'); document.body.appendChild(bar); void bar.offsetWidth; bar.classList.add('on');
    if (PERF) try { sessionStorage.setItem('perf-nav', String(Date.now())); } catch (e) {}
    clearTimeout(barT); barT = setTimeout(() => bar.classList.remove('on'), 15000);   // the navigation never happened
  };
  const stop = () => { if (bar) bar.classList.remove('on'); };
  if (window.navigation && navigation.addEventListener) {
    navigation.addEventListener('navigate', (e) => {
      if (e.hashChange || e.downloadRequest || (e.destination && e.destination.sameDocument) || e.canIntercept === false && e.navigationType !== 'traverse') return;
      let u; try { u = new URL(e.destination.url); } catch (er) { return; }
      if (u.origin === location.origin && !/\.[a-z0-9]{2,5}$/i.test(u.pathname)) loading();
    });
  } else addEventListener('click', (e) => {
    const a = target(e); if (!a || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || a.target === '_blank' || a.hasAttribute('download')) return;
    let u; try { u = new URL(a.href, location.href); } catch (er) { return; }
    if (u.origin === location.origin && !(u.pathname === location.pathname && u.hash) && !/\.[a-z0-9]{2,5}$/i.test(u.pathname)) loading();
  });
  addEventListener('pageshow', stop);

  // Machines drawing without the GPU (no graphics driver, or acceleration off: a/hero.js finds out from the WebGL
  // renderer and keeps it in localStorage), and any visit where a transition ran far below 20 frames a second: pages
  // change at once, which is quicker and steadier than any animation there
  const plain = () => { try { return localStorage.getItem('gfx') === 'soft' || sessionStorage.getItem('vt-plain') === '1'; } catch (e) { return false; } };

  if (!('onpagereveal' in window) || matchMedia('(prefers-reduced-motion: reduce)').matches) {
    done(); release(); return; }   // no transitions here: nothing to wait for
  // a page prepared unseen (prerendered for the next click): its layout is brought up to date while it waits, so the
  // reveal reads positions without laying the page out on the first frame
  if (document.prerendering) addEventListener('load', () => idle(() => { void document.documentElement.offsetHeight; }));
  try {
    const q = new URLSearchParams(location.search).get('vtslow');
    if (q) sessionStorage.setItem('vtslow', q);
    const k = +sessionStorage.getItem('vtslow') || 1; if (k !== 1) html.style.setProperty('--vtk', k);
  } catch (e) { /* storage blocked: normal speed */ }

  const page = (u) => {
    const p = new URL(u, location.href).pathname.replace(/index\.html$/, '');
    if (APP.test(p)) return { k: 'app' };
    const m = p.match(/\/projects\/([^/]+)\/$/); if (m) return { k: 'proj', s: m[1] };
    if (/\/projects\/$/.test(p)) return { k: 'projects' };
    if (/\/renders\/$/.test(p)) return { k: 'renders' };
    if (/\/gallery\/$/.test(p)) return { k: 'gallery' };
    return { k: 'home' };
  };
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const seen = (el) => { if (!el) return false; const r = el.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight && r.width > 0 && r.height > 0; };
  const near = (el) => { const r = el.getBoundingClientRect(); return r.width > 0 && r.bottom > -innerHeight * .5 && r.top < innerHeight * 1.5; };
  const tileKey = (t) => 't-' + (t.dataset.full || '').split('/').pop().replace(/[^a-z0-9-]/gi, '-');
  const slugOf = (a) => ((a.getAttribute('href') || '').match(/projects\/([^/]+)\/$/) || [])[1];
  const isText = (k) => /^(h-|ttl-|kick-|tag-)/.test(k);
  const norm = (s) => s.replace(/\s+/g, ' ').trim();
  const lines = (el) => { const r = document.createRange(); r.selectNodeContents(el); return new Set([...r.getClientRects()].map((x) => Math.round(x.top))).size; };
  const ST = 'vt-pairs';

  // every slot this page has: key -> element
  function slots(here) {
    const S = new Map(), add = (k, el) => { if (el && k) S.set(k, el); };
    if (here.k === 'home') {
      add('h-projects', $('#work .h-t')); add('h-renders', $('#art .h-t')); add('h-gallery', $('#gallery .h-t'));
      $$('#art .m, #gallery .m').forEach((t) => add(tileKey(t), t));
    }
    if (here.k === 'renders' || here.k === 'gallery') {
      add('h-' + here.k, $('.hero .intro h1 .vt-t'));
      $$('main .wall .m').forEach((t) => add(tileKey(t), t));
    }
    if (here.k === 'projects') add('h-projects', $('.p-hero h1 .vt-t'));
    if (here.k === 'home' || here.k === 'projects') {
      $$('a.cs').forEach((a) => { const s = slugOf(a); if (!s) return;
        add('cov-' + s, $('img.cv', a)); add('ttl-' + s, $('h3 .vt-t', a)); add('kick-' + s, $('.mono .vt-t', a)); add('tag-' + s, $('.tg .vt-t', a)); });
      $$('.cs-rest a').forEach((a) => { const s = slugOf(a); if (s && !S.has('ttl-' + s)) add('ttl-' + s, $('strong .vt-t', a) || $('strong', a)); });
    }
    if (here.k === 'proj') {
      add('cov-' + here.s, $('.p-cover .m')); add('ttl-' + here.s, $('.p-hero h1 .vt-t'));
      add('kick-' + here.s, $('.p-kick .vt-t')); add('tag-' + here.s, $('.p-tag .vt-t'));
      $$('.p-nx').forEach((a) => { const s = slugOf(a); if (s) add('ttl-' + s, $('strong .vt-t', a) || $('strong', a)); });
    }
    return S;
  }
  // which of the leaving page's slots can have a partner on the destination
  function relevant(key, here, there) {
    if (key === 'h-renders') return there.k === 'renders' || there.k === 'home';
    if (key === 'h-gallery') return there.k === 'gallery' || there.k === 'home';
    if (key === 'h-projects') return there.k === 'projects' || there.k === 'home';
    if (key.startsWith('t-')) return (here.k === 'home' && (there.k === 'renders' || there.k === 'gallery')) || ((here.k === 'renders' || here.k === 'gallery') && there.k === 'home');
    const s = key.replace(/^(cov|ttl|kick|tag)-/, '');
    if (there.k === 'proj') return s === there.s && (here.k !== 'proj' || key.startsWith('ttl-'));
    if (here.k === 'proj') return s === here.s && (there.k === 'home' || there.k === 'projects');
    return false;
  }
  const MAXT = () => (innerWidth < 760 ? 8 : 15);   // tiles carried at most
  // The home preview's soft bottom edge (a/media.css: a mask on the grid, opaque until --fade from the bottom, .18 at
  // 46 px, clear at the bottom). A carried tile's capture would not wear it (it belongs to the grid), so for the
  // transition it is drawn as a veil of the page's own colour over the tiles instead (the same picture over a plain
  // background), and the veil comes and goes by its opacity alone (vt.css): lifting as the tiles leave the preview,
  // settling as they land in it.
  const veils = [];
  // The home previews' soft lower edge (a mask on the grid) during a transition: the grid's mask is cut into one piece
  // per tile (the same gradient, at the same place on screen, so nothing changes to the eye), and each tile carries its
  // piece as it moves: a tile's picture is captured with its own edge and loses it as it hands over to the other page's
  // picture. (A shade drawn over the grid instead stayed where the grid was and darkened the pieces flying through it.)
  function veil(g, mode) {
    const F = parseFloat(getComputedStyle(g.parentElement).getPropertyValue('--fade')) || 200;
    const gb = g.getBoundingClientRect(), H = gb.height;
    const tiles = [...g.querySelectorAll(':scope > .m, :scope > * > .m')].filter((t) => !t.hidden);
    for (const t of tiles) {
      const b = t.getBoundingClientRect(), top = b.top - gb.top;
      if (top + b.height <= H - F) continue;                          // above the edge: untouched
      const m = `linear-gradient(180deg, #000 ${(H - F - top).toFixed(1)}px, rgba(0,0,0,.18) ${(H - 46 - top).toFixed(1)}px, transparent ${(H - top).toFixed(1)}px)`;
      t.style.webkitMaskImage = t.style.maskImage = m;
      veils.push(t);
    }
    veils.push(g); g.style.webkitMaskImage = g.style.maskImage = 'none';
  }

  const named = [];
  let dyn = null;
  const css = (rule) => { if (!dyn) { dyn = document.createElement('style'); document.head.appendChild(dyn); } dyn.textContent += rule + '\n'; };
  const name = (el, k) => {
    el.style.viewTransitionName = k;
    el.style.viewTransitionClass = 'vt-c' + (k.startsWith('t-') ? ' vt-tile' : '');
    named.push(el);
  };
  const clear = () => {
    named.splice(0).forEach((el) => { el.style.viewTransitionName = ''; el.style.viewTransitionClass = ''; });
    veils.splice(0).forEach((el) => { el.style.webkitMaskImage = el.style.maskImage = ''; });
    if (dyn) { dyn.remove(); dyn = null; }
    ['--vt-ox', '--vt-oy'].forEach((v) => html.style.removeProperty(v));
  };
  const imgOf = (el) => (el.tagName === 'IMG' ? el : el.querySelector('img'));

  // Loops carried to the other page: the frame on screen is shown there while it moves, and the loop resumes from it.
  // On press the loops are paused and their frames encoded off the main thread, ready before the click lands;
  // without a press (Back, keyboard) one small frame is taken at the swap, the cheapest that still matches.
  const pre = new Map();
  const crop = (v, t, max) => {
    const r = t.getBoundingClientRect(), cw = Math.max(16, Math.min(max, Math.round(r.width * Math.min(devicePixelRatio || 1, 1.5)))), ch = Math.max(16, Math.round(cw * r.height / r.width));
    const vw = v.videoWidth, vh = v.videoHeight, sc = Math.max(cw / vw, ch / vh), sw = cw / sc, sh = ch / sc;
    return { sx: (vw - sw) / 2, sy: (vh - sh) / 2, sw, sh, cw, ch };
  };
  const live = (t) => { const v = t.querySelector('video'); return v && v.classList.contains('on') && v.readyState >= 2 && v.videoWidth && seen(t) ? v : null; };
  function grab(t) {
    const v = live(t); if (!v || pre.has(t) || !window.createImageBitmap || !window.OffscreenCanvas) return;
    const c = crop(v, t, 1200), at = v.currentTime; pre.set(t, null);
    createImageBitmap(v, c.sx, c.sy, c.sw, c.sh, { resizeWidth: c.cw, resizeHeight: c.ch, resizeQuality: 'medium' })
      .then((bm) => { const oc = new OffscreenCanvas(c.cw, c.ch); oc.getContext('2d').drawImage(bm, 0, 0); bm.close(); return oc.convertToBlob({ type: 'image/jpeg', quality: .86 }); })
      .then((b) => new Promise((res, rej) => { const fr = new FileReader(); fr.onload = () => res(fr.result); fr.onerror = rej; fr.readAsDataURL(b); }))
      .then((src) => { if (pre.has(t)) pre.set(t, { src, vt: at }); }).catch(() => pre.set(t, null));
  }
  function still(t, info) {
    const v = live(t), p = pre.get(t);
    if (p) { info.src = p.src; info.vt = v ? v.currentTime : p.vt; return true; }   // (the loop played on since the press)
    if (!v) return false;
    try {
      const c = crop(v, t, 640), cv = document.createElement('canvas'); cv.width = c.cw; cv.height = c.ch;
      cv.getContext('2d').drawImage(v, c.sx, c.sy, c.sw, c.sh, 0, 0, c.cw, c.ch);
      info.src = cv.toDataURL('image/jpeg', .82); info.vt = v.currentTime; return true;
    } catch (e) { return false; }
  }
  // pressing a link to a page that takes tiles: hold the loops that would be carried
  addEventListener('pointerdown', (e) => {
    const a = e.target && e.target.closest && e.target.closest('a[href]'); if (!a || e.button) return;
    const here = page(location.href), there = page(a.href);
    const tiles = here.k === 'home' && (there.k === 'renders' || there.k === 'gallery') ? $$((there.k === 'renders' ? '#art' : '#gallery') + ' .m')
      : (here.k === 'renders' || here.k === 'gallery') && there.k === 'home' ? $$('main .wall .m') : [];
    const held = tiles.filter((t) => live(t)).slice(0, 3); if (!held.length) return;
    held.forEach(grab);
    // no navigation after all (dragged off, cancelled): the frames are dropped
    setTimeout(() => { if (document.visibilityState === 'visible' && !html.classList.contains('vt')) pre.clear(); }, 1600);
  }, { passive: true, capture: true });
  function leave(here, there) {
    const rec = { from: here, keys: {}, preview: null, head: null };
    let frames = 0, tiles = 0;
    // Home from a full page: only the preview's own tiles (the wall's first 6 or 15) and the title can have a partner
    // there, and only those on screen are named (a piece nobody could see is never carried)
    const rewind = (here.k === 'renders' || here.k === 'gallery') && there.k === 'home';
    if (rewind) {
      const keep = new Set($$('main .wall .m').filter((t) => !t.hidden).slice(0, here.k === 'renders' ? 6 : 15));
      const h = $('.hero .intro h1 .vt-t'); if (h) keep.add(h);
      for (const [k, el] of slots(here)) {
        if (!keep.has(el) || !seen(el)) continue;
        const r = el.getBoundingClientRect(), info = { ar: r.width / r.height, r: [r.left, r.top, r.width, r.height] };
        if (isText(k)) { info.text = norm(el.textContent); info.lines = lines(el); }
        const im = imgOf(el); if (im && im.currentSrc) info.src = im.currentSrc;
        if (k.startsWith('t-') && (pre.get(el) || frames < 1)) { if (still(el, info) && !pre.get(el)) frames++; }
        name(el, k); rec.keys[k] = info;
      }
    }
    for (const [k, el] of rewind ? [] : slots(here)) {
      if (!relevant(k, here, there) || !seen(el) || named.length > 40) continue;
      if (k.startsWith('t-') && here.k === 'home' && (!el.closest(there.k === 'renders' ? '#art' : '#gallery') || tiles >= MAXT())) continue;
      if (k.startsWith('t-')) tiles++;
      const r = el.getBoundingClientRect(), info = { ar: r.width / r.height, r: [r.left, r.top, r.width, r.height] };
      if (isText(k)) { info.text = norm(el.textContent); info.lines = lines(el); }
      const im = imgOf(el); if (im && im.currentSrc) info.src = im.currentSrc;
      if (k.startsWith('t-') && (pre.get(el) || frames < 1)) { if (still(el, info) && !pre.get(el)) frames++; }
      name(el, k); rec.keys[k] = info;
    }
    if (here.k === 'home' && (there.k === 'renders' || there.k === 'gallery')) {
      const sec = there.k === 'renders' ? '#art' : '#gallery', g = $(sec + ' .preview .grid'), h = $(sec + ' .h-t');
      if (g) rec.preview = g.getBoundingClientRect().top;
      if (g && tiles && seen(g)) veil(g, 'out');
      if (h && seen(h) && h.getBoundingClientRect().top > 40) rec.head = h.getBoundingClientRect().top;
    }
    try { sessionStorage.setItem(ST, JSON.stringify(rec)); } catch (e) { /* no pairing: a plain transition */ }
  }

  function arrive(here, there, traverse) {
    let rec = null; try { rec = JSON.parse(sessionStorage.getItem(ST) || 'null'); sessionStorage.removeItem(ST); } catch (e) { /* none */ }
    if (!rec || rec.from.k !== there.k) rec = { keys: {} };
    // ── reads (the page is laid out once, for all of them; any write before a read would lay it out again) ──
    // "See all": the page's title lands where the section heading was (so the title, its line and the wall are all on
    // screen and the preview only moves down a little as it grows); if the heading was out of view, the wall lands
    // exactly where the preview was
    let dy = 0;
    if (!traverse && (here.k === 'renders' || here.k === 'gallery')) {
      const h = $('.hero .intro h1 .vt-t'), w = $('main .wall');
      const y = rec.head != null && h ? h.getBoundingClientRect().top + scrollY - Math.min(rec.head, innerHeight * .32) : rec.preview != null && w ? w.getBoundingClientRect().top + scrollY - rec.preview : null;
      if (y != null) dy = Math.max(0, Math.min(y, document.documentElement.scrollHeight - innerHeight)) - scrollY;
    }
    // positions as they will be once scrolled by dy
    const box = (el) => { const r = el.getBoundingClientRect(); return { left: r.left, right: r.right, width: r.width, height: r.height, top: r.top - dy, bottom: r.bottom - dy }; };
    const on = (b) => b.bottom > 0 && b.top < innerHeight && b.width > 0 && b.height > 0;
    const enter = (here.k === 'renders' || here.k === 'gallery') ? [['vt-lede', $('.hero.sub .intro p')], ['vt-games', $('.hero.sub > .games')]].filter(([, el]) => el && on(box(el))) : [];
    const mine = slots(here), take = [];
    let tiles = 0;
    for (const [k, info] of Object.entries(rec.keys)) {
      const el = mine.get(k); if (!el || take.length > 40) continue;
      const b = box(el), tile = k.startsWith('t-');
      // a tile may land just off screen when it grows into the wall (it slides out of view); coming home it must land
      // whole, clear of the preview's soft edge, or it is not carried
      if (tile && here.k === 'home' ? !on(b) || tiles >= MAXT()
        : tile ? !(b.width > 0 && b.bottom > -innerHeight * .5 && b.top < innerHeight * 1.5) : !on(b)) continue;
      if (isText(k) && (norm(el.textContent) !== info.text || lines(el) !== info.lines)) continue;   // would not match: leaves with the page
      if (info.ar && Math.abs(b.width / b.height / info.ar - 1) > .03) continue;                       // not the same shape: it would stretch
      if (tile) tiles++;
      take.push([k, info, el, b]);
    }
    const grid = here.k === 'home' && tiles ? $((there.k === 'renders' ? '#art' : '#gallery') + ' .preview .grid') : null;
    // ── writes ──
    if (dy) scrollTo(0, scrollY + dy);
    if (grid && on(box(grid))) veil(grid, 'in');
    enter.forEach(([n, el]) => { el.style.viewTransitionName = n; el.style.viewTransitionClass = 'vt-enter'; named.push(el); });
    const matched = new Set(); ready.clear();
    for (const [k, info, el] of take) {
      // the arriving page's own picture when it is already loaded (a page prepared for the click, or back from the
      // cache): nothing to swap now or later; otherwise the old page's, until the page is quiet
      const im = imgOf(el), vv = info.vt != null && el.querySelector && el.querySelector('video');
      if (im && info.src && (!(im.complete && im.naturalWidth) || (vv && !vv.classList.contains('on')))) {
        const ov = handoff(im, info.src); ready.set(k, ov.decode ? ov.decode().catch(() => {}) : Promise.resolve());   // the hand-over waits for the layer
      }
      if (info.vt != null) {
        const v = el.querySelector && el.querySelector('video');
        if (v && v.dataset.ok) {
          // its loop already loaded (a page prepared for the click, or back from the cache): it simply goes on playing
          // from where it is (moving it to the old page's frame would stall it while it seeks); the hand-over to it
          // waits until it is showing (move)
          if (!v.classList.contains('on')) {
            // not showing yet (prepared unseen: Chrome loads a page's videos only once it is shown): the tile holds the
            // old page's frame (above), and the loop starts from it
            const at = () => { try { v.currentTime = info.vt % (v.duration || 1e9); } catch (e) {} };
            if (v.readyState >= 1) at(); else v.addEventListener('loadedmetadata', at, { once: true });
          }
          if (v.paused) v.play().catch(() => {});
        } else el.dataset.resume = info.vt.toFixed(3);   // a/media.js starts the loop from the frame shown
      }
      name(el, k); matched.add(k);
    }
    return camera(here, there, matched, rec, new Map(take.map(([k, , , b]) => [k, b])), new Map(take.map(([k, , el]) => [k, el])));
  }

  // The camera (vt.css): the page around the carried pieces pushes in (See all) or pulls out (home again), aimed at
  // the carried block; anything else is a fade through. Here: where it aims, and each carried piece's own timing, by
  // how far it travels (a short way is quick, a long way takes longer, never a slow start), in a small wave from the
  // block's centre. Pieces the old page named but this page could not take leave exactly as the old page does.
  function camera(here, there, matched, rec, at, els) {
    const mine = (k) => els && els.get(k);
    // aimed at the carried tiles (or, without tiles, every carried piece)
    let carried = [...matched].filter((k) => rec.keys[k] && rec.keys[k].r && at.has(k));
    if (carried.some((k) => k.startsWith('t-'))) carried = carried.filter((k) => k.startsWith('t-') || (rec.from.k !== 'home' && k.startsWith('h-')));
    const rects = carried.map((k) => [k, at.get(k)]).filter(([, r]) => r.bottom > 0 && r.top < innerHeight);
    let ox = innerWidth / 2, oy = innerHeight / 2;
    if (rects.length) {
      const L = Math.min(...rects.map(([, r]) => r.left)), T = Math.min(...rects.map(([, r]) => r.top)), R = Math.max(...rects.map(([, r]) => r.right)), B = Math.max(...rects.map(([, r]) => r.bottom));
      ox = (L + R) / 2; oy = Math.max(0, Math.min(innerHeight, (T + B) / 2));
    }
    html.style.setProperty('--vt-ox', ox.toFixed(0) + 'px'); html.style.setProperty('--vt-oy', oy.toFixed(0) + 'px');
    for (const k of Object.keys(rec.keys)) if (!matched.has(k)) css(`::view-transition-old(${k}){display:block !important;animation:var(--vt-out-anim) !important}`);
    // each carried piece: its group keeps the new box's size and is scaled from the old box (vt.css gives the groups
    // no animation of their own). All of them on one timing, set by the longest way any of them travels: the pieces
    // move as one arrangement, so none overtakes or overlaps another on the way (separate timings let a quicker tile
    // slide over a slower one, two half-faded pictures over each other).
    const k0 = parseFloat(getComputedStyle(html).getPropertyValue('--vtk')) || 1;
    const plan = [...matched].map((k) => {
      const info = rec.keys[k], r = at.get(k); if (!r) return null;
      const [x, y, w, h] = info.r || [r.left, r.top, r.width, r.height];
      const d = Math.hypot(r.left + r.width / 2 - (x + w / 2), r.top + r.height / 2 - (y + h / 2)) + Math.abs(r.width - w) * .5;
      return { k, el: mine(k), d, from: `matrix(${(w / r.width).toFixed(5)}, 0, 0, ${(h / r.height).toFixed(5)}, ${x.toFixed(2)}, ${y.toFixed(2)})` };
    }).filter(Boolean);
    const D = Math.round(Math.min(560, 360 + Math.max(0, ...plan.map((p) => p.d)) * .16)) * k0;
    plan.forEach((p) => { p.duration = D; p.delay = 0; });
    return plan;
  }
  const EASE = 'cubic-bezier(.2, .75, .15, 1)';
  // each piece hands over from the old page's pixels to its own once its picture is decoded (at most 200 ms in: a
  // picture that is not ready by then shows its placeholder rather than hold the old one stretched); a text at once
  const XF = 160, wait = (ms) => new Promise((r) => setTimeout(r, ms)), ready = new Map();
  function move(plan) {
    const k0 = parseFloat(getComputedStyle(html).getPropertyValue('--vtk')) || 1;
    for (const p of plan) {
      const pe = (n) => `::view-transition-${n}(${p.k})`;
      try { html.animate([{ transform: p.from, offset: 0 }], { pseudoElement: pe('group'), duration: p.duration, delay: p.delay, easing: EASE, fill: 'backwards' }); }
      catch (e) { /* that piece simply lands */ }
      const im = p.el && imgOf(p.el), t0 = performance.now();
      const own = ready.get(p.k) || (im && im.decode ? im.decode().catch(() => {}) : Promise.resolve());
      Promise.race([own, wait(200)]).then(() => {
        const dl = Math.max(0, 50 * k0 - (performance.now() - t0));
        try {
          html.animate([{ opacity: 1 }, { opacity: 0 }], { pseudoElement: pe('old'), duration: XF * k0, delay: dl, easing: 'cubic-bezier(.3, 0, .7, 1)', fill: 'forwards' });
          html.animate([{ opacity: 0 }, { opacity: 1 }], { pseudoElement: pe('new'), duration: XF * k0, delay: dl, easing: 'cubic-bezier(.3, 0, .7, 1)', fill: 'forwards' });
        } catch (e) { /* the transition is over: the page is there */ }
      });
    }
  }

  // the moving picture shows the image the old page had already decoded; responsive images come back afterwards
  // The old page's picture, laid over the arriving tile until the tile's own picture is in: the tile's own file is
  // never touched (swapping its source cancelled a download under way, and the same file was then fetched again).
  // The layer sits under a loop's video, so a loop plays over it; it goes once the tile's picture is decoded and the
  // page is quiet, with a short fade (the two are the same picture, the tile's own possibly sharper).
  function handoff(im, src) {
    const t = im.closest('.m'), host = im.parentElement && im.parentElement.tagName === 'PICTURE' ? im.parentElement : im;
    const ov = new Image(); ov.alt = ''; ov.decoding = 'async'; ov.className = 'vt-hand'; ov.src = src;
    ov.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;object-fit:cover;display:block;pointer-events:none;transition:opacity .2s ease';
    host.after(ov);
    if (t) t.classList.add('pre');   // the tile's picture appears without its first-load fade, under the layer
    const off = () => window.__quiet(() => {
      window.__heavy('sharper picture');
      ov.style.opacity = '0'; setTimeout(() => ov.remove(), 260);
    });
    const v = t && t.querySelector('video');
    const mine = () => (im.decode ? im.decode() : Promise.resolve()).then(off, off);
    if (v && src.startsWith('data:')) v.addEventListener('playing', () => setTimeout(off, 800), { once: true });   // a loop's frame stays until the loop plays over it
    else if (im.complete && im.naturalWidth) mine(); else { im.addEventListener('load', mine, { once: true }); im.addEventListener('error', off, { once: true }); }
    return ov;
  }

  // ── into the app's page, and out of it ──
  // Its place on Home is a window onto its sky. Going in, Home stays where it is and the window opens until it is the whole
  // screen; its name and its cards fly from where they are to where they hang on the page. Coming back, all of it the other
  // way. The sky itself never moves or stretches: only the window does (its box is scaled, and what is in it is scaled back
  // by exactly as much, both worked out beforehand and run by the compositor). Every card is carried in its own pose: the
  // browser gives a piece's box and its turn about the middle, so the first frame is the page as it was, tilts and all.
  const swHere = (h) => h.k === 'app' ? $('.skies') : (h.k === 'home' || h.k === 'projects') && seen($('.sw')) ? $('.sw') : null;
  function swParts(h) {
    const o = new Map(), put = (k, el, info) => { if (el && el.offsetWidth !== 0) o.set(k, [el, info]); }, rect = (el) => { const r = el.getBoundingClientRect(); return [r.left, r.top, r.width, r.height]; };
    const pose = (el, x, y) => ({ c: [x, y], m: getComputedStyle(el).transform, w: el.offsetWidth, z: +getComputedStyle(el).zIndex || 0 });
    if (h.k === 'app') {
      put('sw-sky', $('.skies'), { r: rect($('.skies')), round: 0 });
      const word = $('.mid h1 svg'); if (seen(word)) o.set('sw-word', [word, { r: rect(word) }]);
      $$('.thing').forEach((t) => { if (!t.offsetWidth || !seen(t) || getComputedStyle(t).visibility !== 'visible') return; const b = t.parentElement.getBoundingClientRect(); put('sw-c-' + t.dataset.bit, t, pose(t, b.left + t.offsetWidth / 2, b.top + t.offsetHeight / 2)); });
      put('sw-main', $('main'), {}); const k = $('.keep'); if (k && k.classList.contains('on')) put('sw-keep', k, {});
    } else {
      const b = $('.sw'), s = $('.sw-sky', b), r = b.getBoundingClientRect(), word = $('.sw-t h3 svg', b);
      put('sw-sky', s, { r: rect(s), round: parseFloat(getComputedStyle(s).borderTopLeftRadius) || 0 }); o.set('sw-word', [word, { r: rect(word) }]);
      $$('.sw-c', b).forEach((t) => { if (t.offsetWidth) put('sw-c-' + t.dataset.bit, t, pose(t, r.left + t.offsetLeft, r.top + t.offsetTop)); });
      put('sw-said', $('.sw-t', b), {});
    }
    return o;
  }
  const swName = (parts) => { for (const [k, [el]] of parts) { el.style.viewTransitionName = k; el.style.viewTransitionClass = 'vt-sw' + (k.startsWith('sw-c-') ? ' vt-swc' : ''); named.push(el); } };
  function swLeave(here, there) {
    const parts = swParts(here); swName(parts);
    const rec = { from: here, keys: {}, sw: Object.fromEntries([...parts].map(([k, [, i]]) => [k, i])) };
    try { sessionStorage.setItem(ST, JSON.stringify(rec)); } catch (e) { /* a plain fade */ }
  }
  const bez = (x1, y1, x2, y2) => (x) => { let a = 0, b = 1, t = x; const f = (p, q, u) => 3 * p * u * (1 - u) * (1 - u) + 3 * q * u * u * (1 - u) + u * u * u; for (let i = 0; i < 24; i++) { t = (a + b) / 2; if (f(x1, x2, t) < x) a = t; else b = t; } return f(y1, y2, t); };
  // returns what to run once the browser has its pictures, or null: then it is a plain fade
  function swArrive(here) {
    let rec = null; try { rec = JSON.parse(sessionStorage.getItem(ST) || 'null'); } catch (e) { /* none */ }
    if (!rec || !rec.sw || !rec.sw['sw-sky'] || !swHere(here)) return null;
    sessionStorage.removeItem(ST); const old = rec.sw, parts = swParts(here); swName(parts); const into = here.k === 'app';
    for (const [, [el]] of parts) { const im = el.tagName === 'IMG' ? el : el.querySelector('img'); if (im) im.decoding = 'sync'; }   // drawn with the first frame, not one later
    const [, A] = [0, old['sw-sky']], [, B] = parts.get('sw-sky'), [bx, by, bw, bh] = B.r, [ax, ay, aw, ah] = A.r, out = 64, full = (r) => [r[0] - out, r[1] - out, r[2] + 2 * out, r[3] + 2 * out];
    const from = into ? A.r : full(A.r), to = into ? full(B.r) : B.r, e = bez(.34, .02, .08, 1), N = 60, G = [], I = [];
    for (let i = 0; i <= N; i++) { const u = e(i / N), [x, y, w, h] = from.map((v, k) => v + (to[k] - v) * u), sx = w / bw, sy = h / bh; G.push({ transform: `matrix(${sx},0,0,${sy},${x},${y})` }); I.push({ transform: `matrix(${1 / sx},0,0,${1 / sy},${-x / sx},${-y / sy})` }); }
    const s0 = from[2] / bw, s1 = from[3] / bh, rr = into ? `${A.round / s0}px / ${A.round / s1}px` : `${B.round}px`;
    css(`::view-transition-group(sw-sky){border-radius:${rr}}`);
    if (!into) css(`::view-transition-old(sw-sky){width:${aw}px !important;height:${ah}px !important}`);
    // one over another as they lie on Home, all the way: there they overlap, on its own page they don't
    { const home = into ? old : Object.fromEntries([...parts].map(([k, [, i]]) => [k, i])); for (const k of new Set([...Object.keys(old), ...parts.keys()])) if (k.startsWith('sw-c-')) css(`::view-transition-group(${k}){z-index:${10 + ((home[k] && home[k].z) || 0)}}`); }
    // aimed at the window, for the page around it (vt.css: it steps back a little as the window opens)
    const win = into ? A.r : B.r; html.style.setProperty('--vt-ox', (win[0] + win[2] / 2).toFixed(0) + 'px'); html.style.setProperty('--vt-oy', (win[1] + win[3] / 2).toFixed(0) + 'px');
    const cards = [...parts].filter(([k]) => k.startsWith('sw-c-')), mid = parts.get('sw-word') && parts.get('sw-word')[1].r;
    return () => {
      const k0 = parseFloat(getComputedStyle(html).getPropertyValue('--vtk')) || 1, D = (into ? 720 : 620) * k0;
      const run = (part, name, frames, o) => { try { html.animate(frames, { pseudoElement: `::view-transition-${part}(${name})`, fill: 'both', ...o, duration: o.duration * (o.own ? k0 : 1), delay: (o.delay || 0) * k0 }); } catch (er) { /* it is simply there */ } };
      run('group', 'sw-sky', G, { duration: D }); run('image-pair', 'sw-sky', I, { duration: D }); run(into ? 'old' : 'new', 'sw-sky', G, { duration: D });
      // (the arriving picture lies on top of the leaving one: it is the one that fades)
      if (into) run('new', 'sw-sky', [{ opacity: 0 }, { opacity: 1 }], { duration: 320, own: 1, easing: 'ease-in-out' });
      else run('new', 'sw-sky', [{ opacity: 0 }, { opacity: 1 }], { duration: 300, own: 1, delay: 180, easing: 'ease-in-out' });
      const SPRING = 'linear(0, .013 2%, .055 4.4%, .2 9.4%, .52 18.6%, .7 24.6%, .83 30.6%, .92 37.4%, .975 44.6%, 1.004 53%, 1.012 61%, 1.009 72%, 1.002 86%, 1)';
      // a piece that is on both pages, from its old pose to its new one; the new picture of it is drawn from the start (it is the same picture)
      const carry = (k, el, info, was, i) => {
        const w = el.offsetWidth || info.r[2], h = el.offsetHeight || info.r[3];
        const T = was.c ? `translate(${was.c[0] - w / 2}px, ${was.c[1] - h / 2}px) ${was.m === 'none' ? '' : was.m} scale(${was.w / w})` : `translate(${was.r[0] + was.r[2] / 2 - info.r[2] / 2}px, ${was.r[1] + was.r[3] / 2 - info.r[3] / 2}px) scale(${was.r[2] / info.r[2]})`;
        try { html.animate([{ transform: T, offset: 0 }], { pseudoElement: `::view-transition-group(${k})`, duration: D * (into ? 1.12 : 1.04), delay: i * 16 * k0, easing: was.c ? SPRING : 'cubic-bezier(.34, .02, .08, 1)', fill: 'backwards' }); } catch (er) { /* it is simply there */ }
        const im = el.tagName === 'IMG' ? el : el.querySelector('img'), own = im && im.decode ? im.decode().catch(() => {}) : Promise.resolve();
        Promise.race([own, wait(220)]).then(() => { run('new', k, [{ opacity: 0 }, { opacity: 1 }], { duration: 130, own: 1 }); run('old', k, [{ opacity: 1 }, { opacity: 0 }], { duration: 130, own: 1 }); });
      };
      cards.forEach(([k, [el, info]], i) => {
        if (old[k]) { carry(k, el, info, old[k], i); return; }
        // one that wasn't on the other page: it comes out from behind the name, or rises into its place
        const w = el.offsetWidth, h = el.offsetHeight, c = into && mid ? [mid[0] + mid[2] / 2, mid[1] + mid[3] / 2] : [info.c[0], info.c[1] + 26], s = into ? el.dataset.fine || 1 : 1;
        try { html.animate([{ transform: `translate(${c[0] - w / 2}px, ${c[1] - h / 2}px) scale(${into ? .34 / s : .96})`, offset: 0 }], { pseudoElement: `::view-transition-group(${k})`, duration: D * 1.1, delay: (into ? 70 : 190) * k0, easing: SPRING, fill: 'backwards' }); } catch (er) { /* it is simply there */ }
        run('new', k, [{ opacity: 0 }, { opacity: 1 }], { duration: 220, own: 1, delay: into ? 110 : 230 });
      });
      const word = parts.get('sw-word'); if (word) { if (old['sw-word']) carry('sw-word', word[0], word[1], old['sw-word'], 0); else run('new', 'sw-word', [{ opacity: 0 }, { opacity: 1 }], { duration: 240, own: 1, delay: 260 }); }
      const rise = [{ opacity: 0, transform: 'translateY(16px)' }, { opacity: 1, transform: 'none' }];
      if (into) run('new', 'sw-main', rise, { duration: 420, own: 1, delay: 330, easing: 'cubic-bezier(.2, .8, .2, 1)' }); else run('new', 'sw-said', rise, { duration: 360, own: 1, delay: 330, easing: 'cubic-bezier(.2, .8, .2, 1)' });
    };
  }

  const ORDER = ['home', 'projects', 'app', 'proj', 'renders', 'gallery'];
  function types(from, to, traverse) {
    const t = [];
    if (to.k === 'proj' && from.k === 'proj') t.push('project-step');
    else if (to.k === 'proj') t.push('to-project');
    else if (from.k === 'proj') t.push('from-project');
    if (to.k === 'app') t.push('to-app'); else if (from.k === 'app') t.push('from-app');
    if ((from.k === 'renders' && to.k === 'gallery') || (from.k === 'gallery' && to.k === 'renders')) t.push('sibling');
    if (from.k === 'home' && (to.k === 'renders' || to.k === 'gallery')) t.push('expand');
    if (to.k === 'home' && (from.k === 'renders' || from.k === 'gallery')) t.push('collapse');
    t.push(traverse ? 'back' : 'forward', ORDER.indexOf(to.k) >= ORDER.indexOf(from.k) ? 'next' : 'prev');
    return t;
  }


  addEventListener('pageswap', (e) => {
    if (!e.viewTransition || !e.activation || !e.activation.entry) return;
    if (plain()) { e.viewTransition.ready.catch(() => {}); e.viewTransition.skipTransition(); return; }
    html.classList.remove('lb-on');   // (the old page keeps its hover states: its carried pieces are drawn from the new page anyway)
    const here = page(location.href), there = page(e.activation.entry.url), trav = e.activation.navigationType === 'traverse';
    const sw = (here.k === 'app' || there.k === 'app') && swHere(here);
    if (sw) swLeave(here, there); else leave(here, there);
    types(here, there, trav).filter((t) => sw || !/-app$/.test(t)).forEach((t) => e.viewTransition.types.add(t));
  });
  // Scrolling stays live while a page transition runs: Chrome steers each moving piece to its piece's live place every
  // frame, so a scroll mid-flight is followed and every piece lands where its piece is.
  addEventListener('pagereveal', (e) => {
    busy = true;
    if (!e.viewTransition) { done(); requestAnimationFrame(release); return; }
    if (plain()) { e.viewTransition.ready.catch(() => {}); e.viewTransition.skipTransition(); done(); requestAnimationFrame(release); return; }
    // frame rate watch: a transition that runs this slowly is worse than none, so the rest of the visit goes without
    let n = 0, t0 = 0, watching = true; const tick = (t) => { if (!watching) return; if (!t0) t0 = t; n++; requestAnimationFrame(tick); };
    e.viewTransition.ready.then(() => requestAnimationFrame(tick), () => {});
    e.viewTransition.finished.finally(() => { watching = false; const ms = performance.now() - (t0 || performance.now()), k = parseFloat(getComputedStyle(html).getPropertyValue('--vtk')) || 1;
      if (t0 && k === 1 && ms > 300 && ms < 2500 && document.visibilityState === 'visible' && n / (ms / 1000) < 20) { try { if (sessionStorage.getItem('glforce') !== '1') sessionStorage.setItem('vt-plain', '1'); } catch (er) {} } });   // (not in the ?gl=force test mode)
    html.classList.add('vt');
    const act = navigation.activation, from = act && act.from;
    if (from && from.url) {
      const here = page(location.href), there = page(from.url), trav = act.navigationType === 'traverse';
      const sw = here.k === 'app' || there.k === 'app' ? swArrive(here) : null, plan = sw ? null : arrive(here, there, trav);
      types(there, here, trav).filter((t) => sw || !/-app$/.test(t)).forEach((t) => e.viewTransition.types.add(t));
      e.viewTransition.ready.then(sw || (() => move(plan)), () => {});
    }
    e.viewTransition.finished.finally(() => { clear(); html.classList.remove('vt'); done(); idle(release); });
  });
  addEventListener('pageshow', (e) => { if (e.persisted) { clear(); html.classList.remove('vt'); } });   // back from the bfcache
})();
