// The archive's MCP server: tools over the same trial database the site reads. Read-only, for
// signed-in agents (agent-gate.mjs). Every tool answer is markdown for the model plus structured content, and carries
// the link to each line it quotes, so an agent can cite exactly.
import { trialDb, getDoc, type D1 } from '@/lib/trial-db';
import {
  SITE_NAME, LAST_SESSION, originOf, witnessPath, sessionPath, recordPath, linePath, sessionInfo, sessionTurns, witnesses, findWitness,
  testimony, testimonyRows, searchTrial, lookupNames, findRecord, SESSION_ALIAS,
} from '@/lib/trial';
import { recordMd, RULES, LINES } from '@/lib/agent-md';

export const SERVER_INFO = { name: 'eichmann-trial', title: SITE_NAME, version: '1.0.0', websiteUrl: 'https://theeichmanntrial.org' };

/** Model-facing instructions: the first sentences carry the most weight, so when to use it comes first. */
export function serverInstructions(o: string) {
  return [
    `${SITE_NAME}: the complete court record of the 1961 trial of Adolf Eichmann in Jerusalem, every session in English and in Hebrew, the testimony of 110 witnesses, the accused's own testimony and the Judgment.`,
    'Use it whenever someone asks what was said at the Eichmann trial, who testified and what they told the court, what a witness said about a person, place or event of the Holocaust, what Eichmann said in his defence, or what the court found.',
    'Work in this order: search_trial (or lookup for a name), then read around what you found with get_testimony, get_session or get_record, then quote the line and give its link (get_line returns both languages and the link).',
    'Testimony is what a witness told the court, not established fact; say who said it. Records and connections were extracted by language models and checked against the quoted line; the transcript is the source.',
    `Guide: ${o}/agents.md`,
  ].join(' ');
}

const READ_ONLY = { readOnlyHint: true, destructiveHint: false, openWorldHint: false, idempotentHint: true } as const;
const LANG = { type: 'string', enum: ['en', 'he'], description: 'en: the English transcript (Nizkor Project). he: the Hebrew protocol (Israel State Archives).' } as const;

