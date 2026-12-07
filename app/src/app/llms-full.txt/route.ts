// llms-full.txt: llms.txt plus every witness with a summary and every session with its date.
import { trialDb } from '@/lib/trial-db';
import { originOf } from '@/lib/trial';
import { llmsTxt, llmsFull } from '@/lib/agent-md';

export async function GET(req: Request) {
  const db = trialDb();
  const o = originOf(req);
  const text = db ? await llmsFull(db, o) : await llmsTxt(null, o);
  return new Response(text, { headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'public, max-age=3600', 'access-control-allow-origin': '*' } });
}
