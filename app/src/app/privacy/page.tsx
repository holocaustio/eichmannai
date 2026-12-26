import type { Metadata } from 'next';
import { pageMeta } from '@/lib/seo';
import Link from 'next/link';
import PageHero from '../components/PageHero';

export const metadata: Metadata = pageMeta({
  title: 'Privacy policy',
  description: 'How The Eichmann Trial archive handles data: accounts, no advertising, no tracking cookies, and what happens to the questions you ask.',
  path: '/privacy',
});

const H = ({ children }: { children: React.ReactNode }) => <h2 className="font-serif text-2xl text-stone-100 pt-6">{children}</h2>;

export default function PrivacyPage() {
  return (
    <main className="min-h-screen pb-24">
      <PageHero eyebrow="The Eichmann Trial archive" title="Privacy policy" lede="Last updated 26 December 2026." image="/herobg2.jpg" />
      <div className="wrap pt-10">
        <article className="max-w-3xl mx-auto text-stone-300 leading-relaxed space-y-4">
          <p>
            The Eichmann Trial archive (theeichmanntrial.org, &ldquo;the archive&rdquo;, &ldquo;we&rdquo;) is a volunteer-run public archive of the 1961 trial of Adolf Eichmann,
            maintained by Alon Carmel as part of Holocaust IO. This policy explains what data the archive handles when you use the website, its API, its MCP server, or the
            archive&apos;s app inside an AI assistant such as ChatGPT.
          </p>

          <H>The short version</H>
          <ul className="list-disc pl-6 space-y-1">
            <li>You can read and search the whole archive without an account. Only the Ask feature needs one.</li>
            <li>We show no advertising, and we do not sell, rent or share personal data.</li>
            <li>The site sets no tracking or advertising cookies and runs no analytics that identify you. Signing in uses cookies only to keep you signed in.</li>
            <li>We do not keep the questions you ask.</li>
          </ul>

          <H>What we receive</H>
          <p><strong className="text-stone-100">Technical request data.</strong> Like any website, the servers that deliver the archive receive the technical details of each request: IP address, browser or client type, the page or API address requested, and the time. This is used only to deliver the page, keep the service working, and protect it from abuse and automated scraping.</p>
          <p><strong className="text-stone-100">Searches and API calls.</strong> When you search the archive, or when an application calls the API or MCP server, the search terms and parameters are used to find the answer in the archive&apos;s own database and are returned to you. We do not store them, build profiles from them, or link them to you.</p>
          <p><strong className="text-stone-100">Your account.</strong> If you sign in, you use a Holocaust IO account, shared by our sites and kept by our accounts service at accounts.holocaustio.org. It holds your name, your email address, a username if you choose one, your password in a form nobody can read, when you signed in, and which of our sites you use. This archive uses it to know who is signed in. See the <a href="https://holocaustio.org/privacy" className="underline">Holocaust IO privacy policy</a>.</p>
          <p><strong className="text-stone-100">Questions to the &ldquo;Ask&rdquo; feature.</strong> When you are signed in, you can ask a question about the testimony you are reading. To write the answer, your question, the conversation so far and the relevant passages of the trial record are processed by an AI service provider acting on our behalf. We do not store these conversations or link them to your account, and they are not used by us to train any model. Please do not type personal information into a question.</p>
          <p><strong className="text-stone-100">Using the archive inside ChatGPT or another AI assistant.</strong> When you use the archive&apos;s app in an AI assistant, the assistant sends our MCP server only the request it needs to answer you, such as a search term, a witness name or a session number. We do not receive your account details, your conversation, or any other content from the assistant, and we do not store the requests. How the assistant itself handles your conversation is governed by that assistant&apos;s own privacy policy.</p>
          <p><strong className="text-stone-100">Contact messages.</strong> If you write to us, we receive the email address and message you send, and use them only to reply.</p>

          <H>Third parties</H>
          <p>
            We rely on a small number of service providers to host and deliver the archive and to generate answers to questions, under agreements that limit their use of
            data to providing that service. Some pages embed recordings of the trial from a third-party video platform; when you play one, your browser connects to that
            platform, which may set its own cookies under its own policy. We do not share data with anyone else, except where required by law.
          </p>

          <H>Retention</H>
          <p>
            We do not keep searches, questions or conversations. Your account is kept until you ask us to delete it. Technical request logs are kept by our hosting provider for a short period for security and reliability,
            and then deleted. Contact emails are kept only as long as needed to handle the message.
          </p>

          <H>Your choices and rights</H>
          <p>
            You can read and search the whole archive without giving us any personal data. If you have an account, you can ask us for a copy of its data or to delete it.
            We do not keep searches or conversations, so there are none to return or delete. If you believe we hold other data about you, or you want to exercise a right
            of access, correction or deletion under the law that applies to you, <Link href="/contact" className="underline">contact us</Link> and we will respond.
          </p>

          <H>Children</H>
          <p>
            The archive is a historical record suitable for students and general readers aged 13 and over. Some testimony describes atrocities in direct terms. We do not
            knowingly collect personal data from children under 13.
          </p>

          <H>The people in the record</H>
          <p>
            The archive publishes the public court record of the trial: testimony given in open court and published in the official transcripts, with summaries and an index
            of the names it contains. If you are a relative of a witness and have a concern about how a testimony is presented, please <Link href="/contact" className="underline">contact us</Link>.
          </p>

          <H>Changes and contact</H>
          <p>
            If this policy changes, the new version will be posted on this page with a new date. Questions about this policy can be sent through the{' '}
            <Link href="/contact" className="underline">contact page</Link>. See also the <Link href="/terms" className="underline">terms of use</Link>.
          </p>
        </article>
      </div>
    </main>
  );
}
