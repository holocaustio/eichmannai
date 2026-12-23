'use client';

// The courtroom in 3D: the room, the people one by one, and ready-made moments.
import Link from 'next/link';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { GROUPS, PEOPLE, SCENES, VIEWS, type Person } from './engine/cast';
import type { Court } from './engine/court';
import lightmaps from './engine/lightmaps.json';
import './courtroom.css';

type State = Record<string, { on: boolean; up: boolean }>;
const blank = (): State => Object.fromEntries(PEOPLE.map((p) => [p.id, { on: false, up: !!p.stands }]));
/** who is in the room, and on their feet, at a given moment */
const arrange = (id: string): State => {
  const s = SCENES.find((x) => x.id === id)!, n = blank();
  for (const p of PEOPLE) { n[p.id].on = (s.show === 'all' || s.show.includes(p.group)) && !s.hide?.includes(p.id); if (!p.stands) n[p.id].up = !!s.stand?.includes(p.id); }
  return n;
};
const BY = new Map(PEOPLE.map((p) => [p.id, p]));

export default function Courtroom({ assets }: { assets?: (name: string) => string }) {
  const host = useRef<HTMLDivElement>(null), tag = useRef<HTMLDivElement>(null), court = useRef<Court | null>(null);
  const [ready, setReady] = useState(false), [load, setLoad] = useState(0), [error, setError] = useState('');
  const [state, setState] = useState<State>(() => arrange('session')), [speaker, setSpeaker] = useState<string | null>(null), [picked, setPicked] = useState<string | null>(null), [tagged, setTagged] = useState<string | null>(null);
  const [scene, setScene] = useState<string | null>('session'), [mono, setMono] = useState(false), [walk, setWalk] = useState(false), [seat, setSeat] = useState<string | null>(null), [open, setOpen] = useState(false), [full, setFull] = useState(false);
  const shell = useRef<HTMLDivElement>(null);

  // the model follows the state of the page
  const sync = useCallback((s: State, sp: string | null) => { const c = court.current; if (!c) return; for (const id in s) { c.show(id, s[id].on); c.stand(id, s[id].up); } c.speak(sp); }, []);
  useEffect(() => { if (ready) sync(state, speaker); }, [ready, state, speaker, sync]);
  useEffect(() => { court.current?.select(picked); court.current?.inset(picked && window.innerWidth <= 900 && window.innerHeight > window.innerWidth ? 0.24 : 0); }, [picked, ready]);

  const pick = useRef<(id: string | null) => void>(() => {});
  useEffect(() => { pick.current = (id) => setPicked(id); }, []);

  useEffect(() => {
    let c: Court | null = null, gone = false;
    (async () => {
      const { Court } = await import('./engine/court'); if (gone || !host.current) return;
      const coarse = window.matchMedia('(pointer: coarse)').matches; const base = (process.env.NEXT_PUBLIC_COURTROOM_ASSETS || '/courtroom').replace(/\/$/, '');
      c = new Court(host.current, assets ?? ((n) => `${base}/${n}`), lightmaps, {
        progress: setLoad, pick: (id) => pick.current(id), hover: () => {},
        tag: (id, x, y) => { setTagged(id); if (tag.current) tag.current.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-100%)`; },
      }, coarse ? 'low' : 'high');
      await c.load(); if (gone) return; court.current = c; setReady(true);
    })().catch((e) => { console.error(e); if (!gone) setError('The model could not be loaded. It needs a browser with WebGL 2 and a working connection.'); });
    return () => { gone = true; court.current = null; c?.dispose(); };
    // the room is built once
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => { const f = () => setFull(!!document.fullscreenElement); document.addEventListener('fullscreenchange', f); return () => document.removeEventListener('fullscreenchange', f); }, []);

  const run = (id: string) => {
    const s = SCENES.find((x) => x.id === id)!;
    for (const p of PEOPLE) if (p.rise) court.current?.spot(p.id, s.spots?.[p.id] ?? null);
    setState(arrange(id)); setSpeaker(s.speak?.[0] ?? null); setScene(id); setPicked(null); setSeat(null); setWalk(false); court.current?.walk(false); if (s.view) court.current?.view(s.view);
  };
  const toggle = (ids: string[], on: boolean) => {
    setScene(null); setState((s) => { const n = { ...s }; for (const id of ids) n[id] = { ...n[id], on }; if (on && ids.length === 1 && ids[0].startsWith('witness_')) { const o = ids[0] === 'witness_m' ? 'witness_f' : 'witness_m'; n[o] = { ...n[o], on: false }; } return n; });
    if (!on) { if (speaker && ids.includes(speaker)) setSpeaker(null); if (picked && ids.includes(picked)) setPicked(null); }
  };
  const stand = (id: string) => { setScene(null); setState((s) => ({ ...s, [id]: { on: true, up: !s[id].up } })); };
  const speak = (id: string) => { setScene(null); setSpeaker((v) => (v === id ? null : id)); setState((s) => ({ ...s, [id]: { ...s[id], on: true } })); };
  const look = (id: string) => { leave(); setPicked(id); setOpen(false); if (!state[id].on) toggle([id], true); court.current?.focus(id); };
  const sitIn = (id: string) => { setWalk(false); setSeat(id); setPicked(null); setOpen(false); court.current?.sitIn(id); };
  const leave = () => { if (seat) court.current?.leaveSeat(); setSeat(null); };
  const view = (id: string) => { setSeat(null); setWalk(false); court.current?.walk(false); court.current?.view(id); };
  const doWalk = () => { const n = !walk; setSeat(null); setWalk(n); court.current?.walk(n); };
  const doMono = () => { setMono(!mono); court.current?.mono(!mono); };
  const doFull = () => { if (document.fullscreenElement) document.exitFullscreen(); else shell.current?.requestFullscreen?.(); };

  const groups = useMemo(() => GROUPS.map((g) => ({ ...g, people: PEOPLE.filter((p) => p.group === g.id) })), []);
  const p: Person | undefined = picked ? BY.get(picked) : undefined; const t = tagged ? BY.get(tagged) : undefined; const note = SCENES.find((s) => s.id === scene)?.note;

  return (
    <div className={`ct${open ? ' ct-open' : ''}`} ref={shell}>
      <div className="ct-stage" ref={host} />
      <div className="ct-tag" ref={tag} hidden={!t || !ready} aria-hidden="true">{t && <><b>{t.name}</b><span>{t.role}</span></>}</div>

      {!ready && (
        <div className="ct-load" role="status">
          {error ? <p>{error}</p> : <><p>Opening the courtroom</p><div className="ct-bar"><i style={{ transform: `scaleX(${load})` }} /></div></>}
        </div>
      )}

      <aside className="ct-panel" aria-label="People in the courtroom" inert={!ready}>
        <div className="ct-head">
          <h1>The courtroom</h1>
          <p>Beit Ha’am, Jerusalem, 1961. Choose a moment, or bring people in one at a time.</p>
          <button className="ct-x" onClick={() => setOpen(false)} aria-label="Close the panel">×</button>
        </div>
        <div className="ct-scroll">
          <div className="ct-scenes">{SCENES.map((s) => <button key={s.id} aria-pressed={scene === s.id} onClick={() => { run(s.id); setOpen(false); }}>{s.label}</button>)}</div>
          {groups.map((g) => {
            const on = g.people.filter((x) => state[x.id].on).length, ids = g.id === 'witness' ? ['witness_m'] : g.people.map((x) => x.id);
            return (
              <section key={g.id}>
                <div className="ct-group"><h2>{g.label}</h2>{g.people.length > 1 && <button onClick={() => toggle(on ? g.people.map((x) => x.id) : ids, !on)}>{on ? 'Clear' : g.id === 'witness' ? 'Call' : 'Bring in all'}</button>}</div>
                <ul>{g.people.map((x) => (
                  <li key={x.id} className={state[x.id].on ? 'on' : ''}>
                    <button className="ct-sw" role="switch" aria-checked={state[x.id].on} aria-label={`${x.name}, ${x.role}`} onClick={() => toggle([x.id], !state[x.id].on)}><i /></button>
                    <button className="ct-name" onClick={() => look(x.id)}><b>{x.name}</b><span>{x.role}</span></button>
                  </li>
                ))}</ul>
              </section>
            );
          })}
          <details className="ct-about">
            <summary>About this reconstruction</summary>
            <p>The room was modelled from photographs taken during the trial. Measurements are estimates.</p>
            <p>The heads of Eichmann, the three judges, the prosecutors and Servatius were shaped to 1961 press photographs, and their faces are painted from the same pictures. Each is built from a single photograph, so the side the camera did not see mirrors the side it did. Bach and Bar-Or were photographed only in profile: the front of their faces is an estimate. Colour was added by hand where the photograph is black and white. Everyone else, the witnesses included, is a generic figure. Seating changed from day to day.</p>
            <p>Speaking figures move without sound. No words are put in anyone’s mouth: read what was said in the <Link href="/sessions">sessions</Link>.</p>
            <p>Photographs: Israel Government Press Office, 1961, public domain, by way of Wikimedia Commons. Figures built with MakeHuman (CC0).</p>
          </details>
        </div>
      </aside>

      {ready && (
        <>
          <div className="ct-top">
            <button className="ct-people" onClick={() => setOpen(true)}>People and scenes</button>
            <span className="ct-gap" />
            <button aria-pressed={walk} onClick={doWalk}>Walk</button>
            <button aria-pressed={mono} onClick={doMono}>1961 film</button>
            <button className="ct-fs" aria-pressed={full} onClick={doFull}>Full screen</button>
          </div>
          <div className="ct-foot">
            <p className="ct-note" aria-live="polite">{seat ? `You are looking from the seat of ${BY.get(seat)!.name}. Drag to look around.` : walk ? 'Drag to look around. Walk with the arrow keys or W A S D.' : note ?? 'Drag to turn, scroll to come closer, right-drag or two fingers to pan. Click a person to meet them.'}</p>
            <div className="ct-views" role="group" aria-label="Points of view">{seat && <button onClick={() => { leave(); view('balcony'); }}>Leave the seat</button>}{VIEWS.map((v) => <button key={v.id} onClick={() => view(v.id)}>{v.label}</button>)}</div>
          </div>
          {walk && <Pad press={(k, on) => court.current?.press(k, on)} />}
        </>
      )}

      {p && ready && (
        <div className="ct-card" role="dialog" aria-label={p.name}>
          <button className="ct-x" onClick={() => setPicked(null)} aria-label="Close">×</button>
          <h2>{p.name}</h2><p className="ct-role">{p.role}</p>
          {p.about && <p>{p.about}</p>}
          <p className="ct-src">{p.likeness === 'photo' ? 'Head and face built from a 1961 photograph. Whatever the camera did not see is estimated.' : p.likeness === 'profile' ? 'Head and face built from a 1961 photograph taken in profile. The front of the face is an estimate.' : p.id === 'public' ? 'Generic figures.' : 'A generic face, not a portrait.'}</p>
          <div className="ct-acts">
            {!p.stands && p.id !== 'public' && <button onClick={() => stand(p.id)}>{state[p.id].up ? 'Sit down' : 'Stand up'}</button>}
            {p.id !== 'public' && p.group !== 'police' && <button aria-pressed={speaker === p.id} onClick={() => speak(p.id)}>{speaker === p.id ? 'Stop speaking' : 'Speak'}</button>}
            <button onClick={() => sitIn(p.id)}>See from here</button>
            <button onClick={() => court.current?.focus(p.id)}>Come closer</button>
            <button onClick={() => toggle([p.id], false)}>Send out</button>
          </div>
          {p.link && <Link className="ct-link" href={p.link.href}>{p.link.label} →</Link>}
        </div>
      )}
    </div>
  );
}

type Key = 'ArrowUp' | 'ArrowDown' | 'KeyA' | 'KeyD';
/** walking buttons for touch screens */
function Pad({ press }: { press: (k: Key, on: boolean) => void }) {
  const b = (k: Key, sign: string) => (
    <button onPointerDown={(e) => { e.currentTarget.setPointerCapture?.(e.pointerId); press(k, true); }} onPointerUp={() => press(k, false)} onPointerCancel={() => press(k, false)} onContextMenu={(e) => e.preventDefault()}>{sign}</button>
  );
  return <div className="ct-pad" aria-hidden="true">{b('ArrowUp', '▲')}{b('KeyA', '◀')}{b('ArrowDown', '▼')}{b('KeyD', '▶')}</div>;
}
