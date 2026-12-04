#!/usr/bin/env node
/**
 * Reading paths across the trial, kehilot's way: a derived guide over the
 * built graph, never a change to it.
 *
 *   node --import ./pipeline/lib/openai-meter.mjs pipeline/paths.mjs
 *
 * A deterministic selection sends one call a bounded set of records: every
 * testimony card, the best-dated events of each testimony, and the entities most
 * witnesses spoke of. gpt-6-luna (reasoning high) returns themed paths and a
 * timeline that may cite only those record ids. Unknown ids are rejected; each
 * step is then hydrated with its records' titles, quotes and turn references,
 * so a path step links to the exact line of testimony.
 *
 * Writes pipeline/work/public/reading-paths.json and paths-run.json.
 */
import fs from "node:fs";
import path from "node:path";

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const PUB = path.join(ROOT, "pipeline/work/public");
const read = (p) => JSON.parse(fs.readFileSync(p, "utf8"));
const PROMPT_VERSION = "eichmann-paths-v1";
const MODEL = { model: "gpt-6-luna", tier: "default", effort: "high" };

const THEMES = ["PERSECUTION_AND_LAW", "GHETTOS_AND_JUDENRAT", "SHOOTINGS_IN_THE_EAST", "DEPORTATIONS", "CAMPS_AND_EXTERMINATION",
  "RESISTANCE_AND_UPRISING", "RESCUE_AND_NEGOTIATION", "EICHMANNS_OFFICE", "HUNGARY_1944", "THE_ACCUSED_TESTIFIES", "AFTER_THE_WAR"];
const SCHEMA = {
  type: "object", additionalProperties: false, required: ["overview", "paths", "timeline"],
  properties: {
    overview: { type: "object", additionalProperties: false, required: ["title", "summary"], properties: { title: { type: "string" }, summary: { type: "string" } } },
    paths: { type: "array", items: { type: "object", additionalProperties: false, required: ["id", "theme", "title", "description", "question", "steps"], properties: {
      id: { type: "string" }, theme: { type: "string", enum: THEMES }, title: { type: "string" }, description: { type: "string" }, question: { type: "string" },
      steps: { type: "array", items: { type: "object", additionalProperties: false, required: ["title", "summary", "recordIds"], properties: {
        title: { type: "string" }, summary: { type: "string" }, recordIds: { type: "array", items: { type: "string" } } } } } } } },
    timeline: { type: "array", items: { type: "object", additionalProperties: false, required: ["periodStart", "periodEnd", "dateLabel", "title", "summary", "recordIds"], properties: {
      periodStart: { type: "string" }, periodEnd: { type: "string" }, dateLabel: { type: "string" }, title: { type: "string" }, summary: { type: "string" }, recordIds: { type: "array", items: { type: "string" } } } } }
  }
};
const INSTRUCTIONS = [
  "You write the reading guide for a public archive of the 1961 Eichmann trial in Jerusalem: 110 testimonies (prosecution witnesses and the Accused's own testimony), each read from the court transcript, with the people, places, organisations and events the witnesses named.",
  "You receive a bounded list of records: testimonies (witness:...), events told in testimony (event:...), and entities (entity:...). Cite only these record ids, copied exactly.",
  "paths: 6 to 10 themed routes a reader can follow through the testimonies, each 4 to 8 steps in a meaningful order (chronological or geographical), each step citing 1 to 4 records. Every path should lead the reader to several witnesses, and to what they said, not to summaries of history.",
  "question: the question the path helps a reader answer. description: one or two sentences.",
  "timeline: 12 to 30 entries from the 1930s to the trial, each anchored in testimony records; ISO dates (1942, 1942-07) in periodStart/periodEnd.",
  "Write plainly, in the past tense, without adjectives of your own or moral commentary; the testimony speaks for itself. Do not state facts the records do not support. Never invent a record id."
].join("\n");

