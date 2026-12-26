// Semwise's page: the opening through the letters, the app's cards hung in the sky, what pressing one does, and the
// button that gets the app. Built by scripts/gen_semwise.py; how it all should behave is in docs/semwise/PLAN.md.
//
// Rules this file keeps:
//   - Nothing on the landing answers the pointer but the one card under it, and that one by five degrees at most.
//   - Scrolling is never held. A press on a card may jump the page, and whatever flies aims at where its place is now.
//   - The opening ends at once when somebody scrolls, presses or types.
(() => {
  const $ = (s, e = document) => e.querySelector(s), $$ = (s, e = document) => [...e.querySelectorAll(s)];
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), lerp = (a, b, t) => a + (b - a) * t, ease = t => t * t * (3 - 2 * t), DEG = Math.PI / 180;
  const still = matchMedia('(prefers-reduced-motion: reduce)'), TALL = matchMedia('(max-width:860px) and (orientation:portrait)');
  const root = document.documentElement, D = JSON.parse($('#data').textContent), {Spring} = Card, kind = root.dataset.kind;
  const byScroll = root.classList.contains('by-scroll'), inPlace = root.classList.contains('in-place');
  let tone = Sky.LOOKS.profile;                            // the sky's colours now: colours only, never its shape or its pace
  const hero = $('.hero'), stage = $('.stage'), mid = $('.mid'), air = $('.air'), keep = $('.keep'), cutPath = $('.cut path'), first = $('.first');

  // one sky for the whole page, its deep at the top
  const DAY = Sky.LOOKS.profile, LIT = {...DAY}, DEEP = {...DAY}, sky = Sky.live($('.sky'), {shape: {...DAY, turn: 180, band: 1.05, depth: 1.66, relief: .6, front: 1.4}, tone: () => tone});

  // while it is only seen through the letters it is a brighter one, or they would be dark on black
  for (const [k, c] of [['main', 0x4F90FF], ['low', 0x2563EB], ['mid', 0x5B9BFF]]) LIT[k] = Sky.hex(c);
  // and under the landing a deeper one, for the words that stand on it
  for (const [k, by] of [['main', .84], ['low', .84], ['mid', .7], ['high', .74], ['glow', .7]]) DEEP[k] = DAY[k].map((v, i) => (k === 'high' ? lerp(v, DAY.main[i], TALL.matches ? .8 : .56) : v) * by);     // its clouds go towards blue, or they would be grey

  // ── the cards ──
  const T = $$('.thing').map((el, i) => {
    const d = D.things[i], S = (pace, give) => new Spring(pace, give);
    return {el, i, id: d.id, h: d.h, at: d.at, phone: d.phone, x: S(8.5, .86), y: S(8.5, .86), roll: S(9, .7), leanX: S(11, 1), leanY: S(11, 1), lift: S(13, 1), press: S(24, 1), phase: i * 1.7, over: null, hand: null, now: null, flying: false, ate: false};
  });
  for (const t of T) {
    const el = t.el;
    const spot = e => { const r = el.getBoundingClientRect(); return [clamp((e.clientX - r.left) / r.width * 2 - 1, -1, 1), clamp((e.clientY - r.top) / r.height * 2 - 1, -1, 1)]; };
    el.addEventListener('dragstart', e => e.preventDefault());
    el.addEventListener('contextmenu', e => { if (t.hand && t.hand.touch) e.preventDefault(); });
    el.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') t.over = spot(e); ready(t.i); });
    el.addEventListener('pointerleave', () => { t.over = null; });
    el.addEventListener('focus', () => { if (el.matches(':focus-visible')) t.over = [0, 0]; ready(t.i); });
    el.addEventListener('blur', () => { t.over = null; });
    el.addEventListener('pointerdown', e => {
      if (e.button || t.flying) return; ready(t.i); t.ate = false;
      t.hand = {id: e.pointerId, touch: e.pointerType === 'touch', x: e.clientX, y: e.clientY, from: [t.x.at, t.y.at], grip: spot(e), d: [0, 0], last: [0, 0], v: [0, 0], moved: false, trail: [[e.timeStamp, e.clientX, e.clientY]]}; t.press.to = 1;
    });
    el.addEventListener('pointermove', e => {
      const n = t.hand; if (e.pointerType === 'mouse' && !n) t.over = spot(e); if (!n || e.pointerId !== n.id) return;
      n.d = [e.clientX - n.x, e.clientY - n.y]; n.trail.push([e.timeStamp, e.clientX, e.clientY]); while (n.trail.length > 2 && e.timeStamp - n.trail[0][0] > 90) n.trail.shift();
      if (!n.moved && Math.hypot(...n.d) > 7) { n.moved = true; el.classList.add('held'); try { el.setPointerCapture(n.id); } catch (er) {} }
    });
    const up = (e, lost) => {
      const n = t.hand; if (!n || e.pointerId !== n.id) return; t.hand = null; el.classList.remove('held'); t.press.to = t.x.to = t.y.to = t.roll.to = t.leanX.to = t.leanY.to = 0; t.ate = n.moved;
      if (n.moved && !lost) { const a = n.trail[0], dt = Math.max(8, e.timeStamp - a[0]) / 1000; t.x.speed = clamp((e.clientX - a[1]) / dt, -1500, 1500); t.y.speed = clamp((e.clientY - a[2]) / dt, -1500, 1500); }
    };
    el.addEventListener('pointerup', e => up(e)); el.addEventListener('pointercancel', e => up(e, true));
    el.addEventListener('click', e => {
      if (e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); if (t.ate) { t.ate = false; return; } if (t.flying) return;
      if (inPlace) openSheet(t.i); else goTo(t.i);
    });
  }
  // its pictures, asked for as soon as somebody points at it, so they are there when it lands
  const ready = i => $$('img', document.getElementById(T[i].id)).forEach(m => { m.loading = 'eager'; });

  // ── one card in the air, from where it is to where `to()` says its place is now ──
  const flights = new Set();
  function fly(t, from, to, done) {
    if (still.matches || !from || !to()) { done(); return; }
    const el = document.createElement('div'); el.className = 'fly'; el.style.setProperty('--ry', (7.2 * 372 / t.h).toFixed(2) + '%'); el.append($('img', t.el).cloneNode()); air.append(el);
    const f = {el, t, from, to, done, x: new Spring(8.2, .92), y: new Spring(9.6, .92)}; f.x.to = f.y.to = 1; flights.add(f); put(f); go(); return f;
  }
  function put(f) {
    const b = f.to() || f.goal; f.goal = b; const w = lerp(f.from.w, b.w, f.y.at), x = lerp(f.from.x, b.x, f.x.at), y = lerp(f.from.y, b.y, f.y.at), r = lerp(f.from.r, b.r, f.x.at);
    f.el.style.transform = `translate3d(${x - 186}px,${y - f.t.h / 2}px,0) rotate(${r}rad) scale(${w / 372})`;
  }
  const slotOf = (where, shift = 0) => { const s = $('.slot', where); if (!s || !s.offsetWidth) return null; const r = s.getBoundingClientRect(); return {x: r.left + r.width / 2, y: r.top + r.height / 2 - shift, w: s.offsetWidth, r: -2.5 * DEG}; };
  const settle = (slot, el) => { const m = $('img', slot), end = () => { slot.classList.remove('empty'); requestAnimationFrame(() => requestAnimationFrame(() => el && el.remove())); }; if (m && m.decode) m.decode().then(end, end); else end(); };

  // ── pressed, it takes you to its part ──
  // The landing fades, the page jumps, and the card is in the air through both. The sky doesn't move, so nothing else seems to
  function goTo(i) {
    const t = T[i], part = document.getElementById(t.id), slot = $('.slot', part), head = $('h2', part), from = t.now;
    const land = () => { scrollTo({top: part.getBoundingClientRect().top + scrollY, behavior: 'instant'}); };
    history.pushState(null, '', '#' + t.id); ready(i);
    if (still.matches) { land(); head.focus({preventScroll: true}); return; }
    t.flying = true; t.el.classList.add('flying'); t.el.style.visibility = 'hidden'; slot.classList.add('empty'); part.classList.add('arrive'); root.classList.add('away'); let there = false;
    const f = fly(t, from, () => slotOf(part, there ? 0 : part.getBoundingClientRect().top), () => settle(slot, f && f.el));
    setTimeout(() => {
      land(); there = true; root.classList.remove('away'); t.flying = false; t.el.classList.remove('flying'); t.el.style.visibility = '';
      requestAnimationFrame(() => requestAnimationFrame(() => part.classList.remove('arrive'))); head.focus({preventScroll: true});
    }, 230);
  }

  // ── or opens in place ──
  const sheet = $('.sheet'), box = $('.box'), inside = $('.box .body'), rest = [$('main'), $('.top'), keep]; let shown = null, back = null;
  const quiet = on => rest.forEach(e => { e.inert = on; });
  const fill = i => {
    ready(i); inside.innerHTML = $('.in', document.getElementById(T[i].id)).innerHTML; box.setAttribute('aria-label', $('h2', inside).textContent); $$('img', inside).forEach(m => { m.loading = 'eager'; });
    // where the box is short, the phone is slid up until its card is in view
    const show = $('.show', inside), slot = $('.slot', inside), words = $('.tx', inside); show.style.setProperty('--up', '0px'); show.style.removeProperty('--w'); const top = words.offsetLeft < show.offsetLeft && words.offsetWidth < box.clientWidth * .7 ? 26 : words.offsetTop + words.offsetHeight + 20, fits = (box.clientHeight - top - 28) / (slot.offsetHeight + slot.offsetWidth * .044);
    if (fits < 1) show.style.setProperty('--w', show.offsetWidth * fits + 'px'); const low = show.offsetTop + slot.offsetTop + slot.offsetHeight / 2 + 26 - box.clientHeight, room = Math.max(0, low); show.style.setProperty('--up', room + 'px'); show.classList.toggle('slid', room > 0);
  };
  function openSheet(i) {
    const t = T[i], from = t.now; shown = i; back = t.el; clearTimeout(sheet.gone); sheet.hidden = false; box.classList.remove('swap'); fill(i); const slot = $('.slot', inside); slot.classList.add('empty'); void sheet.offsetWidth; sheet.classList.add('open'); quiet(true); $('h2', inside).focus({preventScroll: true});
    t.flying = true; t.el.style.visibility = 'hidden'; const f = fly(t, from, () => slotOf(inside), () => settle(slot, f && f.el)); go();
  }
  function closeSheet() {
    if (shown === null) return; const t = T[shown], slot = $('.slot', inside), from = slotOf(inside); for (const f of flights) { f.el.remove(); flights.delete(f); } $$('.fly', air).forEach(e => e.remove());
    shown = null; sheet.classList.remove('open'); quiet(false); sheet.gone = setTimeout(() => { sheet.hidden = true; inside.textContent = ''; }, 420);
    const home = x => { x.flying = false; x.el.style.visibility = ''; };
    for (const x of T) if (x !== t && x.flying) home(x);
    if (t.now && !still.matches) { slot.classList.add('empty'); t.flying = true; t.el.style.visibility = 'hidden'; const f = fly(t, from, () => t.now, () => { home(t); if (document.activeElement === document.body) t.el.focus({preventScroll: true}); requestAnimationFrame(() => f && f.el.remove()); }); } else { home(t); (t.now ? t.el : back).focus({preventScroll: true}); }     // (while it flies its own place is hidden, and a hidden link can't take the keyboard)
    t.over = null; go();
  }
  function step(by) {
    if (shown === null || box.classList.contains('swap')) return; for (const f of flights) { f.el.remove(); flights.delete(f); } $$('.fly', air).forEach(e => e.remove()); T[shown].flying = false; T[shown].el.style.visibility = ''; shown = (shown + by + T.length) % T.length; const t = T[shown]; ready(shown); box.classList.add('swap');
    setTimeout(() => { if (shown === null) return; fill(shown); t.flying = true; t.el.style.visibility = 'hidden'; requestAnimationFrame(() => box.classList.remove('swap')); }, still.matches ? 0 : 170);
  }
  $('.x', box).onclick = closeSheet; $('.sheet > .dim').onclick = closeSheet; $$('[data-step]', box).forEach(b => { b.onclick = () => step(+b.dataset.step); });

  // ── the way to get it: an Android phone goes to Semwise's own site, where ?get starts the download; anything else is shown a code ──
  const pass = $('.pass'), card = $('.pass .card'), front = $('.pass .front'), behind = $('.pass .back'), G = new Spring(12, .88); let pressed = null, size = [0, 0];
  const SAY = kind === 'ios' ? ['Semwise is an Android app', 'It doesn’t run on an iPhone. A friend with an Android phone can scan this and it starts to download.'] : ['Scan it with your phone', 'Your phone’s camera opens Semwise’s page and the download starts. It’s an Android app.'];
  $('h2', pass).textContent = SAY[0]; $('p', pass).textContent = SAY[1];
  if (kind !== 'android') $$('[data-get]').forEach(b => b.addEventListener('click', e => { if (e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); openPass(b); }));
  function openPass(b) { pressed = b; pass.hidden = false; size = [behind.offsetWidth, behind.offsetHeight]; void pass.offsetWidth; pass.classList.add('open'); b.style.visibility = 'hidden'; quiet(true); G.to = 1; if (still.matches) G.rest(1); $('h2', pass).focus({preventScroll: true}); go(); }
  function closePass() { if (!pressed || !G.to) return; G.to = 0; if (still.matches) G.rest(0); pass.classList.remove('open'); quiet(false); go(); }
  function drawPass() {
    const g = G.at, r = pressed.getBoundingClientRect(), W = innerWidth, H = innerHeight, w = Math.max(40, lerp(r.width, size[0], g)), h = Math.max(40, lerp(r.height, size[1], g)), x = lerp(r.left + r.width / 2, W / 2, g), y = lerp(r.top + r.height / 2, H / 2, g);
    card.style.cssText = `left:${x - w / 2}px;top:${y - h / 2}px;width:${w}px;height:${h}px;border-radius:${lerp(r.height / 2, 36, clamp(g))}px`; front.style.opacity = 1 - clamp(g / .35); behind.style.opacity = clamp((g - .4) / .4); front.style.height = r.height + 'px';
  }
  $('.pass > .dim').onclick = closePass;

  // both: Escape closes, the arrows step, the page under them stays where it is
  addEventListener('keydown', e => { if (e.key === 'Escape') { closeSheet(); closePass(); } else if (shown !== null && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) step(e.key === 'ArrowRight' ? 1 : -1); });
  for (const e of [sheet, pass]) for (const k of ['wheel', 'touchmove']) e.addEventListener(k, v => { if (v.cancelable && !v.ctrlKey && !(v.touches && v.touches.length > 1)) v.preventDefault(); }, {passive: false});
  addEventListener('popstate', () => { if (shown !== null) closeSheet(); closePass(); });

  // ── the opening: his black, the sky in the word, and through the m's first stem into it ──
  // the word as one path with the screen round it, in numbers only, so it is as sharp at sixty times the size
  const W0 = D.word.map(([x, d]) => ({x, c: d.match(/[MLHVQCZ][^MLHVQCZ]*/g).map(c => [c[0], (c.slice(1).match(/-?[\d.]+/g) || []).map(Number)])}));
  const ONE = W0.map((g, i) => [i, g.x, 0]), TWO = [0, 1, 2].map(i => [i, W0[i].x, 0]).concat([3, 4, 5, 6].map(i => [i, W0[i].x - W0[3].x + 2, 80])), STEM = [128.4, -24, 13, 48];
  const letters = (at, s, x, y) => { let o = ''; for (const [i, gx, gy] of at) for (const [c, n] of W0[i].c) { if (c === 'Z') { o += 'Z'; continue; } o += c; for (let k = 0; k < n.length; k++) o += (k ? ' ' : '') + (c === 'H' || (c !== 'V' && k % 2 === 0) ? (n[k] + gx) * s + x : (n[k] + gy) * s + y).toFixed(2); } return o; };
  let open = root.classList.contains('opening') ? 0 : 1, hurry = 1, word = null, was = '', reveal = byScroll ? 0 : open;
  const measure = () => { const sc = mid.style.scale; mid.style.scale = ''; const r = $('h1 svg', mid).getBoundingClientRect(), p = stage.getBoundingClientRect(), s = r.width / (D.r0 - D.l0); word = [s, r.left - p.left - D.l0 * s, r.top - p.top + 72.8 * s]; mid.style.scale = sc; was = ''; };
  function cut(z, W, H) {                                  // z: 0 the word whole, 1 through it
    let at = ONE, s0, X0, Y0;
    if (byScroll) { const tall = TALL.matches, pad = Math.max(16, Math.min(92, W * .04)); at = tall ? TWO : ONE; s0 = tall ? Math.min((W - pad * 2) / 203, H * .4 / 155) : Math.min((W - pad * 2) / 398, H * .52 / 72); X0 = pad - 3 * s0; Y0 = (tall ? Math.max(70, H * .105) : H * .15) + 72 * s0; } else [s0, X0, Y0] = word;
    const end = 1.35 * Math.max(W / STEM[2], H / STEM[3]), m = ease(clamp(z * 1.5)), s = s0 * Math.exp(ease(z) * Math.log(end / s0)), cx = lerp(X0 + STEM[0] * s0, W / 2, m), cy = lerp(Y0 + STEM[1] * s0, H / 2, m), key = [W, H, s.toFixed(3), cx.toFixed(1)].join();
    if (key === was) return; was = key; const gone = z >= 1; cutPath.parentNode.style.display = gone ? 'none' : 'block'; if (!gone) cutPath.setAttribute('d', `M0 0H${W}V${H}H0Z` + letters(at, s, cx - STEM[0] * s, cy - STEM[1] * s));
  }
  if (open < 1) for (const k of ['wheel', 'touchstart', 'pointerdown', 'keydown', 'scroll']) addEventListener(k, () => { hurry = 5; }, {passive: true, once: true});

  // ── a frame ──
  let raf = 0, last = 0, clock = 0, seen = true, keepOn = null, toned = '', deepAt = null;
  const shade = (lit, deep) => { lit = Math.round(lit * 40) / 40; deep = Math.round(deep * 40) / 40; const v = lit + '/' + deep; if (v !== toned) { toned = v; tone = Sky.mix(Sky.mix(DAY, DEEP, deep), LIT, lit); if (sky) sky.again(); } };
  const go = () => { if (!raf) raf = requestAnimationFrame(frame); };
  new IntersectionObserver(es => { seen = es[0].isIntersecting; go(); }).observe(hero); addEventListener('scroll', go, {passive: true}); addEventListener('resize', () => { measure(); go(); }); document.addEventListener('visibilitychange', () => { last = 0; go(); });
  function frame(ms) {
    raf = 0; const dt = Math.min(.12, last ? (ms - last) / 1000 : 0), W = stage.clientWidth, H = stage.clientHeight, tall = TALL.matches; last = ms; if (!still.matches) clock += dt;
    // how far through the letters, and how much of the landing is there
    if (byScroll) { const q = clamp(-hero.getBoundingClientRect().top / Math.max(1, hero.offsetHeight - H)); cut(still.matches ? (q > .3 ? 1 : 0) : clamp(q / .62), W, H); reveal = still.matches ? +(q > .3) : clamp((q - .28) / .26); const o = 1 - ease(clamp(q / .16)); first.style.opacity = o; first.style.visibility = o ? '' : 'hidden'; }
    else { if (open < 1) { open = Math.min(1, open + dt * hurry / 2.1); cut(clamp((open - .24) / .62), W, H); root.classList.add('going'); if (open === 1) root.classList.remove('opening'); } reveal = clamp((open - .56) / .42); }
    const deep = ease(clamp(1 - hero.getBoundingClientRect().bottom / innerHeight)); deepAt = deepAt === null || still.matches ? deep : deepAt + (deep - deepAt) * (1 - Math.exp(-dt * 5)); if (Math.abs(deep - deepAt) < .004) deepAt = deep;     // eased, for a press jumps the page and the light must not jump with it
    shade(1 - ease(clamp(reveal * 1.2)), deepAt); const r = ease(reveal); mid.style.opacity = r; mid.style.visibility = r ? 'visible' : 'hidden'; mid.style.scale = r < 1 ? lerp(.955, 1, r) : '';
    // the cards
    const box0 = stage.getBoundingClientRect(), under = tall ? mid.offsetTop + mid.offsetHeight : 0, free = H - under, k = tall ? Math.min(W / 412, free / 366) : clamp(Math.min(W / 1920, H / 945), .4, 1.25);
    if (seen) for (const t of T) {
      const P = tall ? t.phone && [t.phone[0], t.phone[1], t.phone[2], t.phone[3], 1] : t.at; if (!P) { t.now = null; t.el.style.display = 'none'; continue; } t.el.style.display = '';
      const n = t.hand;
      if (n && n.moved) {
        if (dt > 0) { const g = 1 - Math.exp(-dt * 12); for (const i of [0, 1]) { n.v[i] += ((n.d[i] - n.last[i]) / dt - n.v[i]) * g; n.last[i] = n.d[i]; } }
        t.roll.to = clamp((n.grip[0] * n.v[1] - n.grip[1] * n.v[0]) / 5200, -.13, .13) + clamp(n.v[0] / 14000, -.05, .05); t.leanX.to = clamp(n.v[0] / 2600, -1, 1); t.leanY.to = clamp(n.v[1] / 2600, -1, 1); t.x.rest(n.from[0] + n.d[0]); t.y.rest(n.from[1] + n.d[1]);
      } else if (t.over && !still.matches) { t.leanX.to = t.over[0]; t.leanY.to = t.over[1]; } else t.leanX.to = t.leanY.to = 0;
      t.lift.to = (t.over || n) && !t.flying ? 1 : 0; for (const s of [t.x, t.y, t.roll, t.leanX, t.leanY, t.lift, t.press]) s.step(dt);
      const in_ = still.matches ? +(reveal > .5) : ease(clamp(reveal * 1.5 - t.i * .055)), lift = clamp(t.lift.at), drift = still.matches ? 0 : 1 - lift, s = P[3] * k * lerp(.9, 1, in_) * (1 + lift * .03) * (1 - t.press.at * .025);
      const x = W * (.5 + P[0] / 100) + t.x.at, y = (tall ? under + free * P[1] : H * (.5 + P[1] / 100)) + t.y.at + Math.sin(clock * .5 + t.phase) * 3 * P[4] * drift + (1 - in_) * 46, rot = P[2] * DEG * (1 - lift * .35) + t.roll.at;
      t.now = {x: x + box0.left, y: y + box0.top, w: 372 * s, r: rot};
      t.el.style.transform = `translate3d(${(x - 186).toFixed(2)}px,${(y - t.h / 2).toFixed(2)}px,0) perspective(1200px) rotateZ(${rot.toFixed(5)}rad) rotateX(${(-t.leanY.at * .087).toFixed(5)}rad) rotateY(${(t.leanX.at * .087).toFixed(5)}rad) scale(${s.toFixed(5)})`; t.el.style.opacity = in_; t.el.style.pointerEvents = in_ > .6 ? '' : 'none'; t.el.style.zIndex = n || lift > .5 ? 7 : P[4] > 1 ? 3 : 2;
      t.el.style.setProperty('--g', lift.toFixed(3)); t.el.style.setProperty('--gx', (50 + t.leanX.at * 50).toFixed(1) + '%'); t.el.style.setProperty('--gy', (50 + t.leanY.at * 50).toFixed(1) + '%');
    }
    // whatever is in the air
    for (const f of flights) { f.x.step(dt); f.y.step(dt); put(f); if (f.x.still(.002) && f.y.still(.002)) { f.x.rest(1); f.y.rest(1); put(f); flights.delete(f); f.done(); } }
    if (pressed) { G.step(dt); if (G.still(.0015)) { G.rest(G.to); } drawPass(); if (!G.to && G.at === 0) { pass.hidden = true; pressed.style.visibility = ''; pressed.focus({preventScroll: true}); pressed = null; } }
    // the small button stands in for the big one whenever that one isn't there
    const b = $('.get', mid).getBoundingClientRect(), on = open >= 1 && shown === null && !(reveal > .4 && b.bottom > 30 && b.top < innerHeight - 20); if (on !== keepOn) { keepOn = on; keep.classList.toggle('on', on); }
    if ((seen && !document.hidden) || flights.size || deepAt !== deep || (pressed && G.at !== G.to)) go(); else last = 0;
  }
  measure(); go(); if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { measure(); go(); });
  // everything further down, once the page has nothing better to do
  addEventListener('load', () => (window.requestIdleCallback || (f => setTimeout(f, 600)))(() => { if (!(navigator.connection && navigator.connection.saveData)) T.forEach(t => ready(t.i)); }));
  window.__land = {T, sky, flights, get shown() { return shown; }, get open() { return open; }, get pass() { return G.at; }};
})();
