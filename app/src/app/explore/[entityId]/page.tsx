import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import EntityDetailClient from './EntityDetailClient';
import EntityView from '../../components/EntityView';
import { trialDb, getDoc, type WitnessInfo } from '@/lib/trial-db';
import OLD_IDS from '@/lib/old-id-map.json';
import JsonLd from '../../components/JsonLd';
import ServerText from '../../components/ServerText';
import { recordMd } from '@/lib/agent-md';

interface PageProps {
  params: Promise<{ entityId: string }>;
}

/** Where the trial database is bound: the record's id in the new graph (old archive ids are
 *  mapped), or a redirect for witnesses and sessions. Null keeps the archive's own page. */
async function resolve(raw: string): Promise<{ id?: string; to?: string } | null> {
  const db = trialDb();
  if (!db) return null;
  const mapped = (OLD_IDS as Record<string, string>)[raw];
  const [kind, id] = mapped ? [mapped.split(':')[0], mapped.slice(mapped.indexOf(':') + 1)] : ['entity', raw];
  if (kind === 'session') return { to: `/s/${id}` };
  const witnesses = (await getDoc<WitnessInfo[]>(db, 'witnesses', true)) || [];
  // A witness is a record like any other: its page is the graph record, with a way into the
  // testimony. Witness ids (from text marks and old archive links) go to that record.
  const w = witnesses.find((x) => (kind === 'witness' && x.id === id) || x.entityId === id || (!mapped && x.id === raw));
  if (w) {
    if (w.entityId && raw === w.entityId) return { id: raw };
    return { to: w.entityId ? `/explore/${encodeURIComponent(w.entityId)}` : `/witnesses/${encodeURIComponent(w.nameEn)}` };
  }
  return mapped || /^[a-z]+-[\w-]+$/.test(raw) ? { id } : null;
}

async function nameOf(raw: string): Promise<string | null> {
  const db = trialDb();
  if (!db) return null;
  const mapped = (OLD_IDS as Record<string, string>)[raw];
  const id = mapped ? mapped.slice(mapped.indexOf(':') + 1) : raw;
  try {
    const row = await db.prepare("SELECT label FROM names WHERE target = ?1 ORDER BY weight DESC LIMIT 1").bind(`e:${id}`).first<{ label: string }>();
    return row?.label || null;
  } catch {
    return null;
  }
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { entityId } = await params;
  const raw = decodeURIComponent(entityId);
  const entityName = (await nameOf(raw)) || raw.replace(/^(person|place|org|doc|event|family)-/, '').replace(/_/g, ' ').replace(/-/g, ' ');
  return {
    title: entityName,
    alternates: { canonical: `/explore/${encodeURIComponent(raw)}` },
    description: `Learn about ${entityName} and its connections in the Eichmann Trial. Explore related witnesses, locations, and events.`,
    openGraph: {
      title: `${entityName} | The Eichmann Trial`,
      description: `${entityName} - Entity from the Eichmann Trial archive.`,
    },
  };
}

export default async function EntityDetailPage({ params }: PageProps) {
  const { entityId } = await params;
  const r = await resolve(decodeURIComponent(entityId));
  if (r?.to) redirect(r.to);
  if (r?.id) {
    const site = process.env.NEXT_PUBLIC_SITE_URL || 'https://theeichmanntrial.org';
    const name = await nameOf(r.id);
    const url = `${site}/explore/${encodeURIComponent(r.id)}`;
    const type = r.id.startsWith('person-') ? 'Person' : r.id.startsWith('place-') ? 'Place' : r.id.startsWith('org-') ? 'Organization' : r.id.startsWith('event-') ? 'Event' : r.id.startsWith('doc-') ? 'CreativeWork' : 'Thing';
    const ld = name && { '@context': 'https://schema.org', '@type': type, '@id': `${url}#record`, name, url, subjectOf: { '@id': `${site}/#record` }, mainEntityOfPage: { '@type': 'WebPage', url, encoding: { '@type': 'MediaObject', encodingFormat: 'text/markdown', contentUrl: `${url}.md` } } };
    const db = trialDb();
    const text = db ? await recordMd(db, '', r.id).catch(() => null) : null;
    return <>{ld && <JsonLd data={ld} />}<ServerText md={text} more={`/explore/${encodeURIComponent(r.id)}.md`} /><EntityView id={r.id} fallback={<EntityDetailClient />} /></>;
  }
  return <EntityDetailClient />;
}
