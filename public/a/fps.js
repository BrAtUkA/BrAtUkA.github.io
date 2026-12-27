// ?fps on Semwise's page: how each movement went on this very device, in a few lines to be photographed. Only fetched when asked for.
// For every movement: pictures a second, how many came late (more than half a picture's time after they were due), the longest wait, and
// for how long the page itself was busy meanwhile. Late pictures with a page that wasn't busy mean that the graphics chip is what is slow.
(() => {
  const root = document.documentElement, S = new Map(), gaps = [], ORDER = ['Opening', 'Scrolling', 'Card opens', 'Card closes', 'Credit card out', 'in the hand', 'Credit card home']; let last = 0, y = scrollY, scrolled = -1e9, was = '', busy = [], fresh = true;
  const b = document.createElement('div'); b.style.cssText = 'position:fixed;z-index:999;left:6px;right:6px;top:6px;max-width:460px;padding:8px 10px;border-radius:12px;background:#000d;color:#fff;font:500 11.5px/1.45 ui-monospace,monospace;pointer-events:none;white-space:pre-wrap';
  const now = ms => {
    const L = window.__land, c = document.querySelector('.bc'), k = c && c.__card; if (root.classList.contains('opening')) return ORDER[0]; if (L && L.way) return L.way > 0 ? ORDER[2] : ORDER[3];
    if (k && k.out) return k.b.closing ? ORDER[6] : k.b.open.at < .985 ? ORDER[4] : ORDER[5]; if (scrollY !== y) { y = scrollY; scrolled = ms; } return ms - scrolled < 160 ? ORDER[1] : '';
  };
  try { new PerformanceObserver(l => { for (const e of l.getEntries()) { const s = [...(e.scripts || [])].sort((a, b) => b.duration - a.duration)[0]; busy.push([e.startTime, e.startTime + e.duration, s ? `${s.sourceFunctionName || s.invoker || ''} ${(s.sourceURL || '').split('/').pop().split('?')[0]}` : '']); } }).observe({type: 'long-animation-frame', buffered: true}); } catch (e) {}
  const show = () => {
    if (!document.body) return; if (!b.isConnected) document.body.append(b); const G = [...gaps].sort((p, q) => p - q), beat = G[G.length >> 2] || 16.7, W = window.__land && __land.sky, lines = [`${Math.round(1000 / beat)} a second  ${innerWidth}x${innerHeight} at ${+devicePixelRatio.toFixed(2)}  memory ${navigator.deviceMemory || '?'}  sky ${W ? W.step : '-'}`];
    for (const n of ORDER) { const s = S.get(n); if (!s || s.n < 3) continue; const late = s.g.filter(g => g > beat * 1.5).length, held = busy.filter(([a, z]) => s.at.some(([p, q]) => z > p && a < q)).sort((p, q) => q[1] - q[0] - p[1] + p[0])[0]; lines.push(`${n.padEnd(17)}${String(Math.round(s.n * 1000 / s.ms)).padStart(3)} fps  late ${String(Math.round(late / s.n * 100)).padStart(2)}%  longest ${Math.round(Math.max(...s.g))}${held ? `\n   busy ${Math.round(held[1] - held[0])} ms ${held[2]}`.slice(0, 64) : ''}`); }
    b.textContent = lines.join('\n');
  };
  const f = ms => {
    const g = last ? ms - last : 0; last = ms; const n = now(ms);
    if (g && g < 1500) { if (gaps.length < 2000) gaps.push(g); if (was) { let s = S.get(was); if (!s) S.set(was, s = {n: 0, ms: 0, g: [], at: []}); s.n++; s.ms += g; s.g.push(g); const a = s.at[s.at.length - 1]; if (a && ms - a[1] < 200) a[1] = ms; else s.at.push([ms - g, ms]); fresh = true; } }
    if (!n && was) setTimeout(show, 260); else if (!n && fresh && gaps.length > 30) { fresh = false; show(); } was = n; requestAnimationFrame(f);      // (written only when nothing moves: writing costs a picture too)
  };
  requestAnimationFrame(f);
})();