const TOOL_DEFS = [
  {
    name: 'search_trial',
    title: 'Search the trial record',
    description:
      'Use this to find where something was said at the Eichmann trial: a name, place, event, phrase or topic, in English or Hebrew. ' +
      'Searches every line of all 121 sessions; a name the archive knows is searched in both languages (Warsaw Ghetto / גטו ורשה). ' +
      'Returns matching lines with the witness, session, date, speaker and a link to the exact line, plus which testimonies mention it most. ' +
      'Then read around a hit with get_testimony or get_session before you report it.',
    inputSchema: {
      type: 'object',
      properties: {
        query: { type: 'string', description: 'Words or a phrase, English or Hebrew. Examples: "Anton Schmid", "why didn\'t you revolt", "גטו וילנה".' },
        lang: LANG,
        witness: { type: 'string', description: 'Only this witness: an id from list_witnesses or lookup, e.g. "abba-kowner".' },
        testimony_only: { type: 'boolean', description: 'Only lines inside witness testimony (not lawyers\' arguments or documents read out).' },
        page: { type: 'integer', minimum: 0, maximum: 40, description: 'Results page, from 0.' },
        limit: { type: 'integer', minimum: 1, maximum: 50, description: 'Lines per page (default 15).' },
      },
      required: ['query'],
      additionalProperties: false,
    },
    annotations: { ...READ_ONLY, title: 'Search the trial record' },
  },
  {
    name: 'lookup',
    title: 'Find a witness, person, place or session by name',
    description:
      'Use this when you have a name and need its id: a witness, a person, place, organisation, document or named event spoken of in testimony, or a session ("session 27", "The Judgment"). ' +
      'Any spelling, English or Hebrew (Kovner / Kowner / קובנר). Returns ids for get_testimony, get_record and get_session, with links.',
    inputSchema: {
      type: 'object',
      properties: { name: { type: 'string', description: 'A name or the start of one. Examples: "Kovner", "Treblinka", "Judenrat", "ישראל כרמל".' } },
      required: ['name'],
      additionalProperties: false,
    },
    annotations: { ...READ_ONLY, title: 'Find by name' },
  },
  {
    name: 'list_witnesses',
    title: 'List the witnesses',
    description: 'Use this to see who testified at the Eichmann trial: all 110 witnesses (and the accused) in the order they were heard, with sessions, role in the trial and a one-line summary of each testimony.',
    inputSchema: { type: 'object', properties: {}, additionalProperties: false },
    annotations: { ...READ_ONLY, title: 'List the witnesses' },
  },
  {
    name: 'get_testimony',
    title: 'Read a testimony',
    description:
      'Use this to read one witness\'s testimony: summary, background, how it bears on Eichmann, key moments with their lines, and the transcript itself in English, Hebrew or both, line by line with each line\'s address. ' +
      'Long testimonies come in pages: pass session and from_turn to continue. Takes a witness id or name (call lookup if unsure).',
    inputSchema: {
      type: 'object',
      properties: {
        witness: { type: 'string', description: 'Witness id ("abba-kowner") or name ("Abba Kovner", "אבא קובנר").' },
        session: { type: 'integer', minimum: 1, maximum: LAST_SESSION, description: 'Which of the witness\'s sessions to read (default: the first).' },
        lang: { type: 'string', enum: ['en', 'he', 'both'], description: 'Transcript language (default en; both gives each English line with its Hebrew line).' },
        from_turn: { type: 'integer', minimum: 0, description: 'Start at this turn (the number after the colon in a line address).' },
        max_lines: { type: 'integer', minimum: 0, maximum: 400, description: 'How many transcript lines (default 120; 0 for the summary only).' },
      },
      required: ['witness'],
      additionalProperties: false,
    },
    annotations: { ...READ_ONLY, title: 'Read a testimony' },
  },
  {
    name: 'get_session',
    title: 'Read a session',
    description:
      'Use this to read the court record of one session (1 to 121) in English or Hebrew: the date, who testified, and the transcript line by line, including what lawyers and judges said and documents read out. ' +
      'Session 6 holds the Attorney General\'s opening speech (sessions 6 to 8); session 115 holds the Judgment (sessions 115 to 118). Comes in pages: pass from_turn to continue.',
    inputSchema: {
      type: 'object',
      properties: {
        session: { type: 'integer', minimum: 1, maximum: LAST_SESSION, description: `Session number, 1 to ${LAST_SESSION}.` },
        lang: LANG,
        from_turn: { type: 'integer', minimum: 0, description: 'Start at this turn.' },
        max_lines: { type: 'integer', minimum: 1, maximum: 400, description: 'How many lines (default 120).' },
      },
      required: ['session'],
      additionalProperties: false,
    },
    annotations: { ...READ_ONLY, title: 'Read a session' },
  },
  {
    name: 'get_line',
    title: 'Quote a line',
    description:
      'Use this to quote one line of the record exactly, with its link: give its session and turn (the address [session:turn] that other tools show). ' +
      'Returns the line, the lines around it, and inside a testimony the same line in the other language, with links to both.',
    inputSchema: {
      type: 'object',
      properties: {
        session: { type: 'integer', minimum: 1, maximum: LAST_SESSION, description: 'The session: the number before the colon in a line address [session:turn].' },
        turn: { type: 'integer', minimum: 0, description: 'The turn: the number after the colon in a line address [session:turn].' },
        lang: LANG,
        context: { type: 'integer', minimum: 0, maximum: 10, description: 'Lines before and after (default 2).' },
      },
      required: ['session', 'turn'],
      additionalProperties: false,
    },
    annotations: { ...READ_ONLY, title: 'Quote a line' },
  },
  {
    name: 'get_record',
    title: 'Read a record: person, place, organisation, document or event',
    description:
      'Use this for what the testimony says about one person, place, organisation, document or event: which witnesses named it, the facts stated about it (each with its quote and line), events told about it, and what is named alongside it. ' +
      'Takes a record id from lookup or search ("place-vilna", "person-anton-schmid") or a name.',
    inputSchema: {
      type: 'object',
      properties: { id: { type: 'string', description: 'Record id ("place-treblinka") or name ("Treblinka").' } },
      required: ['id'],
      additionalProperties: false,
    },
    annotations: { ...READ_ONLY, title: 'Read a record' },
  },
] as const;

