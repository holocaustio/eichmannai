import type { Metadata } from 'next';
import { pageMeta } from '@/lib/seo';

export const metadata: Metadata = pageMeta({
  title: 'Search the record',
  description: 'Search every line of the Eichmann trial record, in English and Hebrew: testimony, the opening speech and the Judgment, with each result linked to its line.',
  path: '/search',
});

export default function SearchLayout({ children }: { children: React.ReactNode }) {
  return children;
}
