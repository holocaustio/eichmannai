// Reader and record documents: ?key=t:<witness> | t:<witness>:<session> | r:<entity> | witnesses | paths | manifest
// and a session's transcript: ?session=<n>&lang=en|he
import { trialDb, json, noDb } from '@/lib/trial-db';

const KEY = /^(t:[a-z0-9-]+(:\d{1,3})?|r:[\w@.\-]+|witnesses|paths|manifest|explore)$/;

export async function GET(req: Request) {
  const db = trialDb();
  if (!db) return noDb();
  const p = new URL(req.url).searchParams;
  const session = p.get('session');
  if (session) {
    const s = Number(session);
    const lang = p.get('lang') === 'he' ? 'he' : 'en';
    if (!Number.isInteger(s) || s < 1 || s > 200) return json({ error: 'bad session' });
    const { results } = await db
      .prepare('SELECT i, speaker, kind, witness, text FROM turns WHERE session = ? AND lang = ? ORDER BY i')
      .bind(s, lang)
      .all<{ i: number; speaker: string | null; kind: string | null; witness: string | null; text: string }>();
    return json({ session: s, lang, turns: results }, 3600);
  }
  const key = p.get('key') || '';
  if (!KEY.test(key)) return json({ error: 'bad key' });
  // the stored parts are the document's JSON text: joined, not parsed again
  const { results } = await db.prepare('SELECT json FROM docs WHERE key = ? ORDER BY part').bind(key).all<{ json: string }>();
  if (!results.length) return new Response(JSON.stringify({ error: 'not found' }), { status: 404, headers: { 'content-type': 'application/json' } });
  return new Response(results.map((r) => r.json).join(''), { headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'public, max-age=3600' } });
}
