'use client';

// A testimony, read in English and Hebrew side by side, turn by turn, from the court
// transcript. Names link to their records; ?hl= highlights search terms; #s27-t413-en
// opens the exact line.
import { Suspense, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useParams, useSearchParams } from 'next/navigation';
import MarkedText from '../../components/MarkedText';
import { foldQuery } from '@/lib/fold';

type Side = { s: number; i: number; sp: string | null; k: string; text: string; int?: string; page?: number; marks: [number, number, string, string?][] };
type Row = { en?: Side; he?: Side };
type Ev = { s: number; t: number; a: number; b: number; q: string; w?: string };
type Meta = {
  witnessId: string; nameEn: string; nameHe: string; role: string; sessions: number[]; rowSessions: number[];
  card: { summaryEn?: string; witnessBackgroundEn?: string; topics?: string[]; keyMoments?: { titleEn: string; evidenceQuote: string; at: { session: number; turn: number } | null }[];
    eichmannConnection?: { summaryEn?: string; evidenceQuote?: string; at?: { session: number; turn: number } | null }; sessionCards?: { session: number; summaryEn: string }[] };
  facts: { subject: string; subjectName: string; predicate: string; object: string | null; objectName: string; evidence: Ev | null; question: string | null }[];
  events: { id: string; type: string; titleEn: string; summaryEn: string; dateText: string; dateStart: string; placeName: string | null; evidence: Ev | null }[];
  entities: { id: string; nameEn: string; nameHe: string | null; group: string; n: number }[];
};

const PRED = (p: string) => p.toLowerCase().replace(/_/g, ' ');
const anchorOf = (s: number, t: number, lang = 'en') => `s${s}-t${t}-${lang}`;

