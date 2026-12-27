// bratuka.dev: everything is a static asset; this Worker only
//   1. answers 410 Gone for pages that were removed for good (Google drops them faster than 404s),
//   2. sends the tools that moved to bratuka.github.io there with a permanent redirect, keeping the rest of the path,
//   3. leads short addresses to the page they stand for (/semwise),
//   4. adds security and cache headers to what the assets return.

const GONE = [
  /^\/pdf-dark-mode-converter\/(de|es|fr|it|ja|ko|pt|ru|zh)(\/|$)/i,   // machine-translated copies, removed
  /^\/jobbly(\/|$)/i,                                                  // project no longer published
  /^\/temp(\/|$)/i,                                                    // old build leftovers
  /^\/privacy\/?$/i,                                                   // the old portfolio's privacy page (no analytics now)
];

const MOVED = [
  [/^\/pdf-dark-mode-converter(\/.*)?$/i, 'https://bratuka.github.io/pdf-dark-mode-converter'],
  [/^\/colorview(\/.*)?$/i, 'https://bratuka.github.io/ColorView'],
  [/^\/claude-widgets-viewer(\/.*)?$/i, 'https://bratuka.github.io/claude-widgets-viewer'],
];

// Short addresses, to type or share. A permanent redirect: search engines keep the page itself and never see two of it.
// Not in the sitemap, and linked from nowhere. Browsers keep it for a day, not for good, so it can still be changed.
const SHORT = [
  [/^\/semwise\/?$/i, '/projects/semwise/'],
];

const SECURITY = {
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), interest-cohort=()',
  'X-Frame-Options': 'SAMEORIGIN',
};

