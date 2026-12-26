/* Media behaviour for the home previews, /renders and /gallery. Tiles are plain links to the full image, so the pages
   work without this file; it adds:
   - fade-in of each tile's image over its blurred placeholder (the tile already has its final shape)
   - the masonry wall (shortest-column placement, re-laid out only when the column count changes)
   - the game filter: text tabs with a sliding underline; tiles glide to their new places
   - loops: every loop on screen plays, from before it is scrolled into view until it has left, sized to the tile; its
     file comes through the loop store (store.js), whole before it plays, so it can't run out of data (until then the
     tile shows its still picture)
   - the viewer: opens from the tile, already sharp (the tile's own image first, the large one cross-fades in once
     decoded), swipe or arrow keys to move, swipe down / Esc / back button to close */
(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const coarse = matchMedia('(pointer: coarse)').matches;
  const fine = matchMedia('(hover: hover)').matches;
  const AV1 = 'video/webm; codecs="av01.0.08M.10"', HEVC = 'video/mp4; codecs="hvc1.2.4.L123.B0"';
  const EASE = 'cubic-bezier(.2,.7,.2,1)';
  const svg = (d, w = 1.5) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
  const ICON = { x: 'M6 6l12 12M18 6L6 18', l: 'M14.5 5.5L8 12l6.5 6.5', r: 'M9.5 5.5L16 12l-6.5 6.5' };
  const tiles = [...document.querySelectorAll('a.m')];
  const q = (t) => t.dataset.q ? '?v=' + t.dataset.q : '';

  // ── images fade in once decoded ──
  for (const t of tiles) {
    const im = t.querySelector('img'); if (!im) continue;
    // a picture already there (from the cache), or arriving while the page is prepared unseen (prerendered for the next
    // click, or in a background tab) or while a page transition runs, is simply shown: no fade (a fade during a
    // transition repaints the arriving page every frame), and its placeholder stays under it unblurred
    const unseen = () => document.prerendering || document.visibilityState === 'hidden' || (window.__busy && window.__busy());
    const done = (now) => { if (now === true || unseen()) t.classList.add('pre'); im.classList.add('ld'); };
    if (im.complete && im.naturalWidth) done(true); else { im.addEventListener('load', done, {once: true}); im.addEventListener('error', done, {once: true}); }
  }

  // ── loops: what is on screen plays, and never stops there ──
  const loops = tiles.filter(t => t.dataset.v);
  const near = new Set();                             // on screen, or within FETCH screens of it: its file is asked for
  const FETCH = coarse ? .8 : 1.1, NEAR = .35, store = window.__store;      // NEAR: it plays, so it is moving when it is seen
  let soft = false; try { soft = localStorage.getItem('gfx') === 'soft'; } catch (e) {}
  // How many may play: as many as there are, unless this device shows it can't (see watch). Without the GPU (a/hero.js)
  // videos decode and draw on the CPU: one at a time.
  let most = soft ? 1 : 99; try { most = Math.min(most, +sessionStorage.getItem('loopcap') || 99); } catch (e) {}
  // the format this device decodes in hardware (AV1 or HEVC): software decoding of several loops is what makes a phone lag
  let PREF = '', picked = false;
  const SRC = (b, t) => { const a = `<source src="${b}.webm${q(t)}" type='${AV1}'>`, h = `<source src="${b}.mp4${q(t)}" type='${HEVC}'>`; return PREF === 'hevc' ? h + a : a + h; };
  (() => {
    const mc = navigator.mediaCapabilities, cfg = ct => ({type: 'file', video: {contentType: ct, width: 1920, height: 1080, bitrate: 6e6, framerate: 30}});
    const probe = mc && mc.decodingInfo ? Promise.all([mc.decodingInfo(cfg(AV1)).catch(() => ({})), mc.decodingInfo(cfg(HEVC)).catch(() => ({}))])
      .then(([a, h]) => { PREF = a.supported && a.powerEfficient ? 'av1' : h.supported && h.powerEfficient ? 'hevc' : 'av1'; }) : Promise.resolve();
    // loops start once the format is known and the hero's intro is over
    // ... and after the hero's intro (a/vt.js __introDone): starting several video decoders is heavy work
    // (during a page transition too: the new page is shown live, so its loops simply play, one starting every 250 ms)
    Promise.all([Promise.race([probe, new Promise(r => setTimeout(r, 400))]), window.__introDone || 0]).then(() => { picked = true; schedule(); });
  })();
  let viewing = false;                                // the viewer is open (not while it closes)
  let covered = false, coverT = 0;                    // ...and its backdrop has closed over the page: only then do the page's loops rest
  // One file per loop on this device, wherever it shows: home's previews, the full pages and the viewer all ask for the
  // same file, so it is downloaded once and every later place plays it from the cache. Sized for the largest tile the
  // wall gives a loop on this screen (a third of the width on wider screens, nearly all of it on a phone); worked out
  // from the window alone, so a page prepared for the next click agrees with the page that prepared it.
  const DPR = Math.min(devicePixelRatio || 1, 2);
  const tileNeed = () => (innerWidth < 600 ? .92 : .34) * innerWidth * DPR;
  const tierOf = (t) => { const ts = t.dataset.t.split(',').map(Number); return ts.find(x => x >= tileNeed() * .9) || ts[ts.length - 1]; };
  // the file the browser will play for a base name (the first source it can play, in the order SRC writes them)
  const fileOf = (b, t) => {
    const probeV = fileOf.v || (fileOf.v = document.createElement('video'));
    const o = PREF === 'hevc' ? [[b + '.mp4', HEVC], [b + '.webm', AV1]] : [[b + '.webm', AV1], [b + '.mp4', HEVC]];
    const hit = o.find(([, ty]) => probeV.canPlayType(ty)); return hit ? new URL(hit[0] + q(t), location.href).href : null;
  };
  const loopFile = (t) => fileOf(t.dataset.v + '-g' + tierOf(t), t);
  function attach(t, fed) {                            // fed: an address the store feeds as the file arrives
    const v = t.querySelector('video'); if (!v || v.dataset.ok) return v;
    v.dataset.ok = 1;
    const u = loopFile(t), here = u && store.url(u) || fed;
    if (fed) { v.dataset.fed = 1; delete t.dataset.resume; v.addEventListener('error', () => { delete v.dataset.ok; delete v.dataset.fed; v.removeAttribute('src'); store.want(u, 1, 'on screen').then(schedule); }, {once: true}); }
    if (here) v.src = here; else v.innerHTML = SRC(t.dataset.v + '-g' + tierOf(t), t);     // (its address, where the store can't have it)
    // carried in from the other page mid-loop (a/vt.js): carry on from the frame the tile is showing
    if (t.dataset.resume) { const at = +t.dataset.resume; delete t.dataset.resume; v.addEventListener('loadedmetadata', () => { try { v.currentTime = at % (v.duration || 1e9); } catch (e) {} }, {once: true}); }
    // shown once playing, with a soft fade
    v.addEventListener('playing', () => v.classList.add('on'), {once: true});
    if (window.__plog) v.addEventListener('loadeddata', () => window.__plog(`  loop frame ready: ${(t.dataset.v || '').split('/').pop()}`), {once: true});
    if (window.__plog) v.addEventListener('playing', () => window.__plog(`  loop plays: ${(t.dataset.v || '').split('/').pop()} at ${Math.round(performance.now() - ((performance.getEntriesByType('navigation')[0] || {}).activationStart || 0))} ms`), {once: true});
    v.load(); return v;
  }
  let lastStart = -1e9, later = 0, gap = 90; const asked = new Set();
  store.onmore = () => schedule();
  // The page being shown (its load, its arrival from another page, prepared or not, its return from the
  // cache): the loops in view are simply playing, all of them, as the page appears (a page prepared
  // unseen loads them first; they play the moment it is shown). Scrolled towards, they start one after another.
  let burst = true;
  addEventListener('pageshow', () => { burst = true; schedule(); });
  document.addEventListener('prerenderingchange', () => { burst = true; schedule(); });
  const off = t => { const r = t.getBoundingClientRect(); return Math.max(0, r.top - innerHeight, -r.bottom); };      // how far off screen, in pixels
  function schedule() {
    if (!loops.length || !picked) return;
    clearTimeout(later);
    const vh = innerHeight, mid = vh / 2;
    const want = reduce || covered || (document.hidden && !document.prerendering) ? [] : loops.filter(t => !t.hidden && near.has(t))
      .map(t => {                                     // on screen first, nearest the middle; with a cap, one that plays keeps its place until it has left
        const r = t.getBoundingClientRect(), v = t.querySelector('video'), on = r.bottom > 0 && r.top < vh;
        return [(on ? 0 : 1e5) + Math.abs(r.top + r.height / 2 - mid) - (most < 99 && on && v && !v.paused ? 1e4 : 0), t];
      }).sort((a, b) => a[0] - b[0]).slice(0, most).map(x => x[1]);
    for (const t of loops) { const v = t.querySelector('video'); if (v && !v.paused && !v.dataset.keep && !want.includes(t)) v.pause(); }
    let waiting = false; const order = new Map();
    for (const t of want) {
      const v = t.querySelector('video'), u = loopFile(t); if (!v) continue;
      const far = off(t) > vh * NEAR; if (far && !v.paused && !v.dataset.keep) v.pause();
      const coming = u && !store.url(u) && !store.failed(u);
      if (coming && v.dataset.fed) { order.set(u, far ? 4 : -3 + Math.min(.9, off(t) / vh)); if (!v.paused || !store.can(u, +t.dataset.d, v.currentTime)) continue; }   // being fed: before everything else
      if (!v.paused) continue;
      if (!v.dataset.ok) {
        if (coming && !far && store.can(u, +t.dataset.d)) { order.set(u, -3); attach(t, store.feed(u)); }
        else if (far && !coming) continue;
        else if (coming) {
          order.set(u, (+t.dataset.mb || 1) / 3 + off(t) / vh * 3);       // what it needs to start (a third of its MB) and how far off it is: the most tiles move the soonest
          continue;
        }
        else attach(t);
      }
      if (far) continue;
      if (!burst && performance.now() - lastStart < gap) { waiting = true; continue; }     // decoders waking all at once on scroll make weaker machines stutter
      lastStart = performance.now(); v.play().catch(() => {});   // (prepared unseen: Chrome holds playback until the page is shown)
    }
    for (const [u, k] of order) { const p = store.want(u, k, 'on screen'); if (!asked.has(u)) { asked.add(u); p.then(schedule); } }
    store.order(order);
    if (waiting) later = setTimeout(schedule, gap + 5); else gap = 90;
    if (!waiting && want.length && !order.size && !document.prerendering) burst = false;
  }
  // A device that can't play them all shows it in frames it had to leave out: three bad seconds in a row, and one fewer
  // plays from then on (for this visit).
  let bad = 0; const seen = new WeakMap();
  if (loops.length > 1 && 'getVideoPlaybackQuality' in HTMLVideoElement.prototype) setInterval(() => {
    if (document.hidden || document.prerendering || viewing || (window.__busy && window.__busy())) { bad = 0; return; }
    let all = 0, lost = 0, n = 0;
    for (const t of loops) {
      const v = t.querySelector('video'); if (!v || v.paused) continue;
      const r = t.getBoundingClientRect(), q = v.getVideoPlaybackQuality(), o = seen.get(v); seen.set(v, [q.totalVideoFrames, q.droppedVideoFrames]);
      if (r.bottom < 0 || r.top > innerHeight) continue;
      n++; if (o) { all += q.totalVideoFrames - o[0]; lost += q.droppedVideoFrames - o[1]; }
    }
    bad = n > 1 && all > 20 && lost / all > .3 ? bad + 1 : 0;
    if (bad >= 3) { bad = 0; most = Math.max(1, Math.min(most, n) - 1); try { sessionStorage.setItem('loopcap', most); } catch (e) {} schedule(); }
  }, 1000);
  if (loops.length && 'IntersectionObserver' in window) {
    const io = new IntersectionObserver(es => { es.forEach(e => e.isIntersecting ? near.add(e.target) : near.delete(e.target)); schedule(); }, {rootMargin: `${FETCH * 100}% 0px`});
    loops.forEach(t => io.observe(t));
    document.addEventListener('visibilitychange', () => { burst = true; schedule(); });
    // prepared unseen (prerendered for the next click): no frames are drawn, so no intersections are reported; the
    // loops in view are found from the layout, and loaded before the page is shown
    if (document.prerendering) addEventListener('load', () => {
      for (const t of loops) { const r = t.getBoundingClientRect(); if (r.height && r.bottom > 0 && r.top < innerHeight) near.add(t); }
      schedule();
    });
  }

  // ── loading ahead, while the visitor reads ──
  // When the page is idle (shown, its own loading done, its loops in view playing, no transition, no viewer, and 1.5 s
  // without a scroll, press, key or link hover), the loops the visitor will reach next are fetched into the store,
  // nearest first, one at a time, at the lowest priority; their tiles then start at once. Any of those actions pauses it
  // after the piece in flight, and what came is kept. A budget per visit; none with Save-Data or on a slow connection.
  // Desktop only: resting on a loop for half a second fetches the viewer's full-quality file, when it would be used.
  const net = navigator.connection || {};
  const slowNet = !!net.saveData || /(^|-)(2g|3g)$/.test(net.effectiveType || '');
  const BUDGET = (coarse ? 8 : 20) * 1e6;
  let spent = 0; try { spent = +sessionStorage.getItem('ahead') || 0; } catch (e) {}      // on earlier pages of this visit
  addEventListener('pagehide', () => { try { sessionStorage.setItem('ahead', String(spent + store.later)); } catch (e) {} });
  let lastAct = performance.now(), aheadT = 0;
  const why = window.__mediaWhy = window.__mediaWhy || {};
  window.__media = (url, reason) => { if (url && !why[url]) why[url] = reason; };
  const act = () => { lastAct = performance.now(); store.quiet(false); clearTimeout(aheadT); aheadT = setTimeout(loadAhead, 1600); };
  ['scroll', 'pointerdown', 'keydown', 'wheel', 'touchstart'].forEach(e => addEventListener(e, act, {passive: true, capture: true}));
  addEventListener('pointerover', e => { const a = e.target.closest && e.target.closest('a[href]'); if (a && !a.classList.contains('m')) act(); }, {passive: true});
  // Leaving the page: a <video> still fetching its own file (only where the store couldn't have it) would keep the page
  // out of the back/forward cache; it starts over if the visitor comes back. The store stops by itself.
  addEventListener('pagehide', () => {
    for (const t of loops) {
      const v = t.querySelector('video'); if (!v || !v.dataset.ok || v.src || whole(v) || v.dataset.keep) continue;
      v.pause(); v.classList.remove('on'); v.innerHTML = ''; v.load(); delete v.dataset.ok;
    }
  });
  function idleNow() {
    if (document.prerendering || document.hidden || viewing || (window.__busy && window.__busy())) return false;
    return document.readyState === 'complete' && performance.now() - lastAct >= 1500 && !store.busy();
  }
  function loadAhead() {
    clearTimeout(aheadT);
    if (slowNet || !picked || !loops.length || reduce) return;
    if (!idleNow()) { aheadT = setTimeout(loadAhead, 700); return; }
    // nearest first: just below the screen, then just above, then further away
    const vh = innerHeight;
    const next = loops.filter(t => !t.hidden)
      .map(t => { const r = t.getBoundingClientRect(); return [Math.max(0, r.top >= 0 ? r.top - vh : -r.bottom * 1.5), loopFile(t)]; })
      .filter(([, u]) => u && !store.url(u) && !store.failed(u)).sort((a, b) => a[0] - b[0])[0];
    if (!next || spent + store.later > BUDGET) return;
    store.quiet(true); store.want(next[1], 1e6, 'ahead').then(() => { aheadT = setTimeout(loadAhead, 200); });
  }
  if (!slowNet) {
    const go = () => { aheadT = setTimeout(loadAhead, 1600); };
    if (document.prerendering) document.addEventListener('prerenderingchange', go, {once: true}); else go();
    addEventListener('pageshow', e => { if (e.persisted) go(); });
    document.addEventListener('viewer:close', () => { lastAct = performance.now(); go(); });
    if (fine && !coarse) {
      let restT = 0;
      addEventListener('pointerover', e => {
        const t = e.target.closest && e.target.closest('a.m[data-v]'); clearTimeout(restT); if (!t || reduce) return;
        restT = setTimeout(() => {
          const u = fileOf(t.dataset.v + '-m', t);
          if (u && !viewing && adds(fit(t), t)) store.want(u, 1e5, 'intent');        // after everything on screen
        }, 500);
      }, {passive: true});
    }
  }

  // ── wall: the organic bento from the home page, repeating down the page. Each visible tile gets its place in the
  // 15-tile pattern (data-p; data-k for the 5-tile phone pattern; data-q is the file version), so filtering re-flows it without holes ──
  const walls = [...document.querySelectorAll('.wall')];
  for (const wall of walls) {
    const items = [...wall.querySelectorAll(':scope > a.m')];
    wall.__items = items;
    wall.__layout = () => {
      let k = 0;
      for (const t of items) {
        if (t.hidden) { delete t.dataset.p; delete t.dataset.k; continue; }
        t.dataset.p = k % 15 + 1; t.dataset.k = k % 5 + 1; k++;
      }
      wall.classList.add('ready'); schedule();
    };
    wall.__layout();
  }

  // ── game filter: one tab at a time ("All" by default); the red line slides to the chosen tab ──
  const tabs = document.querySelector('.tabs');
  if (tabs && walls[0]) {
    const wall = walls[0], items = wall.__items, btns = [...tabs.querySelectorAll('button')], line = tabs.querySelector('.tabs-line');
    const mark = b => { line.style.width = b.offsetWidth + 'px'; line.style.transform = `translateX(${b.offsetLeft}px)`; };
    const apply = (f, animate) => {
      const b = btns.find(x => x.dataset.f === f) || btns[0];
      btns.forEach(x => x.setAttribute('aria-selected', x === b)); mark(b);
      // only the tab row scrolls (sideways, to show the chosen tab): never the page
      const tl = Math.max(0, Math.min(tabs.scrollWidth - tabs.clientWidth, b.offsetLeft - (tabs.clientWidth - b.offsetWidth) / 2));
      if (Math.abs(tabs.scrollLeft - tl) > 1) tabs.scrollTo({left: tl, behavior: animate ? 'smooth' : 'auto'});
      const first = new Map();
      if (animate) for (const t of items) { if (t.hidden) continue; const r = t.getBoundingClientRect(); if (r.bottom > 0 && r.top < innerHeight) first.set(t, r); }
      for (const t of items) t.hidden = f !== 'all' && t.dataset.set !== f;
      wall.__layout(true);
      if (!animate) return;
      for (const t of items) {
        if (t.hidden) continue;
        const r = t.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight) continue;
        const a = first.get(t);
        if (a) t.animate([{transform: `translate(${a.left - r.left}px, ${a.top - r.top}px) scale(${a.width / r.width})`, transformOrigin: '0 0'}, {transform: 'none', transformOrigin: '0 0'}], {duration: 560, easing: EASE});
        else t.animate([{opacity: 0, transform: 'scale(.97)'}, {opacity: 1, transform: 'none'}], {duration: 460, easing: 'ease-out'});
      }
    };
    tabs.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b || b.getAttribute('aria-selected') === 'true') return;
      apply(b.dataset.f, !reduce);
      try { history.replaceState(history.state, '', b.dataset.f === 'all' ? location.pathname : '#' + b.dataset.f); } catch (err) {}
    });
    tabs.addEventListener('keydown', e => {
      if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
      const k = btns.indexOf(document.activeElement); if (k < 0) return;
      const n = btns[(k + (e.key === 'ArrowRight' ? 1 : -1) + btns.length) % btns.length]; n.focus(); n.click(); e.preventDefault();
    });
    const h = location.hash.slice(1);
    apply(btns.some(b => b.dataset.f === h) ? h : 'all', false);
    (document.fonts ? document.fonts.ready : Promise.resolve()).then(() => mark(btns.find(b => b.getAttribute('aria-selected') === 'true')));
    new ResizeObserver(() => mark(btns.find(b => b.getAttribute('aria-selected') === 'true'))).observe(tabs);
  }

  // ── in-page links: the browser's own smooth scroll (runs on the compositor, so it stays fluid on phones) ──
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href^="#"]'); if (!a || e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
    const id = a.getAttribute('href').slice(1), el = id ? document.getElementById(id) : null; if (!el) return;
    e.preventDefault();
    const margin = parseFloat(getComputedStyle(el).scrollMarginTop) || 0;
    scrollTo({top: Math.max(0, scrollY + el.getBoundingClientRect().top - margin), behavior: reduce ? 'auto' : 'smooth'});
    try { history.pushState(null, '', '#' + id); } catch (err) {}
  });

  // ── viewer ──
  // Everything that moves is a transform or opacity, run as Web Animations, so it plays on the compositor and stays
  // smooth while the page is busy. Opening morphs the tile into the full image: an outer frame (the visible window) and
  // the image inside it are scaled against each other, sampled into keyframes so the tile's crop opens out exactly.
  // A loop's own playing <video> travels with it, into the viewer and back into its tile, and never stops.
  const root = document.documentElement;
  function lbOpen() { return root.classList.contains('lb-on'); }
  const lb = document.createElement('div');
  lb.className = 'lb'; lb.setAttribute('role', 'dialog'); lb.setAttribute('aria-modal', 'true'); lb.setAttribute('aria-label', 'Viewer');
  lb.innerHTML = `<div class="lb-bg"></div><div class="lb-stage"></div>
    <div class="lb-st" aria-hidden="true"><svg class="lb-ring" viewBox="0 0 16 16"><circle cx="8" cy="8" r="6.5"/><circle class="arc" cx="8" cy="8" r="6.5" pathLength="100"/></svg></div>
    <div class="lb-ui"><p class="lb-cap"><span class="what"></span><span class="when"></span></p>
    <span class="lb-g l" aria-hidden="true">${svg(ICON.l, 1.25)}</span><span class="lb-g r" aria-hidden="true">${svg(ICON.r, 1.25)}</span>
    <button class="lb-x" type="button" aria-label="Close">${svg(ICON.x, 1.25)}</button>
    <button class="lb-sr pv" type="button" aria-label="Previous">${svg(ICON.l)}</button><button class="lb-sr nx" type="button" aria-label="Next">${svg(ICON.r)}</button></div>`;
  document.body.appendChild(lb);
  const stage = lb.querySelector('.lb-stage'), bg = lb.querySelector('.lb-bg'), ui = lb.querySelector('.lb-ui');
  const what = lb.querySelector('.what'), when = lb.querySelector('.when'), cap = lb.querySelector('.lb-cap');
  const gl = lb.querySelector('.lb-g.l'), gr = lb.querySelector('.lb-g.r');
  const st = lb.querySelector('.lb-st'), ring = lb.querySelector('.lb-ring');
  // loading: a small ring at the end of the caption line, only when the full quality takes a moment; it closes into a
  // full circle once it is in
  let ldT = 0, ldEl = null;
  function state() {                                 // the current slide's loading state, shown on the viewer
    clearTimeout(ldT);
    const el = cur; if (!el) { lb.dataset.ld = ''; ldEl = null; return; }
    if (el.__hq) lb.dataset.ld = lb.dataset.ld === 'wait' && ldEl === el ? 'fin' : 'ok';
    else { lb.dataset.ld = 'pend'; ldT = setTimeout(() => { if (cur === el && !el.__hq) lb.dataset.ld = 'wait'; }, 300); }
    ldEl = el;
  }
  function hq(el) { if (!el || el.__hq) return; el.__hq = true; if (el === cur) state(); }   // full quality is on screen
  function unhq(el) { if (!el || !el.__hq) return; el.__hq = false; if (el === cur) state(); }     // ...and dropped out again
  let list = [], i = 0, cur = null, busy = false, opener = null;
  // How things move here: a spring with no bounce, started from rest. It gathers speed over its first frames and lands
  // softly. (An ease-out starts at full speed: a tenth of the way in its first frame, which reads as a jump.)
  const spring = (x, v = 0, w = 8) => { const e = Math.exp(-w); return (1 - (1 + (w - v) * x) * Math.exp(-w * x)) / (1 - (1 + w - v) * e); };   // v: the speed it already has
  const EASE_OPEN = x => spring(x);
  // the same as a CSS easing, for sliding between pictures; v is the finger's speed, as a share of the way per duration
  const springCSS = (v = 0) => { const p = []; for (let k = 0; k <= 40; k++) p.push(spring(k / 40, Math.min(7, Math.max(0, v))).toFixed(4)); return `linear(${p.join(',')})`; };
  const LINEAR = !!(window.CSS && CSS.supports && CSS.supports('transition-timing-function', 'linear(0, 1)'));
  let token = 0;                                                   // a newer open makes an older close's clean-up a no-op
  const slideBy = v => ({duration: 520, easing: LINEAR ? springCSS(v) : 'cubic-bezier(.25,.8,.25,1)'});
  // no scrolling behind the viewer, without touching overflow (that re-lays out the page and flickers)
  for (const ev of ['wheel', 'touchmove']) lb.addEventListener(ev, e => { if (lbOpen()) e.preventDefault(); }, {passive: false});

  function fit(t) {                                  // the image's box: as large as the screen allows, thin borders
    const W = innerWidth, H = innerHeight, ar = (+t.dataset.w || 16) / (+t.dataset.h || 9);
    // centred both ways, with the same space above and below (room for the caption line underneath)
    const wide = W > 640, side = wide ? 16 : 0, v = wide ? 46 : 0;
    let w = Math.min(W - side * 2, (H - v * 2) * ar), h = w / ar;
    if (!wide && h > H - 120) { h = H - 120; w = h * ar; }
    w = Math.round(w); h = Math.round(h);
    return {w, h, x: Math.round((W - w) / 2), y: Math.round((H - h) / 2)};
  }
  const at = (el, f, dx = 0, dy = 0, k = 1) => { el.__S = null; el.style.transform = `translate3d(${f.x + dx}px, ${f.y + dy}px, 0) scale(${k})`; };
  // morph keyframes between two states of the slide: the visible window (x, y, w, h) and the image's uniform scale sc
  // (relative to its open size f). Sampled so the crop stays exact at every step; only transforms, so it composites.
  const openState = f => ({x: f.x, y: f.y, w: f.w, h: f.h, sc: 1});
  const tileState = (r, f) => ({x: r.left, y: r.top, w: r.width, h: r.height, sc: Math.max(r.width / f.w, r.height / f.h)});
  function nowState(el) {                             // wherever the slide is right now (mid-morph, mid-drag, mid-slide, open)
    const L = livePose(el); if (L) return L;
    if (el.__S) return {...el.__S};                 // mid-morph: the exact pose, crop included (the box alone loses the crop)
    const b = el.getBoundingClientRect();
    return {x: b.left, y: b.top, w: b.width, h: b.height, sc: b.width / el.__f.w};
  }
  // The morph as a Web Animation: the eased path is sampled into transform keyframes (the frame and, against it, the
  // image), played linearly. Only transforms, so the compositor runs it; the main thread can be busy without a stutter.
  function poseCSS(f, S) {
    const ax = S.w / f.w, ay = S.h / f.h;
    return [`translate3d(${S.x}px, ${S.y}px, 0) scale(${ax}, ${ay})`,
            `translate3d(${(f.w - f.w * S.sc / ax) / 2}px, ${(f.h - f.h * S.sc / ay) / 2}px, 0) scale(${S.sc / ax}, ${S.sc / ay})`];
  }
  function pose(el, S) { const [o, n] = poseCSS(el.__f, S); el.__S = S; el.style.transform = o; el.__in.style.transform = n; }
  const mix = (A, B, p) => ({x: A.x + (B.x - A.x) * p, y: A.y + (B.y - A.y) * p, w: A.w + (B.w - A.w) * p, h: A.h + (B.h - A.h) * p, sc: A.sc + (B.sc - A.sc) * p});
  function morph(el, from, to, D, ease, done) {
    stopMorph(el);
    const N = Math.max(12, Math.round(D / 7)), O = [], I = [];      // (fine enough for a 144 Hz screen)
    for (let k = 0; k <= N; k++) { const [o, n] = poseCSS(el.__f, mix(from, to, ease(k / N))); O.push({transform: o}); I.push({transform: n}); }
    const opt = {duration: D, easing: 'linear', fill: 'forwards'};
    const a = el.animate(O, opt), b = el.__in.animate(I, opt);
    el.__anim = {a, b, from, to, D, ease};
    a.onfinish = () => { if (!el.__anim || el.__anim.a !== a) return; el.__anim = null; pose(el, to); a.cancel(); b.cancel(); if (done) done(); };
  }
  function livePose(el) { const m = el && el.__anim; return m ? mix(m.from, m.to, m.ease(Math.min(1, (m.a.currentTime || 0) / m.D))) : null; }
  function stopMorph(el) { if (!el || !el.__anim) return; const S = livePose(el), m = el.__anim; el.__anim = null; pose(el, S); m.a.cancel(); m.b.cancel(); }
  function unhide(t) { if (!t) return; t.classList.add('back'); t.classList.remove('away'); requestAnimationFrame(() => requestAnimationFrame(() => t.classList.remove('back'))); }
  // The home previews fade their last rows out (a mask on the grid). Over such a tile the stage wears the same fade, in
  // screen space, at strength s (0 = none, 1 = exactly the tile's), blending in and out with the motion. Only the mask's
  // gradient changes, never the image, and the motion itself stays on the compositor.
  let edgeS = 0, edgeRaf = 0;
  function edge(t) {
    const g = t.closest('.preview .grid'); if (!g) return null;
    const fade = parseFloat(getComputedStyle(g.closest('.preview')).getPropertyValue('--fade')) || 200;
    return s => {
      edgeS = s;
      if (s < .002) { stage.style.webkitMaskImage = stage.style.maskImage = ''; return; }
      const b = g.getBoundingClientRect().bottom;
      stage.style.webkitMaskImage = stage.style.maskImage = `linear-gradient(180deg, #000 ${b - fade}px, rgba(0,0,0,${1 - .82 * s}) ${b - 46}px, rgba(0,0,0,${1 - s}) ${b}px)`;
    };
  }
  function edgeRun(fn, sOf, D) {
    cancelAnimationFrame(edgeRaf); if (!fn) return;
    const t0 = performance.now(), step = now => { const k = Math.min(1, (now - t0) / D); fn(sOf(k)); if (k < 1) edgeRaf = requestAnimationFrame(step); };
    fn(sOf(0)); edgeRaf = requestAnimationFrame(step);
  }
  function edgeOff() { cancelAnimationFrame(edgeRaf); edgeS = 0; stage.style.webkitMaskImage = stage.style.maskImage = ''; }
  function hiURL(t, w) {
    const ws = t.dataset.ws.split(',').map(Number), need = w * Math.min(devicePixelRatio || 1, 2.5);
    const pick = ws.find(x => x >= need) || ws[ws.length - 1];
    const im = t.querySelector('img'), avif = im && /\.avif(\?|$)/.test(im.currentSrc || '');
    return t.dataset.full + '-' + pick + (avif ? '.avif' : '.webp') + q(t);
  }
  const warm = new Set();
  function prefetch(t) { if (!t || t.dataset.v) return; const u = hiURL(t, fit(t).w); if (warm.has(u)) return; warm.add(u); const im = new Image(); im.decoding = 'async'; im.src = u; }

  function slide(t) {
    const f = fit(t), el = document.createElement('div'), inn = document.createElement('div');
    el.className = 'lb-slide'; inn.className = 'lb-in'; el.__hq = false;
    el.style.width = f.w + 'px'; el.style.height = f.h + 'px'; inn.style.width = f.w + 'px'; inn.style.height = f.h + 'px'; at(el, f);
    el.appendChild(inn);
    const im = t.querySelector('img');
    const base = new Image(); base.alt = im ? im.alt : ''; base.decoding = 'async';
    base.src = im && im.currentSrc ? im.currentSrc : t.href;           // the tile's own pixels: already decoded
    inn.appendChild(base);
    if (t.dataset.v && !reduce) el.__loop = t;        // its playing video joins once the slide shows (travel)
    else {
      const u = hiURL(t, f.w), path = x => new URL(x, location.href).pathname;
      if (path(u) !== path(base.src)) {
        const hi = new Image(); hi.className = 'hi'; hi.alt = ''; hi.decoding = 'async'; hi.src = u;
        // decoded before the motion starts, it is simply there; otherwise it fades in once the picture has landed (a large
        // image handed to the GPU in the middle of a motion costs it frames)
        const join = () => { if (el.__moving) { el.__moving.push(join); return; } if (el.style.visibility === 'hidden') { hi.style.transition = 'none'; requestAnimationFrame(() => { hi.style.transition = ''; }); } hi.classList.add('on'); hq(el); };
        (hi.decode ? hi.decode() : Promise.resolve()).then(join, join);
        inn.appendChild(hi);
      } else el.__hq = true;
    }
    el.__f = f; el.__t = t; el.__in = inn;
    // a new <img> must decode before it can draw, even when the file is cached: wait for it (briefly) before showing
    const dec = base.decode ? base.decode().catch(() => {}) : Promise.resolve();
    el.__ready = Promise.race([dec, new Promise(r => setTimeout(r, 150))]);
    return el;
  }
  // ── loops in the viewer ──
  // One element travels: the tile's own <video>, already playing, moves into the viewer (moveBefore keeps its state; a
  // same-task re-insert keeps it playing too) and back into its tile when the image lands, still playing. It never
  // pauses, reloads or needs syncing on the way in or out. Full quality is a second video, created only once the morph
  // has finished (nothing competes with the animation), locked onto the travelling one's clock and faded in over it.
  // The travelling one plays on underneath, so if full quality runs out of data it shows through on the same frame.
  // At most two videos decode while viewing; the page's own loops rest (see schedule).
  const mov = (parent, node, next = null) => {
    if (parent.moveBefore && node.isConnected && parent.isConnected) { try { parent.moveBefore(node, next); return; } catch (e) {} }
    parent.insertBefore(node, next);
  };
  function travel(el) {
    const t = el.__loop; if (!t || el.__tv) return;
    const tv = t.querySelector('video'); if (!tv) return;
    const u = loopFile(t), go = () => { attach(t); if (tv.paused) tv.play().catch(() => {}); };
    tv.dataset.keep = 1;
    // not here yet: it comes before everything else (the tile's image shows until it plays)
    if (tv.dataset.ok || !u || store.url(u) || store.failed(u)) go(); else store.want(u, -2, 'viewer').then(() => { if (el.__tv === tv) go(); });
    tv.__home = {parent: tv.parentNode, next: tv.nextSibling};
    mov(el.__in, tv); el.__tv = tv;
  }
  // seconds of data a looping video has ready from where it plays (counting a wrap to the start, all of it if complete)
  function ahead(v) {
    const b = v.buffered, ct = v.currentTime, d = v.duration || 0; let a = 0;
    for (let k = 0; k < b.length; k++) if (b.start(k) <= ct + .05 && b.end(k) >= ct) {
      a = b.end(k) - ct;
      if (b.end(k) >= d - .1) for (let j = 0; j < b.length; j++) if (b.start(j) <= .05) a += b.end(j);
    }
    return a;
  }
  // steer a video's rate in proportion to its lead x (both encodes share timestamps: same clock, same frame)
  function rate(v, x, g) { const k = Math.round(Math.min(1.5, Math.max(.5, 1 - x * g)) * 1000) / 1000; if (v.playbackRate !== k) v.playbackRate = k; }
  // full quality only when it adds detail: the viewer shows the loop clearly larger than the tile's file is (large
  // screens). Otherwise the travelling video is the full picture, and nothing more loads.
  const adds = (f, t) => Math.min(f.w, f.h) * DPR > tierOf(t) * 1.3;   // (a picture up to 30% larger than its file looks the same)
  const needsMaster = (el) => { const t = el.__loop; return !!t && adds(el.__f, t); };
  // ...and only once its file is here, whole (store.js)
  const whole = (v) => { const b = v.buffered, d = v.duration; return d > 0 && b.length > 0 && b.start(0) <= .05 && b.end(b.length - 1) >= d - .15; };
  function startMaster(el) {
    const t = el.__loop, tv = el.__tv; if (!t || !tv || el.__mv || !el.isConnected) return;
    if (!needsMaster(el)) { hq(el); return; }
    const u = fileOf(t.dataset.v + '-m', t);
    if (u && !store.url(u) && !store.failed(u)) {
      el.__mu = u; store.want(u, -1, 'viewer').then(() => { if (cur === el && el.__tv === tv) startMaster(el); }); return;
    }
    const mv = document.createElement('video'); mv.className = 'master'; mv.muted = true; mv.loop = true; mv.playsInline = true; mv.preload = 'auto';
    if (u && store.url(u)) mv.src = store.url(u); else mv.innerHTML = SRC(t.dataset.v + '-m', t);
    el.__in.appendChild(mv); el.__mv = mv;
    const dur = () => mv.duration || 1e9, live = v => !v.paused && v.readyState >= 3;
    const drift = () => { const d = mv.duration || 1, x = mv.currentTime - tv.currentTime; return x - d * Math.round(x / d); };
    let on = false, steer = false, ok = 0, seek = 0, s0 = 0, stuck = 0, last = -1, tlast = -1;
    const cut = () => { mv.playbackRate = 1; ok = 0; on = true; mv.classList.add('on'); hq(el); };
    const drop = () => { mv.style.transition = 'none'; mv.classList.remove('on'); requestAnimationFrame(() => { mv.style.transition = ''; }); on = false; s0 = performance.now(); unhq(el); };
    const tick = () => {
      if (!mv.isConnected) return;
      const now = performance.now(), ref = live(tv) ? tv : null;
      stuck = mv.currentTime === last && !mv.paused ? stuck + 1 : 0; last = mv.currentTime;
      const moving = tv.currentTime !== tlast; tlast = tv.currentTime;
      if (on) {
        if (stuck >= 5 && mv.readyState < 3 && ref && moving) drop();               // out of data: fall back, same frame
        else if (ref && live(mv)) {                                                 // in step; steered only if it drifts
          const x = drift();
          if (steer || Math.abs(x) > .008) { steer = Math.abs(x) > .002; if (steer) rate(mv, x, 6); else mv.playbackRate = 1; }
        }
      } else if (live(mv)) {
        const ready = ahead(mv) >= Math.min(2, (mv.duration || 2) - .2);           // enough data to play on: no flapping
        if (!ref) { if (ready) cut(); }
        else {
          const x = drift();
          if (Math.abs(x) > .4) { if (now - seek > 700) { seek = now; mv.currentTime = (tv.currentTime + .12) % dur(); } }   // too far to steer
          else { if (Math.abs(x) < .002) { if (++ok >= 4 && ready) cut(); } else ok = 0; rate(mv, x, 12); }      // lock within 2 ms
        }
        if (!on && ready && now - s0 > 6000) cut();                                  // never stuck on the lighter one
      }
      requestAnimationFrame(tick);
    };
    mv.addEventListener('canplay', () => {
      if (!mv.isConnected) return;
      mv.currentTime = (tv.currentTime + .3) % dur();
      mv.addEventListener('seeked', () => { mv.play().catch(() => {}); s0 = seek = performance.now(); requestAnimationFrame(tick); }, {once: true});
    }, {once: true});
  }
  const unloadV = x => { x.pause(); x.removeAttribute('src'); x.innerHTML = ''; x.load(); };
  function release(el) {                              // full quality stops; the travelling video goes home, still playing
    if (!el) return;
    if (el.__mu) { store.demote(el.__mu); el.__mu = ''; }       // still on its way: it can wait now
    if (el.__mv) { unloadV(el.__mv); el.__mv = null; }
    const tv = el.__tv; if (!tv) return; el.__tv = null;
    const h = tv.__home; tv.__home = null; delete tv.dataset.keep; tv.playbackRate = 1;
    if (h && h.parent.isConnected) mov(h.parent, tv, h.next && h.next.parentNode === h.parent ? h.next : null);
    if (viewing) { tv.pause(); return; }            // back behind the open viewer (browsing on): it rests until the page shows again
    if (!tv.paused && tv.readyState >= 2 && !tv.classList.contains('on')) {
      tv.style.transition = 'none'; tv.classList.add('on'); requestAnimationFrame(() => { tv.style.transition = ''; });
    }
  }
  function label(f) {
    const t = list[i];
    what.textContent = t.dataset.cap || '';
    when.textContent = t.dataset.date || '';
    const below = f.y + f.h + 12, inside = below + 22 > innerHeight - 6;
    cap.classList.toggle('in', inside);
    cap.style.transform = `translate3d(${Math.max(14, f.x + (inside ? 14 : 0))}px, ${inside ? f.y + f.h - 34 : below}px, 0)`;
    cap.style.maxWidth = Math.max(160, f.w - (inside ? 28 : 0)) + 'px';
    ring.style.transform = `translate3d(${Math.min(innerWidth - 14, f.x + f.w - (inside ? 14 : 0)) - 14}px, ${inside ? f.y + f.h - 31 : below + 3}px, 0)`;   // mirrors the caption's inset
    const show = list.length > 1 && f.x >= 48;
    gl.style.display = gr.style.display = show ? '' : 'none';
    gl.style.transform = `translate3d(${f.x / 2 - 14}px, ${f.y + f.h / 2 - 14}px, 0)`;
    gr.style.transform = `translate3d(${innerWidth - f.x / 2 - 14}px, ${f.y + f.h / 2 - 14}px, 0)`;
  }
  const settled = el => { const m = el.__moving; el.__moving = null; if (m) m.forEach(f => f()); };
  function show(k, dir, v = 0) {                     // v: how fast the finger let go, in pixels per ms
    if (busy || (dir && list.length < 2)) return false;
    i = (k + list.length) % list.length;
    const old = cur, el = slide(list[i]); cur = el;
    stage.appendChild(el); label(el.__f);
    if (old) {
      unhide(old.__t); list[i].classList.add('away');
      if (reduce || !dir) { release(old); old.remove(); travel(el); startMaster(el); }
      else {
        busy = true;
        const W = innerWidth, of = old.__f, nf = el.__f, ox = old.__dx || 0, SLIDE = slideBy(Math.abs(v) * 520 / Math.max(1, W - Math.abs(ox)));
        at(el, nf, dir * W + ox); el.__moving = [];   // waiting off screen until it can draw
        el.__ready.then(() => {
          if (cur !== el) return;
          travel(el);
          if (old.__mv) { unloadV(old.__mv); old.__mv = null; }   // the outgoing one slides away on its travelling video (same frame): two decoding, not four
          old.animate([{transform: `translate3d(${of.x + ox}px, ${of.y}px, 0)`}, {transform: `translate3d(${of.x - dir * W}px, ${of.y}px, 0)`}], {...SLIDE, fill: 'forwards'})
            .onfinish = () => { release(old); old.remove(); };
          at(el, nf);
          el.animate([{transform: `translate3d(${nf.x + dir * W + ox}px, ${nf.y}px, 0)`}, {transform: `translate3d(${nf.x}px, ${nf.y}px, 0)`}], SLIDE).onfinish = () => { busy = false; settled(el); startMaster(el); };
        });
      }
    }
    prefetch(list[(i + 1) % list.length]); prefetch(list[(i - 1 + list.length) % list.length]);
    zone();
    state();
    return true;
  }

  function open(t) {
    const g = t.closest('[data-list]');
    list = ((g && g.__items) || (g ? [...g.querySelectorAll('a.m')] : [t])).filter(x => !x.hidden);
    lb.classList.toggle('solo', list.length < 2);
    token++;
    ui.getAnimations().forEach(a => a.cancel());
    stage.querySelectorAll('.lb-slide').forEach(x => { stopMorph(x); x.getAnimations().forEach(a => a.cancel()); release(x); unhide(x.__t); x.remove(); });
    edgeOff(); if (offScroll) offScroll();
    busy = false; bg.style.opacity = ''; lb.classList.remove('closing');   // nothing from a previous view may block this one
    const tv0 = t.dataset.v && !reduce && t.querySelector('video'); if (tv0) tv0.dataset.keep = 1;   // its video is about to travel: never paused
    opener = t; viewing = true; clearTimeout(coverT); coverT = setTimeout(() => { covered = viewing; schedule(); }, 620); root.classList.add('lb-on'); lb.classList.add('open'); document.dispatchEvent(new Event('viewer:open'));
    const r = t.getBoundingClientRect();
    cur = null; show(list.indexOf(t), 0); zone();
    const el = cur, f = el.__f, my = token;
    el.style.visibility = 'hidden';
    el.__ready.then(() => {                           // decoded: from here on there is always something on screen
      if (my !== token || cur !== el) return;
      void lb.offsetWidth; lb.classList.add('bg-on');      // the backdrop is a CSS fade on this one class: no state to get stuck
      travel(el);                                      // the tile's video joins, playing, in the same frame the tile hides
      if (reduce) { el.style.visibility = ''; t.classList.add('away'); startMaster(el); return; }
      const ed = edge(t), from = tileState(r, f);
      pose(el, from); if (ed) ed(1);                   // first frame: exactly the tile
      el.style.visibility = ''; t.classList.add('away');
      el.__moving = [];
      morph(el, from, openState(f), 560, EASE_OPEN, () => { settled(el); if (cur === el) { at(el, f); el.__in.style.transform = ''; startMaster(el); } });
      if (ed) edgeRun(ed, k => 1 - Math.min(1, EASE_OPEN(k) / .6), 560);       // the soft edge melts away as it grows
      ui.animate([{opacity: 0}, {opacity: 0, offset: .55}, {opacity: 1}], {duration: 720});
      st.animate([{opacity: 0}, {opacity: 0, offset: .55}, {opacity: 1}], {duration: 720});
    });
    try { history.pushState({lb: 1}, ''); } catch (err) {}
    lb.querySelector('.lb-x').focus({preventScroll: true});
    schedule(); idle();
  }
  let offScroll = null, tapClosed = 0;
  function shut() {
    if (!lbOpen() || !cur) return;
    const el = cur, t = el.__t, my = ++token; cur = null; busy = false;
    stage.querySelectorAll('.lb-slide').forEach(x => { if (x !== el) { stopMorph(x); x.getAnimations().forEach(a => a.cancel()); release(x); unhide(x.__t); x.remove(); } });
    const finish = () => {
      if (offScroll) offScroll();
      if (my !== token) { release(el); el.remove(); unhide(t); return; }   // opened again meanwhile: leave it alone
      edgeOff();
      lb.classList.remove('open', 'closing'); root.classList.remove('lb-on');
      ui.getAnimations().forEach(a => a.cancel());
      document.dispatchEvent(new Event('viewer:close')); schedule();
    };
    if (el.style.visibility === 'hidden') {          // closed before it ever showed: nothing to animate back
      release(el); el.remove(); unhide(t); lb.classList.remove('bg-on');
      const tv = t.querySelector('video'); if (tv) delete tv.dataset.keep;
      finish(); return;
    }
    ui.getAnimations().forEach(a => a.cancel());
    ui.animate([{opacity: 0}, {opacity: 0}], {duration: 600, fill: 'forwards'});      // the caption leaves at once
    lb.classList.add('closing'); bg.style.opacity = ''; lb.classList.remove('bg-on');
    viewing = covered = false; clearTimeout(coverT); gap = 30; burst = false; later = setTimeout(schedule, 30);       // the page's loops play again as it comes back into view, in quick turn (all in one instant cost the glide its first frames)
    const f = el.__f, from = nowState(el), r = t.getBoundingClientRect();
    stopMorph(el); el.getAnimations().forEach(a => a.cancel()); el.__in.getAnimations().forEach(a => a.cancel());
    const onScreen = !t.hidden && r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth;
    const soft = !!t.closest('.preview .grid'), ed = edge(t);
    const land = () => {                            // exactly over its tile now: hand over
      if (el.__tv) { release(el); unhide(t); el.remove(); finish(); return; }   // a loop: its own video goes home, playing (same element, same frame)
      release(el); unhide(t);
      // a soft-edged tile is matched exactly (same fade): swap in one frame. Cross-fading two half-transparent copies
      // would stack them and weaken the fade for a moment. Opaque tiles cross-fade, which hides any tiny difference.
      if (reduce || soft) { el.remove(); finish(); return; }
      el.animate([{opacity: 1}, {opacity: 0}], {duration: 140, easing: 'linear', fill: 'forwards'}).onfinish = () => { el.remove(); finish(); };
    };
    if (reduce) return land();
    if (onScreen) {
      // One glide, never restarted, to where the tile was when it began. A scroll meanwhile (the page stays live) is added
      // on top, in step with the glide: none of it at the start (the picture is where the viewer was), all of it at the
      // end, so the picture lands exactly on its tile wherever the page has been scrolled to. (Restarting the glide
      // towards the tile's new place on every scroll event made it hold and lurch.)
      const s0 = edgeS, y0 = scrollY;
      morph(el, from, tileState(r, f), 520, EASE_OPEN, land);
      if (ed) edgeRun(ed, k => s0 + (1 - s0) * Math.max(0, (EASE_OPEN(k) - .35) / .65), 520);     // the soft edge grows in with the glide
      let raf = 0;
      const follow = () => {                       // (after the glide, while the picture hands over to its tile: all of it)
        if (!el.isConnected || my !== token) { raf = 0; return; }
        const m = el.__anim, k = m ? m.ease(Math.min(1, (m.a.currentTime || 0) / m.D)) : 1, dy = scrollY - y0;
        el.style.translate = dy ? `0 ${(-dy * k).toFixed(2)}px` : '';
        raf = requestAnimationFrame(follow);
      };
      raf = requestAnimationFrame(follow);
      offScroll = () => { cancelAnimationFrame(raf); el.style.translate = ''; offScroll = null; };
    } else {                                        // its tile is elsewhere: fade away where it is, about its centre
      const to = {x: from.x + from.w * .02, y: from.y + from.h * .02, w: from.w * .96, h: from.h * .96, sc: from.sc * .96};
      morph(el, from, to, 340, EASE_OPEN, () => { unhide(t); release(el); el.remove(); finish(); });
      el.animate([{opacity: 1}, {opacity: 0}], {duration: 340, easing: 'cubic-bezier(.33,1,.68,1)', fill: 'forwards'});
    }
    (opener && opener === t ? opener : t).focus({preventScroll: true});
  }
  // close at once; the history entry the viewer added is popped alongside (its popstate is then ignored)
  let ownPop = false;
  function close() { shut(); if (history.state && history.state.lb) { ownPop = true; history.back(); } }
  addEventListener('popstate', () => { if (ownPop) { ownPop = false; return; } if (lbOpen()) shut(); });

  document.addEventListener('click', e => {
    const t = e.target.closest('a.m'); if (!t || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button) return;
    e.preventDefault();
    if (performance.now() - tapClosed < 600) return;      // the click a phone sends after a tap that closed the viewer: not meant for the page
    if (!lbOpen() || lb.classList.contains('closing')) open(t);   // a closing viewer hands over at once
  });
  if (fine) document.addEventListener('pointerover', e => { const t = e.target.closest && e.target.closest('a.m'); if (t) prefetch(t); }, {passive: true});
  lb.querySelector('.pv').addEventListener('click', () => show(i - 1, -1));
  lb.querySelector('.nx').addEventListener('click', () => show(i + 1, 1));
  lb.querySelector('.lb-x').addEventListener('click', close);
  addEventListener('keydown', e => {
    if (!lbOpen()) return;
    if (e.key === 'Escape') { e.preventDefault(); close(); }
    else if (e.key === 'ArrowLeft') show(i - 1, -1);
    else if (e.key === 'ArrowRight') show(i + 1, 1);
    else if (e.key === 'Tab') {
      const f = [...lb.querySelectorAll('button')], a = f.indexOf(document.activeElement);
      e.preventDefault(); f[(a + (e.shiftKey ? -1 : 1) + f.length) % f.length].focus();
    }
    idle();
  });
  addEventListener('resize', () => {
    if (!lbOpen() || !cur) return;
    const f = fit(cur.__t); cur.__f = f;
    cur.style.width = cur.__in.style.width = f.w + 'px'; cur.style.height = cur.__in.style.height = f.h + 'px'; at(cur, f); label(f);
  });

  // pointer: anywhere off the image closes, except the generous areas around the side arrows, which move. With no
  // room beside the image (wide images), its outer edge moves instead. Clicking the image itself does nothing.
  function hit(x, y) {
    if (!cur) return 'close';
    const f = cur.__f, inside = x >= f.x && x <= f.x + f.w && y >= f.y && y <= f.y + f.h, multi = list.length > 1;
    if (multi && f.x >= 48 && !inside && Math.abs(y - (f.y + f.h / 2)) < 110) { if (x < f.x) return -1; if (x > f.x + f.w) return 1; }
    if (multi && inside && f.x < 48) { const edge = Math.min(140, f.w * .12); if (x < f.x + edge) return -1; if (x > f.x + f.w - edge) return 1; }
    return inside ? 'none' : 'close';
  }
  let mx = -1, my0 = -1;                            // the mouse's last spot, so the cursor is right the moment the viewer opens
  addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { mx = e.clientX; my0 = e.clientY; } }, {passive: true});
  function zone() { if (mx < 0) { delete stage.dataset.z; return; } const h = hit(mx, my0); stage.dataset.z = h === -1 ? 'l' : h === 1 ? 'r' : h === 'none' ? 'n' : 'c'; }
  stage.addEventListener('pointermove', e => { if (e.pointerType !== 'mouse') return; mx = e.clientX; my0 = e.clientY; zone(); idle(); });
  let idleT = 0;
  function idle() { lb.classList.remove('idle'); clearTimeout(idleT); if (fine) idleT = setTimeout(() => lbOpen() && lb.classList.add('idle'), 2400); }

  // touch: sideways drag moves (the slide follows the finger), downward drag closes; updates are batched per frame
  let sx = 0, sy = 0, dx = 0, dy = 0, axis = '', down = false, moved = false, t0 = 0, ptype = '', pend = 0;
  // the stage handles taps itself, so the click a phone would send afterwards is never needed (and once the viewer is
  // closing it would land on the page underneath and open whatever tile is there)
  stage.addEventListener('touchend', e => { if (e.cancelable) e.preventDefault(); }, {passive: false});
  const paint = () => {
    pend = 0; if (!cur) return;
    const f = cur.__f;
    if (axis === 'x') { const x = list.length < 2 ? dx * .18 : dx; cur.__dx = x; at(cur, f, x); }   // nothing either side: it only gives a little
    else if (axis === 'y') { const k = 1 - Math.min(1, Math.max(0, dy) / innerHeight) * .25; at(cur, f, f.w * (1 - k) / 2, dy + f.h * (1 - k) / 2, k); bg.style.opacity = String(Math.max(0, 1 - Math.max(0, dy) / innerHeight * 1.3)); }   // shrinks about its centre
  };
  stage.addEventListener('pointerdown', e => {
    if (e.button || !cur || busy) return;
    down = true; moved = false; axis = ''; sx = e.clientX; sy = e.clientY; dx = dy = 0; t0 = performance.now(); ptype = e.pointerType;
    stage.setPointerCapture(e.pointerId);
  });
  stage.addEventListener('pointermove', e => {
    if (!down || !cur || ptype === 'mouse') return;
    dx = e.clientX - sx; dy = e.clientY - sy;
    if (!axis && Math.hypot(dx, dy) > 8) axis = Math.abs(dx) > Math.abs(dy) ? 'x' : (dy > 0 ? 'y' : 'n');
    if (!axis || axis === 'n') return;
    if (!moved && cur.__anim) { stopMorph(cur); settled(cur); at(cur, cur.__f); cur.__in.style.transform = ''; }   // a drag takes over a still-opening image
    moved = true; if (!pend) pend = requestAnimationFrame(paint);
  });
  stage.addEventListener('pointerup', e => {
    if (!down) return; down = false;
    if (!cur) return;
    if (moved) stopMorph(cur);
    if (pend) { cancelAnimationFrame(pend); paint(); }
    if (ptype === 'mouse' || !axis || axis === 'n') {
      if (!moved && cur) {
        const h = hit(e.clientX, e.clientY);
        if (h === -1 || h === 1) show(i + h, h); else if (h === 'close') { if (ptype !== 'mouse') tapClosed = performance.now(); close(); } else if (ptype !== 'mouse') lb.classList.toggle('idle');
      }
      return;
    }
    const v = (axis === 'x' ? dx : dy) / Math.max(1, performance.now() - t0), f = cur.__f;
    if (axis === 'x' && (Math.abs(dx) > 70 || Math.abs(v) > .45) && show(i + (dx < 0 ? 1 : -1), dx < 0 ? 1 : -1, v)) {}   // moved on
    else if (axis === 'y' && (dy > 110 || v > .55)) close();
    else { cur.__dx = 0; cur.animate([{transform: cur.style.transform}, {transform: `translate3d(${f.x}px, ${f.y}px, 0) scale(1)`}], {duration: 320, easing: 'cubic-bezier(.2,.8,.2,1)'}); at(cur, f); bg.style.opacity = ''; }
  });
  stage.addEventListener('pointercancel', () => { down = false; if (cur) { at(cur, cur.__f); cur.__dx = 0; } bg.style.opacity = ''; });

})();