const obj = (properties: Record<string, unknown>, required: string[] = []) => ({ type: 'object', properties, required });
const S = { type: 'string' }, I = { type: 'integer' };
const lineItem = obj({ session: I, turn: I, lang: S, text: S, url: S });
/** What each tool returns in structuredContent (the same data as its text). */
const OUTPUT: Record<string, Record<string, unknown>> = {
  search_trial: obj({ query: S, total: I, page: I, results: { type: 'array', items: lineItem } }, ['query', 'total', 'results']),
  lookup: obj({ name: S, items: { type: 'array', items: obj({ id: S, kind: S, label: S, url: S, use: { type: 'string', description: 'The tool to read it with' } }) } }, ['name', 'items']),
  list_witnesses: obj({ witnesses: { type: 'array', items: obj({ id: S, nameEn: S, sessions: { type: 'array', items: I }, url: S }) } }, ['witnesses']),
  get_testimony: obj({ witness: obj({ id: S, nameEn: S, url: S }), lang: S, lines: { type: 'array', items: { type: 'object' } }, nextTurn: { description: 'from_turn for the next page, or null at the end' } }, ['witness', 'lines']),
  get_session: obj({ session: I, lang: S, lines: { type: 'array', items: obj({ turn: I, text: S }) }, nextTurn: { description: 'from_turn for the next page, or null at the end' } }, ['session', 'lines']),
  get_line: obj({ session: I, turn: I, lang: S, text: S, url: S }, ['session', 'turn', 'text', 'url']),
  get_record: obj({ id: S, type: S, nameEn: S, mentions: I, url: S, witnesses: { type: 'array', items: { type: 'object' } } }, ['id', 'nameEn', 'url']),
};

export const TOOLS = TOOL_DEFS.map((t) => ({ ...t, outputSchema: OUTPUT[t.name] }));
export const TOOL_NAMES = new Set<string>(TOOL_DEFS.map((t) => t.name));

type ToolResult = { content: { type: 'text'; text: string }[]; structuredContent?: Record<string, unknown>; isError?: boolean };
const str = (v: unknown, max = 200) => (typeof v === 'string' && v.trim() ? v.trim().slice(0, max) : undefined);
const int = (v: unknown, lo: number, hi: number, d?: number) => { const n = Math.round(Number(v)); return Number.isFinite(n) && v !== undefined && v !== null && v !== '' && n >= lo && n <= hi ? n : d; };
const fail = (text: string): ToolResult => ({ content: [{ type: 'text', text }], isError: true });
const done = (text: string, structured?: Record<string, unknown>): ToolResult => ({ content: [{ type: 'text', text }], ...(structured && { structuredContent: structured }) });
const one = (s?: string | null) => (s || '').replace(/\s+/g, ' ').trim();
const date = (n: number) => sessionInfo(n).date || '';
const lab = (sp: string | null | undefined, lang: string) => {
  const s = one(sp).replace(/ẅ/g, '');
  if (!s) return '';
  if (lang === 'he') return s === 'שאלה' ? 'ש. ' : s === 'תשובה' ? 'ת. ' : `${s}: `;
  return s === 'Q' ? 'Q. ' : s === 'A' ? 'A. ' : `${s}: `;
};

export async function callTool(name: string, args: Record<string, unknown>, req: Request): Promise<ToolResult> {
  const db = trialDb();
  if (!db) return fail('The trial database is not connected to this server.');
  const o = originOf(req);
  switch (name) {
    case 'search_trial': return searchTool(db, o, args);
    case 'lookup': return lookupTool(db, o, args);
    case 'list_witnesses': return listTool(db, o);
    case 'get_testimony': return testimonyTool(db, o, args);
    case 'get_session': return sessionTool(db, o, args);
    case 'get_line': return lineTool(db, o, args);
    case 'get_record': return recordTool(db, o, args);
    default: return fail(`Unknown tool: ${name}`);
  }
}

