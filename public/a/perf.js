/* ?perf: the recorder's panel and stutter capture (a/vt.js keeps the log and the page-change records; it loads this
   only when ?perf has been added to a URL in this tab). Records:
   - every long frame (over 50 ms) with what ran in it (script, style and layout, rendering), and which phase it fell
     in: load / intro, transition, scroll or idle
   - every gap of over 50 ms between drawn frames (the GPU or compositor falling behind shows here too)
   - the machine and the hero's state
   Copy puts the whole log on the clipboard to paste; Clear empties it; × turns the recorder off. */
(() => {
  const log = window.__plog; if (!log) return;
  const html = document.documentElement, T0 = performance.timeOrigin;
  let introAt = Infinity; (window.__introDone || Promise.resolve()).then(() => { introAt = performance.now(); log(`${location.pathname}: intro over at ${Math.round(introAt)} ms`); hero(); });
  const scrolls = []; addEventListener('scroll', () => { scrolls.push(performance.now()); if (scrolls.length > 400) scrolls.splice(0, 200); }, { passive: true });
  const vts = []; let vtOn = 0;
  new MutationObserver(() => { const on = html.classList.contains('vt'); if (on && !vtOn) vtOn = performance.now(); if (!on && vtOn) { vts.push([vtOn, performance.now()]); vtOn = 0; } })
    .observe(html, { attributes: true, attributeFilter: ['class'] });
  const phase = (t) => {
    if ((vtOn && t >= vtOn) || vts.some(([a, b]) => t >= a - 20 && t <= b)) return 'transition';
    if (t < introAt) return 'load/intro';
    if (scrolls.some((s) => t >= s - 50 && t <= s + 350)) return 'scroll';
    return 'idle';
  };
  const ms = (x) => Math.round(x);

  // the machine, once per page
  const ua = navigator.userAgentData ? navigator.userAgentData.brands.map((b) => b.brand + ' ' + b.version).filter((b) => !/Not/.test(b)).join(', ') : navigator.userAgent;
  let st = {}; try { st = { gfx: localStorage.getItem('gfx'), glcost: localStorage.getItem('glcost') }; } catch (e) {}
  log(`page ${location.pathname} | ${ua} | ${innerWidth}x${innerHeight} @${devicePixelRatio}x | cores ${navigator.hardwareConcurrency || '?'}, memory ${navigator.deviceMemory || '?'} GB | gfx ${st.gfx}, glass setup ${st.glcost} ms${navigator.connection ? ' | net ' + navigator.connection.effectiveType + (navigator.connection.saveData ? ' save-data' : '') : ''}`);
  // where a fresh load's time goes: server, HTML, parsing, first paint, and every file that held the first render
  // Back or Forward that loaded the page again instead of restoring it from the back/forward cache: Chrome's reasons
  (() => {
    const nv = performance.getEntriesByType('navigation')[0]; if (!nv || nv.type !== 'back_forward' || !nv.notRestoredReasons) return;
    const out = [], walk = (n) => { if (!n) return; (n.reasons || []).forEach((r) => out.push((r.reason || r) + (n.src ? ' in ' + n.src : ''))); (n.children || []).forEach(walk); };
    walk(nv.notRestoredReasons);
    log(`  not restored from the back/forward cache: ${out.length ? out.join(', ') : 'no reason given'}`);
  })();
  const loadLine = () => {
    const nv = performance.getEntriesByType('navigation')[0]; if (!nv || nv.activationStart > 0 || nv.type === 'back_forward') return;
    const fcp = (performance.getEntriesByName('first-contentful-paint')[0] || {}).startTime;
    const rb = performance.getEntriesByType('resource').filter((r) => r.renderBlockingStatus === 'blocking').map((r) => `${r.name.split('/').pop().split('?')[0]} ${ms(r.responseEnd)}`);
    log(`  load: response starts ${ms(nv.responseStart)} ms, HTML done ${ms(nv.responseEnd)}, parsed ${ms(nv.domInteractive)}, DOMContentLoaded ${ms(nv.domContentLoadedEventEnd)}, first paint ${fcp ? ms(fcp) : '?'}, load ${ms(nv.loadEventEnd)}, via ${nv.nextHopProtocol || '?'}${rb.length ? ' | render-blocking: ' + rb.join(', ') : ''}`);
  };
  if (document.readyState === 'complete') setTimeout(loadLine, 0); else addEventListener('load', () => setTimeout(loadLine, 0));
  const hero = () => { const d = window.__heroDiag; if (d) log(`  hero: ${d.mode}${d.why && d.why.length ? ' (' + d.why.join('; ') + ')' : ''}, ${d.renderer}, ${d.fps || ''}`); };
  addEventListener('pagehide', hero);

  // long frames, with what ran in them
  try {
    new PerformanceObserver((list) => list.getEntries().forEach((x) => {
      if (x.duration < 50) return;
      const render = x.renderStart ? x.startTime + x.duration - x.renderStart : 0, sl = x.styleAndLayoutStart ? x.startTime + x.duration - x.styleAndLayoutStart : 0;
      const sc = x.scripts.filter((s) => s.duration > 4).map((s) => `${(s.sourceURL || 'inline').split('/').pop().split('?')[0]}:${s.sourceFunctionName || '(top)'} ${s.invokerType} ${ms(s.duration)}ms${s.forcedStyleAndLayoutDuration > 4 ? ` (forced layout ${ms(s.forcedStyleAndLayoutDuration)})` : ''}`).join(', ');
      log(`long frame at ${ms(x.startTime)} ms [${phase(x.startTime)}] ${ms(x.duration)} ms: rendering ${ms(render)}, style/layout ${ms(sl)}${sc ? ' | ' + sc : ''}`);
    })).observe({ type: 'long-animation-frame', buffered: true });
  } catch (e) { log('long-animation-frame not supported'); }

  // gaps between drawn frames (catches GPU / compositor stalls that never show as main-thread work)
  let last = 0; const gaps = [];
  // a page frozen in the back/forward cache, or a hidden tab, is not a stall
  addEventListener('pageshow', () => { last = 0; }); document.addEventListener('visibilitychange', () => { last = 0; });
  const raf = (t) => {
    if (last && t - last > 50 && document.visibilityState === 'visible') gaps.push([last, t - last]);
    last = t; requestAnimationFrame(raf);
  };
  requestAnimationFrame(raf);
  setInterval(() => { if (!gaps.length) return; const g = gaps.splice(0);
    const by = {}; g.forEach(([t, d]) => { const p = phase(t); (by[p] = by[p] || []).push(d); });
    Object.entries(by).forEach(([p, ds]) => log(`frame gaps [${p}]: ${ds.length}× (worst ${ms(Math.max(...ds))} ms, ${ds.map(ms).slice(0, 12).join(' ')}${ds.length > 12 ? ' …' : ''})`)); }, 2000);

  // every picture and video file this page downloads (or takes from the cache), with why it was asked for (a/media.js:
  // on screen, ahead, viewer, intent), and any file downloaded a second time in this visit
  try {
    let seen = {}; try { seen = JSON.parse(sessionStorage.getItem('perf-dl') || '{}'); } catch (e) {}
    const per = {}; let flushT = 0;
    const flush = () => { Object.entries(per).forEach(([u, x]) => {
      const name = u.split('/').pop().split('?')[0], mb = (x.b / 1e6).toFixed(2), wy = (window.__mediaWhy || {})[u];
      log(`  media: ${name} ${x.b ? mb + ' MB' : 'from cache'}${wy ? ' (' + wy + ')' : ''}${x.b && seen[u] && seen[u] !== location.pathname ? ' AGAIN (first on ' + seen[u] + ')' : ''}`);
      if (x.b && !seen[u]) seen[u] = location.pathname; delete per[u]; });
      try { sessionStorage.setItem('perf-dl', JSON.stringify(seen)); } catch (e) {} };
    new PerformanceObserver((list) => list.getEntries().forEach((x) => {
      if (!/\/a\/m\/[^?]+\.(webm|mp4|avif|webp)/.test(x.name)) return;
      if (/\.(avif|webp)/.test(x.name) && !x.transferSize) return;          // pictures: only real downloads
      const k = x.name; (per[k] = per[k] || { b: 0 }).b += x.transferSize || 0;
      clearTimeout(flushT); flushT = setTimeout(flush, 1500);
    })).observe({ type: 'resource', buffered: true });
    addEventListener('pagehide', flush);
  } catch (e) { /* no resource timing */ }

  // the panel
  const report = () => { let a = []; try { a = JSON.parse(sessionStorage.getItem('perf-log') || '[]'); } catch (e) {}
    const t = (x) => new Date(x).toISOString().slice(11, 23);
    return ['bratuka.dev perf report ' + new Date().toISOString(), ...a.map(([x, m]) => t(x) + '  ' + m)].join('\n'); };
  const p = document.createElement('div');
  p.style.cssText = 'position:fixed;left:10px;bottom:10px;z-index:2147483001;display:flex;gap:6px;align-items:center;font:12px/1 ui-monospace,monospace;color:#ece6e3;background:#000d;border:1px solid #333;border-radius:6px;padding:6px 8px;view-transition-name:perf-panel';
  const n = document.createElement('span'), b = (txt, fn) => { const x = document.createElement('button'); x.textContent = txt; x.style.cssText = 'font:inherit;color:#060405;background:#ece6e3;border:0;border-radius:4px;padding:4px 8px;cursor:pointer'; x.onclick = fn; p.appendChild(x); return x; };
  p.appendChild(n);
  const count = () => { try { n.textContent = 'perf · ' + JSON.parse(sessionStorage.getItem('perf-log') || '[]').length + ' entries'; } catch (e) {} };
  const cp = b('Copy', () => { const r = report();
    (navigator.clipboard ? navigator.clipboard.writeText(r) : Promise.reject()).then(() => { cp.textContent = 'Copied'; setTimeout(() => { cp.textContent = 'Copy'; }, 1500); }, () => {
      const ta = document.createElement('textarea'); ta.value = r; ta.style.cssText = 'position:fixed;inset:10% 10%;z-index:2147483002;font:11px monospace'; document.body.appendChild(ta); ta.select(); ta.onblur = () => ta.remove(); }); });
  b('Clear', () => { try { sessionStorage.setItem('perf-log', '[]'); } catch (e) {} count(); });
  b('×', () => { try { sessionStorage.removeItem('perf'); } catch (e) {} p.remove(); });
  const put = () => { document.body.appendChild(p); count(); setInterval(count, 1000); };
  if (document.body) put(); else addEventListener('DOMContentLoaded', put);
})();
