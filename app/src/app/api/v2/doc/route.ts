// Reader and record documents: ?key=t:<witness> | t:<witness>:<session> | r:<entity> | witnesses | paths | manifest
// and a session's transcript: ?session=<n>&lang=en|he
import { trialDb, json, noDb, problem } from '@/lib/trial-db';
import { matcher, markText } from '@/lib/marker';

const KEY = /^(t:[a-z0-9-]+(:\d{1,3})?|r:[\w@.\-]+|witnesses|paths|manifest|explore)$/;

export async function GET(req: Request) {
  const db = trialDb();
  if (!db) return noDb();
  const p = new URL(req.url).searchParams;
  const session = p.get('session');
  if (session) {
    const s = Number(session);
    const lang = p.get('lang') === 'he' ? 'he' : 'en';
    if (!Number.isInteger(s) || s < 1 || s > 200) return problem(400, 'bad_session', 'session must be a number from 1 to 121.', 'Example: /api/v2/doc?session=6&lang=en');
    const { results } = await db
      .prepare('SELECT i, speaker, kind, witness, text FROM turns WHERE session = ? AND lang = ? ORDER BY i')
      .bind(s, lang)
      .all<{ i: number; speaker: string | null; kind: string | null; witness: string | null; text: string }>();
    // with marks=1, each turn also carries the names it mentions, as links into the graph
    if (p.get('marks') === '1') {
      const m = await matcher(db, lang);
      if (m) return json({ session: s, lang, turns: results.map((t) => ({ ...t, marks: markText(m, t.text) })) }, 3600);
    }
    return json({ session: s, lang, turns: results }, 3600);
  }
  const key = p.get('key') || '';
  if (!key) return problem(400, 'missing_key', 'Give key=<document> or session=<n>.', 'Examples: key=witnesses, key=t:abba-kowner, key=r:place-vilna, session=6');
  if (!KEY.test(key)) return problem(400, 'bad_key', `"${key.slice(0, 80)}" is not a document key.`, 'Keys look like t:<witness id>, t:<witness id>:<session>, r:<record id>, witnesses, paths, manifest, explore.');
  // the stored parts are the document's JSON text: joined, not parsed again
  const { results } = await db.prepare('SELECT json FROM docs WHERE key = ? ORDER BY part').bind(key).all<{ json: string }>();
  if (!results.length) return problem(404, 'not_found', `No document with key ${key}.`, 'Find ids with /api/v2/suggest?q=<name>.');
  return new Response(results.map((r) => r.json).join(''), { headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'public, max-age=3600' } });
}
