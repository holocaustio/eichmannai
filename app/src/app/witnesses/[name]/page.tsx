import type { Metadata } from 'next';
import { Suspense } from 'react';
import WitnessDetailClient from './WitnessDetailClient';
import TestimonyView from '../../components/TestimonyView';
import { trialDb, witnessMap } from '@/lib/trial-db';
import JsonLd from '../../components/JsonLd';
import ServerText from '../../components/ServerText';
import { testimonyMd } from '@/lib/agent-md';
import { foldQuery } from "@/lib/fold";
import { pageMeta } from '@/lib/seo';
import { witnessMeta } from '@/lib/og-data';

/** Where the trial database is bound, the page reads the new aligned transcript. */
async function newReaderId(name: string): Promise<string | null> {
  const db = trialDb();
  if (!db) return null;
  try {
    const hit = await db
      .prepare("SELECT target FROM names WHERE kind = 'witness' AND norm = ?1 ORDER BY weight DESC LIMIT 1")
      .bind(foldQuery(name))
      .first<{ target: string }>();
    return hit?.target?.startsWith('t:') ? hit.target.slice(2) : null;
  } catch {
    return null;
  }
}

interface PageProps {
  params: Promise<{ name: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { name } = await params;
  const witnessName = decodeURIComponent(name);
  const id = await newReaderId(witnessName);
  const meta = id ? await witnessMeta(id).catch(() => null) : null;
  return meta || pageMeta({
    title: `${witnessName} · Testimony`,
    description: `The testimony of ${witnessName} at the trial of Adolf Eichmann, Jerusalem 1961.`,
    path: `/witnesses/${encodeURIComponent(witnessName)}`,
  });
}

export default async function WitnessDetailPage({ params }: PageProps) {
  const { name } = await params;
  const id = await newReaderId(decodeURIComponent(name));
  if (id) {
    const w = (await witnessMap(trialDb()!)).get(id);
    const site = process.env.NEXT_PUBLIC_SITE_URL || 'https://theeichmanntrial.org';
    const url = `${site}/witnesses/${encodeURIComponent(w?.nameEn || decodeURIComponent(name))}`;
    const ld = w && {
      '@context': 'https://schema.org',
      '@type': 'CreativeWork',
      '@id': `${url}#testimony`,
      name: `Testimony of ${w.nameEn} at the trial of Adolf Eichmann`,
      url,
      inLanguage: ['en', 'he'],
      isAccessibleForFree: true,
      isPartOf: { '@id': `${site}/#record` },
      encoding: { '@type': 'MediaObject', encodingFormat: 'text/markdown', contentUrl: `${url}.md` },
      abstract: w.summaryEn || undefined,
      about: { '@type': 'Event', name: 'Trial of Adolf Eichmann', startDate: '1961-04-11', endDate: '1961-12-15' },
      author: { '@type': 'Person', name: w.nameEn, alternateName: w.nameHe || undefined },
      keywords: (w as { topics?: string[] }).topics || undefined,
    };
    const text = await testimonyMd(trialDb()!, '', id, 'en', 9000).catch(() => null);
    return <>{ld && <JsonLd data={ld} />}<ServerText md={text} more={`/witnesses/${encodeURIComponent(w?.nameEn || decodeURIComponent(name))}.md`} /><Suspense fallback={<main className="min-h-screen" />}><TestimonyView id={id} /></Suspense></>;
  }
  return <WitnessDetailClient />;
}
