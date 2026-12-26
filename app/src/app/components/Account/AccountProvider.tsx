'use client';

// Who is signed in, asked once from the browser so the pages stay the same (and cacheable) for everyone.
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { lookForSignIn } from '@/lib/accounts/silent';

export type Person = { name: string; email: string | null; username: string | null };
/** undefined while we ask, null when nobody is signed in. */
type AccountValue = { person: Person | null | undefined; refresh: () => Promise<void>; signOut: () => Promise<void> };

const AccountContext = createContext<AccountValue | null>(null);

export function useAccount() {
  const value = useContext(AccountContext);
  if (!value) throw new Error('useAccount must be used within AccountProvider');
  return value;
}

/** Sign-in for this browser, returning to the page the reader is on now. */
export function signInUrl(create = false) {
  const { pathname, search, hash } = window.location;
  const params = new URLSearchParams(search);
  params.delete('error');
  params.delete('next');
  const query = params.size ? `?${params}` : '';
  return `/api/auth/login?${create ? 'new=1&' : ''}next=${encodeURIComponent(pathname + query + hash)}`;
}

async function whoIsSignedIn(): Promise<Person | null> {
  try {
    const res = await fetch('/api/auth/session', { cache: 'no-store' });
    return res.ok ? ((await res.json()).user ?? null) : null;
  } catch {
    return null;
  }
}

export function AccountProvider({ children }: { children: ReactNode }) {
  const [person, setPerson] = useState<Person | null | undefined>(undefined);

  const show = useCallback((user: Person | null) => {
    // Nobody here, but perhaps they are signed in on another Holocaust IO site.
    if (user || !lookForSignIn()) setPerson(user);
  }, []);
  const refresh = useCallback(async () => show(await whoIsSignedIn()), [show]);

  useEffect(() => { whoIsSignedIn().then(show); }, [show]);

  const signOut = useCallback(async () => {
    await fetch('/api/auth/logout', { method: 'POST' }).catch(() => undefined);
    await refresh();
  }, [refresh]);

  const value = useMemo(() => ({ person, refresh, signOut }), [person, refresh, signOut]);
  return <AccountContext.Provider value={value}>{children}</AccountContext.Provider>;
}
