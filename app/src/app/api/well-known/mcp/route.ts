import { SERVER_INFO, serverInstructions } from '@/lib/mcp';
import { AGENT_REGISTER } from '@/lib/agent-md';
import { originOf } from '@/lib/trial';

/** /.well-known/mcp.json and /.well-known/mcp/server-card.json (rewritten here): the MCP server card. */
export function GET(req: Request) {
  const o = originOf(req);
  return Response.json({
    $schema: 'https://static.modelcontextprotocol.io/schemas/v1/server-card.schema.json',
    name: 'org.theeichmanntrial/mcp',
    title: 'The Eichmann Trial',
    description: 'Search and read the 1961 Eichmann trial record, English and Hebrew, line by line.',
    icons: [{ src: `${o}/holocaust-io-logo.png`, mimeType: 'image/png' }],
    websiteUrl: `${o}/developers`,
    version: SERVER_INFO.version,
    cardVersion: '1.0',
    protocolVersion: '2025-11-25',
    serverInfo: { ...SERVER_INFO, websiteUrl: o },
    instructions: serverInstructions(o),
    endpoint: `${o}/mcp`,
    transport: { type: 'streamable-http', url: `${o}/mcp` },
    remotes: [{ type: 'streamable-http', url: `${o}/mcp` }],
    serverUrl: `${o}/mcp`,
    authentication: { required: true, schemes: ['oauth2', 'bearer'], description: `Free. Assistants sign in with OAuth 2.1. Other agents register for a key: ${AGENT_REGISTER}`, oauth2: { protectedResourceMetadata: `${o}/.well-known/oauth-protected-resource/mcp`, scopes: ['agent', 'offline_access'], pkce: 'S256' } },
    capabilities: { tools: { listChanged: false }, resources: { listChanged: false } },
    documentation: `${o}/agents.md`,
  }, { headers: { 'cache-control': 'public, max-age=3600', 'access-control-allow-origin': '*' } });
}
