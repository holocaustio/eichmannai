#!/usr/bin/env node
/**
 * The public graph and reader, built once from the pipeline outputs. No model, $0.
 *
 *   node pipeline/build-graph.mjs
 *
 * kehilot's shape: a node is not a page; it is an entity that carries its
 * evidence. Every quote keeps its witness, session, turn and character range,
 * so a node links to the exact line, and the reader marks each name it reads.
 *
 * Writes pipeline/work/public/
 *   manifest.json             counts, versions, sources
 *   index.json                light rows for lists and search (entities + witnesses)
 *   records/<entityId>.json   one node: names (en/he), evidence, facts, events,
 *                             "mentioned together" links, old site ids
 *   testimonies/<witnessId>.json  the reader: card, English and Hebrew turns side
 *                             by side (aligned), names marked in both languages,
 *                             facts and events with their quotes
 *   old-id-map.json           site graph id -> new id, so old links can redirect
 */
import fs from "node:fs";
import path from "node:path";
import { GROUP, fold, personFold, resolutionKey, displayGroup } from "./lib/names.mjs";

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const WORK = path.join(ROOT, "pipeline/work");
const OUT = path.join(WORK, "public");
const read = (p) => JSON.parse(fs.readFileSync(p, "utf8"));
const pad = (n) => String(n).padStart(3, "0");
const TOGETHER_MAX = 12;
const EVIDENCE_MAX = 300;

// ---- grounding: what a cited line must show, checked without a model
// Name words worth looking for in a line: no titles, no short words.
const STOP = new Set(["the", "and", "of", "von", "van", "der", "den", "de", "la", "le", "camp", "ghetto", "street", "office", "department", "jewish", "german", "reich", "main", "central", "head", "chief", "council", "committee", "government", "ministry", "police", "affairs"]);
function nameWords(...names) {
  const w = new Set();
  for (const n of names.filter(Boolean)) for (const x of personFold(n).split(/[^a-z0-9\u00c0-\u024f/]+/)) if ((x.length >= 4 && !STOP.has(x)) || /\d/.test(x) || /^[ivx]{2,4}$/.test(x)) w.add(x);
  return w;
}
const lc = (t) => fold(`${t.speaker || ""} ${t.text}`);
function showsAny(words, ...turns) {
  const text = turns.filter(Boolean).map(lc).join(" ");
  for (const x of words) if (text.includes(x)) return true;
  return false;
}
// The turns of a passage, from its id ("w:en:27#408-27#440").
function passageTurns(t, passageId) {
  const [a, b] = passageId.split(":en:")[1].split("-").map((x) => x.split("#").map(Number));
  return t.en.turns.filter((x) => (x.session > a[0] || (x.session === a[0] && x.i >= a[1])) && (x.session < b[0] || (x.session === b[0] && x.i <= b[1])));
}
const nrm = (s) => s.replace(/[\s\u00a0]+/g, " ").replace(/[\u201c\u201d]/g, '"').replace(/[\u2018\u2019]/g, "'").trim();
// A short quote ("Yes.", "That is correct.") can sit in many turns: keep the one whose
// line, or the question before it, names the claim; none or a tie -> not anchored.
function reanchor(at, quote, words, turns) {
  if (!at || !quote) return at;
  const q = nrm(quote);
  const hits = turns.map((x, k) => [x, k]).filter(([x]) => nrm(x.text).includes(q));
  if (hits.length <= 1) return at;
  const scored = hits.map(([x, k]) => {
    let n = 0;
    const text = [turns[k - 1], x].filter(Boolean).map(lc).join(" ");
    for (const w of words) if (text.includes(w)) n++;
    return { x, n };
  }).sort((a, b) => b.n - a.n);
  if (!scored[0].n || (scored[1] && scored[1].n === scored[0].n)) return null;
  const x = scored[0].x;
  const start = x.text.indexOf(quote);
  return start >= 0 ? { ...at, session: x.session, turn: x.i, start, end: start + quote.length, reanchored: true } : null;
}
// Narrow a mention's mark from its quoted sentence to the name inside it. Offsets are
// kept: each character is lower-cased and stripped of accents one for one.
const low = (x) => x.split("").map((ch) => (ch.normalize("NFD")[0] || ch).toLowerCase()).join("");
function nameSpan(text, at, names) {
  const seg = low(text.slice(at.start, at.end));
  let best = null;
  const tryCand = (c) => {
    c = low(c).trim();
    if (c.length < 2) return;
    let k = -1;
    while ((k = seg.indexOf(c, k + 1)) >= 0) {
      const pre = seg[k - 1], post = seg[k + c.length];
      if ((!pre || !/[a-z0-9]/.test(pre)) && (!post || !/[a-z0-9]/.test(post))) {
        if (!best || c.length > best[1] - best[0]) best = [k, k + c.length];
        return;
      }
    }
  };
  for (const n of names.filter(Boolean)) {
    tryCand(n);
    tryCand(n.replace(/^the\s+/i, ""));
    tryCand(n.replace(/\s*\([^)]*\)\s*/g, " "));
    const words = n.replace(/\([^)]*\)/g, " ").split(/\s+/).filter((x) => x.length >= 4 && !STOP.has(low(x)) && !TITLE_RE.test(low(x)));
    if (words.length) tryCand(words.at(-1));
  }
  return best ? [at.start + best[0], at.start + best[1]] : null;
}
const TITLE_RE = /^(dr|mr|mrs|ms|miss|prof|professor|rabbi|judge|colonel|captain|major|general|lieutenant|engineer|exhibit|document|witness)\.?$/;


