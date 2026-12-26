/**
 * Agent sign-in for a Holocaust IO site. Source: holocaustio/auth, gate/agent-gate.mjs. Don't edit it
 * inside a site: change it there and copy it again.
 *
 * It wraps the site's Worker, in front of every cache. AI agents need to sign in for the MCP server and
 * for all Markdown (.md pages, llms-full.txt). Web pages, APIs and the guides that say how to sign in stay open.
 * It needs the ACCOUNTS binding (see README.md). Without it the locked addresses answer 503, never openly.
 *
 *   const gate = createAgentGate({ name: "Yad Kehilot", mcp: ["/api/mcp"] });
 *   export default { fetch: (request, env, ctx) => gate(request, env, (request, env) => site(request, env, ctx)) };
 *
 * The site finds the agent in env.AGENT: { id, name, kind: "key" | "assistant", userId }. It is only ever set here.
 */
const ACCOUNTS = "https://accounts.holocaustio.org";
const SCOPE = "agent offline_access";
const GUIDES = ["/agents.md", "/auth.md"];
const METADATA = "/.well-known/oauth-protected-resource";
/** Fetchers that some sites answer with Markdown when they accept anything. */
const FETCHERS = /ChatGPT-User|Claude-User|Perplexity-User|MistralAI-User|DuckAssistBot|Gemini-Deep-Research/i;

const CORS = {
  "access-control-allow-origin": "*",
  "access-control-allow-methods": "GET, POST, OPTIONS",
  "access-control-allow-headers": "content-type, accept, authorization, x-api-key, mcp-protocol-version, mcp-session-id, last-event-id",
  "access-control-expose-headers": "www-authenticate, mcp-session-id, mcp-protocol-version",
};

/** The path as the site will read it: decoded, without a trailing slash. */
function pathOf(url) {
  let path = url.pathname;
  try { path = decodeURIComponent(path); } catch {}
  return path.replace(/\/{2,}/g, "/").replace(/(.)\/+$/, "$1");
}

/** Whether the site would answer a normal page address with Markdown. */
function asksForMarkdown(request) {
  const accept = request.headers.get("accept") || "";
  const md = accept.indexOf("text/markdown"), html = accept.indexOf("text/html");
  return md !== -1 || (html === -1 && FETCHERS.test(request.headers.get("user-agent") || ""));
}

/** The tools an MCP request calls, for the daily totals. Never their arguments. */
async function mcpUses(request) {
  if (request.method !== "POST") return [];
  const body = await request.clone().json().catch(() => null);
  return [body].flat().flatMap((m) => {
    if (m?.method === "tools/call") return [String(m.params?.name)];
    if (m?.method === "initialize") return ["connect"];
    return m?.method === "resources/read" ? ["resource"] : [];
  });
}

/**
 * @param {object} site
 * @param {string} site.name     Shown to assistants.
 * @param {string[]} site.mcp    Paths of the MCP server.
 * @param {string[]} [site.guides]  More Markdown files that stay open.
 * @param {(url: URL, path: string) => boolean} [site.markdown]  More addresses that hold Markdown content.
 * @param {(request: Request, env: any) => boolean} [site.partner]  A caller with the site's own key, let through uncounted.
 * @param {boolean} [site.ownMetadata]  The site has its own sign-in at the root metadata address, for its API.
 */
