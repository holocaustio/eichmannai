'use client';

// The trial, step by step, inside the courtroom: the words of the record, the archive's sound where there is a tape, and the camera on
// whoever speaks. The viewer can stop at any line, ask about it, read back, change scene, or leave the running order and look around.
// How it is put together: pipeline/courtroom/README.md.
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import Link from 'next/link';
import { PEOPLE } from './engine/cast';
import type { Court } from './engine/court';
import lightmaps from './engine/lightmaps.json';
import type { Cut } from './engine/relief';
import { Director } from './play/director';
import { Player, type Snap } from './play/player';
import { Script, type Scene } from './play/script';
import { AskPanel } from './panels/Ask';
import { PeoplePanel } from './panels/People';
import { ReviewPanel } from './panels/Review';
import { RunningOrder } from './panels/RunningOrder';
import { SettingsPanel } from './panels/Settings';
import { Icon } from './panels/Icon';
import './courtroom.css';

/** raise it with every new room, light or people: the files belong together, and browsers keep them for an hour */
const MODELS = 2;

type Line = { s: number; i: number; f?: number };
export type Panel = 'order' | 'people' | 'ask' | 'review' | 'settings' | null;
const BY = new Map(PEOPLE.map((p) => [p.id, p]));
const EMPTY: Snap = { scene: null, runs: [], run: 0, cues: [], cue: 0, playing: false, busy: false, error: '', ended: false, lang: 'en', mode: 'moments', rate: 1, wantSound: true, sound: 'none', tape: null, shift: 0 };
const never = () => () => {};
export const dateOf = (d?: string | null) => { if (!d) return ''; const [y, m, x] = d.split('/')[0].split('-').map(Number); return new Date(Date.UTC(y, m - 1, x)).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }); };

