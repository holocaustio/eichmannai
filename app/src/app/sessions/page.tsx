import type { Metadata } from 'next';
import Link from 'next/link';
import PageHero from '../components/PageHero';
import { trialDb } from '@/lib/trial-db';
import { LAST_SESSION, sessionInfo, witnesses } from '@/lib/trial';

// All 121 sessions, grouped by the phases of the trial: the date, who testified, and the way in.
// Rendered on the server, so it reads the same with or without JavaScript.
export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'The sessions',
  description: 'All 121 sessions of the trial of Adolf Eichmann, 11 April to 15 December 1961: the date of each, who testified, and the record in English and Hebrew.',
  alternates: { canonical: '/sessions' },
};

const PHASES = [
  { id: 'pre', a: 1, b: 5, label: 'Charges and jurisdiction', body: 'The indictment is read, and the defence challenges the court’s right to try the accused.', tone: '#4a4338' },
  { id: 'open', a: 6, b: 8, label: 'The opening speech', body: 'The Attorney General, Gideon Hausner, opens for the prosecution. The record of sessions 6 to 8 is kept under session 6.', tone: '#8a6d2c' },
  { id: 'pros', a: 9, b: 74, label: 'The prosecution’s witnesses', body: 'Documents, then survivors, called country by country.', tone: '#5b4f3a' },
  { id: 'acc', a: 75, b: 107, label: 'The accused testifies', body: 'Adolf Eichmann testifies in his own defence, then is cross-examined and questioned by the judges.', tone: '#7a6544' },
  { id: 'close', a: 108, b: 114, label: 'Closing arguments', body: 'The prosecution and the defence sum up. The court adjourns on 14 August 1961.', tone: '#4a4338' },
  { id: 'judg', a: 115, b: 121, label: 'Judgment and sentence', body: 'The Judgment is read over sessions 115 to 118 (kept under session 115); the sentence is given on 15 December 1961.', tone: '#c9a651' },
];

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const shortDate = (iso: string | null) => {
  if (!iso) return '';
  if (iso.includes(' to ')) return '11–12 Dec';
  const [, m, d] = iso.split('-');
  return `${Number(d)} ${MONTHS[Number(m) - 1]}`;
};

export default async function SessionsPage() {
  const db = trialDb();
  const ws = db ? await witnesses(db).catch(() => []) : [];
  const bySession = new Map<number, { id: string; nameEn: string }[]>();
  for (const w of ws) for (const s of w.sessions || []) bySession.set(s, [...(bySession.get(s) || []), w]);

  return (
    <main className="min-h-screen pb-24">
      <PageHero
        eyebrow="The court record"
        title={`${LAST_SESSION} sessions, 11 April to 15 December 1961`}
        lede="The District Court of Jerusalem often sat twice a day. Each session is here in English and in the Hebrew protocol. Choose one to read it, or a witness to read their testimony line by line."
        image="/herobg.jpg"
      >
        <nav aria-label="Phases" className="flex flex-wrap gap-2">
          {PHASES.map((p) => (
            <a key={p.id} href={`#p-${p.id}`} className="flex items-center gap-2 px-3.5 py-1.5 rounded-full border border-stone-700 bg-stone-950/60 backdrop-blur-sm text-sm text-stone-200 hover:border-brass">
              <span className="w-2.5 h-2.5 rounded-sm" style={{ background: p.tone }} aria-hidden />{p.label}
              <span className="text-stone-500">{p.a}–{p.b}</span>
            </a>
          ))}
        </nav>
      </PageHero>
      <div className="wrap pt-12">
        <div className="space-y-14">
          {PHASES.map((p) => {
            const list = Array.from({ length: p.b - p.a + 1 }, (_, k) => p.a + k);
            return (
              <section key={p.id} id={`p-${p.id}`} className="scroll-mt-24">
                <div className="flex items-baseline gap-3 flex-wrap mb-1">
                  <h2 className="font-serif text-2xl md:text-3xl">{p.label}</h2>
                  <span className="text-stone-500 text-sm">Sessions {p.a}–{p.b}</span>
                </div>
                <p className="text-stone-400 text-sm mb-5 max-w-3xl">{p.body}</p>
                <ol className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2">
                  {list.map((n) => {
                    const info = sessionInfo(n);
                    const who = (bySession.get(info.heldUnder ?? n) || []).filter((w) => p.id !== 'acc');
                    const held = info.heldUnder && info.heldUnder !== n;
                    return (
                      <li key={n}>
                        <Link
                          href={n >= 6 && n <= 8 ? '/opening-statement' : n >= 115 && n <= 118 ? '/verdict' : `/s/${n}`}
                          className="group flex flex-col h-full min-h-[104px] rounded-xl border p-3 transition-colors hover:border-brass"
                          style={{ borderColor: `${p.tone}99`, background: `${p.tone}22` }}
                        >
                          <span className="flex items-baseline justify-between gap-2">
                            <span className="text-lg font-medium text-stone-100 tabular-nums">{n}</span>
                            <span className="text-xs text-stone-400">{shortDate(info.date)}</span>
                          </span>
                          <span className="mt-1.5 text-xs leading-snug text-stone-300 line-clamp-3">
                            {held ? `Held under session ${info.heldUnder}` : who.length ? who.map((w) => w.nameEn).join(', ') : p.id === 'acc' ? 'Adolf Eichmann' : info.note || ''}
                          </span>
                          {info.videos.length > 0 && <span className="mt-auto pt-2 text-[11px] text-stone-500">Video</span>}
                        </Link>
                      </li>
                    );
                  })}
                </ol>
              </section>
            );
          })}
        </div>
      </div>
    </main>
  );
}
