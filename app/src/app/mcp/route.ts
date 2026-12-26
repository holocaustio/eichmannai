import { RESOURCES, SERVER_INFO, TOOLS, TOOL_NAMES, callTool, readResource, serverInstructions } from '@/lib/mcp';
import { originOf } from '@/lib/trial';

/**
 * MCP server for the trial record (Streamable HTTP, stateless, JSON responses). Read-only,
 * no sessions. Agents sign in: src/lib/agent-gate.mjs checks it in front of the site. Every POST carries one JSON-RPC message (or a batch) and gets a
 * plain application/json answer. There is no server-initiated stream, so GET returns 405 as
 * the spec allows. Test with: npx @modelcontextprotocol/inspector
 */
const PROTOCOLS = ['2025-11-25', '2025-06-18', '2025-03-26', '2024-11-05'];
const CORS = {
  'access-control-allow-origin': '*',
  'access-control-allow-methods': 'POST, GET, OPTIONS',
  'access-control-allow-headers': 'content-type, accept, authorization, mcp-protocol-version, mcp-session-id, last-event-id',
  'access-control-expose-headers': 'mcp-session-id, mcp-protocol-version',
};

type Msg = { jsonrpc?: string; id?: string | number | null; method?: string; params?: Record<string, unknown> };
const ok = (id: Msg['id'], result: unknown) => ({ jsonrpc: '2.0', id, result });
const err = (id: Msg['id'], code: number, message: string) => ({ jsonrpc: '2.0', id: id ?? null, error: { code, message } });

async function handle(m: Msg, req: Request) {
  if (!m || m.jsonrpc !== '2.0' || typeof m.method !== 'string') return err(m?.id, -32600, 'Invalid request');
  const isNotification = m.id === undefined;
  const p = m.params || {};
  const o = originOf(req);
  try {
    switch (m.method) {
      case 'initialize': {
        const asked = typeof p.protocolVersion === 'string' ? p.protocolVersion : '';
        return ok(m.id, {
          protocolVersion: PROTOCOLS.includes(asked) ? asked : PROTOCOLS[0],
          capabilities: { tools: { listChanged: false }, resources: { listChanged: false } },
          serverInfo: { ...SERVER_INFO, websiteUrl: o },
          instructions: serverInstructions(o),
        });
      }
      case 'ping':
        return isNotification ? null : ok(m.id, {});
      case 'tools/list':
        return ok(m.id, { tools: TOOLS });
      case 'tools/call':
        if (!TOOL_NAMES.has(String(p.name))) return err(m.id, -32602, `Unknown tool: ${String(p.name)}. The tools are ${[...TOOL_NAMES].join(', ')}.`);
        return ok(m.id, await callTool(String(p.name), (p.arguments as Record<string, unknown>) || {}, req));
      case 'resources/list':
        return ok(m.id, { resources: RESOURCES });
      case 'resources/templates/list':
        return ok(m.id, { resourceTemplates: [] });
      case 'resources/read': {
        const r = readResource(String(p.uri), o);
        return r ? ok(m.id, r) : err(m.id, -32002, 'Resource not found');
      }
      case 'prompts/list':
        return ok(m.id, { prompts: [] });
      default:
        return isNotification ? null : err(m.id, -32601, `Method not found: ${m.method}`);
    }
  } catch (e) {
    console.error('mcp', m.method, e);
    return isNotification ? null : err(m.id, -32603, 'Internal error');
  }
}

export async function POST(req: Request) {
  let body: Msg | Msg[];
  try {
    body = await req.json();
  } catch {
    return Response.json(err(null, -32700, 'Parse error'), { status: 400, headers: CORS });
  }
  const batch = Array.isArray(body);
  const msgs: Msg[] = Array.isArray(body) ? body : [body];
  const out = (await Promise.all(msgs.map((m) => handle(m, req)))).filter(Boolean);
  if (!out.length) return new Response(null, { status: 202, headers: CORS });
  return Response.json(batch ? out : out[0], { headers: { ...CORS, 'cache-control': 'no-store' } });
}

export function GET(req: Request) {
  return new Response(`This is the MCP server of the Eichmann trial archive (Streamable HTTP, POST, JSON responses). Agents sign in, free: ${originOf(req)}/auth.md. Add ${originOf(req)}/mcp to your MCP client. Guide: ${originOf(req)}/agents.md`, {
    status: 405,
    headers: { ...CORS, allow: 'POST, OPTIONS', 'content-type': 'text/plain; charset=utf-8' },
  });
}

export function OPTIONS() {
  return new Response(null, { status: 204, headers: CORS });
}
