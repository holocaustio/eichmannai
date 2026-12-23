'use client';

// The whole trial in order: five parts, and inside the second the 109 witnesses with their photographs.
import { useEffect, useMemo, useRef, useState } from 'react';
import type { Scene, Script } from '../play/script';

const fold = (t: string) => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
export function RunningOrder({ script, scene, seen, onPick }: { script: Script; scene: Scene; seen: string[]; onPick: (id: string) => void }) {
  const { acts, scenes, dates } = script.prog, [act, setAct] = useState(scene.act), [q, setQ] = useState(''), done = useMemo(() => new Set(seen), [seen]);
  const box = useRef<HTMLDivElement>(null); useEffect(() => { box.current?.querySelector('[aria-current]')?.scrollIntoView({ block: 'center' }); }, [scene.id]);
  const people = useMemo(() => { const w = fold(q.trim()).split(/\s+/).filter(Boolean); return scenes.filter((x) => x.act === 'witnesses' && w.every((t) => fold(`${x.title} ${x.he} ${x.topics?.join(' ')} ${x.note}`).includes(t))); }, [scenes, q]);
  const year = (s: number) => { const d = dates[s]?.split('/')[0]; return d ? new Date(d + 'T00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' }) : ''; };
  return (
    <>
      <h2>The trial</h2>
      <div className="ct-scroll" ref={box}>
        {acts.map((a) => (
          <section key={a.id} className="ct-act">
            <h3><button aria-expanded={act === a.id} onClick={() => setAct(act === a.id ? '' : a.id)}><b>{a.title}</b><span>{a.note}</span></button></h3>
            {act === a.id && (a.id === 'witnesses' ? (
              <>
                <input className="ct-find" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="A name, a place, a camp" aria-label="Find a witness" />
                {!people.length && <p className="ct-none">No witness matches “{q}”.</p>}
                <ul className="ct-faces">{people.map((x) => (
                  <li key={x.id}><button aria-current={x.id === scene.id || undefined} className={done.has(x.id) ? 'seen' : ''} onClick={() => onPick(x.id)}>
                    {/* the site's own photographs, already small */}
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    {x.photo ? <img src={`/images/witnesses/${x.photo}.jpg`} alt="" loading="lazy" width={72} height={90} /> : <i aria-hidden="true" />}
                    <span><b>{x.title}</b><small>{year(x.parts[0].s)}{x.topics?.length ? `. ${x.topics.slice(0, 2).join(', ')}` : ''}</small></span>
                  </button></li>
                ))}</ul>
              </>
            ) : (
              <ol className="ct-list">{scenes.filter((x) => x.act === a.id).map((x) => <li key={x.id}><button aria-current={x.id === scene.id || undefined} className={done.has(x.id) ? 'seen' : ''} onClick={() => onPick(x.id)}><b>{x.title}</b><small>{x.note}</small></button></li>)}</ol>
            ))}
          </section>
        ))}
      </div>
    </>
  );
}
