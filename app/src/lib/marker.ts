// Marks the names of the knowledge graph in any text of the record: people, places,
// organisations, documents, events and witnesses, in every spelling the archive knows (the
// names table), so the opening speech, the Judgment and every session read with their links.
// Testimony rows carry curated marks of their own; this is for text that has none.
import { fold } from '@/lib/fold';
import type { D1 } from '@/lib/trial-db';

export type Mark = [number, number, string];
type Matcher = { byFirst: Map<string, string[][]>; target: Map<string, string>; he: boolean };
const cache: Partial<Record<'en' | 'he', Promise<Matcher | null>>> = {};

const HEB = /[\u0590-\u05FF]/;
// common words that are also names of records somewhere in the graph
const SKIP = new Set(['jews', 'jewish', 'german', 'germans', 'germany', 'court', 'state', 'police', 'army', 'camp', 'camps', 'ghetto', 'office', 'the court', 'israel', 'the accused', 'accused', 'witness', 'government', 'council', 'department', 'section', 'party', 'reich', 'east', 'west', 'europe', 'gestapo office']);

async function build(db: D1, lang: 'en' | 'he'): Promise<Matcher | null> {
  const { results } = await db
    .prepare("SELECT form, norm, target, weight FROM names WHERE kind IN ('person','place','organisation','event','document','witness') AND weight >= 250 AND length(norm) >= 3")
    .all<{ form: string; norm: string; target: string; weight: number }>();
  const target = new Map<string, string>();
  for (const r of results) {
    const he = HEB.test(r.norm);
    if ((lang === 'he') !== he) continue;
    if (SKIP.has(r.norm)) continue;
    const words = r.norm.split(' ');
    if (he) { if (words.length === 1 && r.norm.length < 6) continue; }
    else {
      if (!/^\p{Lu}/u.test(r.form)) continue; // names, not common words
      if (words.length === 1 && r.norm.length < 4) continue;
    }
    const prev = target.get(r.norm);
    if (!prev || r.target.startsWith('t:')) target.set(r.norm, r.target);
  }
  if (!target.size) return null;
  // by first word, longest first: the text is scanned word by word, not with one huge pattern
  const byFirst = new Map<string, string[][]>();
  for (const norm of target.keys()) {
    const w = norm.split(' ');
    byFirst.set(w[0], [...(byFirst.get(w[0]) || []), w]);
  }
  for (const list of byFirst.values()) list.sort((x, y) => y.length - x.length);
  return { byFirst, target, he: lang === 'he' };
}

export function matcher(db: D1, lang: 'en' | 'he') {
  return (cache[lang] ??= build(db, lang).catch(() => { delete cache[lang]; return null; }));
}

/** Marks in one text: [start, end, record id], each record once. A record id is e.g. place-berlin, or t:<witness>. */
export function markText(m: Matcher, text: string): Mark[] {
  const f = fold(text);
  const words: [string, number, number][] = [];
  for (const x of f.matchAll(/[\p{L}\p{N}]+/gu)) words.push([x[0], x.index!, x.index! + x[0].length]);
  const out: Mark[] = [];
  const used = new Set<string>();
  for (let k = 0; k < words.length; k++) {
    const cands = m.byFirst.get(words[k][0]);
    if (!cands) continue;
    for (const c of cands) {
      if (k + c.length > words.length) continue;
      let ok = true;
      for (let j = 1; j < c.length && ok; j++) ok = words[k + j][0] === c[j];
      if (!ok) continue;
      const a = words[k][1], b = words[k + c.length - 1][2];
      // English names are written with a capital; "life" is not the magazine Life
      if (!m.he && !/\p{Lu}/u.test(text.slice(a, b))) continue;
      const t = m.target.get(c.join(' '))!;
      const id = t.startsWith('e:') ? t.slice(2) : t;
      if (!used.has(id)) { used.add(id); out.push([a, b, id]); }
      k += c.length - 1;
      break;
    }
  }
  return out;
}
