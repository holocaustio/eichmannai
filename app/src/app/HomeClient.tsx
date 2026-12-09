'use client';

// The home page: one search field as the front door (Search or Ask), four ways into the record,
// the shape of the trial as a timeline, and testimonies to begin with.
import Link from 'next/link';
import Image from 'next/image';
import TrialSearch from './components/TrialSearch';

const STATS = [
  { n: '121', label: 'sessions, in English and Hebrew' },
  { n: '110', label: 'witnesses, read line by line' },
  { n: '8,139', label: 'people, places and events named' },
  { n: '2', label: 'languages, aligned side by side' },
];

const DOORS = [
  { href: '/witnesses', title: 'Hear the witnesses', body: 'The 110 people who testified, in the order they were heard, each with a summary and the moments that matter.' },
  { href: '/sessions', title: 'Follow the sessions', body: 'All 121 sittings of the court, from the charges on 11 April to the sentence on 15 December 1961.' },
  { href: '/explore', title: 'Explore what they named', body: 'People, places, organisations, documents and events, each tied to the line of testimony it comes from.' },
  { href: '/verdict', title: 'Read the Judgment', body: 'What the court found, read over four sessions in December 1961: the court’s own account of the facts.' },
];

const PHASES = [
  { id: 'pre', a: 1, b: 5, label: 'Charges and jurisdiction', href: '/sessions#p-pre', tone: 'bg-stone-700' },
  { id: 'open', a: 6, b: 8, label: 'Opening speech', href: '/opening-statement', tone: 'bg-[#8a6d2c]' },
  { id: 'pros', a: 9, b: 74, label: 'Prosecution witnesses', href: '/sessions#p-pros', tone: 'bg-[#5b4f3a]' },
  { id: 'acc', a: 75, b: 107, label: 'The accused testifies', href: '/sessions#p-acc', tone: 'bg-[#7a6544]' },
  { id: 'close', a: 108, b: 114, label: 'Closing arguments', href: '/sessions#p-close', tone: 'bg-stone-700' },
  { id: 'judg', a: 115, b: 121, label: 'Judgment and sentence', href: '/verdict', tone: 'bg-brass' },
];

const START = [
  { id: 'abba-kowner', name: 'Abba Kovner', he: 'אבא קובנר', img: '/images/witnesses/kowner.jpg', when: 'Session 27 · 4 May 1961', line: 'Commander of the Vilna ghetto underground. First heard Eichmann’s name from Anton Schmid.' },
  { id: 'rivka-yoselevska', name: 'Rivka Yoselevska', he: 'רבקה יוסלבסקה', img: '/images/witnesses/yoselevska.jpg', when: 'Session 30 · 8 May 1961', line: 'Survived a mass shooting of the Jews of her town, wounded, and told the court how.' },
  { id: 'yehiel-de-nur', name: 'Yehiel De-Nur', he: 'יחיאל די-נור', img: '/images/witnesses/de-nur.jpg', when: 'Session 68 · 7 June 1961', line: 'The writer Ka-Tzetnik, who spoke of “the planet called Auschwitz” and collapsed on the stand.' },
  { id: 'israel-carmel', name: 'Israel Carmel', he: 'ישראל כרמל', img: '/images/witnesses/carmel.jpg', when: 'Session 24 · 2 May 1961', line: 'Testified about Poland under German rule, and Hans Frank’s diary.' },
];

