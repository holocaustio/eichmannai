'use client';

// A testimony by its id (search results and records link here); same page as /witnesses/<name>.
import { Suspense } from 'react';
import { useParams } from 'next/navigation';
import TestimonyView from '../../components/TestimonyView';

function ById() {
  const { id } = useParams<{ id: string }>();
  return <TestimonyView id={id} />;
}

export default function TestimonyPage() {
  return (
    <Suspense fallback={<main className="min-h-screen pt-32" />}>
      <ById />
    </Suspense>
  );
}
