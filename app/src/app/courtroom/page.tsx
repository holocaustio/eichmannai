import type { Metadata } from 'next';
import { pageMeta } from '@/lib/seo';
import Trial from './Trial';

export const metadata: Metadata = pageMeta({
  title: 'Inside the trial',
  description: 'The Eichmann trial step by step inside a 3D reconstruction of the Jerusalem courtroom of 1961: the opening speech, 109 witnesses, the defence, Eichmann’s testimony and the judgment, with the original sound tapes. Stop at any line to ask about it.',
  path: '/courtroom',
});

export default function CourtroomPage() {
  return <main className="pt-16"><Trial /></main>;
}
