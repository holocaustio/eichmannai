// Passages for Ask: the turns of the record most likely to answer a question in plain words.
// A witness named in the question narrows the search to their testimony; the remaining
// keywords are searched together, then with one word left out at a time, until enough is found.
import { trialDb, json, noDb, problem } from '@/lib/trial-db';
import { findWitness, searchTrial, type SearchHit } from '@/lib/trial';

const STOP = new Set('the and for are was were did does that this with what when where who whom why how have has had from into about which their there they them then than his her him she you your our out not but can could would should will shall any all its it\'s also been being said tell told say says more most some such very just only like over under after before during while upon onto been one two first last time ever'.split(' '));
const KEEP = new Set(['first', 'last']);

export async function GET(req: Request) {
  const db = trialDb();
  if (!db) return noDb();
  const q = (new URL(req.url).searchParams.get('q') || '').slice(0, 300).trim();
  if (q.length < 3) return problem(400, 'missing_query', 'Ask a question of at least three letters.', 'Add ?q=<question>');

  const words = q.replace(/[’']s\b/g, '').split(/[^\p{L}\p{N}]+/u).filter((w) => w.length >= 3);
  let witness: string | null = null, witnessName: string | null = null;
  const rest: string[] = [];
  for (const w of words) {
    const lw = w.toLowerCase();
    if (STOP.has(lw) && !KEEP.has(lw)) continue;
    if (!witness && lw !== 'eichmann' && /^\p{Lu}/u.test(w)) {
      const f = await findWitness(db, w).catch(() => null);
      if (f && f.id !== 'adolf-eichmann') { witness = f.id; witnessName = f.nameEn; continue; }
    }
    rest.push(w);
  }

  const seen = new Map<string, SearchHit>();
  const add = (hits: SearchHit[]) => { for (const h of hits) { const k = `${h.lang}:${h.session}:${h.i}`; if (!seen.has(k)) seen.set(k, h); } };
  const run = async (terms: string[]) => {
    if (!terms.length && !witness) return 0;
    const r = await searchTrial(db, { q: terms.join(' ') || (witnessName ?? ''), witness, lang: 'en', pageSize: 25 });
    add(r.results);
    return r.total;
  };
  const core = rest.filter((w) => !KEEP.has(w.toLowerCase()));
  const total = await run(rest);
  if (total < 6 && rest.length > 1) for (let k = 0; k < rest.length && seen.size < 30; k++) await run(rest.filter((_, j) => j !== k));
  if (seen.size < 6 && core.length > 1) for (const w of core) { if (seen.size >= 30) break; await run([w]); }

  // each hit with the few turns before it (who is speaking to whom, the question asked), so the
  // answer can quote and attribute correctly; overlapping windows are merged
  const hits = [...seen.values()].slice(0, 20);
  const passages: string[] = [];
  const done = new Set<string>();
  let size = 0;
  for (const h of hits) {
    const { results } = await db
      .prepare('SELECT i, speaker, text FROM turns WHERE session = ?1 AND lang = ?2 AND i >= ?3 AND i <= ?4 ORDER BY i')
      .bind(h.session, h.lang, h.i - 4, h.i + 1)
      .all<{ i: number; speaker: string | null; text: string }>();
    const lines = results.filter((t) => !done.has(`${h.session}:${t.i}`)).map((t) => {
      done.add(`${h.session}:${t.i}`);
      return `[${h.session}:${t.i}] ${t.speaker ? `${t.speaker}: ` : ''}${t.text.replace(/\s+/g, ' ').slice(0, 1200)}`;
    });
    if (!lines.length) continue;
    const block = `${h.witnessName ? `From ${h.witnessName}'s testimony` : 'From the court record'}, session ${h.session}:\n${lines.join('\n')}`;
    size += block.length;
    if (size > 60000) break;
    passages.push(block);
  }
  return json({ q, witness: witnessName, keywords: rest, count: passages.length, context: passages.join('\n\n') });
}
