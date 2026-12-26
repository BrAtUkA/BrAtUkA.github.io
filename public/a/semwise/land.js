// Semwise's page: the cards on the landing and what each opens, the sky's day, and the scenes under them. Built by
// scripts/gen_semwise.py; how it all should behave is in docs/semwise/PLAN.md.
//
// Rules this file keeps:
//   - Nothing on the landing answers the pointer but the one card under it: it turns to face you, and that is all.
//   - A card isn't tilted by hand. It is turned by where it hangs, as if all were flying out of the word.
//   - What opens is one movement on one spring: the card, the panel growing from under it, and the words.
//   - Scrolling is never held. The scenes read where the page is; they don't move it.
(() => {
  const $ = (s, e = document) => e.querySelector(s), $$ = (s, e = document) => [...e.querySelectorAll(s)];
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), lerp = (a, b, t) => a + (b - a) * t, ease = t => t * t * (3 - 2 * t), DEG = Math.PI / 180;
  const still = matchMedia('(prefers-reduced-motion: reduce)'), TALL = matchMedia('(max-width:860px) and (orientation:portrait)');
  const root = document.documentElement, D = JSON.parse($('#data').textContent), {Spring} = Card, kind = root.dataset.kind;
  const hero = $('.hero'), stage = $('.stage'), mid = $('.mid'), keep = $('.keep');

  // ── the sky: one shape and one pace for the whole page, and a day of colours ──
  const DAY = Sky.LOOKS.profile, look = (main, low, mid, high, glow) => ({...DAY, main: Sky.hex(main), low: Sky.hex(low), mid: Sky.hex(mid), high: Sky.hex(high), glow: Sky.hex(glow)});
  const TONES = [DAY, look(0x5F8CD8, 0x08256F, 0x2B66D2, 0x638CD6, 0x103C9F), look(0x4D70C4, 0x0A1A5E, 0x2850BE, 0x5C79C8, 0x142F8E), look(0x8B74C9, 0x1A1052, 0x5742B4, 0xE59AA0, 0x3A2388), look(0x3F4490, 0x0B0C30, 0x2C2F86, 0x7F7CC4, 0x1A1C5E), look(0x2C3A72, 0x070A20, 0x1D3576, 0x7E93C6, 0x10204E)];
  const parts = ['.hero', '.day', '.marks', '.own', '.more', '.end'].map(s => $(s)); let tone = DAY, hour = null, toned = -1;
  const sky = Sky.live($('.sky'), {shape: {...DAY, turn: 180, band: 1.05, depth: 1.66, relief: .6, front: 1.4}, tone: () => tone});
  const clockOf = () => { let h = 0; for (let i = 1; i < parts.length; i++) h += ease(clamp((innerHeight * .95 - parts[i].getBoundingClientRect().top) / innerHeight)); return h; };
  const light = v => { v = Math.round(v * 60) / 60; if (v === toned) return; toned = v; const i = Math.min(TONES.length - 2, Math.floor(v)); tone = Sky.mix(TONES[i], TONES[i + 1], v - i); if (sky) sky.again(); };

  // ── the cards ──
  const ORDER = [0, 1, 5, 2, 3, 4, 6, 7];                    // who leaves the pack first
  const T = $$('.thing').map((el, i) => {
    const d = D.things[i], S = (pace, give) => new Spring(pace, give);
    return {el, i, h: d.h, top: d.y, at: d.at, phone: d.phone, x: S(9, .8), y: S(9, .8), roll: S(9, .7), face: S(12, .9), lean: [S(12, 1), S(12, 1)], press: S(26, 1), go: S(7.6, .74), wait: .34 + ORDER.indexOf(i) * .04, phase: i * 1.7, over: null, hand: null, now: null, ate: false};
  });
  for (const t of T) {
    const el = t.el, spot = e => { const r = el.getBoundingClientRect(); return [clamp((e.clientX - r.left) / r.width * 2 - 1, -1, 1), clamp((e.clientY - r.top) / r.height * 2 - 1, -1, 1)]; };
    el.addEventListener('dragstart', e => e.preventDefault()); el.addEventListener('contextmenu', e => { if (t.hand && t.hand.touch) e.preventDefault(); });
    el.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') t.over = spot(e); }); el.addEventListener('pointerleave', () => { t.over = null; });
    el.addEventListener('focus', () => { if (el.matches(':focus-visible')) t.over = [0, 0]; }); el.addEventListener('blur', () => { t.over = null; });
    el.addEventListener('pointerdown', e => { if (e.button) return; t.ate = false; warm(t.i); t.hand = {id: e.pointerId, touch: e.pointerType === 'touch', x: e.clientX, y: e.clientY, from: [t.x.at, t.y.at], grip: spot(e), d: [0, 0], last: [0, 0], v: [0, 0], moved: false, trail: [[e.timeStamp, e.clientX, e.clientY]]}; t.press.to = 1; });
    el.addEventListener('pointermove', e => {
      const n = t.hand; if (e.pointerType === 'mouse' && !n) t.over = spot(e); if (!n || e.pointerId !== n.id) return;
      n.d = [e.clientX - n.x, e.clientY - n.y]; n.trail.push([e.timeStamp, e.clientX, e.clientY]); while (n.trail.length > 2 && e.timeStamp - n.trail[0][0] > 90) n.trail.shift();
      if (!n.moved && Math.hypot(...n.d) > 7) { n.moved = true; el.classList.add('held'); try { el.setPointerCapture(n.id); } catch (er) {} }
    });
    const up = (e, lost) => {
      const n = t.hand; if (!n || e.pointerId !== n.id) return; t.hand = null; el.classList.remove('held'); t.press.to = t.x.to = t.y.to = t.roll.to = 0; t.ate = n.moved;
      if (n.moved && !lost) { const a = n.trail[0], dt = Math.max(8, e.timeStamp - a[0]) / 1000; t.x.speed = clamp((e.clientX - a[1]) / dt, -1800, 1800); t.y.speed = clamp((e.clientY - a[2]) / dt, -1800, 1800); }
    };
    el.addEventListener('pointerup', e => up(e)); el.addEventListener('pointercancel', e => up(e, true));
    el.addEventListener('click', e => { if (e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); if (t.ate) { t.ate = false; return; } openSheet(t.i); });
  }
  // the opening: the cards come up as a pack behind the word, and are dealt out. Whoever scrolls, presses or types has them at once
  const pack = new Spring(9.5, .8); let begun = 0, dealt = !root.classList.contains('opening'); pack.to = 1;
  const deal = () => { if (dealt) return; dealt = true; pack.rest(1); for (const t of T) t.go.rest(1); root.classList.remove('opening'); go(); };
  if (dealt) { pack.rest(1); for (const t of T) t.go.rest(1); } else for (const k of ['wheel', 'touchmove', 'keydown', 'pointerdown']) addEventListener(k, deal, {passive: true, once: true});

  function cards(dt, W, H) {
    const tall = TALL.matches, box = stage.getBoundingClientRect(), under = tall ? mid.offsetTop + mid.offsetHeight : 0, free = H - under, k = tall ? Math.min(W / 412, free / 366) : clamp(Math.min(W / 1920, H / 945), .4, 1.3), gone = still.matches ? 0 : clamp(-box.top / H); pack.step(dt);
    for (const t of T) {
      const P = tall ? t.phone && [t.phone[0], t.phone[1] * 100, t.phone[2], .7] : t.at; if (!P) { t.now = null; t.el.style.visibility = 'hidden'; t.el.style.display = 'none'; continue; } t.el.style.display = '';
      const n = t.hand, near = P[3]; if (!dealt && begun > t.wait) t.go.to = 1;
      if (n && n.moved) { if (dt > 0) { const g = 1 - Math.exp(-dt * 12); for (const i of [0, 1]) { n.v[i] += ((n.d[i] - n.last[i]) / dt - n.v[i]) * g; n.last[i] = n.d[i]; } } t.roll.to = clamp((n.grip[0] * n.v[1] - n.grip[1] * n.v[0]) / 4200, -.16, .16) + clamp(n.v[0] / 12000, -.06, .06); t.x.rest(n.from[0] + n.d[0]); t.y.rest(n.from[1] + n.d[1]); }
      const over = !!(t.over || n) && cur === null; t.face.to = over ? 1 : 0; t.lean[0].to = over && t.over && !still.matches ? t.over[0] : 0; t.lean[1].to = over && t.over && !still.matches ? t.over[1] : 0;
      for (const s of [t.x, t.y, t.roll, t.face, t.lean[0], t.lean[1], t.press, t.go]) s.step(dt);
      // where it hangs; scrolled away, those nearer fly out past you sooner
      const u = t.go.at, f = clamp(t.face.at), px = tall ? P[0] / 50 : P[0] / 50, py = tall ? (P[1] - 50) / 90 : P[1] / 50, out = gone * near, hx = W / 2 + P[0] / 100 * W * (1 + out * .85), hy = (tall ? under + free * P[1] / 100 : Math.max(58 + t.h * P[2] * k / 2, H * (.5 + P[1] / 100))) - Math.max(0, -py) * H * out * .4 + (still.matches ? 0 : Math.sin(clock * .5 + t.phase) * 3 * near * (1 - f));
      const cx = W / 2, cy = lerp(H * 1.35, tall ? under + free * .42 : H * .56, pack.at), bow = Math.sin(Math.PI * clamp(u)) * 60 * k * (t.i % 2 ? 1 : -1), len = Math.hypot(hx - cx, hy - cy) || 1, slot = ORDER.indexOf(t.i) - 3.5;
      const x = lerp(cx + slot * 9 * k, hx, u) - (hy - cy) / len * bow + t.x.at, y = lerp(cy - slot * 5 * k, hy, u) + (hx - cx) / len * bow + t.y.at, s = lerp(tall ? .5 : .7, P[2], u) * k * (1 + out * .3) * (1 + f * .045) * (1 - t.press.at * .03);
      const ry = -px * 21 * DEG * u * (1 - f) + t.lean[0].at * 5 * DEG * f, rx = py * 15 * DEG * u * (1 - f) - t.lean[1].at * 5 * DEG * f, rz = slot * -4.5 * DEG * (1 - u) + t.roll.at;
      t.now = {x: x + box.left, y: y + box.top, w: 372 * s, rx, ry, rz};
      t.el.style.transform = `translate3d(${(x - 186).toFixed(2)}px,${(y - t.h / 2).toFixed(2)}px,0) perspective(1100px) rotateZ(${rz.toFixed(5)}rad) rotateX(${rx.toFixed(5)}rad) rotateY(${ry.toFixed(5)}rad) scale(${s.toFixed(5)})`;
      t.el.style.visibility = cur === t.i ? 'hidden' : 'visible'; t.el.style.pointerEvents = u > .8 ? '' : 'none'; t.el.style.zIndex = n || f > .3 ? 9 : u < .5 ? 8 - ORDER.indexOf(t.i) : Math.round(near * 5);
    }
    if (!dealt && T.every(t => !t.now || (t.go.to && t.go.still(.012)))) { dealt = true; root.classList.remove('opening'); }
  }

  // ── a card opened in place ──
  // One spring, M. At 0 the panel is the card; at 1 it is the whole box, and the card lies exactly where it lives on the app's
  // screen, which then takes its place. Both ends are read afresh every frame, so it can turn back at any moment.
  const sheet = $('.sheet'), box = $('.box'), win = $('.win'), inside = $('.box .body'), fly = $('.fly'), dim = $('.sheet > .dim'), rest = [$('main'), $('.top'), keep], M = new Spring(19, .96); let cur = null, B = null, home = null, busy = false;
  const quiet = on => rest.forEach(e => { e.inert = on; }), warmed = new Set();
  function warm(i) { if (warmed.has(i)) return; warmed.add(i); const m = new Image(); m.src = $('img', $('#s' + i).content).getAttribute('src'); if (m.decode) m.decode().catch(() => {}); }
  function fill(i) {
    inside.replaceChildren($('#s' + i).content.cloneNode(true)); box.setAttribute('aria-label', $('h2', inside).textContent); const ph = $('.ph', inside), t = T[i]; B = box.getBoundingClientRect(); ph.style.removeProperty('--w');
    if (TALL.matches) { const top = ph.getBoundingClientRect().top - B.top, w = (B.height - top - 22) / ((t.top + t.h) * .934 / 412 + .033); ph.style.setProperty('--w', clamp(w, 170, Math.min(innerWidth * .74, 330)) + 'px'); }
    const r = $('.sc', inside).getBoundingClientRect(), k = r.width / 412; ph.style.transformOrigin = `${r.left + 206 * k - ph.getBoundingClientRect().left}px ${r.top + (t.top + t.h / 2) * k - ph.getBoundingClientRect().top}px`; home = {x: r.left + 206 * k, y: r.top + (t.top + t.h / 2) * k, w: 372 * k};
  }
  function openSheet(i) {
    deal(); warm(i); cur = i; sheet.hidden = false; fill(i); fly.replaceChildren($('img', T[i].el).cloneNode()); fly.style.setProperty('--ry', (7.2 * 372 / T[i].h).toFixed(2) + '%'); fly.style.visibility = 'visible'; quiet(true); $('h2', inside).focus({preventScroll: true}); T[i].over = null; T[i].hand = null; M.to = 1; if (still.matches) M.rest(1); drawSheet(); go();
  }
  function closeSheet() { if (cur === null || !M.to) return; if (!T[cur].now) { M.rest(0); } fly.replaceChildren($('img', T[cur].el).cloneNode()); fly.style.setProperty('--ry', (7.2 * 372 / T[cur].h).toFixed(2) + '%'); fly.style.visibility = 'visible'; M.to = 0; if (still.matches) M.rest(0); quiet(false); go(); }
  function drawSheet() {
    const t = T[cur], u = M.at, c = clamp(u), f = t.now || {...home, rx: 0, ry: 0, rz: 0}, fw = f.w * .96, fh = f.w * t.h / 372 * .94, L = lerp(f.x - fw / 2, B.left, u), R = lerp(f.x + fw / 2, B.right, u), Y = lerp(f.y - fh / 2, B.top, u), Z = lerp(f.y + fh / 2, B.bottom, u), rad = lerp(f.w * .07, TALL.matches ? 32 : 40, c), flat = TALL.matches ? rad * (1 - c) : rad;
    win.style.cssText = `left:${L}px;top:${Y}px;width:${R - L}px;height:${Z - Y}px;border-radius:${rad}px ${rad}px ${flat}px ${flat}px`; box.style.clipPath = u === 1 ? '' : `inset(${Math.max(0, Y - B.top)}px ${Math.max(0, B.right - R)}px ${Math.max(0, B.bottom - Z)}px ${Math.max(0, L - B.left)}px round ${rad}px)`; dim.style.opacity = c;
    const w = lerp(f.w, home.w, u), v = clamp((u - .45) / .45), words = $('.tx', inside), ph = $('.ph', inside); words.style.opacity = v; words.style.transform = v < 1 ? `translateY(${(1 - v) * 22}px)` : ''; 
    fly.style.transform = `translate3d(${lerp(f.x, home.x, u) - 186}px,${lerp(f.y, home.y, u) - t.h / 2}px,0) perspective(1100px) rotateZ(${f.rz * (1 - u)}rad) rotateX(${f.rx * (1 - u)}rad) rotateY(${f.ry * (1 - u)}rad) scale(${w / 372})`;
    // the phone is fast to the card in it: it grows round the card, wherever that is, and the two are never seen apart
    ph.style.opacity = clamp((u - .12) / .5); ph.style.transform = u === 1 ? '' : `translate3d(${lerp(f.x, home.x, u) - home.x}px,${lerp(f.y, home.y, u) - home.y}px,0) perspective(1100px) rotateZ(${f.rz * (1 - u)}rad) rotateX(${f.rx * (1 - u)}rad) rotateY(${f.ry * (1 - u)}rad) scale(${w / home.w})`;
    $('img', fly).style.boxShadow = u > .7 ? `0 34px 70px rgba(2,10,50,${.42 * (1 - (c - .7) / .3)})` : '';
    if (M.to === 1 && u === 1) { const m = $('.sc img', inside); if (m.complete && m.naturalWidth) fly.style.visibility = 'hidden'; }
    if (M.to === 0 && u === 0) { const el = t.el; cur = null; sheet.hidden = true; inside.replaceChildren(); el.style.visibility = 'visible'; if (document.activeElement === document.body && t.now) { el.focus({preventScroll: true}); if (!el.matches(':focus-visible')) t.over = null; } }
  }
  function step(by) {
    if (cur === null || !M.to || busy) return; busy = true; const to = (cur + by + T.length) % T.length; warm(to); M.rest(1); drawSheet(); fly.style.visibility = 'hidden'; const quick = still.matches ? 1 : 130;
    inside.animate([{transform: 'none', opacity: 1}, {transform: `translateX(${-by * 34}px)`, opacity: 0}], {duration: quick, easing: 'cubic-bezier(.4,0,1,1)', fill: 'forwards'}).finished.then(a => { a.cancel(); if (cur !== null) { cur = to; fill(to); drawSheet(); fly.style.visibility = 'hidden'; inside.animate([{transform: `translateX(${by * 54}px)`, opacity: 0}, {transform: 'none', opacity: 1}], {duration: still.matches ? 1 : 340, easing: 'cubic-bezier(.15,.9,.25,1)'}); $('h2', inside).focus({preventScroll: true}); } busy = false; });
  }
  $('.x', box).onclick = closeSheet; dim.onclick = win.onclick = closeSheet; box.addEventListener('click', e => { if (e.target === box) closeSheet(); }); $$('[data-step]', box).forEach(b => { b.onclick = () => step(+b.dataset.step); }); win.onclick = null;

  // ── the way to get it: an Android phone goes to Semwise's own site, where ?get starts the download; anything else is shown a code ──
  const pass = $('.pass'), card = $('.pass .card'), front = $('.pass .front'), behind = $('.pass .back'), G = new Spring(15, .9); let pressed = null, size = [0, 0];
  const SAY = kind === 'ios' ? ['Semwise is an Android app', 'It doesn’t run on an iPhone. A friend with an Android phone can scan this to get it.'] : ['Scan it with your phone', 'Your camera opens Semwise’s page, and you get it from there. It’s an Android app.'];
  $('h2', pass).textContent = SAY[0]; $('p', pass).textContent = SAY[1];
  if (kind !== 'android') $$('[data-get]').forEach(b => b.addEventListener('click', e => { if (e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); pressed = b; pass.hidden = false; size = [behind.offsetWidth, behind.offsetHeight]; void pass.offsetWidth; pass.classList.add('open'); b.style.visibility = 'hidden'; quiet(true); G.to = 1; if (still.matches) G.rest(1); $('h2', pass).focus({preventScroll: true}); go(); }));
  function closePass() { if (!pressed || !G.to) return; G.to = 0; if (still.matches) G.rest(0); pass.classList.remove('open'); quiet(false); go(); }
  function drawPass() {
    const g = G.at, r = pressed.getBoundingClientRect(), w = Math.max(40, lerp(r.width, size[0], g)), h = Math.max(40, lerp(r.height, size[1], g)), x = lerp(r.left + r.width / 2, innerWidth / 2, g), y = lerp(r.top + r.height / 2, innerHeight / 2, g);
    card.style.cssText = `left:${x - w / 2}px;top:${y - h / 2}px;width:${w}px;height:${h}px;border-radius:${lerp(r.height / 2, 36, clamp(g))}px`; front.style.opacity = 1 - clamp(g / .35); behind.style.opacity = clamp((g - .4) / .4); front.style.height = r.height + 'px';
    if (!G.to && g === 0) { pass.hidden = true; pressed.style.visibility = ''; pressed.focus({preventScroll: true}); pressed = null; }
  }
  $('.pass > .dim').onclick = closePass;
  addEventListener('keydown', e => { if (e.key === 'Escape') { closeSheet(); closePass(); } else if (cur !== null && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) step(e.key === 'ArrowRight' ? 1 : -1); });
  for (const e of [sheet, pass]) for (const k of ['wheel', 'touchmove']) e.addEventListener(k, v => { if (v.cancelable && !v.ctrlKey && !(v.touches && v.touches.length > 1)) v.preventDefault(); }, {passive: false});

  // ── know where to be ──
  const day = $('.day'), roomEls = $$('.room'), whens = $$('.when > div'); let room = 0;
  function days() {
    const r = day.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight) return; const q = clamp(-r.top / Math.max(1, r.height - innerHeight)) * 3, i = Math.min(2, Math.floor(q)); whens.forEach((w, k) => w.style.setProperty('--p', clamp(q - k).toFixed(3)));
    if (i !== room) { room = i; roomEls.forEach((e, k) => { e.classList.toggle('on', k === i); e.classList.toggle('gone', k < i); }); whens.forEach((w, k) => w.classList.toggle('on', k === i)); }
  }

  // ── the hundred marks: every answer is the app's own, looked up ──
  const range = $('#final'), squares = $$('.hundred i'), stops = $$('.stops button'), letterEl = $('#letter'), board = $('.board'); let letter = '', total = 0, counting = 0, sliding = 0;
  const NEED = Object.fromEntries(stops.map(b => [b.textContent, +b.dataset.to])), a_ = l => (/^[AF]/.test(l) ? 'An ' : 'A ') + l;
  function grade(instant) {
    const v = +range.value, i = Math.round(v * 2), l = D.letter[i], to = D.total[i]; range.style.setProperty('--v', v * 2 + '%'); $('#f').textContent = v % 1 ? v.toFixed(1) : v; range.setAttribute('aria-valuetext', `${v} of 50, ${a_(l).toLowerCase().replace(/ .*/, '')} ${l}`);
    squares.forEach((s, k) => { const n = k + 1; s.className = n <= D.earned ? 'got' : n === to ? 'edge' : n < to ? 'will' : n <= D.highest ? 'can' : ''; });
    if (l !== letter) { const all = $$('b', letterEl), was = all.pop(), up = to >= total, now = document.createElement('b'); now.textContent = l; if (letter && !instant && !still.matches) { letterEl.append(now); now.animate([{transform: `translateY(${up ? 110 : -110}%)`}, {transform: 'none'}], {duration: 520, easing: 'cubic-bezier(.2,1.25,.35,1)'}); was.animate([{transform: 'none'}, {transform: `translateY(${up ? -110 : 110}%)`}], {duration: 240, easing: 'cubic-bezier(.5,0,.9,.5)', fill: 'forwards'}).finished.then(() => was.remove()); all.forEach(e => e.remove()); } else letterEl.replaceChildren(now); letter = l; stops.forEach(b => b.toggleAttribute('aria-current', b.textContent === l)); stops.forEach(b => b.hasAttribute('aria-current') && b.setAttribute('aria-current', 'true')); }
    $('#total').textContent = to; total = to; const better = Object.entries(NEED).filter(([, n]) => n > v).sort((p, q) => p[1] - q[1])[0];
    $('#note').textContent = l === 'F' ? `Theory under 50% fails the course, even with ${to} of 100.` : better ? `${a_(better[0])} takes ${better[1]} of 50.` : `${NEED.A} is enough for an A.`;
  }
  range.addEventListener('input', () => { cancelAnimationFrame(sliding); grade(); });
  stops.forEach(b => { b.onclick = () => { cancelAnimationFrame(sliding); const from = +range.value, to = +b.dataset.to, t0 = performance.now(); const f = ms => { const u = still.matches ? 1 : clamp((ms - t0) / 480), v = lerp(from, to, 1 - Math.pow(1 - u, 3)); range.value = Math.round(v * 2) / 2; grade(); if (u < 1) sliding = requestAnimationFrame(f); }; sliding = requestAnimationFrame(f); }; }); grade(true);

  // ── the CGPA under its clouds ──
  const cg = $('#cg'), eyeBtn = $('.eye'), cover = $('canvas', cg); let part = 0, goal = 0, eye = [0, 0], parted = -1;
  Sky.live(cover, {shape: {...DAY, turn: 180, band: .92, depth: 1.2}, tone: () => TONES[3], pace: 1.4, ahead: 9, part: () => part, eye: () => eye, shown: () => part < 1, moved: () => { const m = part !== parted; parted = part; return m; }});
  const partIt = e => { const r = cg.getBoundingClientRect(), b = e.target.closest('.eye'); eye = e.detail && !b ? [e.clientX - r.left, e.clientY - r.top] : [r.width * .3, r.height * .45]; goal = goal ? 0 : 1; eyeBtn.setAttribute('aria-pressed', String(!!goal)); $('span', eyeBtn).textContent = goal ? 'Bring them back' : 'Part the clouds'; cg.classList.toggle('clear', !!goal); $('.num', cg).setAttribute('aria-hidden', String(!goal)); go(); };
  $('.num', cg).setAttribute('aria-hidden', 'true'); cg.addEventListener('click', partIt);

  // ── everything else, on one phone ──
  const more = $('.more'), names = $$('.names li'), about = $$('.about p'), reel = $('.reel'), strip = $('.names'); let which = -1;
  function rests() {
    const r = more.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight * 1.2) return; const n = names.length, i = Math.min(n - 1, Math.floor(clamp(-r.top / Math.max(1, r.height - innerHeight)) * n)); if (i === which) return; which = i;
    names.forEach((e, k) => e.classList.toggle('on', k === i)); about.forEach((e, k) => e.classList.toggle('on', k === i)); reel.style.setProperty('--at', i); strip.style.setProperty('--shift', TALL.matches ? -(names[i].offsetLeft - names[0].offsetLeft) + 'px' : '0');
  }
  names.forEach((e, k) => { $('button', e).onclick = () => { const r = more.getBoundingClientRect(); scrollTo({top: scrollY + r.top + (r.height - innerHeight) * (k + .5) / names.length, behavior: still.matches ? 'instant' : 'smooth'}); }; });

  // ── things that happen once, as they come into view ──
  const enter = new IntersectionObserver(es => { for (const e of es) if (e.isIntersecting) { e.target.classList.add(e.target === board ? 'seen' : 'up'); if (e.target === board) { board.style.setProperty('--wave', '26ms'); setTimeout(() => board.style.setProperty('--wave', '0ms'), 1300); } enter.unobserve(e.target); } }, {threshold: .12}); $$('.kin').forEach(e => enter.observe(e)); enter.observe(board);
  new IntersectionObserver((es, o) => { if (es[0].isIntersecting) { $$('img', reel).forEach(m => { m.loading = 'eager'; }); o.disconnect(); } }, {rootMargin: '150% 0px'}).observe(more);

  // ── a frame ──
  let raf = 0, last = 0, clock = 0, seen = true, keepOn = null; const mainGet = $('.get', mid), endGet = $('.end .get');
  function go() { if (!raf) raf = requestAnimationFrame(frame); }
  new IntersectionObserver(es => { seen = es[0].isIntersecting; go(); }, {rootMargin: '20%'}).observe(hero); addEventListener('scroll', go, {passive: true}); document.addEventListener('visibilitychange', () => { last = 0; go(); });
  addEventListener('resize', () => { which = -1; if (cur !== null) fill(cur); go(); });
  function frame(ms) {
    raf = 0; const dt = Math.min(.25, last ? (ms - last) / 1000 : 0); last = ms; if (!still.matches) clock += dt; begun += dt;
    const h = clockOf(); hour = hour === null || still.matches ? h : hour + clamp((h - hour) * (1 - Math.exp(-dt * 7)), -dt * 7, dt * 7);     // however the page is flung, the light goes from day to night in no less than a breath
    if (Math.abs(h - hour) < .004) hour = h; light(hour);
    if (seen || cur !== null) cards(dt, stage.clientWidth, stage.clientHeight); days(); rests();
    if (cur !== null) { M.step(dt); if (M.still(.0012)) M.rest(M.to); drawSheet(); } if (pressed) { G.step(dt); if (G.still(.0015)) G.rest(G.to); drawPass(); }
    if (part !== goal) { part = still.matches ? goal : goal > part ? Math.min(goal, part + dt / 1.05) : Math.max(goal, part - dt / .8); cover.style.visibility = part < 1 ? '' : 'hidden'; }
    const there = b => { const r = b.getBoundingClientRect(); return r.bottom > 20 && r.top < innerHeight - 10; }, on = !there(mainGet) && !there(endGet) && cur === null; if (on !== keepOn) { keepOn = on; keep.classList.toggle('on', on); }
    if ((seen && !document.hidden) || hour !== h || cur !== null && (M.at !== M.to || fly.style.visibility !== 'hidden') || (pressed && G.at !== G.to) || part !== goal) go(); else last = 0;
  }
  go(); addEventListener('load', () => (window.requestIdleCallback || (f => setTimeout(f, 600)))(() => { if (!(navigator.connection && navigator.connection.saveData)) T.forEach(t => t.now && warm(t.i)); }));
  window.__land = {T, sky, M, get shown() { return cur; }, get open() { return dealt ? 1 : 0; }, get pass() { return G.at; }, get hour() { return hour; }, get part() { return part; }};
})();
