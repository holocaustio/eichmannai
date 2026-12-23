// Plays the trial: which scene, which stretch of it, which words. The clock is the tape where there is one and sound is on;
// otherwise the words go by at reading pace. React only reads `snap`.
import { Script, type Cue, type Doc, type Lang, type Mode, type Run, type Scene } from './script';
import { TapeDeck } from './tape';

/** reading pace, characters a second */
const PACE: Record<Lang, number> = { en: 15.5, he: 12.5 };
export type Sound = 'off' | 'none' | 'finding' | 'on' | 'failed';
export type Snap = {
  scene: Scene | null; runs: Run[]; run: number; cues: Cue[]; cue: number; playing: boolean; busy: boolean; error: string; ended: boolean;
  lang: Lang; mode: Mode; rate: number; wantSound: boolean; sound: Sound; tape: { id: string; t: number; sure: boolean } | null; shift: number;
};
export type Saved = { scene?: string; s?: number; i?: number; /** how far into the line */ f?: number; lang?: Lang; mode?: Mode; sound?: boolean; rate?: number; shift?: Record<string, number>; seen?: string[] };
const KEY = 'courtroom.v1';
export const saved = (): Saved => { try { return JSON.parse(localStorage.getItem(KEY) || '{}'); } catch { return {}; } };

export class Player {
  snap: Snap = { scene: null, runs: [], run: 0, cues: [], cue: 0, playing: false, busy: false, error: '', ended: false, lang: 'en', mode: 'moments', rate: 1, wantSound: true, sound: 'none', tape: null, shift: 0 };
  private subs = new Set<() => void>(); private timer = 0; private last = 0; private spent = 0; private job = 0; private docNow: Doc | null = null; private jump = true; private store: Saved;
  private deck: TapeDeck | null = null;
  constructor(readonly script: Script) {
    this.store = saved(); const { lang, mode, sound, rate } = this.store;
    this.snap = { ...this.snap, lang: lang ?? 'en', mode: mode ?? 'moments', wantSound: sound ?? true, rate: rate ?? 1 };
    this.timer = window.setInterval(() => this.tick(), 160); this.last = performance.now();
  }
  subscribe = (f: () => void) => { this.subs.add(f); return () => { this.subs.delete(f); }; };
  read = () => this.snap;
  private set(p: Partial<Snap>) { this.snap = { ...this.snap, ...p }; this.subs.forEach((f) => f()); }
  private keep(p: Saved) { this.store = { ...this.store, ...p }; try { localStorage.setItem(KEY, JSON.stringify(this.store)); } catch { /* private window */ } }
  attach(holder: HTMLElement) { this.deck = new TapeDeck(holder); }
  dispose() { clearInterval(this.timer); this.deck?.dispose(); this.subs.clear(); }
  get resume() { const { scene, s, i, f } = this.store; return scene && this.script.prog.scenes.some((x) => x.id === scene) ? { scene, s, i, f } : null; }
  get seen() { return this.store.seen ?? []; }

  /** gets YouTube ready before the first tap */
  prepare() { if (this.snap.wantSound) void this.deck?.warm().catch(() => {}); }
  /** starts about the right tape inside the tap; the words then put it in the exact place */
  private prime(scene: Scene, mode: Mode, line?: { s: number; i: number }) {
    if (!this.snap.wantSound || !this.deck) return; const first = line ?? (mode === 'moments' && scene.stops[0] ? scene.stops[0] : { s: scene.parts[0].s, i: scene.parts[0].en[0] });
    const place = Script.roughly(scene, first.s, first.i); if (place) this.deck.prime(place.id, Math.max(0, place.t + (this.store.shift?.[place.id] ?? 0)));
  }
  /** after a tape did not start: once more, from a tap */
  retry() { if (!this.deck) return; const { tape, cue } = this.snap; this.deck.bad.clear(); if (tape) this.deck.prime(tape.id, tape.t); this.at(cue, true); if (!this.snap.playing) this.play(true); }