async function searchTool(db: D1, o: string, a: Record<string, unknown>) {
  const q = str(a.query);
  if (!q) return fail('Give a query.');
  const r = await searchTrial(db, { q, lang: str(a.lang), witness: str(a.witness), scope: a.testimony_only ? 'testimony' : 'all', page: int(a.page, 0, 40, 0), pageSize: int(a.limit, 1, 50, 15) });
  if (!r.total) return done(`No line of the trial record matches "${q}". Try another spelling, fewer words, the other language, or lookup for a name.`, { query: q, total: 0, results: [] });
  const ws = await witnesses(db);
  const byId = new Map(ws.map((w) => [w.id, w]));
  const results = r.results.map((h) => {
    const w = h.witness ? byId.get(h.witness) : null;
    return { session: h.session, date: date(h.session), turn: h.i, lang: h.lang, witness: h.witness, witnessName: h.witnessName, speaker: h.speaker, text: h.text, url: o + linePath(h.session, h.i, h.lang, w) };
  });
  const lines = [
    `${r.total} lines match "${q}" (${r.byLang.en} English, ${r.byLang.he} Hebrew)${r.alsoAs.length ? `; also searched as ${r.alsoAs.join(', ')}` : ''}${r.mode === 'words' ? '; every word, anywhere in the line' : ''}. Page ${r.page}.`,
    r.witnesses.length ? `Most in the testimony of: ${r.witnesses.slice(0, 8).map((w) => `${w.nameEn} [${w.id}] (${w.n})`).join(', ')}${r.outsideTestimony ? `; ${r.outsideTestimony} outside testimony` : ''}.` : '',
    '',
    ...results.map((h) => `- [${h.session}:${h.turn}] ${h.witnessName ? `${h.witnessName}, ` : ''}session ${h.session}, ${h.date}, ${h.lang === 'he' ? 'Hebrew' : 'English'}${h.speaker ? `, ${one(h.speaker)}` : ''}: ${one(h.text)}\n  ${h.url}`),
    r.total > (r.page + 1) * r.pageSize ? `\nMore: call again with page ${r.page + 1}.` : '',
  ];
  return done(lines.filter((x) => x !== '').join('\n'), { query: q, total: r.total, page: r.page, byLang: r.byLang, witnesses: r.witnesses.slice(0, 15), results });
}

async function lookupTool(db: D1, o: string, a: Record<string, unknown>) {
  const name = str(a.name, 120);
  if (!name) return fail('Give a name.');
  const items = await lookupNames(db, name, 12);
  const ws = new Map((await witnesses(db)).map((w) => [w.id, w]));
  const out = items.map((i) => {
    const url = i.kind === 'witness' ? o + witnessPath(ws.get(i.id) || { nameEn: i.label }) : i.kind === 'session' ? o + sessionPath(Number(i.id)) : o + recordPath(i.id);
    const use = i.kind === 'witness' ? 'get_testimony' : i.kind === 'session' ? 'get_session' : 'get_record';
    return { ...i, url, use };
  });
  if (!out.length) return done(`Nothing in the archive is named "${name}". Try another spelling or search_trial for the words.`, { name, items: [] });
  return done(out.map((i) => `- ${i.label}${i.labelHe ? ` (${i.labelHe})` : ''} · ${i.kind}${i.sub ? ` · ${i.sub}` : ''}${i.matched ? ` · matched "${i.matched}"` : ''}\n  id: ${i.id} → ${i.use} · ${i.url}`).join('\n'), { name, items: out });
}

async function listTool(db: D1, o: string) {
  const ws = await witnesses(db);
  const items = ws.map((w) => ({ id: w.id, nameEn: w.nameEn, nameHe: w.nameHe, sessions: w.sessions, role: w.role, summary: w.summaryEn || '', url: o + witnessPath(w) }));
  return done(
    `${items.length} testimonies, in the order heard:\n` + items.map((w) => `- ${w.nameEn} (${w.nameHe}) [${w.id}] · session${w.sessions.length > 1 ? 's' : ''} ${w.sessions.length > 4 ? `${w.sessions[0]}–${w.sessions[w.sessions.length - 1]}` : w.sessions.join(', ')} · ${w.role.toLowerCase().replace(/_/g, ' ')}: ${one(w.summary).slice(0, 220)}`).join('\n'),
    { witnesses: items },
  );
}

