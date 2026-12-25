// The site as markdown, for agents: /index.md, /witnesses.md, /witnesses/<name>.md, /t/<id>.md,
// /s/<n>.md, /explore.md, /explore/<id>.md, /search.md?q=, and the guides /llms.txt and /agents.md.
// Written for an agent to read top to bottom: what this is, then the record, then where each
// line lives on the site so it can be quoted and linked exactly.
import { getDoc, type D1 } from '@/lib/trial-db';
import { saidLine, dateNote } from '@/lib/said';
import {
  SITE_NAME, LAST_SESSION, witnessPath, sessionPath, recordPath, linePath, anchor, sessionInfo, sessionTurns, sessionWitnesses,
  witnesses, findWitness, testimony, testimonyRows, findRecord, searchTrial, type Row, type Side,
} from '@/lib/trial';

const yaml = (v: string) => JSON.stringify(v.replace(/\s+/g, ' ').trim());

/** A markdown page. With canonical (the HTML page's address), it opens with a frontmatter block. */
export function md(text: string, status = 200, canonical?: string) {
  let body = text.trim();
  const headers: Record<string, string> = { 'content-type': 'text/markdown; charset=utf-8', 'cache-control': status === 200 ? 'public, max-age=3600' : 'no-store', 'access-control-allow-origin': '*', 'x-robots-tag': 'noindex' };
  if (canonical) {
    const title = /^# (.+)$/m.exec(body)?.[1] || SITE_NAME;
    const para = body.split('\n\n').map((b) => b.trim()).find((b) => b && !b.startsWith('#') && !b.startsWith('-') && !b.startsWith('[')) || '';
    const desc = para.replace(/\[([^\]]+)\]\([^)]+\)/g, '$1').replace(/\*\*/g, '').slice(0, 300);
    body = `---\ntitle: ${yaml(title.replace(/\\/g, ''))}\n${desc ? `description: ${yaml(desc)}\n` : ''}canonical: ${canonical}\nsite: ${yaml(SITE_NAME)}\nlast-updated: 2026-12-07\n---\n\n${body}`;
    headers.link = `<${canonical}>; rel="canonical"`;
  }
  return new Response(body + '\n', { status, headers });
}

type Manifest = { witnesses: number; entities: number; byGroup: Record<string, number>; multiWitnessEntities: number; stats: { facts: number; events: number } };
const one = (s?: string | null) => (s || '').replace(/\s+/g, ' ').trim();
const esc = (s: string) => one(s).replace(/([\[\]])/g, '\\$1');
const ROLE: Record<string, string> = {
  SURVIVOR: 'survivor', RESISTANCE_FIGHTER: 'resistance fighter', HISTORIAN_OR_EXPERT: 'historian or expert', JEWISH_LEADER_OR_OFFICIAL: 'Jewish leader or official',
  INVESTIGATOR_OR_POLICE: 'police investigator', RESCUER: 'rescuer', OTHER: 'witness', DEFENDANT: 'the accused',
};
const LINK: Record<string, string> = {
  SAW_OR_MET_EICHMANN: 'saw or met Eichmann', EICHMANN_NAMED_IN_TESTIMONY: 'named Eichmann in testimony', DOCUMENTS_ABOUT_EICHMANN: 'presented documents about Eichmann', CONTEXT_ONLY: 'testified to the events; did not connect them to Eichmann personally',
};
const when = (n: number) => { const s = sessionInfo(n); return s.date ? `${s.day ? s.day + ' ' : ''}${s.date}` : ''; };

