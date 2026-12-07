import type { Metadata } from 'next';
import ServerText from '../components/ServerText';
import { trialDb } from '@/lib/trial-db';
import { exploreMd } from '@/lib/agent-md';

export const dynamic = 'force-dynamic';
import ExploreClient from './ExploreClient';

export const metadata: Metadata = {
  alternates: { canonical: "/explore" },
  title: "Explore",
  description: "Explore entities, connections, and the timeline of the Eichmann Trial. Navigate people, places, organizations, and events from the 1961 proceedings.",
  openGraph: {
    title: "Explore | The Eichmann Trial",
    description: "Explore entities, connections, and the timeline of the Eichmann Trial.",
  },
  keywords: ["Eichmann Trial Timeline", "Trial Entities", "Holocaust History", "Jerusalem 1961", "Trial Sessions"],
};

export default async function ExplorePage() {
  const db = trialDb();
  const text = db ? await exploreMd(db, '').catch(() => null) : null;
  return <><ServerText md={text} more="/explore.md" /><ExploreClient /></>;
}
