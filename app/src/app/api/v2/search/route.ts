// Full-text search over every turn of the trial, English and Hebrew (trigram FTS5 in D1).
// ?q=  ?lang=en|he  ?scope=testimony|all  ?witness=<id>  ?page=0
import { foldQuery, findTerms } from '@/lib/fold';
import { trialDb, json, noDb, witnessMap } from '@/lib/trial-db';

const PAGE = 25;
type Turn = { id: number; lang: string; session: number; i: number; speaker: string | null; witness: string | null; text: string; score: number };

export async function GET(req: Request) {
  const db = trialDb();
  if (!db) return noDb();
  const p = new URL(req.url).searchParams;
  const q = (p.get('q') || '').slice(0, 200);
  const nq = foldQuery(q);
  const lang = p.get('lang') === 'en' || p.get('lang') === 'he' ? p.get('lang') : null;
  const scope = p.get('scope') === 'testimony' ? 'testimony' : 'all';
  const witness = p.get('witness') && /^[a-z0-9-]+$/.test(p.get('witness')!) ? p.get('witness') : null;
  const page = Math.max(0, Math.min(40, Number(p.get('page')) || 0));
  const words = nq.split(' ').filter((w) => w.length >= 3);
  if (nq.length < 3 && !words.length) return json({ q, results: [], total: 0, note: 'Type at least three letters.' });

  const where: string[] = ['turns_fts MATCH ?1'];
  const args: unknown[] = [];
  if (lang) { where.push(`t.lang = ?${args.length + 2}`); args.push(lang); }
  if (scope === 'testimony') where.push('t.witness IS NOT NULL');
  if (witness) { where.push(`t.witness = ?${args.length + 2}`); args.push(witness); }
  const from = `FROM turns_fts JOIN turns t ON t.id = turns_fts.rowid / 100 WHERE ${where.join(' AND ')}`;

  // the exact phrase first; if it is rare, every word anywhere in the turn
  // a name the archive knows (Warsaw Ghetto / גטו ורשה) is also searched in the other language
  const hebrewQuery = /[\u0590-\u05ff]/.test(nq);
  let alsoAs: string[] = [];
  if (nq.length >= 3) {
    const hit = await db.prepare('SELECT target FROM names WHERE norm = ?1 ORDER BY weight DESC LIMIT 1').bind(nq).first<{ target: string }>();
    if (hit) {
      const { results: forms } = await db.prepare('SELECT DISTINCT norm FROM names WHERE target = ?1').bind(hit.target).all<{ norm: string }>();
      alsoAs = forms.map((f) => f.norm).filter((f) => f.length >= 3 && /[\u0590-\u05ff]/.test(f) !== hebrewQuery).slice(0, 4);
    }
  }
  const phrase = [nq, ...alsoAs].map((x) => `"${x.replace(/"/g, '')}"`).join(' OR ');
  const allWords = words.length > 1 ? words.map((w) => `"${w}"`).join(' AND ') : null;
  let expr = phrase;
  let mode = 'phrase';
  const count = async (e: string) =>
    (await db.prepare(`SELECT t.lang AS lang, t.witness AS witness, count(DISTINCT t.id) AS n ${from} GROUP BY t.lang, t.witness`).bind(e, ...args).all<{ lang: string; witness: string | null; n: number }>()).results;
  let groups = nq.length >= 3 ? await count(phrase) : [];
  if (allWords && groups.reduce((a, g) => a + g.n, 0) < 5) {
    expr = allWords;
    mode = 'words';
    groups = await count(allWords);
  }
  const total = groups.reduce((a, g) => a + g.n, 0);
  const { results } = await db
    .prepare(`SELECT t.id, t.lang, t.session, t.i, t.speaker, t.witness, t.text, bm25(turns_fts) AS score ${from} ORDER BY score LIMIT ${PAGE} OFFSET ${page * PAGE}`)
    .bind(expr, ...args)
    .all<Turn>();

  const names = await witnessMap(db);
  const terms = mode === 'phrase' ? [nq, ...alsoAs] : words;
  const seen = new Set<number>();
  const items = results.filter((r) => !seen.has(r.id) && seen.add(r.id)).map((r) => {
    const { text, marks } = snippet(r.text, terms);
    const w = r.witness ? names.get(r.witness) : null;
    const anchor = `s${r.session}-t${r.i}-${r.lang}`;
    const hl = encodeURIComponent(alsoAs.length && (r.lang === 'he') !== hebrewQuery ? alsoAs[0] : q);
    return {
      lang: r.lang, session: r.session, i: r.i, speaker: r.speaker,
      witness: r.witness, witnessName: w?.nameEn || null, witnessNameHe: w?.nameHe || null,
      text, marks,
      href: r.witness ? `/t/${r.witness}?hl=${hl}#${anchor}` : `/s/${r.session}?lang=${r.lang}&hl=${hl}#${anchor}`,
    };
  });

  const byWitness = new Map<string, number>();
  const byLang: Record<string, number> = { en: 0, he: 0 };
  let outside = 0;
  for (const g of groups) {
    byLang[g.lang] = (byLang[g.lang] || 0) + g.n;
    if (g.witness) byWitness.set(g.witness, (byWitness.get(g.witness) || 0) + g.n);
    else outside += g.n;
  }
  return json({
    q, mode, alsoAs: mode === 'phrase' ? alsoAs : [], total, page, pageSize: PAGE, byLang, outsideTestimony: outside,
    witnesses: [...byWitness.entries()].sort((a, b) => b[1] - a[1]).slice(0, 30).map(([id, n]) => ({ id, n, nameEn: names.get(id)?.nameEn || id, nameHe: names.get(id)?.nameHe || '' })),
    results: items,
  }, 60);
}

/** About 300 characters around the first hit, with every hit marked. */
function snippet(text: string, terms: string[]) {
  const hits = findTerms(text, terms);
  const first = hits[0]?.[0] ?? 0;
  let a = Math.max(0, first - 120);
  let b = Math.min(text.length, first + 220);
  if (a > 0) { const sp = text.indexOf(' ', a); if (sp > 0 && sp < first) a = sp + 1; }
  if (b < text.length) { const sp = text.lastIndexOf(' ', b); if (sp > first) b = sp; }
  const marks = hits.filter(([x, y]) => x >= a && y <= b).map(([x, y]) => [x - a, y - a] as [number, number]);
  return { text: (a > 0 ? '…' : '') + text.slice(a, b) + (b < text.length ? '…' : ''), marks: a > 0 ? marks.map(([x, y]) => [x + 1, y + 1]) : marks };
}
