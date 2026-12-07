import { NextResponse, type NextRequest } from 'next/server';
import { BLOCKED_RE } from '@/lib/bots';

/**
 * Agent-friendly reading of the site:
 *  - any page address with .md added (/witnesses/Abba%20Kowner.md), or a request that prefers
 *    Accept: text/markdown, is served the markdown version of the page (src/app/md);
 *  - every HTML page tells agents where its markdown version and the guide are (Link header);
 *  - the JSON API, the MCP server and the guides can be read from any origin (CORS).
 */
const PAGES = /^\/(?:$|index$|about$|search$|witnesses(?:\/[^/]+)?$|t\/[^/]+$|s\/\d+$|explore(?:\/[^/]+)?$|e\/[^/]+$|opening-statement$|verdict$)/;
const MACHINE = /^\/(?:api\/|md\/|mcp|sitemap|robots|llms|agents\.md|openapi|\.well-known\/|_next\/)/;
const OPEN = /^\/(?:api\/v2\/|mcp|llms|agents\.md|openapi\.json|\.well-known\/|md\/)|\.md$/;

const CORS = {
  'access-control-allow-origin': '*',
  'access-control-allow-methods': 'GET, POST, OPTIONS',
  'access-control-allow-headers': 'content-type, accept, authorization, mcp-protocol-version, mcp-session-id, last-event-id',
  'access-control-expose-headers': 'mcp-session-id, mcp-protocol-version, link',
  'access-control-max-age': '86400',
};

function prefersMarkdown(accept: string | null) {
  if (!accept || !accept.includes('text/markdown')) return false;
  const html = accept.indexOf('text/html');
  return html === -1 || accept.indexOf('text/markdown') < html;
}

const mdPath = (page: string) => `/md${page === '/' ? '/index' : page}`;

export function proxy(req: NextRequest) {
  const { pathname, search } = req.nextUrl;

  // SEO crawlers that ignore robots.txt: refused before anything renders (robots.txt stays readable)
  if (pathname !== '/robots.txt' && BLOCKED_RE.test(req.headers.get('user-agent') || '')) return new NextResponse('Forbidden', { status: 403 });
  if (req.method === 'OPTIONS' && OPEN.test(pathname)) return new NextResponse(null, { status: 204, headers: CORS });

  if (pathname.endsWith('.md') && !MACHINE.test(pathname)) {
    const page = pathname.slice(0, -3) || '/';
    if (PAGES.test(page)) return NextResponse.rewrite(new URL(mdPath(page) + search, req.url));
  }
  if (!MACHINE.test(pathname) && PAGES.test(pathname) && prefersMarkdown(req.headers.get('accept'))) {
    const res = NextResponse.rewrite(new URL(mdPath(pathname) + search, req.url));
    res.headers.set('vary', 'accept');
    return res;
  }

  const res = NextResponse.next();
  if (OPEN.test(pathname)) for (const [k, v] of Object.entries(CORS)) res.headers.set(k, v);
  if (PAGES.test(pathname)) {
    const alt = `${pathname === '/' ? '/index' : pathname}.md${search}`;
    res.headers.set('link', `<${alt}>; rel="alternate"; type="text/markdown", </llms.txt>; rel="describedby"; type="text/plain", </agents.md>; rel="help"; type="text/markdown", </.well-known/mcp.json>; rel="service-desc"; type="application/json"`);
    res.headers.set('vary', 'accept');
  }
  return res;
}

export const config = {
  matcher: ['/((?!_next/|images/|data/|ocr/|favicon|.*\\.(?:png|jpg|jpeg|svg|ico|webp|css|js|json|txt|xml)$).*)', '/llms.txt', '/llms-full.txt', '/openapi.json', '/.well-known/:path*'],
};
