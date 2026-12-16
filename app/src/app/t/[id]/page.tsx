// A testimony by its id (search results and records link here); same page as /witnesses/<name>.
import type { Metadata } from 'next';
import { Suspense } from 'react';
import TestimonyView from '../../components/TestimonyView';
import { witnessMeta } from '@/lib/og-data';

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  return (await witnessMeta(id).catch(() => null)) || { title: 'Testimony' };
}

export default async function TestimonyPage({ params }: Props) {
  const { id } = await params;
  return (
    <Suspense fallback={<main className="min-h-screen pt-32" />}>
      <TestimonyView id={id} />
    </Suspense>
  );
}
