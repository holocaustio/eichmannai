'use client';

// A turn of testimony with its names marked (links to their records) and search terms highlighted.
import Link from 'next/link';
import { findTerms } from '@/lib/fold';

type Mark = [number, number, string, string?];

// names from the knowledge graph, tinted by kind: people brass, places blue, organisations
// violet, events green, documents plain; dotted underline, solid on hover
const KIND: [RegExp, string][] = [
  [/^(t:|witness|person-)/, 'text-[#ecd59a] decoration-[#d9bb6c]/60'],
  [/^place-/, 'text-sky-200 decoration-sky-400/50'],
  [/^org-/, 'text-violet-200 decoration-violet-400/50'],
  [/^event-/, 'text-emerald-200 decoration-emerald-400/50'],
];
const tint = (id: string) => KIND.find(([re]) => re.test(id))?.[1] || 'text-stone-100 decoration-stone-400/60';
// A witness named in the text opens the witness's record (which links on to the testimony).
const hrefOf = (id: string) => `/explore/${encodeURIComponent(id.startsWith('t:') ? id.slice(2) : id)}`;

export default function MarkedText({ text, marks = [], terms = [] }: { text: string; marks?: Mark[]; terms?: string[] }) {
  const hl = terms.length ? findTerms(text, terms) : [];
  // cut points from both, then render each piece with its link and highlight
  const cuts = new Set<number>([0, text.length]);
  for (const [a, b] of marks) { cuts.add(a); cuts.add(b); }
  for (const [a, b] of hl) { cuts.add(a); cuts.add(b); }
  const pts = [...cuts].filter((x) => x >= 0 && x <= text.length).sort((a, b) => a - b);
  const out: React.ReactNode[] = [];
  for (let k = 0; k < pts.length - 1; k++) {
    const [a, b] = [pts[k], pts[k + 1]];
    if (a === b) continue;
    let piece: React.ReactNode = text.slice(a, b);
    if (hl.some(([x, y]) => a >= x && b <= y)) piece = <mark className="bg-brass/25 text-inherit rounded-sm">{piece}</mark>;
    const m = marks.find(([x, y]) => a >= x && b <= y);
    if (m && !m[2].startsWith('local:')) {
      piece = <Link href={hrefOf(m[2])} prefetch={false} className={`underline decoration-dotted underline-offset-4 hover:decoration-solid ${tint(m[2])}`}>{piece}</Link>;
    }
    out.push(<span key={a}>{piece}</span>);
  }
  return <>{out}</>;
}
