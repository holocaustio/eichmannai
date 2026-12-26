/** Where to go after sign-in: `next` when it is a page on this site, or "/" for anything else. */
export function safeNext(next: string | null | undefined, origin: string): string {
  if (!next?.startsWith("/") || !URL.canParse(next, origin)) return "/";
  const url = new URL(next, origin), path = `${url.pathname}${url.search}${url.hash}`;
  // "/.//evil.example" is on this site when read here, but becomes "//evil.example", which is another site. So read the result again.
  return url.origin === origin && !path.startsWith("//") && new URL(path, origin).origin === origin ? path : "/";
}
