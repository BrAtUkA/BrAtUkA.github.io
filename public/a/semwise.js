/* /projects/semwise/: one sky from top to bottom, and a day in it.
   - the sky (a/sky.js) is Semwise's own, behind everything. Its tones go from the page's one hour to the next as it is
     scrolled, and its clock runs with the scroll, so the clouds move as they do in a day filmed in a minute
   - at night a second sky lies over the phone; it parts from the phone outwards as the page is scrolled, onto the morning
   - the phone is held while the hours go by; its own clock runs, its screen and its alerts change with the words
   - to try: the hundred marks, the clouds over a CGPA, a semester folding into a study pack; then the card (a/card.js)
   Nothing holds or replays the scroll: everything is worked out from where the page is. Needs a/sky.js. */
(() => {
  const root = document.getElementById('sw'); if (!root) return;
  const $ = (s, e = root) => e.querySelector(s), $$ = (s, e = root) => [...e.querySelectorAll(s)], clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), lerp = (a, b, t) => a + (b - a) * t, ease = t => t * t * (3 - 2 * t);
  const still = matchMedia('(prefers-reduced-motion: reduce)'), fine = matchMedia('(hover: hover)').matches;
  const wide = () => document.documentElement.clientWidth;
  let vw = wide(), vh = innerHeight, tall = vw <= 860;

  // ── the hours ──
  const hex = c => [c >> 16 & 255, c >> 8 & 255, c & 255].map(v => v / 255), day = Sky.LOOKS.profile;
  const look = (main, low, mid, high, glow, more) => ({...day, main: hex(main), low: hex(low), mid: hex(mid), high: hex(high), glow: hex(glow), depth: 1.45, band: .5, turn: 62, relief: .7, front: 1.4, ...more});
  const HOURS = {
    dawn: look(0xD9A9B4, 0x111A44, 0xE07A6A, 0xFFE9DC, 0x2B2F78, {turn: 58, band: .45}),
    morning: look(0xA4CBF8, 0x0B2A78, 0x3F84F0, 0xF6FAFF, 0x174BC4, {turn: 64, band: .5}),
    noon: look(0x9CC8FA, 0x0C348F, 0x3E8BF5, 0xFFFFFF, 0x1B57D2, {turn: 74, band: .55}),
    late: look(0xB9BFF2, 0x10246E, 0x6A7BEB, 0xFFF4EA, 0x2743B0, {turn: 66, band: .5}),
    dusk: look(0xC08FAE, 0x120F33, 0xE4574E, 0xFFD3BC, 0x3A2160, {turn: 32, band: .92, relief: .8}),
    evening: look(0xA87AA6, 0x0D0B26, 0xC9474F, 0xF3BFB0, 0x2C1B52, {turn: 14, band: 1, depth: 2.1, relief: .8}),
    storm: {...Sky.LOOKS.card, depth: 1.5, turn: 50, band: .74},
  };
  const NIGHT = {...Sky.LOOKS.night, turn: 146, band: .44, depth: 1.4, relief: .75};
  const VEIL = {dawn: .64, morning: .5, noon: .52, late: .42, dusk: .55, evening: .55, storm: .35};
  // on a phone the words are at the top, so the deep is; and more of it where there is a lot to read
  const up = (L, name) => tall ? {...L, turn: 168, ...(/dusk|evening|storm/.test(name) ? {depth: 2.1, band: 1} : {depth: 1.2})} : L;
  const stops = [];                                       // [scroll, hour]
  const dayEl = $('.sw-day'), beats = $$('.sw-beat').map(el => ({el, tx: $('.sw-tx', el), at: +el.dataset.at, shot: el.dataset.shot, al: el.dataset.al, tint: el.dataset.tint}));
  const secs = $$('[data-sky]');
  // on a phone the foot of the sky is bright: past the day, words come out of the cloud as they rise, each by itself
  const rising = $$('.sw-sec .sw-tx > *, .sw-pin .sw-tx > *, .sw-f > div, .sw-3 > div, .sw-end h2, .sw-end .sw-go, .sw-note');
  let P = {};
  function measure() {
    vw = wide(); vh = innerHeight; tall = vw <= 860; const top = e => e.getBoundingClientRect().top + scrollY, y = scrollY;
    beats.forEach(b => { b.y = top(b.el); b.h = b.el.offsetHeight; });
    stops.length = 0; stops.push([0, 'dawn'], [beats[1].y, 'dawn'], [beats[2].y, 'morning'], [beats[4].y, 'noon'], [beats[5].y + beats[5].h * .4, 'noon']);
    for (const s of secs) stops.push([top(s) + Math.min(s.offsetHeight, vh) / 2 - vh / 2, s.dataset.sky]);
    const how = $('.sw-how'); stops.push([top(how) + how.offsetHeight - vh * .2, 'evening']); stops.sort((a, b) => a[0] - b[0]);      // the evening stays until its words have left
    P.pack = [top($('#pack')), $('#pack').offsetHeight - vh]; P.tray = top($('#tray')); P.end = document.documentElement.scrollHeight - vh;
    rising.forEach(e => { e.__y = tall && !e.closest('.sw-pin') ? top(e) + Math.min(e.offsetHeight, vh * .3) : 0; e.__at = e.closest('[data-sky=noon]') ? .42 : .64; if (!e.__y) e.style.opacity = ''; });
    const r = $('.sw-ph').getBoundingClientRect(); P.eye = [r.left + r.width / 2, tall ? Math.min(vh * .8, r.top + r.height * .42) : vh / 2];
    fit();
  }
  function hour(s) {
    let i = 0; while (i < stops.length - 1 && s >= stops[i + 1][0]) i++; const a = stops[i], b = stops[Math.min(i + 1, stops.length - 1)];
    const t = b[0] > a[0] ? ease(clamp((s - a[0]) / (b[0] - a[0]))) : 0; return [Sky.mix(up(HOURS[a[1]], a[1]), up(HOURS[b[1]], b[1]), t), lerp(VEIL[a[1]], VEIL[b[1]], t)];
  }

  // ── the two skies ──
  const backC = $('.sw-sky canvas'), frontC = $('.sw-front canvas'), frontEl = $('.sw-front');
  let back = null, front = null, q = 1, slow = 0, clock = 0, drawn = 0;
  back = Sky.painter(backC); front = Sky.painter(frontC, {parts: true}); if (!front) frontEl.style.display = 'none';
  // as sharp as this device keeps up with: cloud needs little (the app draws it from a few thousand points)
  const sharp = () => Math.min(devicePixelRatio || 1, 2) * .62 * q;
  function fit() { for (const c of [backC, frontC]) { const d = sharp(), w = Math.ceil(vw * d), h = Math.ceil(vh * d); if (c.width !== w || c.height !== h) { c.width = w; c.height = h; } } drawn = 0; }

  // ── the phone ──
  const ph = $('.sw-ph'), shots = $$('.sw-sc img'), time = $('#sw-t'), al = $('#sw-al');
  const ART = ['M9 11l3 3L22 4M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11', '', 'M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.500zM14 2v6h6', 'M12 5v14M5 12h14', 'M12 8v5M12 16.500v.01M12 3l9.5 17h-19z', 'M8 2v4M16 2v4M3 10h18M5 4h14a2 2 0 0 1 2 2v13a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z'];
  let now = -1, alarm = 0;
  const load = i => { const im = shots[i]; if (im && im.dataset.src) { im.src = im.dataset.src; delete im.dataset.src; } };
  function turnTo(i) {
    if (i === now) return; now = i; const b = beats[i]; clearTimeout(alarm);
    if (b.shot != null) { load(+b.shot); load(+b.shot + 1); shots.forEach((im, k) => im.classList.toggle('on', k === +b.shot)); }
    const ring = () => { al.classList.remove('bye'); if (!b.al) return; const [t, l] = b.al.split('|'); $('b', al).textContent = t; $('span', al).textContent = l; $('svg', al).innerHTML = `<path d="${ART[i]}"/>`; al.style.setProperty('--tint', b.tint); al.classList.remove('go'); void al.offsetWidth; al.classList.add('go'); if (i) alarm = setTimeout(() => { al.classList.remove('go'); al.classList.add('bye'); }, 4600); };
    if (al.classList.contains('go')) { al.classList.remove('go'); al.classList.add('bye'); alarm = setTimeout(ring, 420); } else { al.classList.remove('bye'); alarm = setTimeout(ring, i ? 380 : 900); }
  }
  // the hour stands while its words do, and runs on the way to the next
  const clockAt = s => { for (let i = beats.length - 1; i >= 0; i--) { const b = beats[i], n = beats[i + 1], end = i ? b.y + b.h - vh : vh * .3; if (s < b.y && i) continue; return n && s > end ? lerp(b.at, n.at, ease(clamp((s - end) / (n.y - end)))) : b.at; } return beats[0].at; };
  let tip = [0, 0], tipTo = [0, 0]; if (fine) addEventListener('pointermove', e => { if (e.pointerType === 'mouse') tipTo = [e.clientX / vw * 2 - 1, e.clientY / vh * 2 - 1]; }, {passive: true});

  // ── a semester, folding: [title, what it is, colour, where it starts (x, y in hundredths of the box), its tilt] ──
  const FILES = [['Intermediate code', 'Week 12', '#2563d8', -76, -62, -11, 'code'], ['Symbol tables', 'Week 11', '#0f9474', 4, -84, 5, 'code'], ['Type checking', 'Week 10', '#7440c9', 78, -52, 12, 'code'], ['Assignment 2', 'Lexical analyser', '', -92, 18, 8, 'text'], ['Final examination', 'Fall 2025, 3 hours, 50 marks', '', 88, 34, -9, 'text'], ['Midterm examination', 'Fall 2025, 90 minutes, 25 marks', '', -46, 78, -6, 'text'], ['Assignment 3', 'Symbol table and scope checking', '', 40, 82, 7, 'text']];
  const LINES = [78, 52, 66, 40, 58, 30], sheet = k => LINES.map((w, i) => `<rect x="0" y="${i * 9}" width="${(w + k * 13) % 60 + 32}" height="3.4" rx="1.7"/>`).join('');
  const fold = $('.sw-fold'); fold.innerHTML = '<div class="pk"><span><svg viewBox="0 0 24 24"><path d="M4 19.500V5a2 2 0 0 1 2-2h14v18H6a2 2 0 0 1 0-4h14M9 7h7"/></svg><b>Study pack</b><small>Compiler Construction, whole semester</small></span></div>' + FILES.map((f, k) => `<div class="fl ${f[6]}"${f[2] ? ` style="--c:${f[2]}"` : ''}><i>${f[6] === 'code' ? `<small>${f[1]}</small>${f[0]}` : `${f[0]}<small>${f[1]}</small>`}</i><b><svg viewBox="0 0 100 50" preserveAspectRatio="xMidYMin meet">${sheet(k)}</svg></b></div>`).join('');      // as the app draws a file: slides with their colour, a paper as a page
  const pk = fold.firstChild, fl = $$('.fl', fold);
  function pack(p) {
    const W = fold.clientWidth / 200, H = fold.clientHeight / 200, k = tall ? .72 : 1, pkW = pk.offsetWidth;
    fl.forEach((el, i) => { const f = FILES[i], t = ease(clamp((p - .06 - i * .055) / .4)), d = Math.sin(t * Math.PI), n = i - 3; el.style.transform = `translate3d(${f[3] * W * k * (1 - t) + n * pkW * .105 * t}px,calc(-50% + ${f[4] * H * k * (1 - t) - d * 26 - pkW * (.36 - Math.abs(n) * .035) * t}px),0) rotate(${f[5] * (1 - t) + n * 5.5 * t}deg) scale(${lerp(tall ? .86 : 1, .84, t)})`; el.style.zIndex = 10 + i; });      // into the pack, a corner of each still showing
    const t = ease(clamp((p - .34) / .3)); pk.style.transform = `translate3d(0,calc(-50% + ${(1 - t) * 90 + pkW * .08}px),0) scale(${lerp(.86, 1, t)})`; pk.style.opacity = clamp(t * 1.6); pk.style.zIndex = 30;
  }
  // ── the tray's icon, growing into the app's ──
  const tray = $('#tray'), slot = $('.slot', tray), big = $('img', tray);
  function grow(p) { const a = slot.getBoundingClientRect(), b = tray.getBoundingClientRect(), S = Math.min(b.width * .74, b.height * .72, 330), t = ease(clamp(p)), s = lerp(24, S, t) / 260; big.style.transform = `translate3d(${lerp(a.left - b.left, (b.width - S) * .45, t)}px,${lerp(a.top - b.top, b.height * .03, t)}px,0) scale(${s})`; }

  // ── frame by frame, while there is something to move ──
  let raf = 0, last = 0, wasS = -1, hidden = false, gaps = [];
  function frame(ms) {
    raf = 0; const dt = last ? Math.min(.1, (ms - last) / 1000) : 0, s = scrollY, moved = s !== wasS; if (last) gaps.push(ms - last); last = ms; wasS = s;
    // a device that can't keep up gets a softer sky, then a still one
    if (gaps.length >= 40) { gaps.sort((a, b) => a - b); const m = gaps[20]; gaps = []; if (m > 26 && q > .3) { q *= .7; fit(); } else if (m > 60) slow = 1; }
    if (moved) scrolled(s);
    for (const i of [0, 1]) tip[i] += (tipTo[i] - tip[i]) * (1 - Math.exp(-dt * 5)); if (fine && !still.matches && s < dayEl.offsetHeight) ph.style.transform = `perspective(1500px) rotateY(${(tip[0] * 7).toFixed(2)}deg) rotateX(${(-tip[1] * 5).toFixed(2)}deg)`;
    if (!still.matches && !slow) clock += dt;
    // 38 frames a second, as in the app; every frame while the page is moving
    if (moved || !drawn || (!slow && !still.matches && ms - drawn > 25)) paint(ms, s);
    if (!hidden && (!still.matches || moved)) raf = requestAnimationFrame(frame);
  }
  const go = () => { if (!raf) { last = 0; raf = requestAnimationFrame(frame); } };
  function paint(ms, s) {
    const d = sharp(), T = clock + s / vh * 5.2, [L, veil] = hour(s); let ok = true;      // a screen of scrolling is five seconds of sky
    if (back) ok = back.draw(L, T, vw, vh, d); root.style.setProperty('--veil', veil.toFixed(3));
    const by = still.matches ? (s > vh * .4 ? 1 : 0) : clamp((s - vh * .1) / (vh * 1.05)); if (front) { const on = by < 1; frontEl.style.visibility = on ? '' : 'hidden'; if (on) ok = front.draw(up(NIGHT), T + 4, vw, vh, d, null, {at: P.eye, by: by * by * (3 - 2 * by) * .5 + by * .5}) && ok; }
    if (ok) drawn = ms;
  }
  const pinTx = $('.sw-pin .sw-tx');
  function scrolled(s) {
    pinTx.style.opacity = tall ? 1 - ease(clamp(((P.pack[0] - s) / vh - .04) / .24)) : 1;
    // the words: there while they are where they are held, gone by the time the next come
    let near = 0, best = 1e9; beats.forEach((b, i) => { const r = b.y - s, e = b.y + b.h - vh - s, off = r > 0 ? r : e < 0 ? -e : 0, o = i || off ? 1 - ease(clamp((off / vh - .06) / (tall ? .2 : .34))) : 1; b.tx.style.opacity = i ? o : 1 - ease(clamp((s / vh - .5) / .4)); b.tx.style.visibility = b.tx.style.opacity > .001 ? '' : 'hidden'; if (off < best) { best = off; near = i; } });
    if (tall) for (const e of rising) if (e.__y) { const o = 1 - ease(clamp(((e.__y - s) / vh - e.__at) / .16)); if (e.__o !== o) { e.__o = o; e.style.opacity = o; } }
    turnTo(near); const m = Math.round(clockAt(s)); time.textContent = `${Math.floor(m / 60) % 12 || 12}:${String(m % 60).padStart(2, '0')}`;
    if (s > P.pack[0] - vh && s < P.pack[0] + P.pack[1] + vh) pack(clamp((s - P.pack[0]) / P.pack[1])); if (Math.abs(s - P.tray) < vh * 1.3) grow((s + vh - P.tray - vh * .42) / (vh * .62));
  }
  addEventListener('scroll', go, {passive: true}); addEventListener('resize', () => { measure(); wasS = -1; go(); }); document.addEventListener('visibilitychange', () => { hidden = document.hidden; if (!hidden) go(); }); still.addEventListener('change', () => { wasS = -1; go(); });
  addEventListener('load', () => { measure(); wasS = -1; go(); }); if (document.fonts) document.fonts.ready.then(() => { measure(); wasS = -1; go(); });

  // ── the hundred marks: 40 before the final, 39 of 50 expected in it, as on the phone above ──
  const S = [[85, 'A'], [80, 'A-'], [75, 'B+'], [71, 'B'], [68, 'B-'], [64, 'C+'], [61, 'C'], [58, 'C-'], [54, 'D+'], [50, 'D']], G = Object.fromEntries(S), BEFORE = 40, sq = $('#sq'), fin = $('#fin'), half = n => Number.isInteger(n) ? n : n.toFixed(1);
  sq.innerHTML = Array.from({length: 100}, (_, i) => `<i class="${G[i + 1] ? 'g' : ''}">${G[i + 1] || i + 1}</i>`).join(''); const cells = [...sq.children];
  const marks = () => { const f = +fin.value, n = Math.floor(BEFORE + f + .5), l = (S.find(x => n >= x[0]) || [0, 'F'])[1], up1 = [...S].reverse().find(x => x[0] > n), need = up1 && up1[0] - .5 - BEFORE; $('#fo').textContent = half(f); $('#lt').textContent = l; $('#tot').textContent = n; cells.forEach((c, i) => { c.classList.toggle('e', i < BEFORE); c.classList.toggle('x', i >= BEFORE && i < n); c.classList.toggle('at', i === n - 1); }); $('#nx').textContent = !up1 ? 'The top grade' : need <= 50 ? `For ${/^A/.test(up1[1]) ? 'an' : 'a'} ${up1[1]}, ${half(need)} of 50 in the final` : `${up1[1]} is out of reach`; };
  fin.addEventListener('input', marks); marks();

  // ── clouds over a CGPA ──
  const cg = $('#cg'), cgC = $('canvas', cg), cover = {...day, turn: 180, band: .9, depth: 1.25}; let sky3 = null, part = 0, goal = 0, eye = [0, 0], cgRaf = 0, cgLast = 0, cgSeen = false, cgAt = 0;
  function cgFrame(ms) {
    cgRaf = 0; const dt = cgLast ? Math.min(.05, (ms - cgLast) / 1000) : 0; cgLast = ms; const was = part; part = still.matches ? goal : goal > part ? Math.min(goal, part + dt / 1.05) : Math.max(goal, part - dt / .8);
    if (part < 1 && (part !== was || ms - cgAt > 25)) { const d = Math.min(devicePixelRatio || 1, 2), w = cg.clientWidth, h = cg.clientHeight; if (cgC.width !== Math.ceil(w * d) || cgC.height !== Math.ceil(h * d)) { cgC.width = Math.ceil(w * d); cgC.height = Math.ceil(h * d); } if (sky3.draw(cover, clock + 9, w, h, d, null, {at: eye, by: part})) cgAt = ms; }
    cgC.style.visibility = part < 1 ? '' : 'hidden'; if (cgSeen && (part < 1 || goal < 1) && !(still.matches && part === goal && cgAt)) cgRaf = requestAnimationFrame(cgFrame);
  }
  const cgGo = () => { if (!cgRaf && sky3) { cgLast = 0; cgRaf = requestAnimationFrame(cgFrame); } };
  new IntersectionObserver(es => { cgSeen = es[0].isIntersecting; if (cgSeen) { sky3 = sky3 || Sky.painter(cgC, {parts: true}); if (!sky3) cgC.style.background = 'linear-gradient(#174bc4,#a4cbf8)'; cgGo(); } }, {rootMargin: '200px'}).observe(cg);
  cg.addEventListener('click', e => { const r = cg.getBoundingClientRect(); eye = e.detail ? [e.clientX - r.left, e.clientY - r.top] : [r.width / 2, r.height / 2]; goal = goal ? 0 : 1; cg.setAttribute('aria-pressed', String(!goal)); $('#cg-t').textContent = goal ? 'Tap to hide it' : 'CGPA hidden. Tap to show it'; $('.in', cg).setAttribute('aria-hidden', String(!goal)); if (!sky3) cgC.style.visibility = goal ? 'hidden' : ''; cgGo(); }); $('.in', cg).setAttribute('aria-hidden', 'true');

  measure(); go(); root.__sw = {get q() { return q; }, get slow() { return slow; }, measure};
})();
