'use client';

// A witness's testimony: the archive's original page design (portrait hero, AI Guide,
// overview, transcript card, video and names beside it), reading the new aligned court
// transcript from the trial database. English, Hebrew, or both side by side, line by line.
// Names link to their records; ?hl= highlights search terms; #s27-t413-en opens a line.
import { useEffect, useMemo, useState } from 'react';
import SessionAudio, { useTapeCount } from './SessionAudio';
import Link from 'next/link';
import Image from 'next/image';
import { useSearchParams } from 'next/navigation';
import { useAIAssistant } from './AIAssistant';
import MarkedText from './MarkedText';
import { foldQuery } from '@/lib/fold';
import { saidLine, dateNote, type Said } from '@/lib/said';

type Side = { s: number; i: number; sp: string | null; k: string; text: string; int?: string; page?: number; marks: [number, number, string, string?][] };
type Row = { en?: Side; he?: Side };
type Ev = { s: number; t: number; a: number; b: number; q: string; w?: string };
type Meta = {
  witnessId: string; nameEn: string; nameHe: string; role: string; sessions: number[]; rowSessions: number[];
  card: { summaryEn?: string; witnessBackgroundEn?: string; keyMoments?: { titleEn: string; evidenceQuote: string; at: { session: number; turn: number } | null }[];
    sessionCards?: { session: number; summaryEn: string }[] };
  facts: { subject: string; subjectName: string; predicate: string; object: string | null; objectName: string; said?: Said; evidence: Ev | null; question: string | null }[];
  events: { id: string; type: string; titleEn: string; summaryEn: string; dateText: string; dateStart: string; dateBasis?: string | null; said?: Said; placeName: string | null; evidence: Ev | null }[];
  entities: { id: string; nameEn: string; nameHe: string | null; group: string; n: number }[];
};
type Video = { videoId: string; title: string; page?: string };
type Lang = 'en' | 'he' | 'both';

const PRED = (p: string) => p.toLowerCase().replace(/_/g, ' ');
const anchorOf = (s: number, t: number, lang = 'en') => `s${s}-t${t}-${lang}`;
const SWORN = /is sworn|was sworn|הושבע|הצהיר/;

const GROUPS: { key: string; icon: string; color: string; label: string }[] = [
  { key: 'PERSON', icon: '👤', color: 'text-brass', label: 'People' },
  { key: 'PLACE', icon: '📍', color: 'text-blue-400', label: 'Places' },
  { key: 'ORG', icon: '🏛️', color: 'text-purple-400', label: 'Organizations' },
  { key: 'EVENT', icon: '📅', color: 'text-emerald-400', label: 'Events' },
  { key: 'DOC', icon: '📄', color: 'text-stone-300', label: 'Documents' },
  { key: 'COLLECTIVE', icon: '👥', color: 'text-brass', label: 'Groups of people' },
  { key: 'OBJECT', icon: '🧳', color: 'text-stone-300', label: 'Objects' },
  { key: 'WORK', icon: '🎵', color: 'text-stone-300', label: 'Works' },
];

/** One side of a line, in the archive's transcript style. */
function Line({ side: raw, he, terms }: { side: Side; he: boolean; terms: string[] }) {
  // the Hebrew protocol's OCR left a stray mark on some question/answer labels
  const label = raw.sp?.replace(/[ẅ\u0308]/g, '').trim() || null;
  const k = label === 'שאלה' ? 'Q' : label === 'תשובה' ? 'A' : raw.k;
  const side = { ...raw, sp: label, k };
  const text = <MarkedText text={side.text} marks={side.marks} terms={terms} />;
  if (SWORN.test(side.text) && side.text.length < 60) {
    return (
      <div className={`my-4 py-3 px-4 bg-stone-800/50 ${he ? 'border-r-4' : 'border-l-4'} border-brass/70 text-center rounded-md`}>
        <span className="text-brass-soft">{side.text.replace(/[[\]]/g, '').trim()}</span>
      </div>
    );
  }
  if (side.k === 'Q' || side.k === 'A') {
    const label = he ? (side.k === 'Q' ? 'ש.' : 'ת.') : `${side.k}.`;
    return (
      <div className="mt-3 mb-1 flex gap-3">
        <span className="text-brass font-semibold shrink-0 font-sans text-sm pt-1">{label}</span>
        <span className="text-stone-300">{text}</span>
      </div>
    );
  }
  return (
    <div className="mt-4 mb-2">
      {side.sp && <span className={`text-brass font-semibold font-sans text-sm ${he ? 'ml-2' : 'mr-2'}`}>{side.sp}:</span>}
      <span className={side.sp ? 'text-stone-300' : 'text-stone-400'}>{text}</span>
    </div>
  );
}

