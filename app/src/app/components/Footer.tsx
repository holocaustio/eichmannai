import Link from 'next/link';

const COLUMNS: { title: string; links: [string, string][] }[] = [
  { title: 'Read', links: [['/witnesses', 'Witnesses'], ['/opening-statement', 'Opening statement'], ['/sessions', 'Sessions'], ['/verdict', 'Verdict']] },
  { title: 'Explore', links: [['/explore', 'People, places and events'], ['/search', 'Search the record'], ['/about', 'About the trial']] },
  { title: 'Archive', links: [['/developers', 'Developers & API'], ['/contact', 'Contact'], ['/pricing', 'Pricing'], ['/privacy', 'Privacy']] },
];

export default function Footer() {
  return (
    <footer className="relative border-t border-stone-800 bg-stone-950 overflow-hidden">
      <div aria-hidden className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-brass/40 to-transparent" />
      <div className="wrap pt-16 pb-10">
        <div className="grid gap-12 md:grid-cols-[1.4fr_repeat(3,1fr)]">
          <div>
            <Link href="/" className="font-serif text-2xl text-stone-100 hover:text-white">
              The Eichmann Trial <span className="font-hebrew text-lg text-stone-500" lang="he" dir="rtl">משפט אייכמן</span>
            </Link>
            <p className="mt-3 text-stone-400 text-sm leading-relaxed max-w-sm">
              The full record of the trial, 1961: every session in English and Hebrew, every witness, line by line.
            </p>
            <a
              href="https://holocaustio.org"
              target="_blank"
              rel="noopener"
              className="mt-6 inline-flex items-center gap-3 rounded-xl border border-stone-800 bg-stone-900/60 px-3.5 py-2.5 hover:border-brass/60 transition-colors group"
            >
              <img src="/holocaust-io-logo.png" alt="" className="w-7 h-7 rounded-md" />
              <span className="text-left leading-tight">
                <span className="block text-[11px] uppercase tracking-[0.18em] text-stone-500">A project of</span>
                <span className="block text-sm text-stone-200 group-hover:text-brass-soft">Holocaust IO · holocaustio.org</span>
              </span>
            </a>
          </div>

          {COLUMNS.map((c) => (
            <nav key={c.title} aria-label={c.title}>
              <h2 className="text-brass text-xs tracking-[0.2em] uppercase mb-4">{c.title}</h2>
              <ul className="space-y-2.5">
                {c.links.map(([href, label]) => (
                  <li key={href}>
                    <Link href={href} className="text-sm text-stone-400 hover:text-stone-100 transition-colors">{label}</Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>

        <div className="mt-14 pt-6 border-t border-stone-800 flex flex-col md:flex-row gap-3 md:items-center md:justify-between text-xs text-stone-500">
          <p>
            We make mistakes and we try our best. Found one? Email{' '}
            <a href="mailto:alon.carmel@gmail.com" className="text-stone-300 underline decoration-stone-600 underline-offset-2 hover:text-brass-soft">alon.carmel@gmail.com</a>
          </p>
          <p>
            Built by volunteers at{' '}
            <a href="https://holocaustio.org" target="_blank" rel="noopener" className="text-stone-300 hover:text-brass-soft">Holocaust IO</a>
            , a volunteer-driven technology organization.
          </p>
        </div>
      </div>
    </footer>
  );
}
