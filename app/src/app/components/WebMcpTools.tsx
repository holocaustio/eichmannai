'use client';

// WebMCP: the archive's read-only tools, registered in the page for browser agents
// (document.modelContext.registerTool; navigator.modelContext only where the first is missing).
// The same tools are served over MCP at /mcp. Every tool only reads, and returns text other
// people wrote (court testimony), so each carries readOnlyHint and untrustedContentHint.
import { useEffect } from 'react';

type Tool = {
  name: string;
  title: string;
  description: string;
  inputSchema: Record<string, unknown>;
  annotations: Record<string, boolean>;
  execute: (args: Record<string, unknown>) => Promise<{ content: { type: 'text'; text: string }[]; isError?: boolean }>;
};
type ModelContext = { registerTool: (t: Tool, o?: { signal?: AbortSignal }) => unknown; unregisterTool?: (name: string) => void };

const hints = { readOnlyHint: true, untrustedContentHint: true, destructiveHint: false, openWorldHint: false };
const text = (t: string, isError = false) => ({ content: [{ type: 'text' as const, text: t }], ...(isError ? { isError } : {}) });
const get = async (url: string) => {
  const r = await fetch(url, { headers: { accept: 'text/markdown, application/json' } });
  const body = await r.text();
  return r.ok ? text(body) : text(`${r.status}: ${body.slice(0, 500)}`, true);
};
const str = (v: unknown) => (typeof v === 'string' ? v.trim() : '');
const lang = (v: unknown) => (v === 'he' ? 'he' : v === 'both' ? 'both' : 'en');

const TOOLS: Tool[] = [
  {
    name: 'search_trial',
    title: 'Search the trial record',
    description: 'Search every line of the Eichmann trial transcript, in English and Hebrew. Returns matching lines with witness, session and a link to each line.',
    inputSchema: {
      type: 'object',
      properties: {
        q: { type: 'string', description: 'Words or a phrase to find, in English or Hebrew.' },
        lang: { type: 'string', enum: ['en', 'he'], description: 'Only lines in this language. Omit for both.' },
        witness: { type: 'string', description: 'Only lines from this witness (id from find_record_or_witness).' },
        page: { type: 'integer', minimum: 0, description: 'Results page, from 0.' },
      },
      required: ['q'],
    },
    annotations: hints,
    execute: async (a) => {
      const q = str(a.q);
      if (!q) return text('Give q: the words to search for.', true);
      const p = new URLSearchParams({ q });
      if (a.lang === 'en' || a.lang === 'he') p.set('lang', a.lang);
      if (str(a.witness)) p.set('witness', str(a.witness));
      if (Number.isInteger(a.page)) p.set('page', String(a.page));
      return get(`/search.md?${p}`);
    },
  },
  {
    name: 'find_record_or_witness',
    title: 'Find a witness or record by name',
    description: 'Look up a witness, session, person, place, organisation or event by name (English or Hebrew). Returns the matching names with their ids and page links.',
    inputSchema: {
      type: 'object',
      properties: { name: { type: 'string', description: 'A name or the start of one, e.g. "Kovner" or "Theresienstadt".' } },
      required: ['name'],
    },
    annotations: hints,
    execute: async (a) => {
      const name = str(a.name);
      if (!name) return text('Give name: what to look up.', true);
      return get(`/api/v2/suggest?q=${encodeURIComponent(name)}`);
    },
  },
  {
    name: 'read_testimony',
    title: 'Read a witness testimony',
    description: 'Read the testimony of one witness: summary, key moments, places, the people and places named, and the full transcript, each line with its [session:turn] address.',
    inputSchema: {
      type: 'object',
      properties: {
        witness: { type: 'string', description: 'The witness name or id, e.g. "Abba Kovner".' },
        lang: { type: 'string', enum: ['en', 'he', 'both'], description: 'Transcript language. Default en.' },
      },
      required: ['witness'],
    },
    annotations: hints,
    execute: async (a) => {
      const w = str(a.witness);
      if (!w) return text('Give witness: a name or id.', true);
      return get(`/witnesses/${encodeURIComponent(w)}.md?lang=${lang(a.lang)}`);
    },
  },
  {
    name: 'read_session',
    title: 'Read a court session',
    description: 'Read the transcript of one of the 121 sessions of the trial, with its date and witnesses. Session 6 holds the opening speech, 115 the Judgment.',
    inputSchema: {
      type: 'object',
      properties: {
        session: { type: 'integer', minimum: 1, maximum: 121, description: 'Session number, 1 to 121.' },
        lang: { type: 'string', enum: ['en', 'he'], description: 'Transcript language. Default en.' },
      },
      required: ['session'],
    },
    annotations: hints,
    execute: async (a) => {
      const n = Number(a.session);
      if (!Number.isInteger(n) || n < 1 || n > 121) return text('Give session: a number from 1 to 121.', true);
      return get(`/s/${n}.md${a.lang === 'he' ? '?lang=he' : ''}`);
    },
  },
  {
    name: 'read_record',
    title: 'Read a person, place or event record',
    description: 'Read what the testimony says about one person, place, organisation, document or event: summary, facts, events and every line that names it.',
    inputSchema: {
      type: 'object',
      properties: { record: { type: 'string', description: 'A record id (e.g. "place-auschwitz") or a name.' } },
      required: ['record'],
    },
    annotations: hints,
    execute: async (a) => {
      const r = str(a.record);
      if (!r) return text('Give record: an id or a name.', true);
      return get(`/explore/${encodeURIComponent(r)}.md`);
    },
  },
  {
    name: 'open_page',
    title: 'Open a page of the archive',
    description: 'Navigate this tab to a page of the archive: the home page, the witnesses, a witness, a session, a record, explore, the opening speech, the Judgment, search results or the developer guide.',
    inputSchema: {
      type: 'object',
      properties: {
        page: { type: 'string', enum: ['home', 'witnesses', 'witness', 'session', 'record', 'explore', 'opening-statement', 'verdict', 'search', 'developers', 'about'], description: 'Which page to open.' },
        value: { type: 'string', description: 'For witness: the name; session: the number; record: the id; search: the words.' },
      },
      required: ['page'],
    },
    annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: true, openWorldHint: false },
    execute: async (a) => {
      const v = str(a.value);
      const map: Record<string, string> = {
        home: '/', witnesses: '/witnesses', explore: '/explore', 'opening-statement': '/opening-statement', verdict: '/verdict', developers: '/developers', about: '/about',
        witness: `/witnesses/${encodeURIComponent(v)}`, session: `/s/${encodeURIComponent(v)}`, record: `/explore/${encodeURIComponent(v)}`, search: `/search?q=${encodeURIComponent(v)}`,
      };
      const page = str(a.page);
      const to = map[page];
      if (!to) return text(`Unknown page "${page}". Use one of: ${Object.keys(map).join(', ')}.`, true);
      if (['witness', 'session', 'record', 'search'].includes(page) && !v) return text(`Give value for ${page}.`, true);
      window.location.assign(to);
      return text(`Opening ${to}`);
    },
  },
];

export default function WebMcpTools() {
  useEffect(() => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const mc: ModelContext | undefined = (document as any).modelContext || (navigator as any).modelContext;
    if (!mc?.registerTool) return;
    const ac = new AbortController();
    for (const t of TOOLS) {
      try {
        mc.registerTool(t, { signal: ac.signal });
      } catch {
        /* already registered */
      }
    }
    return () => {
      ac.abort();
      for (const t of TOOLS) try { mc.unregisterTool?.(t.name); } catch { /* gone */ }
    };
  }, []);
  return null;
}
