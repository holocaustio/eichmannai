'use client';

// Who is in the room. Choosing someone takes the camera to them; nobody is switched on or off here.
import { GROUPS, PEOPLE, VIEWS } from '../engine/cast';
import type { Scene } from '../play/script';

export function PeoplePanel({ scene, speaking, walking, onMeet, onView, onWalk }: { scene: Scene; speaking: string | null; walking: boolean; onMeet: (id: string) => void; onView: (id: string) => void; onWalk: () => void }) {
  const stand = scene.act === 'witnesses' ? [{ id: scene.woman ? 'witness_f' : 'witness_m', name: scene.title, role: 'On the witness stand' }] : [];
  return (
    <>
      <h2>Look around</h2>
      <div className="ct-scroll">
        <div className="ct-chips">{VIEWS.map((v) => <button key={v.id} className="ct-btn" onClick={() => onView(v.id)}>{v.label}</button>)}<button className="ct-btn" aria-pressed={walking} onClick={onWalk}>Walk around</button></div>
        {GROUPS.map((g) => { const l = g.id === 'witness' ? stand : PEOPLE.filter((p) => p.group === g.id); return !l.length ? null : (
          <section key={g.id} className="ct-group"><h3>{g.label}</h3>
            <ul>{l.map((p) => <li key={p.id}><button onClick={() => onMeet(p.id)}><b>{p.name}</b><span>{p.id === speaking || (speaking === 'witness' && g.id === 'witness') ? 'Speaking now' : p.role}</span></button></li>)}</ul>
          </section>
        ); })}
      </div>
    </>
  );
}
