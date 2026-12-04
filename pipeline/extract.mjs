#!/usr/bin/env node
/**
 * Knowledge from each testimony, kehilot's way: exact quotes or nothing.
 *
 *   node --import ./pipeline/lib/openai-meter.mjs pipeline/extract.mjs --witnesses w020,w021 [--concurrency 8]
 *
 * Reads pipeline/work/testimonies/<id>.json (assemble.py), English side.
 * Two calls per testimony, both gpt-6-luna, reasoning none, verbosity low:
 *  1. card: summary, role in the trial, places in order, Eichmann connection,
 *     key moments (each with a quote and its turn).
 *  2. passages of ~6k characters: mentions, claims and events in the trial
 *     ontology (kehilot's yizkor ontology plus trial types), each with an exact
 *     quote from the passage.
 * Every quote is checked against the text; one that is not found is dropped, as
 * in kehilot. Each kept quote is placed on its session and turn.
 *
 * Writes pipeline/work/extract/<id>.json (cached by input checksum).
 */
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const WORK = path.join(ROOT, "pipeline/work");
const OUT = path.join(WORK, "extract");
const PROMPT_VERSION = "eichmann-extract-v2";
const LONG = 250_000; // characters: above this the card is written session by session, then combined
const CFG = { model: process.env.BULK_MODEL || "gpt-6-luna", tier: "default", effort: "none" };
const PASSAGE_CHARS = 6000;

const args = Object.fromEntries(process.argv.slice(2).map((a, i, all) => a.startsWith("--") ? [a.slice(2), all[i + 1]] : null).filter(Boolean));
const schema = JSON.parse(fs.readFileSync(path.join(ROOT, "pipeline/config/trial-extraction.schema.v1.json"), "utf8"));
delete schema.$schema; delete schema.$id; delete schema.title;
const concurrency = Number(args.concurrency || 8);
const ids = args.witnesses ? args.witnesses.split(",") : fs.readdirSync(path.join(WORK, "testimonies")).map((f) => f.replace(/\.json$/, "")).sort();

const apiKey = () => process.env.OPENAI_API_KEY || "sk-proxy";

const line = (t) => `[${t.session}#${t.i}] ${t.speaker || "-"}${t.interruption ? " (document/procedure)" : ""}: ${t.text}`;
const norm = (s) => s.replace(/[\s ]+/g, " ").replace(/[“”]/g, '"').replace(/[‘’]/g, "'").trim();

function passages(t) {
  const out = []; let cur = [];
  const flush = () => { if (cur.length) { out.push({ id: `${t.witnessId}:en:${cur[0].session}#${cur[0].i}-${cur.at(-1).session}#${cur.at(-1).i}`, turns: cur, text: cur.map(line).join("\n") }); cur = []; } };
  for (const turn of t.en.turns) {
    cur.push(turn);
    if (cur.reduce((n, x) => n + x.text.length, 0) >= PASSAGE_CHARS) flush();
  }
  flush();
  return out;
}

// where a quote sits: the turn whose text contains it, and the character range
// inside that turn's text (as stored, so the reader can mark it)
function normMap(text) {
  let out = "", map = [], space = false;
  for (let k = 0; k < text.length; k++) {
    let ch = text[k];
    if (/[\s ]/.test(ch)) { if (space || !out.length) continue; ch = " "; space = true; } else space = false;
    ch = ch.replace(/[“”]/, '"').replace(/[‘’]/, "'");
    out += ch; map.push(k);
  }
  return { s: out, map };
}
function locate(quote, turns) {
  const q = norm(quote);
  if (q.length < 3) return null;
  for (const t of turns) {
    const raw = t.text.indexOf(quote);
    if (raw >= 0) return { session: t.session, turn: t.i, start: raw, end: raw + quote.length, match: "EXACT" };
    const { s: n, map } = normMap(t.text);
    const k = n.indexOf(q);
    if (k >= 0) return { session: t.session, turn: t.i, start: map[k], end: map[k + q.length - 1] + 1, match: "NORMALIZED" };
  }
  return null;
}