  /** opens a scene: at its start, or at a line (English numbering unless `lang` says otherwise) */
  async open(id: string, o: { play?: boolean; line?: { s: number; i: number; f?: number; lang?: Lang }; mode?: Mode; run?: number } = {}) {
    const scene = this.script.prog.scenes.find((x) => x.id === id); if (!scene) return;
    if (o.play ?? this.snap.playing) this.prime(scene, o.mode ?? this.snap.mode, o.line && (o.line.lang ?? 'en') === 'en' ? o.line : undefined);
    let mode = o.mode ?? this.snap.mode, runs = this.script.runs(scene, mode), run = o.run ?? 0; const { lang } = this.snap;
    const part = o.line ? Math.max(0, scene.parts.findIndex((p) => (o.line!.lang === 'he' && p.hs ? p.hs : p.s) === o.line!.s && inside(p, o.line!.i, o.line!.lang ?? 'en'))) : 0;
    if (o.line && runs.some((r) => r.stop !== null)) {
      // a line inside one of the moments keeps to the moments; any other line is only reached by playing in full
      const e = o.line.lang === 'he' ? this.script.translate(scene.parts[part], o.line.i, 'en') : o.line.i;
      const hit = await Promise.all(runs.map((r) => (r.part === part ? this.script.cues(scene, r, 'en').then((c) => c.some((q) => q.i === e)).catch(() => false) : false)));
      run = hit.findIndex(Boolean); if (run < 0) { mode = 'full'; runs = this.script.runs(scene, mode); }
    }
    if (o.line && mode === 'full') run = part;
    this.set({ scene, runs, mode, ended: false }); this.keep({ scene: id, seen: [...new Set([...this.seen, id])] });
    let line = o.line?.i; if (o.line && line !== undefined && (o.line.lang ?? 'en') !== lang) line = this.script.translate(scene.parts[part], line, lang);
    await this.start(run, line, o.play ?? this.snap.playing, o.line?.f);
  }
  /** starts a stretch: at the top, or at a line in the current language */
  private async start(run: number, line?: number, play = this.snap.playing, f = 0) {
    const job = ++this.job, { scene, runs, lang } = this.snap; if (!scene) return;
    this.set({ run, busy: true, error: '', cues: this.snap.run === run ? this.snap.cues : [], playing: play });
    try {
      const r = runs[run], [cues, d] = await Promise.all([this.script.cues(scene, r, lang), this.script.docOf(scene.parts[r.part], lang)]); if (job !== this.job) return;
      this.docNow = d; let cue = 0; if (line !== undefined) { cue = cues.findIndex((c) => c.i > line || (c.i === line && (c.from + c.len) / c.total > f + 0.001)); if (cue < 0) cue = cues.length - 1; }
      this.set({ cues, busy: false }); this.at(cue, true);
      if (runs[run + 1]) void this.script.docOf(scene.parts[runs[run + 1].part], lang).catch(() => {});
    } catch (e) { if (job !== this.job) return; console.error(e); this.set({ busy: false, playing: false, error: 'The record could not be reached. Check the connection and try again.' }); }
  }
  private at(cue: number, jump: boolean) {
    this.spent = 0; if (jump) this.jump = true; const { scene, cues, runs, run } = this.snap; const c = cues[cue]; if (!scene || !c) return;
    const place = this.heard(c); this.set({ cue, tape: place && { id: place.id, t: place.t, sure: place.sure }, shift: place ? this.store.shift?.[place.id] ?? 0 : 0, sound: !this.snap.wantSound ? 'off' : !place ? 'none' : this.deck?.bad.has(place.id) ? 'failed' : jump ? 'finding' : this.snap.sound });
    if (!place) this.deck?.pause();
    const p = scene.parts[runs[run].part]; this.keep({ s: p.s, i: this.snap.lang === 'en' ? c.i : this.script.translate(p, c.i, 'en'), f: c.from / c.total });
  }
  private heard(c: Cue) { const { scene, runs, run } = this.snap; return scene && this.docNow ? Script.heard(scene, this.docNow, scene.parts[runs[run].part].s, c.at) : null; }

