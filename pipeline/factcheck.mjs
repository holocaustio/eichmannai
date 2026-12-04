#!/usr/bin/env node
/**
 * Fact check: gpt-6-luna reads every published fact with the line it cites and
 * the two turns before it, and keeps it, turns it round, or sets it aside.
 *
 *   node --import ./pipeline/lib/openai-meter.mjs pipeline/factcheck.mjs
 *
 * Reads pipeline/work/public/testimonies/*.json (as build-graph wrote them).
 * Writes pipeline/work/factcheck.json: { "<fact key>": {verdict, reason} }, which
 * build-graph applies on its next run:
 *   SUPPORTED     kept
 *   REVERSED      kept with subject and object swapped (the line says Y ordered X, not X ordered Y)
 *   NOT_STATED    set aside: the lines do not say it
 *   CONTRADICTED  set aside: the lines say otherwise (an attempt that failed, a denial)
 * Precision first: anything not clearly stated is set aside.
 */
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const W = path.join(ROOT, "pipeline/work");
const PUB = path.join(W, "public");
const PROMPT_VERSION = "eichmann-factcheck-v3";
const MODEL = { model: "gpt-6-luna", tier: "default", effort: "medium" };
const BATCH = 20;

export const factKey = (w, f) => [w, f.evidence?.s, f.evidence?.t, f.evidence?.a, f.subjectName, f.predicate, f.objectName].join("|");

const SCHEMA = { type: "object", additionalProperties: false, required: ["results"], properties: { results: { type: "array", items: {
  type: "object", additionalProperties: false, required: ["n", "verdict", "reason"], properties: {
    n: { type: "integer" }, verdict: { type: "string", enum: ["SUPPORTED", "REVERSED", "NOT_STATED", "CONTRADICTED"] }, reason: { type: "string" } } } } } };
const INSTRUCTIONS = [
  "You check facts extracted from witness testimony at the 1961 Eichmann trial. Each fact is SUBJECT — PREDICATE — OBJECT and comes with the transcript line it cites (marked >>) and the turns before it.",
  "Judge as a careful reader of these lines would. A witness's 'yes' or 'that is correct' to a leading question affirms what the question states. 'I' and 'we' in an answer are the witness, named in the header; 'he', 'she' refer to the person the lines are speaking about.",
  "Predicates are coarse categories, not exact wording: MIGRATED_TO = went, moved, travelled, fled or emigrated to; MEMBER_OF = belonged to, was in, worked within, served in; WORKED_AT = worked at or for, was employed by, held a post in; RESCUED = saved, hid, helped someone survive or escape; LIVED_AT = lived, stayed, was living in; PARTICIPATED_IN = took part in; WITNESSED = saw, was present at; MENTIONED_IN = X is named in document Y; AUTHORED_BY = X was written, signed or issued by Y; LED_BY = X was headed or led by Y.",
  "SUPPORTED: the lines say it, in substance, or a reader would take it from them directly.",
  "REVERSED: only for a relation with a direction (ORDERED, COMMANDED, LED_BY, AUTHORED_BY, PARENT_OF, CHILD_OF, SUBORDINATE_TO, RESCUED, MET is not directional), and only when the lines clearly say it the other way round.",
  "NOT_STATED: the lines are about something else, or say it of a different person or place, or the quote does not appear, or the fact needs knowledge from outside these lines.",
  "CONTRADICTED: the lines say otherwise (an attempt that failed, a denial, 'I was not present').",
  "Return one result per fact, with its n. reason: a few words."
].join("\n");

async function call(input) {
  const key = crypto.createHash("sha256").update(PROMPT_VERSION + MODEL.model + input).digest("hex").slice(0, 32);
  const f = path.join(W, "factcheck-cache", `${key}.json`);
  if (fs.existsSync(f)) return JSON.parse(fs.readFileSync(f, "utf8"));
  const body = { model: MODEL.model, service_tier: MODEL.tier, store: false, reasoning: { effort: MODEL.effort }, max_output_tokens: 8000,
    prompt_cache_key: `eichmann:${PROMPT_VERSION}`, instructions: INSTRUCTIONS, input,
    text: { verbosity: "low", format: { type: "json_schema", name: "fact_check", strict: true, schema: SCHEMA } } };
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

async function main() {
  const only = process.argv.includes("--judged") ? new Set(JSON.parse(fs.readFileSync(path.join(W, "judge/results.json"), "utf8")).filter((r) => r.kind === "fact").map((r) => r.id)) : null;
  const jobs = [];
  for (const f of fs.readdirSync(path.join(PUB, "testimonies"))) {
    const t = JSON.parse(fs.readFileSync(path.join(PUB, "testimonies", f), "utf8"));
    const seq = t.rows.filter((r) => r.en).map((r) => r.en);
    const at = new Map(seq.map((x, k) => [`${x.s}#${x.i}`, k]));
    const items = [];
    for (const fact of t.facts) {
      const k = at.get(`${fact.evidence?.s}#${fact.evidence?.t}`);
      if (k === undefined) continue;
      const tail = (s) => (s.length > 700 ? "…" + s.slice(-700) : s);
      const cited = seq[k].text, qa = fact.evidence.a ?? 0, qb = fact.evidence.b ?? qa;
      const from = Math.max(0, qa - 900), to = Math.min(cited.length, qb + 400);
      const window = (from > 0 ? "…" : "") + cited.slice(from, to) + (to < cited.length ? "…" : "");
      const lines = seq.slice(Math.max(0, k - 2), k).map((x) => `${x.sp}: ${tail(x.text)}`).concat(`>> ${seq[k].sp}: ${window}`);
      if (only && !only.has(`${t.witnessId}:${fact.evidence.s}:${fact.evidence.t}:${fact.predicate}`)) continue;
      items.push({ key: factKey(t.witnessId, fact), text: `${fact.subjectName} — ${fact.predicate} — ${fact.objectName}\nQuoted: "${fact.evidence.q}"\n${lines.join("\n")}` });
    }
    for (let b = 0; b < items.length; b += BATCH) jobs.push({ witness: t.nameEn, items: items.slice(b, b + BATCH) });
  }
  const outFile = path.join(W, only ? "factcheck-judged.json" : "factcheck.json");
  const out = fs.existsSync(outFile) ? JSON.parse(fs.readFileSync(outFile, "utf8")) : {};
  let next = 0, done = 0, failed = 0;
  await Promise.all(Array.from({ length: 24 }, async () => {
    while (next < jobs.length) {
      const j = jobs[next++];
      const input = `Witness: ${j.witness}\n\n` + j.items.map((x, n) => `### Fact ${n}\n${x.text}`).join("\n\n");
      try {
        const r = await call(input);
        for (const x of r.results) if (j.items[x.n]) out[j.items[x.n].key] = { verdict: x.verdict, reason: x.reason };
      } catch (e) { failed++; console.error(`batch failed (${j.witness}): ${e.message}`); }
      if (++done % 50 === 0) console.error(`${done}/${jobs.length} batches`);
    }
  }));
  fs.writeFileSync(outFile, JSON.stringify(out));
  const tally = {};
  for (const v of Object.values(out)) tally[v.verdict] = (tally[v.verdict] || 0) + 1;
  console.error(`${Object.keys(out).length} facts checked in ${jobs.length} batches (${failed} failed): ${JSON.stringify(tally)}`);
}
if (import.meta.url === `file://${process.argv[1]}`) main().catch((e) => { console.error(e.stack || e.message); process.exit(1); });
