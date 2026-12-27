/* Semwise's living sky, for the web: the app's own two shaders (sky_clouds.frag, sky.frag) and framing (sky_art.dart).
   Two steps: the clouds, small, a few thousand points, as nothing in them is finer than a few dozen pixels; then the sky
   at full size, which enlarges them and adds the brush at their edges and the grain from two small pictures made once.
     Sky.LOOKS             each sky's colours and settings (sky_look.dart)
     Sky.mix(a, b, t)      one look on its way to another
     Sky.painter(canvas)   null without WebGL2, else {draw(look, seconds, w, h, dpr, touch), lost()}; draw says whether
                           there was anything to draw with yet. over: a shader of what lies on the sky (his card). The sky is then drawn aside, and again only
                           when it has moved on; `over` reads it as u_sheet, and one of its own pictures (picture({name: canvas})) as u_ink
     Sky.live(canvas, …)   the sky behind a page (further down)
     new Sky.Touch()       the pointer as the sky feels it: step(dt, target or null) */
(() => {
  const hex = c => [c >> 16 & 255, c >> 8 & 255, c & 255].map(v => v / 255);
  const storm = {main: hex(0x8E949F), low: hex(0x15181E), mid: hex(0xE0202F), high: hex(0xE2E5EA), glow: hex(0x2E343F), laid: 1, front: 1.6, relief: 1.08, start: 33.15001088, speed: .36 * 1.23, scale: 52, distortion: 62, swirl: 58, grain: 15};
  const day = {main: hex(0xA4CBF8), low: hex(0x0B2A78), mid: hex(0x3F84F0), high: hex(0xF6FAFF), glow: hex(0x174BC4), laid: 1, front: 1.5, relief: .5, start: 38.31547088, speed: .22 * 1.2, scale: 45, distortion: 50, swirl: 40, grain: 0, turn: 0, depth: 0};
  const LOOKS = {
    profile: {...day, band: .42},
    night: {...day, main: hex(0x34507F), low: hex(0x080D1A), mid: hex(0x1C3F86), high: hex(0xA9BEE4), glow: hex(0x10285E), front: 1.3, relief: .6, band: .5, turn: 180, depth: 1.12},
    row: {...storm, band: .74, turn: 28, depth: 2.4}, card: {...storm, band: .62, turn: 45, depth: 1.5},
    back: {...storm, band: .9, turn: 60, depth: 1.5}, cover: {...storm, band: .62, turn: 28, depth: 1.7},
  };
  const mix = (a, b, t) => { if (t <= 0) return a; if (t >= 1) return b; const o = {}; for (const k in a) o[k] = Array.isArray(a[k]) ? a[k].map((v, i) => v + (b[k][i] - v) * t) : a[k] + (b[k] - a[k]) * t; return o; };

  const VERT = `#version 300 es
in vec2 p; void main() { gl_Position = vec4(p, 0., 1.); }`;
  const CLOUDS = `#version 300 es
precision highp float;
uniform vec2 u_from, u_across, u_down; uniform vec4 u_sky, u_lit; uniform float u_split, u_split2, u_time, u_wind, u_nscale;
out vec4 o;
vec4 wrap289(vec4 x) { return x - 289. * floor((x + .5) / 289.); }
vec4 shuffle(vec4 x) { return wrap289((x * 34. + 1.) * x); }
float noise2(vec2 p) {
  vec2 cell = floor(p), u = p - cell; u = u * u * (3. - 2. * u);
  vec4 c = wrap289(vec4(cell, cell + 1.)), h = (shuffle(shuffle(c.xzxz) + c.yyww) + .5) / 289.;
  float m = mix(mix(h.x, h.y, u.x), mix(h.z, h.w, u.x), u.y); return m * m;
}
float fbm4(vec2 x) {
  float v = 0., a = .5; mat2 rot = mat2(cos(.5), sin(.5), -sin(.5), cos(.5));
  for (int i = 0; i < 4; i++) { v += a * noise2(x); x = rot * x * 2. + vec2(100.); a *= .5; } return v;
}
vec3 fade3(vec3 t) { return t * t * t * (t * (t * 6. - 15.) + 10.); }
float cnoise(vec3 P) {
  vec3 i0 = mod(floor(P), 289.), i1 = mod(floor(P) + 1., 289.), f0 = fract(P), f1 = f0 - 1.;
  vec4 ix = vec4(i0.x, i1.x, i0.x, i1.x), iy = vec4(i0.yy, i1.yy), ixy = shuffle(shuffle(ix) + iy);
  vec4 a = shuffle(ixy + i0.z), b = shuffle(ixy + i1.z);
  vec4 gx0 = a / 7., gy0 = fract(floor(gx0) / 7.) - .5; gx0 = fract(gx0); vec4 gz0 = .5 - abs(gx0) - abs(gy0), s0 = step(gz0, vec4(0.)); gx0 -= s0 * (step(0., gx0) - .5); gy0 -= s0 * (step(0., gy0) - .5);
  vec4 gx1 = b / 7., gy1 = fract(floor(gx1) / 7.) - .5; gx1 = fract(gx1); vec4 gz1 = .5 - abs(gx1) - abs(gy1), s1 = step(gz1, vec4(0.)); gx1 -= s1 * (step(0., gx1) - .5); gy1 -= s1 * (step(0., gy1) - .5);
  vec4 n0 = 1.79284291400159 - .85373472095314 * (gx0 * gx0 + gy0 * gy0 + gz0 * gz0), n1 = 1.79284291400159 - .85373472095314 * (gx1 * gx1 + gy1 * gy1 + gz1 * gz1);
  vec4 X = vec4(f0.x, f1.x, f0.x, f1.x), Y = vec4(f0.yy, f1.yy);
  vec4 d0 = n0 * (gx0 * X + gy0 * Y + gz0 * f0.z), d1 = n1 * (gx1 * X + gy1 * Y + gz1 * f1.z);
  vec3 f = fade3(f0); vec4 z = mix(d0, d1, f.z); vec2 y = mix(z.xy, z.zw, f.y); return 2.2 * mix(y.x, y.y, f.x);
}
vec3 clouds(vec2 uv) {
  vec2 s = uv * u_nscale; float q = fbm4(s * .5 + u_wind * u_time);
  vec2 r = vec2(fbm4(s + q + vec2(.3, 9.2) + .15 * u_time), fbm4(s + q + vec2(8.3, .8) + .126 * u_time));
  float fv = fbm4(s - q + r), full = pow((fv + .6 * fv * fv + .7 * fv + .5) * .5, .55) * .912, R = 1.2673 * 1.5; vec3 e;
  for (int i = 0; i < 3; i++) {
    float carried = 1.2, fine = 2., strong = 3., soft = 1.2, middle = .5, steep = 5., lift = .025, shape = .8; vec2 drift = vec2(0., u_time * .5);
    if (i == 1) { carried = .85; fine = 4.; strong = 2.8; soft = .9; middle = .6; shape = .9; drift = vec2(293., u_time); }
    if (i == 2) { carried = 1.1; fine = 6.; strong = 2.6; soft = .7; middle = .9; steep = 6.; lift = 0.; shape = 1.; drift = vec2(153., u_time * 1.2); }
    vec2 at = uv + vec2((full - .5) * carried) + vec2(0., lift); float sn = noise2(at * fine + drift) * strong;
    e[i] = pow(smoothstep(sn - soft * R, sn + soft * R, (at.y - middle) * steep + .5), shape);
  } return e;
}
void main() {
  vec2 p = gl_FragCoord.xy; vec3 v;
  if (p.y < u_split) {
    vec2 uv = (u_from + u_across * p.x + u_down * p.y) * u_nscale;
    v = vec3(cnoise(vec3(uv + vec2(0., 74.8572), u_time * .3)), cnoise(vec3(uv + vec2(203.91282, 10.), u_time * .3)), cnoise(vec3(uv * 1.7 + vec2(41.7, 133.2), u_time * .5))) * .45 + .5;
  } else if (p.y < u_split2) v = clouds(u_sky.xy + (p - vec2(0., u_split)) * u_sky.zw);
  else {
    vec2 uv = u_lit.xy + (p - vec2(0., u_split2)) * u_lit.zw; vec3 a = clouds(uv), b = clouds(uv + vec2(-.045, .075));
    v = vec3(clamp((a.x + a.y - a.z - b.x - b.y + b.z) * 1.6, -1., 1.) * .5 + .5);
  }
  v += (fract(52.9829189 * fract(dot(p, vec2(.06711056, .00583715)))) - .5) / 255.;
  o = vec4(clamp(v, 0., 1.), 1.);
}`;
  const SKY = `#version 300 es
precision highp float;
uniform vec2 u_from, u_across, u_down, u_view, u_pointer, u_vel, u_eye; uniform vec4 u_bendAt, u_skyAt, u_litAt, u_bendIn, u_skyIn, u_litIn;
uniform vec3 u_main, u_low, u_mid, u_high, u_glow, u_page, u_brushA, u_brushB; uniform float u_fade, u_warp, u_flip, u_film, u_front, u_relief, u_touch, u_radius, u_dpr, u_top, u_part, u_only;
uniform sampler2D u_clouds, u_brush, u_grain; out vec4 o;
float brush(vec2 at, vec3 w) { return dot(textureLod(u_brush, (1. + fract(at / 32.) * 256.) / 258., 0.).rgb * 2. - 1., w); }
vec3 masks(vec2 uv) { return textureLod(u_clouds, clamp(u_skyAt.xy + uv * u_skyAt.zw, u_skyIn.xy, u_skyIn.zw), 0.).rgb; }
void main() {
  vec2 local = vec2(gl_FragCoord.x, u_top - gl_FragCoord.y) / u_dpr, at = local; float wake = 0.;
  if (u_touch > .001) {
    vec2 dp = local - u_pointer; float speed = length(u_vel); vec2 dir = speed > .5 ? u_vel / speed : vec2(0.), side = vec2(-dir.y, dir.x);
    float along = dot(dp, dir), across = dot(dp, side), s = along < 0. ? along / 2.4 : along * 1.3;
    wake = exp(-(s * s + across * across) / (u_radius * u_radius)) * u_touch * clamp(speed / 900., 0., 1.);
    at += -dir * wake * u_radius * .20 - side * (across / (abs(across) + u_radius * .35)) * wake * u_radius * .05;
  }
  // parting, the sky rushes outwards from the eye, most where it has just given way, as clouds do past a window
  float reach = length(local - u_eye) / length(max(u_eye, u_view - u_eye));
  if (u_part > 0.) at = u_eye + (at - u_eye) * (1. - .42 * u_part * exp(-1.6 * max(0., reach - u_part)));
  vec3 bend = (textureLod(u_clouds, clamp(u_bendAt.xy + at * u_bendAt.zw, u_bendIn.xy, u_bendIn.zw), 0.).rgb - .5) / .45;
  vec2 uv = u_from + u_across * at.x + u_down * at.y + vec2(bend.x * 2., bend.y) * u_warp;
  uv += (brush(uv * 18. + vec2(24.91, 0.), u_brushA) + brush(uv * 39.6 + vec2(19.94, 0.), u_brushB) * .5) * .02; uv.y -= .09;
  vec2 g = fract(uv * 2.5); vec3 d = (mix(textureLod(u_grain, g, 0.).rgb, textureLod(u_grain, vec2(g.x, 1. - g.y), 0.).brg, u_flip) - .5) * .014;
  float lA = masks(uv + d.r * 2.).r, lB = masks(uv + d.r + d.g).g, lC = masks(uv + d.r + d.b).b;
  vec3 deep = mix(u_low, u_glow, smoothstep(-.35, .6, bend.z) * (1. - lA)), col = mix(deep, mix(deep, u_main, .42), lA);
  col = mix(col, u_mid, min(1., lA * (1. - lB) * u_front)); col = mix(col, mix(u_main, u_high, 1. - lC), lA * lB);
  float lit = (textureLod(u_clouds, clamp(u_litAt.xy + uv * u_litAt.zw, u_litIn.xy, u_litIn.zw), 0.).r * 2. - 1.) * u_relief * lA * lB;
  col = lit > 0. ? mix(col, u_high, lit * .55) : mix(col, col * u_main, -lit);
  if (u_fade < 1.) {
    float f = clamp((clamp(local.y / u_view.y, 0., 1.) - u_fade) / (1. - u_fade), 0., 1.); f = f * f * f * (f * (f * 6. - 15.) + 10.);
    col *= mix(vec3(1.), u_low / max(u_low.r, max(u_low.g, u_low.b)), min(1., f * 1.6) * (1. - u_page.g)); col = mix(col, u_main, min(1., f * 1.6) * u_page.g * .8); col = mix(col, u_page, f);
  }
  vec3 film = textureLod(u_grain, (floor(mod(local, 256.)) + .5) / 256., 0.).rgb; col += (film.b - .5) / 255.; col = mix(col, u_high, wake * .05);
  float n = (film.r + film.g) * .5; col = mix(col, mix(2. * col * n, 1. - 2. * (1. - col) * (1. - n), step(.5, col)), u_film);
  float whole = 1.;
  if (u_part > 0.) {                                      // the open blue goes first and the white of a cloud last, in strands drawn by the brush
    float strands = brush(uv * 9. + vec2(3.7, 11.), u_brushA) * .5 + brush(uv * 21. + vec2(17., 5.), u_brushB) * .25;
    whole = smoothstep(0., .34, reach + .34 * lA * lB + .16 * lA + .20 * strands + .10 * bend.x - mix(-.30, 1.36, u_part));
    col = mix(col, u_high, whole * (1. - whole) * 4. * .38);                    // the light behind comes through where it is thin
  }
  // the clouds alone, for passing in front of things: the open sky between them lets through what is behind
  if (u_only > 0.) whole *= smoothstep(.04, .8, lA * lB) * u_only;
  o = vec4(col, 1.) * whole;
}`;

  // the brush (three pictures of smooth noise in one, 32 cells across, that repeat without a join) and the grain
  // They take a slow phone a tenth of a second: made a piece at a time where there is time for it (ahead), or what is left of them when they are needed
  let made = null, making = null; const pictures = () => { while (!made) ahead(); return made; }, ahead = () => { if (!made) (making = making || work()).next(); return !!made; };
  function* work() {
    let s = 11; const rnd = () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
    const grain = new Uint8Array(256 * 256 * 4); for (let i = 0; i < grain.length; i++) { grain[i] = i % 4 === 3 ? 255 : rnd() * 256; if (i % 65536 === 65535) yield; }
    const size = 258, tile = 256, cells = 32, per = 8, brush = new Uint8Array(size * size * 4).fill(255), F = Array.from({length: per}, (_, i) => (i + .5) / per), V = F.map(t => t * t * t * (t * (t * 6 - 15) + 10));
    for (let c = 0; c < 3; c++) {
      const gx = new Float64Array(cells * cells), gy = new Float64Array(cells * cells), val = new Float64Array(tile * tile); let sum = 0;
      for (let i = 0; i < gx.length; i++) { const a = rnd() * 2 * Math.PI; gx[i] = Math.cos(a); gy[i] = Math.sin(a); }
      for (let y = 0; y < tile; y++) { if (y % 64 === 63) yield; for (let x = 0; x < tile; x++) {
        const cx = x >> 3, cy = y >> 3, fx = F[x & 7], fy = F[y & 7], vx = V[x & 7], vy = V[y & 7], k = (dx, dy) => { const g = (cy + dy) % cells * cells + (cx + dx) % cells; return gx[g] * (fx - dx) + gy[g] * (fy - dy); };
        const v = (k(0, 0) * (1 - vx) + k(1, 0) * vx) * (1 - vy) + (k(0, 1) * (1 - vx) + k(1, 1) * vx) * vy; val[y * tile + x] = v; sum += v * v;
      } }
      const gain = .293 / Math.sqrt(sum / val.length);
      for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) brush[(y * size + x) * 4 + c] = Math.round((Math.max(-1, Math.min(1, val[(y + tile - 1) % tile * tile + (x + tile - 1) % tile] * gain)) * .5 + .5) * 255);
    }
    made = {brush, grain};
  }

  // where everything is: which part of the sky a box shows, and where each part of the small picture keeps it (SkyMap)
  const SPAN = 1 / (2 * .3971), REACH = .9;
  function lattice(l, t, r, b, detail, row) {
    const s = 1 / detail, left = Math.floor(l / s) * s, top = Math.ceil(t / s) * s, cols = Math.ceil((r - left) / s) + 2, rows = Math.ceil((top - b) / s) + 2;
    return {cols, rows, from: [left - s, top + s, s, -s], at: [1 - left / s, row + 1 + top / s, 1 / s, -1 / s], within: [.5, row + .5, cols - .5, row + rows - .5]};
  }
  function map(w, h, L) {
    const canvas = L.depth ? h * L.depth : Math.max(h, Math.min(720, Math.max(360, w)) / (2048 / 1506)), down = (canvas - h) * L.band, warp = L.distortion / 100 * .47 * (w > 720 ? .82 : 1), radius = Math.min(w, h) * .55;
    const unit = SPAN / canvas, turn = L.turn * Math.PI / 180, ax = Math.cos(turn) * unit, ay = Math.sin(turn) * unit, dx = Math.sin(turn) * unit, dy = -Math.cos(turn) * unit, my = .5 + (canvas / 2 - down - h / 2) * unit;
    const at = (x, y) => [.5 + ax * (x - w / 2) + dx * (y - h / 2), my + ay * (x - w / 2) + dy * (y - h / 2)];
    const past = radius * .25 + 2, bw = Math.ceil((w + past * 2) / 8) + 2, bh = Math.ceil((h + past * 2) / 8) + 2, sx = (w + past * 2) / (bw - 2), sy = (h + past * 2) / (bh - 2);
    const c = [at(0, 0), at(w, 0), at(0, h), at(w, h)], X = c.map(p => p[0]), Y = c.map(p => p[1]), rx = warp * 2 * REACH + .04, ry = warp * REACH + .04, B = [Math.min(...X) - rx, Math.max(...Y) + ry - .09, Math.max(...X) + rx, Math.min(...Y) - ry - .09];
    const m = lattice(...B, 48, bh), l = lattice(...B, 20, bh + m.rows), o = at(0, 0), b = at(-past - sx, -past - sy);
    return {warp, radius, scale: .35 + L.scale / 100 * 1.15, from: o, across: [ax, ay], down: [dx, dy], split: bh, split2: bh + m.rows, W: Math.max(bw, m.cols, l.cols), H: bh + m.rows + l.rows,
      bendFrom: b, bendAcross: [ax * sx, ay * sx], bendDown: [dx * sy, dy * sy], bendAt: [1 + past / sx, 1 + past / sy, 1 / sx, 1 / sy], bendIn: [.5, .5, bw - .5, bh - .5], m, l};
  }
  const weights = z => { const at = z % 3, i = Math.floor(at) % 3, f = at - Math.floor(at), t = f * f * (3 - 2 * f) * Math.PI / 2, w = [0, 0, 0]; w[i] = Math.cos(t); w[(i + 1) % 3] = Math.sin(t); return w; };

  function painter(canvas, {fade = 1, page = [0, 0, 0], parts = false, over = null} = {}) {        // parts: it can part (draw's last argument), and what is behind it shows
    const gl = canvas.getContext('webgl2', {antialias: false, alpha: parts || !!over, depth: false, powerPreference: 'low-power'}); if (!gl) return null;
    let P = null, small = null, fbo = null, tw = 0, th = 0, drawing = null;
    let sheet = null, sheetFbo = null, sheetAt = '', used = [1, 1]; const sharp = over && gl.getExtension('EXT_texture_filter_anisotropic');
    // compiled in the background where the browser can: asking how it went any sooner would hold the page up for it
    const later = gl.getExtension('KHR_parallel_shader_compile');
    const program = frag => {
      const p = gl.createProgram(), hs = [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, frag]].map(([t, s]) => { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); gl.attachShader(p, h); return h; });
      gl.bindAttribLocation(p, 0, 'p'); gl.linkProgram(p); const u = {}; let ok = 0;
      return {p, u, ready() {
        if (ok) return ok > 0; if (later && !gl.getProgramParameter(p, later.COMPLETION_STATUS_KHR)) return false;
        if (!gl.getProgramParameter(p, gl.LINK_STATUS)) { ok = -1; if (!gl.isContextLost()) console.warn('sky', hs.map(h => gl.getShaderInfoLog(h)).join(' ')); return false; }
        for (let i = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) - 1; i >= 0; i--) { const n = gl.getActiveUniform(p, i).name; u[n] = gl.getUniformLocation(p, n); } ok = 1; return true;
      }, set(o) { for (const k in o) { const v = o[k], l = u['u_' + k]; if (l === undefined) continue; if (typeof v === 'string') continue; if (typeof v === 'number') gl.uniform1f(l, v); else gl['uniform' + v.length + 'fv'](l, v); } }};
    };
    const texture = (w, h, data, filter) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, data); for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE); for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, filter); return t; };
    function build() {
      const {brush, grain} = pictures(); tw = th = 0;
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      P = {clouds: program(CLOUDS), sky: program(SKY), brush: texture(258, 258, brush, gl.LINEAR), grain: texture(256, 256, grain, gl.NEAREST)}; fbo = gl.createFramebuffer(); sheetAt = ''; if (over) { P.over = program(over); sheet = null; sheetFbo = gl.createFramebuffer(); } if (drawing) show(drawing);
    }
    function show(c) { drawing = {...drawing, ...c}; if (!P) return; for (const k in c) { const t = P['ink_' + k] = P['ink_' + k] || texture(1, 1, null, gl.LINEAR); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, c[k]); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); if (sharp) gl.texParameterf(gl.TEXTURE_2D, sharp.TEXTURE_MAX_ANISOTROPY_EXT, 4); } }
    try { build(); } catch (e) { console.warn('sky', e.message); return null; }
    canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); P = null; }); canvas.addEventListener('webglcontextrestored', () => { try { build(); } catch (e) {} });
    return {
      lost: () => !P, picture: show, off: () => gl.flush(),      // off: what was asked for goes to the chip now. A canvas that isn't on the page keeps it to itself, and all of it waited for the tap
      draw(L, clock, w, h, dpr, touch, parting, only, more) {        // parting: {at: [x, y], by: 0 to 1}; only: the clouds alone, 0 to 1
        if (!P || w < 1 || h < 1 || !P.clouds.ready() || !P.sky.ready() || (over && !P.over.ready())) return false;
        const moved = over && `${clock} ${w} ${h} ${dpr} ${L.band} ${L.turn}`; if (over && moved === sheetAt && !(touch && touch.here > .01)) return finish();
        const M = map(w, h, L), t = (L.start + clock * L.speed) * .85;
        if (M.W > tw || M.H > th) { tw = Math.max(tw, Math.ceil(M.W / 64) * 64); th = Math.max(th, Math.ceil(M.H / 64) * 64); if (small) gl.deleteTexture(small); small = texture(tw, th, null, gl.LINEAR); gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, small, 0); }
        const now = [t, w, h, tw, th, L.turn, L.band, L.depth, L.scale, L.swirl, L.distortion].join();      // only its colours changed: the clouds of a moment ago are still right
        if (now !== P.clouds.was) { P.clouds.was = now; gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.viewport(0, 0, M.W, M.H); gl.useProgram(P.clouds.p);
        P.clouds.set({from: M.bendFrom, across: M.bendAcross, down: M.bendDown, sky: M.m.from, lit: M.l.from, split: M.split, split2: M.split2, time: t, wind: L.swirl / 100 * .36, nscale: M.scale}); gl.drawArrays(gl.TRIANGLES, 0, 3); }
        const pw = Math.ceil(w * dpr), ph = Math.ceil(h * dpr); if (over) { if (!sheet || sheet.w < pw || sheet.h < ph) { const sw = Math.max(pw, sheet ? sheet.w : 0), sh = Math.max(ph, sheet ? sheet.h : 0); if (sheet) gl.deleteTexture(sheet.t); sheet = {t: texture(sw, sh, null, gl.LINEAR), w: sw, h: sh}; gl.bindFramebuffer(gl.FRAMEBUFFER, sheetFbo); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, sheet.t, 0); } gl.bindFramebuffer(gl.FRAMEBUFFER, sheetFbo); gl.viewport(0, 0, pw, ph); } else { gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, canvas.height - ph, pw, ph); } gl.useProgram(P.sky.p);
        const S = r => [r[0] / tw, r[1] / th, r[2] / tw, r[3] / th];
        P.sky.set({from: M.from, across: M.across, down: M.down, view: [w, h], bendAt: S(M.bendAt), skyAt: S(M.m.at), litAt: S(M.l.at), bendIn: S(M.bendIn), skyIn: S(M.m.within), litIn: S(M.l.within), main: L.main, low: L.low, mid: L.mid, high: L.high, glow: L.glow, page,
          brushA: weights(t * .3), brushB: weights(t * .4 + 1.5), fade, warp: M.warp, flip: (Math.sin(t) + 1) / 2, film: L.grain / 200, front: L.front, relief: L.relief, pointer: touch ? touch.at : [0, 0], vel: touch ? touch.v : [0, 0], touch: touch ? touch.here : 0, radius: M.radius, dpr, top: over ? ph : canvas.height, eye: parting ? parting.at : [0, 0], part: parting ? parting.by : 0, only: only || 0});
        [[P.sky.u.u_clouds, small], [P.sky.u.u_brush, P.brush], [P.sky.u.u_grain, P.grain]].forEach(([l, x], i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, x); gl.uniform1i(l, i); }); gl.activeTexture(gl.TEXTURE0);
        gl.drawArrays(gl.TRIANGLES, 0, 3); if (over) { sheetAt = moved; used = [w * dpr / sheet.w, h * dpr / sheet.h]; return finish(); } return true;
        function finish() {
          if (more === 'later') return true;      // the sheet is ready; what lies over it is drawn another time
          gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, canvas.width, canvas.height); gl.useProgram(P.over.p); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); if (more.only_) { const [l, t, r, b] = more.only_, D = more.sharp, x = Math.max(0, Math.floor(l * D)), y = Math.max(0, Math.floor(canvas.height - b * D)); gl.enable(gl.SCISSOR_TEST); gl.scissor(x, y, Math.max(1, Math.ceil(r * D) - x), Math.max(1, Math.ceil(canvas.height - t * D) - y)); }      // only where there is something
          P.over.set({...more, used, dpr: more.sharp, top: canvas.height}); const u = P.over.u;
          [[u.u_sheet, sheet.t], [u.u_ink, P['ink_' + more.read]]].forEach(([l, x], i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, x || P.grain); gl.uniform1i(l, i); }); gl.activeTexture(gl.TEXTURE0); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.disable(gl.SCISSOR_TEST); return true;
        }
      },
    };
  }
  class Touch {                                           // trails the real pointer; eases in on arrival, drifts on after it leaves
    constructor() { this.at = [0, 0]; this.v = [0, 0]; this.here = 0; }
    step(dt, to) {
      if (dt <= 0) return;
      if (to) {
        if (this.here < .001) { this.at = [...to]; this.v = [0, 0]; }
        const k = 1 - Math.exp(-dt * 9), b = 1 - Math.exp(-dt * 4); for (const i of [0, 1]) { const n = this.at[i] + (to[i] - this.at[i]) * k; this.v[i] += ((n - this.at[i]) / dt - this.v[i]) * b; this.at[i] = n; }
      } else { const k = Math.exp(-dt * 2.2); this.v = this.v.map(v => v * k); }
      this.here += ((to ? 1 : 0) - this.here) * (1 - Math.exp(-dt * (to ? 6 : 1.6)));
    }
  }
  // ── a sky that lives on the page ──
  // Learnt the hard way (26 Dec 2026): two looks may differ in colour only. Their shapes, zooms, turns and speeds were blended once,
  // and the sky raced and swung as the page was scrolled. So one shape is given for good, one clock runs at one pace whatever the page
  // does, and `tone` alone changes with the scroll.
  //   live(canvas, {shape, tone: () => look, pace, ahead, changed: () => {}})
  // Learnt on his Pixel (27 Dec 2026): drawn whole for every picture it took most of what the phone had, and made up for it by going
  // softer in the middle of a scroll, which was seen. What is in the sky moves a few points a second; its colours are the same five
  // everywhere. So the two are drawn apart. Where the clouds are, as how much of each colour every point has, is drawn five times a
  // second, a strip at a time between two such pictures; what is shown is the way from one to the next, coloured: four look-ups a point.
  // It never changes its size, so nothing it does to save work can be seen: where frames come late it is only shown less often.
  const HEAD = SKY.slice(0, SKY.indexOf('void main() {')).replace('out vec4 o;', 'layout(location = 0) out vec4 o; layout(location = 1) out vec4 o2;');
  const SHAPE = HEAD + `float dither(float k) { return (fract(52.9829189 * fract(dot(gl_FragCoord.xy + k * 5.588, vec2(.06711056, .00583715)))) - .5) / 255.; }
void main() {
  vec2 at = vec2(gl_FragCoord.x, u_top - gl_FragCoord.y) / u_dpr;
  vec3 bend = (textureLod(u_clouds, clamp(u_bendAt.xy + at * u_bendAt.zw, u_bendIn.xy, u_bendIn.zw), 0.).rgb - .5) / .45;
  vec2 uv = u_from + u_across * at.x + u_down * at.y + vec2(bend.x * 2., bend.y) * u_warp;
  uv += (brush(uv * 18. + vec2(24.91, 0.), u_brushA) + brush(uv * 39.6 + vec2(19.94, 0.), u_brushB) * .5) * .02; uv.y -= .09;
  vec2 g = fract(uv * 2.5); vec3 d = (mix(textureLod(u_grain, g, 0.).rgb, textureLod(u_grain, vec2(g.x, 1. - g.y), 0.).brg, u_flip) - .5) * .014;
  float lA = masks(uv + d.r * 2.).r, lB = masks(uv + d.r + d.g).g, lC = masks(uv + d.r + d.b).b;
  float lit = (textureLod(u_clouds, clamp(u_litAt.xy + uv * u_litAt.zw, u_litIn.xy, u_litIn.zw), 0.).r * 2. - 1.) * u_relief * lA * lB, up = max(0., lit) * .55;
  // the sky's colour is a mixture of its five, one after another; this is how much of each there is in the end (low is what is left), and how far in shade it is
  float D = smoothstep(-.35, .6, bend.z) * (1. - lA), M = min(1., lA * (1. - lB) * u_front), H = lA * lB, under = (1. - M) * (1. - H), first = .42 * lA;
  vec4 w = vec4((1. - first) * under * D, first * under + H * lC, M * (1. - H), H * (1. - lC)) * (1. - up); w.a += up;
  o = w + vec4(dither(0.), dither(1.), dither(2.), dither(3.)); o2 = vec4(max(0., -lit) + dither(4.), 0., 0., 1.);
}`;
  const TONE = `#version 300 es
precision highp float; uniform sampler2D u_a, u_b, u_a2, u_b2; uniform float u_f; uniform vec3 u_main, u_low, u_mid, u_high, u_glow; out vec4 o;
void main() {
  ivec2 p = ivec2(gl_FragCoord.xy); vec4 w = mix(texelFetch(u_a, p, 0), texelFetch(u_b, p, 0), u_f); float n = mix(texelFetch(u_a2, p, 0).r, texelFetch(u_b2, p, 0).r, u_f);
  vec3 col = w.r * u_glow + w.g * u_main + w.b * u_mid + w.a * u_high + max(0., 1. - w.r - w.g - w.b - w.a) * u_low; col *= 1. - n + n * u_main;
  o = vec4(col + (fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) - .5) / 255., 1.);
}`;
  const LITTLE = /Android|iPhone|iPad/i.test(navigator.userAgent) && (navigator.deviceMemory || 8) <= 4, PHONE = /Android|iPhone|iPad/i.test(navigator.userAgent), SPAN_MS = 200, PACES = [33, 50, 66, 100];
  function live(canvas, o) {
    const gl = canvas.getContext('webgl2', {antialias: false, alpha: false, depth: false, stencil: false, powerPreference: 'low-power', desynchronized: false}); if (!gl) { canvas.classList.add('none'); return null; }
    const still = matchMedia('(prefers-reduced-motion: reduce)'), later = gl.getExtension('KHR_parallel_shader_compile');
    let P = null, w = 0, h = 0, step = LITTLE ? 1 : 0, clock = o.ahead || 0, last = 0, seen = true, first = false, held = 0, dirty = true, raf = 0, timer = 0, late = 0, good = 0, due = 0, small = null, tw = 0, th = 0, maps = null, at = 0, done = 0, S = [];
    const program = frag => { const p = gl.createProgram(), hs = [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, frag]].map(([t, s]) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); gl.attachShader(p, x); return x; }); gl.bindAttribLocation(p, 0, 'p'); gl.linkProgram(p); let ok = 0; const u = {}; return {p, u, ready() { if (ok) return ok > 0; if (later && !gl.getProgramParameter(p, later.COMPLETION_STATUS_KHR)) return false; if (!gl.getProgramParameter(p, gl.LINK_STATUS)) { ok = -1; if (!gl.isContextLost()) console.warn('sky', hs.map(x => gl.getShaderInfoLog(x)).join(' ')); return false; } for (let i = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) - 1; i >= 0; i--) { const n = gl.getActiveUniform(p, i).name; u[n] = gl.getUniformLocation(p, n); } ok = 1; return true; }, set(v) { for (const k in v) { const l = u['u_' + k]; if (l === undefined) continue; const x = v[k]; if (typeof x === 'number') gl.uniform1f(l, x); else gl['uniform' + x.length + 'fv'](l, x); } }}; };
    const texture = (a, b, data, filter, kind = gl.RGBA8, form = gl.RGBA) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, kind, a, b, 0, form, gl.UNSIGNED_BYTE, data); for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE); for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, filter); return t; };
    const bind = (P_, list) => list.forEach(([n, t], i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(P_.u['u_' + n], i); });
    function build() { const {brush, grain} = pictures(); small = null; tw = th = 0; S = []; gl.disable(gl.BLEND); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); P = {clouds: program(CLOUDS), shape: program(SHAPE), tone: program(TONE), brush: texture(258, 258, brush, gl.LINEAR), grain: texture(256, 256, grain, gl.NEAREST), fbo: gl.createFramebuffer()}; }
    try { build(); } catch (e) { console.warn('sky', e.message); canvas.classList.add('none'); return null; }
    canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); P = null; }); canvas.addEventListener('webglcontextrestored', () => { try { build(); done = at = 0; dirty = true; go(); } catch (e) {} });
    // as fine as what is in it: nothing in the sky is finer than two points of the page
    const size = () => { w = canvas.clientWidth; h = canvas.clientHeight; const d = Math.min(devicePixelRatio || 1, LITTLE ? .75 : 1), W = Math.max(1, Math.round(w * d)), H = Math.max(1, Math.round(h * d)); if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; S = []; done = at = 0; dirty = true; } };
    // the three pictures: the one gone from, the one gone to, the one being drawn. at: the clock's time of the first
    const picture = () => { const W = canvas.width, H = canvas.height, t = {a: texture(W, H, null, gl.NEAREST), b: texture(W, H, null, gl.NEAREST, gl.R8, gl.RED), f: gl.createFramebuffer(), rows: 0, time: 0}; gl.bindFramebuffer(gl.FRAMEBUFFER, t.f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t.a, 0); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT1, gl.TEXTURE_2D, t.b, 0); gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1]); return t; };
    function begin(p, time) {                             // its clouds, small, for the time it is of
      const L = o.shape, M = maps = map(w, h, L), t = p.t = (L.start + time * L.speed) * .85; p.time = time; p.rows = 0;
      if (M.W > tw || M.H > th) { tw = Math.ceil(M.W / 64) * 64; th = Math.ceil(M.H / 64) * 64; if (small) gl.deleteTexture(small); small = texture(tw, th, null, gl.LINEAR); gl.bindFramebuffer(gl.FRAMEBUFFER, P.fbo); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, small, 0); }
      gl.bindFramebuffer(gl.FRAMEBUFFER, P.fbo); gl.viewport(0, 0, M.W, M.H); gl.useProgram(P.clouds.p); P.clouds.set({from: M.bendFrom, across: M.bendAcross, down: M.bendDown, sky: M.m.from, lit: M.l.from, split: M.split, split2: M.split2, time: t, wind: L.swirl / 100 * .36, nscale: M.scale}); gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    function strip(p, upTo) {
      const W = canvas.width, H = canvas.height, L = o.shape, M = maps, t = p.t, from = p.rows, to = Math.min(H, Math.ceil(upTo)); if (to <= from) return; const q = r => [r[0] / tw, r[1] / th, r[2] / tw, r[3] / th];
      gl.bindFramebuffer(gl.FRAMEBUFFER, p.f); gl.viewport(0, 0, W, H); gl.enable(gl.SCISSOR_TEST); gl.scissor(0, from, W, to - from); gl.useProgram(P.shape.p);
      P.shape.set({from: M.from, across: M.across, down: M.down, bendAt: q(M.bendAt), skyAt: q(M.m.at), litAt: q(M.l.at), bendIn: q(M.bendIn), skyIn: q(M.m.within), litIn: q(M.l.within), brushA: weights(t * .3), brushB: weights(t * .4 + 1.5), warp: M.warp, flip: (Math.sin(t) + 1) / 2, front: L.front, relief: L.relief, dpr: W / w, top: H});
      bind(P.shape, [['clouds', small], ['brush', P.brush], ['grain', P.grain]]); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.disable(gl.SCISSOR_TEST); p.rows = to;
    }
    const T = SPAN_MS / 1000;
    function shapes() {                                   // where the three stand, for the clock's time. The first two are drawn whole: until then nothing is shown, and the still picture under it is
      if (!S.length) { S = [picture(), picture(), picture()]; at = clock; done = 0; }
      if (done < 2) { const p = S[done]; if (!p.on) { begin(p, at + done * T); p.on = true; } strip(p, p.rows + canvas.height / 3); if (p.rows >= canvas.height) { p.on = false; done++; if (done === 2) begin(S[2], at + 2 * T); } return done === 2; }
      if (clock - at > T * 3) at = clock - T;             // (after a rest: on from here)
      let f = (clock - at) / T; if (f >= 1) { strip(S[2], canvas.height); S.push(S.shift()); at += T; f = Math.min(1, f - 1); begin(S[2], at + 2 * T); } strip(S[2], f * 1.15 * canvas.height); return true;
    }
    function show() {
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, canvas.width, canvas.height); gl.useProgram(P.tone.p); const c = o.tone(); P.tone.set({main: c.main, low: c.low, mid: c.mid, high: c.high, glow: c.glow, f: Math.max(0, Math.min(1, (clock - at) / T))}); bind(P.tone, [['a', S[0].a], ['b', S[1].a], ['a2', S[0].b], ['b2', S[1].b]]); gl.drawArrays(gl.TRIANGLES, 0, 3); dirty = false;
      if (!first) { first = true; canvas.classList.add('on'); if (o.changed) o.changed(); }
    }
    // between two pictures nothing runs: not a frame of the page's is asked for
    function frame(ms) {
      raf = 0; const gap = last ? Math.min(100, ms - last) : 0; if (due && first) { const over = ms - due; if (over > 24) { late += over; good = 0; } else { late = Math.max(0, late - 12); good += gap; } if (late > 500 && step < PACES.length - 1) { step++; late = good = 0; if (o.changed) o.changed(); } else if (good > 8000 && step > (LITTLE ? 1 : 0)) { step--; good = 0; if (o.changed) o.changed(); } } last = ms;
      if (P && w && h && P.clouds.ready() && P.shape.ready() && P.tone.ready()) { const resting = held && first; if (!still.matches && !resting) clock += gap / 1000 * (o.pace || 1); if (!resting || dirty) { if (resting || (still.matches && first) ? done === 2 : shapes()) show(); } }
      next();
    }
    function next() { if (!seen || document.hidden || raf || timer) return; if (first && (still.matches || held) && !dirty) { last = due = 0; return; } const every = first ? PACES[step] : 16; timer = setTimeout(() => { timer = 0; due = performance.now(); raf = requestAnimationFrame(frame); }, Math.max(0, every - 9)); }
    const go = () => { next(); };
    new IntersectionObserver(es => { seen = es[0].isIntersecting; last = due = 0; go(); }, {rootMargin: '80px'}).observe(canvas); new ResizeObserver(() => { size(); go(); }).observe(canvas); document.addEventListener('visibilitychange', () => { last = due = 0; go(); }); still.addEventListener('change', () => { dirty = true; go(); }); size(); go();
    return {again() { dirty = true; go(); }, hold(on) { held = +on; last = due = 0; go(); }, slower() { if (step < PACES.length - 1) step++; }, get step() { return step; }, get beat() { return PACES[step]; }, get q() { return canvas.width / Math.max(1, w); }, get clock() { return clock; }, get shown() { return first; }};
  }
  window.Sky = {LOOKS, mix, painter, Touch, live, hex, LITTLE, PHONE, ahead};
})();
