// Worker entry of the courtroom test site (wrangler.courtroom.jsonc): the site as in cf-worker.mjs, opening on the courtroom.
import site from './cf-worker.mjs';

export * from './.open-next/worker.js';

const worker = {
  fetch(request, env, ctx) {
    const { origin, pathname } = new URL(request.url);
    return pathname === '/' ? Response.redirect(`${origin}/courtroom`, 302) : site.fetch(request, env, ctx);
  },
};
export default worker;
