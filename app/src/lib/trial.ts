// One reading layer over the trial database for everything that is not a page: the markdown
// pages for agents (/x.md), the MCP server (/mcp) and the documented API. Pages and agents read
// the same records, and every answer carries the link to the exact line it comes from.
import { foldQuery, findTerms } from '@/lib/fold';
import type { Said } from '@/lib/said';
import { getDoc, witnessMap, type D1, type WitnessInfo } from '@/lib/trial-db';
import DATES from '@/lib/session-dates.json';
import VIDEOS from '../../public/data/session-videos.json';
import OLD_IDS from '@/lib/old-id-map.json';

export const SITE_NAME = 'The Eichmann Trial';
export const LAST_SESSION = 121;

/** The site's own origin: from the request where there is one (staging answers as staging). */
export function originOf(req?: Request | null): string {
  if (req) {
    const u = new URL(req.url);
    const host = req.headers.get('x-forwarded-host') || u.host;
    const proto = req.headers.get('x-forwarded-proto') || u.protocol.replace(':', '');
    if (host && !host.startsWith('localhost')) return `${proto}://${host}`;
  }
  return process.env.NEXT_PUBLIC_SITE_URL || 'https://theeichmanntrial.org';
}

// ---- links: one place that knows the site's addresses

export const witnessPath = (w: { nameEn: string }) => `/witnesses/${encodeURIComponent(w.nameEn)}`;
export const sessionPath = (n: number, lang: 'en' | 'he' = 'en') => `/s/${n}${lang === 'he' ? '?lang=he' : ''}`;
export const recordPath = (id: string) => `/explore/${encodeURIComponent(id)}`;
export const anchor = (s: number, i: number, lang: string) => `s${s}-t${i}-${lang}`;
/** The exact line: inside its testimony when it belongs to one, otherwise in its session. */
export function linePath(s: number, i: number, lang: 'en' | 'he', witness?: { nameEn: string } | null) {
  return witness ? `${witnessPath(witness)}#${anchor(s, i, lang)}` : `/s/${s}?lang=${lang}#${anchor(s, i, lang)}`;
}

// ---- sessions

/** Session dates, from the Nizkor transcript headers (the court sat twice on many days). */
const DATE = DATES as Record<string, string>;
const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
/** Sessions whose record is held under another: the opening speech (6-8) and the Judgment (115-118). */
export const SESSION_ALIAS: Record<number, number> = { 7: 6, 8: 6, 116: 115, 117: 115, 118: 115 };

export function sessionInfo(n: number) {
  const d = DATE[String(n)] || null;
  const single = d && !d.includes('/') ? d : null;
  const videos = [...new Set(((VIDEOS as unknown as { sessions: Record<string, { videoId: string }[]> }).sessions[String(n)] || []).map((v) => v.videoId))];
  return {
    number: n,
    date: d ? (single || '1961-12-11 to 1961-12-12') : null,
    day: single ? DAYS[new Date(`${single}T12:00:00Z`).getUTCDay()] : null,
    note: n === 6 ? 'The arraignment, then the Attorney General’s opening speech (sessions 6 to 8).' : n >= 115 && n <= 118 ? 'The Judgment, read over sessions 115 to 118.' : n === 119 ? 'After the Judgment: an application for compensation.' : n === 120 ? 'Arguments on the sentence.' : n === 121 ? 'The sentence.' : null,
    heldUnder: SESSION_ALIAS[n] ?? null,
    videos: videos.map((id) => `https://www.youtube.com/watch?v=${id}`),
  };
}

export type Turn = { i: number; speaker: string | null; kind: string | null; witness: string | null; text: string };

export async function sessionTurns(db: D1, n: number, lang: 'en' | 'he', from = 0, to = 100000) {
  const s = SESSION_ALIAS[n] ?? n;
  const { results } = await db
    .prepare('SELECT i, speaker, kind, witness, text FROM turns WHERE session = ?1 AND lang = ?2 AND i >= ?3 AND i <= ?4 ORDER BY i')
    .bind(s, lang, from, to)
    .all<Turn>();
  return { session: s, turns: results };
}

export async function sessionWitnesses(db: D1, n: number) {
  const names = await witnessMap(db);
  return [...names.values()].filter((w) => w.sessions?.includes(SESSION_ALIAS[n] ?? n));
}

// ---- witnesses and testimonies

export async function witnesses(db: D1) {
  const list = (await getDoc<WitnessInfo[]>(db, 'witnesses', true)) || [];
  return list.slice().sort((a, b) => (a.sessions?.[0] ?? 999) - (b.sessions?.[0] ?? 999) || a.nameEn.localeCompare(b.nameEn));
}

