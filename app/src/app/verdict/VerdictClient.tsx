'use client';

import { useEffect, useState } from 'react';
import { useAIAssistant } from '../components/AIAssistant';
import { parseEntityMarkers } from '../components/EntityLink';

interface ParsedSection {
  type: 'heading' | 'paragraph' | 'major-heading';
  content: string;
  number?: string;
}

// Helper to render text with entity links
function renderTextWithEntities(text: string, key: string) {
  return parseEntityMarkers(text, key);
}

export default function VerdictClient() {
  const [content, setContent] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const { setContext, openAssistant } = useAIAssistant();

  useEffect(() => {
    async function loadContent() {
      try {
        const res = await fetch('/data/verdict.md');
        const text = await res.text();
        setContent(text);
        
        // Register content with AI assistant
        setContext('verdict', text, 'The Judgment');
      } catch (error) {
        console.error('Failed to load verdict:', error);
      } finally {
        setLoading(false);
      }
    }
    loadContent();
  }, [setContext]);

  if (loading) {
    return (
      <main className="min-h-screen flex items-center justify-center">
        <div className="text-stone-500">Loading...</div>
      </main>
    );
  }

  // Parse the content into proper paragraphs
  // The text has numbered sections like "2. " that start new paragraphs
  const parseContent = (text: string): ParsedSection[] => {
    const lines = text.split('\n');
    const sections: ParsedSection[] = [];
    
    // Find where the body starts - look for "has been brought" to handle entity markers
    const bodyStartIndex = lines.findIndex(l => l.includes('has been brought to trial'));
    if (bodyStartIndex === -1) return sections;
    
    // Join all lines from body start into one string, preserving line breaks
    let currentParagraph = '';
    
    for (let i = bodyStartIndex; i < lines.length; i++) {
      const line = lines[i].trim();
      
      // Skip empty lines - they might indicate paragraph breaks
      if (!line) {
        if (currentParagraph.trim()) {
          sections.push({ type: 'paragraph', content: currentParagraph.trim() });
          currentParagraph = '';
        }
        continue;
      }
      
      // Check for major headings
      if (line === 'JUDGMENT' || line === 'SENTENCE') {
        if (currentParagraph.trim()) {
          sections.push({ type: 'paragraph', content: currentParagraph.trim() });
          currentParagraph = '';
        }
        sections.push({ type: 'major-heading', content: line });
        continue;
      }
      
      // Check for numbered section starts (e.g., "2. In this maze...")
      const numberedMatch = line.match(/^(\d+)\.\s+([A-Z].*)/);
      if (numberedMatch) {
        // Save any accumulated paragraph
        if (currentParagraph.trim()) {
          sections.push({ type: 'paragraph', content: currentParagraph.trim() });
          currentParagraph = '';
        }
        // Start a new section - the number is the heading, rest starts the paragraph
        sections.push({ 
          type: 'heading', 
          content: `Section ${numberedMatch[1]}`,
          number: numberedMatch[1]
        });
        currentParagraph = numberedMatch[2] + ' ';
        continue;
      }
      
      // Regular line - append to current paragraph
      currentParagraph += line + ' ';
    }
    
    // Don't forget the last paragraph
    if (currentParagraph.trim()) {
      sections.push({ type: 'paragraph', content: currentParagraph.trim() });
    }
    
    return sections;
  };
  
  const sections = parseContent(content);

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
          <p className="text-stone-300 text-xs tracking-[0.3em] uppercase mb-4">December 11-12, 1961</p>
          <h1 className="font-serif text-4xl md:text-5xl font-light mb-6">
            The Judgment
          </h1>
          <p className="text-stone-300 text-lg max-w-3xl mx-auto leading-relaxed mb-8">
            The verdict rendered by the District Court of Jerusalem in Criminal Case No. 40/61
          </p>
          
          {/* AI Guide Button */}
          <button onClick={openAssistant} className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-brass text-stone-950 text-sm font-medium hover:bg-brass-soft transition-colors">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.8} strokeLinecap="round" aria-hidden><path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5 18 18M6 18l2.5-2.5M15.5 8.5 18 6" /></svg>
            Ask about the Judgment
          </button>
        </div>
      </section>

      {/* Judges Panel */}
      <section className="py-10 px-6 border-b border-stone-900 bg-stone-900/50">
        <div className="max-w-3xl mx-auto">
          <p className="text-stone-500 text-xs tracking-[0.2em] uppercase text-center mb-6">The Court</p>
          <div className="flex justify-center gap-12 text-sm">
            <div className="text-center">
              <p className="text-stone-500 text-xs mb-1">Presiding</p>
              <p className="text-stone-200 font-medium">Judge Moshe Landau</p>
            </div>
            <div className="text-center">
              <p className="text-stone-500 text-xs mb-1">Judge</p>
              <p className="text-stone-200 font-medium">Benjamin Halevi</p>
            </div>
            <div className="text-center">
              <p className="text-stone-500 text-xs mb-1">Judge</p>
              <p className="text-stone-200 font-medium">Yitzchak Raveh</p>
            </div>
          </div>
        </div>
      </section>

      {/* Content */}
      <section className="py-16 px-6">
        <div className="max-w-3xl mx-auto">
          <div className="space-y-6">
            {sections.map((section, idx) => {
              if (section.type === 'major-heading') {
                return (
                  <h2 key={idx} className="font-serif text-2xl text-stone-100 mt-16 mb-8 text-center">
                    {renderTextWithEntities(section.content, `mh-${idx}`)}
                  </h2>
                );
              }
              
              if (section.type === 'heading') {
                return (
                  <div key={idx} className="mt-12 mb-6 border-b border-stone-800 pb-3">
                    <h2 className="font-serif text-xl text-stone-200 flex items-center gap-3">
                      <span className="text-brass font-mono text-lg">{section.number}.</span>
                    </h2>
                  </div>
                );
              }
              
              // Paragraph
              return (
                <p key={idx} className="text-stone-400 leading-relaxed text-lg">
                  {renderTextWithEntities(section.content, `p-${idx}`)}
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
            The judgment was delivered on December 11-12, 1961.
          </p>
          <p className="text-stone-600 text-xs mt-2">
            Adolf Eichmann was found guilty on all counts and sentenced to death.
            The sentence was carried out on May 31, 1962.
          </p>
        </div>
      </section>
    </main>
  );
}