// What a predicate may connect. A claim whose object (or subject) is of the
// wrong kind is set aside with the reason, not published.
const PLACEISH = ["PLACE", "COMMUNITY", "INSTITUTION", "BUSINESS"];
const GROUPISH = ["ORGANIZATION", "MILITARY_UNIT", "INSTITUTION", "COMMUNITY", "FAMILY", "BUSINESS"];
const RANGE = {
  BORN_IN: PLACEISH, LIVED_AT: PLACEISH, DIED_IN: PLACEISH, MIGRATED_TO: PLACEISH, DEPORTED_TO: PLACEISH, IMPRISONED_AT: PLACEISH,
  MURDERED_AT: PLACEISH, ESCAPED_FROM: PLACEISH, HID_IN: PLACEISH, LOCATED_IN: PLACEISH, NEAR: PLACEISH,
  STUDIED_AT: ["INSTITUTION", "ORGANIZATION"], TAUGHT_AT: ["INSTITUTION", "ORGANIZATION"], WORKED_AT: [...GROUPISH, "PLACE"],
  MEMBER_OF: GROUPISH, SERVED_IN: GROUPISH, AFFILIATED_WITH: GROUPISH,
  PARENT_OF: ["PERSON"], CHILD_OF: ["PERSON"], SPOUSE_OF: ["PERSON"], SIBLING_OF: ["PERSON"],
  PARTICIPATED_IN: ["EVENT", "ORGANIZATION", "MILITARY_UNIT"], WITNESSED: ["EVENT", "PERSON", "PLACE"],
  MET: ["PERSON"], NEGOTIATED_WITH: ["PERSON", "ORGANIZATION", "MILITARY_UNIT", "INSTITUTION"], RESCUED: ["PERSON", "FAMILY", "COMMUNITY"],
  COMMANDED: ["MILITARY_UNIT", "ORGANIZATION", "PLACE", "INSTITUTION", "PERSON"]
};
const DOMAIN = {
  PARENT_OF: ["PERSON"], CHILD_OF: ["PERSON"], SPOUSE_OF: ["PERSON"], SIBLING_OF: ["PERSON"], BORN_IN: ["PERSON"], STUDIED_AT: ["PERSON"],
  WITNESSED: ["PERSON"], MET: ["PERSON"], SUBMITTED_AS_EXHIBIT: ["DOCUMENT", "PHOTOGRAPH", "OBJECT", "EXHIBIT", "PUBLICATION"]
};
function typeCheck(claims, mentions) {
  const type = new Map(mentions.map((m) => [m.localKey, m.entityType]));
  const kept = [], setAside = [];
  for (const c of claims) {
    const st = type.get(c.subjectLocalKey), ot = c.objectLocalKey ? type.get(c.objectLocalKey) : null;
    let why = null;
    if (!st) why = "subject is not a mention in this passage";
    else if (c.objectLocalKey && !ot) why = "object is not a mention in this passage";
    else if (DOMAIN[c.predicate] && !DOMAIN[c.predicate].includes(st)) why = `${c.predicate} cannot have a ${st} subject`;
    else if (ot && RANGE[c.predicate] && !RANGE[c.predicate].includes(ot)) why = `${c.predicate} cannot point to a ${ot}`;
    if (why) setAside.push({ ...c, setAside: why }); else kept.push(c);
  }
  return { kept, setAside };
}

// A bare "Yes." proves nothing alone: attach the question it answers.
function withQuestion(items, turns) {
  const byKey = new Map(turns.map((t, k) => [`${t.session}#${t.i}`, k]));
  for (const it of items) {
    if (!it.at) continue;
    const k = byKey.get(`${it.at.session}#${it.at.turn}`);
    const t = turns[k];
    if (t && t.text.trim().length < 40 && k > 0 && turns[k - 1].kind === "Q") {
      it.question = { session: turns[k - 1].session, turn: turns[k - 1].i, text: turns[k - 1].text.slice(0, 400) };
    }
  }
  return items;
}