async function testimonyTool(db: D1, o: string, a: Record<string, unknown>) {
  const q = str(a.witness, 120);
  if (!q) return fail('Give a witness id or name.');
  const w = await findWitness(db, q);
  if (!w) return fail(`No witness "${q}". Call list_witnesses or lookup.`);
  const t = await testimony(db, w.id);
  const sessions = t?.rowSessions || w.sessions;
  const session = int(a.session, 1, LAST_SESSION) ?? sessions[0];
  if (!sessions.includes(session)) return fail(`${w.nameEn} testified in session${sessions.length > 1 ? 's' : ''} ${sessions.join(', ')}, not ${session}.`);
  const lang = a.lang === 'he' ? 'he' : a.lang === 'both' ? 'both' : 'en';
  const from = int(a.from_turn, 0, 1e6, 0)!;
  const max = int(a.max_lines, 0, 400, 120)!;
  const c = t?.card || {};
  const url = o + witnessPath(w);
  const head: string[] = [`# ${w.nameEn} (${w.nameHe})`, `Testified in session${sessions.length > 1 ? 's' : ''} ${sessions.map((s) => `${s} (${date(s)})`).join(', ')}. ${url}`];
  if (from === 0) {
    if (c.summaryEn) head.push('', `Summary: ${one(c.summaryEn)}`);
    if (c.witnessBackgroundEn) head.push(`The witness: ${one(c.witnessBackgroundEn)}`);
    if (c.eichmannConnection) head.push(`Eichmann in this testimony (${c.eichmannConnection.kind.toLowerCase().replace(/_/g, ' ')}): ${one(c.eichmannConnection.summaryEn)}${c.eichmannConnection.at ? ` [${c.eichmannConnection.at.session}:${c.eichmannConnection.at.turn}]` : ''}`);
    if (c.keyMoments?.length) head.push('Key moments:', ...c.keyMoments.map((k) => `- ${one(k.titleEn)}: "${one(k.evidenceQuote)}"${k.at ? ` [${k.at.session}:${k.at.turn}] ${o}${linePath(k.at.session, k.at.turn, 'en', w)}` : ''}`));
  }
  const rows = max ? (await testimonyRows(db, w.id, session)).filter((r) => (r.en?.i ?? r.he?.i ?? 0) >= from || (lang === 'he' && (r.he?.i ?? -1) >= from)) : [];
  const page = rows.slice(0, max);
  const lines: string[] = [];
  const out: { turn: number; lang: string; speaker: string; text: string }[] = [];
  for (const r of page) {
    for (const [side, l] of [[r.en, 'en'], [r.he, 'he']] as const) {
      if (!side?.text || (lang !== 'both' && l !== lang)) continue;
      lines.push(`[${side.s}:${side.i}${lang === 'both' ? ` ${l}` : ''}] ${lab(side.sp, l)}${one(side.text)}`);
      out.push({ turn: side.i, lang: l, speaker: one(side.sp), text: one(side.text) });
    }
  }
  const last = page[page.length - 1];
  const next = rows.length > page.length && last ? (last.en?.i ?? last.he?.i ?? 0) + 1 : null;
  const nextSession = next === null ? sessions[sessions.indexOf(session) + 1] : undefined;
  const tail = next !== null ? `More: from_turn ${next}, session ${session}.` : nextSession ? `This session's part ends here; the testimony continues in session ${nextSession}.` : max ? 'End of the testimony.' : '';
  const text = [...head, '', max ? `## Session ${session}, ${date(session)}${from ? `, from turn ${from}` : ''}\nLine addresses are [session:turn]; link one as ${url}#s<session>-t<turn>-<en|he>.` : '', ...lines, tail].filter((x) => x !== '').join('\n');
  return done(text, { witness: { id: w.id, nameEn: w.nameEn, nameHe: w.nameHe, sessions, url }, card: from === 0 ? c : undefined, session, lang, lines: out, nextTurn: next, nextSession: nextSession ?? null });
}

async function sessionTool(db: D1, o: string, a: Record<string, unknown>) {
  const n = int(a.session, 1, LAST_SESSION);
  if (!n) return fail(`Give a session number from 1 to ${LAST_SESSION}.`);
  const lang = a.lang === 'he' ? 'he' : 'en';
  const from = int(a.from_turn, 0, 1e6, 0)!;
  const max = int(a.max_lines, 1, 400, 120)!;
  const { session, turns } = await sessionTurns(db, n, lang, from);
  const info = sessionInfo(n);
  const ws = (await witnesses(db)).filter((w) => w.sessions.includes(session));
  const page = turns.slice(0, max);
  const head = [
    `# Session ${n}${SESSION_ALIAS[n] ? ` (held under session ${session})` : ''}, ${info.day ? info.day + ' ' : ''}${info.date || ''}`,
    info.note || '',
    ws.length ? `Witnesses: ${ws.map((w) => `${w.nameEn} [${w.id}]`).join(', ')}.` : '',
    `${o}${sessionPath(session, lang)}`,
    !turns.length ? (lang === 'he' ? 'The Hebrew text of this session is not yet in the archive.' : 'No text from this turn on.') : `Line addresses are [session:turn]; link one as ${o}/s/${session}?lang=${lang}#s${session}-t<turn>-${lang}.`,
  ];
  const lines = page.map((t) => (t.kind === 'HEADING' ? `## ${one(t.text)}` : `[${session}:${t.i}] ${lab(t.speaker, lang)}${one(t.text)}`));
  const next = turns.length > page.length ? page[page.length - 1].i + 1 : null;
  return done([...head.filter(Boolean), '', ...lines, next !== null ? `More: from_turn ${next}.` : turns.length ? 'End of the session.' : ''].filter((x) => x !== '').join('\n'), {
    session: n, heldUnder: SESSION_ALIAS[n] ?? null, date: info.date, lang, witnesses: ws.map((w) => ({ id: w.id, nameEn: w.nameEn })), lines: page.map((t) => ({ turn: t.i, speaker: t.speaker, kind: t.kind, witness: t.witness, text: t.text })), nextTurn: next,
  });
}