export function createAgentGate({ name, mcp, guides = [], markdown = () => false, partner = () => false, ownMetadata = false }) {
  const open = new Set([...GUIDES, ...guides]);
  const isMarkdown = (url, path) => !open.has(path) && (/\.md$/i.test(path) || /^\/md(\/|$)/.test(path) || /\/llms-full\.txt$/i.test(path) || markdown(url, path));

  function refuse(status, url, resource, isMcp, accounts, problem) {
    const guide = `${accounts}/agents/register`;
    const text = {
      missing: `AI agents need to sign in to read ${name} here. It is free. Assistants sign in through OAuth. Other agents register once at ${guide} and send "Authorization: Bearer <key>". The website itself is open to everyone.`,
      invalid: `This key or token is not valid, or it has expired. Sign in again, or register at ${guide}.`,
      blocked: "This agent was blocked. Write to us: https://holocaustio.org/contact",
      down: "Sign-in for agents is not available right now. Try again in a few minutes.",
    }[problem];
    const headers = { ...CORS, "cache-control": "no-store", "content-type": isMcp ? "application/json" : "text/markdown; charset=utf-8", link: `<${guide}>; rel="help"` };
    if (status === 401) headers["www-authenticate"] = `Bearer resource_metadata="${url.origin}${METADATA}${resource}", scope="${SCOPE}"${problem === "invalid" ? ', error="invalid_token"' : ""}`;
    if (status === 503) headers["retry-after"] = "60";
    const body = isMcp ? JSON.stringify({ jsonrpc: "2.0", id: null, error: { code: -32001, message: text } }) : `# Sign in to read this\n\n${text}\n`;
    return new Response(body, { status, headers });
  }

  return async function gate(request, env, next) {
    const site = { ...env, AGENT: undefined };
    const url = new URL(request.url), path = pathOf(url);
    if (request.method === "OPTIONS") return next(request, site);
    const accounts = env.ACCOUNTS_URL || ACCOUNTS;

    const described = path === METADATA && !ownMetadata ? mcp[0] : mcp.find((m) => path === METADATA + m);
    if (described) {
      return Response.json({
        resource: url.origin + described, resource_name: name, authorization_servers: [`${accounts}/api/auth`],
        scopes_supported: SCOPE.split(" "), bearer_methods_supported: ["header"], resource_documentation: `${accounts}/agents/register`,
      }, { headers: { ...CORS, "cache-control": "public, max-age=3600" } });
    }

    const isMcp = mcp.includes(path), locked = isMcp || isMarkdown(url, path);
    const page = !locked && (request.method === "GET" || request.method === "HEAD") && !open.has(path) && !/^\/(api|oauth|_next|\.well-known)(\/|$)/.test(path) && asksForMarkdown(request);
    if (!locked && !page) return next(request, site);

    // A person's browser on one of our own pages: a Markdown link, or the page's own tools. Browsers set this header themselves.
    if (!isMcp && request.headers.get("sec-fetch-site") === "same-origin") return next(request, site);
    if (partner(request, env)) return next(request, site);

    const credential = /^Bearer\s+(.+)$/i.exec(request.headers.get("authorization") || "")?.[1]?.trim() || request.headers.get("x-api-key")?.trim();
    if (!credential) {
      if (locked) return refuse(401, url, isMcp ? path : mcp[0], isMcp, accounts, "missing");
      // A normal page address stays open: it answers with the web page instead of Markdown.
      const headers = new Headers(request.headers);
      headers.set("accept", "text/html,application/xhtml+xml;q=0.9,*/*;q=0.8");
      const answer = await next(new Request(request, { headers }), site);
      // "There is no such page" holds no content, so an agent gets the site's Markdown version, with its links.
      if (answer.status !== 404) return answer;
      const missing = await next(request, site);
      return missing.status === 404 ? missing : answer;
    }

    let check;
    try {
      check = await env.ACCOUNTS.agent(credential, isMcp ? await mcpUses(request) : ["markdown"]);
    } catch (e) {
      console.error("agent sign-in", e);
      return refuse(503, url, mcp[0], isMcp, accounts, "down");
    }
    if (check.status !== "ok") return refuse(check.status === "blocked" ? 403 : 401, url, isMcp ? path : mcp[0], isMcp, accounts, check.status);

    const answer = await next(request, { ...env, AGENT: check.agent });
    const sealed = new Response(answer.body, answer);
    // Nothing between us and the agent may keep a copy for others.
    sealed.headers.set("cache-control", "private, no-store");
    return sealed;
  };
}