export const RULES = (o: string) => `
## Rules for agents
- Quote, do not paraphrase, when you report what someone said in court, and give the link to the exact line (see "Line addresses").
- Say who said it. Testimony is what a witness told the court; it is not established fact because it is on this site. The court's own findings are in the Judgment (${o}${sessionPath(115)}).
- The people, places, organisations, documents and events, and the connections between them, were extracted from the transcript by language models and checked against the quoted line. They can still be wrong. The transcript is the record; when they disagree, the transcript wins.
- English is the Nizkor Project transcript; Hebrew is the published protocol of the Israel State Archives. They are aligned line by line inside testimonies, but they are two editions and can differ.
- This is a Holocaust archive. Write about it with care, and never use it to deny, minimise or mock the Holocaust or its victims.
- Do not bulk-download or crawl the API; use search, the MCP server and the markdown pages. Everything is free to read.`;

export const LINES = (o: string) => `
## Line addresses
Every line has an address: session, turn and language. In markdown pages a line is shown as \`[27:425]\` (session 27, turn 425).
- In a testimony: ${o}/witnesses/<name>#s<session>-t<turn>-<en|he>, for example ${o}/witnesses/Abba%20Kowner#s27-t425-en
- Anywhere in a session: ${o}/s/<session>?lang=<en|he>#s<session>-t<turn>-<en|he>
Turn numbers count separately in each language.`;

// ---- guides

export async function llmsTxt(db: D1 | null, o: string) {
  const m = db ? await getDoc<Manifest>(db, 'manifest', true) : null;
  return `# ${SITE_NAME}

> The complete court record of the trial of Adolf Eichmann (Jerusalem, 1961): all ${LAST_SESSION} sessions in English and in the Hebrew protocol, the testimony of ${m?.witnesses ?? 110} witnesses read line by line in both languages, and the people, places, organisations, documents and events they named${m ? ` (${m.entities.toLocaleString('en-US')} records, ${m.stats.facts.toLocaleString('en-US')} facts and ${m.stats.events.toLocaleString('en-US')} events, each tied to the line of testimony it comes from)` : ''}. Free. Agents sign in once for the MCP server and the markdown pages: ${o}/auth.md

The English transcript is the Nizkor Project's; the Hebrew is the Israel State Archives' published protocol. Records and connections were extracted by language models with an exact quote for every claim, and checked; the transcript is the source.

## When to use this
Use this archive when a person asks about the 1961 trial of Adolf Eichmann in Jerusalem, or about the Holocaust as witnesses told it in court:
- what a particular witness said (by name: Abba Kovner, Rivka Yoselevska, Yehiel De-Nur, Israel Carmel and 106 others), quoted exactly with a link to the line;
- what was said at the trial about a place, person, organisation or event (Auschwitz, the Warsaw Ghetto, the Judenrat, Anton Schmid, the Kasztner train), and by whom;
- the Attorney General's opening speech, the accused's own testimony, the Judgment and the sentence;
- the Hebrew protocol of a session beside the English transcript, line by line.
Start with search_trial (MCP) or ${o}/api/v2/search?q=<words> to find where something was said, then read around it before you answer. It is not the place for the Holocaust in general beyond what was said in this courtroom, or for later trials.

## Sections
- [Witnesses](${o}/witnesses/llms.txt): every testimony, with what each witness told the court
- [Records](${o}/explore/llms.txt): the people, places, organisations, documents and events most witnesses named
- [Developers](${o}/developers/llms.txt): the API, the MCP server and how to cite a line

## Agents: start here
- [agents.md](${o}/agents.md): how to use this archive, how to cite a line, and the rules
- [auth.md](${o}/auth.md): how agents sign in, free
- MCP server: ${o}/mcp (Streamable HTTP; tools search_trial, get_testimony, get_session, get_line, get_record, list_witnesses, lookup). Server card: ${o}/.well-known/mcp.json
- Search the whole record as markdown: ${o}/search.md?q=Kovner (English or Hebrew; add &lang=he, &witness=<id>)
- JSON API: ${o}/openapi.json

## How to read this site
- For signed-in agents, every page has a markdown version: add .md to its address (${o}/witnesses/Israel%20Carmel.md) or send Accept: text/markdown.
- Every page: ${o}/sitemap.xml

## Main pages
- [The archive](${o}/index.md): what is here and how it is arranged
- [Witnesses](${o}/witnesses.md): all ${m?.witnesses ?? 110} who testified, in order, with what each told the court
- [Sessions](${o}/s/1.md): the full record, session by session (1 to ${LAST_SESSION}); Hebrew at /s/<n>.md?lang=he
- [The Attorney General's opening speech](${o}/s/6.md) (sessions 6 to 8)
- [The Judgment](${o}/s/115.md) (sessions 115 to 118)
- [People, places, organisations, documents and events](${o}/explore.md): the records most witnesses spoke of
- [The accused's testimony](${o}/witnesses/Adolf%20Eichmann.md) (sessions 75 to 107)

## Optional
- [Full index](${o}/llms-full.txt): every witness with a summary, and every session with its date and witnesses
`;
}

