// Full-text search over every turn of the trial, English and Hebrew (trigram FTS5 in D1).
// ?q=  ?lang=en|he  ?scope=testimony|all  ?witness=<id>  ?page=0
import { trialDb, json, noDb } from '@/lib/trial-db';
import { searchTrial } from '@/lib/trial';

export async function GET(req: Request) {
  const db = trialDb();
  if (!db) return noDb();
  const p = new URL(req.url).searchParams;
  const r = await searchTrial(db, { q: p.get('q') || '', lang: p.get('lang'), scope: p.get('scope'), witness: p.get('witness'), page: Number(p.get('page')) || 0 });
  return json(r, r.mode === 'none' ? 0 : 60);
}
