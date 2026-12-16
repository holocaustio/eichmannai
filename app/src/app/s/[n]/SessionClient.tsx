'use client';

// A whole session of the trial, as transcribed, in English or Hebrew.
import { Suspense, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useParams, useSearchParams, useRouter } from 'next/navigation';
import MarkedText from '../../components/MarkedText';
import PageHero from '../../components/PageHero';
import SessionAudio from '../../components/SessionAudio';
import { foldQuery } from '@/lib/fold';

type Turn = { i: number; speaker: string | null; kind: string | null; witness: string | null; text: string; marks?: [number, number, string][] };

// a long turn (the opening speech, the Judgment) is read as paragraphs: at its line breaks,
// or, where it has none, every few sentences
function paragraphs(text: string): [number, number][] {
  const out: [number, number][] = [];
  const breaks = [...text.matchAll(/\n+/g)];
  if (breaks.length) {
    let a = 0;
    for (const b of breaks) { if (b.index! > a) out.push([a, b.index!]); a = b.index! + b[0].length; }
    if (a < text.length) out.push([a, text.length]);
  } else out.push([0, text.length]);
  return out.flatMap(([a, b]) => {
    if (b - a < 900) return [[a, b] as [number, number]];
    const parts: [number, number][] = [];
    const re = /[.!?]["”’)]?\s+(?=[A-Z\u0590-\u05FF"“])/g;
    re.lastIndex = a;
    let start = a, m: RegExpExecArray | null;
    while ((m = re.exec(text)) && m.index < b) {
      const end = m.index + m[0].length;
      if (end - start >= 550) { parts.push([start, end]); start = end; }
    }
    if (start < b) parts.push([start, b]);
    return parts;
  });
}

