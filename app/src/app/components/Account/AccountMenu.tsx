'use client';

// Top right of every page: "Sign in", or the person's initials with "Sign out".
import { useEffect, useRef, useState } from 'react';
import { signInUrl, useAccount } from './AccountProvider';

export default function AccountMenu() {
  const { person, signOut } = useAccount();
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const away = (e: MouseEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false); };
    const escape = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('mousedown', away);
    document.addEventListener('keydown', escape);
    return () => { document.removeEventListener('mousedown', away); document.removeEventListener('keydown', escape); };
  }, [open]);

  if (person === undefined) return <span className="inline-block w-[4.75rem] h-9 shrink-0" aria-hidden />;

  if (!person) {
    // Back from a sign-in that didn't finish: say so, and keep the page they were headed for.
    const params = new URLSearchParams(window.location.search);
    const unfinished = params.get('error') === 'sign-in' ? `/api/auth/login?next=${encodeURIComponent(params.get('next') || '/')}` : null;
    return (
      <div className="relative shrink-0">
        <a
          href={unfinished ?? '/api/auth/login'}
          onClick={(e) => { if (!unfinished) e.currentTarget.href = signInUrl(); }}
          className="inline-flex items-center h-9 px-3.5 rounded-xl border border-stone-700 text-sm text-stone-200 hover:border-brass hover:text-white transition-colors whitespace-nowrap"
        >
          Sign in
        </a>
        {unfinished && (
          <p role="alert" className="absolute right-0 top-12 w-64 rounded-xl border border-stone-700 bg-stone-950 p-3 text-sm text-stone-300 shadow-2xl">
            The sign-in didn&apos;t finish. Please <a href={unfinished} className="underline text-stone-100">try again</a>.
          </p>
        )}
      </div>
    );
  }

  const name = person.name || person.username || person.email || 'Reader';
  const initials = name.split(/[\s@.]+/).filter(Boolean).slice(0, 2).map((part) => Array.from(part)[0].toUpperCase()).join('');
  return (
    <div ref={box} className="relative shrink-0">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        aria-label={`Signed in as ${name}`}
        className="flex items-center justify-center w-9 h-9 rounded-full bg-brass text-stone-950 text-xs font-semibold hover:bg-brass-soft transition-colors"
      >
        {initials}
      </button>
      {open && (
        <div className="absolute right-0 top-12 w-60 rounded-xl border border-stone-700 bg-stone-950 p-2 text-sm shadow-2xl">
          <div className="px-2 pt-1 pb-2">
            <p className="text-stone-100 truncate" dir="auto">{name}</p>
            {person.email && person.email !== name && <p className="text-xs text-stone-500 truncate">{person.email}</p>}
          </div>
          <button type="button" onClick={() => { setOpen(false); void signOut(); }} className="w-full border-t border-stone-800 px-2 pt-2.5 pb-1.5 text-left text-stone-300 hover:text-stone-100">
            Sign out
          </button>
        </div>
      )}
    </div>
  );
}