const backbone = read(path.join(WORK, "backbone.json"));
const witnessById = new Map(backbone.witnesses.map((w) => [w.id, w]));
const { entities, keyTo } = read(path.join(WORK, "resolve/entities.json"));
// named historical events (config/named-events.json): matched by exact phrase, no model
const NAMED_EVENTS = read(path.join(ROOT, "pipeline/config/named-events.json")).events.map((e) => ({
  ...e, re: new RegExp(`\\b(${e.en.map((a) => a.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).sort((a, b) => b.length - a.length).join("|")})\\b`, "gi") }));
for (const e of NAMED_EVENTS) entities.push({ id: e.id, group: "EVENT", nameEn: e.nameEn, nameHe: e.nameHe, keys: [], how: "named event list (exact phrase)", aliases: e.en.filter((a) => a !== e.nameEn), dates: e.dates });
// Hebrew spellings copied from the Hebrew protocol (hebrew-names.mjs), and the events' Hebrew phrases
const heSpell = new Map(Object.entries(fs.existsSync(path.join(WORK, "hebrew-spellings.json")) ? read(path.join(WORK, "hebrew-spellings.json")) : {}));
for (const e of NAMED_EVENTS) heSpell.set(e.id, e.he);
for (const e of entities) if (!e.nameHe && heSpell.get(e.id)?.length) e.nameHe = heSpell.get(e.id)[0];
// fact check (factcheck.mjs): SUPPORTED kept, REVERSED turned round, the rest set aside
const factcheck = fs.existsSync(path.join(WORK, "factcheck.json")) ? read(path.join(WORK, "factcheck.json")) : {};
const factKey = (w, f) => [w, f.evidence?.s, f.evidence?.t, f.evidence?.a, f.subjectName, f.predicate, f.objectName].join("|");
const entNames = new Map(entities.map((e) => [e.id, [e.nameEn, ...(e.aliases || [])]]));
const ungrounded = [];
const entityById = new Map(entities.map((e) => [e.id, e]));
const sessionCache = new Map();
const sessionTurns = (s, lang) => {
  const k = `${s}.${lang}`;
  if (!sessionCache.has(k)) {
    const f = path.join(WORK, "sessions", `${pad(s)}.${lang}.json`);
    sessionCache.set(k, fs.existsSync(f) ? read(f).turns : []);
  }
  return sessionCache.get(k);
};
const alignCache = new Map();
const alignment = (s) => {
  if (!alignCache.has(s)) {
    const f = path.join(WORK, "align", `${pad(s)}.json`);
    alignCache.set(s, fs.existsSync(f) ? read(f).pairs : []);
  }
  return alignCache.get(s);
};

// ------------------------------------------------------------------ per-entity accumulators
const acc = new Map(); // entityId -> {...}
const node = (id) => {
  if (!acc.has(id)) acc.set(id, { evidence: [], summaries: new Map(), types: {}, witnesses: new Map(), facts: [], events: [], together: new Map() });
  return acc.get(id);
};
const ref = (witnessId, at, quote, text) => {
  const r = { w: witnessId, s: at.session, t: at.turn, a: at.start, b: at.end, q: quote };
  // the model's range may be the name inside the quote: keep it as `name`, point a/b at the quote
  if (text && quote && text.slice(r.a, r.b) !== quote) {
    const i = text.indexOf(quote);
    if (i >= 0) { r.name = [r.a, r.b]; r.a = i; r.b = i + quote.length; }
  }
  return r;
};