function select() {
  const index = read(path.join(PUB, "index.json"));
  const recs = [];
  for (const w of index.witnesses) recs.push({ id: `witness:${w.id}`, kind: "testimony", title: w.nameEn, role: w.roleInTrial, sessions: `${w.sessions[0]}-${w.sessions.at(-1)}`, summary: (w.summaryEn || "").slice(0, 420), topics: w.topics });
  for (const w of index.witnesses) {
    const t = read(path.join(PUB, "testimonies", `${w.id}.json`));
    const evs = t.events.filter((e) => e.evidence && e.dateStart && e.confidence !== "LOW")
      .sort((a, b) => (b.participants.length + (b.placeName ? 1 : 0)) - (a.participants.length + (a.placeName ? 1 : 0))).slice(0, w.id === "adolf-eichmann" ? 12 : 4);
    for (const e of evs) recs.push({ id: `event:${e.id}`, kind: "event", witness: w.nameEn, type: e.type, title: e.titleEn, date: e.dateStart, place: e.placeName || "", summary: (e.summaryEn || "").slice(0, 200) });
  }
  for (const e of index.entities.filter((e) => e.witnesses >= 3).slice(0, 160)) recs.push({ id: `entity:${e.id}`, kind: e.group.toLowerCase(), title: e.nameEn, witnesses: e.witnesses, summary: (e.summary || "").slice(0, 160) });
  return recs;
}

function hydrate(ids, byId) {
  return ids.filter((id) => byId.has(id)).map((id) => {
    const [kind, key] = [id.split(":")[0], id.slice(id.indexOf(":") + 1)];
    if (kind === "witness") {
      const t = read(path.join(PUB, "testimonies", `${key}.json`));
      const m = t.card.keyMoments?.find((k) => k.at);
      return { id, kind, title: t.nameEn, href: `testimony/${key}`, quote: m?.evidenceQuote || "", at: m?.at || null };
    }
    if (kind === "event") {
      const w = key.replace(/^ev-/, "").replace(/-\d+$/, "");
      const t = read(path.join(PUB, "testimonies", `${w}.json`));
      const e = t.events.find((x) => x.id === key);
      return { id, kind, title: e.titleEn, witness: t.nameEn, href: `testimony/${w}#s${e.evidence.s}-t${e.evidence.t}`, quote: e.evidence.q, at: e.evidence };
    }
    const r = read(path.join(PUB, "records", `${key}.json`));
    return { id, kind, title: r.nameEn, href: `entity/${key}`, quote: r.evidence[0]?.q || "", at: r.evidence[0] || null };
  });
}

async function main() {
  const recs = select();
  const byId = new Map(recs.map((r) => [r.id, r]));
  const body = { model: MODEL.model, service_tier: MODEL.tier, store: false, reasoning: { effort: MODEL.effort }, max_output_tokens: 40000,
    prompt_cache_key: `eichmann:${PROMPT_VERSION}`, instructions: INSTRUCTIONS, input: JSON.stringify({ records: recs }),
    text: { verbosity: "low", format: { type: "json_schema", name: "reading_paths", strict: true, schema: SCHEMA } } };
  const t0 = Date.now();
  const res = await fetch("https://api.openai.com/v1/responses", { method: "POST", headers: { authorization: `Bearer ${process.env.OPENAI_API_KEY || "sk-proxy"}`, "content-type": "application/json" }, body: JSON.stringify(body), signal: AbortSignal.timeout(900_000) });
  if (!res.ok) throw new Error(`OpenAI ${res.status}: ${(await res.text()).slice(0, 400)}`);
  const data = await res.json();
  const out = JSON.parse(data.output_text || data.output.flatMap((o) => o.content || []).map((c) => c.text || "").join(""));
  const unknown = [...out.paths.flatMap((p) => p.steps.flatMap((s) => s.recordIds)), ...out.timeline.flatMap((t) => t.recordIds)].filter((id) => !byId.has(id));
  const paths = out.paths.map((p) => ({ ...p, steps: p.steps.map((s) => ({ ...s, records: hydrate(s.recordIds, byId) })).filter((s) => s.records.length) }));
  const timeline = out.timeline.map((t) => ({ ...t, records: hydrate(t.recordIds, byId) })).filter((t) => t.records.length);
  fs.writeFileSync(path.join(PUB, "reading-paths.json"), JSON.stringify({ promptVersion: PROMPT_VERSION, model: data.model, overview: out.overview, paths, timeline,
    note: "Machine-generated reading guide over machine-extracted testimony; every step links to the transcript line it rests on." }, null, 1));
  fs.writeFileSync(path.join(PUB, "paths-run.json"), JSON.stringify({ model: data.model, usage: data.usage, seconds: (Date.now() - t0) / 1000, records: recs.length, unknownIdsRejected: unknown }, null, 1));
  console.error(`${paths.length} paths, ${timeline.length} timeline entries from ${recs.length} records; ${unknown.length} unknown ids rejected`);
}
main().catch((e) => { console.error(e.stack || e.message); process.exit(1); });
