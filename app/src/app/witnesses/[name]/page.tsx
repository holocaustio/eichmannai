import type { Metadata } from 'next';
import { Suspense } from 'react';
import WitnessDetailClient from './WitnessDetailClient';
import TestimonyView from '../../components/TestimonyView';
import { trialDb } from '@/lib/trial-db';
import { foldQuery } from "@/lib/fold";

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
  
  return {
    title: witnessName,
    description: `Read the testimony of ${witnessName} from the Eichmann Trial in Jerusalem, 1961. Full trial transcript and historical context.`,
    openGraph: {
      title: `${witnessName} | The Eichmann Trial`,
      description: `Testimony of ${witnessName} at the Eichmann Trial, Jerusalem 1961.`,
    },
    keywords: [witnessName, "Eichmann Trial", "Holocaust Testimony", "Witness Testimony", "Jerusalem 1961"],
  };
}

export default async function WitnessDetailPage({ params }: PageProps) {
  const { name } = await params;
  const id = await newReaderId(decodeURIComponent(name));
  if (id) return <Suspense fallback={<main className="min-h-screen" />}><TestimonyView id={id} /></Suspense>;
  return <WitnessDetailClient />;
}
