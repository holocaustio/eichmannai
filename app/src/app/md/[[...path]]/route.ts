// Markdown versions of the site's pages, for agents. Reached through src/proxy.ts: a page
// address with .md added (/witnesses/Abba%20Kowner.md) or a request that asks for
// Accept: text/markdown is rewritten here.
import { trialDb } from '@/lib/trial-db';
import { originOf } from '@/lib/trial';
import { md as page, indexMd, witnessesMd, testimonyMd, sessionMd, recordMd, exploreMd, searchMd, agentsMd, sessionsMd } from '@/lib/agent-md';

const notFound = (o: string, what: string) => page(`# Not found\n\n${what} is not in the archive (HTTP 404). Start at the map of the site, ${o}/llms.txt, see every page in ${o}/sitemap.xml, or search the whole record: ${o}/search.md?q=<words>. For the API and MCP server: ${o}/developers.md`, 404);

export async function GET(req: Request, ctx: { params: Promise<{ path?: string[] }> }) {
  const o = originOf(req);
  const db = trialDb();
  const { path = [] } = await ctx.params;
  const parts = path.map((p) => decodeURIComponent(p));
  if (!db) return page(await agentsMd(null, o));
  const p = new URL(req.url).searchParams;
  const lang = p.get('lang') === 'he' ? 'he' : p.get('lang') === 'both' ? 'both' : 'en';
  const [a, b] = parts;
  const canonical = `${o}/${parts.map(encodeURIComponent).join('/')}`.replace(/\/index$/, '/');
  const md = (t: string) => page(t, 200, canonical);
  if (a === '__missing__') return notFound(o, `/${parts.slice(1).join('/')}`);
  if (a === 'developers') return md(await agentsMd(db, o));
  if (a === 'contact') return md(`# Contact the archive\n\nThe Eichmann Trial digital archive is a volunteer project of Holocaust IO. To report a mistake in a transcript, a line match or a record, give the page address and the line address [session:turn]; the email address for corrections is at the foot of every page of ${o}. Code: https://github.com/holocaustio. API and MCP: ${o}/developers.md`);
  if (a === 'pricing') return md(`# Pricing: free\n\nEverything in this archive is free: the site, the REST API, the MCP server, the WebMCP tools and the markdown pages. No key, no account, no paid tier. Please keep to a few requests a second and cache what you read. Start: ${o}/developers.md`);
  if (a === 'privacy') return md(`# Privacy notice\n\nNo accounts, no advertising, no tracking cookies set by the site. Cloudflare hosts the site and keeps request logs for a limited time. Questions to the AI Guide, with the page text, are sent to OpenAI to write the answer and are not stored by us. Embedded videos load from YouTube. Full notice: ${o}/privacy`);
  if (!a || a === 'index') return md(await indexMd(db, o));
  if (a === 'sessions') return md(await sessionsMd(db, o));
  if (a === 'witnesses' && !b) return md(await witnessesMd(db, o));
  if ((a === 'witnesses' || a === 't') && b) return (await testimonyMd(db, o, b, lang).then((t) => t && md(t))) || notFound(o, `The witness "${b}"`);
  if (a === 's' && b) return (await sessionMd(db, o, Number(b), lang === 'he' ? 'he' : 'en').then((t) => t && md(t))) || notFound(o, `Session ${b}`);
  if (a === 'opening-statement') return md((await sessionMd(db, o, 6, lang === 'he' ? 'he' : 'en'))!);
  if (a === 'verdict') return md((await sessionMd(db, o, 115, 'en'))!);
  if ((a === 'explore' || a === 'e') && b) return (await recordMd(db, o, b).then((t) => t && md(t))) || notFound(o, `The record "${b}"`);
  if (a === 'explore') return md(await exploreMd(db, o));
  if (a === 'search') return md(await searchMd(db, o, p));
  if (a === 'about') return md(await indexMd(db, o));
  return notFound(o, `/${parts.join('/')}`);
}
