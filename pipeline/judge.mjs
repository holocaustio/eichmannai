#!/usr/bin/env node
/**
 * Precision check, new graph and production's: gpt-5.6-terra (flex, reasoning
 * medium) reads each sampled claim with the transcript passage it rests on.
 *
 *   node --import ./pipeline/lib/openai-meter.mjs pipeline/judge.mjs
 *
 * Items come from eval_graph.py (work/judge/items.json): new facts, mentions and
 * events with their quoted turn and the turn before it; production's links with
 * up to three testimony passages that name both ends. A production link with no
 * such passage is counted as unsupported by testimony without a call.
 * Writes work/judge/results.json and prints the tallies.
 */
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const DIR = path.join(ROOT, "pipeline/work/judge");
const PROMPT_VERSION = "eichmann-judge-v1";
const MODEL = { model: "gpt-5.6-terra", tier: "flex", effort: "medium" };

const SCHEMA = { type: "object", additionalProperties: false, required: ["verdict", "reason"], properties: {
  verdict: { type: "string", enum: ["SUPPORTED", "PARTLY", "NOT_SUPPORTED", "CONTRADICTED"] }, reason: { type: "string" } } };
const INSTRUCTIONS = [
  "You check claims made by a knowledge graph of the 1961 Eichmann trial against the court transcript.",
  "You get a claim and the transcript passage(s) it should rest on; the line marked >> is the cited turn, the line before it is context (usually the question it answers).",
  "Judge only from the passage, not from your own knowledge of history. A witness's affirmative answer to a leading question supports what the question states.",
  "SUPPORTED: the passage states it. PARTLY: the core is stated but a detail (date, place, role, direction of the relation, who is who) is wrong or not in the passage. NOT_SUPPORTED: the passage does not state it. CONTRADICTED: the passage says otherwise.",
  "For a mention: SUPPORTED if the marked words do refer to that entity in this context; NOT_SUPPORTED if they refer to someone or something else (a different person of the same surname, a different place) or the words are not a name of that kind.",
  "reason: one short sentence."
].join("\n");

const cachePath = path.join(DIR, "cache");
fs.mkdirSync(cachePath, { recursive: true });
async function call(input) {
  const key = crypto.createHash("sha256").update(PROMPT_VERSION + MODEL.model + input).digest("hex").slice(0, 32);
  const f = path.join(cachePath, `${key}.json`);
  if (fs.existsSync(f)) return JSON.parse(fs.readFileSync(f, "utf8"));
  const body = { model: MODEL.model, service_tier: MODEL.tier, store: false, reasoning: { effort: MODEL.effort }, max_output_tokens: 4000,
    prompt_cache_key: `eichmann:${PROMPT_VERSION}`, instructions: INSTRUCTIONS, input,
    text: { verbosity: "low", format: { type: "json_schema", name: "verdict", strict: true, schema: SCHEMA } } };
  for (let attempt = 0; ; attempt++) {
    try {
      const res = await fetch("https://api.openai.com/v1/responses", { method: "POST", headers: { authorization: `Bearer ${process.env.OPENAI_API_KEY || "sk-proxy"}`, "content-type": "application/json" }, body: JSON.stringify(body), signal: AbortSignal.timeout(600_000) });
      if (!res.ok) throw new Error(`OpenAI ${res.status}: ${(await res.text()).slice(0, 300)}`);
      const data = await res.json();
      const out = JSON.parse(data.output_text || data.output.flatMap((o) => o.content || []).map((c) => c.text || "").join(""));
      fs.writeFileSync(f, JSON.stringify(out));
      return out;
    } catch (e) {
      if (attempt >= 4 || /budget/i.test(e.message)) throw e;
      await new Promise((r) => setTimeout(r, 2000 * 2 ** attempt));
    }
  }
}

async function main() {
  const items = JSON.parse(fs.readFileSync(path.join(DIR, "items.json"), "utf8"));
  const results = new Array(items.length);
  let next = 0;
  await Promise.all(Array.from({ length: 16 }, async () => {
    while (next < items.length) {
      const k = next++;
      const it = items[k];
      if (!it.passage) { results[k] = { ...it, verdict: "NO_PASSAGE", reason: "no testimony passage names both" }; continue; }
      const input = `Kind: ${it.kind === "oldlink" ? "relation" : it.kind}\nClaim: ${it.claim}\n${it.quote ? `Quoted words: "${it.quote}"\n` : ""}Passage:\n${it.passage}`;
      try { results[k] = { ...it, ...(await call(input)) }; } catch (e) { results[k] = { ...it, verdict: "ERROR", reason: e.message }; }
    }
  }));
  fs.writeFileSync(path.join(DIR, "results.json"), JSON.stringify(results, null, 1));
  const tally = {};
  for (const r of results) { tally[r.kind] ??= {}; tally[r.kind][r.verdict] = (tally[r.kind][r.verdict] || 0) + 1; }
  console.log(JSON.stringify(tally, null, 1));
}
main().catch((e) => { console.error(e.stack || e.message); process.exit(1); });
