// Link-preview image for a witness: /og/w/<id>.png
import { witnessCard } from '@/lib/og';
import { witness, sessionsLabel } from '@/lib/og-data';

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const id = (await params).id.replace(/\.png$/, '');
  const w = await witness(id);
  if (!w) return new Response('Not found', { status: 404 });
  return witnessCard({ nameEn: w.nameEn, nameHe: w.nameHe, line: sessionsLabel(w.sessions), portrait: w.portrait });
}
