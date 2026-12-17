import type { Metadata } from 'next';
import { pageMeta } from '@/lib/seo';
import ServerText from '../components/ServerText';
import { trialDb } from '@/lib/trial-db';
import { exploreMd } from '@/lib/agent-md';

export const dynamic = 'force-dynamic';
import ExploreClient from './ExploreClient';

export const metadata: Metadata = pageMeta({
  title: 'Explore',
  description: 'The people, places, organisations, documents and events named in the Eichmann trial, each tied to the line of testimony it comes from.',
  path: '/explore',
});

export default async function ExplorePage() {
  const db = trialDb();
  const text = db ? await exploreMd(db, '').catch(() => null) : null;
  return <><ServerText md={text} more="/explore.md" /><ExploreClient /></>;
}