// ------------------------------------------------------------------ who says it
// A fact is taken from one line. Whose line it is matters: a witness's answer, the Accused's own
// account, or words of counsel, the judges or a document read out, which the witness may deny.
const ANSWER_SPEAKER = /^(a|witness|the witness|accused|the accused)\b/i;
function saidBy(turn, witnessId) {
  const sp = (turn?.speaker || "").trim();
  const answer = turn && (turn.kind === "A" || ANSWER_SPEAKER.test(sp));
  if (answer) return { role: witnessId === "adolf-eichmann" ? "ACCUSED" : "WITNESS", speaker: sp || "A" };
  if (turn?.kind === "Q" || sp === "Q") return { role: "QUESTION", speaker: sp || "Q" };
  if (/servatius|wechtenbruch/i.test(sp)) return { role: "DEFENCE", speaker: sp };
  if (/judge/i.test(sp)) return { role: "COURT", speaker: sp };
  if (/attorney|hausner|bach|bar-or|terlo/i.test(sp)) return { role: "PROSECUTION", speaker: sp };
  return { role: "OTHER", speaker: sp };
}
const DENIES = /^\s*(no\b(?![.\s]*\d)|not\b|never\b|that is not|this is not|incorrect|wrong)/i;
const NEGATION = /\b(not|never|didn't|did not|wasn't|was not|couldn't|could not|failed|unable|refused|denied|neither|nor)\b|\bno\b(?![.\s]*\d)/i;
const POSITIVE = new Set(["ESCAPED_FROM", "MET", "WITNESSED", "ORDERED", "RESCUED", "SURVIVED", "PARTICIPATED_IN", "DEPORTED_TO", "MURDERED_AT", "COMMANDED", "NEGOTIATED_WITH", "LED_BY", "MEMBER_OF", "WORKED_AT"]);
// Relations that read "X is led / written by Y". A person as X with an organisation, place, group
// or document as Y is the model's subject and object the wrong way round, whatever the names.
const BY_A_PERSON = { LED_BY: new Set(["ORG", "PLACE", "EVENT"]), AUTHORED_BY: new Set(["DOC"]) };
const backwards = (predicate, s, o) => Boolean(o && GROUP[s.type] === "PERSON" && BY_A_PERSON[predicate]?.has(GROUP[o.type]));

// "T/37(215)" is document 215 of the set submitted as T/37, not the exhibit T/37 itself
// (Eichmann's statement to the police). The name key reads both as T/37, so the part gets its own record.
const EXHIBIT_PART = /\b([TN])\s*\/\s*(\d+)\s*(?:\(\s*(\d+)\s*\)|\/\s*(\d+)\b)/;
const splitFrom = new Set(); // exhibits some of whose names were parts
function exhibitPart(m) {
  if (GROUP[m.entityType] !== "DOC") return null;
  const x = `${m.displayNameEn} ${m.originalName || ""}`.match(EXHIBIT_PART);
  return x ? { base: `doc-${x[1].toLowerCase()}-${x[2]}`, series: x[1], no: x[2], part: x[3] || x[4] } : null;
}

// Is an event's date in the transcript where the event is cited (the three turns before the line,
// the line, the one after)? STATED: every part of the date is. CONTEXT: at least one part is not,
// so it was worked out from elsewhere in the testimony, or supplied by the model.
const MONTHS = ["jan(?:uary)?", "feb(?:ruary)?", "mar(?:ch)?", "apr(?:il)?", "may", "june?", "july?", "aug(?:ust)?", "sept?(?:ember)?", "oct(?:ober)?", "nov(?:ember)?", "dec(?:ember)?"].map((m) => new RegExp(`\\b${m}\\b`, "i"));
function dateBasis(date, text) {
  const [y, m, d] = (date || "").split("-");
  if (!y) return null;
  const numeric = [...text.matchAll(/\b(\d{1,2})[./](\d{1,2})[./](\d{4}|\d{2})\b/g)].map((x) => [x[3].length === 2 ? `19${x[3]}` : x[3], +x[2], +x[1]]);
  if (numeric.some(([ny, nm, nd]) => ny === y && (!m || nm === +m) && (!d || nd === +d))) return "STATED";
  const year = new RegExp(`\\b${y}\\b|(?:19\\d\\d\\s*[-–/]\\s*|['’])${y.slice(2)}\\b`).test(text);
  const month = !m || MONTHS[+m - 1]?.test(text);
  const day = !d || new RegExp(`\\b0?${+d}(?:st|nd|rd|th)?\\b`).test(text);
  return year && month && day ? "STATED" : "CONTEXT";
}
const held = []; // facts kept off the site until a person has read them (graph-held.json)

// Hebrew: find a name in a turn, allowing the prefixes Hebrew glues to words (ו ה ב ל מ ש כ)
const HE_EDGE = "[\\s\"'״׳()\\[\\]\\-–—,.:;?!]";
function heFind(text, nameHe, taken) {
  if (!nameHe) return null;
  const tries = [nameHe, ...(nameHe.split(/\s+/).length > 1 ? [nameHe.split(/\s+/).at(-1)] : [])].filter((x) => x.length >= 3);
  for (const n of tries) {
    const esc = n.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const re = new RegExp(`(^|${HE_EDGE})([והבלמשכ]{0,2})(${esc})(?=$|${HE_EDGE})`, "g");
    let m;
    while ((m = re.exec(text))) {
      const a = m.index + m[1].length + m[2].length, b = a + m[3].length;
      if (!taken.some(([x, y]) => a < y && x < b)) return { a, b, how: n === nameHe ? "NAME" : "SURNAME" };
    }
  }
  return null;
}

function main() {
  // only what this script writes: reading-paths.json (paths.mjs, a model run) stays
  for (const d of ["records", "testimonies"]) fs.rmSync(path.join(OUT, d), { recursive: true, force: true });
  fs.mkdirSync(path.join(OUT, "records"), { recursive: true });
  fs.mkdirSync(path.join(OUT, "testimonies"), { recursive: true });
  const witnessEntity = new Map(); // witnessId -> entityId
  const stats = { testimonies: 0, enMarks: 0, heMarks: 0, heMissed: 0, facts: 0, factsSkippedUnnamed: 0, events: 0 };
  const index = { witnesses: [], entities: [] };
  const readers = []; // testimonies are written after the records, once merges and display groups are known

  for (const w of backbone.witnesses) {
    const tf = path.join(WORK, "testimonies", `${w.id}.json`);
    const xf = path.join(WORK, "extract", `${w.id}.json`);
    if (!fs.existsSync(tf) || !fs.existsSync(xf)) continue;
    const t = read(tf), x = read(xf);
    stats.testimonies++;

    // mention -> entity (named) or a passage-local id (unnamed); by passage and local key
    const local = new Map(); // `${passageId}|${localKey}` -> {id, name, type}
    const enTurn = new Map(t.en.turns.map((x) => [`${x.session}#${x.i}`, x]));
    const enIdx = new Map(t.en.turns.map((x, k) => [`${x.session}#${x.i}`, k]));
    const before = (at, n) => { const k = enIdx.get(`${at.session}#${at.turn}`); return k === undefined ? [] : t.en.turns.slice(Math.max(0, k - n), k); };
    const marksEn = new Map(); // `${s}#${i}` -> [[a,b,id]]
    const perTurn = new Map(); // `${s}#${i}` -> Set(entityId), for "mentioned together"
    const ownCounts = new Map();
    for (const p of x.extraction) {
      for (const m of p.mentions) {
        if (!m.at) continue;
        const rk = resolutionKey(m, w.id);
        let id = rk ? keyTo[rk] || null : null;
        const part = id ? exhibitPart(m) : null;
        if (part && part.base === id) {
          id = `${part.base}-${part.part}`;
          if (!entityById.has(id)) {
            const e = { id, group: "DOC", nameEn: `${part.series}/${part.no}(${part.part})`, nameHe: `${part.series === "T" ? "ת" : "נ"}/${part.no}(${part.part})`, aliases: [], how: "rule: numbered part of an exhibit" };
            entities.push(e); entityById.set(id, e); splitFrom.add(part.base);
          }
          const e = entityById.get(id);
          if (m.displayNameEn !== e.nameEn && !e.aliases.includes(m.displayNameEn)) e.aliases.push(m.displayNameEn);
        }
        const lid = id || `local:${p.passageId}:${m.localKey}`;
        local.set(`${p.passageId}|${m.localKey}`, { id: lid, named: Boolean(id), name: m.displayNameEn, type: m.entityType });
        const k = `${m.at.session}#${m.at.turn}`;
        const tx = enTurn.get(k);
        const span = tx ? nameSpan(tx.text, m.at, [m.displayNameEn, ...(id ? entNames.get(id) || [] : [])]) : null;
        if (span) marksEn.set(k, [...(marksEn.get(k) || []), [span[0], span[1], lid]]);
        else stats.mentionsWithoutName = (stats.mentionsWithoutName || 0) + 1;
        if (!id) continue;
        if (m.subtype === "WITNESS") ownCounts.set(id, (ownCounts.get(id) || 0) + 1);
        const n = node(id);
        if (n.evidence.length < EVIDENCE_MAX) n.evidence.push(ref(w.id, m.at, m.evidenceQuote, tx?.text));
        n.evidenceTotal = (n.evidenceTotal || 0) + 1;
        n.types[`${m.entityType}/${m.subtype}`] = (n.types[`${m.entityType}/${m.subtype}`] || 0) + 1;
        n.witnesses.set(w.id, (n.witnesses.get(w.id) || 0) + 1);
        if (m.summaryEn && m.confidence !== "LOW") n.summaries.set(m.summaryEn, (n.summaries.get(m.summaryEn) || []).concat(w.id));
        perTurn.set(k, (perTurn.get(k) || new Set()).add(id));
      }
    }
    for (const x of t.en.turns) {
      const k = `${x.session}#${x.i}`;
      for (const ev of NAMED_EVENTS) {
        ev.re.lastIndex = 0;
        let m;
        while ((m = ev.re.exec(x.text))) {
          const a = m.index, b = a + m[0].length;
          const marks = marksEn.get(k) || [];
          if (marks.some(([p, q]) => a < q && p < b)) continue;
          marksEn.set(k, [...marks, [a, b, ev.id]]);
          const n = node(ev.id);
          const sa = Math.max(0, x.text.lastIndexOf(". ", a) + 1), sb = x.text.indexOf(". ", b);
          const at = { session: x.session, turn: x.i, start: a, end: b };
          if (n.evidence.length < EVIDENCE_MAX) n.evidence.push(ref(w.id, at, x.text.slice(sa, sb < 0 ? undefined : sb + 1).trim().slice(0, 400)));
          n.evidenceTotal = (n.evidenceTotal || 0) + 1;
          n.types["EVENT/NAMED"] = (n.types["EVENT/NAMED"] || 0) + 1;
          n.witnesses.set(w.id, (n.witnesses.get(w.id) || 0) + 1);
          perTurn.set(k, (perTurn.get(k) || new Set()).add(ev.id));
          stats.namedEventMarks = (stats.namedEventMarks || 0) + 1;
        }
      }
    }
    const own = [...ownCounts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] || null;
    if (own) witnessEntity.set(w.id, own);

    // facts (claims) and events, mapped to entities
    const facts = [], events = [];
    for (const p of x.extraction) {
      const L = (k) => local.get(`${p.passageId}|${k}`);
      for (const c of p.claims) {
        let s = L(c.subjectLocalKey), o = c.objectLocalKey ? L(c.objectLocalKey) : null;
        if (!s) continue;
        // ground the claim: anchored on a line that (with the two before it) names either end,
        // or is the witness's own answer about themself
        const words = nameWords(s.name, o?.name, c.objectLiteralEn, ...(entNames.get(s.id) || []).slice(0, 4), ...(o ? entNames.get(o.id) || [] : []).slice(0, 4));
        const pt = passageTurns(t, p.passageId);
        c.at = reanchor(c.at, c.evidenceQuote, words, pt);
        if (!c.at) { stats.factsUnanchored = (stats.factsUnanchored || 0) + 1; continue; }
        const at0 = enTurn.get(`${c.at.session}#${c.at.turn}`);
        const selfAnswer = s.id === own && at0 && (at0.kind === "A" || (at0.kind === "SPEAKER" && /^(witness|accused|the witness)\b/i.test(at0.speaker || "")));
        if (!selfAnswer && !showsAny(words, at0, ...before(c.at, 2))) { stats.factsUngrounded = (stats.factsUngrounded || 0) + 1; ungrounded.push({ w: w.id, claim: `${s.name} ${c.predicate} ${o?.name || c.objectLiteralEn}`, q: c.evidenceQuote }); continue; }
        if (c.question === undefined || c.at.reanchored) c.question = before(c.at, 1).map((x) => x.text).join("") || null;
        let fact = { subject: s.id, subjectName: s.name, predicate: c.predicate, object: o?.id || null, objectName: o?.name || c.objectLiteralEn,
          confidence: c.confidence, evidence: c.at ? ref(w.id, c.at, c.evidenceQuote, at0?.text) : null, question: c.question || null,
          said: saidBy(at0, w.id) };
        // held for review, not published: a positive claim read from a line with a negation in it,
        // or words not the witness's own that the witness denies in the next line
        const next = enTurn.get(`${c.at.session}#${c.at.turn + 1}`);
        const ownWords = fact.said.role === "WITNESS" || fact.said.role === "ACCUSED";
        const hold = POSITIVE.has(c.predicate) && NEGATION.test(c.evidenceQuote) ? "NEGATION_IN_QUOTE"
          : !ownWords && next && saidBy(next, w.id).role.match(/WITNESS|ACCUSED/) && DENIES.test(next.text) ? "DENIED_IN_NEXT_ANSWER" : null;
        if (hold) { held.push({ w: w.id, why: hold, fact, next: next?.text?.slice(0, 300) || null }); stats[`held${hold}`] = (stats[`held${hold}`] || 0) + 1; continue; }
        const fc = factcheck[factKey(w.id, fact)];
        if (fc) {
          stats[`factcheck${fc.verdict}`] = (stats[`factcheck${fc.verdict}`] || 0) + 1;
          if (fc.verdict === "NOT_STATED" || fc.verdict === "CONTRADICTED" || (fc.verdict === "REVERSED" && !o)) { ungrounded.push({ w: w.id, claim: `${s.name} ${c.predicate} ${fact.objectName}`, q: c.evidenceQuote, check: fc }); continue; }
          if (fc.verdict === "REVERSED") { [s, o] = [o, s]; fact = { ...fact, subject: s.id, subjectName: s.name, object: o.id, objectName: o.name, turnedRound: true }; }
          fact.checked = true;
        }
        if (backwards(c.predicate, s, o)) {
          [s, o] = [o, s];
          fact = { ...fact, subject: s.id, subjectName: s.name, object: o.id, objectName: o.name, turnedRound: true };
          stats.turnedByType = (stats.turnedByType || 0) + 1;
          // the same relation read twice from the same line, once each way round
          if (facts.some((f) => f.subject === fact.subject && f.predicate === fact.predicate && f.object === fact.object && f.evidence?.s === fact.evidence?.s && f.evidence?.t === fact.evidence?.t)) { stats.turnedDuplicate = (stats.turnedDuplicate || 0) + 1; continue; }
        }
        // a relation from a record to itself says nothing ("Himmler SAME_AS Himmler")
        if (o && s.id === o.id) { held.push({ w: w.id, why: "SELF_REFERENCE", fact, next: null }); stats.heldSELF_REFERENCE = (stats.heldSELF_REFERENCE || 0) + 1; continue; }
        facts.push(fact);
        stats.facts++;
        if (!s.named || (o && !o.named)) { stats.factsSkippedUnnamed++; continue; }
        node(s.id).facts.push({ dir: "out", predicate: c.predicate, other: o?.id || null, otherName: o?.name || null, literal: o ? null : c.objectLiteralEn, confidence: c.confidence, evidence: fact.evidence, question: fact.question, said: fact.said });
        if (o) node(o.id).facts.push({ dir: "in", predicate: c.predicate, other: s.id, otherName: s.name, literal: null, confidence: c.confidence, evidence: fact.evidence, question: fact.question, said: fact.said });
      }
      for (const e of p.events) {
        const parts = e.participants.map((q) => ({ ...q, ref: L(q.entityLocalKey) })).filter((q) => q.ref);
        const place = e.placeLocalKey ? L(e.placeLocalKey) : null;
        {
          const words = nameWords(...parts.map((q) => q.ref.name), place?.name);
          e.at = reanchor(e.at, e.evidenceQuote, words, passageTurns(t, p.passageId));
          if (!e.at && e.evidenceQuote) { stats.eventsUnanchored = (stats.eventsUnanchored || 0) + 1; continue; }
        }
        const ev = { id: `ev-${w.id}-${events.length + 1}`, type: e.eventType, titleEn: e.titleEn, summaryEn: e.summaryEn, dateStart: e.dateStart, dateEnd: e.dateEnd,
          dateText: e.dateTextOriginal, place: place?.id || null, placeName: place?.name || null,
          participants: parts.map((q) => ({ id: q.ref.id, name: q.ref.name, role: q.role })), confidence: e.confidence,
          evidence: e.at ? ref(w.id, e.at, e.evidenceQuote) : null, question: e.question || null };
        const evTurn = e.at ? enTurn.get(`${e.at.session}#${e.at.turn}`) : null;
        if (evTurn) {
          ev.said = saidBy(evTurn, w.id);
          const after = enTurn.get(`${e.at.session}#${e.at.turn + 1}`);
          ev.dateBasis = dateBasis(ev.dateStart, [...before(e.at, 3), evTurn, after].filter(Boolean).map((x) => x.text).join("\n"));
          if (ev.dateBasis) stats[`date${ev.dateBasis}`] = (stats[`date${ev.dateBasis}`] || 0) + 1;
        }
        events.push(ev);
        stats.events++;
        for (const q of parts) if (q.ref.named) node(q.ref.id).events.push({ event: ev.id, witness: w.id, role: q.role, type: ev.type, titleEn: ev.titleEn, dateStart: ev.dateStart, dateBasis: ev.dateBasis, said: ev.said, evidence: ev.evidence });
        if (place?.named) node(place.id).events.push({ event: ev.id, witness: w.id, role: "PLACE", type: ev.type, titleEn: ev.titleEn, dateStart: ev.dateStart, dateBasis: ev.dateBasis, said: ev.said, evidence: ev.evidence });
      }
    }

    // "mentioned together": named entities in the same or the next turn, not the witness themself
    const order = t.en.turns.map((x) => `${x.session}#${x.i}`);
    for (let k = 0; k < order.length; k++) {
      const here = new Set([...(perTurn.get(order[k]) || []), ...(perTurn.get(order[k + 1]) || [])]);
      here.delete(own);
      const ids = [...here];
      for (let a = 0; a < ids.length; a++) for (let b = 0; b < ids.length; b++) {
        if (a === b) continue;
        const tg = node(ids[a]).together;
        const v = tg.get(ids[b]) || { n: 0, witnesses: new Set() };
        v.n++; v.witnesses.add(w.id);
        tg.set(ids[b], v);
      }
    }

    // the reader: English and Hebrew rows, aligned turn by turn
    const enSet = new Map(t.en.turns.map((x) => [`${x.session}#${x.i}`, x]));
    const heSet = new Map(t.he.turns.map((x) => [`${x.session}#${x.i}`, x]));
    const sessions = [...new Set([...t.en.turns, ...t.he.turns].map((x) => x.session))].sort((a, b) => a - b);
    const rows = [];
    for (const s of sessions) {
      for (const [e, h] of alignment(s)) {
        const en = e !== null ? enSet.get(`${s}#${e}`) : null;
        const he = h !== null ? heSet.get(`${s}#${h}`) : null;
        if (!en && !he) continue;
        const row = {};
        if (en) {
          const mk = (marksEn.get(`${s}#${en.i}`) || []).sort((a, b) => a[0] - b[0]);
          stats.enMarks += mk.length;
          row.en = { s, i: en.i, sp: en.speaker, k: en.kind, text: en.text, ...(en.interruption ? { int: en.interruption } : {}), marks: mk };
        }
        if (he) {
          const taken = [], mk = [];
          for (const [, , id] of row.en?.marks || []) {
            if (id.startsWith("local:")) continue;
            let f = null;
            for (const sp of [entityById.get(id)?.nameHe, ...(heSpell.get(id) || [])]) if (!f && sp) f = heFind(he.text, sp, taken);
            if (f) { taken.push([f.a, f.b]); mk.push([f.a, f.b, id, f.how]); stats.heMarks++; } else stats.heMissed++;
          }
          row.he = { s, i: he.i, sp: he.speaker, k: he.kind, text: he.text, page: he.page, ...(he.interruption ? { int: he.interruption } : {}), marks: mk.sort((a, b) => a[0] - b[0]) };
        }
        rows.push(row);
      }
    }
    const mentioned = new Map();
    for (const r of rows) for (const [, , id] of r.en?.marks || []) if (!id.startsWith("local:")) mentioned.set(id, (mentioned.get(id) || 0) + 1);
    const reader = {
      witnessId: w.id, nameEn: w.english, nameHe: w.hebrew, role: w.role || "WITNESS", entityId: own, sessions,
      card: x.card, segments: { en: t.en.segments, he: t.he.segments },
      source: { en: "Nizkor Project transcript", he: "Israel State Archives, published Hebrew protocol" },
      rows, facts, events,
      entities: [...mentioned.entries()].sort((a, b) => b[1] - a[1]).map(([id, n]) => ({ id, nameEn: entityById.get(id)?.nameEn, nameHe: entityById.get(id)?.nameHe, group: entityById.get(id)?.group, n })),
      locals: [...new Map([...local.values()].filter((v) => !v.named).map((v) => [v.id, { id: v.id, name: v.name, type: v.type }])).values()],
      quoteCheck: x.quoteCheck
    };
    readers.push([w.id, reader]);
    index.witnesses.push({ id: w.id, nameEn: w.english, nameHe: w.hebrew, role: reader.role, sessions, entityId: own,
      summaryEn: x.card.summaryEn, roleInTrial: x.card.roleInTrial, topics: x.card.topics, turns: rows.length });
  }

  // an exhibit whose numbered parts now have their own records keeps only its own names
  for (const id of splitFrom) {
    const e = entityById.get(id);
    e.aliases = (e.aliases || []).filter((a) => !EXHIBIT_PART.test(a));
    e.nameEn = e.nameEn.replace(/\s*\(\s*\d+\s*\)$/, "");
    if (e.nameHe) e.nameHe = e.nameHe.replace(/\s*\(\s*\d+\s*\)$/, "");
  }

  // ------------------------------------------------------------------ records
  const witnessOfEntity = new Map([...witnessEntity.entries()].map(([w, e]) => [e, w]));
  // one record per name: resolve.mjs splits large candidate groups into pieces and gave a second
  // record of an existing name a "-2" id. Records with the same group and name (not the ones kept
  // apart per testimony, whose id ends in the witness id) are merged into the one more witnesses name.
  const scopedId = (id) => backbone.witnesses.some((w) => id.endsWith(`-${w.id}`));
  const sameName = new Map();
  for (const e of entities) {
    if (!acc.has(e.id) || scopedId(e.id)) continue;
    // a bare surname keeps its rank: Obersturmfuehrer Mueller (Plaszow) is not Oberfuehrer Mueller
    const bare = e.group === "PERSON" && !personFold(e.nameEn).includes(" ");
    const k = `${e.group}|${e.group === "PERSON" && !bare ? personFold(e.nameEn) : fold(e.nameEn)}`;
    (sameName.get(k) || sameName.set(k, []).get(k)).push(e.id);
  }
  const mergedInto = new Map();
  for (const ids of sameName.values()) {
    if (ids.length < 2) continue;
    const keep = ids.sort((a, b) => acc.get(b).witnesses.size - acc.get(a).witnesses.size)[0];
    const K = acc.get(keep);
    for (const id of ids.slice(1)) {
      const D = acc.get(id);
      K.evidence.push(...D.evidence.slice(0, Math.max(0, EVIDENCE_MAX - K.evidence.length)));
      K.evidenceTotal = (K.evidenceTotal || 0) + (D.evidenceTotal || 0);
      for (const [t, c] of Object.entries(D.types)) K.types[t] = (K.types[t] || 0) + c;
      for (const [w, c] of D.witnesses) K.witnesses.set(w, (K.witnesses.get(w) || 0) + c);
      for (const [s, ws] of D.summaries) K.summaries.set(s, (K.summaries.get(s) || []).concat(ws));
      for (const [o, v] of D.together) if (!K.together.has(o)) K.together.set(o, v);
      K.facts.push(...D.facts); K.events.push(...D.events);
      acc.delete(id); mergedInto.set(id, keep);
    }
  }
  const canon = (id) => mergedInto.get(id) || id;
  for (const [id, n] of acc) {
    for (const f of n.facts) if (f.other) f.other = canon(f.other);
    n.facts = n.facts.filter((f) => f.other !== id); // the two ends turned out to be one record
    n.together = new Map([...n.together].map(([o, v]) => [canon(o), v]));
  }
  stats.mergedSameName = mergedInto.size;
  const groupOf = new Map();
  // an id of a merged record, anywhere in a document, becomes the id it was merged into
  const remapIds = (json) => mergedInto.size ? json.replace(/"([a-z]+-[^"]+)"/g, (m, id) => (mergedInto.has(id) ? `"${mergedInto.get(id)}"` : m)) : json;
  for (const e of entities) {
    const n = acc.get(e.id);
    if (!n) continue;
    const type = Object.entries(n.types).sort((a, b) => b[1] - a[1])[0]?.[0] || "";
    const summaries = [...n.summaries.entries()].sort((a, b) => new Set(b[1]).size - new Set(a[1]).size || b[1].length - a[1].length).slice(0, 3).map(([s]) => s);
    const together = [...n.together.entries()]
      .map(([id, v]) => ({ id, nameEn: entityById.get(id)?.nameEn, group: entityById.get(id)?.group, n: v.n, witnesses: v.witnesses.size })).filter((x) => x.id !== e.id)
      .sort((a, b) => b.witnesses - a.witnesses || b.n - a.n).slice(0, TOGETHER_MAX);
    const group = displayGroup(e.group, type.split("/")[0]);
    groupOf.set(e.id, group);
    const rec = {
      id: e.id, group, type: type.split("/")[0], subtypes: Object.keys(n.types).map((t) => t.split("/")[1]).filter(Boolean),
      nameEn: e.nameEn, nameHe: e.nameHe, aliases: e.aliases, resolvedBy: e.how,
      witnessId: witnessOfEntity.get(e.id) || null,
      summaries, mentions: n.evidenceTotal, witnesses: [...n.witnesses.entries()].map(([id, c]) => ({ id, nameEn: witnessById.get(id)?.english, n: c })).sort((a, b) => b.n - a.n),
      evidence: n.evidence, facts: n.facts, events: n.events,
      together, togetherNote: "mentioned in the same or the next turn of a testimony; not a stated relationship"
    };
    fs.writeFileSync(path.join(OUT, "records", `${e.id}.json`), JSON.stringify(rec));
    index.entities.push({ id: e.id, group, type: rec.type, nameEn: e.nameEn, nameHe: e.nameHe, aliases: e.aliases.slice(0, 8),
      mentions: rec.mentions, witnesses: rec.witnesses.length, witnessId: rec.witnessId, summary: summaries[0] || "" });
  }
  index.entities.sort((a, b) => b.witnesses - a.witnesses || b.mentions - a.mentions);

  for (const [wid, reader] of readers) {
    const merged = new Map();
    for (const x of reader.entities) {
      const id = canon(x.id), y = merged.get(id);
      if (y) y.n += x.n; else merged.set(id, { ...x, id, group: groupOf.get(id) || x.group });
    }
    reader.facts = reader.facts.filter((f) => {
      const self = f.object && canon(f.subject) === canon(f.object);
      if (self) { held.push({ w: wid, why: "SELF_REFERENCE", fact: f, next: null }); stats.heldSELF_REFERENCE++; stats.facts--; }
      return !self;
    });
    reader.entities = [...merged.values()].sort((a, b) => b.n - a.n);
    fs.writeFileSync(path.join(OUT, "testimonies", `${wid}.json`), remapIds(JSON.stringify(reader)));
  }

  // ------------------------------------------------------------------ old site ids
  const old = read(path.join(ROOT, "app/public/data/entities-consolidated.json"));
  const bySite = new Map(backbone.witnesses.filter((w) => w.siteKey).map((w) => [w.siteKey, w.id]));
  const byNameKey = new Map();
  for (const e of entities) for (const nm of [e.nameEn, ...e.aliases]) {
    const k = `${e.group}:${e.group === "PERSON" ? personFold(nm) : fold(nm)}`;
    if (!byNameKey.has(k)) byNameKey.set(k, e.id);
  }
  const map = {}, unmapped = {};
  const OLDGROUP = { PERSON: "PERSON", LOCATION: "PLACE", ORGANIZATION: "ORG" };
  for (const o of old.nodes) {
    let to = null;
    if (o.type === "SESSION") to = `session:${o.number ?? o.session ?? String(o.id).replace(/\D/g, "")}`;
    else if (o.testimony?.en) to = bySite.has(path.basename(o.testimony.en, ".md")) ? `witness:${bySite.get(path.basename(o.testimony.en, ".md"))}` : null;
    else if (o.type === "TESTIMONY" && o.filePath) to = bySite.has(path.basename(o.filePath, ".md")) ? `witness:${bySite.get(path.basename(o.filePath, ".md"))}` : null;
    if (!to && OLDGROUP[o.type]) {
      const g = OLDGROUP[o.type];
      const id = byNameKey.get(`${g}:${g === "PERSON" ? personFold(o.name) : fold(o.name)}`) || keyTo[`${g}:${g === "PERSON" ? personFold(o.name) : fold(o.name)}`];
      if (id) to = `entity:${id}`;
    }
    if (o.isWitness && !to) {
      const w = backbone.witnesses.find((w) => fold(w.english) === fold(o.name) || fold(w.siteName || "") === fold(o.name));
      if (w) to = `witness:${w.id}`;
    }
    if (to) map[o.id] = to; else unmapped[o.type] = (unmapped[o.type] || 0) + 1;
  }
  for (const k of Object.keys(map)) map[k] = map[k].replace(/^entity:(.+)$/, (m, id) => `entity:${canon(id)}`);
  for (const [from, to] of mergedInto) map[from] = `entity:${to}`;
  fs.writeFileSync(path.join(OUT, "old-id-map.json"), JSON.stringify({ map, unmapped }, null, 1));

  const manifest = {
    builtAt: new Date().toISOString(), witnesses: index.witnesses.length, entities: index.entities.length,
    byGroup: index.entities.reduce((a, e) => ({ ...a, [e.group]: (a[e.group] || 0) + 1 }), {}),
    multiWitnessEntities: index.entities.filter((e) => e.witnesses > 1).length,
    oldIds: { mapped: Object.keys(map).length, unmapped }, stats
  };
  fs.writeFileSync(path.join(OUT, "index.json"), JSON.stringify(index));
  fs.writeFileSync(path.join(OUT, "manifest.json"), JSON.stringify(manifest, null, 1));
  fs.writeFileSync(path.join(WORK, "graph-set-aside.json"), JSON.stringify(ungrounded, null, 1));
  fs.writeFileSync(path.join(WORK, "graph-held.json"), JSON.stringify(held, null, 1));
  console.error(JSON.stringify(manifest, null, 1));
}

main();
