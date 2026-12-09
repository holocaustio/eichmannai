'use client';

import React from 'react';
import { useAIAssistant } from './AIAssistantProvider';
import { AIAssistantChat } from './AIAssistantChat';

// Context-specific labels and descriptions
const BUBBLE_LABELS: Record<string, { title: string; subtitle: string }> = {
  'opening-statement': { title: 'Ask about the opening speech', subtitle: 'Answers cite the line' },
  'testimony': { title: 'Ask about this testimony', subtitle: 'Answers cite the line' },
  'verdict': { title: 'Ask about the Judgment', subtitle: 'Answers cite the line' },
  'trial': { title: 'Your answer', subtitle: 'From the passages found' },
};

export function AIAssistantBubble() {
  const { isOpen, contextType, toggleAssistant } = useAIAssistant();

  // Only show on relevant pages
  if (!contextType) {
    return null;
  }

  const labels = BUBBLE_LABELS[contextType] || { title: 'Ask', subtitle: 'Answers cite the line' };

  return (
    <>
      {/* Backdrop for mobile */}
      {isOpen && (
        <div 
          className="fixed inset-0 bg-black/60 backdrop-blur-sm z-40 md:hidden"
          onClick={toggleAssistant}
        />
      )}

      {/* Chat Panel - Full height side panel */}
      {isOpen && (
        <div className="fixed z-50
          inset-x-0 bottom-0 top-16 rounded-t-2xl
          md:top-20 md:bottom-3 md:right-3 md:left-auto md:w-[460px] md:rounded-2xl
          overflow-hidden border border-stone-700/80
          shadow-2xl shadow-black/60
        ">
          <AIAssistantChat />
        </div>
      )}

      {/* Ask: a quiet docked button, not a floating sales pill */}
      {!isOpen && (
        <button
          onClick={toggleAssistant}
          className="fixed bottom-5 right-5 z-50 flex items-center gap-3
            bg-stone-950/95 backdrop-blur-sm border border-brass/70 hover:border-brass
            rounded-xl shadow-lg shadow-black/40 pl-3.5 pr-4 py-2.5 transition-colors group"
          aria-label={labels.title}
        >
          <svg className="w-5 h-5 text-brass shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.6} strokeLinecap="round" aria-hidden>
            <path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5 18 18M6 18l2.5-2.5M15.5 8.5 18 6" />
          </svg>
          <span className="text-left">
            <span className="block text-stone-100 text-sm leading-tight group-hover:text-white">{labels.title}</span>
            <span className="block text-stone-500 text-xs leading-tight">{labels.subtitle}</span>
          </span>
        </button>
      )}
    </>
  );
}
