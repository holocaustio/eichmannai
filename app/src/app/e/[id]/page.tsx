'use client';

// A record: a person, place, organisation, document or named event, with every line of
// testimony that names it, what the witnesses said about it, and what is named beside it.
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';

type Ev = { w: string; s: number; t: number; a: number; b: number; q: string };
type Rec = {
  id: string; group: string; type: string; subtypes?: string[]; nameEn: string; nameHe: string | null; aliases: string[];
  summaries: string[]; mentions: number; witnesses: { id: string; nameEn: string; n: number }[];
  evidence: Ev[]; facts: { dir: string; predicate: string; other: string | null; otherName: string | null; literal: string | null; evidence: Ev | null; question: string | null }[];
  events: { event: string; witness: string; role: string; type: string; titleEn: string; dateStart: string; evidence: Ev | null }[];
  together: { id: string; nameEn: string; group: string; n: number; witnesses: number }[]; togetherNote?: string;
};
const GROUP: Record<string, string> = { PERSON: 'Person', PLACE: 'Place', ORG: 'Organisation', DOC: 'Document', EVENT: 'Event', FAMILY: 'Family' };
const lineHref = (e: Ev) => `/t/${e.w}#s${e.s}-t${e.t}-en`;
const PRED_OUT = (p: string) => p.toLowerCase().replace(/_/g, ' ');

