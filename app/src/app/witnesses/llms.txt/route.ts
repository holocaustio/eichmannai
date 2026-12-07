// /witnesses/llms.txt: the witnesses section of the site, for agents.
import { trialDb } from '@/lib/trial-db';
import { originOf } from '@/lib/trial';
import { witnessesMd, agentsMd } from '@/lib/agent-md';

export async function GET(req: Request) {
  const o = originOf(req);
  const db = trialDb();
  const body = db ? (await witnessesMd(db, o)).replace(/^# The witnesses\n\n([^\n]+)/, '# The Eichmann Trial: witnesses\n\n> $1 Each link is the testimony as markdown, with its transcript line by line.') : await agentsMd(null, o);
  return new Response(body, { headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'public, max-age=3600', 'access-control-allow-origin': '*' } });
}
