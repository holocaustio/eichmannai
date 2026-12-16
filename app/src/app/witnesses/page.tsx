import type { Metadata } from 'next';
import { pageMeta } from '@/lib/seo';
import ServerText from '../components/ServerText';
import { trialDb } from '@/lib/trial-db';
import { witnessesMd } from '@/lib/agent-md';

export const dynamic = 'force-dynamic';
import WitnessesClient from './WitnessesClient';

export const metadata: Metadata = pageMeta({
  title: 'The witnesses',
  description: 'The 110 witnesses who testified at the Eichmann trial in Jerusalem, 1961, in the order they were heard: their testimony in English and Hebrew, and the courtroom audio.',
  path: '/witnesses',
});

export default async function WitnessesPage() {
  const db = trialDb();
  const text = db ? await witnessesMd(db, '').catch(() => null) : null;
  return <><ServerText md={text} more="/witnesses.md" /><WitnessesClient /></>;
}