export default function Trial() {
  const shell = useRef<HTMLDivElement>(null), host = useRef<HTMLDivElement>(null), tag = useRef<HTMLDivElement>(null), deck = useRef<HTMLDivElement>(null), court = useRef<Court | null>(null), director = useRef(new Director());
  const [cuts, setCuts] = useState<Record<string, Cut>>({});
  const [player, setPlayer] = useState<Player | null>(null), [ready, setReady] = useState(false), [load, setLoad] = useState(0), [error, setError] = useState('');
  const [entered, setEntered] = useState(false), [panel, setPanel] = useState<Panel>(null), [free, setFree] = useState(false), [met, setMet] = useState<string | null>(null), [seat, setSeat] = useState<string | null>(null), [walk, setWalk] = useState(false), [film, setFilm] = useState(true), [full, setFull] = useState(false), [tagged, setTagged] = useState<string | null>(null);
  const s = useSyncExternalStore(player?.subscribe ?? never, player?.read ?? (() => EMPTY), () => EMPTY), { scene } = s, cue = s.cues[s.cue];
  const pick = useRef<(id: string | null) => void>(() => {});

  // ---- the script, then the room
  useEffect(() => {
    let p: Player | null = null, gone = false;
    Script.load().then((x) => { if (gone) return; p = new Player(x); if (deck.current) p.attach(deck.current); p.prepare(); setPlayer(p); }).catch((e) => { console.error(e); if (!gone) setError('The running order of the trial could not be loaded. Try again in a moment.'); });
    return () => { gone = true; p?.dispose(); };
  }, []);
  useEffect(() => {
    let c: Court | null = null, gone = false; const base = (process.env.NEXT_PUBLIC_COURTROOM_ASSETS || '/courtroom').replace(/\/$/, '');
    (async () => {
      const [{ Court }, sizes] = await Promise.all([import('./engine/court'), fetch(`${base}/witnesses/index.json`).then((r) => (r.ok ? r.json() : {})).catch(() => ({}))]); if (gone || !host.current) return; setCuts(sizes);
      c = new Court(host.current, (n) => `${base}/${n}?v=${MODELS}`, lightmaps, {
        progress: setLoad, pick: (id) => pick.current(id), hover: () => {}, hold: () => setFree(true),
        tag: (id, x, y) => { setTagged(id); if (tag.current) tag.current.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-100%)`; },
      }, window.matchMedia('(pointer: coarse)').matches ? 'low' : 'high');
      await c.load(); if (gone) return;
      for (const p of PEOPLE) c.show(p.id, p.group !== 'witness'); c.mono(true); c.shot('room', { cut: true }); court.current = c; setReady(true);
    })().catch((e) => { console.error(e); if (!gone) setError('The courtroom could not be opened. It needs a browser with WebGL 2 and a working connection.'); });
    return () => { gone = true; court.current = null; c?.dispose(); };
  }, []);
  useEffect(() => { const f = () => setFull(!!document.fullscreenElement); document.addEventListener('fullscreenchange', f); return () => document.removeEventListener('fullscreenchange', f); }, []);
  // on a tall screen the words cover the lower part of the picture: lift the picture above them
  useEffect(() => { const f = () => court.current?.inset(!entered ? 0 : window.innerWidth < window.innerHeight ? (panel || met ? 0.24 : 0.14) : 0.05); f(); window.addEventListener('resize', f); return () => window.removeEventListener('resize', f); }, [ready, entered, panel, met]);

  // ---- the room follows the trial
  const at = cue?.voice.fig ?? null, where = scene?.id;
  useEffect(() => {
    const c = court.current; if (!ready || !c) return; const cut = scene?.photo ? cuts[scene.photo] : undefined;
    void c.witness(scene?.act === 'witnesses' && cut && scene.photo ? { file: scene.photo, cut } : null, !!scene?.woman, scene?.act === 'witnesses');
  }, [ready, scene, cuts]);
  useEffect(() => {
    const c = court.current; if (!ready || !c) return;
    // counsel rise to speak; the accused stood to plead, for his last word and for the sentence, and otherwise sat
    for (const id of ['hausner', 'bach', 'baror', 'robinson', 'servatius', 'wechtenbruch']) c.stand(id, at === id);
    c.stand('eichmann', ['charges', 'plea', 'last-word', 'sentence'].includes(where ?? '')); c.speak(s.playing && at && at !== 'witness' && at !== 'bench' ? at : null);
  }, [ready, at, where, s.playing]);
  const follow = useCallback((cut = true) => { if (!scene || !cue) return; director.current.back(); const id = director.current.next(scene, cue); if (id) court.current?.shot(id, { cut, drift: true }); }, [scene, cue]);
  useEffect(() => {
    if (!ready || !entered || free || seat || walk || !scene || !cue) return; const id = director.current.next(scene, cue); if (id) court.current?.shot(id, { cut: true, drift: true });
  }, [ready, entered, free, seat, walk, scene, cue]);
  // the address keeps the place, so a link opens the same line
  useEffect(() => { if (!entered || !scene || !cue) return; const p = scene.parts[s.runs[s.run]?.part ?? 0], i = s.lang === 'en' ? cue.i : player!.script.translate(p, cue.i, 'en'); const u = new URL(location.href); u.searchParams.set('scene', scene.id); u.searchParams.set('line', `${p.s}.${i}`); history.replaceState(history.state, '', u); }, [entered, scene, cue, s.runs, s.run, s.lang, player]);

  // ---- what the viewer does
  const back = useCallback(() => { if (seat) court.current?.leaveSeat(); if (walk) court.current?.walk(false); court.current?.select(null); setSeat(null); setWalk(false); setMet(null); setFree(false); follow(); }, [seat, walk, follow]);
  const enter = (id: string, line?: Line) => { setEntered(true); setPanel(null); setFree(false); void player?.open(id, { play: true, line }); player?.play(true); };
  const goTo = (id: string, line?: { s: number; i: number; lang?: 'en' | 'he' }, play?: boolean) => { if (seat || walk || met) back(); setFree(false); if (window.innerWidth <= 900) setPanel(null); void player?.open(id, { play, line }); if (play) player?.play(true); };
  const cite = (session: number, i: number) => { const f = player?.script.find(session, i, scene?.id); if (f) goTo(f.scene.id, { s: session, i }); return !!f; };
  const open = (p: Panel) => { setPanel((v) => (v === p ? null : p)); if (p === 'ask') player?.play(false); };
  const meet = (id: string | null) => { setMet(id); court.current?.select(id); if (id) { setFree(true); setSeat(null); setWalk(false); if (window.innerWidth <= 900) setPanel(null); court.current?.focus(id); } };
  useEffect(() => { pick.current = (id) => { if (entered && id) { setMet(id); court.current?.select(id); } }; });
  const sitIn = (id: string) => { setSeat(id); setWalk(false); setMet(null); setFree(true); setPanel(null); court.current?.select(null); court.current?.sitIn(id); };
  const doWalk = () => { const n = !walk; if (!n) return back(); setSeat(null); setMet(null); setWalk(true); setFree(true); setPanel(null); court.current?.walk(true); };
  const view = (id: string) => { setSeat(null); setWalk(false); setMet(null); setFree(true); if (window.innerWidth <= 900) setPanel(null); court.current?.view(id); };
  const doFilm = (on: boolean) => { setFilm(on); court.current?.mono(on); };
  const doFull = () => { if (document.fullscreenElement) void document.exitFullscreen(); else void shell.current?.requestFullscreen?.().catch(() => {}); };

  // arriving by a link to a line
  const linked = useMemo(() => { if (!player || typeof location === 'undefined') return null; const q = new URLSearchParams(location.search), id = q.get('scene'), m = /^(\d+)\.(\d+)$/.exec(q.get('line') ?? ''); const sc = player.script.prog.scenes.find((x) => x.id === id); return sc ? { scene: sc, line: m ? { s: +m[1], i: +m[2] } : undefined } : null; }, [player]);
  const resume = useMemo(() => { const r = player?.resume; const sc = r && player.script.prog.scenes.find((x) => x.id === r.scene); return sc ? { scene: sc, line: r.s !== undefined && r.i !== undefined ? { s: r.s, i: r.i, f: r.f } : undefined } : null; }, [player]);

  // ---- keys
  useEffect(() => {
    if (!entered) return; const f = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement; if (e.metaKey || e.ctrlKey || e.altKey || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName)) return;
      if (e.key === 'Escape') { if (panel) setPanel(null); else if (free) back(); return; }
      if (walk) return; if (e.key === ' ') { if (el.closest('button,a')) return; e.preventDefault(); player?.play(); }
      else if (e.key === 'ArrowRight') { e.preventDefault(); e.stopPropagation(); player?.step(1); } else if (e.key === 'ArrowLeft') { e.preventDefault(); e.stopPropagation(); player?.step(-1); }
    };
    window.addEventListener('keydown', f, true); return () => window.removeEventListener('keydown', f, true);
  }, [entered, panel, free, walk, player, back]);

  const order = player?.script.prog.scenes, k = order && scene ? order.indexOf(scene) : -1, next = order && k >= 0 ? order[k + 1] : undefined;
  const p = met ? BY.get(met) : undefined, t = tagged && !met ? BY.get(tagged) : undefined, part = scene?.parts[s.runs[s.run]?.part ?? 0];
  const speaker = !cue ? '' : cue.voice.fig === 'witness' ? (s.lang === 'he' && scene?.he) || scene?.title : cue.voice.name;
  const witnessTag = (id: string) => (id.startsWith('witness') && scene ? scene.title : BY.get(id)?.name);

  return (
    <div className={`ct${panel ? ' ct-with' : ''}${entered ? '' : ' ct-out'}`} ref={shell}>
      <div className="ct-stage" ref={host} />
      <div className="ct-deck" ref={deck} aria-hidden="true" />
      <div className="ct-tag" ref={tag} hidden={!t || !entered} aria-hidden="true">{t && <><b>{witnessTag(t.id)}</b><span>{t.role}</span></>}</div>

      {!entered && <Entry player={player} ready={ready} load={load} error={error} linked={linked} resume={resume} onEnter={enter} />}

      {entered && scene && (
        <>
          <div className="ct-top">
            <button className="ct-where" onClick={() => open('order')} aria-expanded={panel === 'order'} aria-label={`${scene.title}. Open the running order`}>
              <Icon name="list" /><span><b>{scene.title}</b><small>{part ? `Session ${part.s} · ${dateOf(player!.script.prog.dates[part.s])}` : ''}</small></span>
            </button>
            <span className="ct-gap" />
            <button onClick={() => open('people')} aria-expanded={panel === 'people'} aria-label="People"><Icon name="people" /><i>People</i></button>
            <button onClick={() => open('ask')} aria-expanded={panel === 'ask'} aria-label="Ask"><Icon name="ask" /><i>Ask</i></button>
            <button onClick={() => open('review')} aria-expanded={panel === 'review'} aria-label="Review"><Icon name="text" /><i>Review</i></button>
            <button onClick={() => open('settings')} aria-expanded={panel === 'settings'} aria-label="Sound, language and picture"><Icon name="tune" /></button>
            <button className="ct-fs" onClick={doFull} aria-label={full ? 'Leave full screen' : 'Full screen'}><Icon name={full ? 'shrink' : 'expand'} /></button>
          </div>

          <div className="ct-foot">
            {(free || seat || walk) && <div className="ct-free"><button onClick={back}><Icon name="back" />{seat ? `Leave ${BY.get(seat)?.name}’s seat` : walk ? 'Stop walking' : 'Follow the speaker'}</button>{walk && <span>Drag to look, walk with the arrow keys</span>}</div>}
            {s.ended ? (
              <div className="ct-line ct-end"><p className="ct-who">End of this scene</p><p className="ct-text">{scene.title}</p>
                <div className="ct-row">{next && <button className="ct-main" onClick={() => goTo(next.id, undefined, true)}>Next: {next.title}</button>}<button className="ct-btn" onClick={() => player!.play(true)}>Play again</button>{s.mode === 'moments' && scene.stops.length > 0 && <button className="ct-btn" onClick={() => { player!.setMode('full'); player!.play(true); }}>Hear all of it</button>}</div>
              </div>
            ) : (
              <div className="ct-line" dir={s.lang === 'he' ? 'rtl' : 'ltr'} lang={s.lang}>
                {s.error ? <><p className="ct-text ct-err" dir="ltr">{s.error}</p><button className="ct-btn" onClick={() => player!.play(true)}>Try again</button></> : cue ? (
                  <><p className="ct-who">{speaker || ' '}</p><p className={`ct-text${cue.voice.note ? ' ct-note' : ''}`}>{cue.text}</p>{!s.playing && <Named cue={cue} />}</>
                ) : <p className="ct-who">Fetching the record</p>}
              </div>
            )}
            <Transport s={s} player={player!} scene={scene} />
          </div>
          {walk && <Pad press={(key, on) => court.current?.press(key, on)} />}

          {panel && (
            <aside className="ct-panel" aria-label={{ order: 'The running order', people: 'People', ask: 'Ask', review: 'Review', settings: 'Settings' }[panel]}>
              <button className="ct-x" onClick={() => setPanel(null)} aria-label="Close"><Icon name="close" /></button>
              {panel === 'order' && <RunningOrder script={player!.script} scene={scene} seen={player!.seen} onPick={(id) => goTo(id, undefined, true)} />}
              {panel === 'people' && <PeoplePanel scene={scene} speaking={at} walking={walk} onMeet={meet} onView={view} onWalk={doWalk} />}
              {panel === 'ask' && cue && part && <AskPanel key={scene.id} script={player!.script} scene={scene} part={part} line={s.lang === 'en' ? cue.i : player!.script.translate(part, cue.i, 'en')} text={cue.text} onCite={cite} />}
              {panel === 'review' && part && <ReviewPanel script={player!.script} scene={scene} part={part} line={cue?.i ?? 0} s={s} onLine={(i) => goTo(scene.id, { s: s.lang === 'he' && part.hs ? part.hs : part.s, i, lang: s.lang })} onMoment={(run) => { setFree(false); if (s.mode === 'full') void player!.open(scene.id, { mode: 'moments', run }); else player!.goRun(run); }} onPart={(n) => { if (s.mode === 'full') player!.goRun(n); else void player!.open(scene.id, { mode: 'full', run: n }); }} />}
              {panel === 'settings' && <SettingsPanel s={s} player={player!} film={film} onFilm={doFilm} />}
            </aside>
          )}

          {p && (
            <div className="ct-card" role="dialog" aria-label={witnessTag(p.id)}>
              <button className="ct-x" onClick={() => { setMet(null); court.current?.select(null); }} aria-label="Close"><Icon name="close" /></button>
              <h2>{witnessTag(p.id)}</h2><p className="ct-role">{p.role}</p>
              <div className="ct-row"><button className="ct-btn" onClick={() => meet(p.id)}>Come closer</button><button className="ct-btn" onClick={() => sitIn(p.id)}>See from here</button></div>
              <p>{p.group === 'witness' ? scene.note : p.about}</p>
              <p className="ct-src">{p.group === 'witness' ? (scene.photo && cuts[scene.photo] ? 'The witness’s own photograph from 1961, set in the room. It is not animated.' : 'No photograph was found: a plain figure stands in.') : p.likeness === 'photo' ? 'Head and face built from a 1961 photograph. Whatever the camera did not see is estimated.' : p.likeness === 'profile' ? 'Head and face built from a 1961 photograph taken in profile. The front of the face is an estimate.' : p.id === 'public' ? 'Generic figures.' : 'A generic face, not a portrait.'}</p>
              {p.group === 'witness' && scene.who ? <Link className="ct-link" href={`/witnesses/${encodeURIComponent(scene.title)}`}>Open the full testimony</Link> : p.link && <Link className="ct-link" href={p.link.href}>{p.link.label}</Link>}
            </div>
          )}
        </>
      )}
    </div>
  );
}

type Arrive = { scene: Scene; line?: Line } | null;
/** the door: what this is, the five parts, and one tap that also lets the browser play sound */
function Entry({ player, ready, load, error, linked, resume, onEnter }: { player: Player | null; ready: boolean; load: number; error: string; linked: Arrive; resume: Arrive; onEnter: (id: string, line?: Line) => void }) {
  const acts = player?.script.prog.acts ?? [], scenes = player?.script.prog.scenes ?? [], on = ready && !!player, go = linked ?? resume;
  return (
    <div className="ct-door">
      <div className="ct-doorin">
        <p className="ct-date">Beit Ha’am, Jerusalem, 1961</p>
        <h1>Inside the Eichmann trial</h1>
        <p className="ct-lead">From the opening speech to the sentence, in the words of the court record and the sound of the original tapes. Stop at any line to ask about it or read back.</p>
        {error ? <p className="ct-err" role="alert">{error}</p> : (
          <div className="ct-row ct-go">
            <button className="ct-main" disabled={!on} onClick={() => (go ? onEnter(go.scene.id, go.line) : onEnter('charges'))}>{!on ? 'Opening the courtroom' : go ? (linked ? `Go to ${go.scene.title}` : `Carry on: ${go.scene.title}`) : 'Enter the courtroom'}</button>
            {on && go && <button className="ct-btn" onClick={() => onEnter('charges')}>Start from the beginning</button>}
            {!on && <div className="ct-bar" role="progressbar" aria-valuenow={Math.round(load * 100)} aria-valuemin={0} aria-valuemax={100} aria-label="Loading"><i style={{ transform: `scaleX(${load})` }} /></div>}
          </div>
        )}
        <ol className="ct-acts">{acts.map((a) => { const first = scenes.find((x) => x.act === a.id); return <li key={a.id}><button disabled={!on} onClick={() => first && onEnter(first.id)}><b>{a.title}</b><span>{a.note}</span></button></li>; })}</ol>
        <p className="ct-small">A reconstruction. The room and the people of the court are modelled from photographs of 1961; the witnesses are their own photographs. Every word comes from the record.</p>
      </div>
    </div>
  );
}

/** names in the words on screen, leading into the archive */
function Named({ cue }: { cue: { turn: { marks?: [number, number, string, string?][]; text: string }; from: number; len: number } }) {
  const seen = new Map<string, string>(); for (const [a, b, id] of cue.turn.marks ?? []) if (a >= cue.from && b <= cue.from + cue.len && !id.startsWith('local:') && !seen.has(id)) seen.set(id, cue.turn.text.slice(a, b));
  if (!seen.size) return null;
  return <p className="ct-named">{[...seen].slice(0, 4).map(([id, name]) => <Link key={id} href={`/explore/${encodeURIComponent(id.startsWith('t:') ? id.slice(2) : id)}`}>{name}</Link>)}</p>;
}

const SOUND: Record<Snap['sound'], string> = { off: 'Sound is off', none: 'No tape for this passage', finding: 'Finding the tape', on: 'Original tape', failed: 'The tape did not start' };
function Transport({ s, player, scene }: { s: Snap; player: Player; scene: Scene }) {
  const inRun = s.cues.length ? (s.cue + 1) / s.cues.length : 0, title = s.runs.length > 1 ? s.runs[s.run]?.title : '';
  return (
    <div className="ct-ctl">
      <div className="ct-segs" role="group" aria-label={s.mode === 'full' ? 'Sessions' : 'Moments'}>
        {s.runs.map((r, k) => (
          <button key={k} style={{ flexGrow: r.weight }} title={r.title} aria-label={r.title} aria-current={k === s.run ? 'step' : undefined}
            onClick={(e) => { const b = e.currentTarget.getBoundingClientRect(), x = e.clientX ? (e.clientX - b.left) / b.width : 0; player.goRun(k, s.runs.length < 4 || k === s.run ? x : 0); }}>
            <i><em style={{ transform: `scaleX(${k < s.run ? 1 : k === s.run ? inRun : 0})` }} /></i>
          </button>
        ))}
      </div>
      <div className="ct-keys">
        <button onClick={() => player.step(-1)} aria-label="Line before"><Icon name="prev" /></button>
        <button className="ct-play" onClick={() => player.play()} aria-label={s.playing ? 'Pause' : 'Play'}><Icon name={s.playing ? 'pause' : 'play'} /></button>
        <button onClick={() => player.step(1)} aria-label="Next line"><Icon name="next" /></button>
        <p className="ct-now"><b>{title}</b><span>{s.playing || s.sound === 'off' || s.sound === 'none' ? s.sound === 'on' && s.tape && !s.tape.sure ? 'Original tape, place estimated' : SOUND[s.sound] : s.tape ? 'Paused' : SOUND.none}{s.sound === 'failed' ? <>. <button className="ct-again" onClick={() => player.retry()}>Try the tape again</button></> : ''}</span></p>
        <button onClick={() => player.setSound(!s.wantSound)} aria-pressed={s.wantSound} aria-label={s.wantSound ? 'Turn the sound off' : 'Turn the sound on'}><Icon name={s.wantSound ? 'sound' : 'mute'} /></button>
        {scene.stops.length > 0 && <button className="ct-mode" onClick={() => player.setMode(s.mode === 'full' ? 'moments' : 'full')}>{s.mode === 'full' ? 'In full' : 'Key moments'}</button>}
      </div>
    </div>
  );
}

type Key = 'ArrowUp' | 'ArrowDown' | 'KeyA' | 'KeyD';
/** walking buttons for touch screens */
function Pad({ press }: { press: (k: Key, on: boolean) => void }) {
  const b = (k: Key, sign: string) => <button onPointerDown={(e) => { e.currentTarget.setPointerCapture?.(e.pointerId); press(k, true); }} onPointerUp={() => press(k, false)} onPointerCancel={() => press(k, false)} onContextMenu={(e) => e.preventDefault()}>{sign}</button>;
  return <div className="ct-pad" aria-hidden="true">{b('ArrowUp', '▲')}{b('KeyA', '◀')}{b('ArrowDown', '▼')}{b('KeyD', '▶')}</div>;
}
