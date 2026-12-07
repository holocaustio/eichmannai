import { originOf } from '@/lib/trial';

/** /.well-known/oauth-protected-resource (RFC 9728). The archive is public: no authorization
 *  server, no scopes, no token. This says so in the standard place, so an agent does not look for one. */
export function GET(req: Request) {
  const o = originOf(req);
  return Response.json({
    resource: o,
    resource_name: 'The Eichmann Trial: read API and MCP server',
    resource_documentation: `${o}/developers`,
    authorization_servers: [],
    scopes_supported: [],
    bearer_methods_supported: [],
    resource_policy_uri: `${o}/privacy`,
    'x-authentication': 'none: every endpoint is public and read-only; send no credentials.',
  }, { headers: { 'cache-control': 'public, max-age=3600', 'access-control-allow-origin': '*' } });
}
