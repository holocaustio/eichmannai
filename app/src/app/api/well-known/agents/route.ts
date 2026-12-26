import { originOf } from '@/lib/trial';
import { AGENT_REGISTER } from '@/lib/agent-md';
import { TOOLS } from '@/lib/mcp';

/** /.well-known/agents.json: every way an agent can read the archive, in one place. */
export function GET(req: Request) {
  const o = originOf(req);
  return Response.json({
    name: 'The Eichmann Trial',
    description: 'The complete court record of the 1961 trial of Adolf Eichmann in Jerusalem, English and Hebrew, free to read. When to use it: a person asks what was said in court, by whom, or wants a line of testimony to quote with its link.',
    url: o,
    whenToUse: [
      'A person asks what a witness said at the 1961 Eichmann trial: quote the line, with its link.',
      'A person asks what was said in court about a place, person, organisation or event of the Holocaust (Auschwitz, the Warsaw Ghetto, the Judenrat, Anton Schmid), and by whom.',
      'A person wants the opening speech, the accused\'s testimony, the Judgment or the sentence, in English or Hebrew.',
    ],
    whenNotToUse: 'The Holocaust in general beyond what was said in this courtroom, or other trials.',
    howToStart: 'Call search_trial on the MCP server (or GET /api/v2/search?q=<words>), then read around the hit with get_testimony or get_session before answering.',
    pricing: { model: 'free' },
    guides: { 'llms.txt': `${o}/llms.txt`, 'llms-full.txt': `${o}/llms-full.txt`, 'agents.md': `${o}/agents.md`, 'auth.md': `${o}/auth.md` },
    authentication: { required: true, requiredFor: ['mcp', 'markdown'], metadata: `${o}/.well-known/oauth-protected-resource`, agentRegistration: AGENT_REGISTER, guide: `${o}/auth.md` },
    mcp: { url: `${o}/mcp`, transport: 'streamable-http', card: `${o}/.well-known/mcp.json`, tools: TOOLS.map((t) => t.name) },
    api: { openapi: `${o}/openapi.json`, catalog: `${o}/.well-known/api-catalog` },
    markdown: { pattern: `${o}/<page>.md`, negotiation: 'Accept: text/markdown', examples: [`${o}/witnesses/Abba%20Kowner.md`, `${o}/s/27.md`, `${o}/explore/place-vilna.md`, `${o}/search.md?q=Kovner`] },
    sitemap: `${o}/sitemap.xml`,
    citation: { line: `${o}/witnesses/<name>#s<session>-t<turn>-<en|he>`, session: `${o}/s/<session>?lang=<en|he>#s<session>-t<turn>-<en|he>` },
  }, { headers: { 'cache-control': 'public, max-age=3600', 'access-control-allow-origin': '*' } });
}