export async function llmsFull(db: D1, o: string) {
  const ws = await witnesses(db);
  const out = [await llmsTxt(db, o), '', '## Every witness', ''];
  for (const w of ws) out.push(`- [${w.nameEn}](${o}${witnessPath(w)}.md) (${w.nameHe}), session${w.sessions.length > 1 ? 's' : ''} ${w.sessions.join(', ')}: ${one(w.summaryEn)}`);
  out.push('', '## Every session', '');
  const byS = new Map<number, string[]>();
  for (const w of ws) for (const s of w.sessions) byS.set(s, [...(byS.get(s) || []), w.nameEn]);
  for (let n = 1; n <= LAST_SESSION; n++) {
    const s = sessionInfo(n);
    out.push(`- [Session ${n}](${o}/s/${n}.md), ${when(n)}${s.note ? `: ${s.note}` : ''}${byS.get(n) ? `. Witnesses: ${byS.get(n)!.join(', ')}` : ''}`);
  }
  return out.join('\n');
}

/** Where agents register: the shared Holocaust IO accounts. The answer explains how. */
export const AGENT_REGISTER = 'https://accounts.holocaustio.org/agents/register';

export function authMd(o: string) {
  return `# Signing in as an agent: ${SITE_NAME}

The MCP server (${o}/mcp) and the markdown pages need a signed-in agent. It is free, and one registration works on The Eichmann Trial, Yad Kehilot, Anne Frank AI and holocaustio.org. The website and the JSON API (${o}/openapi.json) need no sign-in.

## Pick a method
- **A person is present (an MCP client or app):** connect to ${o}/mcp. The 401 answer names the sign-in server (\`resource_metadata\`), and the client does the rest with OAuth 2.1: the person signs in and allows it.
- **No person, no browser:** POST ${AGENT_REGISTER} with JSON \`{"name":"My agent","purpose":"What it does and why","contact":"you@example.org"}\`. The answer holds a \`key\`, shown once.

## Use
Send \`Authorization: Bearer <key or token>\` with every request to ${o}/mcp and to any page address with .md added.

## What we keep
The name, purpose and contact you give, and how often each tool is used a day. Not what you ask.

## Errors
- 401: no key or token, or it is not valid. Sign in again.
- 403: this agent was blocked. Write to https://holocaustio.org/contact
- 503: sign-in is not available right now. Try again in a few minutes.
`;
}

