// The running order of the trial and the words that go with it. The order comes from /data/courtroom/programme.json (built by
// pipeline/courtroom/programme.py); the words come live from the trial database, one session at a time, never from this file.
import { PEOPLE } from '../engine/cast';

export type Lang = 'en' | 'he';
export type Mode = 'moments' | 'full';
/** a line and how far into it, 0 to 1 */
export type Place = [number, number];
export type Part = { s: number; en: [number, number]; he?: [number, number]; hs?: number; hf?: [number, number] };
export type Stop = { t: string; s: number; i: number; a: number; b: number; q?: string; h?: Place };
/** YouTube id, seconds, session, is the start fixed by quoted words, places in English and in Hebrew, evenly spaced in time from the first second to the last */
export type Tape = [string, number, number, 0 | 1, Place[], Place[]];
export type Scene = {
  id: string; act: string; title: string; note: string; parts: Part[]; stops: Stop[]; tapes: Tape[];
  he?: string; who?: string; photo?: string | null; woman?: boolean; topics?: string[];
};
export type Programme = { acts: { id: string; title: string; note: string }[]; scenes: Scene[]; readers: [number, number, string][]; dates: Record<string, string | null>; lines: Record<string, [number, number, number][]> };
export type Mark = [number, number, string, string?];
export type Turn = { i: number; speaker: string | null; kind: string | null; witness: string | null; text: string; marks?: Mark[] };
/** a session in one language; off[k] is where turn k starts when the whole session is one string */
export type Doc = { s: number; lang: Lang; turns: Turn[]; off: number[]; end: number; who: Voice[] };
/** who speaks a turn: a figure in the room, 'witness', or nobody (a heading or a note of the court's) */
export type Voice = { fig: string | null; name: string; note?: boolean };
/** what is on screen at one time */
export type Cue = { i: number; s: number; at: number; len: number; text: string; voice: Voice; turn: Turn; from: number; total: number };
/** a stretch played without a break: a moment, or a whole part */
export type Run = { part: number; stop: number | null; title: string; weight: number };

const NAMES = new Map(PEOPLE.map((p) => [p.id, p.name]));
const WHO: [RegExp, string][] = [
  [/^(witness|העדה?)(\s|$)/i, 'witness'],
  [/pres\w* ?judge|landau|אב בית ה?דין|לנדוי/i, 'landau'], [/halev|השופט ה?לוי|הלוי/i, 'halevi'], [/raveh|השופט רוה|רווה/i, 'raveh'],
  [/att\w+ gen|hausner|היו?עץ המשפטי|האוזנר/i, 'hausner'], [/bach\b|מר בך|גבריאל בך/i, 'bach'], [/bar.?or\b|בר.אור/i, 'baror'], [/robinson|רובינסון/i, 'robinson'],
  [/servat|סר(בצ|ווא?צ)יוס/i, 'servatius'], [/wechtenbr|וכטנברוך/i, 'wechtenbruch'], [/^the accused|^accu|^acuu?sed|eichmann|^הנאשם|אייכמן/i, 'eichmann'], [/interpret|translat|מתורגמ/i, 'interpreter1'], [/clerk of the court|bodenheimer|המזכיר|בודנהיימר/i, 'clerk1'],
];
export const figureOf = (speaker: string) => WHO.find(([re]) => re.test(speaker.trim()))?.[1] ?? null;
const JUDGES = new Set(['landau', 'halevi', 'raveh']);
export const isJudge = (id: string | null) => !!id && JUDGES.has(id);

/** who says each turn. Questions and answers carry no name in the record: the question belongs to whoever was last named */
function voices(s: number, lang: Lang, turns: Turn[], readers: Programme['readers']): Voice[] {
  let last: Voice = { fig: null, name: '' };
  const court: Voice = { fig: 'bench', name: lang === 'he' ? 'בית המשפט' : 'The court' };
  return turns.map((t) => {
    if (t.kind === 'HEADING') return { fig: null, name: '', note: true };
    if (s === 6 && t.kind === 'TEXT') return { fig: 'hausner', name: NAMES.get('hausner')! };
    if (s === 115) { const r = readers.find(([a, b]) => t.i >= a && t.i <= b); return r ? { fig: r[2], name: NAMES.get(r[2])! } : court; }
    if (t.kind === 'STAGE') {
      const who = t.text.length > 160 ? figureOf(/^\s*\[([^\]]{3,60})/.exec(t.text)?.[1] ?? '') : null;
      return who ? (last = { fig: who, name: NAMES.get(who) ?? '' }) : { fig: null, name: '', note: true };
    }
    if (t.kind === 'A') return t.witness === 'adolf-eichmann' ? { fig: 'eichmann', name: NAMES.get('eichmann')! } : { fig: 'witness', name: '' };
    if (t.speaker && t.kind !== 'Q') {
      const fig = figureOf(t.speaker), v = { fig, name: (fig && fig !== 'witness' && fig !== 'clerk1' && NAMES.get(fig)) || (fig === 'witness' ? '' : fig === 'clerk1' ? t.speaker : t.speaker.replace(/[^\p{L}\p{P}\s]|ẅ/gu, '')) };
      if (fig !== 'witness' && fig !== 'eichmann' && fig !== 'interpreter1') last = v;
      return v;
    }
    return last;
  });
}

