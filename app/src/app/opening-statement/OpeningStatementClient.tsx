'use client';

import { type ReactNode, useEffect, useMemo, useState } from 'react';
import { useAIAssistant } from '../components/AIAssistant';
import { parseEntityMarkers } from '../components/EntityLink';
import PageHero from '../components/PageHero';
import { parseSpeech, speechParts } from '@/lib/speech';

type Language = 'en' | 'he';

const FILES: Record<Language, string> = { en: '/data/opening-statement-en.md', he: '/data/opening-statement.md' };

// Where the English transcript has a hole: what is missing, and the Hebrew words it starts at
const MISSING: Record<string, { note: string; from: string }> = {
  'part 6': {
    note: 'Two chapters are missing here from the English transcript this page uses: the extermination in Poland, and in the Soviet Union and the other areas that fell to Nazi Germany. The Hebrew record has both.',
    from: 'ההשמדה בפולין',
  },
  'closing words': {
    note: 'The English transcript this page uses stops here. In the Hebrew record the speech goes on: the charges against the Accused, the evidence to come, and the closing words to the judges.',
    from: 'אשמתו של אדולף אייכמן היא בייזום',
  },
};

/** The words of the speech, with entity links (English), the transcript's notes, and foreign phrases. */
function words(text: string, he: boolean, key: string): ReactNode[] {
  return speechParts(text, he).map((p, i) => {
    const k = `${key}-${i}`;
    if (p.kind === 'note') return <span key={k} className="font-sans text-sm not-italic text-stone-500"> [{parseEntityMarkers(p.text, k)}]</span>;
    if (p.kind === 'foreign') return <bdi key={k} dir="ltr">{p.text}</bdi>;
    return <span key={k}>{he ? p.text : parseEntityMarkers(p.text, k)}</span>;
  });
}