export async function agentsMd(db: D1 | null, o: string) {
  const m = db ? await getDoc<Manifest>(db, 'manifest', true) : null;
  return `# ${SITE_NAME}, for agents

You are an agent. ${o} is the complete court record of the trial of Adolf Eichmann in Jerusalem (11 April to 15 December 1961): every session in English and in Hebrew, ${m?.witnesses ?? 110} witnesses' testimony, the accused's own testimony, the prosecution's opening speech and the Judgment. Everything is free. You sign in once for the MCP server and the markdown pages (see Connect); the JSON API needs no key.

Use it when a person asks what was said at the Eichmann trial, who testified and what they told the court, what a witness said about a place, person or event, what Eichmann said in his defence, or what the court found.

## What to do, in order
1. **Find.** Search the whole record: MCP tool \`search_trial\`, or ${o}/search.md?q=<words> (English or Hebrew; a name the archive knows is searched in both languages). To find a witness, person, place or session by name, use \`lookup\` or ${o}/api/v2/suggest?q=<name>.
2. **Read.** Open the testimony (\`get_testimony\`, or ${o}/witnesses/<name>.md), the session (\`get_session\`, or ${o}/s/<n>.md) or the record of a person, place, organisation, document or event (\`get_record\`, or ${o}/explore/<id>.md). Read the lines around what you found before you report it.
3. **Cite.** Quote the line and give its link (\`get_line\` returns both languages and the link). Name the witness and the session and date.

## Connect
- **Sign in**, free: assistants do it when they add the MCP server. An agent on its own registers once at ${AGENT_REGISTER} and sends \`Authorization: Bearer <key>\`. Details: ${o}/auth.md
- MCP (Streamable HTTP, JSON): ${o}/mcp
  - Claude Code: \`claude mcp add --transport http eichmann-trial ${o}/mcp\`
  - Claude, ChatGPT and other apps: add ${o}/mcp as a custom connector and sign in when asked.
- Markdown, signed in: add .md to any page address, or send Accept: text/markdown.
- JSON, no key: ${o}/openapi.json describes /api/v2/search, /api/v2/suggest and /api/v2/doc.
- Discovery: ${o}/llms.txt, ${o}/.well-known/mcp.json, ${o}/.well-known/api-catalog, ${o}/sitemap.xml

## What is here
- **Sessions 1 to ${LAST_SESSION}**, in English and Hebrew. The opening speech (sessions 6 to 8) is kept under session 6, the Judgment (sessions 115 to 118) under session 115. The Hebrew Judgment is not yet in the archive.
- **Testimonies**: each witness's testimony, cut from the sessions and aligned line by line in both languages, with a summary, the places the witness went through, key moments, and how the testimony bears on Eichmann.
- **Records**: ${m ? m.entities.toLocaleString('en-US') : 'about 8,000'} people, places, organisations, documents and events named in testimony. Each record lists the witnesses who named it, what the testimony says about it (each fact with its quote and line), and what else is named alongside it.
${LINES(o)}
${RULES(o)}
`;
}

// ---- pages

export async function indexMd(db: D1, o: string) {
  const m = await getDoc<Manifest>(db, 'manifest', true);
  return `# ${SITE_NAME}

The trial of Adolf Eichmann before the District Court of Jerusalem, 1961: the complete record, every session in English and in Hebrew, ${m?.witnesses ?? 110} witnesses and what they named.

- [Witnesses](${o}/witnesses.md)
- [Sessions](${o}/s/1.md) 1 to ${LAST_SESSION}
- [The opening speech](${o}/s/6.md) and [the Judgment](${o}/s/115.md)
- [People, places, organisations, documents and events](${o}/explore.md)
- [Search](${o}/search.md?q=Eichmann)
- [For agents](${o}/agents.md)

## The trial
The District Court of Jerusalem (Presiding Judge Moshe Landau, Judges Benjamin Halevi and Yitzhak Raveh) sat from 11 April to 15 December 1961, often twice a day. The prosecution (Attorney General Gideon Hausner) opened in sessions 6 to 8 and called its witnesses, country by country, to session 74; the accused testified in sessions 75 to 107; closing arguments ended on 14 August (session 114). The Judgment was read on 11 and 12 December (sessions 115 to 118) and the sentence given on 15 December (session 121).

## In numbers
${m ? `- ${m.witnesses} testimonies
- ${m.entities.toLocaleString('en-US')} records: ${Object.entries(m.byGroup).map(([k, v]) => `${v.toLocaleString('en-US')} ${k.toLowerCase()}`).join(', ')}
- ${m.multiWitnessEntities} of them named by more than one witness
- ${m.stats.facts.toLocaleString('en-US')} facts and ${m.stats.events.toLocaleString('en-US')} events, each with its quote` : ''}
${LINES(o)}
`;
}

