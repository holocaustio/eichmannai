import type { Metadata } from 'next';
import { pageMeta } from '@/lib/seo';
import Courtroom from './Courtroom';

export const metadata: Metadata = pageMeta({
  title: 'The courtroom in 3D',
  description: 'Walk through the Jerusalem courtroom of 1961: the bench, the glass booth, the witness stand and the hall. Bring in the judges, the prosecution, the defence and the accused one by one.',
  path: '/courtroom',
});

export default function CourtroomPage() {
  return <main className="pt-16"><Courtroom /></main>;
}
