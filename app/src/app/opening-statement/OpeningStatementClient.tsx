'use client';

import { useEffect, useState } from 'react';
import { useAIAssistant } from '../components/AIAssistant';
import { parseEntityMarkers } from '../components/EntityLink';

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
      {/* Hero */}
      <section className="min-h-[400px] flex flex-col justify-center items-center px-6 relative overflow-hidden">
        {/* Background Image */}
        <div 
          className="absolute inset-0 bg-cover bg-center bg-no-repeat"
          style={{
            backgroundImage: 'url(/herobg2.jpg)',
          }}
        />
        {/* Dark Overlay */}
        <div className="absolute inset-0 bg-stone-950/70" />
        {/* Inner Shadow / Vignette */}
        <div 
          className="absolute inset-0 pointer-events-none"
          style={{
            background: 'radial-gradient(ellipse at center, rgba(12,10,8,0) 0%, rgba(12,10,8,0.3) 50%, rgba(12,10,8,1) 100%)'
          }}
        />
        
        <div className="max-w-4xl mx-auto text-center relative z-10 pt-32 pb-20" style={{ textShadow: '0 2px 8px rgba(0,0,0,0.5)' }}>
          <p className="text-stone-300 text-xs tracking-[0.3em] uppercase mb-4">April 17-18, 1961 • Sessions 6-8</p>
          <h1 className="font-serif text-4xl md:text-5xl font-light mb-6">
            The Opening Statement
          </h1>
          <p className="text-stone-300 text-lg max-w-3xl mx-auto leading-relaxed mb-8">
            Attorney General Gideon Hausner&apos;s historic address to the court
          </p>
          
          {/* AI Guide Button */}
          <button onClick={openAssistant} className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-brass text-stone-950 text-sm font-medium hover:bg-brass-soft transition-colors">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.8} strokeLinecap="round" aria-hidden><path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5 18 18M6 18l2.5-2.5M15.5 8.5 18 6" /></svg>
            Ask about the opening speech
          </button>
        </div>
      </section>

      {/* Quote Section */}
      <section className="py-12 px-6 border-b border-stone-900 bg-stone-900/50">
        <div className="max-w-3xl mx-auto">
          {/* Language Toggle */}
          <div className="flex justify-center gap-2 mb-8">
            <button
              onClick={() => setLanguage('en')}
              className={`px-4 py-2 text-sm border transition-colors ${
                language === 'en'
                  ? 'bg-stone-700 border-stone-600 text-stone-200'
                  : 'bg-transparent border-stone-700 text-stone-500 hover:border-stone-600 hover:text-stone-400'
              }`}
            >
              English
            </button>
            <button
              onClick={() => setLanguage('he')}
              className={`px-4 py-2 text-sm border transition-colors ${
                language === 'he'
                  ? 'bg-stone-700 border-stone-600 text-stone-200'
                  : 'bg-transparent border-stone-700 text-stone-500 hover:border-stone-600 hover:text-stone-400'
              }`}
            >
              עברית
            </button>
          </div>
          
          <div className="border border-stone-700 bg-raised rounded-2xl px-8 py-8 text-center" dir={language === 'he' ? 'rtl' : 'ltr'}>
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
        </div>
      </section>

      {/* Content */}
      <section className="py-16 px-6">
        <div className="max-w-3xl mx-auto">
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
                  <h2 key={idx} className="text-2xl text-stone-200 mt-16 mb-8 border-b border-stone-800 pb-4 first:mt-0">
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
                <p key={idx} className="text-stone-400 leading-relaxed text-lg">
                  {renderTextWithEntities(trimmed, isEnglish, `p-${idx}`)}
                </p>
              );
            })}
          </div>
        </div>
      </section>

      {/* Footer note */}
      <section className="py-12 px-6 border-t border-stone-900 bg-stone-900/30">
        <div className="max-w-3xl mx-auto text-center">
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