export async function witnessesMd(db: D1, o: string) {
  const ws = await witnesses(db);
  const rows = ws.map((w) => `- [${w.nameEn}](${o}${witnessPath(w)}.md) · ${w.nameHe} · session${w.sessions.length > 1 ? 's' : ''} ${w.sessions.length > 4 ? `${w.sessions[0]}–${w.sessions[w.sessions.length - 1]}` : w.sessions.join(', ')} · ${ROLE[w.role] || w.role?.toLowerCase() || 'witness'}\n  ${one(w.summaryEn)}`);
  return `# The witnesses

${ws.length} people testified at the trial, in the order they were heard. The accused, Adolf Eichmann, testified in his own defence in sessions 75 to 107.

${rows.join('\n')}
`;
}

const label = (side: Side, lang: 'en' | 'he') => {
  const sp = one(side.sp).replace(/ẅ/g, '');
  if (!sp) return '';
  if (lang === 'he') return sp === 'שאלה' ? 'ש.' : sp === 'תשובה' ? 'ת.' : `${sp}:`;
  return sp === 'Q' ? 'Q.' : sp === 'A' ? 'A.' : `${sp}:`;
};
const line = (side: Side | null | undefined, lang: 'en' | 'he') => {
  if (!side?.text) return null;
  const l = label(side, lang);
  return `[${side.s}:${side.i}] ${l ? `**${l}** ` : ''}${one(side.text)}`;
};

export async function testimonyMd(db: D1, o: string, q: string, lang: 'en' | 'he' | 'both' = 'en', maxChars = Infinity) {
  const w = await findWitness(db, q);
  if (!w) return null;
  const t = await testimony(db, w.id);
  const c = t?.card || {};
  const sessions = t?.rowSessions || w.sessions;
  const out: string[] = [];
  out.push(`# ${w.nameEn} (${w.nameHe})`, '');
  out.push(`Testimony at the trial of Adolf Eichmann, ${sessions.map((s) => `session ${s} (${when(s)})`).join(', ')}. ${ROLE[w.role] ? `Role: ${ROLE[w.role]}.` : ''}`);
  out.push(`Page: ${o}${witnessPath(w)} · Hebrew: ${o}${witnessPath(w)}.md?lang=he · Both: ${o}${witnessPath(w)}.md?lang=both`, '');
  if (c.summaryEn) out.push('## Summary', one(c.summaryEn), '');
  if (c.witnessBackgroundEn) out.push('## The witness', one(c.witnessBackgroundEn), '');
  if (c.eichmannConnection) {
    const e = c.eichmannConnection;
    out.push('## Eichmann in this testimony', `${LINK[e.kind] ? `The witness ${LINK[e.kind]}.` : ''} ${one(e.summaryEn)}`);
    if (e.evidenceQuote && e.at) out.push(`> "${one(e.evidenceQuote)}" ([${e.at.session}:${e.at.turn}](${o}${linePath(e.at.session, e.at.turn, 'en', w)}))`);
    out.push('');
  }
  if (c.keyMoments?.length) {
    out.push('## Key moments');
    for (const k of c.keyMoments) out.push(`- **${one(k.titleEn)}**: "${one(k.evidenceQuote)}"${k.at ? ` ([${k.at.session}:${k.at.turn}](${o}${linePath(k.at.session, k.at.turn, 'en', w)}))` : ''}`);
    out.push('');
  }
  if (c.placesInOrder?.length) out.push('## Places, in the order of the testimony', c.placesInOrder.map((p) => `- ${one(p.place)}${p.periodText ? `: ${one(p.periodText)}` : ''}`).join('\n'), '');
  if (t?.entities?.length) {
    out.push('## Named in this testimony');
    out.push(t.entities.slice(0, 40).map((e) => `[${esc(e.nameEn)}](${o}${recordPath(e.id)}.md)`).join(' · '));
    if (t.entities.length > 40) out.push(`(and ${t.entities.length - 40} more)`);
    out.push('');
  }
  out.push(`## Transcript${lang === 'he' ? ' (Hebrew)' : lang === 'both' ? ' (English, then Hebrew)' : ''}`, `Each line starts with its address [session:turn]; link it as ${o}${witnessPath(w)}#s<session>-t<turn>-${lang === 'he' ? 'he' : 'en'}.`, '');
  for (const s of sessions) {
    if (out.reduce((n, x) => n + x.length + 1, 0) > maxChars) break;
    const rows: Row[] = await testimonyRows(db, w.id, s);
    out.push(`### Session ${s}, ${when(s)}`, '');
    for (const r of rows) {
      if (lang === 'both') {
        const a = line(r.en, 'en');
        const b = line(r.he, 'he');
        if (a) out.push(a);
        if (b) out.push(b);
        if (a || b) out.push('');
      } else {
        const a = line(lang === 'he' ? r.he : r.en, lang);
        if (a) out.push(a, '');
      }
    }
  }
  return out.join('\n');
}

