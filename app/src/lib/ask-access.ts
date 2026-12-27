import { getCloudflareContext } from '@opennextjs/cloudflare';
import { accounts } from './site-accounts';

const refuse = (status: number, error: string, message: string) =>
  Response.json({ error, message }, { status, headers: { 'cache-control': 'no-store' } });

const PER_DAY = 50;

interface RateLimit { limit(options: { key: string }): Promise<{ success: boolean }> }

/**
 * Too many questions from one person: 10 a minute (Cloudflare's own counter) or 50 a day. The day
 * is counted in Cloudflare's cache, which costs nothing and needs no table; it is close, not exact.
 * When counting fails, the person may ask.
 */
async function refuseOverLimit(id: string): Promise<Response | null> {
  try {
    const { ASK_LIMIT } = getCloudflareContext().env as unknown as { ASK_LIMIT?: RateLimit };
    if (ASK_LIMIT && !(await ASK_LIMIT.limit({ key: id })).success) return refuse(429, 'too_many', 'That was quick. Please wait a minute, then ask again.');
    const cache = (globalThis as unknown as { caches?: { default?: Cache } }).caches?.default;
    if (!cache) return null;
    const key = `https://ask-count.internal/${new Date().toISOString().slice(0, 10)}/${encodeURIComponent(id)}`;
    const count = Number(await (await cache.match(key))?.text()) || 0;
    if (count >= PER_DAY) return refuse(429, 'daily_limit', `You have asked ${PER_DAY} questions today. Please come back tomorrow.`);
    await cache.put(key, new Response(String(count + 1), { headers: { 'cache-control': 'max-age=86400' } }));
  } catch (e) {
    console.error('ask: could not count', e);
  }
  return null;
}

/**
 * In front of every address that spends on the AI: null for a signed-in person within their limit,
 * else the refusal to send. If we cannot tell who is asking, nobody gets through.
 */
export async function refuseUnlessSignedIn(): Promise<Response | null> {
  try {
    const person = await accounts.user();
    if (!person || person.anonymous) return refuse(401, 'sign_in_required', 'Sign in to ask.');
    return await refuseOverLimit(person.id);
  } catch (e) {
    console.error('ask: could not check who is signed in', e);
    return refuse(503, 'sign_in_unavailable', 'Sign-in is not available right now. Try again in a few minutes.');
  }
}
