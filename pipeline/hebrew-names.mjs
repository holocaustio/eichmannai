#!/usr/bin/env node
/**
 * Hebrew spellings, taken from the Hebrew protocol itself: for each entity whose
 * name the reader could not find in the aligned Hebrew line, gpt-6-luna is shown
 * the English line (name marked) and the Hebrew line, and copies the Hebrew words
 * that name it. A spelling is kept only if it occurs in that Hebrew line exactly.
 *
 *   node --import ./pipeline/lib/openai-meter.mjs pipeline/hebrew-names.mjs
 *
 * Reads pipeline/work/public/testimonies/*.json; writes pipeline/work/hebrew-spellings.json
 * {entityId: [spelling, ...]} which build-graph uses next to nameHe.
 */
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const W = path.join(ROOT, "pipeline/work");
const PUB = path.join(W, "public");
const PROMPT_VERSION = "eichmann-hebrew-v1";
const MODEL = { model: "gpt-6-luna", tier: "default", effort: "low" };
const BATCH = 25;

const SCHEMA = { type: "object", additionalProperties: false, required: ["results"], properties: { results: { type: "array", items: {
  type: "object", additionalProperties: false, required: ["n", "hebrew"], properties: { n: { type: "integer" }, hebrew: { type: "string" } } } } } };
const INSTRUCTIONS = [
  "The Eichmann trial protocol exists in English and Hebrew. For each item you get an English line with a name in [[double brackets]] and the matching Hebrew line.",
  "Copy, character for character, the Hebrew words in the Hebrew line that name the same person, place, organisation or document. Copy the name only, without a prefix letter glued to it (ו ה ב ל מ ש כ) and without surrounding words. Keep Latin letters if the Hebrew line spells it in Latin letters.",
  "If the Hebrew line does not name it (a pronoun, a different wording, or the line is about something else), return an empty string. Never translate or transliterate yourself: copy only what is there."
].join("\n");

async function call(input) {
  const key = crypto.createHash("sha256").update(PROMPT_VERSION + MODEL.model + input).digest("hex").slice(0, 32);
  const f = path.join(W, "hebrew-cache", `${key}.json`);
  if (fs.existsSync(f)) return JSON.parse(fs.readFileSync(f, "utf8"));
  const body = { model: MODEL.model, service_tier: MODEL.tier, store: false, reasoning: { effort: MODEL.effort }, max_output_tokens: 6000,
    prompt_cache_key: `eichmann:${PROMPT_VERSION}`, instructions: INSTRUCTIONS, input,
    text: { verbosity: "low", format: { type: "json_schema", name: "hebrew_spellings", strict: true, schema: SCHEMA } } };
  let last;
  for (let attempt = 0; attempt < 5; attempt++) {
    try {
      const res = await fetch("https://api.openai.com/v1/responses", { method: "POST", headers: { authorization: `Bearer ${process.env.OPENAI_API_KEY || "sk-proxy"}`, "content-type": "application/json" }, body: JSON.stringify(body), signal: AbortSignal.timeout(300_000) });
      if (!res.ok) { last = new Error(`OpenAI ${res.status}: ${(await res.text()).slice(0, 300)}`); if (![408, 409, 429, 500, 502, 503, 504].includes(res.status)) break; }
      else {
        const data = await res.json();
        const out = JSON.parse(data.output_text || data.output.flatMap((o) => o.content || []).map((c) => c.text || "").join(""));
        fs.mkdirSync(path.dirname(f), { recursive: true });
        fs.writeFileSync(f, JSON.stringify(out));
        return out;
      }
    } catch (e) { last = e; if (/budget/i.test(e.message)) break; }
    await new Promise((r) => setTimeout(r, 2000 * 2 ** attempt));
  }
  throw last;
}

const win = (s, at, n) => { const a = Math.max(0, at - n), b = Math.min(s.length, at + n); return (a ? "…" : "") + s.slice(a, b) + (b < s.length ? "…" : ""); };

async function main() {
  const pairs = new Map(); // entity -> [{en, he}]
  for (const f of fs.readdirSync(path.join(PUB, "testimonies"))) {
    const t = JSON.parse(fs.readFileSync(path.join(PUB, "testimonies", f), "utf8"));
    for (const r of t.rows) {
      if (!r.en || !r.he) continue;
      const placed = new Set(r.he.marks.map((m) => m[2]));
      for (const [a, b, id] of r.en.marks) {
        if (id.startsWith("local:") || placed.has(id)) continue;
        const list = pairs.get(id) || [];
        if (list.length >= 2) continue;
        const en = r.en.text, he = r.he.text;
        const rel = Math.round((a / Math.max(en.length, 1)) * he.length);
        const enShown = en.slice(0, a) + "[[" + en.slice(a, b) + "]]" + en.slice(b);
        list.push({ en: win(enShown, a, 350), he: he.length > 1000 ? win(he, rel, 500) : he, heFull: he });
        pairs.set(id, list);
      }
    }
  }
  const items = [...pairs.entries()].flatMap(([id, ps]) => ps.map((p) => ({ id, ...p })));
  const jobs = [];
  for (let k = 0; k < items.length; k += BATCH) jobs.push(items.slice(k, k + BATCH));
  const found = {};
  let next = 0, kept = 0, rejected = 0, empty = 0;
  await Promise.all(Array.from({ length: 24 }, async () => {
    while (next < jobs.length) {
      const j = jobs[next++];
      const input = j.map((x, n) => `### ${n}\nEN: ${x.en}\nHE: ${x.he}`).join("\n\n");
      try {
        const r = await call(input);
        for (const x of r.results) {
          const it = j[x.n];
          const h = (x.hebrew || "").trim();
          if (!it) continue;
          if (!h) { empty++; continue; }
          if (h.length < 2 || !it.heFull.includes(h)) { rejected++; continue; }
          (found[it.id] ||= []).includes(h) || found[it.id].push(h);
          kept++;
        }
      } catch (e) { console.error(`batch failed: ${e.message}`); }
    }
  }));
  fs.writeFileSync(path.join(W, "hebrew-spellings.json"), JSON.stringify(found, null, 0));
  console.error(`${pairs.size} entities, ${items.length} line pairs, ${jobs.length} batches: ${kept} spellings kept, ${rejected} not in the line, ${empty} not named; ${Object.keys(found).length} entities gained a spelling`);
}
main().catch((e) => { console.error(e.stack || e.message); process.exit(1); });
