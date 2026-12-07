import type { Metadata } from 'next';
import ServerText from '../components/ServerText';
import { trialDb } from '@/lib/trial-db';
import { witnessesMd } from '@/lib/agent-md';

export const dynamic = 'force-dynamic';
import WitnessesClient from './WitnessesClient';

export const metadata: Metadata = {
  alternates: { canonical: "/witnesses" },
  title: "Witnesses",
  description: "Meet the 110+ witnesses who testified at the Eichmann Trial in Jerusalem, 1961. Explore their testimonies and stories.",
  openGraph: {
    title: "Witnesses | The Eichmann Trial",
    description: "Meet the 110+ witnesses who testified at the Eichmann Trial in Jerusalem, 1961.",
  },
  keywords: ["Eichmann Trial Witnesses", "Holocaust Survivors", "Trial Testimony", "Jerusalem 1961"],
};

export default async function WitnessesPage() {
  const db = trialDb();
  const text = db ? await witnessesMd(db, '').catch(() => null) : null;
  return <><ServerText md={text} more="/witnesses.md" /><WitnessesClient /></>;
}
