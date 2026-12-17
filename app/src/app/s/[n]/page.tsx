import type { Metadata } from 'next';
import SessionClient from './SessionClient';
import ServerText from '../../components/ServerText';
import { trialDb } from '@/lib/trial-db';
import { sessionMd } from '@/lib/agent-md';
import { sessionInfo } from '@/lib/trial';
import { pageMeta, clip } from '@/lib/seo';
import { sessionTitle, sessionLine, sessionWitnesses } from '@/lib/og-data';

type Props = { params: Promise<{ n: string }>; searchParams: Promise<{ lang?: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const n = Number((await params).n);
  if (!Number.isInteger(n) || n < 1 || n > 121) return { title: 'Session' };
  const title = sessionTitle(n);
  const when = sessionLine(n);
  const names = await sessionWitnesses(n).catch(() => []);
  const who = names.length ? ` Witnesses: ${names.slice(0, 4).join(', ')}${names.length > 4 ? ` and ${names.length - 4} more` : ''}.` : '';
  return pageMeta({
    title,
    description: clip(`${title} of the trial of Adolf Eichmann, District Court of Jerusalem, ${when}: the full court record in English and Hebrew, and the courtroom audio.${who}`, 240),
    path: `/s/${n}`,
    image: { url: `/og/s/${n}.png`, width: 1200, height: 630, alt: `${title}, the Eichmann trial, ${when}` },
  });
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
