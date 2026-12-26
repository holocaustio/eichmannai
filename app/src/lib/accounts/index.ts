/**
 * Holocaust IO accounts kit for Next.js. Source: holocaustio/auth, folder nextjs/. Don't edit it
 * inside a site: change it there and run the installer again.
 *
 * People, passwords, roles and sessions live at accounts.holocaustio.org. A site only keeps a
 * signed cookie naming the session, and asks over a private Cloudflare binding who it belongs to.
 */
import "server-only";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { cookies, headers } from "next/headers";
import { cache } from "react";
import { safeNext as sitePath } from "./next";
import { base64url, fromBase64url, readSession, sign, unsign, type AccountSession } from "./signed";

export { sign, unsign, type AccountSession } from "./signed";

export type Account = {
  id: string;
  name: string;
  email: string | null;
  /** The person has shown that the address is theirs. Missing until the accounts service is updated. */
  emailVerified?: boolean;
  username: string | null;
  /** A guest: a name and no way to sign in again elsewhere. Only on sites that allow guests. */
  anonymous: boolean;
  ageGroup: string | null;
  language: string | null;
  /** The person's role on this site. "member" unless the site gave them another. */
  role: string;
  /** Older ids merged into this person. Data stored under them is theirs too. */
  mergedIds: string[];
};

/** The private API, implemented in holocaustio/auth src/rpc.ts. */
export type AccountsApi = {
  session(s: AccountSession): Promise<Account | null>;
  logout(s: AccountSession): Promise<void>;
  setRole(s: AccountSession, role: string): Promise<void>;
  createAnonymous(input: { name: string; ageGroup?: string; language?: string }): Promise<AccountSession>;
  createGuest(input: { name: string; ageGroup?: string; language?: string }): Promise<string>;
  hasUser(id: string): Promise<boolean>;
  resumeAnonymous(userId: string): Promise<AccountSession | null>;
  /** Emails the person, without the site learning the address. False when they have no confirmed one. */
  notify(userId: string, kind: "memorial-received" | "memorial-published" | "memorial-declined", about: { title: string; url: string }): Promise<boolean>;
  notifyAdmins(kind: "memorial-waiting", about: { title: string; url: string }): Promise<boolean>;
  upgradeUrl(s: AccountSession, authorize?: string): Promise<string | null>;
};

export type AccountsOptions = {
  /** The site's public address, without a trailing slash. */
  siteUrl: string;
  /** Name of the session cookie. */
  cookie?: string;
  /**
   * A request header that may carry the session instead, for guests whose browser drops cookies
   * (in-app browsers, privacy modes). The site keeps the value `start` returns and sends it.
   */
  header?: string;
  /** Where a sign-in that didn't finish lands, with ?error=sign-in&next=… added. */
  errorPage?: string;
  /** Runs after each sign-in, before the person is sent on. The place for a site's own records. */
  onSignIn?: (session: AccountSession, account: Account) => Promise<void>;
};

const STEP_COOKIE = "hio_sign_in", STEP_SECONDS = 30 * 60, SESSION_SECONDS = 400 * 86400;
// The cookie outlives the session on purpose: the accounts service decides when a session ends
// (30 days unused, a year for guests), and 400 days is the longest browsers allow.
type Step = { state: string; nonce: string; verifier: string; next: string; silent?: boolean };
type RouteContext = { params: Promise<{ accounts: string[] }> };

// Marks a sign-in nobody asked for. In the state, so it is known even where the browser drops our cookie.
const SILENT = "silent.";

const random = () => base64url(crypto.getRandomValues(new Uint8Array(32)));
const json = (body: unknown, status = 200) => Response.json(body, { status, headers: { "cache-control": "no-store" } });
const redirect = (url: string | URL) => new Response(null, { status: 303, headers: { location: String(url), "cache-control": "no-store" } });
const cookieOptions = (maxAge: number, path = "/") => ({ httpOnly: true, secure: true, sameSite: "lax" as const, path, maxAge });

