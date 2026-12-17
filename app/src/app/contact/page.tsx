import type { Metadata } from 'next';
import { pageMeta } from '@/lib/seo';
import PageHero from '../components/PageHero';
import Link from 'next/link';

export const metadata: Metadata = pageMeta({
  title: 'Contact',
  description: 'How to reach the people behind The Eichmann Trial digital archive: report a mistake in a transcript, a translation or a record, or ask about using the archive.',
  path: '/contact',
});

export default function ContactPage() {
  return (
    <main className="min-h-screen pb-24">
      <PageHero eyebrow="The Eichmann Trial archive" title="Contact the archive" image="/herobg2.jpg" />
      <div className="wrap pt-10">
      <article className="max-w-3xl mx-auto text-stone-300 leading-relaxed space-y-5">
        <p className="text-stone-500 text-xs tracking-[0.3em] uppercase">Contact</p>
        <p>
          The Eichmann Trial digital archive is a volunteer project, part of Holocaust IO, a volunteer-driven technology organisation. It was built by Alon Carmel,
          the grandson of Israel Carmel, one of the witnesses who testified at the trial in Jerusalem in 1961. There is no company, no advertising and nothing for sale.
        </p>
        <h2 className="font-serif text-2xl text-stone-100 pt-4">Report a mistake</h2>
        <p>
          The record is large: 121 sessions in two languages, 110 testimonies, and thousands of names extracted from them. We make mistakes. If you find a wrong word in a
          transcript, a line matched to the wrong line in the other language, a name attached to the wrong person or place, or a summary that says more than the
          testimony does, please tell us. Give the page address, and if you can, the line address shown next to the line (session and turn), so we can find it quickly.
          The email address for corrections is at the foot of every page of this site.
        </p>
        <h2 className="font-serif text-2xl text-stone-100 pt-4">Families of witnesses, researchers and educators</h2>
        <p>
          If you are related to one of the witnesses and have photographs, documents or memories you would like to see beside a testimony, or if you are using the archive
          for research or teaching and need something it does not yet do, write to the same address. Holocaust IO also works in the open on GitHub:{' '}
          <a className="underline" href="https://github.com/holocaustio" target="_blank" rel="noopener noreferrer">github.com/holocaustio</a>.
        </p>
        <h2 className="font-serif text-2xl text-stone-100 pt-4">Developers and AI agents</h2>
        <p>
          The archive is open to software without a key. The API, the MCP server and the markdown pages are described on the <Link href="/developers" className="underline">developers page</Link>.
        </p>
        <p>
          Read more <Link href="/about" className="underline">about the archive</Link> and how it was made, how we handle data in the <Link href="/privacy" className="underline">privacy policy</Link>, and the <Link href="/terms" className="underline">terms of use</Link>.
        </p>
      </article>
      </div>
    </main>
  );
}
