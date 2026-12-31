'use client';

import { Suspense, useEffect, useRef, useState } from 'react';
import { useAccount } from '../components/Account/AccountProvider';
import SignInToAsk from '../components/Account/SignInToAsk';
import { useAIAssistant } from '../components/AIAssistant';
import Link from 'next/link';
import { useSearchParams, useRouter } from 'next/navigation';
import TrialSearch from '../components/TrialSearch';
import PageHero from '../components/PageHero';
import { askedHere, rememberAsked } from '../components/asked';

type Result = { lang: string; session: number; i: number; speaker: string | null; witness: string | null; witnessName: string | null; witnessNameHe: string | null; text: string; marks: [number, number][]; href: string };
type Data = { q: string; mode: string; alsoAs?: string[]; total: number; page: number; pageSize: number; byLang: Record<string, number>; outsideTestimony: number; witnesses: { id: string; n: number; nameEn: string; nameHe: string }[]; results: Result[]; note?: string; error?: string };
type Item = { href: string; kind: string; label: string; labelHe: string | null; sub: string | null };

function Snippet({ text, marks }: { text: string; marks: [number, number][] }) {
  const out: React.ReactNode[] = [];
  let at = 0;
  marks.forEach(([a, b], k) => {
    if (a > at) out.push(text.slice(at, a));
    out.push(<mark key={k} className="bg-brass/25 text-stone-50 rounded-sm">{text.slice(a, b)}</mark>);
    at = b;
  });
  out.push(text.slice(at));
  return <>{out}</>;
}

