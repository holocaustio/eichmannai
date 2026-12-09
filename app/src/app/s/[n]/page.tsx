import type { Metadata } from 'next';
import SessionClient from './SessionClient';
import ServerText from '../../components/ServerText';
import { trialDb } from '@/lib/trial-db';
import { sessionMd } from '@/lib/agent-md';
import { sessionInfo } from '@/lib/trial';

type Props = { params: Promise<{ n: string }>; searchParams: Promise<{ lang?: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const n = Number((await params).n);
  const info = Number.isInteger(n) ? sessionInfo(n) : null;
  const title = n >= 115 && n <= 118 ? 'The Judgment' : `Session ${n}`;
  return {
    title,
    description: `${title} of the trial of Adolf Eichmann before the District Court of Jerusalem${info?.date ? `, ${info.date}` : ''}: the full court transcript in English and Hebrew.`,
    alternates: { canonical: `/s/${n}` },
  };
}

export default async function SessionPage({ params, searchParams }: Props) {
  const n = Number((await params).n);
  const lang = (await searchParams).lang === 'he' ? 'he' : 'en';
  const db = trialDb();
  const text = db && Number.isInteger(n) ? await sessionMd(db, '', n, lang, 80).catch(() => null) : null;
  return (
    <>
      <ServerText md={text} h1={false} more={`/s/${n}.md${lang === 'he' ? '?lang=he' : ''}`} />
      <SessionClient videos={Number.isInteger(n) ? sessionInfo(n).videos : []} />
    </>
  );
}
