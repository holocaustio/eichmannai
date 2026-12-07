import { originOf } from '@/lib/trial';
import { catalogEntries } from '@/lib/catalog';

/** /.well-known/ai-catalog.json: AI Catalog (https://ai-catalog.io/), the same entries as ard.json. */
export function GET(req: Request) {
  const o = originOf(req);
  const entries = catalogEntries(o).map(({ trustManifest, representativeQueries, capabilities, ...e }) => {
    void trustManifest; void representativeQueries; void capabilities;
    return e.type === 'application/mcp-server-card+json' ? { ...e, displayName: undefined } : e;
  });
  return new Response(JSON.stringify({
    specVersion: '0.9',
    host: { displayName: 'The Eichmann Trial', identifier: `did:web:${new URL(o).hostname}`, documentationUrl: `${o}/developers`, logoUrl: `${o}/holocaust-io-logo.png` },
    entries,
  }), { headers: { 'content-type': 'application/ai-catalog+json', 'cache-control': 'public, max-age=3600', 'access-control-allow-origin': '*' } });
}
