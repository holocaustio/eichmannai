#!/usr/bin/env node
/**
 * One entity per real person, place, organisation and document, across all
 * testimonies — kehilot's resolution, precision first.
 *
 *   node --import ./pipeline/lib/openai-meter.mjs pipeline/resolve.mjs [--dry-run 1]
 *
 * 1. Names: every quoted mention gets a name key (kind group + folded English
 *    name). Mentions with the same key are the same entity. Unnamed people
 *    ("her father", "a woman") stay inside their passage and are never merged.
 * 2. Candidates: people are blocked by folded surname (Kowner/Kovner,
 *    Grynszpan/Greenspan); places, organisations and documents by embedding
 *    similarity (text-embedding-3-small, 256 dims, cosine >= 0.90).
 * 3. gpt-6-luna (reasoning low) splits each candidate group into the entities
 *    that are really one, gives each a canonical English name and its Hebrew
 *    spelling as the Israeli protocol would print it. Every decision is kept and
 *    can be reversed by editing resolve/overrides.json.
 * 4. Names in no group get their Hebrew spelling in batches of 150.
 *
 * Writes pipeline/work/resolve/{names.json, candidates.json, decisions.json, entities.json}
 */
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const WORK = path.join(ROOT, "pipeline/work");
const OUT = path.join(WORK, "resolve");
const PROMPT_VERSION = "eichmann-resolve-v1";
const MODEL = { model: "gpt-6-luna", tier: "default", effort: "low" };
const THRESHOLD = 0.9;
const args = Object.fromEntries(process.argv.slice(2).map((a, i, all) => a.startsWith("--") ? [a.slice(2), all[i + 1]] : null).filter(Boolean));
const apiKey = () => process.env.OPENAI_API_KEY || "sk-proxy";
fs.mkdirSync(path.join(OUT, "cache"), { recursive: true });

