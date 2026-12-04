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
import { fold, personFold, resolutionKey } from "./lib/names.mjs";

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const WORK = path.join(ROOT, "pipeline/work");
const OUT = path.join(WORK, "public");
const read = (p) => JSON.parse(fs.readFileSync(p, "utf8"));
const pad = (n) => String(n).padStart(3, "0");
const TOGETHER_MAX = 12;
const EVIDENCE_MAX = 300;

const backbone = read(path.join(WORK, "backbone.json"));
const witnessById = new Map(backbone.witnesses.map((w) => [w.id, w]));
const { entities, keyTo } = read(path.join(WORK, "resolve/entities.json"));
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
const ref = (witnessId, at, quote) => ({ w: witnessId, s: at.session, t: at.turn, a: at.start, b: at.end, q: quote });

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
  fs.rmSync(OUT, { recursive: true, force: true });
  fs.mkdirSync(path.join(OUT, "records"), { recursive: true });
  fs.mkdirSync(path.join(OUT, "testimonies"), { recursive: true });
  const witnessEntity = new Map(); // witnessId -> entityId
  const stats = { testimonies: 0, enMarks: 0, heMarks: 0, heMissed: 0, facts: 0, factsSkippedUnnamed: 0, events: 0 };
  const index = { witnesses: [], entities: [] };

  for (const w of backbone.witnesses) {
    const tf = path.join(WORK, "testimonies", `${w.id}.json`);
    const xf = path.join(WORK, "extract", `${w.id}.json`);
    if (!fs.existsSync(tf) || !fs.existsSync(xf)) continue;
    const t = read(tf), x = read(xf);
    stats.testimonies++;

    // mention -> entity (named) or a passage-local id (unnamed); by passage and local key
    const local = new Map(); // `${passageId}|${localKey}` -> {id, name, type}
    const marksEn = new Map(); // `${s}#${i}` -> [[a,b,id]]
    const perTurn = new Map(); // `${s}#${i}` -> Set(entityId), for "mentioned together"
    const ownCounts = new Map();
    for (const p of x.extraction) {
      for (const m of p.mentions) {
        if (!m.at) continue;
        const rk = resolutionKey(m, w.id);
        const id = rk ? keyTo[rk] || null : null;
        const lid = id || `local:${p.passageId}:${m.localKey}`;
        local.set(`${p.passageId}|${m.localKey}`, { id: lid, named: Boolean(id), name: m.displayNameEn, type: m.entityType });
        const k = `${m.at.session}#${m.at.turn}`;
        marksEn.set(k, [...(marksEn.get(k) || []), [m.at.start, m.at.end, lid]]);
        if (!id) continue;
        if (m.subtype === "WITNESS") ownCounts.set(id, (ownCounts.get(id) || 0) + 1);
        const n = node(id);
        if (n.evidence.length < EVIDENCE_MAX) n.evidence.push(ref(w.id, m.at, m.evidenceQuote));
        n.evidenceTotal = (n.evidenceTotal || 0) + 1;
        n.types[`${m.entityType}/${m.subtype}`] = (n.types[`${m.entityType}/${m.subtype}`] || 0) + 1;
        n.witnesses.set(w.id, (n.witnesses.get(w.id) || 0) + 1);
        if (m.summaryEn && m.confidence !== "LOW") n.summaries.set(m.summaryEn, (n.summaries.get(m.summaryEn) || []).concat(w.id));
        perTurn.set(k, (perTurn.get(k) || new Set()).add(id));
      }
    }
    const own = [...ownCounts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] || null;
    if (own) witnessEntity.set(w.id, own);

    // facts (claims) and events, mapped to entities
    const facts = [], events = [];
    for (const p of x.extraction) {
      const L = (k) => local.get(`${p.passageId}|${k}`);
      for (const c of p.claims) {
        const s = L(c.subjectLocalKey), o = c.objectLocalKey ? L(c.objectLocalKey) : null;
        if (!s) continue;
        const fact = { subject: s.id, subjectName: s.name, predicate: c.predicate, object: o?.id || null, objectName: o?.name || c.objectLiteralEn,
          confidence: c.confidence, evidence: c.at ? ref(w.id, c.at, c.evidenceQuote) : null, question: c.question || null };
        facts.push(fact);
        stats.facts++;
        if (!s.named || (o && !o.named)) { stats.factsSkippedUnnamed++; continue; }
        node(s.id).facts.push({ dir: "out", predicate: c.predicate, other: o?.id || null, literal: o ? null : c.objectLiteralEn, confidence: c.confidence, evidence: fact.evidence, question: fact.question });
        if (o) node(o.id).facts.push({ dir: "in", predicate: c.predicate, other: s.id, literal: null, confidence: c.confidence, evidence: fact.evidence, question: fact.question });
      }
      for (const e of p.events) {
        const parts = e.participants.map((q) => ({ ...q, ref: L(q.entityLocalKey) })).filter((q) => q.ref);
        const place = e.placeLocalKey ? L(e.placeLocalKey) : null;
        const ev = { id: `ev-${w.id}-${events.length + 1}`, type: e.eventType, titleEn: e.titleEn, summaryEn: e.summaryEn, dateStart: e.dateStart, dateEnd: e.dateEnd,
          dateText: e.dateTextOriginal, place: place?.id || null, placeName: place?.name || null,
          participants: parts.map((q) => ({ id: q.ref.id, name: q.ref.name, role: q.role })), confidence: e.confidence,
          evidence: e.at ? ref(w.id, e.at, e.evidenceQuote) : null, question: e.question || null };
        events.push(ev);
        stats.events++;
        for (const q of parts) if (q.ref.named) node(q.ref.id).events.push({ event: ev.id, witness: w.id, role: q.role, type: ev.type, titleEn: ev.titleEn, dateStart: ev.dateStart, evidence: ev.evidence });
        if (place?.named) node(place.id).events.push({ event: ev.id, witness: w.id, role: "PLACE", type: ev.type, titleEn: ev.titleEn, dateStart: ev.dateStart, evidence: ev.evidence });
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
            const f = heFind(he.text, entityById.get(id)?.nameHe, taken);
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
    fs.writeFileSync(path.join(OUT, "testimonies", `${w.id}.json`), JSON.stringify(reader));
    index.witnesses.push({ id: w.id, nameEn: w.english, nameHe: w.hebrew, role: reader.role, sessions, entityId: own,
      summaryEn: x.card.summaryEn, roleInTrial: x.card.roleInTrial, topics: x.card.topics, turns: rows.length });
  }

  // ------------------------------------------------------------------ records
  const witnessOfEntity = new Map([...witnessEntity.entries()].map(([w, e]) => [e, w]));
  for (const e of entities) {
    const n = acc.get(e.id);
    if (!n) continue;
    const type = Object.entries(n.types).sort((a, b) => b[1] - a[1])[0]?.[0] || "";
    const summaries = [...n.summaries.entries()].sort((a, b) => new Set(b[1]).size - new Set(a[1]).size || b[1].length - a[1].length).slice(0, 3).map(([s]) => s);
    const together = [...n.together.entries()]
      .map(([id, v]) => ({ id, nameEn: entityById.get(id)?.nameEn, group: entityById.get(id)?.group, n: v.n, witnesses: v.witnesses.size }))
      .sort((a, b) => b.witnesses - a.witnesses || b.n - a.n).slice(0, TOGETHER_MAX);
    const rec = {
      id: e.id, group: e.group, type: type.split("/")[0], subtypes: Object.keys(n.types).map((t) => t.split("/")[1]).filter(Boolean),
      nameEn: e.nameEn, nameHe: e.nameHe, aliases: e.aliases, resolvedBy: e.how,
      witnessId: witnessOfEntity.get(e.id) || null,
      summaries, mentions: n.evidenceTotal, witnesses: [...n.witnesses.entries()].map(([id, c]) => ({ id, nameEn: witnessById.get(id)?.english, n: c })).sort((a, b) => b.n - a.n),
      evidence: n.evidence, facts: n.facts, events: n.events,
      together, togetherNote: "mentioned in the same or the next turn of a testimony; not a stated relationship"
    };
    fs.writeFileSync(path.join(OUT, "records", `${e.id}.json`), JSON.stringify(rec));
    index.entities.push({ id: e.id, group: e.group, type: rec.type, nameEn: e.nameEn, nameHe: e.nameHe, aliases: e.aliases.slice(0, 8),
      mentions: rec.mentions, witnesses: rec.witnesses.length, witnessId: rec.witnessId, summary: summaries[0] || "" });
  }
  index.entities.sort((a, b) => b.witnesses - a.witnesses || b.mentions - a.mentions);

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
  fs.writeFileSync(path.join(OUT, "old-id-map.json"), JSON.stringify({ map, unmapped }, null, 1));

  const manifest = {
    builtAt: new Date().toISOString(), witnesses: index.witnesses.length, entities: index.entities.length,
    byGroup: index.entities.reduce((a, e) => ({ ...a, [e.group]: (a[e.group] || 0) + 1 }), {}),
    multiWitnessEntities: index.entities.filter((e) => e.witnesses > 1).length,
    oldIds: { mapped: Object.keys(map).length, unmapped }, stats
  };
  fs.writeFileSync(path.join(OUT, "index.json"), JSON.stringify(index));
  fs.writeFileSync(path.join(OUT, "manifest.json"), JSON.stringify(manifest, null, 1));
  console.error(JSON.stringify(manifest, null, 1));
}

main();
