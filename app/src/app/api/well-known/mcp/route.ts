import { SERVER_INFO, TOOLS, serverInstructions } from '@/lib/mcp';
import { originOf } from '@/lib/trial';

/** /.well-known/mcp.json and /.well-known/mcp/server-card.json (rewritten here): the MCP server card. */
export function GET(req: Request) {
  const o = originOf(req);
  return Response.json({
    version: '1.0',
    protocolVersion: '2025-11-25',
    serverInfo: { ...SERVER_INFO, websiteUrl: o },
    description: 'The complete court record of the 1961 trial of Adolf Eichmann: every session in English and Hebrew, 110 testimonies, and what witnesses named, each line citable.',
    instructions: serverInstructions(o),
    endpoint: `${o}/mcp`,
    transport: { type: 'streamable-http', url: `${o}/mcp` },
    remotes: [{ type: 'streamable-http', url: `${o}/mcp` }],
    authentication: { required: false, schemes: [] },
    capabilities: { tools: { listChanged: false }, resources: { listChanged: false } },
    tools: TOOLS.map((t) => ({ name: t.name, title: t.title, description: t.description })),
    documentation: `${o}/agents.md`,
  }, { headers: { 'cache-control': 'public, max-age=3600', 'access-control-allow-origin': '*' } });
}
