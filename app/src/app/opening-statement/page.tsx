import type { Metadata } from 'next';
import ServerText from '../components/ServerText';
import { trialDb } from '@/lib/trial-db';
import { sessionMd } from '@/lib/agent-md';

export const dynamic = 'force-dynamic';
import OpeningStatementClient from './OpeningStatementClient';

export const metadata: Metadata = {
  alternates: { canonical: "/opening-statement" },
  title: "Opening Statement",
  description: "Attorney General Gideon Hausner's historic opening statement at the Eichmann Trial, April 1961. 'I do not stand alone. With me stand six million accusers.'",
  openGraph: {
    title: "Opening Statement | The Eichmann Trial",
    description: "Attorney General Gideon Hausner's historic opening statement, April 1961.",
  },
  keywords: ["Gideon Hausner", "Opening Statement", "Eichmann Trial", "Six Million Accusers"],
};

export default async function OpeningStatementPage() {
  const db = trialDb();
  const text = db ? await sessionMd(db, '', 6, 'en', 80).catch(() => null) : null;
  return <><ServerText md={text} more="/s/6.md" /><OpeningStatementClient /></>;
}
