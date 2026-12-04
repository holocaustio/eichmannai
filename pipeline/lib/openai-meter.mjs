/**
 * OpenAI spend meter and hard stop, loaded into any Node process with
 *
 *   NODE_OPTIONS="--import ./scripts/lib/openai-meter.mjs"
 *
 * It wraps both ways our scripts reach OpenAI (global fetch and node:https), and
 * for every call to api.openai.com:
 *   - before sending: refuses a model that is not in the price table or not in
 *     METER_ALLOW_MODELS, and refuses any call once METER_BUDGET_USD is spent;
 *   - after the reply: prices the reply's own `usage` and `service_tier` from the
 *     official table below and appends one line to METER_LEDGER (JSONL).
 *
 * This is independent of each script's own cost estimate (several scripts price
 * an unknown model at $0, and some stages log nothing). The ledger is shared by
 * every process that points at the same file, so the budget holds across a run.
 *
 * Env:
 *   METER_LEDGER        path to the JSONL ledger (required to activate)
 *   METER_BUDGET_USD    hard stop for the whole ledger (default 0 = no stop)
 *   METER_ALLOW_MODELS  comma list of model ids allowed (default: every priced model)
 *   METER_LABEL         free-text tag written on each line (e.g. the run name)
 *
 * Refused calls throw before any request is sent; nothing is billed for them.
 * Overshoot is bounded by the calls already in flight when the budget is reached.
 */
import fs from "node:fs";
import path from "node:path";
import https from "node:https";

const LEDGER = process.env.METER_LEDGER;

// USD per 1M tokens: [input, cached input, output]; long = input > 272K tokens.
// Source: https://developers.openai.com/api/docs/pricing, read 2026-12-02.
export const PRICES = {
  standard: {
    "gpt-6.2-astra": { s: [8, 0.4, 40], l: [16, 0.8, 60] },
    "gpt-6.2-sol": { s: [2, 0.1, 10], l: [4, 0.2, 15] },
    "gpt-6-astra": { s: [10, 1, 50], l: [20, 2, 75] },
    "gpt-6.1-sol": { s: [2, 0.1, 10], l: [4, 0.2, 15] },
    "gpt-6.1-terra": { s: [1, 0.05, 5], l: [2, 0.1, 7.5] },
    "gpt-6-luna": { s: [0.1, 0.01, 0.5], l: [0.2, 0.02, 0.75] },
    "gpt-6-sol": { s: [2, 0.2, 10], l: [4, 0.4, 15] },
    "gpt-5.6-sol": { s: [5, 0.5, 30], l: [10, 1, 45] },
    "gpt-5.6-terra": { s: [2, 0.2, 12], l: [4, 0.4, 18] },
    "gpt-5.6-luna": { s: [0.2, 0.02, 1.2], l: [0.4, 0.04, 1.8] },
    "text-embedding-3-small": { s: [0.02, 0, 0], l: [0.02, 0, 0] },
    "text-embedding-3-large": { s: [0.13, 0, 0], l: [0.13, 0, 0] }
  },
  flex: {
    "gpt-6-astra": { s: [5, 0.5, 25], l: [10, 1, 37.5] },
    "gpt-6.1-sol": { s: [1, 0.05, 5], l: [2, 0.1, 7.5] },
    "gpt-6.1-terra": { s: [0.5, 0.025, 2.5], l: [1, 0.05, 3.75] },
    "gpt-6-luna": { s: [0.05, 0.005, 0.25], l: [0.1, 0.01, 0.375] },
    "gpt-6-sol": { s: [1, 0.1, 5], l: [2, 0.2, 7.5] },
    "gpt-5.6-sol": { s: [2.5, 0.25, 15], l: [5, 0.5, 22.5] },
    "gpt-5.6-terra": { s: [1, 0.1, 6], l: [2, 0.2, 9] },
    "gpt-5.6-luna": { s: [0.1, 0.01, 0.6], l: [0.2, 0.02, 0.9] }
  }
};
const KNOWN = Object.keys(PRICES.standard);

/** Resolve a model id (possibly a dated snapshot) to a priced base id, or null. */
export function baseModel(model) {
  const m = String(model || "");
  return KNOWN.filter((k) => m === k || m.startsWith(`${k}-`)).sort((a, b) => b.length - a.length)[0] || null;
}

/** Price one reply. Unknown tier is charged at standard (the higher price). */
export function priceUsage({ model, tier, usage, embedding }) {
  const base = baseModel(model);
  if (!base || !usage) return null;
  const table = (tier === "flex" && PRICES.flex[base]) || PRICES.standard[base];
  if (embedding) {
    const tokens = usage.prompt_tokens ?? usage.total_tokens ?? 0;
    return { input: tokens, cached: 0, output: 0, reasoning: 0, usd: (tokens * table.s[0]) / 1e6 };
  }
  const input = usage.input_tokens ?? usage.prompt_tokens ?? 0;
  const cached = usage.input_tokens_details?.cached_tokens ?? usage.prompt_tokens_details?.cached_tokens ?? 0;
  const output = usage.output_tokens ?? usage.completion_tokens ?? 0;
  const reasoning = usage.output_tokens_details?.reasoning_tokens ?? 0;
  const [pi, pc, po] = input > 272_000 ? table.l : table.s;
  return { input, cached, output, reasoning, usd: ((input - cached) * pi + cached * pc + output * po) / 1e6 };
}

