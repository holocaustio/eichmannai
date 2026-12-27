/**
 * The question this reader typed in this tab. An address with ask=1 can come from anyone, so it asks
 * by itself only for a question the reader typed here; otherwise the page offers a button.
 */
const KEY = 'asked';

export function rememberAsked(question: string) {
  try { sessionStorage.setItem(KEY, question); } catch {}
}

export function askedHere(question: string): boolean {
  try { return sessionStorage.getItem(KEY) === question; } catch { return false; }
}
