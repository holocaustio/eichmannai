// The page head used across the site: a photograph of the trial (or of the witness), darkened
// and softly blurred, with the eyebrow, title and lede on the same column as the header.
import type { ReactNode } from 'react';

export default function PageHero({ eyebrow, title, lede, image = '/herobg2.jpg', blur = false, position = 'center', children, aside }: {
  eyebrow?: ReactNode; title: ReactNode; lede?: ReactNode; image?: string; blur?: boolean; position?: string; children?: ReactNode; aside?: ReactNode;
}) {
  return (
    <section className="relative overflow-hidden border-b border-stone-800">
      <div
        aria-hidden
        className={`absolute inset-0 bg-cover ${blur ? 'scale-110 blur-lg opacity-80' : 'opacity-90'}`}
        style={{ backgroundImage: `url(${image})`, backgroundPosition: position }}
      />
      <div aria-hidden className="absolute inset-0 bg-stone-950/70" />
      <div aria-hidden className="absolute inset-0" style={{ background: 'linear-gradient(to bottom, rgba(14,13,11,.35) 0%, rgba(14,13,11,.55) 55%, #0e0d0b 100%)' }} />
      <div className="relative wrap pt-28 pb-10 md:pt-32 md:pb-12 flex flex-col md:flex-row md:items-end gap-6">
        <div className="flex-1 min-w-0">
          {eyebrow && <p className="text-brass text-xs tracking-[0.25em] uppercase mb-3">{eyebrow}</p>}
          <h1 className="font-serif text-4xl md:text-5xl leading-[1.1] text-stone-50">{title}</h1>
          {lede && <div className="mt-4 text-stone-300 text-lg leading-relaxed max-w-3xl">{lede}</div>}
          {children && <div className="mt-6">{children}</div>}
        </div>
        {aside && <div className="shrink-0">{aside}</div>}
      </div>
    </section>
  );
}
