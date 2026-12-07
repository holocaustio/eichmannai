// Full-text search over every turn of the trial, English and Hebrew (trigram FTS5 in D1).
// ?q=  ?lang=en|he  ?scope=testimony|all  ?witness=<id>  ?page=0
import { trialDb, json, noDb, problem } from '@/lib/trial-db';
import { searchTrial } from '@/lib/trial';

export async function GET(req: Request) {
  const db = trialDb();
  if (!db) return noDb();
  const p = new URL(req.url).searchParams;
  if (!p.has('q')) return problem(400, 'missing_query', 'The q parameter is required.', 'Add ?q=<words>, e.g. /api/v2/search?q=Anton%20Schmid');
  const page = p.get('page');
  if (page && !/^\d{1,2}$/.test(page)) return problem(400, 'bad_page', 'page must be a whole number from 0 to 40.', 'Use the page value from the previous response plus one.');
  if (p.get('lang') && !['en', 'he'].includes(p.get('lang')!)) return problem(400, 'bad_lang', 'lang must be en or he.', 'Omit lang to search both languages.');
  const r = await searchTrial(db, { q: p.get('q') || '', lang: p.get('lang'), scope: p.get('scope'), witness: p.get('witness'), page: Number(p.get('page')) || 0 });
  return json(r, r.mode === 'none' ? 0 : 60);
}