/** A witness by id, by any spelling of the name (English or Hebrew), or by an old archive id. */
export async function findWitness(db: D1, q: string): Promise<WitnessInfo | null> {
  const names = await witnessMap(db);
  const raw = q.trim();
  if (names.has(raw)) return names.get(raw)!;
  const mapped = (OLD_IDS as Record<string, string>)[raw];
  if (mapped?.startsWith('witness:') && names.has(mapped.slice(8))) return names.get(mapped.slice(8))!;
  const hit = await db.prepare("SELECT target FROM names WHERE kind = 'witness' AND norm = ?1 ORDER BY weight DESC LIMIT 1").bind(foldQuery(raw)).first<{ target: string }>();
  if (hit?.target?.startsWith('t:')) return names.get(hit.target.slice(2)) || null;
  const like = await db.prepare("SELECT target FROM names WHERE kind = 'witness' AND norm LIKE ?1 ORDER BY weight DESC LIMIT 1").bind(`%${foldQuery(raw)}%`).first<{ target: string }>();
  return like?.target?.startsWith('t:') ? names.get(like.target.slice(2)) || null : null;
}

export type Side = { s: number; i: number; sp?: string; k?: string; text: string; page?: number };
export type Row = { en?: Side | null; he?: Side | null };
export type Card = {
  summaryEn?: string; roleInTrial?: string; witnessBackgroundEn?: string; topics?: string[];
  placesInOrder?: { place: string; kind: string; periodText?: string }[];
  eichmannConnection?: { kind: string; summaryEn?: string; evidenceQuote?: string; at?: { session: number; turn: number } };
  keyMoments?: { titleEn: string; evidenceQuote: string; at?: { session: number; turn: number } }[];
};
export type Testimony = {
  witnessId: string; nameEn: string; nameHe: string; role: string; entityId: string | null; sessions: number[];
  card?: Card; rowSessions?: number[];
  facts?: { subjectName: string; predicate: string; objectName?: string; literal?: string; said?: Said; evidence: { s: number; t: number; q: string } }[];
  events?: { titleEn: string; summaryEn?: string; dateText?: string; dateStart?: string; dateBasis?: string | null; said?: Said; placeName?: string; evidence: { s: number; t: number; q: string } }[];
  entities?: { id: string; nameEn: string; nameHe?: string; group: string; n: number }[];
};

export const testimony = (db: D1, id: string) => getDoc<Testimony>(db, `t:${id}`);
export const testimonyRows = async (db: D1, id: string, session: number) => (await getDoc<Row[]>(db, `t:${id}:${session}`)) || [];

// ---- records (people, places, organisations, documents, events)

export type RecordDoc = {
  id: string; group: string; type: string; nameEn: string; nameHe?: string; aliases?: string[]; summaries?: string[]; mentions: number;
  witnesses: { id: string; nameEn: string; n: number }[];
  evidence: { w: string; s: number; t: number; q: string }[];
  facts?: { dir: string; predicate: string; other?: string; otherName?: string; literal?: string | null; said?: Said; evidence: { w: string; s: number; t: number; q: string } }[];
  events?: { witness: string; titleEn: string; dateStart?: string; dateBasis?: string | null; said?: Said; evidence: { w: string; s: number; t: number; q: string } }[];
  together?: { id: string; nameEn: string; group: string; n: number; witnesses: number }[];
  witnessId?: string | null;
};

/** A record by its id or an old archive id; or, given a name, the best record of that name. */
export async function findRecord(db: D1, q: string): Promise<RecordDoc | null> {
  const raw = q.trim();
  const mapped = (OLD_IDS as Record<string, string>)[raw];
  const id = mapped?.startsWith('entity:') ? mapped.slice(7) : raw;
  if (/^[a-z]+-[\w-]+$/.test(id)) {
    const r = await getDoc<RecordDoc>(db, `r:${id}`);
    if (r) return r;
  }
  const hit = await db
    .prepare("SELECT target FROM names WHERE kind NOT IN ('witness','session') AND target LIKE 'e:%' AND norm = ?1 ORDER BY weight DESC LIMIT 1")
    .bind(foldQuery(raw))
    .first<{ target: string }>();
  return hit ? getDoc<RecordDoc>(db, `r:${hit.target.slice(2)}`) : null;
}

// ---- search (the same search the site's search page uses)

export type SearchHit = {
  lang: 'en' | 'he'; session: number; i: number; speaker: string | null;
  witness: string | null; witnessName: string | null; witnessNameHe: string | null;
  text: string; marks: [number, number][]; href: string;
};