function Reader() {
  const { id } = useParams<{ id: string }>();
  const sp = useSearchParams();
  const hl = sp.get('hl') || '';
  const terms = useMemo(() => (hl ? [foldQuery(hl), ...foldQuery(hl).split(' ').filter((w) => w.length >= 3)] : []), [hl]);
  const [meta, setMeta] = useState<Meta | null>(null);
  const [missing, setMissing] = useState(false);
  const [session, setSession] = useState<number | null>(null);
  const [rows, setRows] = useState<Record<number, Row[]>>({});
  const [tab, setTab] = useState<'read' | 'facts' | 'events' | 'names'>('read');
  const [langs, setLangs] = useState<'both' | 'en' | 'he'>('both');

  useEffect(() => {
    fetch(`/api/v2/doc?key=t:${id}`).then(async (r) => (r.ok ? setMeta(await r.json()) : setMissing(true)));
  }, [id]);

  // which session to open: the one in the link, else the first (a long testimony is read a session at a time)
  useEffect(() => {
    if (!meta) return;
    const m = typeof window !== 'undefined' ? window.location.hash.match(/^#s(\d+)-t\d+/) : null;
    setSession(m && meta.rowSessions.includes(Number(m[1])) ? Number(m[1]) : meta.rowSessions[0]);
  }, [meta]);

  const long = (meta?.rowSessions.length || 0) > 4;
  const toLoad = useMemo(() => (!meta || session === null ? [] : long ? [session] : meta.rowSessions), [meta, session, long]);
  useEffect(() => {
    for (const s of toLoad) {
      if (rows[s]) continue;
      fetch(`/api/v2/doc?key=t:${id}:${s}`).then((r) => r.json()).then((d) => setRows((prev) => ({ ...prev, [s]: d })));
    }
  }, [toLoad, id, rows]);

  // jump to the line in the link once it is on the page
  const ready = toLoad.every((s) => rows[s]);
  useEffect(() => {
    if (!ready || typeof window === 'undefined' || !window.location.hash) return;
    const el = document.getElementById(window.location.hash.slice(1)) || document.getElementById(window.location.hash.slice(1).replace(/-(en|he)$/, '-en'));
    if (el) { el.scrollIntoView({ block: 'center' }); el.classList.add('ring-1', 'ring-amber-300/60', 'bg-amber-300/5'); }
  }, [ready]);

  const goTo = (ev: { s: number; t: number } | null | undefined) => {
    if (!ev) return;
    setTab('read');
    if (long) setSession(ev.s);
    window.history.replaceState(null, '', `#${anchorOf(ev.s, ev.t)}`);
    setTimeout(() => {
      const el = document.getElementById(anchorOf(ev.s, ev.t));
      if (el) { el.scrollIntoView({ block: 'center' }); el.classList.add('ring-1', 'ring-amber-300/60'); }
    }, 400);
  };

  if (missing) return <main className="min-h-screen pt-32 px-6 text-center text-stone-400">This testimony is not in the archive.</main>;
  if (!meta) return <main className="min-h-screen pt-32 px-6 text-center text-stone-500">Loading testimony…</main>;
  const c = meta.card || {};
  const tabBtn = (k: typeof tab, label: string) => (
    <button onClick={() => setTab(k)} className={`px-4 py-2 text-xs tracking-[0.15em] uppercase border-b ${tab === k ? 'border-stone-200 text-stone-100' : 'border-transparent text-stone-500 hover:text-stone-300'}`}>{label}</button>
  );

  return (
    <main className="min-h-screen pt-28 pb-24 px-4 md:px-8">
      <div className="max-w-7xl mx-auto">
        <header className="max-w-4xl mb-10">
          <p className="text-stone-500 text-xs tracking-[0.3em] uppercase mb-3">
            {meta.role === 'ACCUSED' ? 'The Accused testifies' : 'Testimony'} · Session{meta.sessions.length > 1 ? 's' : ''} {meta.sessions.length > 3 ? `${meta.sessions[0]}–${meta.sessions.at(-1)}` : meta.sessions.join(', ')}
          </p>
          <h1 className="font-serif text-4xl md:text-5xl font-light">{meta.nameEn}</h1>
          <p className="font-serif text-2xl text-stone-400 mt-2"><span dir="rtl">{meta.nameHe}</span></p>
          {c.summaryEn && <p className="mt-6 text-stone-300 text-lg leading-relaxed font-light">{c.summaryEn}</p>}
          {c.witnessBackgroundEn && <p className="mt-3 text-stone-500 leading-relaxed">{c.witnessBackgroundEn}</p>}
          {c.keyMoments && c.keyMoments.length > 0 && (
            <div className="mt-6 flex flex-wrap gap-2">
              {c.keyMoments.filter((k) => k.at).slice(0, 8).map((k, n) => (
                <button key={n} onClick={() => goTo(k.at && { s: k.at.session, t: k.at.turn })} className="border border-stone-800 hover:border-stone-500 px-3 py-1.5 text-sm text-stone-300" title={k.evidenceQuote}>
                  {k.titleEn}
                </button>
              ))}
            </div>
          )}
        </header>

        <nav className="flex flex-wrap items-center gap-1 border-b border-stone-800 mb-8 sticky top-[60px] pt-2 bg-stone-950 backdrop-blur z-20">
          {tabBtn('read', 'Read the testimony')}
          {tabBtn('facts', `Facts · ${meta.facts.length}`)}
          {tabBtn('events', `Events · ${meta.events.length}`)}
          {tabBtn('names', `Names · ${meta.entities.length}`)}
          {tab === 'read' && (
            <span className="ml-auto flex gap-1 text-xs">
              {(['both', 'en', 'he'] as const).map((l) => (
                <button key={l} onClick={() => setLangs(l)} className={`px-2 py-1 border ${langs === l ? 'border-stone-400 text-stone-100' : 'border-stone-800 text-stone-500'}`}>{l === 'both' ? 'EN | HE' : l === 'en' ? 'English' : 'עברית'}</button>
              ))}
            </span>
          )}
        </nav>

        {tab === 'read' && (
          <>
            {long && (
              <div className="flex flex-wrap gap-1 mb-6">
                {meta.rowSessions.map((s) => (
                  <button key={s} onClick={() => setSession(s)} className={`px-2.5 py-1 text-xs border ${session === s ? 'border-stone-300 text-stone-100' : 'border-stone-800 text-stone-500 hover:border-stone-600'}`}>Session {s}</button>
                ))}
              </div>
            )}
            {long && session !== null && c.sessionCards?.find((x) => x.session === session) && (
              <p className="max-w-4xl text-stone-400 mb-8 leading-relaxed">{c.sessionCards.find((x) => x.session === session)!.summaryEn}</p>
            )}
            {!ready && <p className="text-stone-500">Loading the transcript…</p>}
            {toLoad.map((s) => rows[s] && (
              <section key={s} className="mb-12">
                {!long && meta.rowSessions.length > 1 && <h2 className="text-stone-500 text-xs tracking-[0.3em] uppercase mb-4">Session {s}</h2>}
                <div className="space-y-1">
                  {rows[s].map((r, n) => {
                    const int = r.en?.int || r.he?.int;
                    return (
                      <div key={n} className={`grid ${langs === 'both' ? 'md:grid-cols-2' : ''} gap-x-10 ${int ? 'opacity-60' : ''}`}>
                        {langs !== 'he' && (
                          <div id={r.en ? anchorOf(r.en.s, r.en.i, 'en') : undefined} className="py-2 px-2 rounded scroll-mt-40">
                            {r.en && (
                              <p className="leading-relaxed text-stone-200">
                                {r.en.sp && <span className={`text-xs tracking-wide mr-2 ${r.en.k === 'Q' ? 'text-sky-300/70' : r.en.k === 'A' ? 'text-amber-200/70' : 'text-stone-500'}`}>{r.en.sp}{r.en.sp.length > 2 ? ':' : '.'}</span>}
                                <MarkedText text={r.en.text} marks={r.en.marks} terms={terms} />
                              </p>
                            )}
                          </div>
                        )}
                        {langs !== 'en' && (
                          <div id={r.he ? anchorOf(r.he.s, r.he.i, 'he') : undefined} dir="rtl" className="py-2 px-2 rounded scroll-mt-40">
                            {r.he && (
                              <p className="leading-relaxed text-stone-300 text-right">
                                {r.he.sp && <span className={`text-xs ml-2 ${r.he.k === 'Q' ? 'text-sky-300/70' : r.he.k === 'A' ? 'text-amber-200/70' : 'text-stone-500'}`}>{r.he.sp}:</span>}
                                <MarkedText text={r.he.text} marks={r.he.marks} terms={terms} />
                              </p>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </section>
            ))}
          </>
        )}

        {tab === 'facts' && (
          <ul className="max-w-4xl space-y-5">
            {meta.facts.map((f, n) => (
              <li key={n} className="border-l border-stone-800 pl-4">
                <p className="text-stone-200">
                  <Link href={`/e/${f.subject}`} className="hover:text-amber-100">{f.subjectName}</Link>
                  <span className="text-stone-500 mx-2 text-sm">{PRED(f.predicate)}</span>
                  {f.object ? <Link href={`/e/${f.object}`} className="hover:text-amber-100">{f.objectName}</Link> : <span>{f.objectName}</span>}
                </p>
                {f.evidence && (
                  <button onClick={() => goTo(f.evidence)} className="text-left text-sm text-stone-400 hover:text-stone-200 mt-1">
                    {f.question && <span className="block text-stone-500">Q. {f.question.slice(0, 220)}</span>}
                    “{f.evidence.q}” <span className="text-stone-600">— session {f.evidence.s}</span>
                  </button>
                )}
              </li>
            ))}
          </ul>
        )}

        {tab === 'events' && (
          <ul className="max-w-4xl space-y-5">
            {[...meta.events].sort((a, b) => (a.dateStart || '9999').localeCompare(b.dateStart || '9999')).map((e) => (
              <li key={e.id} className="border-l border-stone-800 pl-4">
                <p className="text-xs text-stone-500 tracking-wide">{e.dateText || e.dateStart || 'Undated'}{e.placeName ? ` · ${e.placeName}` : ''} · {PRED(e.type)}</p>
                <p className="text-stone-200">{e.titleEn}</p>
                <p className="text-stone-400 text-sm">{e.summaryEn}</p>
                {e.evidence && <button onClick={() => goTo(e.evidence)} className="text-left text-sm text-stone-500 hover:text-stone-200 mt-1">“{e.evidence.q}”</button>}
              </li>
            ))}
          </ul>
        )}

        {tab === 'names' && (
          <div className="max-w-5xl grid sm:grid-cols-2 md:grid-cols-3 gap-x-8 gap-y-1">
            {meta.entities.map((e) => (
              <Link key={e.id} href={`/e/${e.id}`} className="flex justify-between gap-3 py-1 text-stone-300 hover:text-amber-100">
                <span className="truncate">{e.nameEn}{e.nameHe ? <span className="text-stone-500 ml-2" dir="rtl">{e.nameHe}</span> : null}</span>
                <span className="text-stone-600 text-sm">{e.n}</span>
              </Link>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}

export default function TestimonyPage() {
  return (
    <Suspense fallback={<main className="min-h-screen pt-32" />}>
      <Reader />
    </Suspense>
  );
}