async function lineTool(db: D1, o: string, a: Record<string, unknown>) {
  const n = int(a.session, 1, LAST_SESSION);
  const turn = int(a.turn, 0, 1e6);
  if (!n || turn === undefined) return fail('Give session and turn (the address [session:turn]).');
  const lang = a.lang === 'he' ? 'he' : 'en';
  const ctx = int(a.context, 0, 10, 2)!;
  const { session, turns } = await sessionTurns(db, n, lang, Math.max(0, turn - ctx), turn + ctx);
  const hit = turns.find((t) => t.i === turn);
  if (!hit) return fail(`There is no turn ${turn} in the ${lang === 'he' ? 'Hebrew' : 'English'} record of session ${n}. Turn numbers count separately in each language.`);
  const ws = await witnesses(db);
  const w = hit.witness ? ws.find((x) => x.id === hit.witness) || null : null;
  let other: { lang: string; turn: number; speaker: string | null; text: string; url: string } | null = null;
  if (w) {
    const rows = await testimonyRows(db, w.id, session);
    const row = rows.find((r) => (lang === 'en' ? r.en?.i : r.he?.i) === turn);
    const side = row && (lang === 'en' ? row.he : row.en);
    if (side?.text) other = { lang: lang === 'en' ? 'he' : 'en', turn: side.i, speaker: side.sp || null, text: side.text, url: o + linePath(session, side.i, lang === 'en' ? 'he' : 'en', w) };
  }
  const url = o + linePath(session, turn, lang, w);
  const text = [
    `${w ? `${w.nameEn}'s testimony, ` : ''}session ${session}, ${date(session)}, ${lang === 'he' ? 'Hebrew protocol' : 'English transcript'}:`,
    `> ${lab(hit.speaker, lang)}${one(hit.text)}`,
    url,
    other ? `\nThe same line in ${other.lang === 'he' ? 'Hebrew' : 'English'}:\n> ${lab(other.speaker, other.lang)}${one(other.text)}\n${other.url}` : '',
    ctx ? `\nAround it:\n${turns.map((t) => `[${session}:${t.i}]${t.i === turn ? ' ▶' : ''} ${lab(t.speaker, lang)}${one(t.text)}`).join('\n')}` : '',
  ].filter(Boolean).join('\n');
  return done(text, { session, turn, lang, witness: w ? { id: w.id, nameEn: w.nameEn } : null, speaker: hit.speaker, text: hit.text, url, other, context: turns });
}

async function recordTool(db: D1, o: string, a: Record<string, unknown>) {
  const id = str(a.id, 160);
  if (!id) return fail('Give a record id or name.');
  const r = await findRecord(db, id);
  if (!r) return fail(`No record "${id}". Call lookup with the name.`);
  const text = (await recordMd(db, o, r.id))!.replace(/\]\((https?:[^)]+)\.md\)/g, ']($1)');
  return done(text, { id: r.id, type: r.type, nameEn: r.nameEn, nameHe: r.nameHe || null, mentions: r.mentions, witnesses: r.witnesses, url: o + recordPath(r.id) });
}

/** Resources: the two guides, so a client can show them. */
export const RESOURCES = [
  { uri: 'eichmann-trial://guide', name: 'agents-guide', title: 'How to use the archive', description: 'What the archive holds, how to find, read and cite a line, and the rules.', mimeType: 'text/markdown' },
];
export function readResource(uri: string, o: string) {
  if (uri !== 'eichmann-trial://guide') return null;
  return { contents: [{ uri, mimeType: 'text/markdown', text: `# ${SITE_NAME}\n\n${serverInstructions(o)}\n${LINES(o)}\n${RULES(o)}` }] };
}

export { getDoc };