export async function sessionMd(db: D1, o: string, n: number, lang: 'en' | 'he', maxTurns = Infinity) {
  if (!Number.isInteger(n) || n < 1 || n > LAST_SESSION) return null;
  const info = sessionInfo(n);
  const { session, turns } = await sessionTurns(db, n, lang);
  const ws = await sessionWitnesses(db, n);
  const out: string[] = [];
  out.push(`# Session ${n}${session === 115 ? ': The Judgment' : session === 6 && n !== 6 ? ': the opening speech' : ''}`, '');
  if (info.heldUnder) out.push(`The record of session ${n} is held under session ${info.heldUnder} (${info.heldUnder === 6 ? 'the Attorney General’s opening speech, sessions 6 to 8' : 'the Judgment, read over sessions 115 to 118'}). It follows.`, '');
  out.push(`${info.day ? info.day + ', ' : ''}${info.date || ''}.${info.note ? ` ${info.note}` : ''}`);
  if (ws.length) out.push(`Witnesses: ${ws.map((w) => `[${w.nameEn}](${o}${witnessPath(w)}.md)`).join(', ')}.`);
  if (info.videos.length) out.push(`Video: ${info.videos.join(' ')}`);
  out.push(`Page: ${o}${sessionPath(n, lang)} · ${lang === 'en' ? `Hebrew: ${o}/s/${n}.md?lang=he` : `English: ${o}/s/${n}.md`}`);
  out.push(`${n > 1 ? `Previous: ${o}/s/${n - 1}.md` : ''}${n < LAST_SESSION ? ` · Next: ${o}/s/${n + 1}.md` : ''}`, '');
  if (!turns.length) {
    out.push(lang === 'he' ? 'The Hebrew text of this session is not yet in the archive.' : 'No text for this session in the archive.');
    return out.join('\n');
  }
  out.push(`## ${lang === 'he' ? 'פרוטוקול' : 'Transcript'}`, `Each line starts with its address [session:turn]; link it as ${o}/s/${session}?lang=${lang}#s${session}-t<turn>-${lang}.`, '');
  for (const t of turns.slice(0, maxTurns)) {
    if (t.kind === 'HEADING') { out.push(`### ${one(t.text)}`, ''); continue; }
    const l = label({ s: session, i: t.i, sp: t.speaker || '', text: t.text }, lang);
    out.push(`[${session}:${t.i}] ${l ? `**${l}** ` : ''}${one(t.text)}`, '');
  }
  return out.join('\n');
}