export function readLedger(file = LEDGER) {
  if (!file || !fs.existsSync(file)) return [];
  return fs.readFileSync(file, "utf8").split("\n").filter(Boolean).map((l) => JSON.parse(l));
}

let spentCache = { size: -1, usd: 0 };
function spentUsd() {
  if (!fs.existsSync(LEDGER)) return 0;
  const size = fs.statSync(LEDGER).size;
  if (size !== spentCache.size) spentCache = { size, usd: readLedger().reduce((a, r) => a + (r.usd || 0), 0) };
  return spentCache.usd;
}

const budget = Number(process.env.METER_BUDGET_USD || 0);
const allow = (process.env.METER_ALLOW_MODELS || "").split(",").map((s) => s.trim()).filter(Boolean);
const script = path.basename(process.argv[1] || "node");

function gate(body, url) {
  const model = body?.model;
  const base = baseModel(model);
  if (!base) throw new Error(`[openai-meter] refused: model "${model}" has no known price (${url})`);
  if (allow.length && !allow.includes(base)) throw new Error(`[openai-meter] refused: model "${base}" is not in METER_ALLOW_MODELS`);
  if (budget > 0 && spentUsd() >= budget) throw new Error(`[openai-meter] refused: budget $${budget} reached ($${spentUsd().toFixed(4)} spent)`);
}

function record({ url, body, status, text }) {
  const embedding = /\/embeddings\b/.test(url);
  let reply = null;
  const ct = text.trimStart();
  if (ct.startsWith("{")) {
    try { reply = JSON.parse(text); } catch { /* not JSON */ }
  } else if (/^(event|data):/m.test(text)) {
    // Server-sent events: the final event carries the full response with usage.
    for (const line of text.split("\n")) {
      if (!line.startsWith("data:")) continue;
      try { const ev = JSON.parse(line.slice(5)); if (ev?.response?.usage) reply = ev.response; } catch { /* partial */ }
    }
  }
  const model = reply?.model || body?.model;
  const tier = reply?.service_tier || body?.service_tier || "default";
  const priced = status >= 200 && status < 300 ? priceUsage({ model, tier, usage: reply?.usage, embedding }) : null;
  const line = {
    at: new Date().toISOString(), label: process.env.METER_LABEL || null, script, endpoint: url.replace(/^https:\/\/api\.openai\.com/, ""),
    status, model, requestedModel: body?.model ?? null, tier, requestedTier: body?.service_tier ?? null,
    ...(priced || { input: 0, cached: 0, output: 0, reasoning: 0, usd: 0 }),
    unpriced: Boolean(status >= 200 && status < 300 && !priced)
  };
  fs.appendFileSync(LEDGER, `${JSON.stringify(line)}\n`);
}

const isOpenAI = (u) => /^https:\/\/api\.openai\.com\//.test(u);
const parse = (b) => { try { return typeof b === "string" ? JSON.parse(b) : Buffer.isBuffer(b) ? JSON.parse(b.toString("utf8")) : null; } catch { return null; } };

if (LEDGER) {
  fs.mkdirSync(path.dirname(path.resolve(LEDGER)), { recursive: true });

  // ---- fetch
  const realFetch = globalThis.fetch;
  globalThis.fetch = async (input, init = {}) => {
    const url = typeof input === "string" ? input : input?.url || String(input);
    if (!isOpenAI(url) || (init.method || "GET").toUpperCase() !== "POST") return realFetch(input, init);
    const body = parse(init.body);
    gate(body, url);
    const res = await realFetch(input, init);
    res.clone().text().then((text) => record({ url, body, status: res.status, text })).catch(() => {});
    return res;
  };

  // ---- node:https (the request body arrives through write()/end())
  const realRequest = https.request;
  https.request = function meteredRequest(...args) {
    const first = args[0];
    const url = typeof first === "string" ? first : first instanceof URL ? first.href : `https://${first?.hostname || first?.host || ""}${first?.path || ""}`;
    if (!isOpenAI(url)) return realRequest.apply(this, args);
    const cbIndex = args.findIndex((a) => typeof a === "function");
    const userCb = cbIndex >= 0 ? args[cbIndex] : null;
    let body = null;
    const wrappedCb = (res) => {
      const chunks = [];
      res.on("data", (c) => chunks.push(c));
      res.on("end", () => { try { record({ url, body, status: res.statusCode || 0, text: Buffer.concat(chunks).toString("utf8") }); } catch { /* never break the caller */ } });
      if (userCb) userCb(res);
    };
    if (cbIndex >= 0) args[cbIndex] = wrappedCb; else args.push(wrappedCb);
    const req = realRequest.apply(this, args);
    const parts = [];
    const realWrite = req.write.bind(req);
    const realEnd = req.end.bind(req);
    req.write = (chunk, ...rest) => { if (chunk) parts.push(Buffer.from(chunk)); return true; };
    req.end = (chunk, ...rest) => {
      if (chunk && typeof chunk !== "function") parts.push(Buffer.from(chunk));
      const raw = Buffer.concat(parts);
      body = parse(raw);
      try { gate(body, url); } catch (error) { process.nextTick(() => req.destroy(error)); return req; }
      if (raw.length) realWrite(raw);
      return realEnd(...rest.filter((r) => typeof r === "function"));
    };
    return req;
  };
}
