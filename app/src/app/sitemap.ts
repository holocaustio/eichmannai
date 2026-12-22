import type { MetadataRoute } from 'next';
import { trialDb, getDoc } from '@/lib/trial-db';
import { witnesses, witnessPath, recordPath, LAST_SESSION, SESSION_ALIAS } from '@/lib/trial';

/** Every page: the guides, 110 testimonies, every session in both languages, and every record. */
export const dynamic = 'force-dynamic';
const SITE = process.env.NEXT_PUBLIC_SITE_URL || 'https://theeichmanntrial.org';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const u = (p: string) => `${SITE}${p}`;
  const out: MetadataRoute.Sitemap = ['/', '/witnesses', '/sessions', '/explore', '/courtroom', '/search', '/opening-statement', '/verdict', '/about', '/developers', '/contact', '/privacy', '/terms'].map((p) => ({ url: u(p), changeFrequency: 'monthly', priority: p === '/' ? 1 : 0.8 }));
  for (let n = 1; n <= LAST_SESSION; n++) {
    if (SESSION_ALIAS[n]) continue;
    out.push({ url: u(`/s/${n}`), changeFrequency: 'yearly', priority: 0.6, alternates: { languages: { en: u(`/s/${n}`), he: u(`/s/${n}?lang=he`) } } });
  }
  const db = trialDb();
  if (!db) return out;
  for (const w of await witnesses(db)) out.push({ url: u(witnessPath(w)), changeFrequency: 'monthly', priority: 0.9 });
  const ex = await getDoc<{ nodes: { id: string; type: string }[] }>(db, 'explore', true);
  for (const n of ex?.nodes || []) if (n.type !== 'WITNESS' && n.type !== 'SESSION') out.push({ url: u(recordPath(n.id)), changeFrequency: 'yearly', priority: 0.4 });
  return out;
}