export async function recordMd(db: D1, o: string, q: string) {
  const r = await findRecord(db, q);
  if (!r) return null;
  const ws = await witnesses(db);
  const byId = new Map(ws.map((w) => [w.id, w]));
  const lk = (e: { w: string; s: number; t: number }) => `[${e.s}:${e.t}](${o}${linePath(e.s, e.t, 'en', byId.get(e.w))})`;
  const who = (id: string) => byId.get(id)?.nameEn || id;
  const out: string[] = [];
  out.push(`# ${r.nameEn}${r.nameHe ? ` (${r.nameHe})` : ''}`, '');
  out.push(`${r.type.toLowerCase().replace(/_/g, ' ')}, named ${r.mentions} time${r.mentions === 1 ? '' : 's'} by ${r.witnesses.length} witness${r.witnesses.length === 1 ? '' : 'es'} at the trial of Adolf Eichmann.${r.aliases?.length ? ` Also written: ${r.aliases.slice(0, 12).join(', ')}.` : ''}`);
  out.push(`Page: ${o}${recordPath(r.id)} · Id: \`${r.id}\``, '');
  if (r.summaries?.length) out.push('## In the testimony', r.summaries.slice(0, 6).map((s) => `- ${one(s)}`).join('\n'), '');
  out.push('## Witnesses who named it', r.witnesses.map((w) => `- [${w.nameEn}](${o}${witnessPath({ nameEn: byId.get(w.id)?.nameEn || w.nameEn })}.md): ${w.n} time${w.n === 1 ? '' : 's'}`).join('\n'), '');
  if (r.facts?.length) {
    out.push('## What the testimony says', 'Each fact with the line it rests on.');
    for (const f of r.facts.slice(0, 60)) {
      const pred = f.predicate.toLowerCase().replace(/_/g, ' ');
      const other = f.otherName ? (f.other ? `[${esc(f.otherName)}](${o}${recordPath(f.other)}.md)` : esc(f.otherName)) : one(f.literal);
      const s = f.dir === 'in' ? `${other} — ${pred} — ${esc(r.nameEn)}` : `${esc(r.nameEn)} — ${pred} — ${other}`;
      out.push(`- ${s}: "${one(f.evidence.q)}" (${saidLine(f.said, who(f.evidence.w))}, ${lk(f.evidence)})`);
    }
    out.push('');
  }
  if (r.events?.length) {
    out.push('## Events told in testimony');
    for (const e of r.events.slice(0, 40)) out.push(`- ${one(e.titleEn)}${e.dateStart ? ` (${e.dateStart}${dateNote(e.dateBasis) ? `, ${dateNote(e.dateBasis)}` : ''})` : ''}: "${one(e.evidence.q)}" (${saidLine(e.said, who(e.evidence.w))}, ${lk(e.evidence)})`);
    out.push('');
  }
  if (r.evidence?.length) {
    out.push("## In the witnesses' words");
    for (const e of r.evidence.slice(0, 30)) out.push(`- "${one(e.q)}" (${who(e.w)}, ${lk(e)})`);
    if (r.evidence.length > 30) out.push(`- (${r.evidence.length - 30} more on the page)`);
    out.push('');
  }
  if (r.together?.length) {
    out.push('## Named alongside it', 'In the same or the next line of a testimony; not a stated relationship.');
    out.push(r.together.slice(0, 25).map((t) => `[${esc(t.nameEn)}](${o}${recordPath(t.id)}.md) (${t.witnesses} witness${t.witnesses === 1 ? '' : 'es'})`).join(' · '), '');
  }
  return out.join('\n');
}

type ExploreDoc = { nodes: { id: string; label?: string; name?: string; type: string; hebrewName?: string; mentions?: number; witnessCount?: number; core?: boolean }[] };

