import type { Metadata } from 'next';
import { pageMeta } from '@/lib/seo';
import HomeClient from './HomeClient';

export const metadata: Metadata = pageMeta({
  title: 'The Eichmann Trial | Voices of Testimony',
  description: 'The full record of the 1961 trial of Adolf Eichmann in Jerusalem: every session in English and Hebrew, the testimony of 110 witnesses, and the courtroom audio.',
  path: '/',
  absoluteTitle: true,
});

export default function Home() {
  return <HomeClient />;
}
