import { originOf } from '@/lib/trial';
import { catalogEntries } from '@/lib/catalog';

/** /.well-known/ard.json: Agentic Resource Discovery catalog (https://agenticresourcediscovery.org/). */
export function GET(req: Request) {
  return Response.json({ entries: catalogEntries(originOf(req)) }, { headers: { 'cache-control': 'public, max-age=3600', 'access-control-allow-origin': '*' } });
}
