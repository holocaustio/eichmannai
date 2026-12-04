'use client';

// Search the trial: autocomplete over witnesses, people, places, organisations, documents,
// named events and sessions (any spelling, English or Hebrew); Enter searches every turn.
import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';

type Item = { href: string; kind: string; label: string; labelHe: string | null; sub: string | null; matched: string | null };

const KIND_LABEL: Record<string, string> = {
  witness: 'Witness', person: 'Person', place: 'Place', organisation: 'Organisation', document: 'Document',
  event: 'Event', family: 'Family', session: 'Session',
};

export default function TrialSearch({ initial = '', size = 'large', autoFocus = false }: { initial?: string; size?: 'large' | 'small'; autoFocus?: boolean }) {
  const router = useRouter();
  const [q, setQ] = useState(initial);
  const [items, setItems] = useState<Item[]>([]);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const box = useRef<HTMLDivElement>(null);
  const seq = useRef(0);

  useEffect(() => {
    const term = q.trim();
    if (term.length < 2) { setItems([]); return; }
    const my = ++seq.current;
    const t = setTimeout(async () => {
      try {
        const res = await fetch(`/api/v2/suggest?q=${encodeURIComponent(term)}`);
        const data = await res.json();
        if (my === seq.current) { setItems(data.items || []); setActive(-1); }
      } catch { /* keep the last suggestions */ }
    }, 120);
    return () => clearTimeout(t);
  }, [q]);

  useEffect(() => {
    const close = (e: MouseEvent) => { if (box.current && !box.current.contains(e.target as Node)) setOpen(false); };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, []);

  const go = (href: string) => { setOpen(false); router.push(href); };
  const submit = () => {
    if (active >= 0 && items[active]) return go(items[active].href);
    if (q.trim().length >= 2) go(`/search?q=${encodeURIComponent(q.trim())}`);
  };
  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setOpen(true); setActive((a) => Math.min(items.length, a + 1)); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setActive((a) => Math.max(-1, a - 1)); }
    else if (e.key === 'Enter') { e.preventDefault(); if (active === items.length) go(`/search?q=${encodeURIComponent(q.trim())}`); else submit(); }
    else if (e.key === 'Escape') setOpen(false);
  };
  const large = size === 'large';
  const showList = open && q.trim().length >= 2;

  return (
    <div ref={box} className={`relative w-full ${large ? 'max-w-2xl' : 'max-w-xl'} mx-auto text-left`} style={{ textShadow: 'none' }}>
      <form onSubmit={(e) => { e.preventDefault(); submit(); }} role="search">
        <div className={`flex items-center border ${large ? 'border-stone-500 bg-stone-950/80' : 'border-stone-700 bg-stone-900'} focus-within:border-stone-300 transition-colors`}>
          <svg aria-hidden className={`${large ? 'ml-5 w-5 h-5' : 'ml-3 w-4 h-4'} text-stone-400 shrink-0`} fill="none" viewBox="0 0 24 24" stroke="currentColor"><circle cx="11" cy="11" r="7" strokeWidth="1.5" /><path d="M20 20l-3.5-3.5" strokeWidth="1.5" strokeLinecap="round" /></svg>
          <input
            value={q}
            onChange={(e) => { setQ(e.target.value); setOpen(true); }}
            onFocus={() => setOpen(true)}
            onKeyDown={onKey}
            autoFocus={autoFocus}
            dir="auto"
            placeholder="Search the trial — a witness, a place, a name, any words…"
            aria-label="Search the trial"
            aria-autocomplete="list"
            aria-expanded={showList}
            className={`w-full bg-transparent outline-none text-stone-100 placeholder:text-stone-500 ${large ? 'px-4 py-4 text-lg' : 'px-3 py-2 text-base'}`}
          />
          {q && <button type="button" onClick={() => { setQ(''); setItems([]); }} className="px-3 text-stone-500 hover:text-stone-200" aria-label="Clear">×</button>}
        </div>
      </form>
      {showList && (
        <ul role="listbox" className="absolute z-50 left-0 right-0 mt-1 bg-stone-950 border border-stone-700 shadow-2xl max-h-[70vh] overflow-y-auto">
          {items.map((it, k) => (
            <li key={it.href} role="option" aria-selected={k === active}>
              <button
                type="button"
                onMouseEnter={() => setActive(k)}
                onClick={() => go(it.href)}
                className={`w-full text-left px-4 py-2.5 flex items-baseline gap-3 ${k === active ? 'bg-stone-800' : 'hover:bg-stone-900'}`}
              >
                <span className="text-[10px] tracking-[0.15em] uppercase text-stone-500 w-24 shrink-0">{KIND_LABEL[it.kind] || it.kind}</span>
                <span className="flex-1 min-w-0">
                  <span className="text-stone-100">{it.label}</span>
                  {it.labelHe && <span className="text-stone-400 ml-2" dir="rtl">{it.labelHe}</span>}
                  {it.matched && <span className="text-stone-500 text-sm ml-2">“{it.matched}”</span>}
                  {it.sub && <span className="block text-xs text-stone-500 mt-0.5">{it.sub}</span>}
                </span>
              </button>
            </li>
          ))}
          <li role="option" aria-selected={active === items.length}>
            <button
              type="button"
              onMouseEnter={() => setActive(items.length)}
              onClick={() => go(`/search?q=${encodeURIComponent(q.trim())}`)}
              className={`w-full text-left px-4 py-3 text-sm border-t border-stone-800 ${active === items.length ? 'bg-stone-800' : 'hover:bg-stone-900'} text-stone-300`}
            >
              Search every word of the trial for <span className="text-stone-100">“{q.trim()}”</span> →
            </button>
          </li>
        </ul>
      )}
    </div>
  );
}
