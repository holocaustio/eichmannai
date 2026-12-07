// agents.md: what the archive is, how an agent should use it, how to cite, and the rules.
import { trialDb } from '@/lib/trial-db';
import { originOf } from '@/lib/trial';
import { md, agentsMd } from '@/lib/agent-md';

export async function GET(req: Request) {
  const res = md(await agentsMd(trialDb(), originOf(req)));
  res.headers.delete('x-robots-tag');
  return res;
}
