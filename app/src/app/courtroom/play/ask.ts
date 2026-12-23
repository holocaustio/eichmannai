// Questions while the trial is stopped. The answer comes from the site's assistant (/api/ai-assistant), which is given the lines being
// heard and the passages of the record that match the question (/api/v2/ask-context), and must cite the lines it uses.
import { SYSTEM_PROMPTS } from '../../components/AIAssistant/AIAssistantProvider';
import type { Doc, Part, Scene } from './script';

export type Message = { role: 'user' | 'assistant'; content: string; next?: string[]; /** no answer, only the lines that were found */ found?: boolean };

/** the lines around the one on screen, as the assistant reads them */
export function around(scene: Scene, part: Part, d: Doc, i: number, max = 26000) {
  const k = Math.max(0, d.turns.findIndex((t) => t.i >= i)), line = (n: number) => `[${d.s}:${d.turns[n].i}] ${d.who[n].name || (d.who[n].fig === 'witness' ? scene.title : '')}: ${d.turns[n].text.replace(/\s+/g, ' ').slice(0, 3000)}`;
  let a = k, b = k, size = 0; const out = [line(k)];
  while (size < max && (a > 0 || b < d.turns.length - 1)) { if (a > 0) { const l = line(--a); out.unshift(l); size += l.length; } if (b < d.turns.length - 1 && size < max) { const l = line(++b); out.push(l); size += l.length; } }
  return out.join('\n');
}

export async function ask(o: { question: string; history: Message[]; scene: Scene; part: Part; doc: Doc; line: number; onText: (t: string) => void; signal: AbortSignal }): Promise<Message> {
  const { scene, part, doc, line, question } = o;
  const found = await fetch(`/api/v2/ask-context?q=${encodeURIComponent(`${scene.who ? scene.title + ' ' : ''}${question}`.slice(0, 290))}`, { signal: o.signal }).then((r) => (r.ok ? r.json() : null)).catch(() => null);
  const content = `The viewer is watching a reconstruction of the courtroom and has stopped at line [${doc.s}:${line}], in the scene "${scene.title}" (${scene.note}).\n\nWHAT IS BEING HEARD, WITH THE LINES BEFORE AND AFTER:\n${around(scene, part, doc, line)}${found?.context ? `\n\nOTHER PASSAGES OF THE RECORD THAT MATCH THE QUESTION:\n${String(found.context).slice(0, 40000)}` : ''}`;
  const written = await answer(o, content).catch((e) => { if (o.signal.aborted) throw e; console.error(e); return null; }); if (written) return written;
  const lines = matching(String(found?.context ?? ''), question); if (!lines) throw new Error('no answer');
  return { role: 'assistant', found: true, content: lines };
}

/** without the assistant: the lines of the record that share most words with the question */
function matching(context: string, question: string) {
  const words = [...new Set(question.toLowerCase().match(/[\p{L}\d]{4,}/gu) ?? [])], all = [...context.matchAll(/^\[(\d+:\d+)\] ([^\n]{25,})/gm)].map((m) => ({ at: m[1], t: m[2], n: words.filter((w) => m[2].toLowerCase().includes(w)).length }));
  return all.sort((a, b) => b.n - a.n || b.t.length - a.t.length).slice(0, 5).map((l) => { const k = Math.max(0, ...words.map((w) => l.t.toLowerCase().indexOf(w))), a = Math.max(0, k - 120); return `- ${a ? '…' : ''}${l.t.slice(a, a + 260)}${l.t.length > a + 260 ? '…' : ''} [${l.at}]`; }).join('\n');
}

async function answer(o: Parameters<typeof ask>[0], content: string): Promise<Message> {
  const { scene, part, question } = o;
  const r = await fetch('/api/ai-assistant', { method: 'POST', signal: o.signal, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ contextType: 'trial', contextTitle: `${scene.title}, session ${part.s}`, contextContent: content, systemPrompt: SYSTEM_PROMPTS.trial, messages: [...o.history.slice(-8).map(({ role, content }) => ({ role, content })), { role: 'user', content: question }] }) });
  if (!r.ok || !r.body) throw new Error('assistant ' + r.status);
  const reader = r.body.getReader(), dec = new TextDecoder(); let all = '';
  for (;;) { const { done, value } = await reader.read(); if (done) break; all += dec.decode(value, { stream: true }); o.onText(all.split('---FOLLOW_UP')[0]); }
  const [text, more = ''] = all.split(/-*FOLLOW_UP-*/); if (!text.trim()) throw new Error('empty answer');
  return { role: 'assistant', content: text.replace(/-+\s*$/, '').trim(), next: more.split('\n').map((q) => /^\s*\d+\.\s*(.+\S)/.exec(q)?.[1] ?? '').filter(Boolean).slice(0, 3) };
}
