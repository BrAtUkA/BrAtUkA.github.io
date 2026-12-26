/* The loop store: how a loop's file gets here, and stays. A <video> fed from the network decides for itself when to
   fetch the rest, stops when that comes late, and leaves keeping the file to the browser's cache, which lets go of large
   ones (always, in a private window): the same 12 MB came down again on the next page. So the page fetches loops itself:
   - in pieces of 1 MB, a few at once, the most wanted first (media.js says which)
   - each piece is kept as it is in (Cache Storage), so a download cut short carries on where it stopped, on any page
   - a loop plays while its file arrives (MediaSource), from the moment everything still missing, of all the loops playing
     that way, will be here before the pictures need it at the speed the line has shown (can): it starts early and
     never stops for data. One whose file is here, from an earlier page or visit, plays from a blob
   Where Cache Storage is refused the pieces are kept for the page only. Where MediaSource can't take the file (Safari's
   .mp4), a loop starts when all of it is in. Where a file can't be had, media.js gives the <video> its address.
   window.__store: url(u) can(u, sec, at) feed(u) want(u, rank, why) order(map) demote(u) quiet(on) busy() failed(u) */
(() => {
  const PIECE = 1024 * 1024, AT_ONCE = 3, LATER = 1e6;    // ranks from LATER on wait for a quiet page
  const box = (() => { try { return window.caches ? caches.open('loops-1').catch(() => null) : Promise.resolve(null); } catch (e) { return Promise.resolve(null); } })();
  const kept = new Map(), jobs = new Map(), lost = new Set(), flying = new Set();
  const S = window.__store = {bytes: 0, later: 0};        // over the network on this page: all of it, and the part fetched ahead
  let calm = false, holdT = 0, held = false;
  const FEED = 'video/webm; codecs="av01.0.08M.10"', feeds = !!(window.MediaSource && MediaSource.isTypeSupported && MediaSource.isTypeSupported(FEED));
  const pieceKey = (u, k) => u + (u.includes('?') ? '&' : '?') + 'piece=' + k;
  const typeOf = u => /\.mp4(\?|$)/.test(u) ? 'video/mp4' : 'video/webm';
  const count = j => Math.ceil(j.size / PIECE);

  // how fast the line is: bytes per ms over the last 3 s in which something was on its way
  const log = []; let lastAt = 0;
  const heard = n => { const now = performance.now(); log.push([Math.min(500, now - lastAt), n]); lastAt = now; let t = 0; for (let i = log.length - 1; i >= 0; i--) { t += log[i][0]; if (t > 3000) { log.splice(0, i); break; } } };
  const speed = () => { let t = 0, n = 0; for (const [a, b] of log) { t += a; n += b; } return n > 60000 ? n / Math.max(1, t) : 0; };

  function have(j, blob) {
    if (!kept.has(j.u)) kept.set(j.u, URL.createObjectURL(blob.type === typeOf(j.u) ? blob : new Blob([blob], {type: typeOf(j.u)})));
    jobs.delete(j.u); j.done(kept.get(j.u)); pump();
  }
  async function begin(j) {                               // here from an earlier page or visit?
    const b = await box, hit = b && await b.match(j.u).catch(() => null);
    if (hit) return have(j, await hit.blob());
    j.open = true; pump();
  }
  const next = j => { if (!j.size) return j.claimed.has(0) ? -1 : 0; for (let k = 0; k * PIECE < j.size; k++) if (!j.claimed.has(k)) return k; return -1; };
  function pump() {
    if (held || document.prerendering) return;            // (a page prepared unseen takes only what is already here: the visible page may be fetching the same)
    while (flying.size < AT_ONCE) {
      const j = [...jobs.values()].filter(x => x.open && (x.rank < LATER || calm) && next(x) >= 0).sort((a, b) => a.rank - b.rank)[0];
      if (!j) return;
      piece(j, next(j));
    }
  }
  async function piece(j, k) {
    const f = {j, k, ac: new AbortController()}; if (!flying.size) lastAt = performance.now(); flying.add(f); j.claimed.add(k);
    const parts = j.parts[k] = [];
    try {
      const b = await box, key = pieceKey(j.u, k), old = b && await b.match(key).catch(() => null);
      if (old) { j.size = j.size || +old.headers.get('x-size'); parts.push(new Uint8Array(await old.arrayBuffer())); }
      else {
        const r = await fetch(j.u, {headers: {Range: `bytes=${k * PIECE}-${(k + 1) * PIECE - 1}`}, signal: f.ac.signal, cache: 'no-store', priority: j.rank < LATER ? 'auto' : 'low'});
        if (r.status !== 206) throw new Error('status ' + r.status);
        j.size = +(r.headers.get('content-range') || '').split('/')[1] || 0; if (!j.size) throw new Error('no size');
        pump();                                           // its size is known: its next pieces can be asked for
        const rd = r.body.getReader();
        for (;;) { const {done, value} = await rd.read(); if (done) break; parts.push(value); S.bytes += value.length; if (j.rank >= LATER) S.later += value.length; heard(value.length); if (j.eat) j.eat(); tell(); }
        if (parts.reduce((n, x) => n + x.length, 0) !== Math.min(PIECE, j.size - k * PIECE)) throw new Error('short');
        if (b && j.size > PIECE) b.put(key, new Response(new Blob(parts), {headers: {'x-size': String(j.size)}})).catch(() => {});
      }
      j.full[k] = true;
    } catch (e) {
      j.claimed.delete(k); if (j.fed && j.fed[0] === k && j.fed[1] > 0) j.broken = true; else j.parts[k] = null;     // (already partly played from: that player starts over once the file is whole)
      if (e.name !== 'AbortError' && ++j.fails > 2) { jobs.delete(j.u); lost.add(j.u); j.done(null); }
      else if (e.name !== 'AbortError') { j.open = false; setTimeout(() => { j.open = true; pump(); }, 600 * j.fails); }
    }
    flying.delete(f);
    if (j.eat) j.eat();
    if (jobs.get(j.u) === j && j.size && j.full.filter(Boolean).length === count(j)) finish(j); else { pump(); tell(); }
  }
  async function finish(j) {
    const blob = new Blob(j.parts.flat(), {type: typeOf(j.u)}); have(j, blob);
    const b = await box; if (!b) return;
    try {
      await b.put(j.u, new Response(blob, {headers: {'content-type': typeOf(j.u)}}));
      // its pieces, and any older version of the same file, can go
      const path = new URL(j.u).pathname; for (const q of await b.keys()) if (new URL(q.url).pathname === path && q.url !== j.u) await b.delete(q);
    } catch (e) {}
  }
  let toldT = 0; const tell = () => { if (!toldT && S.onmore) toldT = setTimeout(() => { toldT = 0; S.onmore(); }, 60); };

  // ── playing while it arrives ──
  const run = j => { let n = 0; for (let k = 0; j.parts[k]; k++) { for (const p of j.parts[k]) n += p.length; if (!j.full[k]) break; } return n; };      // bytes here without a gap, from the start
  S.can = (u, sec, at = 0) => {
    const j = jobs.get(u), v = speed(); if (!j || !feeds || !j.size || !sec || !v || j.broken || typeOf(u) !== 'video/webm') return false;
    const here = run(j), secs = here / j.size * sec - at; let left = j.size - here;
    for (const o of jobs.values()) if (o !== j && o.eat && o.rank < 0) left += o.size - run(o);         // the others playing this way need the line too
    return here > 60000 && secs > .5 && left / v / 1000 < .7 * secs;
  };
  S.feed = u => {
    const j = jobs.get(u), ms = new MediaSource(), src = URL.createObjectURL(ms); let sb = null; j.fed = [0, 0];
    j.eat = () => {
      if (!sb || sb.updating || ms.readyState !== 'open' || j.broken) return;
      let [k, i] = j.fed; while (j.full[k] && i >= j.parts[k].length) { k++; i = 0; } j.fed = [k, i];
      if (j.size && k >= count(j)) { j.eat = null; try { ms.endOfStream(); } catch (e) {} return; }
      const p = j.parts[k] && j.parts[k][i]; if (!p) return;
      try { sb.appendBuffer(p); j.fed = [k, i + 1]; } catch (e) { j.broken = true; try { ms.endOfStream('decode'); } catch (er) {} }
    };
    ms.addEventListener('sourceopen', () => { sb = ms.addSourceBuffer(FEED); sb.addEventListener('updateend', () => j.eat && j.eat()); j.eat && j.eat(); }, {once: true});
    j.rank = -3; pump(); return src;
  };

  // ── what media.js asks ──
  S.url = u => kept.get(u);
  S.failed = u => lost.has(u);
  S.want = (u, rank, why) => {
    if (kept.has(u)) return Promise.resolve(kept.get(u));
    if (lost.has(u)) return Promise.resolve(null);
    let j = jobs.get(u);
    if (j) { if (rank < j.rank) { j.rank = rank; pump(); } return j.end; }
    j = {u, rank, why, open: false, size: 0, parts: [], full: [], claimed: new Set(), fails: 0}; j.end = new Promise(r => { j.done = r; });
    jobs.set(u, j); if (window.__media) window.__media(u, why); begin(j).catch(() => { j.open = true; pump(); });
    return j.end;
  };
  // what is wanted now, most wanted first: anything asked for on screen that no longer is waits for a quiet page
  S.order = map => { for (const j of jobs.values()) { if (map.has(j.u)) j.rank = map.get(j.u); else if (j.why === 'on screen') j.rank = LATER; } pump(); };
  S.demote = u => { const j = jobs.get(u); if (j) j.rank = LATER; };
  S.busy = () => [...jobs.values()].some(j => j.rank < LATER);
  S.quiet = on => { calm = on; if (on) pump(); };
  const cut = () => { for (const f of flying) f.ac.abort(); };
  // a click on its way to another page has the line to itself; leaving, nothing is left running (it would keep the page
  // out of the back/forward cache)
  addEventListener('click', e => {
    const a = e.target.closest && e.target.closest('a[href]'); if (!a || e.defaultPrevented || a.classList.contains('m') || a.target || e.metaKey || e.ctrlKey || e.button || a.origin !== location.origin || a.pathname === location.pathname) return;
    held = true; cut(); clearTimeout(holdT); holdT = setTimeout(() => { held = false; pump(); }, 5000);
  });
  addEventListener('pagehide', () => { held = true; cut(); });
  addEventListener('pageshow', () => { held = false; clearTimeout(holdT); pump(); });
  document.addEventListener('prerenderingchange', pump);
})();