// ------------------------------------------------------------------ prompts
const EXTRACT_INSTRUCTIONS = [
  "You read one passage of witness testimony from the 1961 Eichmann trial in Jerusalem (English transcript) and extract candidate historical observations into the supplied schema.",
  "Each line is one turn: [session#turn] speaker: text. Q and A are the examiner's questions and the witness's answers. Turns marked (document/procedure) are documents read out or legal argument.",
  "The facts to extract are the ones the testimony states about the past (1930s-1945, and the witness's life), not the courtroom procedure. Do not extract the judges, counsel, the interpreter or the trial itself as participants in historical events.",
  "Questions are not facts: a fact needs the witness's answer, a document read out, or a statement by the witness. Use the answer as evidence, not the question.",
  "Every evidenceQuote must be one exact, contiguous substring of a single turn's text in the passage, copied character for character. Never join two turns, never elide with '...', never repair the text.",
  "passageId must be copied exactly from the passage.",
  "Extract all explicitly named people, places, camps, ghettos, organizations, military and SS units, documents and court exhibits (T/..., N/...). Classify camps, ghettos, streets and towns as PLACE (subtype CAMP, GHETTO, TOWN, COUNTRY, STREET, BUILDING); synagogues, councils (Judenrat), hospitals and courts as INSTITUTION; SS, Gestapo, Einsatzgruppen units and offices (e.g. IV B 4) as MILITARY_UNIT or ORGANIZATION.",
  "The witness is a PERSON mention with subtype WITNESS; Adolf Eichmann, when named, is a PERSON mention.",
  "Return an event only when its meaning directly fits an allowed eventType; never force one. Put dates in ISO form when the text gives them (1942, 1942-07, 1942-07-22) and the original wording in dateTextOriginal.",
  "Use the predicate WITNESSED for something the witness says they saw themselves, and IDENTIFIED when the witness identifies a person (for example on a photograph or in the courtroom).",
  "All display names, summaries and notes in English. Keep English summaries under 20 words, quotes to the shortest exact span that supports the observation.",
  "Do not merge people. localKey is only a passage-local reference for claims and event participants. Do not infer what the text does not say; use LOW confidence and a short note when unsure."
].join("\n");

const CARD_SCHEMA = {
  type: "object", additionalProperties: false,
  required: ["summaryEn", "roleInTrial", "witnessBackgroundEn", "bornYear", "bornPlace", "placesInOrder", "topics", "eichmannConnection", "keyMoments"],
  properties: {
    summaryEn: { type: "string" },
    roleInTrial: { type: "string", enum: ["ACCUSED", "SURVIVOR", "RESISTANCE_FIGHTER", "RESCUER", "JEWISH_LEADER_OR_OFFICIAL", "HISTORIAN_OR_EXPERT", "INVESTIGATOR_OR_POLICE", "DIPLOMAT_OR_OFFICIAL", "FORMER_NAZI_OR_PERPETRATOR_SIDE", "OTHER"] },
    witnessBackgroundEn: { type: "string" },
    bornYear: { type: "string" },
    bornPlace: { type: "string" },
    placesInOrder: { type: "array", items: { type: "object", additionalProperties: false, required: ["place", "kind", "periodText", "evidenceQuote"], properties: {
      place: { type: "string" }, kind: { type: "string", enum: ["HOME", "GHETTO", "CAMP", "HIDING", "PRISON", "FOREST_OR_PARTISANS", "TRANSIT", "LIBERATION", "AFTER_THE_WAR", "OTHER"] }, periodText: { type: "string" }, evidenceQuote: { type: "string" } } } },
    topics: { type: "array", items: { type: "string" } },
    eichmannConnection: { type: "object", additionalProperties: false, required: ["kind", "summaryEn", "evidenceQuote"], properties: {
      kind: { type: "string", enum: ["SAW_OR_MET_EICHMANN", "EICHMANN_NAMED_IN_TESTIMONY", "DOCUMENTS_ABOUT_EICHMANN", "CONTEXT_ONLY"] }, summaryEn: { type: "string" }, evidenceQuote: { type: "string" } } },
    keyMoments: { type: "array", items: { type: "object", additionalProperties: false, required: ["titleEn", "evidenceQuote"], properties: { titleEn: { type: "string" }, evidenceQuote: { type: "string" } } } }
  }
};
const CARD_INSTRUCTIONS = [
  "You read one witness's complete testimony from the 1961 Eichmann trial (English transcript, one turn per line: [session#turn] speaker: text) and write a card for a public archive.",
  "summaryEn: 3-5 plain sentences on what the witness told the court, in the past tense, without praise or adjectives of your own.",
  "witnessBackgroundEn: one sentence on who the witness was, only from the testimony.",
  "bornYear / bornPlace: only if the testimony says so, else empty.",
  "placesInOrder: the places the witness's own story passes through, in order, each with an exact quote.",
  "topics: 3-8 short English subject tags (e.g. 'Warsaw Ghetto', 'deportations from Hungary', 'Judenrat').",
  "eichmannConnection: how this testimony bears on Eichmann; quote the turn that shows it, or leave the quote empty for CONTEXT_ONLY.",
  "keyMoments: the 3-8 most important moments, each a short title and an exact quote from the witness's answer.",
  "Every evidenceQuote must be an exact, contiguous substring of one turn's text, copied character for character, never elided or repaired."
].join("\n");

