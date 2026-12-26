// Semwise's page, second half: what it tells you, half a mark, know where to be, and everything else. land.js comes first.
//
// The scenes read where the page is; they never move it. What a scroll changes is which one is on: the browser then moves
// each to its place by itself (CSS transitions on transform and opacity), so nothing here runs while nothing changes.
(() => {
  const L = window.__land; if (!L) return; const {$, $$, D, T, TALL, still, clamp, lerp} = L;
  // how far a pinned section has been scrolled through, 0 to 1; null while it is out of sight
  const through = (e, spare = 0) => { const r = e.getBoundingClientRect(); return r.bottom < -spare || r.top > innerHeight + spare ? null : clamp(-r.top / Math.max(1, r.height - innerHeight)); };
  const goTo = (e, i, n) => { const r = e.getBoundingClientRect(); scrollTo({top: scrollY + r.top + (r.height - innerHeight) * (n > 1 ? (i + .5) / n : 0), behavior: still.matches ? 'instant' : 'smooth'}); };

  // ── what it tells you: each one rises from below, and pushes those before it up and away ──
  const news = $('.news'), rows = $$('.pile li'), says = $$('.says p'), times = $$('.pile time'), stamps = times.map(t => Date.parse(t.dateTime + 'Z')); let told = -1, tall = [];
  const ago = ms => { const m = ms / 6e4; return m < 1 ? 'now' : m < 60 ? Math.floor(m) + 'm' : m < 1440 ? Math.floor(m / 60) + 'h' : m < 10080 ? Math.floor(m / 1440) + 'd' : Math.floor(m / 10080) + 'w'; };
  function tell(i) {
    if (i === told) return; told = i; const room = $('.pile').clientHeight, gap = TALL.matches ? 9 : 14; let y = 0;
    for (let k = rows.length - 1; k >= 0; k--) {
      const li = rows[k], age = i - k; li.classList.toggle('on', age === 0); li.classList.toggle('old', age > 0); if (age < 0) { li.style.zIndex = 0; continue; }
      const s = Math.max(.7, 1 - age * .055), h = tall[k] * s, over = y + h - room;       // no room left above: it is on its way out
      li.style.zIndex = rows.length - age; li.style.setProperty('--y', -y.toFixed(1) + 'px'); li.style.setProperty('--s', s.toFixed(3)); li.style.setProperty('--o', over > h * .35 ? 0 : age > 3 ? 0 : [1, .94, .8, .55][age]); $('.alert', li).inert = over > h * .35 || age > 3; times[k].textContent = ago(stamps[i] - stamps[k]); y += h + gap;
    }
    says.forEach((p, k) => p.classList.toggle('on', k === i));
  }
  // three are there by the time it fills the screen, so that it is never met empty; the rest come one by one
  const arrived = () => { const y = news.getBoundingClientRect().top / innerHeight; return y > .72 ? 0 : y > .5 ? 1 : y > .25 ? 2 : 3; };
  const measure = () => { tall = rows.map(r => r.offsetHeight); };
  $$('.alert').forEach(b => { b.onclick = () => L.openSheet(+b.dataset.i, b); });

  // ── half a mark: every answer is the app's own, looked up ──
  const board = $('.board'), range = $('#final'), squares = $$('.hundred i'), stops = $$('.stops button'), letterEl = $('#letter'), gpa = $('#cgpa'), note = $('#note'), steps = $$('.dial button'); let letter = '', total = 0, sliding = 0, touched = false;
  const NEED = stops.map(b => [b.textContent, +b.dataset.to]).sort((p, q) => p[1] - q[1]), a_ = l => (/^[AF]/.test(l) ? 'An ' : 'A ') + l;
  // one character gives way to another: the new one comes from the side the number is going to
  function swap(cell, text, up, quiet) {
    const all = $$('b', cell), was = all.pop(); all.forEach(e => e.remove()); if (was.textContent === text) return; const now = document.createElement('b'); now.textContent = text; if (quiet || still.matches) { cell.replaceChildren(now); return; }
    cell.append(now); now.animate([{transform: `translateY(${up ? 110 : -110}%)`}, {transform: 'none'}], {duration: 460, easing: 'cubic-bezier(.2,1.2,.35,1)'}); was.animate([{transform: 'none'}, {transform: `translateY(${up ? -110 : 110}%)`}], {duration: 230, easing: 'cubic-bezier(.5,0,.9,.5)', fill: 'forwards'}).finished.then(() => was.remove(), () => {});
  }
  function grade(quiet) {
    const v = +range.value, i = Math.round(v * 2), l = D.letter[i], to = D.total[i], up = to >= total; range.style.setProperty('--v', v * 2 + '%'); $('#f').textContent = v; range.setAttribute('aria-valuetext', `${v} of 50, ${a_(l).toLowerCase().split(' ')[0]} ${l}, CGPA ${D.cgpa[i]}`);
    squares.forEach((s, k) => { const n = k + 1, c = n === to ? 'edge' : n <= D.earned ? 'got' : n < to ? 'will' : n <= D.highest ? 'can' : ''; if (s.className !== c) s.className = c; });
    if (l !== letter) { swap(letterEl, l, up, quiet); letter = l; stops.forEach(b => { if (b.textContent === l) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); }); }
    [...D.cgpa[i]].forEach((c, k) => swap(gpa.children[k], c, up, quiet)); $('#total').textContent = $('#will').textContent = total = to;
    const next = NEED.find(([, n]) => n > v); note.textContent = l === 'F' ? `Under 50 of 100 fails. Passing takes ${D.letter.indexOf('D') / 2} of 50.` : next ? `${a_(next[0])} takes ${next[1]} of 50.` : `${NEED[NEED.length - 1][1]} is enough for an A.`;
  }
  const slide = (to, long = 480) => { cancelAnimationFrame(sliding); const from = +range.value, t0 = performance.now(); const f = ms => { const u = still.matches ? 1 : clamp((ms - t0) / long); range.value = Math.round(lerp(from, to, 1 - Math.pow(1 - u, 3)) * 2) / 2; grade(); if (u < 1) sliding = requestAnimationFrame(f); }; sliding = requestAnimationFrame(f); };
  range.addEventListener('input', () => { touched = true; cancelAnimationFrame(sliding); grade(); }); stops.forEach(b => { b.onclick = () => { touched = true; slide(+b.dataset.to); }; });
  steps.forEach(b => { b.onclick = () => { touched = true; cancelAnimationFrame(sliding); range.value = +range.value + +b.dataset.by; grade(); }; }); grade(true);
  // one mark pointed at: the squares it earned
  const each = $$('.each button'), point = b => {
    each.forEach(e => e.classList.toggle('on', e === b)); board.classList.toggle('one', !!b); if (!b) { grade(true); return; } const from = +b.dataset.from, to = +b.dataset.to;
    squares.forEach((s, k) => { const a = clamp(from - k), z = clamp(to - k); s.classList.toggle('hit', z > a); if (z > a) { s.style.setProperty('--a', a * 100 + '%'); s.style.setProperty('--z', z * 100 + '%'); } }); note.textContent = b.dataset.say + '.';
  };
  let pinned = null; for (const b of each) { b.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') point(b); }); b.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') point(pinned); }); b.onclick = () => { touched = true; pinned = pinned === b ? null : b; point(pinned); }; }
  range.addEventListener('pointerdown', () => { if (pinned) { pinned = null; point(null); } }); steps.concat(stops).forEach(b => b.addEventListener('pointerdown', () => { if (pinned) { pinned = null; point(null); } }));
  // the first time it is seen the squares come in, and then half a mark is added by itself: a B+ becomes an A-
  function shown() {
    board.classList.add('seen'); if (still.matches) return; board.style.setProperty('--wave', '26ms'); setTimeout(() => board.style.setProperty('--wave', '0ms'), 1300);
    setTimeout(() => { if (touched) return; const b = steps[1]; b.classList.add('on'); setTimeout(() => b.classList.remove('on'), 240); range.value = +range.value + .5; grade(); if (!touched) note.textContent = 'Half a mark more: 79.5 rounds to 80, and 80 is an A-.'; }, 2300);
  }

  // ── know where to be ──
  const day = $('.day'), roomEls = $$('.room'), whens = $$('.when > div'); let room = 0;
  function days(q) { q *= 3; const i = Math.min(2, Math.floor(q)); whens.forEach((w, k) => w.style.setProperty('--p', clamp(q - k).toFixed(3))); if (i === room) return; room = i; roomEls.forEach((e, k) => { e.classList.toggle('on', k === i); e.classList.toggle('gone', k < i); }); whens.forEach((w, k) => w.classList.toggle('on', k === i)); }

  // ── everything else, on one phone ──
  const rest = $('.rest'), names = $$('.names li'), reel = $('.reel'); let which = -1;
  function turn(i) {
    if (i === which) return; which = i; const tall = TALL.matches;
    names.forEach((e, k) => { const d = k - i, far = Math.abs(d); e.classList.toggle('on', !d); e.style.setProperty('--d', d); e.style.setProperty('--below', d > 0 ? 1 : 0); e.style.setProperty('--o', d === 0 ? 1 : (d < 0 ? [0, .5, .22] : [0, .56, .34, .18])[far] || 0); if (tall) e.style.setProperty('--sx', xs[k] - xs[i]); e.inert = !tall && (d < -2 || d > 3); }); reel.style.setProperty('--at', i);
  }
  let xs = []; const spread = () => { let x = 0; xs = names.map(e => { const was = x; x += $('button', e).offsetWidth + 24; return was; }); };
  names.forEach((e, k) => { $('button', e).onclick = () => goTo(rest, k, names.length); });
  new IntersectionObserver((es, o) => { if (es[0].isIntersecting) { $$('img', reel).forEach(m => { m.loading = 'eager'; }); o.disconnect(); } }, {rootMargin: '150% 0px'}).observe(rest);

  // ── reading where the page is ──
  let due = 0;
  const read = () => {
    due = 0; let q = through(news, 200); if (q !== null) tell(Math.min(rows.length - 1, arrived() + Math.floor(q * (rows.length - 3)))); q = through(day); if (q !== null) days(q); q = through(rest, 200); if (q !== null) turn(Math.min(names.length - 1, Math.floor(q * names.length)));
  }, look = () => { if (!due) due = requestAnimationFrame(read); };
  addEventListener('scroll', look, {passive: true}); const again = () => { measure(); spread(); told = which = -1; tell(0); turn(0); told = which = -1; read(); if (told < 0) tell(0); if (which < 0) turn(0); }; let wide = innerWidth, high = innerHeight;
  addEventListener('resize', () => { if (innerWidth !== wide || Math.abs(innerHeight - high) > 160) { wide = innerWidth; high = innerHeight; again(); } }); if (document.fonts) document.fonts.ready.then(again); again();

  // things that happen once, as they come into view
  const enter = new IntersectionObserver(es => { for (const e of es) if (e.isIntersecting) { if (e.target === board) shown(); else e.target.classList.add('up'); enter.unobserve(e.target); } }, {threshold: .14}); $$('.kin').forEach(e => enter.observe(e)); new IntersectionObserver((es, o) => { if (es[0].isIntersecting) { shown(); o.disconnect(); } }, {threshold: .4}).observe(board);

  L.scenes = {tell, turn, grade, get told() { return told; }, get which() { return which; }};

  // ?fps: a small readout, to be looked at on a slow phone. Frames a second, the longest frame, and how far the sky has stepped down
  if (/[?&]fps/.test(location.search)) {
    const b = document.body.appendChild(document.createElement('div')); b.style.cssText = 'position:fixed;z-index:99;left:8px;top:8px;padding:6px 10px;border-radius:10px;background:#000c;color:#fff;font:600 13px/1.4 monospace;pointer-events:none;white-space:pre'; let n = 0, worst = 0, t = performance.now(), last = t, low = 999, all = [];
    const f = ms => { const g = ms - last; last = ms; n++; worst = Math.max(worst, g); all.push(g); if (all.length > 900) all.shift(); if (ms - t > 1000) { const fps = Math.round(n * 1000 / (ms - t)); low = Math.min(low, fps); const s = [...all].sort((x, y) => x - y); b.textContent = `${fps} fps  lowest ${low}\nlongest ${Math.round(worst)} ms  95% ${Math.round(s[Math.floor(s.length * .95)])} ms\nsky ${L.sky ? L.sky.step : 'none'} at ${L.sky ? L.sky.q : 0}  screen ${innerWidth}x${innerHeight} at ${devicePixelRatio}  memory ${navigator.deviceMemory || '?'}`; n = 0; worst = 0; t = ms; } requestAnimationFrame(f); }; requestAnimationFrame(f);
  }
})();
