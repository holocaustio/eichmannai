// llms.txt: a short map of the archive for AI agents (https://llmstxt.org).
import { trialDb } from '@/lib/trial-db';
import { originOf } from '@/lib/trial';
import { llmsTxt } from '@/lib/agent-md';

export async function GET(req: Request) {
  return new Response(await llmsTxt(trialDb(), originOf(req)), { headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'public, max-age=3600', 'access-control-allow-origin': '*' } });
}
