'use client';

// The site header: four places to go, and search. The opening speech and the Judgment live in
// Sessions; Search is the field itself (Enter searches every word of the record).
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState, useEffect } from 'react';
import AccountMenu from './Account/AccountMenu';
import TrialSearch from './TrialSearch';

const navItems = [
  { href: '/witnesses', label: 'Witnesses', also: ['/t/'] },
  { href: '/opening-statement', label: 'Opening statement', also: ['/s/6', '/s/7', '/s/8'] },
  { href: '/sessions', label: 'Sessions', also: ['/s/'] },
  { href: '/verdict', label: 'Verdict', also: ['/s/115', '/s/116', '/s/117', '/s/118'] },
  { href: '/explore', label: 'Explore', also: ['/e/'] },
  { href: '/about', label: 'About', also: ['/developers', '/contact', '/privacy', '/terms'] },
];

const owns = (pathname: string, item: (typeof navItems)[number]) =>
  pathname === item.href || pathname.startsWith(item.href + '/') || item.also.some((p) => (p.endsWith('/') ? pathname.startsWith(p) : pathname === p));
// the most specific item wins: /s/6 is the opening statement, not just a session
const isActive = (pathname: string, item: (typeof navItems)[number]) =>
  owns(pathname, item) && !navItems.some((o) => o !== item && o.also.some((p) => !p.endsWith('/') && pathname === p) && !item.also.includes(pathname));

export default function Header() {
  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  // See-through at the top of the page, over its photograph; solid once it scrolls or the menu opens.
  const solid = scrolled || mobileMenuOpen;
  const onHome = pathname === '/';

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    const update = () => setScrolled(window.scrollY > 8);
    update();
    window.addEventListener('scroll', update, { passive: true });
    return () => window.removeEventListener('scroll', update);
  }, []);

  return (
    <header className={`fixed top-0 left-0 right-0 z-50 border-b transition-colors duration-300 ${solid ? 'bg-stone-950/95 backdrop-blur-sm border-stone-800' : 'bg-transparent border-transparent'}`}>
      <div className="wrap h-16 flex items-center gap-3 sm:gap-6">
        <Link href="/" className="flex items-baseline gap-2.5 shrink-0 text-stone-100 hover:text-white">
          <span className="font-serif text-xl">The Eichmann Trial</span>
          <span className={`font-hebrew text-base ${solid ? 'text-stone-500' : 'text-stone-400'} hidden sm:inline lg:hidden xl:inline`} lang="he">משפט אייכמן</span>
        </Link>

        <nav aria-label="Main" className="hidden lg:flex items-center gap-5">
          {navItems.map((item) => {
            const on = isActive(pathname, item);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={on ? 'page' : undefined}
                className={`text-sm py-1 border-b transition-colors ${on ? 'text-stone-100 border-brass' : `${solid ? 'text-stone-400' : 'text-stone-300'} border-transparent hover:text-stone-100`}`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex-1" />

        {!onHome && (
          <div className="hidden xl:block w-72">
            <TrialSearch size="compact" />
          </div>
        )}

        <AccountMenu />

        <button
          type="button"
          className="lg:hidden p-2 -mr-2 text-stone-300 hover:text-stone-100"
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
          aria-expanded={mobileMenuOpen}
        >
          {mobileMenuOpen ? (
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M6 18L18 6M6 6l12 12" />
            </svg>
          ) : (
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M4 7h16M4 12h16M4 17h16" />
            </svg>
          )}
        </button>
      </div>

      {mobileMenuOpen && (
        <nav aria-label="Main" className="lg:hidden border-t border-stone-800 bg-stone-950">
          <div className="px-4 py-3 flex flex-col gap-1">
            <div className="pb-3">
              <TrialSearch size="compact" />
            </div>
            {navItems.map((item) => {
              const on = isActive(pathname, item);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={on ? 'page' : undefined}
                  className={`block py-3 text-base border-b border-stone-800 last:border-b-0 ${on ? 'text-stone-100' : 'text-stone-400 hover:text-stone-200'}`}
                >
                  {item.label}
                </Link>
              );
            })}
          </div>
        </nav>
      )}
    </header>
  );
}
