import type { Metadata } from 'next';
import { pageMeta } from '@/lib/seo';

export const metadata: Metadata = pageMeta({
  title: 'Source files',
  description: 'The source files of the Eichmann trial archive: the session transcripts and documents the record is built from.',
  path: '/explore/files',
});

export default function FilesLayout({ children }: { children: React.ReactNode }) {
  return children;
}
