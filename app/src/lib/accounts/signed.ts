/**
 * Holocaust IO accounts kit for Next.js. Source: holocaustio/auth, folder nextjs/. Don't edit it
 * inside a site: change it there and run the installer again.
 *
 * Signed cookie values: HMAC-SHA256 over a small JSON payload, keyed with the site's own client
 * secret. This file imports nothing from Next.js, so proxy.ts / middleware.ts can use it too.
 */

export type AccountSession = { sid: string; sub: string };

const encoder = new TextEncoder();

export function base64url(bytes: Uint8Array): string {
  let s = "";
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export function fromBase64url(s: string): Uint8Array<ArrayBuffer> {
  return Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));
}

async function key() {
  const secret = process.env.ACCOUNTS_CLIENT_SECRET;
  if (!secret) throw new Error("ACCOUNTS_CLIENT_SECRET is not configured");
  return crypto.subtle.importKey("raw", encoder.encode(`cookies:${secret}`), { name: "HMAC", hash: "SHA-256" }, false, ["sign", "verify"]);
}

/** `purpose` keeps one kind of cookie from being accepted as another. */
export async function sign(purpose: string, payload: Record<string, unknown>, maxAge: number): Promise<string> {
  const body = base64url(encoder.encode(JSON.stringify({ ...payload, purpose, exp: Math.floor(Date.now() / 1000) + maxAge })));
  return `${body}.${base64url(new Uint8Array(await crypto.subtle.sign("HMAC", await key(), encoder.encode(body))))}`;
}

/** The payload, or null for anything missing, altered, expired or signed for another purpose. */
export async function unsign<T>(purpose: string, value: string | null | undefined): Promise<T | null> {
  const [body, signature] = value?.split(".") ?? [];
  if (!body || !signature || !process.env.ACCOUNTS_CLIENT_SECRET) return null;
  try {
    if (!(await crypto.subtle.verify("HMAC", await key(), fromBase64url(signature), encoder.encode(body)))) return null;
    const payload = JSON.parse(new TextDecoder().decode(fromBase64url(body)));
    return payload.purpose === purpose && payload.exp > Date.now() / 1000 ? (payload as T) : null;
  } catch {
    return null;
  }
}

/**
 * The session named by a session cookie. The cookie alone doesn't prove the session is still
 * alive: use this only for a quick first check in proxy.ts, and `accounts.user()` everywhere else.
 */
export async function readSession(cookie: string | null | undefined): Promise<AccountSession | null> {
  const value = await unsign<AccountSession>("session", cookie);
  return value?.sid && value.sub ? { sid: value.sid, sub: value.sub } : null;
}
