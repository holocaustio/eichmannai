import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

// The firewall asks for a human check on /explore/… pages. A background preload cannot answer it,
// so every preloaded link is a 403. These links must load only when someone clicks them.
const SRC = path.resolve(import.meta.dirname, '../src');
const files = (readdirSync(SRC, { recursive: true }) as string[]).filter((f) => f.endsWith('.tsx'));

// Links whose address is worked out elsewhere and can be an /explore/… page.
const COMPUTED = ['href={hrefOf(m[2])}', 'href={t.href}', 'href={href} prefetch'];

const links = files.flatMap((f) => {
  const text = readFileSync(path.join(SRC, f), 'utf8');
  return [...text.matchAll(/<Link\b(?:=>|[^>])*>/g)].map((m) => ({ f, tag: m[0] }));
});
const toExplore = links.filter((l) => l.tag.includes('/explore/') || COMPUTED.some((c) => l.tag.includes(c)));

describe('links to /explore/ pages', () => {
  it('are found by this test, computed ones included', () => {
    expect(toExplore.length).toBeGreaterThanOrEqual(15);
    for (const c of COMPUTED) expect(links.some((l) => l.tag.includes(c)), c).toBe(true);
  });
  it('never preload in the background', () => {
    expect(toExplore.filter((l) => !l.tag.includes('prefetch={false}'))).toEqual([]);
  });
});
