import type { Metadata } from 'next';
import { pageMeta } from '@/lib/seo';
import ServerText from '../components/ServerText';
import { trialDb } from '@/lib/trial-db';
import { sessionMd } from '@/lib/agent-md';

export const dynamic = 'force-dynamic';
import OpeningStatementClient from './OpeningStatementClient';

export const metadata: Metadata = pageMeta({
  title: 'The opening statement',
  description: "Attorney General Gideon Hausner's opening speech at the Eichmann trial, April 1961: “I am not standing alone. With me are six million accusers.”",
  path: '/opening-statement',
});

export default async function OpeningStatementPage() {
  const db = trialDb();
  const text = db ? await sessionMd(db, '', 6, 'en', 80).catch(() => null) : null;
  return <><ServerText md={text} more="/s/6.md" /><OpeningStatementClient /></>;
}
