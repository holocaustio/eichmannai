import PAGE from '../public/index.html';
import DATA from '../public/review.json';
const DATA_TEXT = JSON.stringify(DATA);

// Access: open once with ?k=<KEY> (worker secret); a cookie keeps you signed in.
const COOKIE = 'tar_k';

function authed(req, env) {
  if (!env.KEY) return false;
  const url = new URL(req.url);
  if (url.searchParams.get('k') === env.KEY) return true;
  if (req.headers.get('authorization') === 'Bearer ' + env.KEY) return true;
  const c = req.headers.get('cookie') || '';
  return c.split(/;\s*/).some((p) => p === COOKIE + '=' + env.KEY);
}

const json = (v, s = 200) => new Response(JSON.stringify(v), { status: s, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (!authed(req, env)) return new Response('Private page. Open it with the link you were given.', { status: 401, headers: { 'content-type': 'text/plain; charset=utf-8', 'x-robots-tag': 'noindex' } });

    if (url.searchParams.has('k')) {
      url.searchParams.delete('k');
      return new Response(null, { status: 302, headers: { location: url.pathname + url.search + url.hash, 'set-cookie': `${COOKIE}=${env.KEY}; Path=/; Max-Age=31536000; HttpOnly; Secure; SameSite=Lax` } });
    }

    if (url.pathname === '/api/marks' && req.method === 'GET') {
      const out = {};
      let cursor;
      do {
        const page = await env.MARKS.list({ prefix: 'm:', cursor });
        await Promise.all(page.keys.map(async (k) => { out[k.name.slice(2)] = await env.MARKS.get(k.name, 'json'); }));
        cursor = page.list_complete ? null : page.cursor;
      } while (cursor);
      return json(out);
    }

    const m = url.pathname.match(/^\/api\/marks\/([a-z0-9-]{1,80})$/);
    if (m && req.method === 'DELETE') { await env.MARKS.delete('m:' + m[1]); return json({ ok: true }); }
    if (m && req.method === 'PUT') {
      const body = await req.text();
      if (body.length > 64000) return json({ error: 'too large' }, 413);
      let v; try { v = JSON.parse(body); } catch { return json({ error: 'bad json' }, 400); }
      await env.MARKS.put('m:' + m[1], JSON.stringify(v));
      return json({ ok: true });
    }

    const base = { 'x-robots-tag': 'noindex', 'cache-control': 'no-store' };
    if (url.pathname === '/review.json') return new Response(DATA_TEXT, { headers: { ...base, 'content-type': 'application/json; charset=utf-8' } });
    if (url.pathname === '/' || url.pathname === '/index.html') return new Response(PAGE, { headers: { ...base, 'content-type': 'text/html; charset=utf-8' } });
    return new Response('Not found', { status: 404 });
  },
};
