'use client';

// A record (person, place, organisation, document, named event) in the archive's original
// entity-page design, from the new graph: what the testimony says about it, the events told,
// every line that names it (each linked to where it was said), the witnesses, related names.
import { useEffect, useState } from 'react';
import Link from 'next/link';
import PageHero from './PageHero';

type Ev = { w: string; s: number; t: number; a: number; b: number; q: string };
type Rec = {
  id: string; group: string; type: string; subtypes?: string[]; witnessId?: string | null; nameEn: string; nameHe: string | null; aliases: string[];
  summaries: string[]; mentions: number; witnesses: { id: string; nameEn: string; n: number }[];
  evidence: Ev[]; facts: { dir: string; predicate: string; other: string | null; otherName: string | null; literal: string | null; evidence: Ev | null; said?: { role: string; speaker: string } }[];
  events: { event: string; witness: string; titleEn: string; dateStart: string; evidence: Ev | null }[];
  together: { id: string; nameEn: string; group: string; n: number; witnesses: number }[]; togetherNote?: string;
};
type W = { id: string; nameEn: string; nameHe: string };

const TYPES: Record<string, { label: string; icon: string; color: string }> = {
  PERSON: { label: 'Person', icon: '👤', color: 'text-brass' },
  FAMILY: { label: 'Family', icon: '👤', color: 'text-brass' },
  PLACE: { label: 'Location', icon: '📍', color: 'text-blue-400' },
  ORG: { label: 'Organization', icon: '🏛️', color: 'text-purple-400' },
  EVENT: { label: 'Event', icon: '📅', color: 'text-emerald-400' },
  DOC: { label: 'Document', icon: '📄', color: 'text-stone-300' },
  COLLECTIVE: { label: 'Group of people', icon: '👥', color: 'text-brass' },
  OBJECT: { label: 'Object', icon: '🧳', color: 'text-stone-300' },
  WORK: { label: 'Work', icon: '🎵', color: 'text-stone-300' },
};
/** Whose words a fact is read from, when they are not the witness's own answer. */
const SAID: Record<string, string> = { QUESTION: 'question', DEFENCE: 'Defence Counsel', PROSECUTION: 'Prosecution', COURT: 'the Court', OTHER: 'said in court' };
const saidLine = (said: { role: string; speaker: string } | undefined, witness: string) =>
  !said || said.role === 'WITNESS' ? witness
    : said.role === 'ACCUSED' ? 'the Accused, his own account'
    : `${said.role === 'QUESTION' ? 'a question' : said.speaker || SAID[said.role]}, not the witness's words (testimony of ${witness})`;
const PRED = (p: string) => p.toLowerCase().replace(/_/g, ' ');