export function createAccounts({ siteUrl, cookie = "hio_session", header, errorPage = "/", onSignIn }: AccountsOptions) {
  const origin = new URL(siteUrl).origin, callback = `${origin}/api/auth/callback`;
  // The answer comes back to the main address, also when someone starts at www.
  const stepCookie = (maxAge: number) => ({ ...cookieOptions(maxAge, "/api/auth"), domain: new URL(origin).hostname });
  const server = () => process.env.ACCOUNTS_URL || "https://accounts.holocaustio.org";
  const client = () => ({ id: process.env.ACCOUNTS_CLIENT_ID || "", secret: process.env.ACCOUNTS_CLIENT_SECRET || "" });

  /** Null where the binding is missing, such as plain `next dev`: nobody is signed in there. */
  const api = () => (getCloudflareContext().env as unknown as { ACCOUNTS?: AccountsApi }).ACCOUNTS ?? null;

  const session = async () =>
    (await readSession((await cookies()).get(cookie)?.value)) ?? (header ? readSession((await headers()).get(header)) : null);

  /** Who is signed in, guests included, or null. Asked from the accounts service once per render. */
  const user = cache(async (): Promise<Account | null> => {
    const s = await session();
    return s ? ((await api()?.session(s)) ?? null) : null;
  });

  /** Signs this browser in to a session and returns the cookie's value. Route handlers and server actions only. */
  async function start(s: AccountSession): Promise<string> {
    const value = await sign("session", s, SESSION_SECONDS);
    (await cookies()).set(cookie, value, cookieOptions(SESSION_SECONDS));
    return value;
  }

  /** Ends the person's sessions on every Holocaust IO site and device. Route handlers and server actions only. */
  async function signOut() {
    const s = await session();
    if (s) await api()?.logout(s);
    (await cookies()).delete(cookie);
  }

  /** A path on this site, or "/" for anything else. */
  const safeNext = (next: string | null | undefined) => sitePath(next, origin);

  /** Whether the accounts service answers. Nobody who only came to read is sent there while it doesn't. */
  async function reachable(): Promise<boolean> {
    try {
      const service = api();
      if (!service || !client().id) return false;
      await service.hasUser("");
      return true;
    } catch {
      return false;
    }
  }

  /** The end of a silent sign-in for someone who isn't signed in to Holocaust IO. */
  function notSignedIn(next: string) {
    const back = new URL(next, origin);
    back.searchParams.set("checked", "1");
    return redirect(back);
  }

  /**
   * ?next=/path returns there afterwards. ?new=1 opens "Create an account" rather than "Sign in".
   * A guest takes their history along into the account.
   * ?silent=1 signs in someone who is already signed in to Holocaust IO and shows nobody a page.
   * Anyone else comes straight back to `next` with checked=1 added: a page that starts this by
   * itself must not start it again when it sees that.
   */
  async function login(request: Request) {
    const asked = new URL(request.url).searchParams, create = asked.has("new"), silent = asked.has("silent");
    const step: Step = { state: (silent ? SILENT : "") + random(), nonce: random(), verifier: random(), next: safeNext(asked.get("next")), silent };
    if (silent && (await user())) return redirect(new URL(step.next, origin));
    if (silent && !(await reachable())) return notSignedIn(step.next);
    (await cookies()).set(STEP_COOKIE, await sign("sign-in", step, STEP_SECONDS), stepCookie(STEP_SECONDS));
    const challenge = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(step.verifier));
    const url = new URL("/api/auth/oauth2/authorize", server());
    url.search = new URLSearchParams({
      response_type: "code", client_id: client().id, redirect_uri: callback, scope: "openid profile email",
      state: step.state, nonce: step.nonce, code_challenge: base64url(new Uint8Array(challenge)), code_challenge_method: "S256",
    }).toString();
    if (silent) {
      url.searchParams.set("prompt", "none");
      return redirect(url);
    }
    const s = await session();
    if (create) url.searchParams.set("prompt", "create");
    if (!s) return redirect(url);
    // For a guest, the accounts site must ask even though it will know them. For others this gives null.
    const asGuest = new URL(url);
    if (!create) asGuest.searchParams.set("prompt", "login");
    return redirect((await api()?.upgradeUrl(s, asGuest.href)) ?? url);
  }

  /**
   * Trades the one-time code for the session. The ID token comes straight from the accounts server
   * over TLS in exchange for our secret, so its signature needs no second check (OpenID Connect
   * Core 3.1.3.7). The session is then confirmed over the binding.
   */
  async function exchange(code: string, step: Step): Promise<AccountSession | null> {
    const { id, secret } = client();
    const response = await fetch(new URL("/api/auth/oauth2/token", server()), {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded", authorization: `Basic ${btoa(`${encodeURIComponent(id)}:${encodeURIComponent(secret)}`)}` },
      body: new URLSearchParams({ grant_type: "authorization_code", code, redirect_uri: callback, code_verifier: step.verifier }),
    });
    if (!response.ok) {
      console.error("accounts: code exchange failed", response.status);
      return null;
    }
    const token = ((await response.json()) as { id_token?: string }).id_token?.split(".")[1];
    if (!token) return null;
    const claims = JSON.parse(new TextDecoder().decode(fromBase64url(token))) as Record<string, unknown>;
    if (claims.aud !== id || claims.nonce !== step.nonce || typeof claims.exp !== "number" || claims.exp < Date.now() / 1000) return null;
    return typeof claims.sid === "string" && typeof claims.sub === "string" ? { sid: claims.sid, sub: claims.sub } : null;
  }

  async function finish(request: Request) {
    const store = await cookies(), params = new URL(request.url).searchParams, code = params.get("code");
    const step = await unsign<Step>("sign-in", store.get(STEP_COOKIE)?.value);
    store.set(STEP_COOKIE, "", stepCookie(0));
    const s = step && code && params.get("state") === step.state ? await exchange(code, step) : null;
    const account = s && (await api()?.session(s));
    if (!step || !s || !account) {
      if (step ? step.silent : params.get("state")?.startsWith(SILENT)) return notSignedIn(step?.next ?? errorPage);
      const back = new URL(errorPage, origin);
      back.searchParams.set("error", "sign-in");
      if (step) back.searchParams.set("next", step.next);
      return redirect(back);
    }
    await onSignIn?.(s, account);
    await start(s);
    return redirect(new URL(step.next, origin));
  }

  /** For app/api/auth/[...accounts]/route.ts: GET login, callback, session. POST logout. */
  const handlers = {
    async GET(request: Request, { params }: RouteContext) {
      switch ((await params).accounts.join("/")) {
        case "login": return login(request);
        case "callback": return finish(request);
        case "session": return json({ user: await user() });
        default: return json({ error: "Not found" }, 404);
      }
    },
    async POST(_request: Request, { params }: RouteContext) {
      if ((await params).accounts.join("/") !== "logout") return json({ error: "Not found" }, 404);
      await signOut();
      return json({ ok: true });
    },
  };

  return { api, session, user, start, signOut, safeNext, handlers };
}