export async function exploreMd(db: D1, o: string) {
  const d = await getDoc<ExploreDoc>(db, 'explore', true);
  const m = await getDoc<Manifest>(db, 'manifest', true);
  const nodes = (d?.nodes || []).filter((n) => n.type !== 'SESSION' && n.type !== 'WITNESS' && n.core);
  const groups = new Map<string, typeof nodes>();
  for (const n of nodes) groups.set(n.type, [...(groups.get(n.type) || []), n]);
  const out = [`# People, places, organisations, documents and events`, '', `${m?.entities.toLocaleString('en-US') ?? 'About 8,000'} records were named in testimony. Below are the ${nodes.length} named by two witnesses or more, by how often they were named. Any record: ${o}/explore/<id>.md; find one by name with ${o}/api/v2/suggest?q=<name>.`, ''];
  for (const [type, list] of [...groups.entries()].sort((a, b) => b[1].length - a[1].length)) {
    out.push(`## ${type.charAt(0) + type.slice(1).toLowerCase()}s (${list.length})`);
    out.push(list.sort((a, b) => (b.mentions || 0) - (a.mentions || 0)).map((n) => `[${esc(n.label || n.name || n.id)}](${o}${recordPath(n.id)}.md)`).join(' · '), '');
  }
  return out.join('\n');
}

export async function searchMd(db: D1, o: string, p: URLSearchParams) {
  const q = p.get('q') || '';
  if (!q.trim()) return `# Search\n\nAdd ?q=<words> to search every line of the trial, in English or Hebrew. Options: &lang=en|he, &witness=<witness id>, &scope=testimony, &page=<n>.`;
  const r = await searchTrial(db, { q, lang: p.get('lang'), witness: p.get('witness'), scope: p.get('scope'), page: Number(p.get('page')) || 0 });
  const out = [`# Search: ${q}`, '', `${r.total.toLocaleString('en-US')} lines (${r.byLang.en} English, ${r.byLang.he} Hebrew)${r.alsoAs.length ? `, also searched as ${r.alsoAs.join(', ')}` : ''}${r.mode === 'words' ? ', every word anywhere in the line' : ''}. Page ${r.page + 1}.`, ''];
  if (r.witnesses.length) out.push(`Most in the testimony of: ${r.witnesses.slice(0, 10).map((w) => `${w.nameEn} (${w.n})`).join(', ')}${r.outsideTestimony ? `; ${r.outsideTestimony} outside testimony` : ''}.`, '');
  for (const h of r.results) {
    out.push(`- **${h.witnessName ? `${h.witnessName}, ` : ''}session ${h.session} (${when(h.session)}), ${h.lang === 'he' ? 'Hebrew' : 'English'}**${h.speaker ? `, ${one(h.speaker)}` : ''}: ${one(h.text)}`);
    out.push(`  ${o}${h.href.replace(/^\/t\/([a-z0-9-]+)/, (_, id) => (h.witnessName ? witnessPath({ nameEn: h.witnessName }) : `/t/${id}`))} [${h.session}:${h.i}]`);
  }
  if (r.total > (r.page + 1) * r.pageSize) out.push('', `Next page: ${o}/search.md?${new URLSearchParams({ ...Object.fromEntries(p), page: String(r.page + 1) })}`);
  return out.join('\n');
}

export { anchor };

/** /sessions.md: every session, its date and who testified. */
export async function sessionsMd(db: D1, o: string) {
  const ws = await witnesses(db);
  const by = new Map<number, string[]>();
  for (const w of ws) for (const s of w.sessions || []) by.set(s, [...(by.get(s) || []), `[${w.nameEn}](${o}${witnessPath(w)}.md)`]);
  const out = [`# The sessions of the trial`, '', `All ${LAST_SESSION} sessions of the trial of Adolf Eichmann before the District Court of Jerusalem, 11 April to 15 December 1961, each in English and in the Hebrew protocol. The opening speech (sessions 6 to 8) is kept under session 6 and the Judgment (sessions 115 to 118) under session 115. The accused testified in sessions 75 to 107.`, ''];
  for (let n = 1; n <= LAST_SESSION; n++) {
    const info = sessionInfo(n);
    const who = n >= 75 && n <= 107 ? '' : (by.get(info.heldUnder ?? n) || []).join(', ');
    out.push(`- [Session ${n}](${o}/s/${n}.md) · ${when(n) || 'date not recorded'}${info.note ? ` · ${info.note}` : ''}${who ? ` · ${who}` : ''}`);
  }
  return out.join('\n');
}
