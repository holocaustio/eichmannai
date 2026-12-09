'use client';

import { useEffect, useState } from 'react';
import { useAIAssistant } from '../components/AIAssistant';
import { parseEntityMarkers } from '../components/EntityLink';
import PageHero from '../components/PageHero';

type Language = 'en' | 'he';

// Helper to render text with entity links (only for English)
function renderTextWithEntities(text: string, isEnglish: boolean, key: string) {
  if (!isEnglish) {
    return text;
  }
  return parseEntityMarkers(text, key);
}

export default function OpeningStatementClient() {
  const [content, setContent] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [language, setLanguage] = useState<Language>('en');
  const { setContext, openAssistant } = useAIAssistant();

  useEffect(() => {
    async function loadContent() {
      setLoading(true);
      try {
        const file = language === 'en' ? '/data/opening-statement-en.md' : '/data/opening-statement.md';
        const res = await fetch(file);
        const text = await res.text();
        setContent(text);
        
        // Register content with AI assistant
        setContext('opening-statement', text, 'The Opening Statement');
      } catch (error) {
        console.error('Failed to load opening statement:', error);
      } finally {
        setLoading(false);
      }
    }
    loadContent();
  }, [language, setContext]);

  if (loading) {
    return (
      <main className="min-h-screen flex items-center justify-center">
        <div className="text-stone-500">Loading...</div>
      </main>
    );
  }

  // Parse markdown content
  const lines = content.split('\n');
  // Find body start - skip header metadata
  const bodyStartIndex = language === 'en' 
    ? lines.findIndex(l => l.startsWith('## THE ATTORNEY') || l.includes('Introduction'))
    : lines.findIndex(l => l.startsWith('## הקדמה'));
  const bodyLines = bodyStartIndex > 0 ? lines.slice(bodyStartIndex) : lines.slice(12);

  return (
    <main className="min-h-screen">
      <PageHero eyebrow="17 and 18 April 1961 · Sessions 6 to 8" title="The Opening Statement" lede="Attorney General Gideon Hausner’s address to the court, delivered over three sessions." image="/herobg2.jpg">
        <div className="flex flex-wrap items-center gap-3">
          <button onClick={openAssistant} className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-brass text-stone-950 text-sm font-medium hover:bg-brass-soft transition-colors">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.8} strokeLinecap="round" aria-hidden><path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5 18 18M6 18l2.5-2.5M15.5 8.5 18 6" /></svg>
            Ask about the opening speech
          </button>
          <div role="group" aria-label="Language" className="flex p-1 rounded-xl bg-stone-950/70 border border-stone-800">
            <button onClick={() => setLanguage('en')} className={`px-3.5 py-1.5 text-sm rounded-lg ${language === 'en' ? 'bg-brass text-stone-950' : 'text-stone-400 hover:text-stone-100'}`}>English</button>
            <button onClick={() => setLanguage('he')} className={`px-3.5 py-1.5 text-sm rounded-lg ${language === 'he' ? 'bg-brass text-stone-950' : 'text-stone-400 hover:text-stone-100'}`}>עברית</button>
          </div>
        </div>
      </PageHero>

      {/* Quote Section */}
      <section className="pt-10">
        <div className="wrap"><div className="max-w-3xl mx-auto">
          <div className="border border-stone-700 bg-raised rounded-2xl px-8 py-8" dir={language === 'he' ? 'rtl' : 'ltr'}>
            {language === 'he' ? (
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
            dir={language === 'he' ? 'rtl' : 'ltr'}
            lang={language === 'he' ? 'he' : 'en'}
          >
            {bodyLines.map((line, idx) => {
              const trimmed = line.trim();
              const isEnglish = language === 'en';
              if (!trimmed) return null;
              
              // Section headers (## in markdown)
              if (trimmed.startsWith('## ')) {
                const headerText = trimmed.replace('## ', '');
                return (
                  <h2 key={idx} className="font-serif text-2xl md:text-3xl text-stone-100 mt-16 mb-6 border-b border-stone-800 pb-4 first:mt-0">
                    {renderTextWithEntities(headerText, isEnglish, `h-${idx}`)}
                  </h2>
                );
              }
              
              // Part markers (skip)
              if (trimmed.startsWith('<!-- Part')) return null;
              if (trimmed.startsWith('(Part ')) return null;
              if (trimmed.startsWith('SESSION No.')) {
                return (
                  <p key={idx} className="text-stone-500 text-sm">
                    {trimmed}
                  </p>
                );
              }
              
              // Blockquotes
              if (trimmed.startsWith('> ')) {
                const quoteText = trimmed.replace(/^>\s*/, '').replace(/^\*/, '').replace(/\*$/, '');
                return (
                  <blockquote key={idx} className={`border-${language === 'he' ? 'r' : 'l'}-4 border-brass/70 ${language === 'he' ? 'pr-6' : 'pl-6'} py-2 text-stone-300 italic`}>
                    {renderTextWithEntities(quoteText, isEnglish, `q-${idx}`)}
                  </blockquote>
                );
              }
              
              // Bold text (already in **)
              if (trimmed.startsWith('**') && trimmed.endsWith('**')) {
                const boldText = trimmed.replace(/\*\*/g, '');
                return (
                  <p key={idx} className="text-stone-300 font-medium">
                    {renderTextWithEntities(boldText, isEnglish, `b-${idx}`)}
                  </p>
                );
              }
              
              // Horizontal rules
              if (trimmed === '---') {
                return <hr key={idx} className="border-stone-800 my-12" />;
              }
              
              // End markers
              if (trimmed.startsWith('*סוף') || trimmed.startsWith('*End')) {
                const endText = trimmed.replace(/^\*/, '').replace(/\*$/, '');
                return (
                  <p key={idx} className="text-stone-600 text-center italic mt-16">
                    {renderTextWithEntities(endText, isEnglish, `e-${idx}`)}
                  </p>
                );
              }
              
              // Regular paragraphs
              return (
                <p key={idx} className="font-serif text-stone-300 leading-relaxed text-[1.2rem]">
                  {renderTextWithEntities(trimmed, isEnglish, `p-${idx}`)}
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
            Source: {language === 'en' ? 'Nizkor Project (Wayback Machine Archive)' : 'Official Trial Transcripts, Volume 1'}
          </p>
        </div>
      </section>
    </main>
  );
}