async function call({ name, instructions, input, schema, maxOut }) {
  const body = {
    model: CFG.model, service_tier: CFG.tier, store: false, reasoning: { effort: CFG.effort },
    prompt_cache_key: `eichmann:${PROMPT_VERSION}:${name}:${CFG.model}`, max_output_tokens: maxOut,
    instructions, input, text: { verbosity: "low", format: { type: "json_schema", name, strict: true, schema } }
  };
  let last;
  for (let attempt = 1; attempt <= 5; attempt++) {
    try {
      const res = await fetch("https://api.openai.com/v1/responses", {
        method: "POST", headers: { authorization: `Bearer ${apiKey()}`, "content-type": "application/json" },
        body: JSON.stringify(body), signal: AbortSignal.timeout(600_000)
      });
      if (res.ok) {
        const data = await res.json();
        const text = data.output_text || data.output?.flatMap((o) => o.content || []).map((c) => c.text || "").join("");
        return { model: data.model, usage: data.usage, output: JSON.parse(text) };
      }
      last = new Error(`OpenAI ${res.status}: ${(await res.text()).slice(0, 500)}`);
      if (![408, 409, 429, 500, 502, 503, 504].includes(res.status)) break;
    } catch (e) { last = e; if (/refused/.test(e.message)) break; }
    await new Promise((r) => setTimeout(r, 1500 * 2 ** attempt));
  }
  throw last;
}

// keep what is quoted exactly, place it on its turn
function verify(items, turns, stats) {
  const kept = [];
  for (const it of items) {
    if (!it.evidenceQuote) { kept.push({ ...it, at: null }); continue; }
    const at = locate(it.evidenceQuote, turns);
    stats.quotes++;
    if (at) { kept.push({ ...it, at }); } else { stats.dropped++; stats.droppedExamples.length < 5 && stats.droppedExamples.push(it.evidenceQuote.slice(0, 120)); }
  }
  return kept;
}

