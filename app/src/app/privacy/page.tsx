import type { Metadata } from 'next';
import PageHero from '../components/PageHero';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'Privacy',
  description: 'What The Eichmann Trial digital archive does with data: no accounts, no advertising, no tracking cookies; what Cloudflare, OpenAI and YouTube receive when you use the site.',
  alternates: { canonical: '/privacy' },
};

export default function PrivacyPage() {
  return (
    <main className="min-h-screen pb-24">
      <PageHero eyebrow="The Eichmann Trial archive" title="Privacy notice" image="/herobg2.jpg" />
      <div className="wrap pt-10">
      <article className="max-w-3xl text-stone-300 leading-relaxed space-y-5">
        <p className="text-stone-500 text-xs tracking-[0.3em] uppercase">Privacy</p>
        <p>
          The Eichmann Trial digital archive is a free, volunteer-run public archive. You can read everything on it without an account, and we do not ask for your name,
          email or any other personal details. We show no advertising, we do not sell or share data, and the site itself sets no tracking or advertising cookies.
        </p>
        <h2 className="font-serif text-2xl text-stone-100 pt-4">Hosting: Cloudflare</h2>
        <p>
          The site runs on Cloudflare. Like any web host, Cloudflare receives the technical details of each request (IP address, browser, the page asked for) to deliver
          the page and to protect the site from abuse, and keeps them in its logs for a limited time under its own privacy policy. We use these logs only to keep the
          site working and to block automated scraping by AI training crawlers and SEO bots.
        </p>
        <h2 className="font-serif text-2xl text-stone-100 pt-4">The AI Guide: OpenAI</h2>
        <p>
          Some pages offer an AI Guide that answers questions about the testimony on that page. When you use it, your question, the conversation so far and the text of the
          page you are reading are sent to OpenAI to write the answer. We do not store these conversations. Do not type personal information into the guide. If you do
          not use the guide, nothing is sent to OpenAI.
        </p>
        <h2 className="font-serif text-2xl text-stone-100 pt-4">Video: YouTube</h2>
        <p>
          Video of the trial sessions is played from YouTube. When a page shows an embedded video, your browser connects to YouTube, which may set cookies and record the
          view under Google&apos;s privacy policy.
        </p>
        <h2 className="font-serif text-2xl text-stone-100 pt-4">Search and the API</h2>
        <p>
          What you search for on the site, and requests to the API and the MCP server, are answered from the archive&apos;s own database and are not stored beyond
          Cloudflare&apos;s request logs described above.
        </p>
        <h2 className="font-serif text-2xl text-stone-100 pt-4">The people in the record</h2>
        <p>
          The archive publishes the public court record of a 1961 trial: the testimony of witnesses as given in open court and published in the official transcripts. If
          you are a relative of a witness and have a concern about how a testimony is presented, please <Link href="/contact" className="underline">contact us</Link>.
        </p>
        <p className="text-stone-500 text-sm">Last updated: December 2026.</p>
      </article>
      </div>
    </main>
  );
}