export async function searchTrial(db: D1, o: { q: string; lang?: string | null; witness?: string | null; scope?: string | null; page?: number; pageSize?: number }) {
  const PAGE = Math.max(1, Math.min(50, o.pageSize || 25));
  const q = (o.q || '').slice(0, 200);
  const nq = foldQuery(q);
  const lang = o.lang === 'en' || o.lang === 'he' ? o.lang : null;
  const scope = o.scope === 'testimony' ? 'testimony' : 'all';
  const witness = o.witness && /^[a-z0-9-]+$/.test(o.witness) ? o.witness : null;
  const page = Math.max(0, Math.min(40, Number(o.page) || 0));
  const words = nq.split(' ').filter((w) => w.length >= 3);
  if (nq.length < 3 && !words.length) return { q, mode: 'none', alsoAs: [] as string[], total: 0, page, pageSize: PAGE, byLang: { en: 0, he: 0 }, outsideTestimony: 0, witnesses: [], results: [] as SearchHit[], note: 'Type at least three letters.' };

  const where: string[] = ['turns_fts MATCH ?1'];
  const args: unknown[] = [];
  if (lang) { where.push(`t.lang = ?${args.length + 2}`); args.push(lang); }
  if (scope === 'testimony') where.push('t.witness IS NOT NULL');
  if (witness) { where.push(`t.witness = ?${args.length + 2}`); args.push(witness); }
  const from = `FROM turns_fts JOIN turns t ON t.id = turns_fts.rowid / 100 WHERE ${where.join(' AND ')}`;

  // the exact phrase first; if it is rare, every word anywhere in the turn.
  // a name the archive knows (Warsaw Ghetto / גטו ורשה) is also searched in the other language
  const hebrewQuery = /[֐-׿]/.test(nq);
  let alsoAs: string[] = [];
  if (nq.length >= 3) {
    const hit = await db.prepare('SELECT target FROM names WHERE norm = ?1 ORDER BY weight DESC LIMIT 1').bind(nq).first<{ target: string }>();
    if (hit) {
      const { results: forms } = await db.prepare('SELECT DISTINCT norm FROM names WHERE target = ?1').bind(hit.target).all<{ norm: string }>();
      alsoAs = forms.map((f) => f.norm).filter((f) => f.length >= 3 && /[֐-׿]/.test(f) !== hebrewQuery).slice(0, 4);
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
    .all<{ id: number; lang: 'en' | 'he'; session: number; i: number; speaker: string | null; witness: string | null; text: string }>();

  const names = await witnessMap(db);
  const terms = mode === 'phrase' ? [nq, ...alsoAs] : words;
  const seen = new Set<number>();
  const items: SearchHit[] = results.filter((r) => !seen.has(r.id) && seen.add(r.id)).map((r) => {
    const { text, marks } = snippet(r.text, terms);
    const w = r.witness ? names.get(r.witness) : null;
    const hl = encodeURIComponent(alsoAs.length && (r.lang === 'he') !== hebrewQuery ? alsoAs[0] : q);
    const a = anchor(r.session, r.i, r.lang);
    return {
      lang: r.lang, session: r.session, i: r.i, speaker: r.speaker,
      witness: r.witness, witnessName: w?.nameEn || null, witnessNameHe: w?.nameHe || null,
      text, marks,
      href: r.witness ? `/t/${r.witness}?hl=${hl}#${a}` : `/s/${r.session}?lang=${r.lang}&hl=${hl}#${a}`,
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
  return {
    q, mode, alsoAs: mode === 'phrase' ? alsoAs : [], total, page, pageSize: PAGE, byLang, outsideTestimony: outside,
    witnesses: [...byWitness.entries()].sort((a, b) => b[1] - a[1]).slice(0, 30).map(([id, n]) => ({ id, n, nameEn: names.get(id)?.nameEn || id, nameHe: names.get(id)?.nameHe || '' })),
    results: items,
  };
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
  return { text: (a > 0 ? '…' : '') + text.slice(a, b) + (b < text.length ? '…' : ''), marks: a > 0 ? marks.map(([x, y]) => [x + 1, y + 1] as [number, number]) : marks };
}

/** Autocomplete over every name form: witnesses, records and sessions, English or Hebrew. */
export async function lookupNames(db: D1, q: string, limit = 10) {
  type R = { target: string; kind: string; label: string; label_he: string | null; sub: string | null; form: string; norm: string; weight: number };
  const nq = foldQuery(q).slice(0, 80);
  if (nq.length < 2) return [];
  const sql = 'SELECT target, kind, label, label_he, sub, form, norm, weight FROM names';
  let rows = (await db.prepare(`${sql} WHERE norm >= ?1 AND norm < ?2 ORDER BY weight DESC LIMIT 200`).bind(nq, nq + '￿').all<R>()).results;
  if (nq.length >= 3) {
    rows = rows.concat((await db.prepare(`${sql} WHERE id IN (SELECT rowid FROM names_fts WHERE names_fts MATCH ?1) ORDER BY weight DESC LIMIT 300`).bind(`"${nq.replace(/"/g, '')}"`).all<R>()).results);
  }
  const best = new Map<string, { row: R; score: number }>();
  for (const r of rows) {
    const cls = r.norm.startsWith(nq) ? 3 : (' ' + r.norm).includes(' ' + nq) ? 2 : 1;
    const score = cls * 10_000_000 + r.weight - Math.min(r.norm.length, 99);
    const prev = best.get(r.target);
    if (!prev || score > prev.score) best.set(r.target, { row: r, score });
  }
  return [...best.values()].sort((a, b) => b.score - a.score).slice(0, limit).map(({ row }) => ({
    kind: row.kind, id: row.target.slice(2), label: row.label, labelHe: row.label_he, sub: row.sub,
    matched: row.form !== row.label && row.form !== row.label_he ? row.form : null,
  }));
}
