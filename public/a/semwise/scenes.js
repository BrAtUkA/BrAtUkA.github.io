// Semwise's page, second half: what it tells you, half a mark, know where to be, and everything else. land.js comes first.
//
// No scene here is driven by scrolling: one that is can be flung past, and was. Each is a screen high, shows all it has at
// once, and plays by itself while it is in sight; a hand on it stops it. What changes is which one is on: the browser then
// moves each to its place by itself (CSS transitions on transform and opacity).
(() => {
  const L = window.__land; if (!L) return; const {$, $$, D, TALL, still, clamp, lerp} = L;
  // something that goes on to its next every so often, while it can be seen and nobody is at it
  function plays(where, every, next) {
    let timer = 0, seen = false, at = false, over = false; const ready = () => seen && !at && !over && !document.hidden && !L.busy && !still.matches;
    const go = (ms = every) => { clearTimeout(timer); where.classList.toggle('plays', ready()); if (ready()) timer = setTimeout(() => { if (ready()) next(); go(); }, ms); };
    new IntersectionObserver(es => { seen = es[0].isIntersecting; go(); }, {threshold: .35}).observe(where); document.addEventListener('visibilitychange', () => go()); document.addEventListener('land:quiet', () => go());
    return {go, rest(on) { if (at !== on) { at = on; go(); } }, stop() { over = true; go(); }, get on() { return ready(); }};
  }

  // ── what it tells you: each one rises from below, and pushes those before it up and away. Four are there at any moment ──
  const news = $('.news'), pile = $('.pile'), rows = $$('li', pile), kinds = $$('.kinds b'), times = $$('time', pile), stamps = times.map(t => Date.parse(t.dateTime + 'Z')), N = rows.length, SEEN = 4; let told = 3, tall = [], space = 1e4;
  const ago = ms => { const m = (ms < 0 ? ms + 60 * 864e5 : ms) / 6e4; return m < 1 ? 'now' : m < 60 ? Math.floor(m) + 'm' : m < 1440 ? Math.floor(m / 60) + 'h' : m < 10080 ? Math.floor(m / 1440) + 'd' : Math.floor(m / 10080) + 'w'; };
  const size = age => 1 - Math.min(age, SEEN) * .05, gap = () => TALL.matches ? 9 : 13;
  function tell(i, quiet) {
    told = i; let y = 0;
    for (let age = 0; age < N; age++) {
      const k = (i - age + N) % N, li = rows[k], h = tall[k] * size(age), S = li.style; if (age > SEEN) { li.className = 'wait'; $('.alert', li).inert = true; continue; }
      li.className = quiet ? 'set' : ''; S.setProperty('--y', -Math.round(y) + 'px'); S.setProperty('--s', size(age).toFixed(3)); const over = age === SEEN || y + h > space + h * .22; S.setProperty('--o', over ? 0 : [1, .96, .86, .66][age]); S.zIndex = N - age; $('.alert', li).inert = over; times[k].textContent = ago(stamps[i] - stamps[k]); y += h + gap();
    }
    kinds.forEach(b => b.classList.toggle('on', +b.dataset.k === i));
  }
  // as high as four usual neighbours are, and always so: nothing under it moves. Where the four are long, the oldest goes sooner
  const measure = () => { pile.style.width = ''; pile.style.width = Math.floor(pile.getBoundingClientRect().width / 2) * 2 + 'px'; for (const b of $$('.alert', pile)) { b.style.height = ''; b.style.height = Math.ceil(parseFloat(getComputedStyle(b).height)) + 'px'; } tall = rows.map(r => r.offsetHeight); const all = rows.map((_, i) => { let h = 0; for (let a = 0; a < SEEN; a++) h += tall[(i - a + N) % N] * size(a) + (a ? gap() : 0); return h; }).sort((a, b) => a - b); space = Math.ceil(all[Math.floor(N * .6)]); pile.style.height = space + 'px'; pile.style.left = pile.style.top = ''; const r = pile.getBoundingClientRect(), D = devicePixelRatio || 1, off = v => (Math.round(v * D) / D - v).toFixed(4) + 'px'; pile.style.left = off(r.left); pile.style.top = off(r.top + scrollY); };      // on whole points of the screen, so that an alert that comes home is the very picture that left
  const telling = plays(news, 2600, () => tell((told + 1) % N));
  pile.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') telling.rest(true); }); pile.addEventListener('pointerleave', () => telling.rest(false)); pile.addEventListener('focusin', e => telling.rest(e.target.matches(':focus-visible'))); pile.addEventListener('focusout', () => telling.rest(false));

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

  // ── know where to be: the day goes by, or is picked ──
  const day = $('.day'), roomEls = $$('.room'), whens = $$('.when button'); let room = 0;
  const be = i => { roomEls.forEach((e, k) => { e.classList.toggle('on', k === i); e.classList.toggle('gone', k === room && k !== i); }); whens.forEach((w, k) => { w.classList.toggle('on', k === i); if (k === i) w.setAttribute('aria-current', 'true'); else w.removeAttribute('aria-current'); }); room = i; };
  const passing = plays(day, 3600, () => be((room + 1) % 3)); whens.forEach((w, k) => { w.onclick = () => { if (k !== room) be(k); passing.stop(); }; });

  // ── everything else: ten names, all in sight, and one phone. It goes round by itself until a hand is on it ──
  const rest = $('.rest'), list = $('.names'), names = $$('li', list), abouts = $$('.about p'), reel = $('.reel'); let which = 0, aim = -1, freed = 0;
  function turn(i) { which = i; names.forEach((e, k) => { e.classList.toggle('on', k === i); e.style.setProperty('--below', k > i ? 1 : 0); }); abouts.forEach((e, k) => e.classList.toggle('on', k === i)); if (TALL.matches) list.scrollTo({left: names[i].offsetLeft - names[0].offsetLeft, behavior: still.matches ? 'instant' : 'smooth'}); }
  function show(i, at) { aim = i; clearTimeout(freed); freed = setTimeout(() => { aim = -1; }, 900); turn(i); reel.scrollTo({left: reel.children[i].offsetLeft, behavior: at || still.matches ? 'instant' : 'smooth'}); }
  const going = plays(rest, 4200, () => show((which + 1) % names.length)); names.forEach((e, k) => { $('button', e).onclick = () => { going.stop(); show(k); }; });
  reel.addEventListener('scroll', () => { const i = clamp(Math.round(reel.scrollLeft / Math.max(1, reel.clientWidth)), 0, names.length - 1); if (aim >= 0) { if (i === aim && Math.abs(reel.scrollLeft - reel.children[i].offsetLeft) < 2) aim = -1; return; } if (i !== which) turn(i); }, {passive: true});
  for (const k of ['pointerdown', 'wheel', 'touchstart']) reel.addEventListener(k, e => { if (k !== 'wheel' || Math.abs(e.deltaX) > Math.abs(e.deltaY)) { aim = -1; going.stop(); } }, {passive: true});
  list.addEventListener('keydown', e => { const by = {ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1}[e.key]; if (!by) return; e.preventDefault(); going.stop(); const i = (which + by + names.length) % names.length; show(i); $('button', names[i]).focus({preventScroll: true}); });
  new IntersectionObserver((es, o) => { if (es[0].isIntersecting) { $$('img', reel).forEach(m => { m.loading = 'eager'; }); o.disconnect(); } }, {rootMargin: '100% 0px'}).observe(rest);

  const again = () => { measure(); tell(told, true); void pile.offsetWidth; show(which, true); }; let wide = L.wide();
  addEventListener('resize', () => { if (L.wide() !== wide) { wide = L.wide(); again(); } }); if (document.fonts) document.fonts.ready.then(again); again();

  // things that happen once, as they come into view
  const enter = new IntersectionObserver(es => { for (const e of es) if (e.isIntersecting) { e.target.classList.add('up'); enter.unobserve(e.target); } }, {threshold: .14}); $$('.kin').forEach(e => enter.observe(e)); new IntersectionObserver((es, o) => { if (es[0].isIntersecting) { shown(); o.disconnect(); } }, {threshold: .4}).observe(board);

  L.scenes = {tell, turn, show, be, grade, telling, passing, going, get told() { return told; }, get which() { return which; }, get room() { return room; }};
  // ?fps: a small readout, to be looked at on a slow phone. Frames a second, the longest frame, and how far the sky has stepped down
  if (/[?&]fps/.test(location.search)) {
    const b = document.body.appendChild(document.createElement('div')); b.style.cssText = 'position:fixed;z-index:99;left:8px;top:8px;padding:6px 10px;border-radius:10px;background:#000c;color:#fff;font:600 13px/1.4 monospace;pointer-events:none;white-space:pre'; let n = 0, worst = 0, t = performance.now(), last = t, low = 999, all = [];
    const f = ms => { const g = ms - last; last = ms; n++; worst = Math.max(worst, g); all.push(g); if (all.length > 900) all.shift(); if (ms - t > 1000) { const fps = Math.round(n * 1000 / (ms - t)); low = Math.min(low, fps); const s = [...all].sort((x, y) => x - y); b.textContent = `${fps} fps  lowest ${low}\nlongest ${Math.round(worst)} ms  95% ${Math.round(s[Math.floor(s.length * .95)])} ms\nsky ${L.sky ? L.sky.step : 'none'} at ${L.sky ? L.sky.q : 0}  screen ${innerWidth}x${innerHeight} at ${devicePixelRatio}  memory ${navigator.deviceMemory || '?'}`; n = 0; worst = 0; t = ms; } requestAnimationFrame(f); }; requestAnimationFrame(f);
  }
})();
