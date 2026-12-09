import type { Metadata } from 'next';
import PageHero from '../components/PageHero';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'Pricing: free',
  description: 'The Eichmann Trial digital archive is free: the site, the API, the MCP server and the markdown pages, with no key, no account and no paid tier.',
  alternates: { canonical: '/pricing' },
};

export default function PricingPage() {
  return (
    <main className="min-h-screen pb-24">
      <PageHero eyebrow="The Eichmann Trial archive" title="Free, for everyone" image="/herobg2.jpg" />
      <div className="wrap pt-10">
      <article className="max-w-3xl text-stone-300 leading-relaxed space-y-5">
        <p className="text-stone-500 text-xs tracking-[0.3em] uppercase">Pricing</p>
        <p>
          Everything in this archive is free, and will stay free: reading the site, searching it, the REST API, the MCP server for AI agents, the in-page WebMCP tools and
          the markdown version of every page. There is no paid tier, no premium plan, no trial period and no usage billing. You need no API key, no account and no
          credit card, and you can start making requests right now.
        </p>
        <table className="w-full text-left text-sm border border-stone-800">
          <thead className="bg-stone-900 text-stone-200"><tr><th className="p-3">Plan</th><th className="p-3">Price</th><th className="p-3">Includes</th></tr></thead>
          <tbody>
            <tr className="border-t border-stone-800"><td className="p-3">Everyone</td><td className="p-3">$0</td><td className="p-3">The whole record: 121 sessions in English and Hebrew, 110 testimonies, about 8,000 records; the API, the MCP server and markdown pages. No key.</td></tr>
          </tbody>
        </table>
        <p>
          The archive is run by volunteers of Holocaust IO. We ask only that you keep requests to a reasonable pace (a few a second), cache what you read, and cite the
          line you quote so readers can check it in the record.
        </p>
        <p>
          Start with the <Link href="/developers" className="underline">developer guide</Link>, or <Link href="/contact" className="underline">contact us</Link> if you are building
          something for teaching or research and need more than the API offers.
        </p>
      </article>
      </div>
    </main>
  );
}
