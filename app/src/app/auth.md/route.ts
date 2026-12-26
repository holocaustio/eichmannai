// auth.md: how an agent signs in for the MCP server and the markdown pages.
import { originOf } from '@/lib/trial';
import { authMd, md } from '@/lib/agent-md';

export function GET(req: Request) {
  const res = md(authMd(originOf(req)));
  res.headers.delete('x-robots-tag');
  return res;
}
