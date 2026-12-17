// Link-preview image for a session: /og/s/<n>.png
import { sessionCard } from '@/lib/og';
import { sessionTitle, sessionLine, sessionWitnesses } from '@/lib/og-data';

export async function GET(_req: Request, { params }: { params: Promise<{ n: string }> }) {
  const n = Number((await params).n.replace(/\.png$/, ''));
  if (!Number.isInteger(n) || n < 1 || n > 121) return new Response('Not found', { status: 404 });
  const names = await sessionWitnesses(n);
  const shown = names.length > 3 ? [...names.slice(0, 3), `and ${names.length - 3} more`] : names;
  return sessionCard({ title: sessionTitle(n), line: sessionLine(n), names: shown });
}
