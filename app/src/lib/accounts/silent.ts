/**
 * Holocaust IO accounts kit for Next.js. Source: holocaustio/auth, folder nextjs/. Don't edit it
 * inside a site: change it there and run the installer again.
 *
 * For the browser: signs in someone who is already signed in on another Holocaust IO site. A site
 * can't see that by itself, so the browser passes through the accounts site, which sends it straight
 * back. Call it only once /api/auth/session has said that nobody is signed in here.
 */
const LAST = "hio_looked", HOUR = 60 * 60 * 1000;
const ROBOT = /bot|crawl|spider|slurp|headless|lighthouse/i;

/** Where to look from this address, or null if there is no reason to. Not twice, not after a failed sign-in, not for robots. */
export function silentSignInUrl({ pathname, search, hash }: { pathname: string; search: string; hash: string }, userAgent: string): string | null {
  const query = new URLSearchParams(search);
  if (query.has("checked") || query.has("error") || ROBOT.test(userAgent)) return null;
  return `/api/auth/login?silent=1&next=${encodeURIComponent(pathname + search + hash)}`;
}

/** The query without the mark that a visitor who isn't signed in comes back with. */
export function withoutMark(search: string): string {
  const query = new URLSearchParams(search);
  if (!query.has("checked")) return search;
  query.delete("checked");
  return query.size ? `?${query}` : "";
}

/**
 * True when the browser is on its way to look; the page needn't show "signed out" then.
 * On its own this happens at most once an hour, and never once the reader has started using the page.
 * `always` is for a page that shows nothing until it knows, such as a welcome form.
 */
export function lookForSignIn({ always = false } = {}): boolean {
  const { pathname, search, hash } = window.location, url = silentSignInUrl(window.location, navigator.userAgent);
  if (!url) {
    if (withoutMark(search) !== search) window.history.replaceState(null, "", pathname + withoutMark(search) + hash);
    return false;
  }
  if (!always) {
    if (navigator.userActivation?.hasBeenActive) return false;
    try {
      if (Date.now() - Number(localStorage.getItem(LAST)) < HOUR) return false;
      localStorage.setItem(LAST, String(Date.now()));
    } catch {
      return false; // Nothing to remember it with: it would happen on every page.
    }
  }
  window.location.replace(url);
  return true;
}
