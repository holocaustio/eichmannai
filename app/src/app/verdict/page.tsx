import type { Metadata } from 'next';
import ServerText from '../components/ServerText';
import { trialDb } from '@/lib/trial-db';
import { sessionMd } from '@/lib/agent-md';

export const dynamic = 'force-dynamic';
import VerdictClient from './VerdictClient';

export const metadata: Metadata = {
  alternates: { canonical: "/verdict" },
  title: "The Verdict",
  description: "The judgment rendered by the District Court of Jerusalem in December 1961. Adolf Eichmann was found guilty on all counts.",
  openGraph: {
    title: "The Verdict | The Eichmann Trial",
    description: "The judgment rendered by the District Court of Jerusalem, December 1961.",
  },
  keywords: ["Eichmann Verdict", "Trial Judgment", "Jerusalem Court", "Holocaust Justice"],
};

export default async function VerdictPage() {
  const db = trialDb();
  const text = db ? await sessionMd(db, '', 115, 'en', 80).catch(() => null) : null;
  return <><ServerText md={text} more="/s/115.md" /><VerdictClient /></>;
}