export default function TestimonyView({ id }: { id: string }) {
  const sp = useSearchParams();
  const hl = sp.get('hl') || '';
  const terms = useMemo(() => (hl ? [foldQuery(hl), ...foldQuery(hl).split(' ').filter((w) => w.length >= 3)] : []), [hl]);
  const [meta, setMeta] = useState<Meta | null>(null);
  const [missing, setMissing] = useState(false);
  const [session, setSession] = useState<number | null>(null);
  const [rows, setRows] = useState<Record<number, Row[]>>({});
  const [tab, setTab] = useState<'read' | 'facts' | 'events'>('read');
  const [lang, setLang] = useState<Lang>('en');
  const [image, setImage] = useState<string | null>(null);
  const [imageError, setImageError] = useState(false);
  const [videos, setVideos] = useState<Record<string, Video[]>>({});
  const [openGroup, setOpenGroup] = useState<string | null>(null);
  const { setContext, openAssistant } = useAIAssistant();
  const tapes = useTapeCount(meta?.sessions || []);

  useEffect(() => {
    fetch(`/api/v2/doc?key=t:${id}`).then(async (r) => (r.ok ? setMeta(await r.json()) : setMissing(true)));
    fetch('/data/witness-images.json?v=3').then((r) => r.json()).then((m: Record<string, string>) => setImage(m[id] || null)).catch(() => {});
    fetch('/data/session-videos.json?v=2').then((r) => r.json()).then((d) => setVideos(d.sessions || {})).catch(() => {});
  }, [id]);

  // which session to open: the one in the link, else the first (a long testimony is read a session at a time)
  useEffect(() => {
    if (!meta) return;
    const h = window.location.hash.match(/^#s(\d+)-t\d+-(en|he)/);
    setSession(h && meta.rowSessions.includes(Number(h[1])) ? Number(h[1]) : meta.rowSessions[0]);
    if (h?.[2] === 'he') setLang('both');
  }, [meta]);

  const long = (meta?.rowSessions.length || 0) > 4;
  const toLoad = useMemo(() => (!meta || session === null ? [] : long ? [session] : meta.rowSessions), [meta, session, long]);
  useEffect(() => {
    for (const s of toLoad) {
      if (rows[s]) continue;
      fetch(`/api/v2/doc?key=t:${id}:${s}`).then((r) => r.json()).then((d) => setRows((prev) => ({ ...prev, [s]: d })));
    }
  }, [toLoad, id, rows]);
  const ready = toLoad.length > 0 && toLoad.every((s) => rows[s]);

  // the AI Guide reads the English transcript on the page
  useEffect(() => {
    if (!ready || !meta) return;
    const text = toLoad.flatMap((s) => rows[s]).map((r) => r.en && `${r.en.sp ? r.en.sp + ': ' : ''}${r.en.text}`).filter(Boolean).join('\n');
    setContext('testimony', text, `${meta.nameEn}'s Testimony`);
  }, [ready, meta, toLoad, rows, setContext]);

  // jump to the line in the link once it is on the page
  useEffect(() => {
    if (!ready || !window.location.hash) return;
    const el = document.getElementById(window.location.hash.slice(1)) || document.getElementById(window.location.hash.slice(1).replace(/-he$/, '-en'));
    if (el) { el.scrollIntoView({ block: 'center' }); el.classList.add('line-selected'); }
  }, [ready, lang]);

  const goTo = (ev: { s: number; t: number } | null | undefined) => {
    if (!ev) return;
    setTab('read');
    if (long) setSession(ev.s);
    window.history.replaceState(null, '', `#${anchorOf(ev.s, ev.t)}`);
    setTimeout(() => {
      const el = document.getElementById(anchorOf(ev.s, ev.t)) || document.getElementById(anchorOf(ev.s, ev.t, 'he'));
      if (el) { el.scrollIntoView({ block: 'center' }); el.classList.add('line-selected'); }
    }, 400);
  };

  if (missing) return <main className="min-h-screen pt-32 px-6 text-center text-stone-400">This testimony is not in the archive.</main>;
  if (!meta) {
    return (
      <main className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="inline-block w-8 h-8 border-2 border-stone-600 border-t-stone-300 rounded-full animate-spin mb-4" />
          <p className="text-stone-500">Loading testimony...</p>
        </div>
      </main>
    );
  }

  const c = meta.card || {};
  const sessionsLabel = meta.sessions.length === 1 ? `Session ${meta.sessions[0]}` : `Sessions ${meta.sessions[0]}–${meta.sessions.at(-1)}`;
  const video = videos[String(long && session ? session : meta.sessions[0])]?.[0];
  const btn = (on: boolean) => `px-3.5 py-1.5 text-sm rounded-lg transition-colors ${on ? 'bg-brass text-stone-950' : 'text-stone-400 hover:text-stone-100'}`;
  const tabBtn = (k: typeof tab, label: string) => (
    <button onClick={() => setTab(k)} className={`text-xs uppercase tracking-wider pb-1 border-b ${tab === k ? 'text-stone-100 border-brass' : 'text-stone-500 border-transparent hover:text-stone-300'}`}>{label}</button>
  );

  return (
    <main className="min-h-screen">
      {/* Title band: who, when, and the two things to do */}
      <section className="relative overflow-hidden border-b border-stone-800 pt-24">
        <div aria-hidden className="absolute inset-0 bg-cover opacity-90" style={{ backgroundImage: 'url(/herobg.jpg)', backgroundPosition: 'center' }} />
        <div aria-hidden className="absolute inset-0 bg-stone-950/70" />
        <div aria-hidden className="absolute inset-0" style={{ background: 'linear-gradient(to bottom, rgba(14,13,11,.35) 0%, rgba(14,13,11,.55) 55%, #0e0d0b 100%)' }} />
        <div className="relative wrap pt-12 pb-12 md:pb-14 flex flex-col items-center gap-5 text-center">
          <div className="relative w-24 h-24 sm:w-32 sm:h-32 rounded-2xl overflow-hidden bg-stone-900 border border-stone-800 shrink-0">
            {image && !imageError ? (
              <Image src={image} alt={meta.nameEn} fill className="object-cover object-top" sizes="144px" onError={() => setImageError(true)} priority />
            ) : (
              <div className="absolute inset-0 bg-cover bg-center opacity-60" style={{ backgroundImage: 'url(/herobg2.jpg)' }} />
            )}
          </div>
          <div className="w-full">
            <p className="text-brass text-xs tracking-[0.25em] uppercase mb-2">{meta.role === 'ACCUSED' ? 'The accused testifies' : 'Witness testimony'}</p>
            <h1 className="font-serif text-3xl sm:text-4xl md:text-5xl leading-tight text-stone-50">{meta.nameEn} <span className="font-hebrew text-2xl md:text-3xl text-stone-400 whitespace-nowrap" lang="he" dir="rtl">{meta.nameHe}</span></h1>
            <div className="mt-3 flex flex-wrap justify-center gap-2 text-xs">
              {meta.sessions.length <= 3
                ? meta.sessions.map((s) => <Link key={s} href={`/s/${s}`} className="px-2.5 py-1 rounded-full border border-stone-700 text-stone-300 hover:border-brass">Session {s}</Link>)
                : <span className="px-2.5 py-1 rounded-full border border-stone-700 text-stone-300">{sessionsLabel}</span>}
              {meta.facts.length > 0 && <span className="px-2.5 py-1 rounded-full bg-stone-800 text-stone-300">{meta.facts.length} facts · {meta.events.length} events</span>}
            </div>
          </div>
          <div className="flex flex-wrap justify-center gap-2">
            {video && <a href={`https://www.youtube.com/watch?v=${video.videoId}`} target="_blank" rel="noopener noreferrer" className="px-4 py-2.5 rounded-xl border border-stone-700 text-sm text-stone-200 hover:border-stone-500">Watch the session</a>}
            {tapes > 0 && (
              <a href="#audio" onClick={(e) => { e.preventDefault(); document.getElementById('audio')?.scrollIntoView({ behavior: 'smooth', block: 'start' }); }}
                className="lg:hidden inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-stone-700 text-sm text-stone-200 hover:border-stone-500">
                <svg aria-hidden viewBox="0 0 24 24" className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round"><path d="M4 10v4M8 7v10M12 4v16M16 7v10M20 10v4" /></svg>
                Listen to the session
              </a>
            )}
            <button onClick={openAssistant} className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-brass text-stone-950 text-sm font-medium hover:bg-brass-soft">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.8} strokeLinecap="round" aria-hidden><path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5 18 18M6 18l2.5-2.5M15.5 8.5 18 6" /></svg>
              Ask about this testimony
            </button>
          </div>
        </div>
      </section>

      <section className="wrap py-8">
        <div className="flex flex-col lg:flex-row gap-8">
          {c.keyMoments && c.keyMoments.some((k) => k.at) && (
            <nav aria-label="Key moments" className="hidden xl:block w-56 shrink-0 order-1">
              <div className="sticky top-24">
                <h2 className="text-xs text-stone-500 tracking-[0.2em] uppercase mb-3">Key moments</h2>
                <ol className="space-y-1 border-l border-stone-800">
                  {c.keyMoments.filter((k) => k.at).slice(0, 10).map((k, n) => (
                    <li key={n}>
                      <button onClick={() => goTo(k.at && { s: k.at.session, t: k.at.turn })} title={k.evidenceQuote}
                        className="w-full text-left -ml-px pl-3 py-1.5 border-l border-transparent hover:border-brass text-sm text-stone-300 hover:text-stone-100">
                        <span className="block text-[11px] text-stone-500 tabular-nums">{k.at!.session}:{k.at!.turn}</span>
                        {k.titleEn}
                      </button>
                    </li>
                  ))}
                </ol>
              </div>
            </nav>
          )}
          {/* Centre: overview and transcript */}
          <div className="flex-1 min-w-0 order-2 lg:order-2">
            {(c.summaryEn || c.witnessBackgroundEn) && (
              <div className="bg-stone-900 border border-stone-800 rounded-2xl p-5 mb-6">
                <h2 className="text-xs text-stone-500 tracking-[0.2em] uppercase mb-3">Summary</h2>
                {c.summaryEn && <p className="text-stone-300 leading-relaxed">{c.summaryEn}</p>}
                {c.witnessBackgroundEn && <p className="text-stone-500 leading-relaxed mt-3">{c.witnessBackgroundEn}</p>}
                {c.keyMoments && c.keyMoments.some((k) => k.at) && (
                  <>
                    <h3 className="xl:hidden text-xs text-stone-500 tracking-[0.2em] uppercase mt-5 mb-2">Key moments</h3>
                    <div className="xl:hidden flex flex-wrap gap-1.5">
                      {c.keyMoments.filter((k) => k.at).slice(0, 8).map((k, n) => (
                        <button key={n} onClick={() => goTo(k.at && { s: k.at.session, t: k.at.turn })} title={k.evidenceQuote}
                          className="px-2.5 py-1 rounded-full border border-stone-700 text-stone-300 text-sm hover:border-brass hover:text-stone-100 transition-colors text-left">
                          {k.titleEn}
                        </button>
                      ))}
                    </div>
                  </>
                )}
              </div>
            )}

            <div className="bg-stone-900/40 border border-stone-800 rounded-2xl">
              <div className="flex flex-wrap items-center justify-between gap-3 px-6 md:px-8 py-4 border-b border-stone-800 sticky top-16 bg-stone-950 z-20 rounded-t-2xl">
                <div className="flex gap-5">
                  {tabBtn('read', 'Testimony Transcript')}
                  {meta.facts.length > 0 && tabBtn('facts', `Facts · ${meta.facts.length}`)}
                  {meta.events.length > 0 && tabBtn('events', `Events · ${meta.events.length}`)}
                </div>
                {tab === 'read' && (
                  <div role="group" aria-label="Language" className="flex p-1 rounded-xl bg-stone-900 border border-stone-800">
                    <button onClick={() => setLang('en')} className={btn(lang === 'en')}>English</button>
                    <button onClick={() => setLang('he')} className={btn(lang === 'he')}>עברית</button>
                    <button onClick={() => setLang('both')} className={btn(lang === 'both')} title="English and Hebrew side by side">Side by side</button>
                  </div>
                )}
              </div>

              {tab === 'read' && (
                <div className="p-6 md:p-8">
                  {long && (
                    <div className="flex flex-wrap gap-1 mb-6">
                      {meta.rowSessions.map((s) => (
                        <button key={s} onClick={() => setSession(s)} className={`px-2.5 py-1 text-xs border ${session === s ? 'bg-brass border-brass text-stone-950' : 'border-stone-700 text-stone-400 hover:text-stone-200'} rounded-lg`}>Session {s}</button>
                      ))}
                    </div>
                  )}
                  {long && session !== null && c.sessionCards?.find((x) => x.session === session) && (
                    <p className="text-stone-400 mb-6 leading-relaxed border-l-2 border-brass/60 pl-4">{c.sessionCards.find((x) => x.session === session)!.summaryEn}</p>
                  )}
                  {!ready && <p className="text-stone-500">Loading the transcript…</p>}
                  {toLoad.map((s) => rows[s] && (
                    <div key={s} className="font-serif text-[1.15rem] leading-relaxed">
                      {!long && meta.rowSessions.length > 1 && <hr className="border-stone-800 my-6" />}
                      {!long && meta.rowSessions.length > 1 && <p className="text-xs text-stone-500 uppercase tracking-wider mb-2">Session {s}</p>}
                      {rows[s].map((r, n) => (
                        <div key={n} className={`grid ${lang === 'both' ? 'md:grid-cols-2 gap-x-8' : ''} ${r.en?.int || r.he?.int ? 'opacity-60' : ''}`}>
                          {lang !== 'he' && (
                            <div id={r.en ? anchorOf(r.en.s, r.en.i, 'en') : undefined} dir="ltr" className="rounded-md px-2 scroll-mt-48">
                              {r.en && <Line side={r.en} he={false} terms={terms} />}
                            </div>
                          )}
                          {lang !== 'en' && (
                            <div id={r.he ? anchorOf(r.he.s, r.he.i, 'he') : undefined} dir="rtl" className="rounded-md px-2 scroll-mt-48">
                              {r.he && <Line side={r.he} he terms={terms} />}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  ))}
                </div>
              )}

              {tab === 'facts' && (
                <ul className="p-6 md:p-8 space-y-5">
                  {meta.facts.map((f, n) => (
                    <li key={n} className="border-l-2 border-stone-700 pl-4">
                      <p className="text-stone-200">
                        <Link href={`/explore/${f.subject}`} prefetch={false} className="hover:text-brass-soft">{f.subjectName}</Link>
                        <span className="text-brass/80 mx-2 text-sm">{PRED(f.predicate)}</span>
                        {f.object ? <Link href={`/explore/${f.object}`} prefetch={false} className="hover:text-brass-soft">{f.objectName}</Link> : <span>{f.objectName}</span>}
                      </p>
                      {f.evidence && (
                        <button onClick={() => goTo(f.evidence)} className="text-left text-sm text-stone-400 hover:text-stone-200 mt-1">
                          “{f.evidence.q}” <span className="text-stone-600">— {f.said && f.said.role !== 'WITNESS' ? `${saidLine(f.said, meta.nameEn)}, ` : ''}session {f.evidence.s}</span>
                        </button>
                      )}
                    </li>
                  ))}
                </ul>
              )}

              {tab === 'events' && (
                <ul className="p-6 md:p-8 space-y-5">
                  {[...meta.events].sort((a, b) => (a.dateStart || '9999').localeCompare(b.dateStart || '9999')).map((e) => (
                    <li key={e.id} className="border-l-2 border-stone-700 pl-4">
                      <p className="text-xs text-brass/80 tracking-wide">{e.dateText || e.dateStart || 'Undated'}{dateNote(e.dateBasis) ? ` (${dateNote(e.dateBasis)})` : ''}{e.placeName ? ` · ${e.placeName}` : ''}</p>
                      <p className="text-stone-200">{e.titleEn}</p>
                      <p className="text-stone-400 text-sm">{e.summaryEn}</p>
                      {e.evidence && <button onClick={() => goTo(e.evidence)} className="text-left text-sm text-stone-500 hover:text-stone-200 mt-1">“{e.evidence.q}”{e.said && e.said.role !== 'WITNESS' && <span className="text-stone-600"> — {saidLine(e.said, meta.nameEn)}</span>}</button>}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>

          {/* Right sidebar */}
          <div className="lg:w-72 xl:w-80 flex-shrink-0 order-3">
            <div className="space-y-5">
              <SessionAudio sessions={meta.sessions} witnessId={meta.witnessId} />
              {video && (
                <div className="bg-stone-900 border border-stone-800 rounded-2xl p-4">
                  <h3 className="text-xs text-stone-500 uppercase tracking-wider mb-3">Video Recording</h3>
                  <div className="aspect-video bg-stone-900 overflow-hidden rounded-lg">
                    <iframe src={`https://www.youtube.com/embed/${video.videoId}`} title={video.title} allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowFullScreen className="w-full h-full" />
                  </div>
                  <p className="mt-2 text-xs text-stone-500">Recording courtesy of <a href={video.page || 'https://www.eichmanntrial.com'} target="_blank" rel="noopener" className="text-stone-400 hover:text-brass underline-offset-2 hover:underline">The Eichmann Trial</a></p>
                </div>
              )}

              {meta.entities.length > 0 && (
                <div className="bg-stone-900 border border-stone-800 rounded-2xl p-4">
                  <h3 className="text-xs text-stone-500 uppercase tracking-wider mb-3">Mentioned</h3>
                  <div className="space-y-3">
                    {GROUPS.map((g) => {
                      const of = meta.entities.filter((e) => e.group === g.key);
                      if (!of.length) return null;
                      const open = openGroup === g.key;
                      return (
                        <div key={g.key}>
                          <p className={`text-xs ${g.color} mb-1.5 flex items-center gap-1`}><span>{g.icon}</span>{g.label}</p>
                          <div className="flex flex-wrap gap-1">
                            {(open ? of : of.slice(0, 4)).map((e) => (
                              <Link key={e.id} href={`/explore/${e.id}`} prefetch={false} title={e.nameHe || e.nameEn}
                                className="px-2 py-0.5 rounded-full border border-stone-700 text-stone-400 text-xs hover:border-brass hover:text-stone-200 transition-colors">
                                {e.nameEn.length > 18 ? e.nameEn.slice(0, 18) + '…' : e.nameEn}
                              </Link>
                            ))}
                            {of.length > 4 && (
                              <button onClick={() => setOpenGroup(open ? null : g.key)} className="px-2 py-0.5 text-stone-500 hover:text-stone-300 text-xs">
                                {open ? 'less' : `+${of.length - 4}`}
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                  <Link href="/explore" className="block text-center py-2 mt-3 border-t border-stone-800 text-stone-500 hover:text-stone-300 text-xs transition-colors">Explore All →</Link>
                </div>
              )}

              <Link href="/witnesses" className="block text-center py-3 rounded-xl border border-stone-800 text-stone-500 hover:text-stone-300 hover:border-stone-700 text-sm transition-colors">← All Witnesses</Link>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
