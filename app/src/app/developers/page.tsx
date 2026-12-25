import type { Metadata } from 'next';
import { pageMeta } from '@/lib/seo';
import PageHero from '../components/PageHero';
import Link from 'next/link';

export const metadata: Metadata = pageMeta({
  title: 'Developers: API, MCP server and markdown pages',
  description: 'Free, open access to the complete record of the Eichmann trial: a REST API, an MCP server for AI agents, in-page WebMCP tools and a markdown version of every page.',
  path: '/developers',
});

const O = 'https://theeichmanntrial.org';

function Code({ children }: { children: string }) {
  return <pre className="bg-stone-900 border border-stone-800 rounded p-4 text-sm text-stone-200 overflow-x-auto my-4 whitespace-pre-wrap break-all"><code>{children}</code></pre>;
}

function H2({ id, children }: { id: string; children: React.ReactNode }) {
  return <h2 id={id} className="font-serif text-2xl text-stone-100 mt-14 mb-4 scroll-mt-28">{children}</h2>;
}

export default function DevelopersPage() {
  return (
    <main className="min-h-screen pb-24">
      <PageHero eyebrow="The Eichmann Trial archive" title="The trial record, for developers and AI agents" image="/herobg2.jpg" />
      <div className="wrap pt-10">
      <article className="max-w-3xl mx-auto text-stone-300 leading-relaxed space-y-4">
        <p className="text-stone-500 text-xs tracking-[0.3em] uppercase">Developers</p>
        <p>
          The complete court record of the 1961 trial of Adolf Eichmann is open to software: all 121 sessions in English (the Nizkor Project transcript) and in Hebrew
          (the protocol published by the Israel State Archives), the testimony of 110 witnesses aligned line by line across both languages, and about 8,000 people,
          places, organisations, documents and events named in testimony, each tied to the line it comes from.
        </p>
        <p>
          <strong>Access is free.</strong> The REST API needs no key. AI agents <a className="underline" href="/auth.md">sign in</a> for the MCP server and the markdown pages. Everything is read-only. There is no sandbox because there is nothing to
          break: every call reads the same public record you see on the site, so you can try any API request below as it is.
        </p>

        <nav className="border border-stone-800 rounded p-4 text-sm">
          <p className="text-stone-500 mb-2">On this page</p>
          <ul className="grid grid-cols-2 gap-1 list-none">
            <li><a href="#quickstart" className="underline">Quickstart</a></li>
            <li><a href="#mcp" className="underline">MCP server</a></li>
            <li><a href="#api" className="underline">REST API</a></li>
            <li><a href="#markdown" className="underline">Markdown pages</a></li>
            <li><a href="#webmcp" className="underline">WebMCP tools</a></li>
            <li><a href="#citing" className="underline">Citing a line</a></li>
            <li><a href="#errors" className="underline">Errors</a></li>
            <li><a href="#versioning" className="underline">Versioning and limits</a></li>
          </ul>
        </nav>

        <H2 id="quickstart">Quickstart</H2>
        <p>Search every line of the trial for a name, in both languages:</p>
        <Code>{`curl "${O}/api/v2/search?q=Anton%20Schmid"`}</Code>
        <p>Read a testimony as markdown, ready to give to a language model (with the key of a signed-in agent):</p>
        <Code>{`curl -H "Authorization: Bearer $AGENT_KEY" "${O}/witnesses/Abba%20Kovner.md"`}</Code>
        <p>Or connect an AI agent to the MCP server (below) and ask it about the trial.</p>

        <H2 id="mcp">MCP server</H2>
        <p>
          A Model Context Protocol server at <code>{O}/mcp</code> (Streamable HTTP, stateless). Add it to Claude, ChatGPT, Cursor or any MCP client
          as a remote server with that URL and sign in when asked. An agent that works on its own registers once for a key: <a className="underline" href="/auth.md">/auth.md</a>. Its tools:
        </p>
        <ul className="list-disc pl-6 space-y-1">
          <li><code>search_trial</code>: search every line, English and Hebrew; each hit with its witness, session, date and a link to the line.</li>
          <li><code>lookup</code>: turn a name (any spelling, either language) into an id: a witness, session, person, place, organisation, document or event.</li>
          <li><code>list_witnesses</code>: the 110 witnesses in the order they were heard.</li>
          <li><code>get_testimony</code>: one testimony: summary, key moments and the transcript, paged.</li>
          <li><code>get_session</code>: one of the 121 sessions, paged.</li>
          <li><code>get_line</code>: quote one line exactly, with the same line in the other language.</li>
          <li><code>get_record</code>: what testimony says about one person, place, organisation, document or event.</li>
        </ul>
        <Code>{`curl -X POST ${O}/mcp \\
  -H "Authorization: Bearer $AGENT_KEY" \\
  -H "content-type: application/json" -H "accept: application/json, text/event-stream" \\
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/call","params":{"name":"search_trial","arguments":{"query":"Warsaw Ghetto"}}}'`}</Code>
        <p>
          Server card: <a className="underline" href="/.well-known/mcp/server-card.json">/.well-known/mcp/server-card.json</a>. Every tool is read-only and declares an output
          schema; results come as text and as structured content.
        </p>

        <H2 id="api">REST API</H2>
        <p>
          JSON over HTTPS, CORS open to every origin. The full description is the OpenAPI document at <a className="underline" href="/openapi.json">/openapi.json</a>.
        </p>
        <ul className="list-disc pl-6 space-y-2">
          <li>
            <code>GET /api/v2/search?q=&lt;words&gt;</code>: every matching line. Options: <code>lang=en|he</code>, <code>scope=testimony</code>, <code>witness=&lt;id&gt;</code>,
            <code> page=&lt;n&gt;</code> (from 0; the response gives <code>total</code>, <code>page</code> and <code>pageSize</code>).
          </li>
          <li><code>GET /api/v2/suggest?q=&lt;name&gt;</code>: up to 10 names that match, each with its kind and page link.</li>
          <li>
            <code>GET /api/v2/doc?key=&lt;key&gt;</code>: a whole document. <code>t:abba-kowner</code> is a testimony, <code>t:abba-kowner:27</code> its aligned lines in session 27,
            <code> r:place-vilna</code> a record, <code>witnesses</code> the list. <code>GET /api/v2/doc?session=6&amp;lang=he</code> is a session&apos;s transcript.
          </li>
        </ul>
        <Code>{`curl "${O}/api/v2/suggest?q=Kovner"
curl "${O}/api/v2/doc?key=t:abba-kowner"
curl "${O}/api/v2/doc?session=115&lang=en"`}</Code>

        <H2 id="markdown">Markdown pages</H2>
        <p>
          For signed-in agents, every page of the site has a markdown version: add <code>.md</code> to its address, or ask for <code>Accept: text/markdown</code>. Start at{' '}
          <a className="underline" href="/llms.txt">/llms.txt</a> (the map of the site), <a className="underline" href="/llms-full.txt">/llms-full.txt</a>, or{' '}
          <a className="underline" href="/agents.md">/agents.md</a> (how to read and cite the record).
        </p>
        <Code>{`curl -H "Authorization: Bearer $AGENT_KEY" "${O}/s/6.md"     # the opening speech
curl -H "Authorization: Bearer $AGENT_KEY" "${O}/s/115.md"   # the Judgment
curl -H "Authorization: Bearer $AGENT_KEY" -H "Accept: text/markdown" "${O}/witnesses"`}</Code>

        <H2 id="webmcp">WebMCP tools</H2>
        <p>
          In a browser that supports WebMCP, every page registers the same read-only tools for the agent working in it: <code>search_trial</code>,{' '}
          <code>find_record_or_witness</code>, <code>read_testimony</code>, <code>read_session</code> and <code>read_record</code>.
        </p>

        <H2 id="citing">Citing a line</H2>
        <p>
          Every line has an address <code>[session:turn]</code>, and turns are counted separately in English and in Hebrew. Link a line in a testimony as{' '}
          <code>/witnesses/&lt;name&gt;#s&lt;session&gt;-t&lt;turn&gt;-en</code> (or <code>-he</code>), and a line in a session as <code>/s/&lt;session&gt;#s&lt;session&gt;-t&lt;turn&gt;-en</code>.
          Quote the record as it stands, and say when a summary is a summary.
        </p>

        <H2 id="errors">Errors</H2>
        <p>
          Errors are JSON problem objects (RFC 9457, <code>application/problem+json</code>) with the HTTP status, a stable <code>code</code>, a <code>detail</code> saying what went
          wrong and a <code>hint</code> saying how to fix the request. Codes: <code>bad_page</code>, <code>bad_lang</code>, <code>missing_key</code>,{' '}
          <code>bad_key</code>, <code>bad_session</code>, <code>not_found</code>, <code>no_such_endpoint</code>, <code>database_unavailable</code>. The MCP server answers an unknown tool
          with JSON-RPC error -32602, and wrong arguments with a tool result that has <code>isError</code> and says what to change.
        </p>
        <Code>{`{ "status": 400, "code": "missing_query", "detail": "The q parameter is required.",
  "hint": "Add ?q=<words>, e.g. /api/v2/search?q=Anton%20Schmid" }`}</Code>

        <H2 id="versioning">Versioning and limits</H2>
        <p>
          The version is in the path (<code>/api/v2</code>). Fields may be added at any time; a change that breaks existing clients gets a new path, and the old one keeps
          working for at least six months after its successor ships, announced on this page and with <code>Deprecation</code> and <code>Sunset</code> headers. There is no
          request quota; please keep to a few requests a second, and cache what you read: the record does not change often, and responses carry cache headers.
        </p>

        <H2 id="sources">Sources and use</H2>
        <p>
          The English text is the Nizkor Project transcript; the Hebrew text is the protocol published by the Israel State Archives. The summaries, key moments and
          the records of people, places and events were extracted from the testimony by language models and checked against it; each points to the line it rests
          on, so check the line before you rely on it. Read more <Link href="/about" className="underline">about the archive</Link>, or <Link href="/contact" className="underline">contact us</Link> about a mistake. Use of the API and MCP server is covered by the <Link href="/terms" className="underline">terms of use</Link> and the <Link href="/privacy" className="underline">privacy policy</Link>.
        </p>
      </article>
      </div>
    </main>
  );
}