// ------------------------------------------------------------------ names
const GROUP = {
  PERSON: "PERSON", FAMILY: "FAMILY",
  PLACE: "PLACE", COMMUNITY: "PLACE",
  ORGANIZATION: "ORG", MILITARY_UNIT: "ORG", INSTITUTION: "ORG", BUSINESS: "ORG",
  DOCUMENT: "DOC", EXHIBIT: "DOC", PHOTOGRAPH: "DOC", PUBLICATION: "DOC", WORK: "DOC", OBJECT: "DOC",
  EVENT: "EVENT"
};
const TITLES = /\b(dr|mr|mrs|ms|miss|prof|professor|rabbi|judge|colonel|col|captain|capt|major|general|lieutenant|lt|sergeant|sgt|ss|obersturmbannfuhrer|sturmbannfuhrer|hauptsturmfuhrer|obersturmfuhrer|untersturmfuhrer|standartenfuhrer|oberfuhrer|brigadefuhrer|gruppenfuhrer|obergruppenfuhrer|reichsfuhrer|minister|count|baron|the|herr|frau)\b\.?/g;
export function fold(s) {
  return (s || "").normalize("NFKD").replace(/[̀-ͯ]/g, "").toLowerCase()
    .replace(/ß/g, "ss").replace(/ł/g, "l").replace(/[’'`"“”]/g, "").replace(/[^a-z0-9/ ]+/g, " ")
    .replace(TITLES, " ").replace(/\s+/g, " ").trim();
}
// spelling-variant fold for surnames: the same name in Polish, German, Yiddish, Hebrew transliteration
function soundFold(s) {
  return fold(s).replace(/sch/g, "sh").replace(/sz/g, "sh").replace(/cz/g, "ch").replace(/tz/g, "z").replace(/w/g, "v")
    .replace(/ph/g, "f").replace(/ck/g, "k").replace(/c(?=[aou])/g, "k").replace(/y/g, "i").replace(/ie|ei|ee/g, "i")
    .replace(/oe|ö/g, "o").replace(/ue|ü/g, "u").replace(/ae|ä/g, "e").replace(/h(?![aeiou])/g, "").replace(/(.)\1+/g, "$1")
    .replace(/(man|mann)$/, "man");
}
const UNNAMED = /(\b(unnamed|unknown|anonymous|unidentified)\b|'s\b|’s\b|^(a|an|her|his|my|their|the|one|two|three|several|some|other|another)\b)/i;
function isUnnamed(m) {
  if (!["PERSON", "FAMILY"].includes(m.entityType)) return false;
  const n = (m.displayNameEn || "").trim();
  return UNNAMED.test(n) || !/^[A-ZÀ-ɏ]/.test(n);
}
export function nameKey(m) {
  const g = GROUP[m.entityType] || "OTHER";
  const ex = (m.displayNameEn + " " + (m.originalName || "")).match(/\b([TN])\s*\/\s*(\d+)\b/);
  if (g === "DOC" && ex) return `DOC:exhibit ${ex[1]}/${ex[2]}`;
  return `${g}:${fold(m.displayNameEn)}`;
}

function collect() {
  const names = new Map(); // key -> {key, group, types, display: Counter, count, witnesses, samples}
  for (const f of fs.readdirSync(path.join(WORK, "extract"))) {
    const r = JSON.parse(fs.readFileSync(path.join(WORK, "extract", f), "utf8"));
    for (const p of r.extraction) {
      for (const m of p.mentions) {
        if (!m.at || isUnnamed(m) || m.entityType === "EVENT") continue;
        const key = nameKey(m);
        if (key.endsWith(":")) continue;
        const n = names.get(key) || { key, group: key.split(":")[0], types: {}, display: {}, count: 0, witnesses: new Set(), samples: [] };
        n.types[`${m.entityType}/${m.subtype}`] = (n.types[`${m.entityType}/${m.subtype}`] || 0) + 1;
        n.display[m.displayNameEn] = (n.display[m.displayNameEn] || 0) + 1;
        n.count++; n.witnesses.add(r.witnessId);
        if (n.samples.length < 3 && m.summaryEn) n.samples.push({ witness: r.english, summary: m.summaryEn, quote: m.evidenceQuote.slice(0, 160) });
        names.set(key, n);
      }
    }
  }
  return [...names.values()].map((n) => ({ ...n, witnesses: [...n.witnesses], name: Object.entries(n.display).sort((a, b) => b[1] - a[1])[0][0] }));
}

// ------------------------------------------------------------------ model calls
async function post(endpoint, body) {
  let last;
  for (let attempt = 1; attempt <= 5; attempt++) {
    try {
      const res = await fetch(`https://api.openai.com/v1/${endpoint}`, { method: "POST", headers: { authorization: `Bearer ${apiKey()}`, "content-type": "application/json" }, body: JSON.stringify(body), signal: AbortSignal.timeout(300_000) });
      if (res.ok) return res.json();
      last = new Error(`OpenAI ${res.status}: ${(await res.text()).slice(0, 300)}`);
      if (![408, 409, 429, 500, 502, 503, 504].includes(res.status)) break;
    } catch (e) { last = e; if (/refused/.test(e.message)) break; }
    await new Promise((r) => setTimeout(r, 1500 * 2 ** attempt));
  }
  throw last;
}
function cached(kind, input, fn) {
  const h = crypto.createHash("sha256").update(PROMPT_VERSION + kind + JSON.stringify(input)).digest("hex").slice(0, 20);
  const f = path.join(OUT, "cache", `${kind}-${h}.json`);
  if (fs.existsSync(f)) return Promise.resolve(JSON.parse(fs.readFileSync(f, "utf8")));
  return fn().then((v) => { fs.writeFileSync(f, JSON.stringify(v)); return v; });
}
async function structured(name, instructions, input, schema, maxOut = 8000) {
  const data = await post("responses", { model: MODEL.model, service_tier: MODEL.tier, store: false, reasoning: { effort: MODEL.effort },
    prompt_cache_key: `eichmann:${PROMPT_VERSION}:${name}`, max_output_tokens: maxOut, instructions, input: JSON.stringify(input),
    text: { verbosity: "low", format: { type: "json_schema", name, strict: true, schema } } });
  const text = data.output_text || data.output?.flatMap((o) => o.content || []).map((c) => c.text || "").join("");
  return JSON.parse(text);
}
async function embed(texts) {
  const out = [];
  for (let k = 0; k < texts.length; k += 512) {
    const batch = texts.slice(k, k + 512);
    const v = await cached("emb", batch, async () => (await post("embeddings", { model: "text-embedding-3-small", dimensions: 256, input: batch })).data.map((d) => d.embedding));
    out.push(...v);
  }
  return out.map((e) => { const a = Float32Array.from(e); let n = 0; for (const x of a) n += x * x; n = Math.sqrt(n); return a.map((x) => x / n); });
}
async function mapConcurrent(items, n, fn) {
  const out = new Array(items.length); let next = 0;
  await Promise.all(Array.from({ length: Math.min(n, items.length) }, async () => { while (next < items.length) { const k = next++; out[k] = await fn(items[k], k); } }));
  return out;
}

// ------------------------------------------------------------------ candidates
function unionFind(n) {
  const p = Array.from({ length: n }, (_, i) => i);
  const find = (x) => (p[x] === x ? x : (p[x] = find(p[x])));
  return { find, union: (a, b) => { p[find(a)] = find(b); } };
}
function surname(name) {
  const toks = fold(name).split(" ").filter((t) => t.length > 1 && !/^\d/.test(t));
  return toks.length ? soundFold(toks.at(-1)) : "";
}
async function candidates(names) {
  const groups = [];
  // people and families: by surname spelling
  for (const g of ["PERSON", "FAMILY"]) {
    const by = new Map();
    for (const n of names.filter((x) => x.group === g)) {
      const s = surname(n.name);
      if (s.length < 3) continue;
      by.set(s, [...(by.get(s) || []), n.key]);
    }
    for (const keys of by.values()) if (keys.length > 1) groups.push({ group: g, keys });
  }
  // everything else: embeddings
  for (const g of ["PLACE", "ORG", "DOC"]) {
    const list = names.filter((x) => x.group === g);
    if (list.length < 2) continue;
    const vec = await embed(list.map((n) => `${n.name} (${Object.keys(n.types)[0].split("/").join(", ").toLowerCase()})`));
    const uf = unionFind(list.length);
    for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {
      let d = 0; const a = vec[i], b = vec[j];
      for (let k = 0; k < 256; k++) d += a[k] * b[k];
      if (d >= THRESHOLD) uf.union(i, j);
    }
    const comp = new Map();
    list.forEach((n, i) => comp.set(uf.find(i), [...(comp.get(uf.find(i)) || []), n.key]));
    for (const keys of comp.values()) if (keys.length > 1) groups.push({ group: g, keys });
  }
  // big groups go to the model in pieces of 40 (sorted, so variants sit together)
  return groups.flatMap((c) => {
    const keys = [...c.keys].sort();
    const parts = [];
    for (let k = 0; k < keys.length; k += 40) parts.push({ group: c.group, keys: keys.slice(k, k + 40) });
    return parts;
  });
}

// ------------------------------------------------------------------ adjudication
const SPLIT_SCHEMA = { type: "object", additionalProperties: false, required: ["entities"], properties: { entities: { type: "array", items: {
  type: "object", additionalProperties: false, required: ["keys", "nameEn", "nameHe", "confidence", "reasonEn"],
  properties: { keys: { type: "array", items: { type: "string" } }, nameEn: { type: "string" }, nameHe: { type: "string" },
    confidence: { type: "string", enum: ["HIGH", "MEDIUM", "LOW"] }, reasonEn: { type: "string" } } } } } };
const SPLIT_INSTRUCTIONS = [
  "You resolve names extracted from witness testimonies at the 1961 Eichmann trial in Jerusalem. You receive a group of candidate names that may refer to the same real entity, each with its key, the spellings used, how often it was mentioned, by which witnesses, and sample contexts.",
  "Partition the keys: put keys in the same entity only when they clearly name the same real person, place, organisation or document (spelling and transliteration variants, a surname alone when the context shows who is meant, a German and a Polish name of the same town). Every key appears in exactly one entity; a key that matches no other key is an entity of its own.",
  "Precision first: two different people who share a surname are two entities. Family members (father, brother, wife) are different people. A ghetto, a camp and the town it is in are different entities. When unsure, keep them apart.",
  "nameEn: the canonical English name as an English-language historian would write it (e.g. 'Adolf Eichmann', 'Vilna', 'Auschwitz', 'Judenrat of Lodz', 'Exhibit T/37').",
  "nameHe: the name as the Hebrew protocol of the trial would print it (e.g. 'אדולף אייכמן', 'וילנה', 'אושוויץ'); empty if you are not confident.",
  "reasonEn: under 15 words."
].join("\n");
const HE_SCHEMA = { type: "object", additionalProperties: false, required: ["names"], properties: { names: { type: "array", items: {
  type: "object", additionalProperties: false, required: ["key", "nameHe"], properties: { key: { type: "string" }, nameHe: { type: "string" } } } } } };
const HE_INSTRUCTIONS = "For each name from the English transcript of the 1961 Eichmann trial, give the name as the Hebrew protocol of the trial would print it (people in Hebrew letters, places by their Hebrew name, e.g. Vilna = וילנה, Lodz = לודז׳, Theresienstadt = טרזיינשטט). Return every key given, unchanged. Leave nameHe empty when you are not confident.";

async function main() {
  const names = collect();
  fs.writeFileSync(path.join(OUT, "names.json"), JSON.stringify(names));
  const byKey = new Map(names.map((n) => [n.key, n]));
  const cands = await candidates(names);
  fs.writeFileSync(path.join(OUT, "candidates.json"), JSON.stringify(cands));
  console.error(`${names.length} distinct names; ${cands.length} candidate groups (${cands.reduce((a, c) => a + c.keys.length, 0)} names in them)`);
  if (args["dry-run"]) return;

  const decisions = await mapConcurrent(cands, 16, async (c) => {
    const input = { kind: c.group, candidates: c.keys.map((k) => { const n = byKey.get(k); return { key: k, spellings: Object.keys(n.display), types: Object.keys(n.types), mentions: n.count, witnesses: n.witnesses.length, samples: n.samples }; }) };
    try {
      const out = await cached("split", input, () => structured("entity_split", SPLIT_INSTRUCTIONS, input, SPLIT_SCHEMA));
      // keep only keys we sent; anything left out stands alone
      const seen = new Set();
      const ents = out.entities.map((e) => ({ ...e, keys: e.keys.filter((k) => c.keys.includes(k) && !seen.has(k) && seen.add(k)) })).filter((e) => e.keys.length);
      for (const k of c.keys) if (!seen.has(k)) ents.push({ keys: [k], nameEn: byKey.get(k).name, nameHe: "", confidence: "LOW", reasonEn: "left out by the model" });
      return { group: c.group, keys: c.keys, entities: ents };
    } catch (e) {
      console.error(`group failed (${c.keys.slice(0, 3).join(", ")}): ${e.message}`);
      return { group: c.group, keys: c.keys, entities: c.keys.map((k) => ({ keys: [k], nameEn: byKey.get(k).name, nameHe: "", confidence: "LOW", reasonEn: "adjudication failed" })) };
    }
  });
  // overrides by hand: {"merge": [[key, key...]], "split": [key...]}
  const ovPath = path.join(OUT, "overrides.json");
  const ov = fs.existsSync(ovPath) ? JSON.parse(fs.readFileSync(ovPath, "utf8")) : { merge: [], split: [] };
  fs.writeFileSync(path.join(OUT, "decisions.json"), JSON.stringify(decisions, null, 1));

  // entities: decided groups, then every other name alone
  const keyTo = new Map();
  const ents = [];
  const add = (keys, nameEn, nameHe, how) => {
    const group = keys[0].split(":")[0];
    const id = `${group.toLowerCase()}-${fold(nameEn).replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60) || "x"}`;
    let uid = id, n = 2;
    while (ents.some((e) => e.id === uid)) uid = `${id}-${n++}`;
    const e = { id: uid, group, nameEn, nameHe, keys, how };
    ents.push(e);
    for (const k of keys) keyTo.set(k, uid);
  };
  for (const d of decisions) for (const e of d.entities) if (!e.keys.some((k) => keyTo.has(k))) add(e.keys, e.nameEn, e.nameHe, `model ${e.confidence}: ${e.reasonEn}`);
  for (const keys of ov.merge || []) {
    const old = new Set(keys.map((k) => keyTo.get(k)).filter(Boolean));
    const merged = ents.filter((e) => old.has(e.id));
    if (!merged.length) continue;
    const all = [...new Set(merged.flatMap((e) => e.keys).concat(keys))];
    for (const e of merged) ents.splice(ents.indexOf(e), 1);
    add(all, merged[0].nameEn, merged[0].nameHe, "override: merge");
  }
  const loners = names.filter((n) => !keyTo.has(n.key));
  // Hebrew spellings for names in no group, 150 at a time
  const batches = [];
  for (let k = 0; k < loners.length; k += 150) batches.push(loners.slice(k, k + 150));
  const he = new Map();
  await mapConcurrent(batches, 16, async (b) => {
    const input = { names: b.map((n) => ({ key: n.key, name: n.name, kind: Object.keys(n.types)[0] })) };
    try {
      const out = await cached("he", input, () => structured("hebrew_names", HE_INSTRUCTIONS, input, HE_SCHEMA, 12000));
      for (const x of out.names) he.set(x.key, x.nameHe);
    } catch (e) { console.error(`hebrew batch failed: ${e.message}`); }
  });
  for (const n of loners) add([n.key], n.name, he.get(n.key) || "", "exact name");
  for (const e of ents) {
    const ns = e.keys.map((k) => byKey.get(k)).filter(Boolean);
    e.aliases = [...new Set(ns.flatMap((n) => Object.keys(n.display)))].filter((a) => a !== e.nameEn);
    e.types = ns.reduce((acc, n) => { for (const [t, c] of Object.entries(n.types)) acc[t] = (acc[t] || 0) + c; return acc; }, {});
    e.mentions = ns.reduce((a, n) => a + n.count, 0);
    e.witnesses = [...new Set(ns.flatMap((n) => n.witnesses))];
  }
  fs.writeFileSync(path.join(OUT, "entities.json"), JSON.stringify({ promptVersion: PROMPT_VERSION, entities: ents, keyTo: Object.fromEntries(keyTo) }));
  const merged = ents.filter((e) => e.keys.length > 1);
  console.error(`${ents.length} entities (${merged.length} merged from ${merged.reduce((a, e) => a + e.keys.length, 0)} names); Hebrew names for ${ents.filter((e) => e.nameHe).length}`);
}

main().catch((e) => { console.error(e.stack || e.message); process.exit(1); });
