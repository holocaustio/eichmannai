// /explore/llms.txt: the records section of the site, for agents.
import { trialDb } from '@/lib/trial-db';
import { originOf } from '@/lib/trial';
import { exploreMd, agentsMd } from '@/lib/agent-md';

export async function GET(req: Request) {
  const o = originOf(req);
  const db = trialDb();
  const body = db ? (await exploreMd(db, o)).replace(/^# [^\n]+\n\n([^\n]+)/, '# The Eichmann Trial: people, places, organisations, documents and events\n\n> $1') : await agentsMd(null, o);
  return new Response(body, { headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'public, max-age=3600', 'access-control-allow-origin': '*' } });
}