function SearchInner() {
  const sp = useSearchParams();
  const router = useRouter();
  const q = sp.get('q') || '';
  const lang = sp.get('lang') || '';
  const scope = sp.get('scope') || 'all';
  const witness = sp.get('witness') || '';
  const page = Number(sp.get('page') || 0);
  const [data, setData] = useState<Data | null>(null);
  const [things, setThings] = useState<Item[]>([]);
  const [loading, setLoading] = useState(false);
  const ask = sp.get('ask') === '1';
  // Which question may be sent: the one typed in this tab, or the one whose button was pressed.
  const [confirmed, setConfirmed] = useState<{ q: string; ok: boolean } | null>(null);
  useEffect(() => { queueMicrotask(() => setConfirmed({ q, ok: askedHere(q) })); }, [q]);
  const mayAsk = ask && confirmed?.q === q && confirmed.ok;
  const { setContext, contextType, contextContent, openAssistant, sendMessage } = useAIAssistant();
  const { person } = useAccount();
  const signedIn = !!person;
  const asked = useRef('');
  const [askNote, setAskNote] = useState('');

  // Ask: gather the passages that may answer the question, hand them to the assistant, ask it.
  useEffect(() => {
    if (!q || !mayAsk || !signedIn || asked.current === q) return;
    asked.current = q;
    setAskNote('Finding the passages that answer your question…');
    fetch(`/api/v2/ask-context?q=${encodeURIComponent(q)}`).then((r) => r.json()).then((d) => {
      if (!d.count) { setAskNote('Nothing in the record matched the question. Try other words, or a name.'); return; }
      setAskNote(`Answering from ${d.count} passage${d.count === 1 ? '' : 's'}${d.witness ? ` in ${d.witness}’s testimony` : ''}. The answer opens beside the results.`);
      setContext('trial', d.context, `Your question: ${q}`);
    }).catch(() => setAskNote('Ask is not available right now. The search results below still work.'));
  }, [q, mayAsk, signedIn, setContext]);
  const sent = useRef('');
  useEffect(() => {
    if (!mayAsk || contextType !== 'trial' || !contextContent || sent.current === q) return;
    sent.current = q;
    openAssistant();
    sendMessage(q);
  }, [mayAsk, q, contextType, contextContent, openAssistant, sendMessage]);

  useEffect(() => {
    if (!q) return;
    setLoading(true);
    const params = new URLSearchParams({ q, ...(lang && { lang }), scope, ...(witness && { witness }), page: String(page) });
    fetch(`/api/v2/search?${params}`).then((r) => r.json()).then(setData).finally(() => setLoading(false));
    if (page === 0) fetch(`/api/v2/suggest?q=${encodeURIComponent(q)}`).then((r) => r.json()).then((d) => setThings((d.items || []).slice(0, 6)));
  }, [q, lang, scope, witness, page]);

  const set = (patch: Record<string, string>) => {
    const next = new URLSearchParams(sp.toString());
    for (const [k, v] of Object.entries(patch)) (v ? next.set(k, v) : next.delete(k));
    if (!('page' in patch)) next.delete('page');
    router.push(`/search?${next}`);
  };
  const pill = (on: boolean) => `px-3 py-1 text-xs rounded-full border ${on ? 'border-brass bg-raised text-stone-100' : 'border-stone-700 text-stone-400 hover:border-stone-500'}`;

  return (
    <main className="min-h-screen pb-24">
      <PageHero eyebrow={ask ? 'Ask the record' : 'Search the record'} title={q ? <>“{q}”</> : 'Search every word of the trial'} image="/herobg.jpg">
        <div className="max-w-2xl">
          <TrialSearch key={q} initial={q} size="small" withAsk align="center" initialMode={ask ? 'ask' : 'search'} />
          {ask && person === null && <div className="mt-4 border border-stone-700 rounded-xl px-5 py-6 bg-stone-950/80 backdrop-blur-sm"><SignInToAsk /></div>}
          {ask && signedIn && q && confirmed?.q === q && !confirmed.ok && (
            <button onClick={() => { rememberAsked(q); setConfirmed({ q, ok: true }); }} className="mt-3 rounded-xl border border-brass px-4 py-2 text-sm text-stone-100 hover:bg-raised">Ask this question</button>
          )}
          {mayAsk && signedIn && askNote && <p className="mt-3 text-sm text-stone-300 border border-stone-700 rounded-xl px-4 py-3 bg-stone-950/70 backdrop-blur-sm">{askNote}</p>}
        </div>
      </PageHero>
      <div className="wrap">
        {q && (
          <div className="mt-10 grid md:grid-cols-[1fr_260px] gap-10">
            <section>
              {things.length > 0 && (
                <div className="mb-8 flex flex-wrap gap-2">
                  {things.map((t) => (
                    <Link key={t.href} href={t.href} prefetch={false} className="rounded-xl border border-stone-700 hover:border-brass px-3 py-2 text-sm">
                      <span className="text-[10px] uppercase tracking-widest text-stone-500 mr-2">{t.kind}</span>{t.label}
                      {t.labelHe && <span className="text-stone-500 ml-2" dir="rtl">{t.labelHe}</span>}
                    </Link>
                  ))}
                </div>
              )}
              <div className="flex flex-wrap items-center gap-2 mb-6">
                <button className={pill(!lang)} onClick={() => set({ lang: '' })}>Both languages</button>
                <button className={pill(lang === 'en')} onClick={() => set({ lang: 'en' })}>English{data ? ` · ${data.byLang?.en ?? 0}` : ''}</button>
                <button className={pill(lang === 'he')} onClick={() => set({ lang: 'he' })}>עברית{data ? ` · ${data.byLang?.he ?? 0}` : ''}</button>
                <span className="w-4" />
                <button className={pill(scope === 'all')} onClick={() => set({ scope: 'all' })}>Whole trial</button>
                <button className={pill(scope === 'testimony')} onClick={() => set({ scope: 'testimony' })}>Testimony only</button>
                {witness && <button className={pill(true)} onClick={() => set({ witness: '' })}>{data?.witnesses.find((w) => w.id === witness)?.nameEn || witness} ×</button>}
              </div>
              {loading && <p className="text-stone-500">Searching…</p>}
              {data?.error && <p className="text-stone-400">{data.error}</p>}
              {data?.note && <p className="text-stone-400">{data.note}</p>}
              {data && !loading && !data.error && (
                <>
                  <p className="text-stone-500 text-sm mb-6">
                    {data.total.toLocaleString()} passage{data.total === 1 ? '' : 's'}
                    {data.mode === 'words' ? ' with all of these words' : ''}
                    {data.alsoAs && data.alsoAs.length > 0 ? <> · also as <span dir="auto" className="text-stone-300">{data.alsoAs.join(' · ')}</span></> : ''}
                    {data.outsideTestimony > 0 && scope === 'all' ? ` · ${data.outsideTestimony.toLocaleString()} outside testimony (opening, documents, judgment)` : ''}
                  </p>
                  <ol className="space-y-6">
                    {data.results.map((r) => (
                      <li key={`${r.lang}-${r.session}-${r.i}`} className="border-l-2 border-stone-800 pl-5 hover:border-brass">
                        <Link href={r.href} className="block group">
                          <p className="text-xs text-stone-500 mb-1 tracking-wide">
                            <span className="text-stone-300">{r.witnessName || 'Court record'}</span>
                            {r.witnessNameHe && <span className="ml-2" dir="rtl">{r.witnessNameHe}</span>}
                            <span className="mx-2">·</span>Session {r.session}
                            <span className="mx-2">·</span>{r.lang === 'he' ? 'Hebrew' : 'English'}
                            {r.speaker && <><span className="mx-2">·</span><span dir="auto">{r.speaker}</span></>}
                          </p>
                          <p dir={r.lang === 'he' ? 'rtl' : 'ltr'} className={`text-stone-300 leading-relaxed group-hover:text-stone-100 ${r.lang === 'he' ? 'text-right' : ''}`}>
                            <Snippet text={r.text} marks={r.marks} />
                          </p>
                        </Link>
                      </li>
                    ))}
                  </ol>
                  {data.total > (data.page + 1) * data.pageSize && (
                    <div className="mt-10 flex gap-3">
                      {data.page > 0 && <button className={pill(false)} onClick={() => set({ page: String(data.page - 1) })}>← Previous</button>}
                      <button className={pill(false)} onClick={() => set({ page: String(data.page + 1) })}>Next →</button>
                    </div>
                  )}
                </>
              )}
            </section>
            <aside>
              {data && data.witnesses.length > 0 && (
                <>
                  <p className="text-[10px] uppercase tracking-[0.2em] text-stone-500 mb-3">Who speaks of it</p>
                  <ul className="space-y-1">
                    {data.witnesses.map((w) => (
                      <li key={w.id}>
                        <button onClick={() => set({ witness: witness === w.id ? '' : w.id })} className={`w-full text-left flex justify-between gap-2 text-sm py-1 ${witness === w.id ? 'text-brass-soft' : 'text-stone-300 hover:text-stone-100'}`}>
                          <span className="truncate">{w.nameEn}</span><span className="text-stone-500">{w.n}</span>
                        </button>
                      </li>
                    ))}
                  </ul>
                </>
              )}
            </aside>
          </div>
        )}
      </div>
    </main>
  );
}

export default function SearchPage() {
  return (
    <Suspense fallback={<main className="min-h-screen pt-28" />}>
      <SearchInner />
    </Suspense>
  );
}