export default function EntityPage() {
  const { id } = useParams<{ id: string }>();
  const [r, setR] = useState<Rec | null>(null);
  const [missing, setMissing] = useState(false);
  const [names, setNames] = useState<Record<string, string>>({});
  const [showAll, setShowAll] = useState(false);

  useEffect(() => {
    fetch(`/api/v2/doc?key=r:${id}`).then(async (x) => (x.ok ? setR(await x.json()) : setMissing(true)));
    fetch('/api/v2/doc?key=witnesses').then((x) => x.json()).then((ws: { id: string; nameEn: string }[]) => setNames(Object.fromEntries(ws.map((w) => [w.id, w.nameEn]))));
  }, [id]);

  if (missing) return <main className="min-h-screen pt-32 px-6 text-center text-stone-400">No record for this name.</main>;
  if (!r) return <main className="min-h-screen pt-32 px-6 text-center text-stone-500">Loading…</main>;
  const ev = showAll ? r.evidence : r.evidence.slice(0, 25);

  return (
    <main className="min-h-screen pt-28 pb-24 px-6">
      <div className="max-w-6xl mx-auto">
        <header className="mb-12 max-w-4xl">
          <p className="text-stone-500 text-xs tracking-[0.3em] uppercase mb-3">{GROUP[r.group] || r.group}{r.subtypes?.length ? ` · ${r.subtypes.slice(0, 3).join(', ').toLowerCase()}` : ''}</p>
          <h1 className="font-serif text-4xl md:text-5xl font-light">{r.nameEn}</h1>
          {r.nameHe && <p className="font-serif text-2xl text-stone-400 mt-2"><span dir="rtl">{r.nameHe}</span></p>}
          {r.aliases.length > 0 && <p className="text-stone-500 text-sm mt-3">Also: {r.aliases.slice(0, 10).join(' · ')}</p>}
          <p className="text-stone-400 mt-6">
            Named {r.mentions.toLocaleString()} time{r.mentions === 1 ? '' : 's'} by {r.witnesses.length} witness{r.witnesses.length === 1 ? '' : 'es'}.
          </p>
          {r.summaries[0] && <p className="text-stone-300 mt-3 leading-relaxed">{r.summaries.slice(0, 2).join(' ')}</p>}
        </header>

        <div className="grid md:grid-cols-[1fr_300px] gap-12">
          <section>
            {r.facts.length > 0 && (
              <>
                <h2 className="text-stone-500 text-xs tracking-[0.3em] uppercase mb-4">What the testimony says</h2>
                <ul className="space-y-4 mb-12">
                  {r.facts.slice(0, 60).map((f, n) => (
                    <li key={n} className="border-l border-stone-800 pl-4">
                      <p className="text-stone-200">
                        {f.dir === 'out' ? <span>{r.nameEn}</span> : f.other ? <Link className="hover:text-amber-100" href={`/e/${f.other}`}>{f.otherName || f.other}</Link> : null}
                        <span className="text-stone-500 mx-2 text-sm">{PRED_OUT(f.predicate)}</span>
                        {f.dir === 'out' ? (f.other ? <Link className="hover:text-amber-100" href={`/e/${f.other}`}>{f.otherName || f.other}</Link> : <span>{f.literal}</span>) : <span>{r.nameEn}</span>}
                      </p>
                      {f.evidence && (
                        <Link href={lineHref(f.evidence)} className="block text-sm text-stone-400 hover:text-stone-200 mt-1">
                          “{f.evidence.q}” <span className="text-stone-600">— {names[f.evidence.w] || f.evidence.w}, session {f.evidence.s}</span>
                        </Link>
                      )}
                    </li>
                  ))}
                </ul>
              </>
            )}

            {r.events.length > 0 && (
              <>
                <h2 className="text-stone-500 text-xs tracking-[0.3em] uppercase mb-4">Events told in testimony</h2>
                <ul className="space-y-3 mb-12">
                  {[...r.events].sort((a, b) => (a.dateStart || '9999').localeCompare(b.dateStart || '9999')).slice(0, 40).map((e, n) => (
                    <li key={n}>
                      <Link href={e.evidence ? lineHref(e.evidence) : `/t/${e.witness}`} className="text-stone-200 hover:text-amber-100">{e.titleEn}</Link>
                      <span className="text-stone-500 text-sm ml-2">{e.dateStart || ''} · {names[e.witness] || e.witness}</span>
                    </li>
                  ))}
                </ul>
              </>
            )}

            <h2 className="text-stone-500 text-xs tracking-[0.3em] uppercase mb-4">Where it is named</h2>
            <ul className="space-y-4">
              {ev.map((e, n) => (
                <li key={n} className="border-l border-stone-800 pl-4 hover:border-stone-500">
                  <Link href={lineHref(e)} className="block">
                    <p className="text-stone-300 leading-relaxed">“{e.q}”</p>
                    <p className="text-xs text-stone-500 mt-1">{names[e.w] || e.w} · session {e.s}</p>
                  </Link>
                </li>
              ))}
            </ul>
            {r.evidence.length > 25 && !showAll && (
              <button onClick={() => setShowAll(true)} className="mt-6 border border-stone-700 px-4 py-2 text-sm text-stone-300 hover:border-stone-500">Show all {r.evidence.length}</button>
            )}
          </section>

          <aside className="space-y-10">
            <div>
              <h2 className="text-stone-500 text-xs tracking-[0.3em] uppercase mb-3">Witnesses who name it</h2>
              <ul className="space-y-1">
                {r.witnesses.map((w) => (
                  <li key={w.id}><Link href={`/t/${w.id}`} className="flex justify-between text-sm text-stone-300 hover:text-amber-100"><span>{w.nameEn}</span><span className="text-stone-600">{w.n}</span></Link></li>
                ))}
              </ul>
            </div>
            {r.together.length > 0 && (
              <div>
                <h2 className="text-stone-500 text-xs tracking-[0.3em] uppercase mb-1">Mentioned together</h2>
                <p className="text-stone-600 text-xs mb-3">{r.togetherNote}</p>
                <ul className="space-y-1">
                  {r.together.map((t) => (
                    <li key={t.id}><Link href={`/e/${t.id}`} className="flex justify-between text-sm text-stone-300 hover:text-amber-100"><span>{t.nameEn}</span><span className="text-stone-600">{t.witnesses} witn.</span></Link></li>
                  ))}
                </ul>
              </div>
            )}
            <p className="text-stone-600 text-xs leading-relaxed">Every line above is quoted from the court transcript and links to where it was said. Names and relations were read by a model and checked against the quoted line.</p>
          </aside>
        </div>
      </div>
    </main>
  );
}