  private tick() {
    const now = performance.now(), dt = Math.min(1, (now - this.last) / 1000); this.last = now; const { playing, busy, cues, cue, wantSound, rate, lang } = this.snap; if (!playing || busy) return;
    const c = cues[cue]; if (!c) return; const place = wantSound ? this.heard(c) : null;
    if (place && this.deck && !this.deck.bad.has(place.id)) {
      const shift = this.store.shift?.[place.id] ?? 0; void this.deck.play(place.id, Math.max(0, place.t + shift), this.jump); this.jump = false; const t = this.deck.now;
      if (t !== null) {
        if (this.snap.sound !== 'on') { this.set({ sound: 'on' }); this.deck.rate(rate); }
        const upto = (k: number) => { const n = cues[k] && this.heard(cues[k]); return n && n.id === place.id ? n.t + shift : null; };
        // the last piece lasts as long as its own words take
        const next = upto(cue + 1), over = next ?? place.t + shift + Math.max(1.5, c.len / 4);
        if (t < place.t + shift - 12 || t > over + 25) { this.jump = true; return; }
        if (t >= over) this.step(1, false);
        return;
      }
      if (this.deck.ended) { this.step(1, false); return; }
      if (this.deck.waiting < 12000) { if (this.snap.sound !== 'finding') this.set({ sound: 'finding' }); return; }
      this.deck.bad.add(place.id); this.deck.pause(); this.set({ sound: 'failed' });
    }
    this.spent += dt * rate; if (this.spent >= Math.max(1.6, c.len / PACE[lang])) this.step(1, false);
  }

  /** one piece on or back; past the end of a stretch, the next one */
  step(by: 1 | -1, jump = true) {
    const { cue, cues, run, runs } = this.snap, k = cue + by; if (cues[k]) return this.at(k, jump);
    if (by > 0 && run + 1 < runs.length) return void this.start(run + 1);
    if (by < 0) return run > 0 ? void this.start(run - 1) : this.at(0, true);
    this.deck?.pause(); this.set({ playing: false, ended: true });
  }
  goRun(run: number, share = 0) { this.deck?.bad.clear(); void this.start(run).then(() => { if (share > 0) this.at(Math.min(this.snap.cues.length - 1, Math.floor(share * this.snap.cues.length)), true); }); }
  goCue(k: number) { this.at(k, true); }
  play(on = !this.snap.playing) {
    if (on && this.snap.ended) { this.set({ ended: false, playing: true }); this.last = performance.now(); return this.goRun(0); }
    if (on && this.snap.wantSound && this.deck) { this.deck.bad.clear(); void this.deck.warm().catch(() => {}); }
    this.last = performance.now(); if (on) this.jump = true; else this.deck?.pause(); this.set({ playing: on, ...(on && this.snap.error ? { error: '' } : {}) }); if (on && !this.snap.cues.length) void this.start(this.snap.run); else if (on) this.tick();
  }
  setSound(on: boolean) { this.keep({ sound: on }); this.set({ wantSound: on, sound: on ? 'finding' : 'off' }); if (!on) this.deck?.pause(); else { void this.deck?.warm().catch(() => {}); this.deck?.bad.clear(); } this.jump = true; const { cue } = this.snap; this.at(cue, true); }
  setRate(rate: number) { this.keep({ rate }); this.set({ rate }); this.deck?.rate(rate); }
  setMode(mode: Mode) {
    const { scene, cues, cue, runs, run, lang } = this.snap; this.keep({ mode }); if (!scene) return this.set({ mode }); const p = scene.parts[runs[run]?.part ?? 0], c = cues[cue];
    if (mode === 'full' && c) return void this.open(scene.id, { mode, line: { s: lang === 'he' && p.hs ? p.hs : p.s, i: c.i, f: c.from / c.total, lang } });
    void this.open(scene.id, { mode });
  }
  setLang(lang: Lang) {
    const { scene, cues, cue, runs, run, lang: from, playing } = this.snap; if (lang === from) return; this.keep({ lang }); const c = cues[cue], p = scene?.parts[runs[run]?.part ?? 0];
    this.set({ lang, cues: [] }); if (scene && p) void this.start(run, c ? this.script.translate(p, c.i, lang) : undefined, playing, c ? c.from / c.total : 0);
  }
  /** moves the sound against the words, for the tape now playing; remembered in this browser */
  nudge(by: number) { const id = this.snap.tape?.id; if (!id) return; const v = by === 0 ? 0 : (this.store.shift?.[id] ?? 0) + by; this.keep({ shift: { ...this.store.shift, [id]: v } }); this.jump = true; this.set({ shift: v }); }
  /** "I hear this line now": ties the tape to a piece */
  hearing(k: number) { const t = this.deck?.now, c = this.snap.cues[k], h = c && this.heard(c); if (t == null || !h) return; const v = Math.round(t - h.t); this.keep({ shift: { ...this.store.shift, [h.id]: v } }); this.spent = 0; this.set({ cue: k, shift: v }); }
}
const inside = (p: Scene['parts'][number], i: number, lang: Lang) => { const r = lang === 'he' ? p.he : p.en; return !!r && i >= r[0] && i <= r[1]; };
