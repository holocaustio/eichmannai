'use client';

import { signInUrl } from './AccountProvider';

const SIGN_IN = '/api/auth/login', CREATE = '/api/auth/login?new=1';
const REMEMBER = 'ask-after-sign-in';

/** True once, on the page where Ask sent the reader to sign in. */
export function cameBackToAsk() {
  try {
    if (sessionStorage.getItem(REMEMBER) !== window.location.pathname) return false;
    sessionStorage.removeItem(REMEMBER);
    return true;
  } catch { return false; }
}

/** What Ask shows to a reader who is not signed in. */
export default function SignInToAsk() {
  const go = (create: boolean) => (e: React.MouseEvent<HTMLAnchorElement>) => {
    try { sessionStorage.setItem(REMEMBER, window.location.pathname); } catch { /* they press Ask again */ }
    e.currentTarget.href = signInUrl(create);
  };
  return (
    <div className="text-center">
      <p className="font-serif text-xl text-stone-100">Sign in to ask</p>
      <p className="mt-2 text-sm text-stone-400">Asking needs a free account. Reading and searching the trial stay open to everyone.</p>
      <div className="mt-5 flex flex-wrap justify-center gap-2">
        <a href={SIGN_IN} onClick={go(false)} className="px-5 py-2.5 rounded-xl bg-brass text-stone-950 text-sm font-medium hover:bg-brass-soft">Sign in</a>
        <a href={CREATE} onClick={go(true)} className="px-5 py-2.5 rounded-xl border border-stone-700 text-sm text-stone-200 hover:border-stone-500">Create an account</a>
      </div>
      <p className="mt-4 text-xs text-stone-500">One account works on every Holocaust IO site.</p>
    </div>
  );
}