/** cuts a long speech into pieces short enough to read at a glance, at the end of sentences where it can */
export function pieces(text: string, max = 230): [number, number][] {
  const out: [number, number][] = []; let from = 0;
  const cut = (to: number) => { if (text.slice(from, to).trim()) out.push([from, to]); from = to; };
  while (from < text.length) {
    const line = text.indexOf('\n', from), stop = line >= 0 ? line + 1 : text.length;
    if (stop - from <= max) { cut(stop); continue; }
    const w = text.slice(from, from + max); let at = 0;
    for (const m of w.matchAll(/[.!?…]["”’')\]]*\s+/g)) { const to = m.index + m[0].length; if (!/(?:\b(?:Dr|Mr|Mrs|Nos?|St|Prof|Gen|Col|Lt|Capt|vol|pp?|cf|Art|Sec|[A-Z])|[א-ת]['׳])\.\s*$/.test(w.slice(0, m.index + 1))) at = to; }
    if (at < 60) for (const m of w.matchAll(/[,;:–—]\s+/g)) at = m.index + m[0].length;
    if (at < 60) at = w.lastIndexOf(' ') + 1 || max;
    cut(from + at);
  }
  return out;
}

export class Script {
  private docs = new Map<string, Promise<Doc>>();
  constructor(readonly prog: Programme) {}
  static load() { return fetch('/data/courtroom/programme.json?v=1').then((r) => { if (!r.ok) throw new Error('programme ' + r.status); return r.json(); }).then((p: Programme) => new Script(p)); }

  doc(s: number, lang: Lang): Promise<Doc> {
    const k = lang + s; let d = this.docs.get(k);
    if (!d) {
      d = fetch(`/api/v2/doc?session=${s}&lang=${lang}&marks=1`).then((r) => { if (!r.ok) throw new Error('session ' + r.status); return r.json(); }).then(({ turns }: { turns: Turn[] }) => {
        // the English text came through e-mail and kept its quoting marks; a space of the same width keeps every position
        const off: number[] = []; let end = 0; for (const t of turns) { t.text = t.text.replace(/(^|\s)>(?=\s|$)/g, '$1 '); off.push(end); end += t.text.length + 1; }
        return { s, lang, turns, off, end, who: voices(s, lang, turns, this.prog.readers) };
      });
      d.catch(() => this.docs.delete(k)); this.docs.set(k, d);
    }
    return d;
  }
  /** the session a part is printed under: the Hebrew judgment stands inside session 114 */
  docOf(p: Part, lang: Lang) { return this.doc(lang === 'he' ? p.hs ?? p.s : p.s, lang); }
  static at(d: Doc, [i, f]: Place) { let k = d.turns.findIndex((t) => t.i >= i); if (k < 0) k = d.turns.length - 1; return d.off[k] + (d.turns[k].i === i ? f * d.turns[k].text.length : 0); }
  static bounds(p: Part, d: Doc): [number, number] {
    const [a, b] = (d.lang === 'he' ? p.he : p.en) ?? p.en; const f = d.lang === 'he' ? p.hf : undefined; const y = Script.at(d, [b, f?.[1] ?? 0.9999]);
    return [Script.at(d, [a, f?.[0] ?? 0]), y + 1];
  }

  runs(sc: Scene, mode: Mode): Run[] {
    const size = (p: Part) => p.en[1] - p.en[0] + 1, all = sc.parts.reduce((n, p) => n + size(p), 0);
    if (mode === 'full' || !sc.stops.length || all < 24) return sc.parts.map((p, k) => ({ part: k, stop: null, title: sc.parts.length > 1 ? `Session ${p.s}` : sc.title, weight: size(p) }));
    return sc.stops.map((m, k) => ({ part: Math.max(0, sc.parts.findIndex((p) => p.s === m.s && m.i >= p.en[0] && m.i <= p.en[1])), stop: k, title: m.t, weight: 1 }));
  }

  /** the pieces of one run, ready to play */
  async cues(sc: Scene, r: Run, lang: Lang): Promise<Cue[]> {
    const p = sc.parts[r.part], d = await this.docOf(p, lang); let [x, y] = Script.bounds(p, d); const all = [x, y];
    if (r.stop !== null) {
      const m = sc.stops[r.stop], next = sc.stops.slice(r.stop + 1).find((n) => n.s === m.s && Script.start(d, n) > Script.start(d, m) + 200);
      x = Math.max(x, Script.start(d, m)); y = Math.min(y, x + (sc.act === 'witnesses' ? 1100 : 1500), next ? Script.start(d, next) : y);
    }
    const out: Cue[] = [];
    d.turns.forEach((t, k) => {
      if (d.off[k] + t.text.length < x || d.off[k] >= y) return; let voice = d.who[k];
      // the Hebrew judgment is printed in pages, not lines: the judge reading is found through the tapes
      if (p.hs && lang === 'he') { const e = this.english(sc, p, d, Math.max(x, d.off[k])); const rd = this.prog.readers.find(([a, b]) => e >= a && e <= b); voice = rd ? { fig: rd[2], name: NAMES.get(rd[2])! } : { fig: 'bench', name: 'בית המשפט' }; }
      const pre = t.kind === 'STAGE' && voice.fig ? /^\s*\[[^\]]*\]\s*/.exec(t.text)?.[0].length ?? 0 : 0, own = pieces(t.text);
      for (const [a, b] of own) {
        const at = d.off[k] + a; if (at + (b - a) * 0.5 < x || at >= y) continue;
        // never stop in the middle of a short answer
        out.push({ i: t.i, s: d.s, at, len: b - a, text: t.text.slice(Math.max(a, pre), b).replace(/ {2,}/g, ' ').trim(), voice, turn: t, from: a, total: t.text.length });
      }
    });
    const c = out.filter((q) => q.text); if (!c.length) throw new Error(`nothing to play in ${sc.id} (${all.join('-')})`); return c;
  }
  /** where a moment begins: with the question, if the line is an answer, and close to the words if the line is long */
  private static start(d: Doc, m: Stop) {
    const [i, f]: Place = d.lang === 'he' && m.h ? m.h : [m.i, 0]; let k = d.turns.findIndex((t) => t.i >= i); if (k < 0) k = d.turns.length - 1;
    const t = d.turns[k], into = d.lang === 'he' && m.h ? f * t.text.length : m.a;
    if (into > 420) { const c = pieces(t.text).filter(([a]) => a <= into - 160).pop(); return d.off[k] + (c?.[0] ?? 0); }
    if (t.kind === 'A' && k > 0 && d.turns[k - 1].kind !== 'A') { k--; if (d.turns[k].text.length < 90 && k > 1 && d.turns[k - 1].text.length < 260) { k--; if (d.turns[k].kind === 'A' && k > 0) k--; } }
    return d.off[k];
  }

  /** where on which tape a piece is heard, by proportion between the two ends of the tape. An estimate: see pipeline/courtroom/README.md */
  static heard(sc: Scene, d: Doc, s: number, x: number): { id: string; t: number; end: number; sure: boolean } | null {
    for (const tp of sc.tapes) {
      if (tp[2] !== s) continue; const at = tp[d.lang === 'he' ? 5 : 4].map((q) => Script.at(d, q)), n = at.length - 1; if (x < at[0] - 1 || x >= at[n]) continue;
      let k = 0; while (k < n - 1 && x >= at[k + 1]) k++;
      return { id: tp[0], t: ((k + Math.min(1, Math.max(0, (x - at[k]) / Math.max(1, at[k + 1] - at[k])))) / n) * tp[1], end: tp[1], sure: !!tp[3] };
    }
    return null;
  }

  /** the same from an English line number alone, before the words have been loaded */
  static roughly(sc: Scene, s: number, i: number): { id: string; t: number } | null {
    for (const tp of sc.tapes) {
      if (tp[2] !== s) continue; const at = tp[4], n = at.length - 1; if (i < at[0][0] || i > at[n][0]) continue;
      let k = 0; while (k < n - 1 && i >= at[k + 1][0]) k++;
      return { id: tp[0], t: (k / n) * tp[1] };
    }
    return null;
  }

  /** the English line that stands at a place of the Hebrew judgment */
  private english(sc: Scene, p: Part, d: Doc, x: number) {
    for (const tp of sc.tapes) { const h = Script.heard({ ...sc, tapes: [tp] }, d, tp[2], x), e = tp[4]; if (h) return e[0][0] + (h.t / tp[1]) * (e[e.length - 1][0] - e[0][0]); }
    const [a, b] = Script.bounds(p, d); return p.en[0] + ((x - a) / Math.max(1, b - a)) * (p.en[1] - p.en[0]);
  }

  /** the same line in the other language */
  translate(p: Part, i: number, to: Lang): number {
    const l = this.prog.lines[p.s], [f, t] = to === 'he' ? [0, 1] : [1, 0]; const A = to === 'he' ? p.en : p.he, B = to === 'he' ? p.he : p.en; if (!A || !B) return i;
    let best: number | null = null; for (const q of l ?? []) if (i >= q[f] && i < q[f] + q[2]) best = q[t] + i - q[f];
    return best ?? Math.round(B[0] + ((i - A[0]) / Math.max(1, A[1] - A[0])) * (B[1] - B[0]));
  }

  /** the scene and part in which a line of the English record is heard */
  find(s: number, i: number, prefer?: string): { scene: Scene; part: number } | null {
    const hit = (sc: Scene) => sc.parts.findIndex((p) => p.s === s && i >= p.en[0] && i <= p.en[1]);
    const first = this.prog.scenes.find((x) => x.id === prefer); if (first && hit(first) >= 0) return { scene: first, part: hit(first) };
    for (const sc of this.prog.scenes) if (hit(sc) >= 0) return { scene: sc, part: hit(sc) };
    return null;
  }
}
