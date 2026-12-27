// Semwise's page, second half: what it tells you, half a mark, know where to be, and everything else. land.js comes first.
//
// What a scene shows never depends on how fast the page goes by: the scroll only says which chapter is being read, and the
// browser then moves each thing to its place by itself (CSS transitions on transform and opacity).
(() => {
  const L = window.__land; if (!L) return; const {$, $$, D, TALL, still, clamp, lerp} = L;
  // something that goes on to its next every so often, while it can be seen and nobody is at it
  function plays(where, every, next) {
    let timer = 0, seen = false, at = false, over = false; const ready = () => seen && !at && !over && !document.hidden && !L.busy && !still.matches;
    const go = (ms = every) => { clearTimeout(timer); where.classList.toggle('plays', ready()); if (ready()) timer = setTimeout(() => { go(ready() && next() || every); }, ms); };
    new IntersectionObserver(es => { seen = es[0].isIntersecting; go(); }, {threshold: .35}).observe(where); document.addEventListener('visibilitychange', () => go()); document.addEventListener('land:quiet', () => go());
    return {go, rest(on) { if (at !== on) { at = on; go(); } }, stop() { over = true; go(); }, get on() { return ready(); }};
  }

  // one character gives way to another: the new one comes from the side the number is going to
  function swap(cell, text, up, quiet) {
    const all = $$('b', cell), was = all.pop(); all.forEach(e => e.remove()); if (was.textContent === text) return; const now = document.createElement('b'); now.textContent = text; if (quiet || still.matches) { cell.replaceChildren(now); return; }
    cell.append(now); now.animate([{transform: `translateY(${up ? 110 : -110}%)`}, {transform: 'none'}], {duration: 460, easing: 'cubic-bezier(.2,1.2,.35,1)'}); was.animate([{transform: 'none'}, {transform: `translateY(${up ? -110 : 110}%)`}], {duration: 230, easing: 'cubic-bezier(.5,0,.9,.5)', fill: 'forwards'}).finished.then(() => was.remove(), () => {});
  }

  // ── what it tells you: a phone on a table, as the semester goes by. Each alert comes in at the top and the others make room, as on
  // Android; the phone's own time goes on with them. Every third one opens by itself, so that nobody has to be told it can be ──
  const news = $('.news'), sc = $('.news .sc'), pile = $('.pile'), rows = $$('li', pile), alerts = $$('.alert', pile), kinds = $$('.kinds a'), times = $$('time', pile), stamps = times.map(t => Date.parse(t.dateTime + 'Z')), app = $('.news .app'), shots = $$('img', app), asides = $$('.aside p'), time = $$('.lk-time i'), date = $('.lk-date'), clock = $('.news .bar span'), N = rows.length, SEEN = 4;
  let told = 3, tall = [], up = false, since = 0;
  // it is asleep until it is come to, then it wakes with what has come in
  new IntersectionObserver((es, o) => { if (es[0].isIntersecting) { o.disconnect(); news.classList.add('waking', 'awake'); setTimeout(() => news.classList.remove('waking'), 2000); } }, {threshold: .3}).observe(news);
  const ago = ms => { const m = (ms < 0 ? ms + 60 * 864e5 : ms) / 6e4; return m < 1 ? 'now' : m < 60 ? Math.floor(m) + 'm' : m < 1440 ? Math.floor(m / 60) + 'h' : m < 10080 ? Math.floor(m / 1440) + 'd' : Math.floor(m / 10080) + 'w'; };
  const says = i => { const d = new Date(stamps[i]); return `${(d.getUTCHours() + 11) % 12 + 1}:${String(d.getUTCMinutes()).padStart(2, '0')}`; }, DAY = {weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC'};
  const measure = () => { tall = rows.map(r => r.offsetHeight); };
  function tell(i, quiet) {
    if (up) shut(); told = i; let y = 0; const gap = tall[0] ? Math.max(2, Math.round(sc.clientWidth / 412 * 3)) : 3;
    for (let age = 0; age < N; age++) {
      const k = (i - age + N) % N, li = rows[k], S = li.style; if (age > SEEN) { li.className = 'wait'; alerts[k].inert = true; continue; }
      li.className = quiet ? 'set' : ''; S.setProperty('--n', age); S.setProperty('--y', Math.round(y) + 'px'); S.setProperty('--o', age < SEEN ? 1 : 0); S.zIndex = N - age; alerts[k].inert = age >= SEEN; alerts[k].style.setProperty('--rt', age ? 7 : 26); alerts[k].style.setProperty('--rb', age === SEEN - 1 ? 26 : 7); times[k].textContent = ago(stamps[i] - stamps[k]); y += tall[k] + gap;
    }
    const t = says(i).padStart(5, '\u2007'); time.forEach((c, k) => { swap(c, t[k], true, quiet); c.classList.toggle('none', t[k] === '\u2007'); }); date.textContent = new Date(stamps[i]).toLocaleDateString('en-GB', DAY);
    kinds.forEach(b => { const on = +b.dataset.k === i; b.classList.toggle('on', on); if (on) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); }); fetch_(i);
  }
  // its screen is fetched and unpacked as the alert comes, not as it's pressed: it used to arrive after the phone had opened
  const got = new Set(), fetch_ = i => { for (const k of [i, (i + 1) % N, (i + 2) % N]) if (near && !got.has(k)) { got.add(k); shots[k].loading = 'eager'; if (shots[k].decode) shots[k].decode().catch(() => got.delete(k)); } }; let near = false;
  const aside = i => asides.forEach(p => p.classList.toggle('on', i < 0 ? !p.dataset.k : +p.dataset.k === i));
  function openUp(i) {
    if (up || i < 0) return; const a = alerts[i].getBoundingClientRect(), s = sc.getBoundingClientRect(); app.classList.add('set'); app.style.setProperty('--t', (a.top - s.top).toFixed(1) + 'px'); app.style.setProperty('--b', (s.bottom - a.bottom).toFixed(1) + 'px'); const its = alerts[i].cloneNode(true); its.tabIndex = -1; its.setAttribute('aria-hidden', 'true'); $('.alert', app)?.remove(); $('.app-b', app).append(its);
    up = true; shots.forEach((m, k) => { m.classList.toggle('on', k === i); }); clock.textContent = says(told); void app.offsetWidth; app.classList.remove('set'); void app.offsetWidth; sc.classList.add('open'); news.classList.add('open'); aside(i); home.tabIndex = 0; pile.inert = true; since = 0;
  }
  function shut() { if (!up) return; up = false; { const k = shots.findIndex(m => m.classList.contains('on')), its = rows[k], t = pile.offsetTop + parseFloat(its.style.getPropertyValue('--y') || 0); app.style.setProperty('--t', t + 'px'); app.style.setProperty('--b', sc.clientHeight - t - its.offsetHeight + 'px'); }      // to where it lies, though it may have been pressed on its way there
    sc.classList.remove('open'); news.classList.remove('open'); aside(-1); home.tabIndex = -1; pile.inert = false; }
  const home = $('.home'), telling = plays(news, 3000, () => { if (up) { shut(); return 1100; } if (++since > 2) { openUp(told); return 4200; } tell((told + 1) % N); });
  const byHand = () => { telling.rest(true); clearTimeout(back); back = setTimeout(() => telling.rest(false), up ? 9000 : 4000); }; let back = 0;
  alerts.forEach((b, i) => { b.onclick = () => { openUp(i); byHand(); }; }); app.onclick = home.onclick = () => { shut(); byHand(); }; kinds.forEach(b => { b.onclick = e => { e.preventDefault(); const i = +b.dataset.k; if (i === told && !up) openUp(i); else tell(i); byHand(); }; b.onkeydown = e => { if (e.key === ' ') { e.preventDefault(); b.click(); } }; }); addEventListener('keydown', e => { if (e.key === 'Escape' && up) { shut(); byHand(); } });
  sc.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') { clearTimeout(back); telling.rest(true); } }); sc.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') telling.rest(false); }); news.addEventListener('focusin', e => { if (e.target.matches(':focus-visible')) telling.rest(true); }); news.addEventListener('focusout', () => telling.rest(false));
  new IntersectionObserver((es, o) => { if (es[0].isIntersecting) { near = true; fetch_(told); o.disconnect(); } }, {rootMargin: '120% 0px'}).observe(news);

  // ── half a mark: every answer is the app's own, looked up ──
  const board = $('.board'), range = $('#final'), squares = $$('.hundred i'), stops = $$('.stops button'), letterEl = $('#letter'), gpa = $('#cgpa'), note = $('#note'), steps = $$('.dial button'); let letter = '', total = 0, sliding = 0, touched = false;
  const NEED = stops.map(b => [b.textContent, +b.dataset.to]).sort((p, q) => p[1] - q[1]), a_ = l => (/^[AF]/.test(l) ? 'An ' : 'A ') + l;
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
    board.classList.add('seen'); if (still.matches) return; 
    setTimeout(() => { if (touched) return; const b = steps[1]; b.classList.add('on'); setTimeout(() => b.classList.remove('on'), 240); range.value = +range.value + .5; grade(); if (!touched) note.textContent = 'Half a mark more: 79.5 rounds to 80, and 80 is an A-.'; }, 2300);
  }

  // ── know where to be: the day goes by, or is picked ──
  const day = $('.day'), roomEls = $$('.room'), whens = $$('.when button'); let room = 0;
  const be = i => { roomEls.forEach((e, k) => { e.classList.toggle('on', k === i); e.classList.toggle('gone', k === room && k !== i); }); whens.forEach((w, k) => { w.classList.toggle('on', k === i); if (k === i) w.setAttribute('aria-current', 'true'); else w.removeAttribute('aria-current'); }); room = i; };
  const passing = plays(day, 3600, () => be((room + 1) % 3)); whens.forEach((w, k) => { w.onclick = () => { if (k !== room) be(k); passing.stop(); }; });

  // ── the semester, a chapter at a time: the one that crosses the middle of the screen is being read. Its piece leaves the phone for its place
  // under the words; before the phone turns to the next one's screen it is back in its own. Two of each piece, only ever one to be seen: under
  // the words it goes with the page, on its way home with the phone, so wherever the page is flung it lands where it lay ──
  const chs = $$('.ch'), turns = $('.turns'), pages = $$('.turn'), lifts = pages.map((_, i) => $('.l' + i, turns)), pieces = chs.map(c => $('.piece', c)), holes = pages.map(p => $('.hole', p)); let which = 0, page = 0, busy = false, inAir = null;
  const turn = i => { page = i; turns.classList.toggle('day-lit', !!chs[i].dataset.light); pages.forEach((p, k) => { p.classList.toggle('on', k === i); p.classList.toggle('was', k < i); }); };
  const wait = ms => new Promise(r => setTimeout(r, ms)), frame = () => new Promise(r => requestAnimationFrame(r)), isOut = k => !lifts[k] || pieces[k].classList.contains('on'), SPRING = getComputedStyle(document.documentElement).getPropertyValue('--soft') || 'ease-out';
  // from one place to the other, straight, on the browser's own thread
  const between = (a, b) => `translate3d(${(a.left + a.width / 2 - b.left - b.width / 2).toFixed(2)}px,${(a.top + a.height / 2 - b.top - b.height / 2).toFixed(2)}px,0) scale(${(a.width / b.width).toFixed(5)})`, HOLE = 372 / 375.8;
  const slot = k => { const r = holes[k].getBoundingClientRect(), w = r.width * HOLE, h = w * r.height / r.width; return new DOMRect(r.left + (r.width - w) / 2, r.top + (r.height - h) / 2, w, h); };
  function out(k) { const p = pieces[k]; if (!lifts[k]) return; const to = p.getBoundingClientRect(), from = slot(k); p.classList.add('on'); pages[k].classList.add('lifted'); if (!still.matches) inAir = p.animate([{transform: between(from, to)}, {transform: 'none'}], {duration: 760, easing: SPRING}); }
  async function homeward(k) {
    const l = lifts[k], p = pieces[k]; if (!l || !p.classList.contains('on')) return; const from = p.getBoundingClientRect(), to = slot(k), seen = from.bottom > 0 && from.top < innerHeight; if (inAir) inAir.cancel(); inAir = null;
    if (seen && !still.matches) { l.style.setProperty('--wide', p.offsetWidth + 'px'); l.classList.add('on'); p.classList.remove('on'); const own = l.getBoundingClientRect(), a = l.animate([{transform: between(from, own)}, {transform: between(to, own)}], {duration: 340, easing: 'cubic-bezier(.45,0,.2,1)', fill: 'forwards'}); await a.finished.catch(() => {}); await frame(); pages[k].classList.remove('lifted'); l.classList.remove('on'); a.cancel(); }
    else { p.classList.remove('on'); pages[k].classList.remove('lifted'); }
  }
  // first the piece goes back, then the screen turns, then the next one's comes out. However far the page is flung meanwhile, it goes on to the one being read
  async function show(i, at) { which = i; if (at) { turn(i); return; } if (busy) return; busy = true; while (page !== which || !isOut(page)) { if (page !== which) { await homeward(page); const to = which; if (to !== page) { turn(to); await wait(still.matches ? 0 : 380); } if (which !== to) continue; } if (isOut(page)) break; out(page); } busy = false; }
  const reading = new IntersectionObserver(es => { for (const e of es) if (e.isIntersecting) { if (TALL.matches) continue; show(+e.target.dataset.k); } }, {rootMargin: '-50% 0px -50% 0px'}); chs.forEach(c => reading.observe(c)); show(0, true);
  // on a phone each rises into its place, once
  const rising = new IntersectionObserver(es => { for (const e of es) if (e.isIntersecting && TALL.matches) { e.target.classList.add('on'); rising.unobserve(e.target); } }, {threshold: .22}); pieces.forEach(p => rising.observe(p));
  new IntersectionObserver((es, o) => { if (es[0].isIntersecting) { for (const m of $$('.rest img')) if (m.offsetParent) { m.loading = 'eager'; if (m.decode) m.decode().catch(() => {}); } turns.classList.add('ready'); o.disconnect(); } }, {rootMargin: '100% 0px'}).observe($('.rest'));

  // Both phones sit on whole points of this very screen. Between two of them, as they came to lie on a screen at 125%, the browser moved
  // the drawn phone by a part of a point whenever something on it began to move, and back when it was done
  function seat() {
    const d = devicePixelRatio || 1, q = v => Math.round(v * d) / d; document.documentElement.style.setProperty('--px', 1 / d + 'px');
    for (const [box, it, from] of [[$('.news .show'), $('.news .ph'), null], [turns, turns, $('.stick')]]) { box.style.removeProperty('--w'); it.style.left = it.style.top = ''; const r = it.getBoundingClientRect(); if (!r.width) continue; box.style.setProperty('--w', Math.floor(r.width * d) / d + 'px'); const p = it.getBoundingClientRect(), m = new DOMMatrix(getComputedStyle(it).transform), x = p.left - m.e, y = p.top - m.f - (from ? from.getBoundingClientRect().top : -scrollY); it.style.left = (q(x) - x).toFixed(3) + 'px'; it.style.top = (q(y) - y).toFixed(3) + 'px'; }
  }
  const again = () => { seat(); measure(); tell(told, true); void pile.offsetWidth; }; let wide = L.wide();
  let high = innerHeight, dense = devicePixelRatio; addEventListener('resize', () => { if (L.wide() !== wide || devicePixelRatio !== dense || (innerHeight !== high && !TALL.matches)) { wide = L.wide(); high = innerHeight; dense = devicePixelRatio; again(); } }); if (document.fonts) document.fonts.ready.then(again); again();

  // things that happen once, as they come into view
  const enter = new IntersectionObserver(es => { for (const e of es) if (e.isIntersecting) { e.target.classList.add('up'); enter.unobserve(e.target); } }, {threshold: .14}); $$('.kin, .grew').forEach(e => enter.observe(e)); new IntersectionObserver((es, o) => { if (es[0].isIntersecting) { shown(); o.disconnect(); } }, {threshold: .4}).observe(board);

  L.scenes = {tell, openUp, shut, show, be, grade, telling, passing, get up() { return up; }, get told() { return told; }, get which() { return which; }, get room() { return room; }, get turning() { return busy; }};
  // ?fps: a small readout, to be looked at on a slow phone. Frames a second, the longest frame, and how far the sky has stepped down
  if (/[?&]fps/.test(location.search)) {
    const b = document.body.appendChild(document.createElement('div')); b.style.cssText = 'position:fixed;z-index:99;left:8px;top:8px;padding:6px 10px;border-radius:10px;background:#000c;color:#fff;font:600 13px/1.4 monospace;pointer-events:none;white-space:pre'; let n = 0, worst = 0, t = performance.now(), last = t, low = 999, all = [];
    const f = ms => { const g = ms - last; last = ms; n++; worst = Math.max(worst, g); all.push(g); if (all.length > 900) all.shift(); if (ms - t > 1000) { const fps = Math.round(n * 1000 / (ms - t)); low = Math.min(low, fps); const s = [...all].sort((x, y) => x - y); b.textContent = `${fps} fps  lowest ${low}\nlongest ${Math.round(worst)} ms  95% ${Math.round(s[Math.floor(s.length * .95)])} ms\nsky ${L.sky ? L.sky.step : 'none'} at ${L.sky ? L.sky.q : 0}  screen ${innerWidth}x${innerHeight} at ${devicePixelRatio}  memory ${navigator.deviceMemory || '?'}`; n = 0; worst = 0; t = ms; } requestAnimationFrame(f); }; requestAnimationFrame(f);
  }
})();