export default function OpeningStatementClient() {
  const [loaded, setLoaded] = useState<{ language: Language; text: string } | null>(null);
  const [failed, setFailed] = useState(false);
  const [language, setLanguage] = useState<Language>('en');
  const [startAt, setStartAt] = useState<string | null>(null);
  const { setContext, openAssistant } = useAIAssistant();
  const he = language === 'he';

  useEffect(() => {
    let current = true; // a slower answer for the other language must not replace this one
    async function loadContent() {
      setFailed(false);
      try {
        const res = await fetch(FILES[language]);
        if (!res.ok) throw new Error(`${FILES[language]}: ${res.status}`);
        const text = await res.text();
        if (!current) return;
        setLoaded({ language, text });
        setContext('opening-statement', text, 'The Opening Statement');
      } catch (error) {
        console.error('Failed to load opening statement:', error);
        if (current) setFailed(true);
      }
    }
    loadContent();
    return () => { current = false; };
  }, [language, setContext]);

  const ready = loaded?.language === language;
  const blocks = useMemo(() => (loaded ? parseSpeech(loaded.text) : []), [loaded]);
  const startIndex = startAt === null ? -1 : blocks.findIndex((b) => (b.kind === 'heading' || b.kind === 'paragraph') && b.text.startsWith(startAt));

  // coming from a gap in the English: go on reading at the same place in the Hebrew
  useEffect(() => {
    if (ready && startIndex >= 0) document.getElementById(`speech-${startIndex}`)?.scrollIntoView();
  }, [ready, startIndex]);

  const choose = (l: Language, from: string | null = null) => { setStartAt(from); setLanguage(l); };

  return (
    <main className="min-h-screen">
      <PageHero eyebrow="17 and 18 April 1961 · Sessions 6 to 8" title="The Opening Statement" lede="Attorney General Gideon Hausner’s address to the court, delivered over three sessions." image="/herobg2.jpg">
        <div className="flex flex-wrap items-center gap-3">
          <button onClick={openAssistant} className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-brass text-stone-950 text-sm font-medium hover:bg-brass-soft transition-colors">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.8} strokeLinecap="round" aria-hidden><path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5 18 18M6 18l2.5-2.5M15.5 8.5 18 6" /></svg>
            Ask about the opening speech
          </button>
          <div role="group" aria-label="Language" className="flex p-1 rounded-xl bg-stone-950/70 border border-stone-800">
            <button aria-pressed={!he} onClick={() => choose('en')} className={`px-3.5 py-1.5 text-sm rounded-lg ${language === 'en' ? 'bg-brass text-stone-950' : 'text-stone-400 hover:text-stone-100'}`}>English</button>
            <button lang="he" aria-pressed={he} onClick={() => choose('he')} className={`px-3.5 py-1.5 text-sm rounded-lg ${he ? 'bg-brass text-stone-950' : 'text-stone-400 hover:text-stone-100'}`}>עברית</button>
          </div>
        </div>
      </PageHero>

      {/* Quote Section */}
      <section className="pt-10">
        <div className="wrap"><div className="max-w-3xl mx-auto">
          <div className="border border-stone-700 bg-raised rounded-2xl px-8 py-8" dir={he ? 'rtl' : 'ltr'}>
            {he ? (
              <p className="text-stone-100 text-xl md:text-2xl leading-relaxed font-serif" dir="rtl">
                &ldquo;במקום זה, בו אני עומד לפניכם, שופטי ישראל, ללמד קטגוריה על אדולף אייכמן – 
                אין אני עומד יחידי; עמדי ניצבים כאן בשעה זו שישה מיליון קטגורים.&rdquo;
              </p>
            ) : (
              <p className="text-stone-100 text-xl md:text-2xl leading-relaxed font-serif">
                &ldquo;When I stand before you here, Judges of Israel, to lead the Prosecution of Adolf Eichmann, 
                I am not standing alone. With me are six million accusers.&rdquo;
              </p>
            )}
            <p className="text-brass text-sm mt-6">— Gideon Hausner, Attorney General</p>
          </div>
        </div></div>
      </section>

      {/* Content */}
      <section className="py-12">
        <div className="wrap"><div className="max-w-3xl mx-auto">
          <div 
            className="space-y-6"
            dir={he ? 'rtl' : 'ltr'}
            lang={he ? 'he' : 'en'}
          >
            {!ready && <p className="text-stone-500 font-sans" dir="ltr">{failed ? 'The text could not be loaded. Please reload the page.' : 'Loading...'}</p>}
            {ready && blocks.map((b, i) => {
              const id = `speech-${i}`;
              if (b.kind === 'missing') {
                const gap = MISSING[b.what];
                return (
                  <aside key={i} className="border border-stone-700 bg-raised rounded-2xl px-6 py-5 text-stone-300">
                    <p>{gap?.note ?? 'Part of the speech is missing here from the transcript this page uses.'}</p>
                    {gap && <button onClick={() => choose('he', gap.from)} className="mt-3 text-brass underline underline-offset-4 hover:text-brass-soft">Continue in the Hebrew record</button>}
                  </aside>
                );
              }
              if (b.kind === 'heading') {
                return (
                  <h2 key={i} id={id} className="scroll-mt-24 font-serif text-2xl md:text-3xl text-stone-100 mt-16 mb-6 border-b border-stone-800 pb-4 first:mt-0">
                    {words(b.text, he, id)}
                  </h2>
                );
              }
              if (b.kind === 'quote') {
                return (
                  <blockquote key={i} className="record border-s-4 border-brass/70 ps-6 py-1 space-y-4 font-serif text-stone-300 leading-relaxed text-[1.1rem]">
                    {b.paragraphs.map((lines, p) => (
                      <p key={p}>
                        {lines.map((l, n) => <span key={n}>{n > 0 && <br />}{words(l, he, `${id}-${p}-${n}`)}</span>)}
                      </p>
                    ))}
                  </blockquote>
                );
              }
              return (
                <p key={i} id={id} className="scroll-mt-24 font-serif text-stone-300 leading-relaxed text-[1.2rem]">
                  {b.speaker && <strong className="text-stone-100">{b.speaker}: </strong>}
                  {words(b.text, he, id)}
                </p>
              );
            })}
          </div>
        </div></div>
      </section>

      {/* Footer note */}
      <section className="py-10 border-t border-stone-800 bg-stone-900/30">
        <div className="wrap">
          <p className="text-stone-500 text-sm">
            The opening statement was delivered over Sessions 6, 7, and 8 of the trial.
          </p>
          <p className="text-stone-600 text-xs mt-2">
            Source: {he ? 'The published Hebrew protocol (Israel State Archives), volume 1, pages 55 to 99' : 'The Nizkor Project transcript. Notes in [brackets] are the transcript’s own'}
          </p>
        </div>
      </section>
    </main>
  );
}
