#!/usr/bin/env node
/**
 * Where each testimony starts and ends, per session and language.
 *
 *   node --import ./pipeline/lib/openai-meter.mjs pipeline/boundaries.mjs --sessions 20,27 [--lang en,he]
 *
 * 1. Deterministic markers on every turn (witness called, sworn, "your name?",
 *    "Witness X:" labels, "you have concluded your testimony", oath reminders).
 * 2. A judge model reads the numbered turns plus the expected witnesses from the
 *    backbone (Renana's sheet) and returns testimony segments with turn ranges.
 *    gpt-6-luna first, as kehilot's bulk stage; a session whose result fails the
 *    gates is re-judged once by gpt-5.6-terra (flex), as kehilot's escalation.
 * 3. Gates: order, no overlap, starts near a marker, no other witness's label
 *    inside a segment, the witness's own label present.
 *
 * Writes pipeline/work/boundaries/<NNN>.<lang>.json (cached by input checksum).
 */
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const WORK = path.join(ROOT, "pipeline/work");
const OUT = path.join(WORK, "boundaries");
const PROMPT_VERSION = "eichmann-boundaries-v2";  // refine/gates may change without a new judge run: cached outputs are re-checked
const BULK = { model: process.env.BULK_MODEL || "gpt-6-luna", tier: "default", effort: "low" };
const ESCALATE = { model: "gpt-5.6-terra", tier: "flex", effort: "medium" };

const args = Object.fromEntries(process.argv.slice(2).map((a, i, all) => a.startsWith("--") ? [a.slice(2), all[i + 1]] : null).filter(Boolean));
const backbone = JSON.parse(fs.readFileSync(path.join(WORK, "backbone.json"), "utf8"));
const byId = Object.fromEntries(backbone.witnesses.map((w) => [w.id, w]));
const langs = (args.lang || "en,he").split(",");
const sessions = args.sessions ? args.sessions.split(",").map(Number) : Object.keys(backbone.sessions).map(Number).sort((a, b) => a - b);
const concurrency = Number(args.concurrency || 6);

