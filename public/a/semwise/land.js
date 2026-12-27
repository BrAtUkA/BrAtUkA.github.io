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
//   - A card is seen from the moment it is dealt and never before: `came` alone says so. (Two things showed cards once, and on a first
//     visit they were there, gone, and there again.) Nothing is dealt until its picture and the lettering are ready.
//   - Nothing runs while nothing happens: the drift and the leaving are the browser's own (CSS), the springs stop when still.
//   - Nothing is measured while the page is scrolled, and nothing is painted while something flies: what moves is a finished layer, and the
//     browser moves it by itself (transform and opacity alone). tests/perf/profile.js says what a frame costs; run it before and after.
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
    rest: look(0x3F4490, 0x0B0C30, 0x2C2F86, 0x7F7CC4, 0x1A1C5E), end: look(0x5C8CDA, 0x0B2A78, 0x2F6FE0, 0x6690D6, 0x174BC4), made: look(0x62656F, 0x0A0A0E, 0xAE111E, 0x918B91, 0x1C1D24),
  };
  const parts = Object.keys(TONES).map(k => $('.' + k)), tones = Object.values(TONES), COLOURS = ['main', 'low', 'mid', 'high', 'glow']; const tone = {}; for (const k of COLOURS) tone[k] = [...DAY[k]]; let hour = 0, lit = false;
  // What can wait: the live sky (its still picture is there from the first paint), and all that lies further down. While the landing opens nothing of it is
  // done; then a piece at a time, in quiet moments, the next only when the one before is through. Whoever starts to scroll sooner starts it sooner.
  // (All of it was done as the page began, 0.7 s of it on a slow phone, with the letters already rising: the opening stood still)
  const jobs = []; let free = false, at_ = 0; const calm = f => { at_ = window.requestIdleCallback ? requestIdleCallback(f, {timeout: 200}) : setTimeout(f, 24); }, pump = () => { if (free && !at_ && jobs.length) calm(() => { at_ = 0; const f = jobs[0]; if (f() !== false) jobs.splice(jobs.indexOf(f), 1); pump(); }); };
  const later = f => { jobs.push(f); pump(); }, begin = () => { free = true; pump(); };      // a job that isn't through says false, and is called again
  let sky = null; const dawn = () => { if (!Sky.ahead()) return false; sky = Sky.live($('.sky'), {shape: {...DAY, turn: 180, band: 1.05, depth: 1.66, relief: .6, front: 1.4}, tone: () => tone, changed: () => { Land.lite(); if (!lit) { lit = true; setTimeout(() => root.classList.add('live'), 800); } }}); };
  // Where each part begins is measured when the page takes its shape, and not again: asked for in the middle of a scroll it made the browser
  // lay the page out for the answer, every frame. Each part's own light is there by the time its first words are in the middle of the screen
  let tops = [], high = innerHeight, ys = scrollY, pace = 0; const survey = () => { const y = scrollY; high = innerHeight; tops = parts.map(e => e.getBoundingClientRect().top + y); };
  const hourAt = y => { let h = 0; for (let i = 1; i < tops.length; i++) h += ease(clamp((high * 1.02 - tops[i] + y) / (high * .72))); return h; };
  // The colours go straight to those of where the page is, and never through the parts between: they did, and a flick of the scrollbar ran the whole
  // day past in a second. While the page is flung they hardly move at all, and settle where it comes to rest
  function light(dt) {
    const y = scrollY, h = hour = hourAt(y), i = Math.min(tones.length - 2, Math.floor(h)), f = h - i, v = dt > 0 ? Math.abs(y - ys) / high / dt : 0; ys = y; pace = Math.min(7, v > pace ? pace + (v - pace) * (1 - Math.exp(-dt * 12)) : pace * Math.exp(-dt * 1.7));
    const k = still.matches || first ? 1 : 1 - Math.exp(-dt * lerp(6.5, .5, clamp((pace - 1.2) / 3))); let far = 0; first = false;
    for (const n of COLOURS) for (let c = 0; c < 3; c++) { const to = lerp(tones[i][n][c], tones[i + 1][n][c], f), d = to - tone[n][c]; tone[n][c] += d * k; far = Math.max(far, Math.abs(d * (1 - k))); }
    if (sky) sky.again(); if (far >= .0015) return true; root.style.backgroundColor = `rgb(${tone.glow.map(c => Math.round(c * 255)).join()})`; return false;      // (what is behind the sky is of its colour too, should it ever be seen)
  }
  let first = true;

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
    for (const t of T) { t.slot.style.display = t.on ? '' : 'none'; if (t.on) pose(t); see(t); } leaving(); survey(); wake();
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
  function pose(t) { const p = stand(t); t.el.style.transform = css(t, p.x, p.y, p.rx, p.ry, p.rz, p.s); }
  // whether it is there to be seen, and the only place that is said
  let came = false; const see = t => { t.el.style.visibility = came && t.on && !(cur && cur.t === t) ? 'visible' : 'hidden'; };

  // the opening: the cards come up as a pack and are dealt out. It is worked out once and handed to the browser, so nothing the
  // page is busy with can make it stumble
  let dealing = [];
  function open() {
    came = true; T.forEach(see); if (scrollY > innerHeight * .6) root.classList.remove('opening');      // (reloaded further down: nobody would see it)
    if (!root.classList.contains('opening') || still.matches) { if (window.__quiet) window.__quiet(begin); else begin(); return; } const W = stage.clientWidth, H = stage.clientHeight, tall = TALL.matches, under = tall ? mid.offsetTop + mid.offsetHeight : 0, cx = W / 2, cy = tall ? under + (innerHeight - under) * .5 : H * .56;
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
    // they lie under the foot of the screen until they are drawn: the pack comes up when three pictures in a row were on time, or after 0.7 s whatever happens
    { const all = dealing, t0 = performance.now(); let was = 0, good = 0; all.forEach(a => a.pause()); const f = ms => { good = was && ms - was < 26 ? good + 1 : 0; was = ms; if (good < 3 && performance.now() - t0 < 700) { if (dealing === all) requestAnimationFrame(f); return; } all.forEach(a => { if (a.playState === 'paused') a.play(); }); }; requestAnimationFrame(f); }
    Promise.all(dealing.map(a => a.finished)).catch(() => {}).then(() => { dealing = []; root.classList.remove('opening'); begin(); });
  }
  const dealt = () => { dealing.forEach(a => a.finish()); };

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
    el.addEventListener('click', e => { if (e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); if (t.ate) { t.ate = false; return; } openSheet(t.i); });
  }
  let loose = false;                                       // one is held, or on its way home
  function cards(dt) {
    let busy = false, any = false;
    for (const t of T) {
      if (!t.on || (t.rest && !t.hand && !t.over)) continue; t.rest = false; const n = t.hand, face = !!(t.over || n) && cur === null; t.face.to = face ? 1 : 0; t.lean[0].to = face && t.over && !still.matches ? t.over[0] : 0; t.lean[1].to = face && t.over && !still.matches ? t.over[1] : 0;
      if (n && n.up) {
        const o = t.bob.getBoundingClientRect(), g = 1 - Math.exp(-dt * 12); t.x.rest(n.at[0] + n.off[0] - o.left); t.y.rest(n.at[1] + n.off[1] - o.top);
        if (dt > 0) for (const i of [0, 1]) { n.v[i] += ((n.at[i] - n.last[i]) / dt - n.v[i]) * g; n.last[i] = n.at[i]; }
        t.roll.to = still.matches ? 0 : clamp((n.grip[0] * n.v[1] - n.grip[1] * n.v[0]) / 4200, -.16, .16) + clamp(n.v[0] / 12000, -.06, .06); busy = any = true;
      }
      const S = springs(t), free = t.slot.classList.contains('free'); if (free && !n) { const g = gone(t); t.x.to = g.x; t.y.to = g.y; t.grow.to = g.s; }       // let go while the page is further on: it goes to where it would be by now
      if (!n && S.every((s, i) => s.still(i < 2 ? .06 : .0006))) { if (free) { t.slot.classList.remove('free'); t.x.rest(0); t.y.rest(0); t.grow.rest(1); leaving(); } S.forEach(s => s.rest(s.to)); t.rest = true; if (t.slot.style.zIndex) t.slot.style.zIndex = ''; } else { S.forEach(s => s.step(dt)); busy = true; if (t.slot.style.zIndex) any = true; }
      pose(t);
    }
    if (any !== loose) { loose = any; hero.style.zIndex = any ? 20 : ''; if (sky) sky.hold(any); } return busy;
  }

  // ── something opened in place ──
  // The card that is pressed makes the journey itself, from the landing to where it lives on the app's screen. The panel comes with it: on a
  // phone up from the foot of the screen, on a computer out of the card's own place. Three finished layers (the dark behind, the panel, the
  // card), each moved by the browser itself from where it was to where it will be, on one spring; the page's thread only starts them.
  // (Before, one shape was cut afresh every frame and everything in it painted again: smooth on a computer, 17 pieces of the page a frame
  // on a phone.) Under the card its place on the screen is kept empty until it lands, so there is never a second one of it.
  const sheet = $('.sheet'), box = $('.box'), win = $('.win'), inside = $('.box .body'), fly = $('.fly'), dim = $('.sheet > .dim'), warmed = new Map(); let cur = null, home = null, busy = false, moves = [], way = 0;
  const quiet = on => { [$('main'), $('.top'), keep].forEach(e => { e.inert = on; }); setTimeout(() => document.dispatchEvent(new Event('land:quiet')), on ? 0 : 500); };      // and what plays by itself waits
  // the very picture that will be shown is fetched and unpacked beforehand, and kept: a copy of it would be unpacked again, and come late
  function warm(i) { let m = warmed.get(i); if (m) return m; const s = $('img', $('#s' + i).content); m = document.importNode(s, true); warmed.set(i, m); if (m.decode) m.decode().catch(() => {}); return m; }
  // the spring, once, as the browser's own easing; and the same for going home, which has less far to swing
  const eased = (p, give, long) => { const s = new Spring(p, give), o = [0]; s.to = 1; for (let i = 1; i <= 48; i++) { s.step(long / 48); o.push(+s.at.toFixed(4)); } o[48] = 1; return `linear(${o.join(',')})`; }, OPEN = [520, eased(13.5, .92, .52)];
  // Going home the panel folds back into the card it came from: it closes round it from all sides while the two fly together, on one spring, and is gone under it
  // as it lands. It is solid all the way, so nothing is ever read through it, and nothing is left behind. (For a while it was two loose movements, a sheet
  // that fell and a card that flew: lighter, and worse.) Where everything is at every step is worked out here once and handed to the browser.
  const FOLD = [13, .82];
  function fill(t) {
    inside.replaceChildren($('#s' + t.i).content.cloneNode(true)); const m = warm(t.i); $('.sc img', inside).replaceWith(m); box.setAttribute('aria-label', $('h2', inside).textContent); const ph = $('.ph', inside), B = box.getBoundingClientRect(), low = t.top + t.h; ph.style.removeProperty('--w');
    if (TALL.matches) { const top = ph.getBoundingClientRect().top - B.top, w = (B.height - top - 22) / (low * .934 / 412 + .033); ph.style.setProperty('--w', Math.floor(clamp(w, 170, Math.min(sheet.clientWidth * .74, 330 + Math.max(0, sheet.clientWidth - 500) * .35))) + 'px'); }
    const sc = $('.sc', inside), r = sc.getBoundingClientRect(), k = r.width / 412; home = {x: r.left + 206 * k, y: r.top + (t.top + t.h / 2) * k, w: 372 * k}; home.box = [B.left + B.width / 2, B.top + B.height / 2, B.width, B.height];
    const gap = document.createElement('i'); gap.className = 'gap'; gap.style.cssText = `left:${19.4 * k}px;width:${373.2 * k}px;top:${(t.top - .6) * k}px;height:${(t.h + 1.2) * k}px;border-radius:${26 * k}px`; m.after(gap);
  }
  // where the card is on the page now, as what flies must be drawn to lie exactly on it
  const place = t => { const o = t.bob.getBoundingClientRect(), g = t.slot.classList.contains('free') ? 1 : gone(t).s, q = stand(t), s = q.s * g; const as = v => +v.toFixed(2);      // (rounded as pose rounds it, or its edges are drawn a hair apart)
    return `translate3d(${o.left + as(q.x * g - t.w * FINE / 2)}px,${o.top + painted() + as(q.y * g - t.H * FINE / 2)}px,0) perspective(1100px) rotateZ(${q.rz.toFixed(5)}rad) rotateX(${q.rx.toFixed(5)}rad) rotateY(${q.ry.toFixed(5)}rad) scale(${(s / FINE).toFixed(5)})`; };
  const landed = t => `translate3d(${(home.x - t.w * FINE / 2).toFixed(2)}px,${(home.y - t.H * FINE / 2).toFixed(2)}px,0) perspective(1100px) rotateZ(0rad) rotateX(0rad) rotateY(0rad) scale(${(home.w / (t.w * FINE)).toFixed(5)})`;
  function copy(t) { const i = document.createElement('i'), m = $('img', t.el).cloneNode(); m.decoding = 'sync'; fly.style.setProperty('--ry', (7.2 * 372 / t.h).toFixed(2) + '%'); fly.replaceChildren(i, m); fly.style.width = t.w * FINE + 'px'; }
  // the panel at the start of its way: under the foot of the screen, or small in the card's own place
  const under = t => { if (TALL.matches) return ['translate3d(0,102%,0)', 1]; const o = t.bob.getBoundingClientRect(), s = clamp(t.w * gone(t).s / home.box[2] * 1.15, .2, .6); return [`translate3d(${(o.left - home.box[0]).toFixed(1)}px,${(o.top + painted() - home.box[1]).toFixed(1)}px,0) scale(${s.toFixed(4)})`, 0]; };
  let from = null;                                         // where the panel and the card were as it was closed: it may be on its way still
  function fold(t, mid_) {
    const [P, F, was] = from, tall = TALL.matches, B = {x: win.offsetLeft, y: win.offsetTop, w: win.offsetWidth, h: win.offsetHeight}, o = t.bob.getBoundingClientRect(), g = t.slot.classList.contains('free') ? 1 : gone(t).s, q = stand(t), end = {x: o.left + q.x * g, y: o.top + painted() + q.y * g, w: t.w * q.s * g};
    const first = mid_ ? {x: F.left + F.width / 2, y: F.top + F.height / 2, w: F.width} : home, tx = $('.tx', inside), ph = $('.ph', inside), shut = $('.x', box), steps = $('.step', box), here = e => { let x = 0, y = 0; for (let n = e; n && n !== win; n = n.offsetParent) { x += n.offsetLeft; y += n.offsetTop; } return [x, y]; }, [wx, wy] = here(tx), [px, py] = here(ph), [ax, ay] = here(shut), [cx, cy] = here(steps), up = [home.x - B.x - px, home.y - B.y - py];
    const K = {win: [], box: [], tx: [], ph: [], x: [], step: [], dim: [], i: []}, U = [], S = new Spring(...FOLD); S.at = 1; S.to = 0; for (let n = 0; n < 60; n++) { U.push(S.at); if (n > 6 && S.still(.0015)) break; S.step(1 / 60); } U.push(0);
    const T_ = (x, y, a = 1, b = a) => `translate3d(${x.toFixed(2)}px,${y.toFixed(2)}px,0) scale(${a.toFixed(5)},${b.toFixed(5)})`, dark = was ? +was.d : 1, soft = was && !tall ? +was.w[1] : 1;
    for (const u of U) {
      const e = ease(clamp(u)), x = lerp(end.x, first.x, u), y = lerp(end.y, first.y, u), w = lerp(end.w, first.w, u), h = w * t.h / 372, a = w * .94, b = h * .9, L = lerp(x - a / 2, P.left, e), Q = lerp(x + a / 2, P.right, e), Y = lerp(y - b / 2, P.top, e), Z = lerp(y + b / 2, P.bottom, e), W = Q - L, H = Z - Y, k = W / B.w, sx = k, sy = H / B.h;
      K.win.push({transform: T_(L - B.x, Y - B.y, sx, sy), opacity: Math.min(soft, clamp(u / .08))}); K.box.push({transform: `scale(${(1 / sx).toFixed(5)},${(1 / sy).toFixed(5)})`});      // the panel is squeezed, what is on it is not
      K.tx.push({transform: T_(wx * k - wx, (tall ? wy * k : H / 2 + (wy - B.h / 2) * k) - wy, k), opacity: clamp((u - .66) / .3)});
      K.ph.push({transform: mid_ ? T_(px * k - px, py * k - py, k) : T_(x - home.x - L + B.x, y - home.y - Y + B.y, w / home.w), opacity: clamp((u - .1) / .28)});      // the phone is fast to the card: the two are never seen apart
      K.x.push({transform: mid_ ? T_(ax * k - ax, ay * k - ay, k) : T_(W - B.w, 0), opacity: clamp((u - .7) / .25)}); K.step.push({transform: mid_ ? T_(cx * k - cx, cy * k - cy, k) : T_(0, tall ? 0 : H - B.h), opacity: clamp((u - .7) / .25)}); K.dim.push({opacity: clamp(u) * dark}); K.i.push({opacity: 1 - clamp(u)});
    }
    const o_ = {duration: still.matches ? 1 : (U.length - 1) * 1000 / 60, easing: 'linear', fill: 'both'}; win.style.transformOrigin = box.style.transformOrigin = tx.style.transformOrigin = '0 0'; shut.style.transformOrigin = steps.style.transformOrigin = '0 0'; ph.style.transformOrigin = mid_ ? '0 0' : `${up[0]}px ${up[1]}px`;
    moves = [[win, K.win], [box, K.box], [tx, K.tx], [ph, K.ph], [shut, K.x], [steps, K.step], [dim, K.dim], [fly.firstChild, K.i]].map(([e, k]) => e.animate(k, o_)); moves.push(fly.animate([{transform: was ? was.f : landed(t)}, {transform: place(t)}], {...o_, easing: `linear(${U.map(u => (1 - u).toFixed(4)).join(',')})`}));
  }
  // all of it, one way or the other, from wherever it is
  function go(on, done) {
    const {t} = cur, [long, easing] = OPEN, now = moves.length ? {win: getComputedStyle(win), fly: getComputedStyle(fly), dim: getComputedStyle(dim), i: getComputedStyle(fly.firstChild)} : null, was = now && {w: [now.win.transform, now.win.opacity], f: now.fly.transform, d: now.dim.opacity, i: now.i.opacity}, [away, seen] = under(t), o = {duration: still.matches ? 1 : long, easing, fill: 'both'}, plain = {...o, easing: 'cubic-bezier(.3,0,.3,1)'};
    if (!on) from = [win.getBoundingClientRect(), fly.getBoundingClientRect(), was]; moves.forEach(a => a.cancel()); const A = was || (on ? {w: [away, seen], f: place(t), d: 0, i: 1} : {w: ['none', 1], f: landed(t), d: 1, i: 0}), Z = on ? {w: ['none', 1], f: landed(t), d: 1, i: 0} : {w: [away, seen], f: place(t), d: 0, i: 1}; way = on ? 1 : -1;
    if (!on) { fold(t, !!was); } else {
    moves = [win.animate([{transform: A.w[0]}, {transform: Z.w[0]}], o), fly.animate([{transform: A.f}, {transform: Z.f}], o), dim.animate([{opacity: A.d}, {opacity: Z.d}], plain), fly.firstChild.animate([{opacity: A.i}, {opacity: Z.i}], plain)];
    if (!TALL.matches) moves.push(win.animate([{opacity: A.w[1]}, {opacity: 1, offset: .3}, {opacity: 1}], {...o, easing: 'linear'})); }
    const mine = moves; Promise.all(mine.map(a => a.finished)).then(() => { if (moves === mine) done(); }, () => {});
  }
  const rest = () => { moves.forEach(a => a.cancel()); moves = []; way = 0; for (const e of [win, box, $('.x', box), $('.step', box)]) e.style.transformOrigin = ''; };
  function openSheet(i) {
    const t = T[i]; if (cur || !t || !t.on) return; dealt(); cur = {i, t}; hero.classList.add('held'); sheet.hidden = false; sheet.classList.add('on'); fill(t); copy(t); T.forEach(o => { o.over = null; }); if (sky) sky.hold(true);
    go(true, () => { quiet(true); $('h2', inside).focus({preventScroll: true}); const m = $('.sc img', inside), show = () => { if (cur && !way) { sheet.classList.add('in'); } }; fly.style.transform = landed(t); fly.firstChild.style.opacity = 0; rest(); sheet.classList.add('open'); (m.complete && m.naturalWidth ? Promise.resolve() : m.decode ? m.decode().catch(() => {}) : Promise.resolve()).then(show); });
    see(t); wake();
  }
  function closeSheet() {
    if (!cur || way < 0) return; const {t} = cur; if (!moves.length) copy(t); sheet.classList.remove('in', 'open'); sheet.classList.add('folds'); fly.style.transform = '';
    go(false, () => { cur = null; see(t); quiet(false); requestAnimationFrame(() => { rest(); sheet.hidden = true; sheet.classList.remove('on', 'folds'); inside.replaceChildren(); fly.replaceChildren(); hero.classList.remove('held'); if (sky) sky.hold(false); }); if (document.activeElement === document.body || sheet.contains(document.activeElement)) { t.el.focus({preventScroll: true}); if (!t.el.matches(':focus-visible')) T.forEach(o => { o.over = null; }); } });
  }
  function step(by) {
    if (!cur || way || busy) return; busy = true; let to = cur.i; do to = (to + by + T.length) % T.length; while (!T[to].on); warm(to);
    inside.animate([{transform: 'none', opacity: 1}, {transform: `translateX(${-by * 34}px)`, opacity: 0}], {duration: still.matches ? 1 : 130, easing: 'cubic-bezier(.4,0,1,1)', fill: 'forwards'}).finished.then(a => {
      a.cancel(); if (cur) { const old = cur.t; cur = {i: to, t: T[to]}; see(old); see(cur.t); fill(cur.t); inside.animate([{transform: `translateX(${by * 54}px)`, opacity: 0}, {transform: 'none', opacity: 1}], {duration: still.matches ? 1 : 340, easing: 'cubic-bezier(.15,.9,.25,1)'}); $('h2', inside).focus({preventScroll: true}); } busy = false;
    });
  }
  $('.x', box).onclick = closeSheet; dim.onclick = closeSheet; $$('[data-step]', box).forEach(b => { b.onclick = () => step(+b.dataset.step); });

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
      if (!from) return;
      const a = here(from), z = ends[i], to = $(PIECES[i], pass), k = i === 2 ? 1 : lerp(a[3] / z[3], 1, g), left = i === 1 ? lerp(a[0] - a[2] / 2, mid[0] + z[0] - z[2] / 2, g) + z[2] * k / 2 : lerp(a[0], mid[0] + z[0], g);      // the name keeps its left edge
      to.style.transform = g === 1 ? '' : `translate(${left - now[0] - z[0]}px,${lerp(a[1], mid[1] + z[1], g) - now[1] - z[1]}px) scale(${k})`; if (i === 2) { pill.style.width = lerp(a[2], z[2], g) + 'px'; pill.style.height = lerp(a[3], z[3], g) + 'px'; $('.p-get', to).style.fontSize = getComputedStyle(from).fontSize; }
    });
    // a button without the app's icon (it stands above it, large): in the panel the icon comes up beside the name and travels with it, always as far from it as it ends
    const ic = $(PIECES[0], pass); if ($('.g-ic', pressed)) ic.style.opacity = ''; else { const t = here($('.g-w', pressed)), z = ends[1], k = lerp(t[3] / z[3], 1, g), left = lerp(t[0] - t[2] / 2, mid[0] + z[0] - z[2] / 2, g), y = lerp(t[1], mid[1] + z[1], g), come = clamp((g - .76) / .2); ic.style.opacity = come; ic.style.transform = g === 1 ? '' : `translate(${left - (z[0] - z[2] / 2 - ends[0][0]) * k - now[0] - ends[0][0]}px,${y + (ends[0][1] - z[1]) * k - now[1] - ends[0][1]}px) scale(${k * lerp(.7, 1, come)})`; }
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
    raf = 0; const dt = Math.min(.05, last ? (ms - last) / 1000 : 0); last = ms; let more = cards(dt); leaving(); more = light(dt || 1 / 60) || more;
    if (pressed) { G.step(dt); if (G.still(.0015)) G.rest(G.to); drawPass(); more = more || (pressed && G.at !== G.to); }
    if (more && !document.hidden) wake(); else last = 0;
  }
  // the small button stands in for the large one wherever that isn't on screen; it keeps out of the way of his card
  const near = new Map(), large = [$('.get', mid), $('.end .get'), $('.made .get'), $('.made footer')], seeing = new IntersectionObserver(es => { es.forEach(e => near.set(e.target, e.isIntersecting)); keep.classList.toggle('on', ![...near.values()].some(Boolean)); }, {rootMargin: '-10px 0px'}); large.forEach(b => seeing.observe(b));
  new IntersectionObserver(es => hero.classList.toggle('away', !es[0].isIntersecting)).observe(hero);
  addEventListener('scroll', wake, {passive: true}); document.addEventListener('visibilitychange', () => { last = 0; wake(); }); let wide = 0;
  const again = () => { if (stage.clientWidth !== wide || !TALL.matches) { wide = stage.clientWidth; layout(); } else survey(); if (cur) { if (way) { rest(); sheet.classList.add('open', 'in'); } fill(cur.t); } wake(); };
  new ResizeObserver(() => { survey(); wake(); }).observe($('main'));
  addEventListener('resize', () => { again(); if (pressed) { card.style.cssText = 'left:0;top:0;width:100%;height:100%'; measurePass(); drawPass(); } }); TALL.addEventListener('change', () => { wide = 0; again(); }); if (document.fonts) document.fonts.ready.then(() => { if (came) { wide = 0; again(); } });      // (before that the opening waits for them, and lays everything out itself)
  for (const k of ['wheel', 'touchmove', 'keydown', 'scroll']) addEventListener(k, begin, {passive: true, once: true});

  document.addEventListener('card:out', () => { if (sky) sky.hold(2); }); document.addEventListener('card:home', () => { if (sky) sky.hold(0); });      // the hand has all of the device

  const Land = window.__land = {later, get ready() { return free && !jobs.length && (!sky || root.classList.contains('live')); }, T, get sky() { return sky; }, openSheet, closeSheet, still, TALL, clamp, lerp, $, $$, D, wake, tone, lite: () => root.classList.toggle('lite', !!sky && sky.step > 2), at(u) { const long = Math.max(...moves.map(a => a.effect.getComputedTiming().endTime)); moves.forEach(a => { a.pause(); a.currentTime = Math.min(u * long, a.effect.getComputedTiming().endTime); }); }, on() { moves.forEach(a => a.play()); }, get way() { return way; }, get open() { return !!cur && !way && sheet.classList.contains('in'); }, passAt(u) { G.rest(u); if (pressed) drawPass(); }, G, wide: wide_, get busy() { return !!(cur || pressed); }, get shown() { return cur ? cur.i : null; }, get dealing() { return dealing.length > 0; }, get moving() { return dealing.some(a => a.currentTime > 0); }, get pass() { return G.at; }, get hour() { return hour; }, get beat() { return sky && sky.beat; }};
  // the landing begins when all it is made of is there: the lettering, as the cards keep clear of the words, and the cards' own pictures.
  // Until then there is the sky and the words, and nothing else. A slow line waits six seconds at most
  // (come from Home, whose pictures these are: they are there at once, as they are what flew in)
  const arrived = root.classList.contains('arrived'); if (arrived) { came = true; T.forEach(t => { $('img', t.el).decoding = 'sync'; t.el.dataset.fine = FINE; }); }
  wide = stage.clientWidth; layout(); const ready = Promise.all([document.fonts ? document.fonts.ready : 0, ...T.filter(t => t.on).map(t => { const m = $('img', t.el); return m.decode ? m.decode().catch(() => {}) : 0; })]);
  Promise.race([ready, new Promise(r => setTimeout(r, 6000))]).then(() => { wide = stage.clientWidth; layout(); open(); });
  document.addEventListener('DOMContentLoaded', () => { later(dawn); if (!Sky.LITTLE && !(navigator.connection && navigator.connection.saveData)) T.forEach(t => later(() => { if (t.on) warm(t.i); })); });      // (after what scenes.js has to do)
})();
