// Semwise's page, first half: the sky's day, the cards on the landing, what each opens, and the way to get it.
// scenes.js is the rest. Built by scripts/gen_semwise.py; how it should all behave is in docs/semwise/PLAN.md.
//
// Rules this file keeps:
//   - Nothing on the landing answers the pointer but the one card under it: it turns to face you, and that is all.
//   - A card isn't tilted by hand. It is turned by where it hangs, as if all were flying out of the word.
//   - No two cards touch at rest, nor any the words. So one that is picked up can come to the front unseen.
//   - As the page is scrolled they drift apart, gently. On a phone, never past its sides. The amounts are settled: PLAN.md, Y5.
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
  // the page may be scrolled by part of a point; it is painted on whole ones, but says where it is with the part. What flies home needs where it is painted
  const painted = () => { const D = devicePixelRatio || 1; return scrollY - Math.round(scrollY * D) / D; };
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
      const under = mid.offsetTop + mid.offsetHeight + 26, inner = Math.min(W, 560) - 48 - 12, wide = [inner * .53, inner * .47], cols = [0, 1].map(c => T.filter(t => t.col[0] === c).sort((a, b) => a.col[1] - b.col[1])), tall = t => wide[t.col[0]] * t.size * t.h / 372, sum = c => c.reduce((s, t) => s + tall(t), 0), gap = 18, long = Math.max(...cols.map(c => sum(c) + (c.length - 1) * gap));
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
      // as the page is scrolled by a screen: apart from the middle, those nearer by more, the high ones up as well, all a little larger.
      // The amounts are settled: PLAN.md, Y5. A phone has no room at its sides: there it is what fits
      const near = t.at[3], side = px < 0 ? -1 : 1, grow = tall ? 1.07 : 1 + .3 * near, spare = (side < 0 ? x : W - x) - w * grow / 2 - 3;
      t.out = tall ? {x: side * clamp(spare, 0, 40), y: -near * view * .07, s: grow, from: Math.max(0, y - view * .95), long: view} : {x: (x - W / 2) * .85 * near, y: -Math.max(0, .5 - y / H) * 2 * H * .4 * near, s: grow, from: 0, long: view};
      t.slot.style.setProperty('--z', t.at[3] > 1.05 ? 4 : t.at[3] > .8 ? 3 : 2); S.setProperty('--ox', t.out.x.toFixed(1) + 'px'); S.setProperty('--oy', t.out.y.toFixed(1) + 'px'); S.setProperty('--os', t.out.s.toFixed(3)); S.setProperty('--from', t.out.from.toFixed(0) + 'px'); S.setProperty('--to', (t.out.from + t.out.long).toFixed(0) + 'px');
    }
  }
  // how far out it is at this scroll. The browser does this by itself where it can (land.css, leave); here for the others, and for one that was let go half way
  const gone = t => { const p = still.matches ? 0 : clamp((scrollY - t.out.from) / t.out.long); return {x: t.out.x * p, y: t.out.y * p, s: lerp(1, t.out.s, p)}; };
  function leaving() { if (TIMED) return; for (const t of T) if (t.on && !t.slot.classList.contains('free')) { const g = gone(t), S = t.slot.style; S.translate = `${g.x.toFixed(1)}px ${g.y.toFixed(1)}px`; S.scale = g.s.toFixed(4); } }
  const css = (t, x, y, rx, ry, rz, s) => `translate3d(${(x - t.w * FINE / 2).toFixed(2)}px,${(y - t.H * FINE / 2).toFixed(2)}px,0) perspective(1100px) rotateZ(${rz.toFixed(5)}rad) rotateX(${rx.toFixed(5)}rad) rotateY(${ry.toFixed(5)}rad) scale(${(s / FINE).toFixed(5)})`;
  // how it stands this moment, about the middle of its slot
  function stand(t) { const f = clamp(t.face.at); return {x: t.x.at, y: t.y.at, rx: t.turn[1] * (1 - f) - t.lean[1].at * 5 * DEG * f, ry: -t.turn[0] * (1 - f) + t.lean[0].at * 5 * DEG * f, rz: t.roll.at, s: lerp(1 / HOVER, 1, f) * (1 - t.press.at * .025) * t.grow.at}; }
  function pose(t) { const p = stand(t); t.el.style.transform = css(t, p.x, p.y, p.rx, p.ry, p.rz, p.s); if (cur === null || cur.it.el !== t.el) t.el.style.visibility = 'visible'; }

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
      const n = t.hand; if (!n || n.up || n.gone) return; n.up = true; clearTimeout(n.timer); const c = el.getBoundingClientRect(), mx = c.left + c.width / 2, my = c.top + c.height / 2, g = gone(t); t.slot.classList.add('free'); t.slot.style.translate = t.slot.style.scale = ''; const o = t.bob.getBoundingClientRect(); if (g.s > 1.001) { t.x.at = mx - o.left; t.y.at = my - o.top; t.grow.at = g.s; } n.off = [o.left + t.x.at - n.at[0], o.top + t.y.at - n.at[1]];
      el.classList.add('held'); t.grow.to = 1; t.slot.style.zIndex = 9; hero.style.zIndex = 20; t.press.to = 0; try { el.setPointerCapture(n.id); } catch (er) {} if (n.touch) buzz(9); wake();
    };
    el.addEventListener('dragstart', e => e.preventDefault()); el.addEventListener('contextmenu', e => { if (t.hand && t.hand.touch) e.preventDefault(); });
    el.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') { t.over = spot(e); wake(); } }); el.addEventListener('pointerleave', () => { if (!t.hand) { t.over = null; wake(); } });
    el.addEventListener('focus', () => { if (el.matches(':focus-visible')) { t.over = [0, 0]; wake(); } }); el.addEventListener('blur', () => { t.over = null; wake(); });
    el.addEventListener('pointerdown', e => {
      if (e.button || t.hand) return; t.ate = false; warm('s' + t.i); const touch = e.pointerType === 'touch', at = [e.clientX, e.clientY];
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
    el.addEventListener('click', e => { if (e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); if (t.ate) { t.ate = false; return; } openSheet('card', t.i); });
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

  // ── something opened in place ──
  // What is pressed makes the journey itself: a card from the landing to where it lives on the app's screen, an alert to the top
  // of the phone, where a phone shows it. Under it the panel grows from its shape to the whole box, on one spring, M: at 0 the
  // picture is the page as it was, at 1 the whole box. Both ends are read afresh every frame, so it can turn back at any moment.
  // The panel is one full layer with one clip: no box changes its size while it grows.
  const alerts = $$('.alert'), turned = u => ease(clamp(u / .5)), twin = (el, as) => { const c = el.cloneNode(true); c.style.cssText = ''; c.tabIndex = -1; c.className = 'alert ' + as; return c; };
  // where an alert's three lines are in it, and its words alone, each line free to be moved
  const linesOf = root => { const R = root.getBoundingClientRect(), q = R.width / root.offsetWidth, aw = $('.aw', root); return {col: aw.getBoundingClientRect().width / q, kids: [...aw.children].map(e => { const r = e.getBoundingClientRect(); return {x: (r.left - R.left) / q, y: (r.top - R.top) / q, f: parseFloat(getComputedStyle(e).fontSize)}; })}; };
  const words = (el, as, at) => { const c = twin(el, as); $('.ai', c).remove(); c.style.cssText = 'display:block;padding:0;width:0'; c.lines = [...$('.aw', c).children]; for (const l of c.lines) l.style.cssText = `position:absolute;left:0;top:0;margin:0;width:${at.col}px;transform-origin:0 0`; return c; };
  // an alert as a phone arranges it; on a phone that's what it is already
  const ruler = document.createElement('div'); ruler.className = 'ruler'; document.body.append(ruler); let told = null;
  function tellAs(el) {
    const c = getComputedStyle(el); if (parseFloat(c.width) <= 440) return {w: parseFloat(c.width), h: parseFloat(c.height), rad: parseFloat(c.borderTopLeftRadius), pad: parseFloat(c.paddingLeft), ic: $('.ai', el).offsetWidth, lines: linesOf(el), other: false};
    ruler.replaceChildren(twin(el, 'told')); const h = Math.ceil(ruler.firstChild.getBoundingClientRect().height), lines = linesOf(ruler.firstChild); ruler.replaceChildren(); return {w: 382, h, rad: 24, pad: 13, ic: 36, lines, other: true};
  }
  const DECKS = {
    card: T.map((t, i) => ({key: 's' + i, el: t.el, near: .95, on: () => t.on, size: () => [t.w * FINE, t.H * FINE], place: () => ({x: 206, y: t.top + t.h / 2, w: 372}), low: t.top + t.h, back: () => pose(t),
      at() { const o = t.bob.getBoundingClientRect(), g = t.slot.classList.contains('free') ? 1 : gone(t).s, q = stand(t), s = q.s * g; return {...q, x: o.left + q.x * g, y: o.top + painted() + q.y * g, w: t.w * s, h: t.H * s, rad: t.w * s * .07, o: 1}; },
      copy() { const i = document.createElement('i'); fly.style.setProperty('--ry', (7.2 * 372 / t.h).toFixed(2) + '%'); return [i, $('img', t.el).cloneNode()]; }})),
    // an alert is wide on a computer, and a phone shows it narrower and taller: its white and its mark make the journey as one,
    // and its words settle into the phone's arrangement on the way
    alert: alerts.map((el, i) => ({key: 'a' + i, el, near: .97, stays: true, on: () => true, size: () => { const c = getComputedStyle(el); return [parseFloat(c.width), parseFloat(c.height)]; }, place: () => ({x: 206, y: 50 + 194 * told.h / told.w, w: 388}), low: 460, back() {}, show: () => window.__land.scenes.tell(i, true),
      at() { const r = el.getBoundingClientRect(); return {x: r.left + r.width / 2, y: r.top + painted() + r.height / 2, w: r.width, h: r.height, rx: 0, ry: 0, rz: 0, rad: parseFloat(getComputedStyle(el).borderTopLeftRadius) * r.width / el.offsetWidth, o: +el.parentElement.style.getPropertyValue('--o') || 1}; },
      copy() {
        const skin = document.createElement('div'), clip = document.createElement('div'), mark = $('.ai', el).cloneNode(true), c = getComputedStyle(el), ic = $('.ai', el).offsetWidth, own = linesOf(el), a = words(el, 'bare', own), b = told.other ? words(el, 'bare told', told.lines) : null;
        skin.className = 'skin'; skin.style.backgroundColor = c.backgroundColor; requestAnimationFrame(() => { skin.style.backgroundColor = ''; }); clip.className = 'clip'; clip.append(a, ...(b ? [b] : []));
        mark.style.cssText = `position:absolute;left:0;top:0;transform-origin:0 0;width:${ic}px`; this.parts = {skin, a, b, mark, ic, own, pad: [parseFloat(c.paddingLeft), parseFloat(c.paddingTop)]}; return [skin, clip, mark];
      },
      draw(u, g, f) {
        if (u < .004) { u = 0; g = {w: f.w, h: f.h}; }      // all but home: its insides are drawn just as they rest, and only the whole still moves
        const {skin, a, b, mark, pad, ic, own} = this.parts, e = turned(u), S = lerp(f.w / F[0], home.w / told.w, u), kA = g.w / F[0], kB = g.w / told.w, rad = lerp(f.rad, told.rad * home.w / told.w, u), k = lerp(ic * kA, told.ic * kB, e) / ic;
        Object.assign(skin.style, {width: g.w / S + 'px', height: g.h / S + 'px', transform: `scale(${S})`, borderRadius: rad / S + 'px'});
        // every line is in one place and of one size in both arrangements: the words they share lie exactly on each other, and only those that wrap dissolve
        own.kids.forEach((o, i) => { const t = told.lines.kids[i], x = lerp(o.x * kA, t.x * kB, e), y = lerp(o.y * kA, t.y * kB, e), size = lerp(o.f * kA, t.f * kB, e); for (const [set, f] of [[a, o.f], [b, t.f]]) if (set) set.lines[i].style.transform = `translate(${x}px,${y}px) scale(${size / f})`; });
        if (b) { a.style.opacity = 1 - clamp((u - .25) / .13); b.style.opacity = clamp((u - .18) / .13); }
        mark.style.transform = `translate(${lerp(pad[0] * kA, told.pad * kB, e)}px,${lerp(pad[1] * kA, told.pad * kB, e)}px) scale(${k})`;
      }})),
  };
  const sheet = $('.sheet'), box = $('.box'), win = $('.win'), inside = $('.box .body'), fly = $('.fly'), dim = $('.sheet > .dim'), shut = $('.x', box), steps_ = $('.step', box), M = new Spring(19, .96), warmed = new Set(); let cur = null, B = null, home = null, said = null, F = [1, 1], busy = false;
  const quiet = on => { [$('main'), $('.top'), keep].forEach(e => { e.inert = on; }); setTimeout(() => document.dispatchEvent(new Event('land:quiet')), on ? 0 : 500); };      // and what plays by itself waits
  function warm(key) { if (warmed.has(key)) return; warmed.add(key); const m = new Image(), s = $('img', $('#' + key).content); m.sizes = s.getAttribute('sizes'); m.srcset = s.getAttribute('srcset'); m.src = s.getAttribute('src'); if (m.decode) m.decode().catch(() => {}); }
  const standIn = on => { const b = $('.banner', inside); if (b) b.style.visibility = on ? '' : 'hidden'; };      // one alert is seen at a time: the one that flew, or, once stepped to, the one on the phone
  const flyOff = () => { fly.style.visibility = 'hidden'; standIn(true); };
  function copy(it) { F = it.size(); fly.replaceChildren(...it.copy()); fly.style.width = F[0] + 'px'; fly.style.height = ''; fly.style.visibility = 'visible'; standIn(false); }
  function fill(it) {
    inside.replaceChildren($('#' + it.key).content.cloneNode(true)); box.setAttribute('aria-label', $('h2', inside).textContent); const ph = $('.ph', inside); if (it.stays) told = tellAs(it.el); const at = it.place(); B = box.getBoundingClientRect(); ph.style.removeProperty('--w');
    if (TALL.matches) { const top = ph.getBoundingClientRect().top - B.top, w = (B.height - top - 22) / (it.low * .934 / 412 + .033); ph.style.setProperty('--w', clamp(w, 170, Math.min(sheet.clientWidth * .74, 330 + Math.max(0, sheet.clientWidth - 500) * .35)) + 'px'); }
    const tx = $('.tx', inside), t = tx.getBoundingClientRect(), g = document.createRange(); let end = 0; for (const e of $$('h2 span, p', tx)) { g.selectNodeContents(e.firstChild); for (const q of g.getClientRects()) end = Math.max(end, q.right); } said = {x: t.left - B.left, y: t.top - B.top, w: end - t.left, h: t.height};
    const r = $('.sc', inside).getBoundingClientRect(), k = r.width / 412, p = ph.getBoundingClientRect(); ph.style.transformOrigin = `${r.left + at.x * k - p.left}px ${r.top + at.y * k - p.top}px`; home = {x: r.left + at.x * k, y: r.top + at.y * k, w: at.w * k}; home.aside = home.x - p.left; home.up = home.y - p.top; if (cur) cur.clear = 0;
    if (it.stays) { const K = home.w / told.w, b = twin(it.el, told.other ? 'told' : ''), under = document.createElement('i'); b.classList.add('banner'); b.inert = true; b.style.cssText = `left:${(at.x - at.w / 2) * k}px;top:${at.y * k - told.h * K / 2}px;width:${told.w}px;height:${told.h}px;transform:scale(${K})`; under.className = 'under'; under.style.height = at.y * k + told.h * K / 2 + 30 * k + 'px'; $('.sc', inside).append(under, b); }      // the app's screens have no alert on them: it stays there itself
  }
  function openSheet(deck, i) {
    const it = DECKS[deck][i]; if (cur || !it) return; dealt(); warm(it.key); cur = {deck, i, it}; sheet.hidden = false; fill(it); copy(it); quiet(true); $('h2', inside).focus({preventScroll: true}); T.forEach(t => { t.over = null; }); if (sky) sky.hold(true);
    M.rest(0); M.to = 1; if (still.matches) M.rest(1); drawSheet(); it.el.style.visibility = 'hidden'; wake();
  }
  function closeSheet() { if (!cur || !M.to) return; copy(cur.it); M.to = 0; if (still.matches) M.rest(0); quiet(false); if (sky) sky.hold(true); wake(); }
  // where everything is at u: what flies (x, y, w), the panel (L, R, Y, Z), the words (left, top, k), the phone's size (grown)
  function way(it, f, u) {
    const tall = TALL.matches, x = lerp(f.x, home.x, u), y = lerp(f.y, home.y, u), w = lerp(f.w, home.w, u), q = ease(clamp(u)), h = w * (it.stays ? lerp(f.h / f.w, told.h / told.w, turned(u)) : f.h / f.w), fw = w * it.near, fh = h * (it.near - .02);
    const L = lerp(x - fw / 2, B.left, q), R = lerp(x + fw / 2, B.right, q), Y = lerp(y - fh / 2, B.top, q), Z = lerp(y + fh / 2, B.bottom, q), k = (R - L) / B.width, left = L + said.x * k, top = tall ? Y + said.y * k : (Y + Z) / 2 + (said.y - B.height / 2) * k;
    return {x, y, w, h, L, R, Y, Z, k, left, top, grown: it.stays ? lerp(1, w / home.w, .35) : w / home.w};
  }
  // the moment the phone is out of the words' way: they come in then, never from under it
  function clearOf(it, f) { for (let u = .45; u < .9; u += .02) { const g = way(it, f, u); if (TALL.matches ? g.top + said.h * g.k < g.y - home.up * g.grown - 4 : g.left + said.w * g.k < g.x - home.aside * g.grown - 8) return u; } return .9; }
  function drawSheet() {
    const {it} = cur, u = M.at, c = clamp(u), f = it.at(), tall = TALL.matches, there = it.stays && u > .9985 ? 1 : u, g = way(it, f, there), {x, y, w, h, L, R, Y, Z, k, left, top, grown} = g;
    // the panel hugs what flies, wherever that is, and grows out from under it
    const rad = lerp(f.rad, tall ? 32 : 40, c), flat = tall ? rad * (1 - c) : rad;
    win.style.clipPath = `inset(${Y.toFixed(2)}px ${(sheet.clientWidth - R).toFixed(2)}px ${(sheet.clientHeight - Z).toFixed(2)}px ${L.toFixed(2)}px round ${rad.toFixed(1)}px ${rad.toFixed(1)}px ${flat.toFixed(1)}px ${flat.toFixed(1)}px)`;
    win.style.opacity = clamp(u / .06); dim.style.opacity = c;
    const v = clamp((u - .45) / .45), words = $('.tx', inside), ph = $('.ph', inside); ph.style.opacity = clamp((u - .12) / .5); if (u < .45) cur.clear = 0; else if (!cur.clear) cur.clear = clearOf(it, f);
    // what is on the panel keeps to its edges while it grows: nothing is ever cut by one
    words.style.opacity = u < .45 ? 0 : clamp((u - cur.clear) / Math.min(.35, .985 - cur.clear)); words.style.transform = u === 1 ? '' : `translate(${(left - B.left - said.x).toFixed(1)}px,${(top - B.top - said.y).toFixed(1)}px) scale(${k.toFixed(4)})`;
    for (const [e, dx, dy] of [[shut, R - B.right, Y - B.top], [steps_, L - B.left, tall ? Y - B.top : Z - B.bottom]]) { e.style.opacity = v; e.style.transform = u === 1 ? '' : `translate(${dx.toFixed(1)}px,${dy.toFixed(1)}px)`; }
    // the phone is fast to what flies: it comes in round it, wherever that is, and the two are never seen apart
    const turn = f.rx || f.ry || f.rz ? `perspective(1100px) rotateZ(${f.rz * (1 - u)}rad) rotateX(${f.rx * (1 - u)}rad) rotateY(${f.ry * (1 - u)}rad)` : '';
    fly.style.opacity = lerp(f.o, 1, clamp(u * 5));
    if (it.stays) { const D = devicePixelRatio || 1, on = v => Math.round(v * D) / D; fly.style.transform = `translate3d(${on(x - w / 2)}px,${on(y - h / 2)}px,0)`; fly.style.width = w + 'px'; fly.style.height = h + 'px'; if (fly.firstChild) it.draw(there, g, f); }
    else { fly.style.transform = `translate3d(${x - F[0] / 2}px,${y - F[1] / 2}px,0) ${turn} scale(${w / F[0]})`; if (fly.firstChild) fly.firstChild.style.opacity = 1 - c; }
    ph.style.transform = u === 1 ? '' : `translate3d(${x - home.x}px,${y - home.y}px,0) ${turn} scale(${grown})`;
    if (M.to === 1 && u === 1) { const m = $('.sc img', inside); if (!it.stays && m.complete && m.naturalWidth) flyOff(); if (sky) sky.hold(false); }
    if (M.to === 0 && u === 0) { cur = null; it.el.style.visibility = ''; it.back(); sheet.hidden = true; inside.replaceChildren(); fly.replaceChildren(); if (sky) sky.hold(false); if (document.activeElement === document.body) { it.el.focus({preventScroll: true}); if (!it.el.matches(':focus-visible')) T.forEach(t => { t.over = null; }); } }
  }
  function step(by) {
    if (!cur || !M.to || busy) return; busy = true; const deck = DECKS[cur.deck]; let to = cur.i; do to = (to + by + deck.length) % deck.length; while (!deck[to].on()); warm(deck[to].key); M.rest(1); drawSheet(); flyOff();
    inside.animate([{transform: 'none', opacity: 1}, {transform: `translateX(${-by * 34}px)`, opacity: 0}], {duration: still.matches ? 1 : 130, easing: 'cubic-bezier(.4,0,1,1)', fill: 'forwards'}).finished.then(a => {
      a.cancel(); if (cur) { const it = deck[to]; cur.it.el.style.visibility = ''; cur.it.back(); cur = {deck: cur.deck, i: to, it}; if (it.show) it.show(); it.el.style.visibility = 'hidden'; fly.replaceChildren(); fill(it); drawSheet(); flyOff(); inside.animate([{transform: `translateX(${by * 54}px)`, opacity: 0}, {transform: 'none', opacity: 1}], {duration: still.matches ? 1 : 340, easing: 'cubic-bezier(.15,.9,.25,1)'}); $('h2', inside).focus({preventScroll: true}); } busy = false;
    });
  }
  $('.x', box).onclick = closeSheet; dim.onclick = closeSheet; $$('[data-step]', box).forEach(b => { b.onclick = () => step(+b.dataset.step); }); alerts.forEach((b, i) => { b.addEventListener('pointerdown', () => warm('a' + i)); b.onclick = () => openSheet('alert', i); });

  // ── the way to get it: an Android phone goes to Semwise's own site, where ?get starts the download; anything else is shown a code ──
  // The button and the panel are made of the same three pieces: the app's icon, its name, and a blue pill. Each goes from its
  // place in the one to its place in the other, and the panel grows round them: at 0 it is the button.
  const pass = $('.pass'), card = $('.pass .card'), behind = $('.pass .back'), pill = $('.p-go i'), G = new Spring(15, .94), PIECES = ['.g-ic', '.g-w', '.p-go'], out = $('.p-x', pass); let pressed = null, size = [0, 0], ends = [], extras = [];
  const SAY = kind === 'ios' ? ['Semwise is an Android app', 'It doesn’t run on an iPhone. A friend with an Android phone can scan this to get it.'] : ['Scan it with your phone', 'Your camera opens Semwise’s page, and you get it from there.'];
  $('h2', pass).textContent = SAY[0]; $('p', pass).textContent = SAY[1]; const mids = r => [r.left + r.width / 2, r.top + r.height / 2, r.width, r.height];
  function measurePass() { for (const q of PIECES) $(q, pass).style.transform = ''; pill.style.cssText = ''; size = [behind.offsetWidth, behind.offsetHeight]; const b = mids(behind.getBoundingClientRect()); ends = PIECES.map(q => { const m = mids($(q, pass).getBoundingClientRect()); return [m[0] - b[0], m[1] - b[1], m[2], m[3]]; }); extras = [['.qr', .56], ['h2', .66], ['p', .66], ['.p-x', .6]].map(([q, from]) => { const e = $(q, pass); e.style.transform = ''; const m = mids(e.getBoundingClientRect()); return [e, m[0] - b[0], m[1] - b[1], from]; }); }
  if (kind !== 'android') $$('[data-get]').forEach(b => b.addEventListener('click', e => { if (e.metaKey || e.ctrlKey || e.shiftKey || pressed) return; e.preventDefault(); pressed = b; pass.hidden = false; card.style.cssText = 'left:0;top:0;width:100%;height:100%'; measurePass(); void pass.offsetWidth; pass.classList.add('open'); quiet(true); if (sky) sky.hold(true); G.rest(0); G.to = 1; if (still.matches) G.rest(1); drawPass(); b.style.visibility = 'hidden'; $('h2', pass).focus({preventScroll: true}); wake(); }));
  function closePass() { if (!pressed || !G.to) return; G.to = 0; if (still.matches) G.rest(0); pass.classList.remove('open'); quiet(false); wake(); }
  function drawPass() {
    const g = G.at, c = clamp(g), off = pressed.closest('.keep') ? 0 : painted(), here = e => { const m = mids(e.getBoundingClientRect()); m[1] += off; return m; }, r = here(pressed), mid = [pass.clientWidth / 2, pass.clientHeight / 2], now = [lerp(r[0], mid[0], g), lerp(r[1], mid[1], g)], w = Math.max(40, lerp(r[2], size[0], g)), h = Math.max(40, lerp(r[3], size[1], g));
    card.style.cssText = `left:${now[0] - w / 2}px;top:${now[1] - h / 2}px;width:${w}px;height:${h}px;border-radius:${lerp(parseFloat(getComputedStyle(pressed).borderTopLeftRadius), 36, c)}px`;
    [$('.g-ic', pressed), $('.g-w', pressed), $('.g-go', pressed)].forEach((from, i) => {
      const a = here(from), z = ends[i], to = $(PIECES[i], pass), k = i === 2 ? 1 : lerp(a[3] / z[3], 1, g), left = i === 1 ? lerp(a[0] - a[2] / 2, mid[0] + z[0] - z[2] / 2, g) + z[2] * k / 2 : lerp(a[0], mid[0] + z[0], g);      // the name keeps its left edge
      to.style.transform = g === 1 ? '' : `translate(${left - now[0] - z[0]}px,${lerp(a[1], mid[1] + z[1], g) - now[1] - z[1]}px) scale(${k})`; if (i === 2) { pill.style.width = lerp(a[2], z[2], g) + 'px'; pill.style.height = lerp(a[3], z[3], g) + 'px'; $('.p-get', to).style.fontSize = getComputedStyle(from).fontSize; }
    });
    $('.p-get', pass).style.opacity = 1 - clamp((g - .5) / .22); $('.p-open', pass).style.opacity = clamp((g - .6) / .28); $('.p-open', pass).style.transform = g === 1 ? '' : `scale(${clamp(parseFloat(pill.style.width) / ends[2][2])})`; const kx = w / size[0], ky = h / size[1], k = Math.min(kx, ky);
    extras.forEach(([e, x, y, from]) => { e.style.opacity = clamp((g - from) / (.98 - from)); e.style.transform = g === 1 ? '' : e === out ? `translate(${(w - size[0]) / 2}px,${(size[1] - h) / 2}px)` : `translate(${x * (kx - 1)}px,${y * (ky - 1)}px) scale(${k})`; });
    if (!G.to && g === 0) { pass.hidden = true; if (sky) sky.hold(false); pressed.style.visibility = ''; pressed.focus({preventScroll: true}); pressed = null; }
  }
  $('.p-x').onclick = closePass;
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
    if (cur) { M.step(dt); if (M.still(.0001)) M.rest(M.to); drawSheet(); more = more || (cur && (M.at !== M.to || (M.to === 1 && !cur?.it.stays && fly.style.visibility !== 'hidden'))); }
    if (pressed) { G.step(dt); if (G.still(.0015)) G.rest(G.to); drawPass(); more = more || (pressed && G.at !== G.to); }
    if (more && !document.hidden) wake(); else last = 0;
  }
  // the small button stands in for the large one wherever that isn't on screen; it keeps out of the way of his card
  const near = new Map(), large = [$('.get', mid), $('.end .get'), $('.story .ph')], seeing = new IntersectionObserver(es => { es.forEach(e => near.set(e.target, e.isIntersecting)); keep.classList.toggle('on', ![...near.values()].some(Boolean)); }, {rootMargin: '-10px 0px'}); large.forEach(b => seeing.observe(b));
  new IntersectionObserver(es => hero.classList.toggle('away', !es[0].isIntersecting)).observe(hero);
  addEventListener('scroll', wake, {passive: true}); document.addEventListener('visibilitychange', () => { last = 0; wake(); }); let wide = 0;
  const again = () => { if (stage.clientWidth !== wide || !TALL.matches) { wide = stage.clientWidth; layout(); } if (cur) { fill(cur.it); if (cur.it.stays && fly.style.visibility !== 'hidden') copy(cur.it); drawSheet(); } wake(); };
  addEventListener('resize', () => { again(); if (pressed) { card.style.cssText = 'left:0;top:0;width:100%;height:100%'; measurePass(); drawPass(); } }); TALL.addEventListener('change', () => { wide = 0; again(); }); if (document.fonts) document.fonts.ready.then(() => { wide = 0; again(); });

  document.addEventListener('card:out', () => { if (sky) sky.hold(2); }); document.addEventListener('card:home', () => { if (sky) sky.hold(0); });      // the hand has all of the device

  const Land = window.__land = {T, sky, M, openSheet, still, TALL, clamp, lerp, $, $$, D, wake, lite: () => root.classList.toggle('lite', !!sky && sky.step > 2), at(u) { M.rest(u); if (cur) drawSheet(); }, passAt(u) { G.rest(u); if (pressed) drawPass(); }, G, wide: wide_, get busy() { return !!(cur || pressed); }, get shown() { return cur ? cur.i : null; }, get dealing() { return dealing.length > 0; }, get pass() { return G.at; }, get hour() { return hour; }, get beat() { return sky && sky.beat; }};
  wide = stage.clientWidth; layout(); const pics = T.filter(t => t.on).map(t => { const m = $('img', t.el); return m.decode ? m.decode().catch(() => {}) : 0; });
  if (root.classList.contains('opening')) { T.forEach(t => { t.el.style.visibility = 'hidden'; }); Promise.race([Promise.all(pics), new Promise(r => setTimeout(r, 450))]).then(() => { T.forEach(t => { if (t.on && !(cur && cur.it.el === t.el)) t.el.style.visibility = 'visible'; }); open(); }); }
  addEventListener('load', () => (window.requestIdleCallback || (f => setTimeout(f, 600)))(() => { if (!Sky.LITTLE && !(navigator.connection && navigator.connection.saveData)) T.forEach(t => t.on && warm('s' + t.i)); }));
})();