// ------------------------------------------------------------------ markers
const MARK = {
  en: [
    ["CALL", (t) => (t.kind === "SPEAKER" && /\b(call|calling|next witness|witness is|we shall now hear|summon)\b/i.test(t.text) && /witness|call/i.test(t.text)) || /Tell the Accused to stand up|case for the Defen[cs]e will begin/i.test(t.text)],
    ["SWORN", (t) => (/Accused/i.test(t.speaker) && /\bI swear by God\b|wish to be sworn|statement on oath/i.test(t.text)) || /\[(the )?witness (is sworn|makes an affirmation|affirms|takes the oath)/i.test(t.text) || (t.kind === "STAGE" && /sworn|affirm/i.test(t.text))],
    ["NAME_Q", (t) => t.kind === "SPEAKER" && /^Presiding Judge/i.test(t.speaker) && /your (full )?names?\b/i.test(t.text)],
    ["OATH_REMINDER", (t) => /still (under|bound by) (the |your )?(oath|affirmation)|remind(ed)? .{0,30}(oath|affirmation)/i.test(t.text)],
    ["END", (t) => /(concluded|completed|finished|ended) (your|his|her) (testimony|evidence)|you may (now )?(step down|go)|thank you,? (mr\.?|mrs\.?|dr\.?|ms\.?|professor|judge)? ?[A-Z][a-z]+[,.]? (you have|that is all)/i.test(t.text)],
    ["WITNESS_LABEL", (t) => t.kind === "SPEAKER" && /^Witness\b/i.test(t.speaker)]
  ],
  he: [
    ["CALL", (t) => /(קורא|אקרא|נקרא|מזמין|אזמין)\s+(עכשיו|עתה|כעת)\s+(כ?עד|ל|את)|להשמיע (עכשיו |עתה )?את עדות|הגד לנאשם לקום|מתחילה פרשת ההגנה|העד(ה)? הבא(ה)?|מזמין|אזמין|נזמין|עולה על דוכן העדים|אקרא ל|קורא ל|קורא את|לקרוא ל|נשמע (עכשיו )?את/.test(t.text)],
    ["SWORN", (t) => (t.speaker === "הנאשם" && /נשבע|בשבועה/.test(t.text)) || /(העד|העדה) (מושבע|הושבע|מצהיר|מצהירה|נשבע|נשבעת)/.test(t.text) || (t.kind === "STAGE" && /מושבע|הושבע|מצהיר/.test(t.text))],
    ["NAME_Q", (t) => t.kind === "SPEAKER" && /^אב בית הדין/.test(t.speaker) && /(שמך|שמו המלא|מה שמך)/.test(t.text)],
    ["OATH_REMINDER", (t) => /עדיין (מוזהר|מושבע|בשבועה|כפוף)|אתה מוזהר|את מוזהרת/.test(t.text)],
    ["END", (t) => /(סיימת|סיים|סיימה|גמרת) את עדות|תודה לך.{0,40}(סיימת|גמרת)|אתה משוחרר|את משוחררת/.test(t.text)],
    ["WITNESS_LABEL", (t) => t.kind === "SPEAKER" && /^העד(ה)?\s/.test(t.speaker)]
  ]
};

function markTurns(turns, lang) {
  return turns.map((t) => MARK[lang].filter(([, test]) => test(t)).map(([name]) => name));
}

function compact(t, marks, lang) {
  const limit = marks.length ? 520 : 200;
  const text = t.text.replace(/\s+/g, " ");
  const cut = text.length > limit ? `${text.slice(0, limit)}…` : text;
  return `${t.i}|${t.kind}|${t.speaker || "-"}|${marks.join(",") || "-"}|${cut}`;
}

// ------------------------------------------------------------------ model call
const SCHEMA = {
  type: "object", additionalProperties: false,
  properties: {
    segments: {
      type: "array",
      items: {
        type: "object", additionalProperties: false,
        properties: {
          witnessId: { type: "string" },
          startTurn: { type: "integer" },
          endTurn: { type: "integer" },
          part: { type: "string", enum: ["COMPLETE", "BEGINS_HERE_CONTINUES_LATER", "CONTINUES_FROM_EARLIER", "CONTINUES_FROM_EARLIER_AND_LATER", "RECALLED"] },
          startEvidence: { type: "string" },
          endEvidence: { type: "string" },
          interruptions: {
            type: "array",
            items: {
              type: "object", additionalProperties: false,
              properties: { startTurn: { type: "integer" }, endTurn: { type: "integer" }, reason: { type: "string" } },
              required: ["startTurn", "endTurn", "reason"]
            }
          },
          confidence: { type: "string", enum: ["HIGH", "MEDIUM", "LOW"] }
        },
        required: ["witnessId", "startTurn", "endTurn", "part", "startEvidence", "endEvidence", "interruptions", "confidence"]
      }
    },
    unexpectedWitnesses: {
      type: "array",
      items: {
        type: "object", additionalProperties: false,
        properties: { name: { type: "string" }, startTurn: { type: "integer" }, endTurn: { type: "integer" } },
        required: ["name", "startTurn", "endTurn"]
      }
    },
    notes: { type: "string" }
  },
  required: ["segments", "unexpectedWitnesses", "notes"]
};

const INSTRUCTIONS = `You mark where witness testimonies start and end in one session of the 1961 Eichmann trial transcript.
Input: the expected witnesses for this session (from a hand-made index; ids, names, and every session each one appears in), and the session as numbered turns: index|kind|speaker|markers|text. kind is SPEAKER (labelled speaker), Q or A (question/answer lines of an examination), or STAGE (a bracketed direction). markers are hints found by rules: CALL (a witness is called), SWORN (sworn or affirms), NAME_Q (the judge asks the name), OATH_REMINDER, END (testimony concluded), WITNESS_LABEL.
A testimony segment STARTS at the turn where that witness is called to the stand (the prosecutor's "I call the witness…" turn, or the swearing-in if there is no call) and ENDS at the last turn that belongs to that witness's appearance: examination in chief, cross-examination by Dr. Servatius, the judges' questions, re-examination, and the court's closing words to the witness ("Thank you, you have concluded your testimony").
Rules:
- Use only the witness ids given. Return the segments in the order they occur. Segments of different witnesses never overlap.
- Documents submitted or read by counsel between witnesses, legal argument and procedural business are NOT part of any testimony: leave them outside segments. If such material interrupts a testimony and the same witness then continues, keep one segment and list the interruption.
- A witness whose sessions list includes earlier sessions may continue from the start of this session (part CONTINUES_FROM_EARLIER, startTurn = first turn of the continued examination). One whose list includes later sessions may run to the end of this session (BEGINS_HERE_CONTINUES_LATER). A witness called back after leaving the stand is RECALLED.
- If a listed witness does not testify in this session, omit them. If someone else testifies who is not listed, report them in unexpectedWitnesses.
- startEvidence and endEvidence: a short exact quote from the start and end turns.
- Q and A lines inside a segment belong to that witness; a turn labelled with another witness's name is strong evidence of a boundary.
- An expected witness with role ACCUSED is Adolf Eichmann testifying on oath in his own defence (sessions 75-107). His turns are labelled Accused / הנאשם, besides Q and A. His testimony starts when the court tells him to rise and he elects to testify on oath (session 75), and ends after the last question put to him (session 107). Examination by his counsel Dr. Servatius, cross-examination by the Attorney General and the judges' questions are all part of it; documents submitted and legal argument during it are interruptions. A session that opens with him still on the stand is CONTINUES_FROM_EARLIER (or _AND_LATER).`;

function apiKey() { return process.env.OPENAI_API_KEY || "sk-proxy"; }

async function judge({ session, lang, turns, marks, expected, cfg }) {
  const input = JSON.stringify({
    session, language: lang === "he" ? "Hebrew" : "English",
    expectedWitnesses: expected.map((w) => ({ id: w.id, english: w.english, hebrew: w.hebrew, variants: w.variants, sessions: w.sessions, fromHandIndex: !w.backboneSource, role: w.role })),
    turns: turns.map((t, k) => compact(t, marks[k], lang)).join("\n")
  });
  const body = {
    model: cfg.model, service_tier: cfg.tier, store: false,
    reasoning: { effort: cfg.effort },
    prompt_cache_key: `eichmann:${PROMPT_VERSION}:${cfg.model}`,
    max_output_tokens: 24000,
    instructions: INSTRUCTIONS, input,
    text: { verbosity: "low", format: { type: "json_schema", name: "testimony_boundaries", strict: true, schema: SCHEMA } }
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
        return { model: data.model, tier: data.service_tier, usage: data.usage, output: JSON.parse(text) };
      }
      last = new Error(`OpenAI ${res.status}: ${(await res.text()).slice(0, 500)}`);
      if (![408, 409, 429, 500, 502, 503, 504].includes(res.status)) break;
    } catch (e) { last = e; if (/refused/.test(e.message)) break; }
    await new Promise((r) => setTimeout(r, 1500 * 2 ** attempt));
  }
  throw last;
}