export default function EntityView({ id, fallback }: { id: string; fallback?: React.ReactNode }) {
  const [r, setR] = useState<Rec | null>(null);
  const [missing, setMissing] = useState(false);
  const [ws, setWs] = useState<Record<string, W>>({});
  const [showAll, setShowAll] = useState(false);

  useEffect(() => {
    setR(null); setMissing(false);
    fetch(`/api/v2/doc?key=r:${encodeURIComponent(id)}`).then(async (x) => (x.ok ? setR(await x.json()) : setMissing(true))).catch(() => setMissing(true));
    fetch('/api/v2/doc?key=witnesses').then((x) => x.json()).then((list: W[]) => setWs(Object.fromEntries(list.map((w) => [w.id, w])))).catch(() => {});
  }, [id]);

  if (missing) {
    if (fallback) return <>{fallback}</>;
    return (
      <main className="min-h-screen flex items-center justify-center pt-20">
        <div className="text-center">
          <h1 className="text-2xl mb-4">Entity Not Found</h1>
          <Link href="/explore" className="text-stone-400 hover:text-stone-200">← Back to Explore</Link>
        </div>
      </main>
    );
  }
  if (!r) {
    return (
      <main className="min-h-screen flex items-center justify-center pt-20">
        <div className="text-center">
          <div className="inline-block w-8 h-8 border-2 border-stone-600 border-t-stone-300 rounded-full animate-spin mb-4" />
          <p className="text-stone-500">Loading entity...</p>
        </div>
      </main>
    );
  }

  const t = TYPES[r.group] || { label: r.group, icon: '•', color: 'text-stone-400' };
  const wName = (w: string) => ws[w]?.nameEn || w;
  const lineHref = (e: Ev) => `/witnesses/${encodeURIComponent(wName(e.w))}#s${e.s}-t${e.t}-en`;
  const sessions = [...new Set(r.evidence.map((e) => e.s))].sort((a, b) => a - b);
  const ev = showAll ? r.evidence : r.evidence.slice(0, 20);
  const related = r.together.reduce((acc, x) => ((acc[x.group] ||= []).push(x), acc), {} as Record<string, Rec['together']>);

  return (
    <main className="min-h-screen">
      <PageHero
        eyebrow={<Link href="/explore" className="hover:text-brass-soft">Explore · {t.label}{r.subtypes?.length ? ` · ${r.subtypes.slice(0, 3).join(', ').toLowerCase().replace(/_/g, ' ')}` : ''}</Link>}
        title={<>{r.nameEn}{r.nameHe && <span className="font-hebrew text-2xl md:text-3xl text-stone-400 ml-3 whitespace-nowrap" lang="he" dir="rtl">{r.nameHe}</span>}</>}
        lede={r.summaries[0] ? r.summaries.slice(0, 2).join(' ') : undefined}
        image="/herobg.jpg"
      >
        {r.aliases.length > 0 && (
          <div className="mb-4 flex flex-wrap items-center gap-2">
            <span className="text-stone-500 text-sm mr-1">Also known as</span>
            {r.aliases.slice(0, 12).map((a, i) => (
              <span key={i} className="px-2.5 py-0.5 rounded-full bg-stone-950/60 border border-stone-700 text-stone-300 text-sm" dir={/[֐-׿]/.test(a) ? 'rtl' : 'ltr'}>{a}</span>
            ))}
          </div>
        )}
        <div className="flex flex-wrap gap-2 text-sm">
          <span className="rounded-full bg-stone-800/80 px-3 py-1 text-stone-200">{r.mentions.toLocaleString()} mention{r.mentions === 1 ? "" : "s"} in testimony</span>
          <span className="rounded-full bg-stone-800/80 px-3 py-1 text-stone-200">{r.witnesses.length} witness{r.witnesses.length === 1 ? '' : 'es'}</span>
          {sessions.length > 0 && <span className="rounded-full bg-stone-800/80 px-3 py-1 text-stone-200">{sessions.length} session{sessions.length === 1 ? '' : 's'}</span>}
        </div>
        {r.witnessId && (
          <div className="mt-6 flex flex-wrap gap-2">
            <Link href={`/t/${r.witnessId}`} className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-brass text-stone-950 text-sm font-medium hover:bg-brass-soft">
              Read {r.nameEn}&rsquo;s testimony <span aria-hidden>&rarr;</span>
            </Link>
          </div>
        )}
      </PageHero>

      {/* Sessions */}
      {sessions.length > 0 && (
        <section className="py-8 border-b border-stone-800 bg-stone-900/30">
          <div className="wrap">
            <h3 className="text-sm text-stone-500 uppercase tracking-wider mb-4">Mentioned in Sessions</h3>
            <div className="flex flex-wrap gap-2">
              {sessions.map((s) => (
                <Link key={s} href={`/s/${s}`} className="px-3 py-1 rounded-full border border-stone-700 text-stone-300 text-sm hover:border-brass hover:text-stone-100">Session {s}</Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* What the testimony says */}
      {(r.facts.length > 0 || r.events.length > 0) && (
        <section className="py-12 border-b border-stone-800">
          <div className="wrap grid lg:grid-cols-2 gap-12">
            {r.facts.length > 0 && (
              <div>
                <h3 className="font-serif text-2xl mb-6">What the testimony says</h3>
                <ul className="space-y-5">
                  {r.facts.slice(0, 60).map((f, n) => {
                    const other = f.other ? <Link className="text-stone-200 hover:text-brass-soft" href={`/explore/${f.other}`}>{f.otherName || f.other}</Link> : <span className="text-stone-200">{f.literal}</span>;
                    return (
                      <li key={n} className="border-l-2 border-stone-700 pl-4">
                        <p>
                          {f.dir === 'out' ? <span className="text-stone-200">{r.nameEn}</span> : other}
                          <span className="text-brass/80 mx-2 text-sm">{PRED(f.predicate)}</span>
                          {f.dir === 'out' ? other : <span className="text-stone-200">{r.nameEn}</span>}
                        </p>
                        {f.evidence && (
                          <Link href={lineHref(f.evidence)} className="block text-sm text-stone-400 hover:text-stone-200 mt-1">
                            “{f.evidence.q}” <span className="text-stone-600">— {saidLine(f.said, wName(f.evidence.w))}, session {f.evidence.s}</span>
                          </Link>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}
            {r.events.length > 0 && (
              <div>
                <h3 className="font-serif text-2xl mb-6">Events told in testimony</h3>
                <ul className="space-y-4">
                  {[...r.events].sort((a, b) => (a.dateStart || '9999').localeCompare(b.dateStart || '9999')).slice(0, 40).map((e, n) => (
                    <li key={n} className="border-l-2 border-stone-700 pl-4">
                      <Link href={e.evidence ? lineHref(e.evidence) : `/witnesses/${encodeURIComponent(wName(e.witness))}`} className="text-stone-200 hover:text-brass-soft">{e.titleEn}</Link>
                      <p className="text-stone-500 text-sm">{e.dateStart ? `${e.dateStart} · ` : ''}{wName(e.witness)}</p>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </section>
      )}

      {/* Witnesses */}
      {r.witnesses.length > 0 && (
        <section className="py-12 border-b border-stone-800">
          <div className="wrap">
            <h3 className="font-serif text-2xl mb-6">Witnesses who mentioned this {t.label.toLowerCase()}</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {r.witnesses.map((w) => (
                <Link key={w.id} href={`/witnesses/${encodeURIComponent(w.nameEn)}`} className="block rounded-2xl border border-stone-800 bg-stone-900 hover:border-brass/60 transition-colors p-4">
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="text-xs text-stone-600 uppercase"><span className="text-brass mr-2">👤</span>Witness</span>
                    <span className="text-xs text-stone-500">{w.n} mention{w.n === 1 ? '' : 's'}</span>
                  </div>
                  <p className="text-stone-200 font-medium">{w.nameEn}</p>
                  {ws[w.id]?.nameHe && <p className="text-stone-500 text-sm" dir="rtl">{ws[w.id].nameHe}</p>}
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Every line that names it */}
      {r.evidence.length > 0 && (
        <section className="py-12 border-b border-stone-800 bg-stone-900/20">
          <div className="wrap">
            <h3 className="font-serif text-2xl mb-6">In the witnesses’ words</h3>
            <ul className="grid md:grid-cols-2 gap-x-10 gap-y-5">
              {ev.map((e, n) => (
                <li key={n} className="border-l-2 border-stone-800 hover:border-brass pl-4">
                  <Link href={lineHref(e)} className="block">
                    <p className="text-stone-300 leading-relaxed">“{e.q}”</p>
                    <p className="text-xs text-stone-500 mt-1">{wName(e.w)} · session {e.s}</p>
                  </Link>
                </li>
              ))}
            </ul>
            {r.evidence.length > 20 && !showAll && (
              <button onClick={() => setShowAll(true)} className="rounded-lg mt-8 border border-stone-700 px-4 py-2 text-sm text-stone-300 hover:border-stone-500">Show all {r.evidence.length}</button>
            )}
          </div>
        </section>
      )}

      {/* Related */}
      {r.together.length > 0 && (
        <section className="py-12 border-b border-stone-800">
          <div className="wrap">
            <h3 className="font-serif text-2xl mb-2">Related records</h3>
            {r.togetherNote && <p className="text-stone-600 text-sm mb-6">{r.togetherNote}</p>}
            {Object.entries(related).map(([g, list]) => {
              const info = TYPES[g] || { label: g, icon: '•', color: 'text-stone-400' };
              return (
                <div key={g} className="mb-8 last:mb-0">
                  <div className="flex items-center gap-2 mb-4">
                    <span className={info.color}>{info.icon}</span>
                    <span className="text-stone-500 text-sm uppercase tracking-wider">{info.label}s</span>
                  </div>
                  <div className="flex flex-wrap gap-3">
                    {list.map((x) => (
                      <Link key={x.id} href={`/explore/${encodeURIComponent(x.id)}`} className="rounded-full px-4 py-1.5 text-sm border border-stone-700 bg-stone-900/60 text-stone-200 hover:border-brass/60 hover:text-brass-soft transition-colors">
                        {x.nameEn}
                      </Link>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      <section className="py-8">
        <p className="wrap text-stone-500 text-xs leading-relaxed">
          Every quote above is from the court transcript and opens where it was said. Names and relations were read by a model and checked against the quoted line.
        </p>
      </section>
      <footer className="py-8 px-6 border-t border-stone-800">
        <div className="wrap">
          <Link href="/explore" className="inline-flex rounded-full border border-stone-700 px-4 py-2 text-sm text-stone-300 hover:border-brass/60 hover:text-brass-soft">← Back to Explore</Link>
        </div>
      </footer>
    </main>
  );
}