export default function Home() {
  return (
    <main className="bg-stone-950 text-stone-100">
      {/* Hero: the photograph, the claim, and the search field */}
      <section className="relative overflow-hidden border-b border-stone-800">
        <div className="absolute inset-0 bg-cover bg-center" style={{ backgroundImage: 'url(/herobg.jpg)' }} aria-hidden />
        <div className="absolute inset-0 bg-stone-950/75" aria-hidden />
        <div className="absolute inset-0" style={{ background: 'linear-gradient(to bottom, rgba(14,13,11,.2) 0%, rgba(14,13,11,.55) 60%, #0e0d0b 100%)' }} aria-hidden />

        <div className="relative wrap pt-32 md:pt-40 pb-16 text-center">
          <p className="text-brass text-xs tracking-[0.25em] uppercase mb-5">Jerusalem, 1961</p>
          <h1 className="font-serif text-4xl md:text-6xl font-normal leading-[1.08] mb-6 text-stone-50 max-w-4xl mx-auto">
            The Holocaust, told in a courtroom, by the people who lived it
          </h1>
          <p className="text-stone-300 text-lg max-w-2xl mx-auto leading-relaxed mb-10">
            The complete record of the trial of Adolf Eichmann: every session in English and in the Hebrew protocol, and every witness, line by line.
          </p>
          <div id="search" className="max-w-2xl mx-auto text-left">
            <TrialSearch withAsk align="center" />
          </div>
          <p className="text-stone-500 text-xs mt-3">Search finds names, places and words. Ask answers in plain words, quoting the record and citing the line.</p>

          <dl className="mt-14 max-w-4xl mx-auto grid grid-cols-2 md:grid-cols-4 gap-px bg-stone-800 border border-stone-800 rounded-2xl overflow-hidden text-left">
            {STATS.map((s) => (
              <div key={s.label} className="bg-stone-950/90 px-5 py-4">
                <dt className="sr-only">{s.label}</dt>
                <dd className="font-serif text-3xl text-stone-50">{s.n}</dd>
                <dd className="text-stone-400 text-sm">{s.label}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* Four ways into the record */}
      <section className="py-20">
        <div className="wrap">
          <p className="text-brass text-xs tracking-[0.25em] uppercase mb-3">Where to begin</p>
          <h2 className="font-serif text-3xl md:text-4xl mb-10">Four ways into the record</h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {DOORS.map((d, k) => (
              <Link key={d.href} href={d.href} className="group flex flex-col gap-3 p-6 rounded-2xl border border-stone-800 bg-stone-900 hover:border-brass/60 transition-colors">
                <span className="font-serif text-3xl text-brass">{String(k + 1).padStart(2, '0')}</span>
                <span className="font-serif text-xl text-stone-100 group-hover:text-white">{d.title}</span>
                <span className="text-sm text-stone-400 leading-relaxed">{d.body}</span>
                <span className="mt-auto pt-2 text-sm text-brass-soft">Open →</span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* The shape of the trial */}
      <section className="pb-20">
        <div className="wrap">
          <div className="flex items-baseline justify-between gap-4 flex-wrap mb-6">
            <h2 className="font-serif text-3xl md:text-4xl">The trial, session by session</h2>
            <Link href="/sessions" className="text-sm text-brass-soft hover:text-brass">All 121 sessions →</Link>
          </div>
          <ol className="flex w-full gap-1 h-14 rounded-xl overflow-hidden" aria-label="Phases of the trial">
            {PHASES.map((p) => (
              <li key={p.id} style={{ flexGrow: p.b - p.a + 1, flexBasis: 0, minWidth: 14 }}>
                <Link href={p.href} title={`${p.label}, sessions ${p.a}–${p.b}`} className={`block h-full ${p.tone} opacity-80 hover:opacity-100 transition-opacity`}>
                  <span className="sr-only">{p.label}, sessions {p.a} to {p.b}</span>
                </Link>
              </li>
            ))}
          </ol>
          <ul className="mt-4 grid grid-cols-2 md:grid-cols-6 gap-x-4 gap-y-3 text-sm">
            {PHASES.map((p) => (
              <li key={p.id}>
                <Link href={p.href} className="group block">
                  <span className="flex items-center gap-2 text-stone-200 group-hover:text-white"><span className={`w-2.5 h-2.5 rounded-sm ${p.tone}`} aria-hidden />{p.label}</span>
                  <span className="text-stone-500 text-xs">Sessions {p.a}–{p.b}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Testimonies to begin with */}
      <section className="py-20 border-t border-stone-800 bg-stone-900/40">
        <div className="wrap">
          <div className="flex items-baseline justify-between gap-4 flex-wrap mb-8">
            <h2 className="font-serif text-3xl md:text-4xl">Testimonies to begin with</h2>
            <Link href="/witnesses" className="text-sm text-brass-soft hover:text-brass">All 110 witnesses →</Link>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {START.map((w) => (
              <Link key={w.id} href={`/t/${w.id}`} className="group rounded-2xl border border-stone-800 bg-stone-950 overflow-hidden hover:border-brass/60 transition-colors">
                <div className="relative aspect-[4/3] bg-stone-900">
                  <Image src={w.img} alt={w.name} fill sizes="(max-width: 640px) 100vw, 25vw" className="object-cover object-top grayscale group-hover:grayscale-0 transition-all duration-500" />
                </div>
                <div className="p-5">
                  <p className="text-xs text-stone-500 mb-1">{w.when}</p>
                  <p className="font-serif text-xl text-stone-100">{w.name} <span className="font-hebrew text-base text-stone-500" lang="he" dir="rtl">{w.he}</span></p>
                  <p className="mt-2 text-sm text-stone-400 leading-relaxed">{w.line}</p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Why this trial */}
      <section className="py-24 border-t border-stone-800">
        <div className="wrap"><div className="max-w-3xl">
          <p className="text-brass text-xs tracking-[0.25em] uppercase mb-3">Why this trial</p>
          <h2 className="font-serif text-3xl md:text-4xl mb-8">When the Holocaust was first heard, not only documented</h2>
          <div className="space-y-5 text-stone-300 text-lg leading-relaxed">
            <p>Before 1961 the Holocaust was known mostly from German documents. Survivors rarely spoke in public, and courts focused on perpetrators, not on what people lived through.</p>
            <p>In Jerusalem more than one hundred witnesses told the court what happened to them, in ghettos, camps and forests, in public and on the record. The world listened, and testimony became how the Holocaust is remembered.</p>
            <p className="text-stone-400">This archive keeps that record whole and readable. The words are the record; the tools here only help you find them, and every answer points back to the line it comes from.</p>
          </div>
          <div className="mt-10 flex flex-wrap gap-3">
            <Link href="/witnesses" className="px-5 py-3 rounded-xl bg-brass text-stone-950 text-sm font-medium hover:bg-brass-soft">Begin with the witnesses</Link>
            <Link href="/about" className="px-5 py-3 rounded-xl border border-stone-700 text-stone-200 text-sm hover:border-stone-500">About this archive</Link>
          </div>
        </div></div>
      </section>
    </main>
  );
}
