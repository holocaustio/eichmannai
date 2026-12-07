'use client';

// A whole session of the trial, as transcribed, in English or Hebrew.
import { Suspense, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useParams, useSearchParams, useRouter } from 'next/navigation';
import MarkedText from '../../components/MarkedText';
import { foldQuery } from '@/lib/fold';

type Turn = { i: number; speaker: string | null; kind: string | null; witness: string | null; text: string };

function Session() {
  const { n } = useParams<{ n: string }>();
  const sp = useSearchParams();
  const router = useRouter();
  const lang = sp.get('lang') === 'he' ? 'he' : 'en';
  const hl = sp.get('hl') || '';
  const terms = useMemo(() => (hl ? [foldQuery(hl), ...foldQuery(hl).split(' ').filter((w) => w.length >= 3)] : []), [hl]);
  const [turns, setTurns] = useState<Turn[] | null>(null);
  const [names, setNames] = useState<Record<string, string>>({});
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
    fetch(`/api/v2/doc?session=${s}&lang=${lang}`).then((r) => r.json()).then((d) => setTurns(d.turns || []));
    fetch('/api/v2/doc?key=witnesses').then((r) => r.json()).then((ws: { id: string; nameEn: string }[]) => setNames(Object.fromEntries(ws.map((w) => [w.id, w.nameEn]))));
  }, [s, lang]);

  useEffect(() => {
    if (!turns || !window.location.hash) return;
    const el = document.getElementById(window.location.hash.slice(1));
    if (el) { el.scrollIntoView({ block: 'center' }); el.classList.add('ring-1', 'ring-amber-300/60'); }
  }, [turns]);

  const he = lang === 'he';
  let last: string | null = null;
  return (
    <main className="min-h-screen pt-28 pb-24 px-6">
      <div className="max-w-4xl mx-auto">
        <p className="text-stone-500 text-xs tracking-[0.3em] uppercase mb-3">The court transcript</p>
        <h1 className="font-serif text-4xl font-light mb-6">{s === 115 ? 'The Judgment' : `Session ${s}`}</h1>
        {NOTE[s] && <p className="text-stone-400 mb-6 max-w-3xl leading-relaxed">{NOTE[s]}</p>}
        <div className="flex gap-2 mb-10 text-sm">
          {s > 1 && <Link href={`/s/${s === 9 ? 6 : s === 119 ? 115 : s - 1}?lang=${lang}`} className="border border-stone-800 px-3 py-1 text-stone-400 hover:border-stone-500">← {s === 9 ? 6 : s === 119 ? 115 : s - 1}</Link>}
          {s < 121 && <Link href={`/s/${s === 6 ? 9 : s === 115 ? 119 : s + 1}?lang=${lang}`} className="border border-stone-800 px-3 py-1 text-stone-400 hover:border-stone-500">{s === 6 ? 9 : s === 115 ? 119 : s + 1} →</Link>}
          <span className="w-4" />
          <button onClick={() => router.push(`/s/${s}?lang=en`)} className={`px-3 py-1 border ${!he ? 'border-stone-300 text-stone-100' : 'border-stone-800 text-stone-500'}`}>English</button>
          <button onClick={() => router.push(`/s/${s}?lang=he`)} className={`px-3 py-1 border ${he ? 'border-stone-300 text-stone-100' : 'border-stone-800 text-stone-500'}`}>עברית</button>
        </div>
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
              <Link href={`/t/${t.witness}#s${s}-t${t.i}-${lang}`} className="block mt-10 mb-3 text-xs tracking-[0.2em] uppercase text-amber-200/80 hover:text-amber-100" dir="ltr">
                Testimony of {names[t.witness] || t.witness} →
              </Link>
            ) : null;
            last = t.witness;
            return (
              <div key={t.i}>
                {head}
                {t.kind === 'HEADING' ? (
                  <h2 id={`s${s}-t${t.i}-${lang}`} className="font-serif text-2xl text-stone-200 mt-10 mb-3 scroll-mt-32">{t.text}</h2>
                ) : (
                <p id={`s${s}-t${t.i}-${lang}`} className={`leading-relaxed py-1 px-2 rounded scroll-mt-32 ${t.witness ? 'text-stone-200' : 'text-stone-400'} ${he ? 'text-right' : ''}`}>
                  {t.speaker && <span className="text-xs text-stone-500 mx-2">{t.speaker}:</span>}
                  <MarkedText text={t.text} terms={terms} />
                </p>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </main>
  );
}

export default function SessionPage() {
  return (
    <Suspense fallback={<main className="min-h-screen pt-32" />}>
      <Session />
    </Suspense>
  );
}
