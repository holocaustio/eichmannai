// /developers/llms.txt: the developer section of the site, for agents.
import { originOf } from '@/lib/trial';

export function GET(req: Request) {
  const o = originOf(req);
  return new Response(`# The Eichmann Trial: for developers and agents

> Free, read-only access to the complete record of the 1961 Eichmann trial. The API needs no key. The MCP server and the markdown pages need a signed-in agent.

## Use
- [Developer guide](${o}/developers.md): quickstart, MCP, API, errors, versioning
- [How agents sign in](${o}/auth.md)
- [How to read and cite the record](${o}/agents.md)
- MCP server: ${o}/mcp (Streamable HTTP, sign-in: ${o}/auth.md). Card: ${o}/mcp/server-card
- [OpenAPI](${o}/openapi.json): GET /api/v2/search?q=, /api/v2/suggest?q=, /api/v2/doc?key=
- Markdown, signed in: add .md to any page address

## Discovery
- ${o}/.well-known/ard.json
- ${o}/.well-known/api-catalog
- ${o}/.well-known/mcp.json
`, { headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'public, max-age=3600', 'access-control-allow-origin': '*' } });
}
