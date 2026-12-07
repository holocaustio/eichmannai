import { originOf } from '@/lib/trial';

/** /.well-known/api-catalog (RFC 9727): a linkset pointing to the API, its description and docs. */
export function GET(req: Request) {
  const o = originOf(req);
  return new Response(JSON.stringify({
    linkset: [
      {
        anchor: `${o}/.well-known/api-catalog`,
        item: [{ href: `${o}/api/v2/`, type: 'application/json' }, { href: `${o}/mcp`, type: 'application/json' }],
      },
      {
        anchor: `${o}/api/v2/`,
        'service-desc': [{ href: `${o}/openapi.json`, type: 'application/vnd.oai.openapi+json' }],
        'service-doc': [{ href: `${o}/developers`, type: 'text/html' }, { href: `${o}/agents.md`, type: 'text/markdown' }],
        'service-meta': [{ href: `${o}/.well-known/agents.json`, type: 'application/json' }],
      },
      {
        anchor: `${o}/mcp`,
        'service-desc': [{ href: `${o}/.well-known/mcp.json`, type: 'application/json' }],
        'service-doc': [{ href: `${o}/agents.md`, type: 'text/markdown' }],
      },
    ],
  }), { headers: { 'content-type': 'application/linkset+json; profile="https://www.rfc-editor.org/info/rfc9727"', 'cache-control': 'public, max-age=3600', 'access-control-allow-origin': '*' } });
}
