// Semwise's page, first half: the sky's day, the cards on the landing, what each opens, and the way to get it.
// scenes.js is the rest. Built by scripts/gen_semwise.py; how it should all behave is in docs/semwise/PLAN.md.
//
// Rules this file keeps:
//   - Nothing on the landing answers the pointer but the one card under it: it turns to face you, and that is all.
//   - A card isn't tilted by hand. It is turned by where it hangs, as if all were flying out of the word.
//   - No two cards touch at rest, nor any the words. So one that is picked up can come to the front unseen.
//   - As the page is scrolled they fly out past you, to the sides and right off the screen, never half way.
//   - A held card is where the hand is, whatever the page does under it.
//   - What opens is one movement on one spring, and its last frame is the picture that was there before it.
//   - Nothing runs while nothing happens: the drift and the leaving are the browser's own (CSS), the springs stop when still.
(() => {
  const $ = (s, e = document) => e.querySelector(s), $$ = (s, e = document) => [...e.querySelectorAll(s)];
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), lerp = (a, b, t) => a + (b - a) * t, ease = t => t * t * (3 - 2 * t), DEG = Math.PI / 180;
  const still = matchMedia('(prefers-reduced-motion: reduce)'), TALL = matchMedia('(max-width:860px) and (orientation:portrait)');
  const root = document.documentElement, D = JSON.parse($('#data').textContent), {Spring} = Card, kind = root.dataset.kind;
  const hero = $('.hero'), stage = $('.stage'), mid = $('.mid'), keep = $('.keep');
  const wide_ = () => document.documentElement.clientWidth;                     // the page's width: innerWidth counts the scrollbar
  const buzz = ms => { try { if (navigator.vibrate) navigator.vibrate(ms); } catch (e) {} };

  // ── the sky: one shape and one pace for the whole page, and a day of colours ──
  const DAY = Sky.LOOKS.profile, look = (main, low, mid, high, glow) => ({...DAY, main: Sky.hex(main), low: Sky.hex(low), mid: Sky.hex(mid), high: Sky.hex(high), glow: Sky.hex(glow)});
  const TONES = {
    hero: DAY, news: look(0x4F7CCB, 0x08256F, 0x255CC6, 0x537CC6, 0x103C9F), marks: look(0x4A6CC0, 0x0A1A5E, 0x264DB8, 0x5876C4, 0x142F8E), day: look(0x8B74C9, 0x1A1052, 0x5742B4, 0xE59AA0, 0x3A2388),
    rest: look(0x3F4490, 0x0B0C30, 0x2C2F86, 0x7F7CC4, 0x1A1C5E), story: look(0x62656F, 0x0A0A0E, 0xAE111E, 0x918B91, 0x1C1D24), end: look(0x5C8CDA, 0x0B2A78, 0x2F6FE0, 0x6690D6, 0x174BC4),
  };
  const parts = Object.keys(TONES).map(k => $('.' + k)), tones = Object.values(TONES); let tone = DAY, hour = null, toned = -1;
  const sky = Sky.live($('.sky'), {shape: {...DAY, turn: 180, band: 1.05, depth: 1.66, relief: .6, front: 1.4}, tone: () => tone, changed: () => Land.lite()});
  // each part's own light is there by the time its first words are in the middle of the screen
  const clockOf = () => { let h = 0; for (let i = 1; i < parts.length; i++) h += ease(clamp((innerHeight * 1.02 - parts[i].getBoundingClientRect().top) / (innerHeight * .72))); return h; };
  const light = v => { v = Math.round(v * 60) / 60; if (v === toned) return; toned = v; const i = Math.min(tones.length - 2, Math.floor(v)); tone = Sky.mix(tones[i], tones[i + 1], v - i); if (sky) sky.again(); };

  // ── the cards ──
  const ORDER = [0, 1, 5, 2, 3, 4, 6, 7], HOVER = 1.045;     // who leaves the pack first; how much larger a card is when it faces you (its picture is drawn at that size)
  const T = $$('.thing').map((el, i) => {
    const S = (pace, give) => new Spring(pace, give), d = D.things[i];
    return {el, i, h: d.h, top: d.y, at: d.at, col: d.col, slot: el.closest('.slot'), bob: el.parentElement, x: S(9, .8), y: S(9, .8), roll: S(9, .7), face: S(12, .9), lean: [S(12, 1), S(12, 1)], press: S(26, 1), grow: S(9, .9), size: d.size || 1, over: null, hand: null, ate: false, on: false, w: 0, H: 0, home: [0, 0], turn: [0, 0]};
  });
  const springs = t => [t.x, t.y, t.roll, t.face, t.lean[0], t.lean[1], t.press, t.grow]; for (const t of T) t.grow.rest(1);

  // where each hangs. On a computer round the word, all smaller until none touches another or the words. On a phone in two loose
  // columns under the button, every one of them: the landing is as high as that takes, and they go on under the first screen
  const FINE = (devicePixelRatio || 1) < 2 ? 2 : 1, TIMED = CSS.supports('animation-timeline: scroll()');         // FINE: on a coarse screen a card is drawn twice as large as it is shown, or its lettering is rough once it's turned
  function layout() {
    const W = stage.clientWidth; let H; for (const t of T) t.on = false;
    if (TALL.matches) {
      const under = mid.offsetTop + mid.offsetHeight + 26, inner = Math.min(W, 560) - 34 - 12, wide = [inner * .53, inner * .47], cols = [0, 1].map(c => T.filter(t => t.col[0] === c).sort((a, b) => a.col[1] - b.col[1])), tall = t => wide[t.col[0]] * t.size * t.h / 372, sum = c => c.reduce((s, t) => s + tall(t), 0), gap = 18, long = Math.max(...cols.map(c => sum(c) + (c.length - 1) * gap));
      H = Math.max(innerHeight * .9, under + long + 34); stage.style.height = H + 'px'; const edge = (W - inner - 12) / 2;
      cols.forEach((c, n) => { const g = c.length > 1 ? Math.min(34, (long - sum(c)) / (c.length - 1)) : 0; let y = under + (long - sum(c) - g * (c.length - 1)) / 2; c.forEach((t, m) => { const w = wide[n] * t.size, h = tall(t), slack = (wide[n] - w) / 2; put(t, (n ? W - edge - wide[1] / 2 : edge + wide[0] / 2) + slack * (m % 2 ? 1 : -1), y + h / 2, w); y += h + g; }); });
    } else {
      stage.style.height = ''; H = stage.clientHeight; const box = stage.getBoundingClientRect(), words = [...mid.children].map(e => { const r = e.getBoundingClientRect(); return [r.left - box.left, r.top - box.top, r.right - box.left, r.bottom - box.top]; }), hit = (a, b, m) => a[0] < b[2] + m && a[2] > b[0] - m && a[1] < b[3] + m && a[3] > b[1] - m;
      for (let k = clamp(Math.min(W / 1920, H / 945), .4, 1.6); ; k *= .97) {
        const set = T.map(t => { const w = 372 * t.at[2] * k, h = w * t.h / 372, x = clamp(W * (.5 + t.at[0] / 100), w / 2 + 18, W - w / 2 - 18), y = clamp(H * (.5 + t.at[1] / 100), h / 2 + 62, H - h / 2 - 20); return {t, x, y, w, r: [x - w / 2, y - h / 2, x + w / 2, y + h / 2]}; });
        const bad = set.filter((a, i) => words.some(b => hit(a.r, b, 12)) || set.some((b, j) => j < i && hit(a.r, b.r, 14)));
        if (bad.length && k > .36) continue; for (const s of set) if (!bad.includes(s)) put(s.t, s.x, s.y, s.w); break;
      }
    }
    for (const t of T) { t.slot.style.display = t.on ? '' : 'none'; if (t.on) pose(t); } leaving(); wake();
    function put(t, x, y, w) {
      t.on = true; t.w = w * HOVER; t.H = t.w * t.h / 372; t.home = [Math.round(x), Math.round(y)]; const S = t.slot.style; S.zIndex = ''; S.left = t.home[0] + 'px'; S.top = t.home[1] + 'px'; t.el.style.width = (t.w * FINE).toFixed(2) + 'px';
      const px = (x / W - .5) * 2, view = Math.min(H, innerHeight), py = clamp(y / view * 2 - 1, -1, 1), tall = TALL.matches; t.turn = tall ? [px * 13 * DEG, -(py - .4) * 9 * DEG] : [px * 20 * DEG, -py * 15 * DEG];
      // the way out: to the side it hangs on, past the edge with all of it, and larger as it goes by. It begins when the card comes to the upper part of the screen
      const side = px < 0 ? -1 : 1, near = t.at[3]; t.out = {x: side * ((side < 0 ? x : W - x) + w * (.5 + near * .35) + 40), y: (y / view - .5) * view * .22 * (tall ? 0 : 1), s: 1.3 + near * .3, from: Math.max(0, y - view * (tall ? .56 : .8)), long: view * (tall ? .42 : lerp(.5, 1.02, clamp(y / view)) - near * .1)};
      t.slot.style.setProperty('--z', t.at[3] > 1.05 ? 4 : t.at[3] > .8 ? 3 : 2); S.setProperty('--ox', t.out.x.toFixed(1) + 'px'); S.setProperty('--oy', t.out.y.toFixed(1) + 'px'); S.setProperty('--os', t.out.s.toFixed(3)); S.setProperty('--from', t.out.from.toFixed(0) + 'px'); S.setProperty('--to', (t.out.from + t.out.long).toFixed(0) + 'px');
    }
  }
  // how far out it is at this scroll. The browser does this by itself where it can (land.css, leave); here for the others, and for one that was let go half way
  const gone = t => { const p = still.matches ? 0 : clamp((scrollY - t.out.from) / t.out.long), e = p * (.5 + .5 * p); return {x: t.out.x * e, y: t.out.y * e, s: lerp(1, t.out.s, e), o: 1 - clamp((p - .72) / .28)}; };
  function leaving() { if (TIMED) return; for (const t of T) if (t.on && !t.slot.classList.contains('free')) { const g = gone(t), S = t.slot.style; S.translate = `${g.x.toFixed(1)}px ${g.y.toFixed(1)}px`; S.scale = g.s.toFixed(4); S.opacity = g.o.toFixed(3); } }
  const css = (t, x, y, rx, ry, rz, s) => `translate3d(${(x - t.w * FINE / 2).toFixed(2)}px,${(y - t.H * FINE / 2).toFixed(2)}px,0) perspective(1100px) rotateZ(${rz.toFixed(5)}rad) rotateX(${rx.toFixed(5)}rad) rotateY(${ry.toFixed(5)}rad) scale(${(s / FINE).toFixed(5)})`;
  // how it stands this moment, about the middle of its slot
  function stand(t) { const f = clamp(t.face.at); return {x: t.x.at, y: t.y.at, rx: t.turn[1] * (1 - f) - t.lean[1].at * 5 * DEG * f, ry: -t.turn[0] * (1 - f) + t.lean[0].at * 5 * DEG * f, rz: t.roll.at, s: lerp(1 / HOVER, 1, f) * (1 - t.press.at * .025) * t.grow.at}; }
  function pose(t) { const p = stand(t); t.el.style.transform = css(t, p.x, p.y, p.rx, p.ry, p.rz, p.s); if (cur === null || cur.t !== t) t.el.style.visibility = 'visible'; }

  // the opening: the cards come up as a pack and are dealt out. It is worked out once and handed to the browser, so nothing the
  // page is busy with can make it stumble
  let dealing = [];
  function open() {
    if (!root.classList.contains('opening')) return; const W = stage.clientWidth, H = stage.clientHeight, tall = TALL.matches, under = tall ? mid.offsetTop + mid.offsetHeight : 0, cx = W / 2, cy = tall ? under + (innerHeight - under) * .5 : H * .56;
    const view = Math.min(H, innerHeight), pack = new Spring(9.5, .8), go = T.map(() => new Spring(7.6, .74)), frames = T.map(() => []), at = []; pack.to = 1; let ms = 0;
    for (; ms < 2600; ms += 1000 / 60) {
      T.forEach((t, n) => {
        const slot = ORDER.indexOf(t.i) - 3.5, u = go[n].at, [hx, hy] = t.home, py = lerp(view * 1.4, cy, pack.at), bow = Math.sin(Math.PI * clamp(u)) * Math.min(60, W * .05) * (t.i % 2 ? 1 : -1), len = Math.hypot(hx - cx, hy - py) || 1;
        const x = lerp(cx + slot * 8, hx, u) - (hy - py) / len * bow, y = lerp(py - slot * 5, hy, u) + (hx - cx) / len * bow, s = lerp((tall ? 170 : 250) / t.w, 1 / HOVER, u);
        frames[n].push({transform: css(t, x - hx, y - hy, t.turn[1] * u, -t.turn[0] * u, slot * -4.5 * DEG * (1 - u), s)});
      });
      at.push(ms); pack.step(1 / 60); T.forEach((t, n) => { if (ms / 1000 > .3 + ORDER.indexOf(t.i) * .04) go[n].to = 1; go[n].step(1 / 60); });
      if (go.every(g => g.to && g.still(.002))) break;
    }
    dealing = T.filter(t => t.on).map(t => { const a = t.el.animate(frames[t.i].filter((_, k) => k % 2 === 0).concat({transform: css(t, 0, 0, t.turn[1], -t.turn[0], 0, 1 / HOVER)}), {duration: ms, fill: 'backwards'}); t.el.style.pointerEvents = 'none'; a.onfinish = a.oncancel = () => { t.el.style.pointerEvents = ''; }; return a; });
    Promise.all(dealing.map(a => a.finished)).catch(() => {}).then(() => { dealing = []; root.classList.remove('opening'); });
  }
  const dealt = () => { dealing.forEach(a => a.finish()); root.classList.remove('opening'); };

  // the hand
  for (const t of T) {
    const el = t.el, spot = e => { const r = el.getBoundingClientRect(); return [clamp((e.clientX - r.left) / r.width * 2 - 1, -1, 1), clamp((e.clientY - r.top) / r.height * 2 - 1, -1, 1)]; };
    const lift = () => {                                   // it leaves the page: from here on it is held by the point it was taken by
      const n = t.hand; if (!n || n.up || n.gone) return; n.up = true; clearTimeout(n.timer); const c = el.getBoundingClientRect(), mx = c.left + c.width / 2, my = c.top + c.height / 2, g = gone(t); t.slot.classList.add('free'); t.slot.style.translate = t.slot.style.scale = t.slot.style.opacity = ''; const o = t.bob.getBoundingClientRect(); if (g.s > 1.001) { t.x.at = mx - o.left; t.y.at = my - o.top; t.grow.at = g.s; } n.off = [o.left + t.x.at - n.at[0], o.top + t.y.at - n.at[1]];
      el.classList.add('held'); t.grow.to = 1; t.slot.style.zIndex = 9; hero.style.zIndex = 20; t.press.to = 0; try { el.setPointerCapture(n.id); } catch (er) {} if (n.touch) buzz(9); wake();
    };
    el.addEventListener('dragstart', e => e.preventDefault()); el.addEventListener('contextmenu', e => { if (t.hand && t.hand.touch) e.preventDefault(); });
    el.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') { t.over = spot(e); wake(); } }); el.addEventListener('pointerleave', () => { if (!t.hand) { t.over = null; wake(); } });
    el.addEventListener('focus', () => { if (el.matches(':focus-visible')) { t.over = [0, 0]; wake(); } }); el.addEventListener('blur', () => { t.over = null; wake(); });
    el.addEventListener('pointerdown', e => {
      if (e.button || t.hand) return; t.ate = false; warm(t.i); const touch = e.pointerType === 'touch', at = [e.clientX, e.clientY];
      t.hand = {id: e.pointerId, touch, at, start: at, grip: spot(e), v: [0, 0], last: at, up: false, trail: [[e.timeStamp, ...at]], timer: touch ? setTimeout(lift, 230) : 0}; t.press.to = 1; wake();
    });
    // a finger that rests on a card a moment has picked it up, and may then go any way; one that moves up or down at once scrolls the page
    el.addEventListener('touchmove', e => { if (t.hand && t.hand.up && e.cancelable) e.preventDefault(); }, {passive: false});
    el.addEventListener('pointermove', e => {
      const n = t.hand; if (!n) { if (e.pointerType === 'mouse') { t.over = spot(e); wake(); } return; } if (e.pointerId !== n.id) return;
      n.at = [e.clientX, e.clientY]; n.trail.push([e.timeStamp, ...n.at]); while (n.trail.length > 2 && e.timeStamp - n.trail[0][0] > 90) n.trail.shift();
      if (n.up || n.gone) return; const dx = Math.abs(n.at[0] - n.start[0]), dy = Math.abs(n.at[1] - n.start[1]); if (Math.hypot(dx, dy) <= 7) return;
      if (n.touch && dy > dx * .8) { n.gone = true; clearTimeout(n.timer); t.press.to = 0; wake(); } else lift();         // a swipe up or down is the page's
    });
    const up = (e, lost) => {
      const n = t.hand; if (!n || e.pointerId !== n.id) return; clearTimeout(n.timer); t.hand = null; el.classList.remove('held'); t.press.to = t.x.to = t.y.to = t.roll.to = 0; t.ate = n.up || n.gone; if (n.touch) t.over = null;
      if (n.up && !lost) { const a = n.trail[0], dt = Math.max(16, e.timeStamp - a[0]) / 1000; t.x.speed = clamp((n.at[0] - a[1]) / dt, -1800, 1800); t.y.speed = clamp((n.at[1] - a[2]) / dt, -1800, 1800); } wake();
    };
    el.addEventListener('pointerup', e => up(e)); el.addEventListener('pointercancel', e => up(e, true));
    el.addEventListener('click', e => { if (e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); if (t.ate) { t.ate = false; return; } openSheet(t.i, t); });
  }
  let loose = false;                                       // one is held, or on its way home
  function cards(dt) {
    let busy = false, any = false;
    for (const t of T) {
      if (!t.on) continue; const n = t.hand, face = !!(t.over || n) && cur === null; t.face.to = face ? 1 : 0; t.lean[0].to = face && t.over && !still.matches ? t.over[0] : 0; t.lean[1].to = face && t.over && !still.matches ? t.over[1] : 0;
      if (n && n.up) {
        const o = t.bob.getBoundingClientRect(), g = 1 - Math.exp(-dt * 12); t.x.rest(n.at[0] + n.off[0] - o.left); t.y.rest(n.at[1] + n.off[1] - o.top);
        if (dt > 0) for (const i of [0, 1]) { n.v[i] += ((n.at[i] - n.last[i]) / dt - n.v[i]) * g; n.last[i] = n.at[i]; }
        t.roll.to = still.matches ? 0 : clamp((n.grip[0] * n.v[1] - n.grip[1] * n.v[0]) / 4200, -.16, .16) + clamp(n.v[0] / 12000, -.06, .06); busy = any = true;
      }
      const S = springs(t), free = t.slot.classList.contains('free'); if (free && !n) { const g = gone(t); t.x.to = g.x; t.y.to = g.y; t.grow.to = g.s; }       // let go while the page is further on: it goes to where it would be by now
      if (!n && S.every((s, i) => s.still(i < 2 ? .06 : .0006))) { if (free) { t.slot.classList.remove('free'); t.x.rest(0); t.y.rest(0); t.grow.rest(1); leaving(); } S.forEach(s => s.rest(s.to)); if (t.slot.style.zIndex) t.slot.style.zIndex = ''; } else { S.forEach(s => s.step(dt)); busy = true; if (t.slot.style.zIndex) any = true; }
      pose(t);
    }
    if (any !== loose) { loose = any; hero.style.zIndex = any ? 20 : ''; if (sky) sky.hold(any); } return busy;
  }

  // ── a card opened in place ──
  // One spring, M. At 0 the panel is what was pressed; at 1 it is the whole box, and a card from the landing lies exactly where
  // it lives on the app's screen, which then takes its place. Both ends are read afresh every frame, so it can turn back at any
  // moment. It is one full layer with one clip: no box changes its size while it grows.
  const sheet = $('.sheet'), box = $('.box'), win = $('.win'), inside = $('.box .body'), fly = $('.fly'), dim = $('.sheet > .dim'), M = new Spring(19, .96), warmed = new Set(); let cur = null, B = null, home = null, busy = false;
  const quiet = on => { [$('main'), $('.top'), keep].forEach(e => { e.inert = on; }); setTimeout(() => document.dispatchEvent(new Event('land:quiet')), on ? 0 : 500); };      // and what plays by itself waits
  function warm(i) { if (warmed.has(i)) return; warmed.add(i); const m = new Image(), s = $('img', $('#s' + i).content); m.sizes = s.getAttribute('sizes'); m.srcset = s.getAttribute('srcset'); m.src = s.getAttribute('src'); if (m.decode) m.decode().catch(() => {}); }
  function fill(i) {
    inside.replaceChildren($('#s' + i).content.cloneNode(true)); box.setAttribute('aria-label', $('h2', inside).textContent); const ph = $('.ph', inside), t = T[i]; B = box.getBoundingClientRect(); ph.style.removeProperty('--w');
    if (TALL.matches) { const top = ph.getBoundingClientRect().top - B.top, w = (B.height - top - 22) / ((t.top + t.h) * .934 / 412 + .033); ph.style.setProperty('--w', clamp(w, 170, Math.min(sheet.clientWidth * .74, 330)) + 'px'); }
    const r = $('.sc', inside).getBoundingClientRect(), k = r.width / 412; ph.style.transformOrigin = `${r.left + 206 * k - ph.getBoundingClientRect().left}px ${r.top + (t.top + t.h / 2) * k - ph.getBoundingClientRect().top}px`; home = {x: r.left + 206 * k, y: r.top + (t.top + t.h / 2) * k, w: 372 * k};
  }
  // the card that flies is a copy of the one that was pressed, its shadow on a layer of its own
  function copy(t) { fly.style.visibility = t ? 'visible' : 'hidden'; if (!t) return; const i = document.createElement('i'); fly.replaceChildren(i, $('img', t.el).cloneNode()); fly.style.setProperty('--ry', (7.2 * 372 / t.h).toFixed(2) + '%'); fly.style.width = t.w * FINE + 'px'; }
  function openSheet(i, from) {
    dealt(); warm(i); cur = {i, t: from.el ? from : null, el: from.el || from}; sheet.hidden = false; fill(i); copy(cur.t); quiet(true); $('h2', inside).focus({preventScroll: true}); T.forEach(t => { t.over = null; }); if (sky) sky.hold(true);
    M.to = 1; if (still.matches) M.rest(1); drawSheet(); cur.el.style.visibility = 'hidden'; wake();
  }
  function closeSheet() { if (!cur || !M.to) return; if (cur.t && !cur.t.on) { cur.t = null; } copy(cur.t); M.to = 0; if (still.matches) M.rest(0); quiet(false); if (sky) sky.hold(true); wake(); }
  function source() {                                      // where what was pressed is now, wherever the page has gone
    const t = cur.t; if (!t) { const r = cur.el.getBoundingClientRect(); return {x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width, h: r.height, rx: 0, ry: 0, rz: 0, rad: Math.min(32, r.height / 2)}; }
    const o = t.bob.getBoundingClientRect(), g = t.slot.classList.contains('free') ? 1 : gone(t).s, q = stand(t), p = {...q, x: q.x * g, y: q.y * g, s: q.s * g}; return {...p, x: o.left + p.x, y: o.top + p.y, w: t.w * p.s, h: t.H * p.s, rad: t.w * p.s * .07};
  }
  function drawSheet() {
    const u = M.at, c = clamp(u), f = source(), t = cur.t, tall = TALL.matches, fw = f.w * (t ? .95 : 1), fh = f.h * (t ? .93 : 1), L = lerp(f.x - fw / 2, B.left, u), R = lerp(f.x + fw / 2, B.right, u), Y = lerp(f.y - fh / 2, B.top, u), Z = lerp(f.y + fh / 2, B.bottom, u), rad = lerp(f.rad, tall ? 32 : 40, c), flat = tall ? rad * (1 - c) : rad;
    win.style.clipPath = `inset(${Y.toFixed(2)}px ${(sheet.clientWidth - R).toFixed(2)}px ${(sheet.clientHeight - Z).toFixed(2)}px ${L.toFixed(2)}px round ${rad.toFixed(1)}px ${rad.toFixed(1)}px ${flat.toFixed(1)}px ${flat.toFixed(1)}px)`;
    win.style.opacity = clamp(u / .16); dim.style.opacity = c;
    const v = clamp((u - .45) / .45), words = $('.tx', inside), ph = $('.ph', inside); words.style.opacity = v; words.style.transform = v < 1 ? `translateY(${(1 - v) * 22}px)` : ''; ph.style.opacity = clamp((u - .12) / .5);
    if (t) {                                               // the phone is fast to the card in it: it grows round the card, wherever that is, and the two are never seen apart
      const x = lerp(f.x, home.x, u), y = lerp(f.y, home.y, u), w = lerp(f.w, home.w, u), turn = `perspective(1100px) rotateZ(${f.rz * (1 - u)}rad) rotateX(${f.rx * (1 - u)}rad) rotateY(${f.ry * (1 - u)}rad)`;
      fly.style.transform = `translate3d(${x - t.w * FINE / 2}px,${y - t.H * FINE / 2}px,0) ${turn} scale(${w / t.w / FINE})`; fly.firstChild.style.opacity = 1 - c; ph.style.transform = u === 1 ? '' : `translate3d(${x - home.x}px,${y - home.y}px,0) ${turn} scale(${w / home.w})`;
    } else ph.style.transform = u === 1 ? '' : `translateY(${(1 - u) * 60}px)`;
    if (M.to === 1 && u === 1) { const m = $('.sc img', inside); if (m.complete && m.naturalWidth) fly.style.visibility = 'hidden'; if (sky) sky.hold(false); }
    if (M.to === 0 && u === 0) { const {el} = cur; cur = null; el.style.visibility = ''; if (t) pose(t); sheet.hidden = true; inside.replaceChildren(); if (sky) sky.hold(false); if (document.activeElement === document.body) { el.focus({preventScroll: true}); if (t && !el.matches(':focus-visible')) t.over = null; } }
  }
  function step(by) {
    if (!cur || !M.to || busy) return; busy = true; const to = (cur.i + by + T.length) % T.length; warm(to); M.rest(1); drawSheet(); fly.style.visibility = 'hidden';
    inside.animate([{transform: 'none', opacity: 1}, {transform: `translateX(${-by * 34}px)`, opacity: 0}], {duration: still.matches ? 1 : 130, easing: 'cubic-bezier(.4,0,1,1)', fill: 'forwards'}).finished.then(a => {
      a.cancel(); if (cur) { cur.el.style.visibility = ''; const t = T[to]; if (cur.t) cur.t.el.style.visibility = 'visible'; cur = {i: to, t: t.on ? t : null, el: t.on ? t.el : cur.el}; cur.el.style.visibility = 'hidden'; fill(to); drawSheet(); fly.style.visibility = 'hidden'; inside.animate([{transform: `translateX(${by * 54}px)`, opacity: 0}, {transform: 'none', opacity: 1}], {duration: still.matches ? 1 : 340, easing: 'cubic-bezier(.15,.9,.25,1)'}); $('h2', inside).focus({preventScroll: true}); } busy = false;
    });
  }
  $('.x', box).onclick = closeSheet; dim.onclick = closeSheet; $$('[data-step]', box).forEach(b => { b.onclick = () => step(+b.dataset.step); });

  // ── the way to get it: an Android phone goes to Semwise's own site, where ?get starts the download; anything else is shown a code ──
  const pass = $('.pass'), card = $('.pass .card'), behind = $('.pass .back'), G = new Spring(15, .94); let pressed = null, size = [0, 0];
  const SAY = kind === 'ios' ? ['Semwise is an Android app', 'It doesn’t run on an iPhone. A friend with an Android phone can scan this to get it.'] : ['Scan it with your phone', 'Your camera opens Semwise’s page, and you get it from there. It’s an Android app.'];
  $('h2', pass).textContent = SAY[0]; $('p', pass).textContent = SAY[1];
  if (kind !== 'android') $$('[data-get]').forEach(b => b.addEventListener('click', e => { if (e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); pressed = b; pass.hidden = false; size = [behind.offsetWidth, behind.offsetHeight]; void pass.offsetWidth; pass.classList.add('open'); quiet(true); if (sky) sky.hold(true); G.to = 1; if (still.matches) G.rest(1); drawPass(); $('h2', pass).focus({preventScroll: true}); wake(); }));
  function closePass() { if (!pressed || !G.to) return; G.to = 0; if (still.matches) G.rest(0); pass.classList.remove('open'); quiet(false); wake(); }
  function drawPass() {
    const g = G.at, r = pressed.getBoundingClientRect(), w = Math.max(40, lerp(r.width, size[0], g)), h = Math.max(40, lerp(r.height, size[1], g)), x = lerp(r.left + r.width / 2, pass.clientWidth / 2, g), y = lerp(r.top + r.height / 2, innerHeight / 2, g);
    card.style.cssText = `left:${x - w / 2}px;top:${y - h / 2}px;width:${w}px;height:${h}px;border-radius:${lerp(r.height / 2, 36, clamp(g))}px;opacity:${clamp(g / .12)}`; behind.style.opacity = clamp((g - .35) / .45);
    if (!G.to && g === 0) { pass.hidden = true; if (sky) sky.hold(false); pressed.focus({preventScroll: true}); pressed = null; }
  }
  $('.pass > .dim').onclick = closePass;
  addEventListener('keydown', e => { if (e.key === 'Escape') { closeSheet(); closePass(); } else if (cur && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) step(e.key === 'ArrowRight' ? 1 : -1); });
  for (const e of [sheet, pass]) for (const k of ['wheel', 'touchmove']) e.addEventListener(k, v => { if (v.cancelable && !v.ctrlKey && !(v.touches && v.touches.length > 1)) v.preventDefault(); }, {passive: false});

  // ── a frame, only while something moves ──
  let raf = 0, last = 0;
  function wake() { if (!raf) raf = requestAnimationFrame(frame); }
  function frame(ms) {
    raf = 0; const dt = Math.min(.05, last ? (ms - last) / 1000 : 0); last = ms; let more = cards(dt); leaving();
    // however the page is flung, the light goes from day to night in no less than a breath
    const h = clockOf(); hour = hour === null || still.matches ? h : hour + clamp((h - hour) * (1 - Math.exp(-dt * 7)), -dt * 7, dt * 7); if (Math.abs(h - hour) < .004) hour = h; light(hour); more = more || hour !== h;
    if (cur) { M.step(dt); if (M.still(.0004)) M.rest(M.to); drawSheet(); more = more || (cur && (M.at !== M.to || (M.to === 1 && fly.style.visibility !== 'hidden'))); }
    if (pressed) { G.step(dt); if (G.still(.0015)) G.rest(G.to); drawPass(); more = more || (pressed && G.at !== G.to); }
    if (more && !document.hidden) wake(); else last = 0;
  }
  // the small button stands in for the large one wherever that isn't on screen; it keeps out of the way of his card
  const near = new Map(), large = [$('.get', mid), $('.end .get'), $('.story .ph')], seeing = new IntersectionObserver(es => { es.forEach(e => near.set(e.target, e.isIntersecting)); keep.classList.toggle('on', ![...near.values()].some(Boolean)); }, {rootMargin: '-10px 0px'}); large.forEach(b => seeing.observe(b));
  new IntersectionObserver(es => hero.classList.toggle('away', !es[0].isIntersecting)).observe(hero);
  addEventListener('scroll', wake, {passive: true}); document.addEventListener('visibilitychange', () => { last = 0; wake(); }); let wide = 0;
  const again = () => { if (stage.clientWidth !== wide || !TALL.matches) { wide = stage.clientWidth; layout(); } if (cur) { fill(cur.i); drawSheet(); } wake(); };
  addEventListener('resize', again); TALL.addEventListener('change', () => { wide = 0; again(); }); if (document.fonts) document.fonts.ready.then(() => { wide = 0; again(); });

  document.addEventListener('card:out', () => { if (sky) sky.hold(2); }); document.addEventListener('card:home', () => { if (sky) sky.hold(0); });      // the hand has all of the device

  const Land = window.__land = {T, sky, M, openSheet, still, TALL, clamp, lerp, $, $$, D, wake, lite: () => root.classList.toggle('lite', !!sky && sky.step > 2), at(u) { M.rest(u); if (cur) drawSheet(); }, wide: wide_, get busy() { return !!(cur || pressed); }, get shown() { return cur ? cur.i : null; }, get dealing() { return dealing.length > 0; }, get pass() { return G.at; }, get hour() { return hour; }, get beat() { return sky && sky.beat; }};
  wide = stage.clientWidth; layout(); const pics = T.filter(t => t.on).map(t => { const m = $('img', t.el); return m.decode ? m.decode().catch(() => {}) : 0; });
  if (root.classList.contains('opening')) { T.forEach(t => { t.el.style.visibility = 'hidden'; }); Promise.race([Promise.all(pics), new Promise(r => setTimeout(r, 450))]).then(() => { T.forEach(t => { if (t.on && !(cur && cur.t === t)) t.el.style.visibility = 'visible'; }); open(); }); }
  addEventListener('load', () => (window.requestIdleCallback || (f => setTimeout(f, 600)))(() => { if (!Sky.LITTLE && !(navigator.connection && navigator.connection.saveData)) T.forEach(t => t.on && warm(t.i)); }));
})();
