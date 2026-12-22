// Autocomplete: witnesses, people, places, organisations, documents, named events and
// sessions, by any spelling (English or Hebrew), as you type.
import { foldQuery } from '@/lib/fold';
import { trialDb, json, noDb, problem } from '@/lib/trial-db';

type Row = { target: string; kind: string; label: string; label_he: string | null; sub: string | null; form: string; norm: string; weight: number };

export async function GET(req: Request) {
  const db = trialDb();
  if (!db) return noDb();
  const sp = new URL(req.url).searchParams;
  if (!sp.has('q')) return problem(400, 'missing_query', 'The q parameter is required.', 'Add ?q=<name>, e.g. /api/v2/suggest?q=Kovner');
  const q = sp.get('q') || '';
  const nq = foldQuery(q).slice(0, 80).trim();
  if (nq.length < 2) return json({ q, items: [] });

  const sql = 'SELECT target, kind, label, label_he, sub, form, norm, weight FROM names';
  const prefix = await db.prepare(`${sql} WHERE norm >= ?1 AND norm < ?2 ORDER BY weight DESC LIMIT 200`).bind(nq, nq + '￿').all<Row>();
  let rows = prefix.results;
  if (nq.length >= 3) {
    const inner = await db
      .prepare(`${sql} WHERE id IN (SELECT rowid FROM names_fts WHERE names_fts MATCH ?1) ORDER BY weight DESC LIMIT 300`)
      .bind(`"${nq.replace(/"/g, '')}"`)
      .all<Row>();
    rows = rows.concat(inner.results);
  }

  // rank: starts with the query, then a word starts with it, then anywhere; then weight
  const best = new Map<string, { row: Row; score: number; sub: string | null }>();
  for (const r of rows) {
    const cls = r.norm.startsWith(nq) ? 3 : (' ' + r.norm).includes(' ' + nq) ? 2 : 1;
    const score = cls * 10_000_000 + r.weight - Math.min(r.norm.length, 99);
    const prev = best.get(r.target);
    if (!prev || score > prev.score) best.set(r.target, { row: r, score, sub: r.sub || prev?.sub || null });
    else if (!prev.sub && r.sub) prev.sub = r.sub;
  }
  const items = [...best.values()]
    .sort((a, b) => b.score - a.score)
    .slice(0, 10)
    .map(({ row, sub }) => ({
      href: hrefFor(row.target),
      kind: row.kind,
      label: row.label,
      labelHe: row.label_he,
      sub,
      matched: row.form !== row.label && row.form !== row.label_he ? row.form : null,
    }));
  return json({ q, items }, 60);
}

function hrefFor(target: string) {
  const [kind, id] = [target.slice(0, 1), target.slice(2)];
  if (kind === 't') return `/t/${id}`;
  if (kind === 's') return `/s/${id}`;
  return `/explore/${id}`;
}