async function one(id) {
  const t = JSON.parse(fs.readFileSync(path.join(WORK, "testimonies", `${id}.json`), "utf8"));
  const ps = passages(t);
  const checksum = crypto.createHash("sha256").update(PROMPT_VERSION + CFG.model + JSON.stringify(t.en.turns)).digest("hex").slice(0, 16);
  const file = path.join(OUT, `${id}.json`);
  if (fs.existsSync(file) && !args.force) {
    const prev = JSON.parse(fs.readFileSync(file, "utf8"));
    if (prev.checksum === checksum) return prev;
  }
  const head = `Witness: ${t.english} (${t.hebrew}). Sessions ${[...new Set(t.en.turns.map((x) => x.session))].join(", ")}.`;
  const stats = { quotes: 0, dropped: 0, droppedExamples: [] };
  const usage = [];
  let c;
  if (t.en.chars <= LONG) {
    const card = await call({ name: "testimony_card", instructions: CARD_INSTRUCTIONS, maxOut: 6000, schema: CARD_SCHEMA,
      input: `${head}\n\n${t.en.turns.map(line).join("\n")}` });
    usage.push(card.usage);
    c = card.output;
  } else {
    // too long for one reading: a card per session, then one card from those
    const bySession = [...new Set(t.en.turns.map((x) => x.session))];
    const parts = await mapConcurrent(bySession, 6, async (sn) => {
      const r = await call({ name: "testimony_card", instructions: CARD_INSTRUCTIONS + "\nThis is one session of a longer testimony: summarise this session only.", maxOut: 6000, schema: CARD_SCHEMA,
        input: `${head} This part: session ${sn}.\n\n${t.en.turns.filter((x) => x.session === sn).map(line).join("\n")}` });
      usage.push(r.usage);
      return { session: sn, ...r.output };
    });
    const combined = await call({ name: "testimony_card", maxOut: 8000, schema: CARD_SCHEMA,
      instructions: CARD_INSTRUCTIONS + "\nYou receive one card per session of a long testimony instead of the transcript. Write the card for the whole testimony. Copy every evidenceQuote unchanged from the session cards.",
      input: `${head}\n\n${JSON.stringify(parts)}` });
    usage.push(combined.usage);
    c = combined.output;
    c.sessionCards = parts.map((p) => ({ session: p.session, summaryEn: p.summaryEn, topics: p.topics, keyMoments: verify(p.keyMoments, t.en.turns, stats) }));
  }
  c.placesInOrder = verify(c.placesInOrder, t.en.turns, stats);
  c.keyMoments = withQuestion(verify(c.keyMoments, t.en.turns, stats), t.en.turns);
  c.eichmannConnection = verify([c.eichmannConnection], t.en.turns, stats)[0] || { ...c.eichmannConnection, evidenceQuote: "", at: null, quoteDropped: true };

  const results = await mapConcurrent(ps, ps.length > 50 ? 16 : 6, async (p) => {
    const r = await call({ name: "trial_extraction", instructions: EXTRACT_INSTRUCTIONS, maxOut: 16000, schema,
      input: JSON.stringify({ witness: head, passage: { id: p.id, text: p.text } }) });
    usage.push(r.usage);
    const o = r.output;
    const mentions = verify(o.mentions, p.turns, stats);
    const { kept, setAside } = typeCheck(verify(o.claims, p.turns, stats), mentions);
    stats.setAside = (stats.setAside || 0) + setAside.length;
    return {
      passageId: p.id,
      mentions,
      claims: withQuestion(kept, t.en.turns),
      events: withQuestion(verify(o.events, p.turns, stats), t.en.turns),
      setAside,
      note: o.bundleNoteEn
    };
  });
  const rec = { witnessId: id, english: t.english, hebrew: t.hebrew, checksum, promptVersion: PROMPT_VERSION, model: CFG.model,
    passages: ps.length, card: c, extraction: results, quoteCheck: stats, usage };
  fs.mkdirSync(OUT, { recursive: true });
  fs.writeFileSync(file, JSON.stringify(rec, null, 1));
  return rec;
}

async function mapConcurrent(items, n, fn) {
  const out = new Array(items.length); let next = 0;
  await Promise.all(Array.from({ length: Math.min(n, items.length) }, async () => {
    while (next < items.length) { const k = next++; out[k] = await fn(items[k], k); }
  }));
  return out;
}

const done = await mapConcurrent(ids, concurrency, async (id) => {
  try {
    const r = await one(id);
    const n = r.extraction.reduce((a, p) => ({ m: a.m + p.mentions.length, c: a.c + p.claims.length, e: a.e + p.events.length }), { m: 0, c: 0, e: 0 });
    console.error(`${id} ${r.english}: ${r.passages} passages, ${n.m} mentions, ${n.c} claims, ${n.e} events; quotes ${r.quoteCheck.quotes - r.quoteCheck.dropped}/${r.quoteCheck.quotes} exact`);
    return r;
  } catch (e) { console.error(`${id} FAILED: ${e.message}`); return null; }
});
console.error(`${done.filter(Boolean).length}/${ids.length} done`);
