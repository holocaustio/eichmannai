// What the link previews say about a witness or a session.
import { trialDb, witnessMap, type WitnessInfo } from './trial-db';
import { sessionInfo } from './trial';
import IMAGES from '../../public/data/witness-images.json';

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
export const fmtDate = (iso: string) => { const [y, m, d] = iso.split('-').map(Number); return `${d} ${MONTHS[m - 1]} ${y}`; };

export function sessionsLabel(s: number[]) {
  if (!s.length) return 'Jerusalem, 1961';
  if (s.length === 1) {
    const d = sessionInfo(s[0]).date;
    return `Session ${s[0]}${d && !d.includes(' to ') ? ` · ${fmtDate(d)}` : ''}`;
  }
  return `Sessions ${s[0]}–${s[s.length - 1]} · 1961`;
}

export async function witness(id: string): Promise<(WitnessInfo & { portrait: string | null }) | null> {
  const db = trialDb();
  if (!db) return null;
  const w = (await witnessMap(db)).get(id);
  return w ? { ...w, portrait: (IMAGES as Record<string, string>)[id] || null } : null;
}

export async function sessionWitnesses(n: number): Promise<string[]> {
  const db = trialDb();
  if (!db) return [];
  return [...(await witnessMap(db)).values()].filter((w) => w.sessions.includes(n)).map((w) => w.nameEn);
}

export function sessionTitle(n: number) {
  return n >= 115 && n <= 118 ? 'The Judgment' : n === 121 ? 'The sentence' : `Session ${n}`;
}

export function sessionLine(n: number) {
  const i = sessionInfo(n);
  if (i.date && !i.date.includes(' to ')) return `${i.day ? i.day + ', ' : ''}${fmtDate(i.date)}`;
  return n >= 115 && n <= 118 ? '11–12 December 1961' : '1961';
}

import { pageMeta, clip } from './seo';
import type { Metadata } from 'next';

/** Title, description and cover for a witness's page. */
export async function witnessMeta(id: string): Promise<Metadata | null> {
  const w = await witness(id);
  if (!w) return null;
  const where = sessionsLabel(w.sessions);
  return pageMeta({
    title: `${w.nameEn} · Testimony`,
    description: clip(w.summaryEn, 220) || `The testimony of ${w.nameEn} at the trial of Adolf Eichmann, Jerusalem 1961 (${where}): the full court record in English and Hebrew, and the courtroom audio.`,
    path: `/witnesses/${encodeURIComponent(w.nameEn)}`,
    image: { url: `/og/w/${id}.png`, width: 1200, height: 630, alt: `${w.nameEn}, witness at the Eichmann trial` },
    type: 'article',
    keywords: [w.nameEn, w.nameHe, 'Eichmann trial', 'testimony', 'witness', 'Jerusalem 1961'].filter(Boolean) as string[],
  });
}
