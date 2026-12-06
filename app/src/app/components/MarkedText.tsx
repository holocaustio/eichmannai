'use client';

// A turn of testimony with its names marked (links to their records) and search terms highlighted.
import Link from 'next/link';
import { findTerms } from '@/lib/fold';

type Mark = [number, number, string, string?];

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
    if (hl.some(([x, y]) => a >= x && b <= y)) piece = <mark className="bg-amber-300/30 text-inherit rounded-sm">{piece}</mark>;
    const m = marks.find(([x, y]) => a >= x && b <= y);
    if (m && !m[2].startsWith('local:')) {
      piece = <Link href={`/explore/${m[2]}`} className="underline decoration-stone-500 decoration-dotted underline-offset-4 hover:decoration-amber-300 hover:text-amber-100">{piece}</Link>;
    }
    out.push(<span key={a}>{piece}</span>);
  }
  return <>{out}</>;
}
