'use client';

// The session on paper: the moments, what the archive knows about the witness, and the lines, each of them a way back into the room.
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import MarkedText from '../../components/MarkedText';
import type { Snap } from '../play/player';
import type { Doc, Part, Scene, Script } from '../play/script';

type Card = { nameEn: string; card: { summaryEn?: string }; entities?: { id: string; nameEn: string; group: string; n: number }[] };
type Film = { videoId: string; title: string; page?: string };
let films: Promise<{ credit: string; sessions: Record<string, Film[]> }> | null = null;
const PAGE: Record<string, [string, string]> = { opening: ['/opening-statement', 'The opening speech'], verdict: ['/verdict', 'The judgment'] };

export function ReviewPanel({ script, scene, part, line, s, onLine, onMoment, onPart }: { script: Script; scene: Scene; part: Part; line: number; s: Snap; onLine: (i: number) => void; onMoment: (run: number) => void; onPart: (part: number) => void }) {
  const [doc, setDoc] = useState<Doc | null>(null), [card, setCard] = useState<Card | null>(null), [film, setFilm] = useState<Film[]>([]), [bad, setBad] = useState(false), here = useRef<HTMLLIElement>(null), box = useRef<HTMLDivElement>(null), [tab, setTab] = useState<'lines' | 'about'>('lines');
  useEffect(() => { let on = true; script.docOf(part, s.lang).then((d) => { if (on) { setDoc(d); setBad(false); } }).catch(() => on && setBad(true)); return () => { on = false; }; }, [script, part, s.lang]);
  useEffect(() => { let on = true; if (scene.who) fetch(`/api/v2/doc?key=t:${scene.who}`).then((r) => (r.ok ? r.json() : null)).then((c) => on && setCard(c)).catch(() => {}); return () => { on = false; }; }, [scene.who]);
  useEffect(() => { let on = true; (films ||= fetch('/data/session-videos.json').then((r) => r.json())).then((v) => on && setFilm(v.sessions[part.s] ?? [])).catch(() => { films = null; }); return () => { on = false; }; }, [part.s]);
  // keep the line being heard in sight, unless the reader has scrolled somewhere else
  useEffect(() => { const b = box.current, l = here.current; if (!b || !l) return; const y = l.offsetTop - b.offsetTop, away = Math.abs(y - b.scrollTop - b.clientHeight * 0.35); if (away < b.clientHeight || !b.dataset.read) b.scrollTop = y - b.clientHeight * 0.35; }, [line, doc, tab]);
  const range = s.lang === 'he' ? part.he : part.en, turns = doc && doc.lang === s.lang && range ? doc.turns.map((t, k) => ({ t, v: doc.who[k] })).filter(({ t }) => t.i >= range[0] && t.i <= range[1]) : [];
  const page = PAGE[scene.act], tape = s.tape;
  return (
    <>
      <h2>{scene.title}</h2>
      <div className="ct-tabs" role="tablist"><button role="tab" aria-selected={tab === 'lines'} onClick={() => setTab('lines')}>Transcript</button><button role="tab" aria-selected={tab === 'about'} onClick={() => setTab('about')}>{scene.who ? 'Moments and names' : 'Moments'}</button></div>
      {tab === 'about' ? (
        <div className="ct-scroll">
          <p className="ct-sum">{card?.card.summaryEn ?? scene.note}</p>
          {scene.stops.length > 0 && <ol className="ct-list">{scene.stops.map((m, k) => <li key={k}><button aria-current={(s.mode === 'moments' && s.runs[s.run]?.stop === k) || undefined} onClick={() => onMoment(k)}><b>{m.t}</b>{m.q && <small>“{m.q}”</small>}</button></li>)}</ol>}
          {!!card?.entities?.length && <><h3>Named here</h3><p className="ct-names">{card.entities.slice(0, 24).map((e) => <Link key={e.id} href={`/explore/${encodeURIComponent(e.id)}`}>{e.nameEn}</Link>)}</p></>}
          <h3>Go deeper</h3>
          <ul className="ct-more">
            {scene.who && <li><Link href={`/witnesses/${encodeURIComponent(scene.title)}`}>The full testimony</Link></li>}
            {scene.who && <li><Link href={`/explore/${scene.who}`}>{scene.title} in the knowledge graph</Link></li>}
            {page && <li><Link href={page[0]}>{page[1]}, to read</Link></li>}
            <li><Link href={`/s/${part.s}`}>Session {part.s}, whole</Link></li>
            {tape && <li><a href={`https://www.youtube.com/watch?v=${tape.id}&t=${Math.max(0, Math.floor(tape.t + s.shift))}s`} target="_blank" rel="noreferrer">This tape on YouTube</a> (Israel State Archives)</li>}
            {film.map((f) => <li key={f.videoId}><a href={`https://www.youtube.com/watch?v=${f.videoId}`} target="_blank" rel="noreferrer">Film of session {part.s}</a> (The Eichmann Trial, eichmanntrial.com)</li>)}
          </ul>
        </div>
      ) : (
        <>
          {scene.parts.length > 1 && <label className="ct-sel">Session <select value={scene.parts.indexOf(part)} onChange={(e) => onPart(+e.target.value)}>{scene.parts.map((p, k) => <option key={k} value={k}>{p.s}</option>)}</select></label>}
          <div className="ct-scroll" ref={box} onWheel={(e) => { e.currentTarget.dataset.read = '1'; }} onTouchMove={(e) => { e.currentTarget.dataset.read = '1'; }}>
            {bad && <p className="ct-err">The record could not be reached.</p>}
            <ol className="ct-turns" dir={s.lang === 'he' ? 'rtl' : 'ltr'} lang={s.lang}>{turns.map(({ t, v }, k) => {
              const name = v.fig === 'witness' ? (s.lang === 'he' && scene.he) || scene.title : v.name, before = turns[k - 1]?.v, again = before && before.fig === v.fig && before.name === v.name;
              return <li key={t.i} ref={t.i === line ? here : undefined} className={`${t.i === line ? 'now' : ''}${v.note ? ' note' : ''}`}>{!v.note && !again && <button className="ct-jump" onClick={() => onLine(t.i)} title="Go to this line in the room">{name || '…'}</button>}<p onClick={(e) => { if (!(e.target as HTMLElement).closest('a') && !window.getSelection()?.toString()) onLine(t.i); }}><MarkedText text={t.text} marks={t.marks} /></p></li>;
            })}</ol>
          </div>
        </>
      )}
    </>
  );
}