function gone() {
  const body = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex"><title>Gone · BrAtUkA</title>
<style>html,body{margin:0;height:100%;background:#060405;color:#ece6e3;font:16px/1.5 system-ui,sans-serif}
main{min-height:100%;display:grid;place-content:center;gap:12px;padding:24px;text-align:center}h1{margin:0;font-weight:500;font-size:2rem}
p{margin:0;color:#8b8185}a{color:#ff3a4e}</style></head>
<body><main><h1>This page has been removed</h1><p>It isn't coming back. <a href="/">Go to bratuka.dev</a></p></main></body></html>`;
  return new Response(body, { status: 410, headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'public, max-age=3600', ...SECURITY } });
}

// Static assets ignore Range. Video is small here (under 4 MB), so slice the body in the Worker.
async function ranged(request, res) {
  const h = new Headers(res.headers); h.set('accept-ranges', 'bytes');
  const range = request.headers.get('range');
  const m = range && /^bytes=(\d*)-(\d*)$/.exec(range.trim());
  if (!m || request.method !== 'GET') return new Response(res.body, { status: 200, headers: h });
  const buf = await res.arrayBuffer(), size = buf.byteLength;
  let start = m[1] === '' ? size - Number(m[2]) : Number(m[1]);
  let end = m[1] === '' || m[2] === '' ? size - 1 : Math.min(Number(m[2]), size - 1);
  if (m[1] === '' && m[2] === '') return new Response(buf, { status: 200, headers: h });
  start = Math.max(0, start);
  if (start >= size || start > end) { h.set('content-range', `bytes */${size}`); h.delete('content-length'); return new Response(null, { status: 416, headers: h }); }
  h.set('content-range', `bytes ${start}-${end}/${size}`); h.set('content-length', String(end - start + 1));
  return new Response(buf.slice(start, end + 1), { status: 206, headers: h });
}

// /a/m/* comes from R2. URLs carry ?v=<content hash>, so a year of caching is safe. Range requests are answered
// with 206 (Safari plays video only that way); conditional requests with 304. Each file is also kept in Cloudflare's
// cache in the visitor's own region (which answers ranges and 304s from the whole file by itself), so only the first
// visitor there waits for storage. Only addresses with a version are kept: the others may change.
async function media(request, env, ctx, key) {
  if (request.method !== 'GET' && request.method !== 'HEAD') return new Response(null, { status: 405, headers: { allow: 'GET, HEAD' } });
  const url = new URL(request.url), v = url.searchParams.get('v'), cache = v && globalThis.caches && caches.default;
  const whole = cache && new Request(url.origin + url.pathname + '?v=' + encodeURIComponent(v));
  if (cache && request.method === 'GET') {
    const h = new Headers(); for (const n of ['range', 'if-none-match']) if (request.headers.has(n)) h.set(n, request.headers.get(n));
    const hit = await cache.match(new Request(whole, { headers: h })).catch(() => undefined);
    if (hit) { const r = new Response(hit.body, hit); r.headers.set('x-media', 'edge'); return r; }
    ctx.waitUntil((async () => {                     // the whole file, for the next one who asks
      const o = await env.MEDIA.get(key); if (!o) return;
      const g = new Headers(SECURITY); o.writeHttpMetadata(g); g.set('etag', o.httpEtag); g.set('accept-ranges', 'bytes');
      g.set('cache-control', 'public, max-age=31536000, immutable'); g.set('content-length', String(o.size));
      await cache.put(whole, new Response(o.body, { headers: g }));
    })().catch(() => {}));
  }
  const obj = await env.MEDIA.get(key, { range: request.headers, onlyIf: request.headers });
  if (obj === null) return new Response('Not found', { status: 404, headers: { 'content-type': 'text/plain; charset=utf-8', ...SECURITY } });
  const h = new Headers(SECURITY);
  obj.writeHttpMetadata(h);
  h.set('etag', obj.httpEtag); h.set('accept-ranges', 'bytes');
  h.set('cache-control', 'public, max-age=31536000, immutable');
  if (!('body' in obj) || obj.body === undefined) return new Response(null, { status: 304, headers: h });
  if (request.headers.has('range') && obj.range) {
    const off = obj.range.offset ?? (obj.size - obj.range.suffix), len = obj.range.length ?? (obj.size - off);
    h.set('content-range', `bytes ${off}-${off + len - 1}/${obj.size}`); h.set('content-length', String(len));
    return new Response(request.method === 'HEAD' ? null : obj.body, { status: 206, headers: h });
  }
  h.set('content-length', String(obj.size));
  return new Response(request.method === 'HEAD' ? null : obj.body, { status: 200, headers: h });
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const path = url.pathname;

    for (const re of GONE) if (re.test(path)) return gone();
    for (const [re, to] of MOVED) {
      const m = path.match(re);
      if (m) return Response.redirect(to + (m[1] || '/') + url.search, 301);
    }

    for (const [re, to] of SHORT) if (re.test(path))
      return new Response(null, { status: 301, headers: { location: url.origin + to + url.search, 'cache-control': 'public, max-age=86400', ...SECURITY } });

    if (path.startsWith('/a/m/')) return media(request, env, ctx, decodeURIComponent(path.slice(5)));
    const review = url.hostname.endsWith('.workers.dev') || url.hostname === 'preview.bratuka.dev';
    // the design labs are for review only: on the real site they don't exist (the 404 page, as for any missing path)
    if (!review && (path === '/lab' || path.startsWith('/lab/'))) {
      const nf = await env.ASSETS.fetch(new Request(new URL('/404.html', url), request));
      const out = new Response(nf.body, { status: 404, headers: nf.headers });
      for (const [k, v] of Object.entries(SECURITY)) out.headers.set(k, v);
      out.headers.set('x-robots-tag', 'noindex'); out.headers.set('cache-control', 'public, max-age=0, must-revalidate');
      return out;
    }
    let res = await env.ASSETS.fetch(request);
    if (res.status === 200 && /\.(mp4|webm)$/.test(path)) res = await ranged(request, res);   // Safari plays video only with 206 replies
    const out = new Response(res.body, res);
    for (const [k, v] of Object.entries(SECURITY)) out.headers.set(k, v);
    if (review) out.headers.set('x-robots-tag', 'noindex, nofollow');   // review previews stay out of search
    const type = out.headers.get('content-type') || '';
    // files whose address carries their version never change under it: a year. The rest: a week
    // (only what is there: while a new version spreads, a file may be missing for a few seconds, and that must not be kept)
    if (path.startsWith('/a/') && !res.ok && res.status !== 304) out.headers.set('cache-control', 'no-store');
    else if (path.startsWith('/a/')) out.headers.set('cache-control', url.searchParams.has('v') ? 'public, max-age=31536000, immutable' : 'public, max-age=604800, stale-while-revalidate=86400');
    else if (type.includes('text/html')) out.headers.set('cache-control', 'public, max-age=0, must-revalidate');
    // previews stay out of the visitor stats: the analytics token belongs to bratuka.dev (elsewhere it is refused, with console errors)
    if (review && type.includes('text/html'))
      return new HTMLRewriter().on('script[src*="cloudflareinsights.com"]', { element(e) { e.remove(); } }).transform(out);
    return out;
  },
};
