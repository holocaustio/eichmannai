'use client';

// All witnesses, in the order they were heard: the same cards as the home page, with a filter.
import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import PageHero from '../components/PageHero';
import DATES from '@/lib/session-dates.json';

type W = { id: string; nameEn: string; nameHe: string; role: string; sessions: number[]; summaryEn?: string; href: string; image?: string };

const ROLE: Record<string, string> = {
  SURVIVOR: 'Survivor', RESISTANCE_FIGHTER: 'Resistance fighter', HISTORIAN_OR_EXPERT: 'Historian or expert', JEWISH_LEADER_OR_OFFICIAL: 'Jewish leader or official',
  INVESTIGATOR_OR_POLICE: 'Police investigator', RESCUER: 'Rescuer', ACCUSED: 'The accused', DEFENDANT: 'The accused',
};
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const when = (s: number[]) => {
  const d = (DATES as Record<string, string>)[String(s[0])];
  const date = d && !d.includes('/') ? `${Number(d.slice(8, 10))} ${MONTHS[Number(d.slice(5, 7)) - 1]} 1961` : '';
  const label = s.length === 1 ? `Session ${s[0]}` : s.length > 3 ? `Sessions ${s[0]}–${s[s.length - 1]}` : `Sessions ${s.join(', ')}`;
  return date ? `${label} · ${date}` : label;
};
const one = (t?: string) => (t || '').replace(/\s+/g, ' ').split(/(?<=\.)\s/)[0];

export default function WitnessesClient() {
  const [list, setList] = useState<W[] | null>(null);
  const [q, setQ] = useState('');

  useEffect(() => {
    (async () => {
      const images: Record<string, string> = await fetch('/data/witness-images.json?v=3').then((r) => r.json()).catch(() => ({}));
      const v2 = await fetch('/api/v2/doc?key=witnesses').then((r) => (r.ok ? r.json() : null)).catch(() => null);
      if (v2) {
        const ws: W[] = (v2 as Omit<W, 'href' | 'image'>[]).map((w) => ({ ...w, href: `/t/${w.id}`, image: images[w.id] }));
        ws.sort((a, b) => (a.sessions[0] ?? 999) - (b.sessions[0] ?? 999));
        setList(ws);
        return;
      }
      // without the trial database: the archive's earlier list
      const old = await fetch('/data/entities-consolidated.json').then((r) => r.json());
      setList(old.nodes.filter((n: { isWitness: boolean }) => n.isWitness).map((n: { id: string; name: string; hebrewName?: string; sessions?: number[]; image?: string }) => ({
        id: n.id, nameEn: n.name, nameHe: n.hebrewName || '', role: 'WITNESS', sessions: n.sessions || [], href: `/witnesses/${encodeURIComponent(n.name)}`, image: n.image,
      })));
    })();
  }, []);

  const shown = useMemo(() => {
    const t = q.trim().toLowerCase();
    if (!list || !t) return list || [];
    return list.filter((w) => w.nameEn.toLowerCase().includes(t) || w.nameHe.includes(q.trim()) || (w.summaryEn || '').toLowerCase().includes(t));
  }, [list, q]);
  const witnesses = list ? list.filter((w) => w.role !== 'ACCUSED' && w.role !== 'DEFENDANT').length : 110;

  return (
    <main className="min-h-screen pb-24">
      <PageHero
        eyebrow="The voices"
        title="The witnesses of the trial"
        lede={<>{witnesses} people testified at the trial, in the order they were heard, and the accused testified in his own defence. Each testimony is here in English and Hebrew, line by line.</>}
        image="/herobg2.jpg"
      >
        <div className="max-w-2xl">
          <label className="flex items-center border rounded-xl border-stone-700 bg-stone-950/85 backdrop-blur-sm shadow-lg shadow-black/30 focus-within:border-brass transition-colors">
            <svg aria-hidden className="ml-5 w-5 h-5 text-stone-400 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor"><circle cx="11" cy="11" r="7" strokeWidth="1.5" /><path d="M20 20l-3.5-3.5" strokeWidth="1.5" strokeLinecap="round" /></svg>
            <input value={q} onChange={(e) => setQ(e.target.value)} dir="auto" placeholder="Find a witness by name, place or subject…" aria-label="Find a witness"
              className="w-full bg-transparent outline-none text-stone-100 placeholder:text-stone-500 px-4 py-3.5 text-base" />
            {q && <button type="button" onClick={() => setQ('')} className="px-4 text-stone-500 hover:text-stone-200" aria-label="Clear">×</button>}
          </label>
          {q && list && <p className="mt-2 text-sm text-stone-400">{shown.length} of {list.length}</p>}
        </div>
      </PageHero>

      <div className="wrap pt-10">
        {!list && <p className="text-stone-500">Loading the witnesses…</p>}
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {shown.map((w) => (
            <Link key={w.id} href={w.href} className="group flex flex-col rounded-2xl border border-stone-800 bg-stone-900 overflow-hidden hover:border-brass/60 transition-colors">
              <div className="relative aspect-[4/3] bg-stone-900">
                {w.image ? (
                  <Image src={w.image} alt={w.nameEn} fill sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw" className="object-cover object-top grayscale group-hover:grayscale-0 transition-all duration-500" />
                ) : (
                  <div className="absolute inset-0 flex items-center justify-center"><span className="font-hebrew text-6xl text-stone-700">{(w.nameHe || w.nameEn).charAt(0)}</span></div>
                )}
              </div>
              <div className="p-5 flex flex-col gap-1 flex-1">
                <p className="text-xs text-stone-500">{when(w.sessions)}</p>
                <p className="font-serif text-xl text-stone-100 leading-snug">{w.nameEn}</p>
                {w.nameHe && <p className="font-hebrew text-base text-stone-500 text-left" lang="he" dir="rtl">{w.nameHe}</p>}
                {w.summaryEn && <p className="mt-2 text-sm text-stone-400 leading-relaxed line-clamp-3">{one(w.summaryEn)}</p>}
                <p className="mt-auto pt-3 flex items-center justify-between text-xs">
                  <span className="text-stone-500">{ROLE[w.role] || 'Witness'}</span>
                  <span className="text-brass-soft">Read →</span>
                </p>
              </div>
            </Link>
          ))}
        </div>
        {list && shown.length === 0 && <p className="text-stone-500 py-16">No witness matches “{q}”.</p>}
      </div>
    </main>
  );
}