// ------------------------------------------------------------------ gates
function surnameTokens(w, lang) {
  const names = lang === "he" ? [w.hebrew, ...w.variants.filter((v) => /[֐-׿]/.test(v))] : [w.english, w.sheetName || "", ...w.variants.filter((v) => /[A-Za-z]/.test(v))];
  return [...new Set(names.filter(Boolean).map((n) => n.replace(/[()'"״׳.-]/g, " ").trim().split(/\s+/).pop()).filter((s) => s && s.length > 2))];
}

const foldName = (x) => (x || "").toLowerCase().replace(/^(witness|the witness|העדה?)\s+/, "").replace(/[()'"״׳.,-]/g, " ").replace(/\s+/g, " ").trim();

// Which expected witness a "Witness X" label names. Two witnesses can share a
// surname (father and son, husband and wife), so every label token counts:
// "Witness M. Grynszpan" belongs to Mordechai, not Zyndel. A tie is ambiguous,
// neither own nor foreign.
function labelOwner(turn, expected, lang) {
  if (turn.kind !== "SPEAKER") return null;
  if (/^(The )?Accused$/i.test(turn.speaker) || turn.speaker === "הנאשם") return expected.find((w) => w.role === "ACCUSED")?.id || null;
  const m = lang === "en" ? turn.speaker.match(/^Witness\s+(.+)$/i) : turn.speaker.match(/^העדה?\s+(.+)$/);
  if (!m) return null;
  const label = foldName(m[1]);
  const toks = label.split(" ").filter(Boolean);
  const scored = [];
  // Hebrew marks gender on the label itself: העד (m.) / העדה (f.).
  const labelFemale = lang === "he" ? /^העדה\s/.test(turn.speaker) : null;
  const female = (w) => w.variants.some((v) => /^(העדה|גברת|גב׳|הגב׳)\s/.test(v)) ? true : w.variants.some((v) => /^(העד|מר)\s/.test(v)) ? false : null;
  for (const w of expected) {
    if (labelFemale !== null && female(w) !== null && female(w) !== labelFemale) continue;
    const surnameHit = surnameTokens(w, lang).some((sn) => {
      const a = foldName(sn);
      return label.includes(a) || a.includes(label) || (a.length > 4 && label.slice(0, 4) === a.slice(0, 4));
    });
    if (!surnameHit) continue;
    const names = (lang === "he" ? [w.hebrew, ...w.variants.filter((v) => /[֐-׿]/.test(v))] : [w.english, w.sheetName, ...w.variants.filter((v) => /[A-Za-z]/.test(v))]).filter(Boolean).map(foldName);
    const nameToks = new Set(names.flatMap((n) => n.split(" ")));
    let score = 1 + toks.filter((t) => [...nameToks].some((n) => n === t || (t.length === 1 && n.startsWith(t)))).length;
    if (names.includes(label)) score += 10;
    scored.push([score, w.id]);
  }
  if (!scored.length) return "?";
  scored.sort((a, b) => b[0] - a[0]);
  if (scored.length > 1 && scored[0][0] === scored[1][0]) return "?";
  return scored[0][1];
}

function gates({ result, turns, marks, expected, lang }) {
  const problems = [];
  const segs = result.segments;
  const known = new Set(expected.map((w) => w.id));
  for (const s of segs) {
    if (!known.has(s.witnessId)) problems.push(`unknown witness ${s.witnessId}`);
    if (s.startTurn < 0 || s.endTurn >= turns.length || s.startTurn > s.endTurn) problems.push(`${s.witnessId}: bad range ${s.startTurn}-${s.endTurn}`);
  }
  for (let k = 1; k < segs.length; k++) {
    const shared = segs[k].startTurn === segs[k - 1].endTurn && segs[k].startChar > 0; // one turn closes one testimony and calls the next
    if (segs[k].startTurn <= segs[k - 1].endTurn && !shared) problems.push(`overlap ${segs[k - 1].witnessId}/${segs[k].witnessId}`);
  }
  for (const s of segs) {
    const inInterruption = (i) => s.interruptions.some((x) => i >= x.startTurn && i <= x.endTurn);
    let own = 0;
    for (let i = s.startTurn; i <= s.endTurn && i < turns.length; i++) {
      if (inInterruption(i)) continue;
      const owner = labelOwner(turns[i], expected, lang);
      if (owner === s.witnessId) own++;
      else if (owner && owner !== "?") problems.push(`${s.witnessId}: turn ${i} is labelled as ${owner}`);
    }
    const hasQA = turns.slice(s.startTurn, s.endTurn + 1).some((t) => t.kind === "A");
    if (!own && !hasQA) problems.push(`${s.witnessId}: no answers or own label inside segment`);
    if (s.part === "COMPLETE" || s.part === "BEGINS_HERE_CONTINUES_LATER") {
      const near = marks.slice(Math.max(0, s.startTurn - 2), s.startTurn + 6).some((m) => m.some((x) => ["CALL", "SWORN", "NAME_Q", "OATH_REMINDER"].includes(x)));
      if (!near) problems.push(`${s.witnessId}: start ${s.startTurn} has no call/oath marker nearby`);
    }
  }
  return problems;
}

// ------------------------------------------------------------------ refine
// Rules, not the model, decide the exact start: the turn holding the call to the
// stand (often the tail of a long turn about documents), and the character where
// the calling sentence begins. The end extends to the court's closing words.
const CALL_SENTENCE = {
  en: /[^.?!]*\b(I (shall |will |now |would like to |wish to )*(now )?call|next witness|calling the witness|we (shall|will) (now )?(hear|call))[^.?!]*[.?!]?/i,
  he: /[^.?!]*(אקרא|אזמין|נזמין|קורא ל|מזמין את|העד(ה)? הבא(ה)?|עולה על דוכן)[^.?!]*[.?!]?/
};
function refine(result, turns, marks, lang) {
  // A witness called straight back ("sorry, come back") is one appearance.
  const merged = [];
  for (const s of result.segments) {
    const p = merged.at(-1);
    if (p && p.witnessId === s.witnessId && s.startTurn - p.endTurn <= 3) {
      p.endTurn = Math.max(p.endTurn, s.endTurn);
      p.endEvidence = s.endEvidence;
      p.interruptions.push(...s.interruptions);
      if (s.part === "BEGINS_HERE_CONTINUES_LATER" || s.part === "CONTINUES_FROM_EARLIER_AND_LATER") p.part = p.part === "CONTINUES_FROM_EARLIER" ? "CONTINUES_FROM_EARLIER_AND_LATER" : "BEGINS_HERE_CONTINUES_LATER";
      continue;
    }
    merged.push(s);
  }
  result.segments = merged;
  for (const s of result.segments) {
    s.startChar = 0;
    // A segment that opens with a long interruption (legal argument about
    // whether the witness may testify) starts after it.
    s.interruptions.sort((a, b) => a.startTurn - b.startTurn);
    const first = s.interruptions[0];
    if (first && first.startTurn <= s.startTurn + 1 && first.endTurn - first.startTurn >= 4 && first.endTurn < s.endTurn) {
      s.startTurn = first.endTurn + 1;
      s.interruptions.shift();
    }
    if (s.part === "COMPLETE" || s.part === "BEGINS_HERE_CONTINUES_LATER" || s.part === "RECALLED") {
      for (let i = s.startTurn; i >= Math.max(0, s.startTurn - 5); i--) {
        if (marks[i]?.includes("CALL")) {
          const m = turns[i].text.match(CALL_SENTENCE[lang]);
          s.startTurn = i;
          s.startChar = m ? Math.max(0, m.index + (m[0].length - m[0].trimStart().length)) : 0;
          break;
        }
        if (i < s.startTurn && turns[i].kind === "A") break; // do not cross into the previous examination
      }
    }
    if (s.part === "COMPLETE" || s.part === "CONTINUES_FROM_EARLIER" || s.part === "RECALLED") {
      for (let i = s.endTurn; i <= Math.min(turns.length - 1, s.endTurn + 3); i++) {
        if (marks[i]?.includes("END")) { s.endTurn = i; break; }
      }
    }
  }
  return result;
}

// ------------------------------------------------------------------ run
async function runOne(session, lang) {
  const file = path.join(WORK, "sessions", `${String(session).padStart(3, "0")}.${lang}.json`);
  if (!fs.existsSync(file)) return { session, lang, skipped: "no transcript" };
  const { turns, source } = JSON.parse(fs.readFileSync(file, "utf8"));
  const expected = (backbone.sessions[String(session)] || []).map((id) => byId[id]);
  if (!expected.length) return { session, lang, skipped: "no witnesses expected" };
  const marks = markTurns(turns, lang);
  const checksum = crypto.createHash("sha256").update(JSON.stringify({ PROMPT_VERSION, turns, expected })).digest("hex").slice(0, 16);
  const outFile = path.join(OUT, `${String(session).padStart(3, "0")}.${lang}.json`);
  if (fs.existsSync(outFile)) {
    const prev = JSON.parse(fs.readFileSync(outFile, "utf8"));
    if (prev.checksum === checksum && !args.force) return regate(prev, turns, marks, expected, lang, outFile);
  }
  const runs = [];
  let cfg = BULK;
  let result, problems;
  for (const c of [BULK, ESCALATE]) {
    cfg = c;
    const r = await judge({ session, lang, turns, marks, expected, cfg });
    result = refine(r.output, turns, marks, lang);
    problems = gates({ result, turns, marks, expected, lang });
    runs.push({ model: r.model, tier: r.tier, effort: c.effort, usage: r.usage, problems, output: r.output });
    if (!problems.length) break;
  }
  const record = {
    session, lang, source, checksum, promptVersion: PROMPT_VERSION, turnCount: turns.length,
    expected: expected.map((w) => w.id), runs, decidedBy: runs.at(-1).model,
    gatesPassed: !problems.length, problems, ...result,
    markers: marks.map((m, i) => (m.length ? { i, m } : null)).filter(Boolean)
  };
  fs.mkdirSync(OUT, { recursive: true });
  fs.writeFileSync(outFile, JSON.stringify(record, null, 1));
  return record;
}

// Gates change; judged outputs do not. Re-apply refine and gates to what is
// stored (raw outputs where kept, else the final segments), at no cost.
function regate(rec, turns, marks, expected, lang, outFile) {
  let chosen = null;
  for (const r of rec.runs) {
    if (!r.output) continue;
    const result = refine(structuredClone(r.output), turns, marks, lang);
    r.problems = gates({ result, turns, marks, expected, lang });
    if (!r.problems.length && !chosen) chosen = { result, model: r.model };
  }
  if (chosen) Object.assign(rec, chosen.result, { decidedBy: chosen.model, gatesPassed: true, problems: [] });
  else {
    const problems = gates({ result: rec, turns, marks, expected, lang });
    Object.assign(rec, { gatesPassed: !problems.length, problems });
  }
  fs.writeFileSync(outFile, JSON.stringify(rec, null, 1));
  return rec;
}

// A language whose every run fails the gates takes the run that tells the same
// story as the other language: the same witnesses in the same order, starting
// and ending at the same relative places (within 3% of the session).
function agrees(a, aTurns, b, bTurns) {
  if (a.length !== b.length) return false;
  return a.every((s, k) => s.witnessId === b[k].witnessId
    && Math.abs(s.startTurn / aTurns - b[k].startTurn / bTurns) < 0.03
    && Math.abs(s.endTurn / aTurns - b[k].endTurn / bTurns) < 0.03);
}

function reconcile(records) {
  const by = new Map(records.filter((r) => r && r.segments).map((r) => [`${r.session}:${r.lang}`, r]));
  for (const r of by.values()) {
    if (r.gatesPassed) continue;
    const other = by.get(`${r.session}:${r.lang === "en" ? "he" : "en"}`);
    if (!other || !other.gatesPassed) continue;
    const file = (l) => path.join(WORK, "sessions", `${String(r.session).padStart(3, "0")}.${l}.json`);
    const turns = JSON.parse(fs.readFileSync(file(r.lang), "utf8")).turns;
    const otherN = JSON.parse(fs.readFileSync(file(other.lang), "utf8")).turns.length;
    const marks = markTurns(turns, r.lang);
    const candidates = r.runs.filter((x) => x.output).flatMap((x) => {
      const result = refine(structuredClone(x.output), turns, marks, r.lang);
      // also try the run without segments that hold no answer at all: no one testified there
      const empty = new Set(x.problems.filter((p) => /no answers or own label/.test(p)).map((p) => p.split(":")[0]));
      const trimmed = { ...result, segments: result.segments.filter((sg) => !empty.has(sg.witnessId)) };
      return [{ model: x.model, problems: x.problems, result }, ...(empty.size ? [{ model: `${x.model} (segments without answers dropped)`, problems: x.problems, result: trimmed }] : [])];
    });
    const pick = candidates.find((c) => agrees(c.result.segments, turns.length, other.segments, otherN));
    if (!pick) continue;
    Object.assign(r, pick.result, { decidedBy: pick.model, acceptedBy: `agrees with ${other.lang}`, problems: pick.problems });
    fs.writeFileSync(path.join(OUT, `${String(r.session).padStart(3, "0")}.${r.lang}.json`), JSON.stringify(r, null, 1));
    console.error(`${r.session} ${r.lang}: accepted ${pick.model} run, agrees with ${other.lang} (gate notes: ${pick.problems.join("; ")})`);
  }
}

async function main() {
  const jobs = sessions.flatMap((s) => langs.map((l) => [s, l]));
  const results = [];
  let next = 0;
  await Promise.all(Array.from({ length: Math.min(concurrency, jobs.length) }, async () => {
    while (next < jobs.length) {
      const [s, l] = jobs[next++];
      try {
        const r = await runOne(s, l);
        results.push(r);
        console.error(`${s} ${l}: ${r.skipped || `${r.segments.length} segments, gates ${r.gatesPassed ? "ok" : "FAILED: " + r.problems.join("; ")} (${r.decidedBy})`}`);
      } catch (e) {
        console.error(`${s} ${l}: ERROR ${e.message}`);
        results.push({ session: s, lang: l, error: e.message });
      }
    }
  }));
  reconcile(results);
}

main();
