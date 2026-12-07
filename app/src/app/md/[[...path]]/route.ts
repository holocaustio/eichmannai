// Markdown versions of the site's pages, for agents. Reached through src/proxy.ts: a page
// address with .md added (/witnesses/Abba%20Kowner.md) or a request that asks for
// Accept: text/markdown is rewritten here.
import { trialDb } from '@/lib/trial-db';
import { originOf } from '@/lib/trial';
import { md, indexMd, witnessesMd, testimonyMd, sessionMd, recordMd, exploreMd, searchMd, agentsMd } from '@/lib/agent-md';

const notFound = (o: string, what: string) => md(`# Not found\n\n${what} is not in the archive. Start at ${o}/llms.txt or search: ${o}/search.md?q=<words>`, 404);

export async function GET(req: Request, ctx: { params: Promise<{ path?: string[] }> }) {
  const o = originOf(req);
  const db = trialDb();
  const { path = [] } = await ctx.params;
  const parts = path.map((p) => decodeURIComponent(p));
  if (!db) return md(await agentsMd(null, o));
  const p = new URL(req.url).searchParams;
  const lang = p.get('lang') === 'he' ? 'he' : p.get('lang') === 'both' ? 'both' : 'en';
  const [a, b] = parts;
  if (!a || a === 'index') return md(await indexMd(db, o));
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
