// The trial database (Cloudflare D1, binding DB): search index, autocomplete names, and
// the reader and record documents built by the pipeline (pipeline/build_d1.py).
// Only the staging worker has this binding; without it the routes answer 503.
import { getCloudflareContext } from '@opennextjs/cloudflare';

type D1Result<T> = { results: T[] };
type D1Stmt = { bind: (...v: unknown[]) => D1Stmt; all: <T>() => Promise<D1Result<T>>; first: <T>() => Promise<T | null> };
export type D1 = { prepare: (sql: string) => D1Stmt };

export function trialDb(): D1 | null {
  try {
    const { env } = getCloudflareContext() as unknown as { env: { DB?: D1 } };
    return env.DB || null;
  } catch {
    return null;
  }
}

const docCache = new Map<string, unknown>();

/** A document, reassembled from its parts. Small shared documents are cached per isolate. */
export async function getDoc<T = unknown>(db: D1, key: string, cache = false): Promise<T | null> {
  if (cache && docCache.has(key)) return docCache.get(key) as T;
  const { results } = await db.prepare('SELECT json FROM docs WHERE key = ? ORDER BY part').bind(key).all<{ json: string }>();
  if (!results.length) return null;
  const value = JSON.parse(results.map((r) => r.json).join('')) as T;
  if (cache) docCache.set(key, value);
  return value;
}

export type WitnessInfo = { id: string; nameEn: string; nameHe: string; role: string; sessions: number[]; entityId: string | null; summaryEn?: string };

export async function witnessMap(db: D1): Promise<Map<string, WitnessInfo>> {
  const list = (await getDoc<WitnessInfo[]>(db, 'witnesses', true)) || [];
  return new Map(list.map((w) => [w.id, w]));
}

export const json = (body: unknown, maxAge = 0) =>
  new Response(JSON.stringify(body), {
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': maxAge ? `public, max-age=${maxAge}` : 'no-store' },
  });

export const noDb = () => json({ error: 'The trial database is not connected to this site.' }, 0);