function Session({ videos }: { videos: string[] }) {
  const { n } = useParams<{ n: string }>();
  const sp = useSearchParams();
  const router = useRouter();
  const lang = sp.get('lang') === 'he' ? 'he' : 'en';
  const hl = sp.get('hl') || '';
  const terms = useMemo(() => (hl ? [foldQuery(hl), ...foldQuery(hl).split(' ').filter((w) => w.length >= 3)] : []), [hl]);
  const [turns, setTurns] = useState<Turn[] | null>(null);
  const [names, setNames] = useState<Record<string, string>>({});
  const [images, setImages] = useState<Record<string, string>>({});
  // sessions whose record is held under another: the opening speech (6-8) and the Judgment (115-118)
  const ALIAS: Record<number, number> = { 7: 6, 8: 6, 116: 115, 117: 115, 118: 115 };
  const s = ALIAS[Number(n)] ?? Number(n);
  const NOTE: Record<number, string> = {
    6: 'Session 6 opens with the arraignment; the Attorney General’s opening speech, delivered over sessions 6, 7 and 8, follows.',
    115: 'The Judgment, read in court over sessions 115 to 118 (11–12 December 1961). The Hebrew text of the Judgment is not yet in the archive.',
  };
  useEffect(() => {
    if (ALIAS[Number(n)]) router.replace(`/s/${ALIAS[Number(n)]}?lang=${lang}`);
  }, [n]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    setTurns(null);
    fetch(`/api/v2/doc?session=${s}&lang=${lang}&marks=1`).then((r) => r.json()).then((d) => setTurns(d.turns || []));
    fetch('/api/v2/doc?key=witnesses').then((r) => r.json()).then((ws: { id: string; nameEn: string }[]) => setNames(Object.fromEntries(ws.map((w) => [w.id, w.nameEn]))));
  }, [s, lang]);
  useEffect(() => {
    fetch('/data/witness-images.json?v=3').then((r) => r.json()).then(setImages).catch(() => {});
  }, []);

  // the witnesses heard in this session, in the order they took the stand, with where each begins
  const heard = useMemo(() => {
    const seen = new Map<string, number>();
    for (const t of turns || []) if (t.witness && !seen.has(t.witness)) seen.set(t.witness, t.i);
    return [...seen.entries()];
  }, [turns]);

  useEffect(() => {
    if (!turns || !window.location.hash) return;
    const el = document.getElementById(window.location.hash.slice(1));
    if (el) { el.scrollIntoView({ block: 'center' }); el.classList.add('line-selected'); }
  }, [turns]);

  const he = lang === 'he';
  let last: string | null = null;
  return (
    <main className="min-h-screen pb-24">
      <PageHero
        eyebrow="The court transcript"
        title={s === 115 ? 'The Judgment' : s === 6 ? 'Session 6: the opening speech' : `Session ${s}`}
        lede={NOTE[s]}
        image={s === 115 ? '/herobg2.jpg' : '/herobg.jpg'}
      >
        <div className="flex flex-wrap gap-2 text-sm">
          {s > 1 && <Link href={`/s/${s === 9 ? 6 : s === 119 ? 115 : s - 1}?lang=${lang}`} className="rounded-lg border border-stone-700 bg-stone-950/60 px-3 py-1.5 text-stone-300 hover:border-brass">← Session {s === 9 ? 6 : s === 119 ? 115 : s - 1}</Link>}
          {s < 121 && <Link href={`/s/${s === 6 ? 9 : s === 115 ? 119 : s + 1}?lang=${lang}`} className="rounded-lg border border-stone-700 bg-stone-950/60 px-3 py-1.5 text-stone-300 hover:border-brass">Session {s === 6 ? 9 : s === 115 ? 119 : s + 1} →</Link>}
          <Link href="/sessions" className="rounded-lg border border-stone-700 bg-stone-950/60 px-3 py-1.5 text-stone-300 hover:border-brass">All sessions</Link>
          {videos.map((v, k) => (
            <a key={v} href={v} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 rounded-lg border border-stone-700 bg-stone-950/60 px-3 py-1.5 text-stone-300 hover:border-brass">
              <svg aria-hidden className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z" /></svg>
              {videos.length > 1 ? `Recording, part ${k + 1}` : 'Watch the recording'}
            </a>
          ))}
          {videos.length > 0 && <a href="https://www.eichmanntrial.com" target="_blank" rel="noopener" className="self-center text-xs text-stone-500 hover:text-brass">Recording courtesy of The Eichmann Trial</a>}
          <span className="w-2" />
          <div role="group" aria-label="Language" className="flex p-1 rounded-xl bg-stone-950/70 border border-stone-800">
            <button onClick={() => router.push(`/s/${s}?lang=en`)} className={`px-3 py-1 rounded-lg ${!he ? 'bg-brass text-stone-950' : 'text-stone-400 hover:text-stone-100'}`}>English</button>
            <button onClick={() => router.push(`/s/${s}?lang=he`)} className={`px-3 py-1 rounded-lg ${he ? 'bg-brass text-stone-950' : 'text-stone-400 hover:text-stone-100'}`}>עברית</button>
          </div>
        </div>
        {heard.length > 0 && (
          <div className="mt-10">
            <p className="text-xs tracking-[0.2em] uppercase text-stone-400 mb-4">{heard.length === 1 ? 'Witness in this session' : 'Witnesses in this session'}</p>
            <div className="flex flex-wrap justify-center gap-4">
              {heard.map(([id, first]) => (
                <Link key={id} href={`/t/${id}#s${s}-t${first}-${lang}`} className="group flex items-center gap-4 rounded-2xl border border-stone-700 bg-stone-950/75 backdrop-blur-sm p-3 pr-6 min-w-[17rem] hover:border-brass/70 transition-colors text-left shadow-lg shadow-black/30">
                  <span className="relative w-20 h-20 rounded-xl overflow-hidden bg-stone-800 shrink-0">
                    {images[id]
                      ? <img src={images[id]} alt="" className="w-full h-full object-cover object-top grayscale group-hover:grayscale-0 transition-all" />
                      : <span className="absolute inset-0 bg-cover bg-center opacity-60" style={{ backgroundImage: 'url(/herobg2.jpg)' }} />}
                  </span>
                  <span className="leading-tight">
                    <span className="block font-serif text-xl text-stone-100 group-hover:text-brass-soft">{names[id] || id}</span>
                    <span className="block mt-1 text-sm text-stone-400 group-hover:text-stone-200">Read the testimony →</span>
                  </span>
                </Link>
              ))}
            </div>
          </div>
        )}
      </PageHero>
      <div className="wrap pt-10">
      <div className="max-w-3xl mx-auto">
        <div className="mb-10"><SessionAudio sessions={[s]} wide /></div>
        {!turns && <p className="text-stone-500">Loading…</p>}
        {turns && turns.length === 0 && (
          <p className="text-stone-500">
            {he ? 'The Hebrew text of this session is not yet in the archive. ' : 'No transcript for this session. '}
            {he && <button onClick={() => router.push(`/s/${s}?lang=en`)} className="underline hover:text-stone-300">Read it in English</button>}
          </p>
        )}
        <div dir={he ? 'rtl' : 'ltr'} className="space-y-2">
          {turns?.map((t) => {
            const head = t.witness !== last && t.witness ? (
              <Link href={`/t/${t.witness}#s${s}-t${t.i}-${lang}`} className="block mt-10 mb-3 text-xs tracking-[0.2em] uppercase text-brass hover:text-brass-soft" dir="ltr">
                Testimony of {names[t.witness] || t.witness} →
              </Link>
            ) : null;
            last = t.witness;
            return (
              <div key={t.i}>
                {head}
                {t.kind === 'HEADING' ? (
                  <h2 id={`s${s}-t${t.i}-${lang}`} className="font-serif text-2xl md:text-3xl text-stone-100 mt-12 mb-4 scroll-mt-32">{t.text}</h2>
                ) : (
                <div id={`s${s}-t${t.i}-${lang}`} className={`font-serif text-[1.15rem] leading-relaxed py-1.5 px-3 -mx-3 rounded-md scroll-mt-32 ${t.witness ? 'text-stone-200' : 'text-stone-300'} ${he ? 'text-right' : ''}`}>
                  {paragraphs(t.text).map(([a, b], k) => {
                    // the transcript keeps the "> " of quoted documents; hide it (same length, so
                    // mark offsets still hold) and set the quote off as a block
                    const raw = t.text.slice(a, b);
                    const quote = /^\s*>/.test(raw);
                    const clean = raw.replace(/(^|\s)> ?/g, (m) => m.replace(/>/, ' '));
                    return (
                    <p key={k} className={`${k ? 'mt-4' : ''} ${quote ? (he ? 'border-r-2 pr-4' : 'border-l-2 pl-4') + ' border-brass/40 text-stone-300 italic' : ''}`}>
                      {k === 0 && t.speaker && <span className={`font-sans not-italic text-sm font-semibold text-brass ${he ? 'ml-2' : 'mr-2'}`}>{t.speaker}:</span>}
                      <MarkedText text={clean} marks={(t.marks || []).filter(([x, y]) => x >= a && y <= b).map(([x, y, id]) => [x - a, y - a, id] as [number, number, string])} terms={terms} />
                    </p>
                    );
                  })}
                </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
      </div>
    </main>
  );
}

export default function SessionPage({ videos = [] }: { videos?: string[] }) {
  return (
    <Suspense fallback={<main className="min-h-screen pt-32" />}>
      <Session videos={videos} />
    </Suspense>
  );
}
