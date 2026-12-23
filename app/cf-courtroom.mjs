// Worker entry of the courtroom test site (wrangler.courtroom.jsonc). Static files are served by Cloudflare from the build output;
// everything else goes to the OpenNext worker. Kept out of search engines.
import openNext from './.open-next/worker.js';

export * from './.open-next/worker.js';

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    if (url.pathname === '/robots.txt') return new Response('User-agent: *\nDisallow: /\n', { headers: { 'content-type': 'text/plain' } });
    if (url.pathname === '/') return Response.redirect(`${url.origin}/courtroom`, 302);
    const res = await openNext.fetch(request, env, ctx);
    const out = new Response(res.body, res);
    out.headers.set('x-robots-tag', 'noindex, nofollow');
    return out;
  },
};
