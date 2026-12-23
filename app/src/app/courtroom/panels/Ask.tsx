'use client';

// Ask about what is being heard. Opening this stops the trial; answers point to lines, and a line takes the viewer to where it was said.
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { ask, type Message } from '../play/ask';
import type { Part, Scene, Script } from '../play/script';

/** the little formatting the assistant uses, with [27:581] turned into a way to that line */
function Answer({ text, onCite }: { text: string; onCite: (s: number, i: number) => boolean }) {
  const inline = (t: string) => t.split(/(\[\d{1,3}:\d{1,5}\]|\*\*[^*]+\*\*)/g).map((x, k) => {
    const c = /^\[(\d+):(\d+)\]$/.exec(x); if (c) return <button key={k} className="ct-cite" onClick={() => { if (!onCite(+c[1], +c[2])) window.open(`/s/${c[1]}#s${c[1]}-t${c[2]}-en`, '_blank', 'noopener'); }} title="Go to this line in the room">{c[1]}:{c[2]}</button>;
    return x.startsWith('**') ? <b key={k}>{x.slice(2, -2)}</b> : x;
  });
  const lines = text.split('\n').map((l) => l.trim()).filter(Boolean);
  return <>{lines.map((l, k) => { const m = /^(?:[-*•]|\d+\.)\s+(.*)/.exec(l); return <p key={k} className={m ? 'li' : undefined}>{inline(m ? m[1] : l.replace(/^#+\s*/, ''))}</p>; })}</>;
}

export function AskPanel({ script, scene, part, line, text, onCite }: { script: Script; scene: Scene; part: Part; line: number; text: string; onCite: (s: number, i: number) => boolean }) {
  const [all, setAll] = useState<Message[]>([]), [q, setQ] = useState(''), [live, setLive] = useState<string | null>(null), [bad, setBad] = useState(''), stop = useRef<AbortController | null>(null), end = useRef<HTMLDivElement>(null), field = useRef<HTMLTextAreaElement>(null);
  useEffect(() => () => stop.current?.abort(), []);
  useEffect(() => { if (window.matchMedia('(pointer: fine)').matches) field.current?.focus({ preventScroll: true }); }, []);
  useEffect(() => { end.current?.scrollIntoView({ block: 'nearest' }); }, [all, live]);
  const send = async (question: string) => {
    question = question.trim(); if (!question || live !== null) return; setQ(''); setBad(''); setLive(''); const history = all; setAll([...history, { role: 'user', content: question }]); const c = (stop.current = new AbortController());
    try { const doc = await script.doc(part.s, 'en'); const a = await ask({ question, history, scene, part, doc, line, onText: setLive, signal: c.signal }); setAll((v) => [...v, a]); }
    catch (e) { if (!c.signal.aborted) { console.error(e); setBad('No answer came back. Try again in a moment.'); setAll(history); setQ(question); } }
    setLive(null);
  };
  const first = scene.who ? [`Who was ${scene.title}?`, 'What is being described here?', 'What did this witness say about Eichmann?'] : ['What is happening at this point?', 'Explain this passage in plain words', 'Who is speaking, and to whom?'];
  const next = all.length ? all[all.length - 1].next ?? [] : first;
  return (
    <>
      <h2>Ask about this moment</h2>
      <blockquote className="ct-quote">{text}</blockquote>
      <div className="ct-scroll ct-talk" aria-live="polite">
        {all.map((m, k) => <div key={k} className={m.role}>{m.role === 'user' ? <p>{m.content}</p> : <>{m.found && <p className="ct-wait">The assistant did not answer. These lines of the record come closest to your question:</p>}<Answer text={m.content} onCite={onCite} /></>}</div>)}
        {live !== null && <div className="assistant">{live ? <Answer text={live} onCite={onCite} /> : <p className="ct-wait">Reading the record</p>}</div>}
        {bad && <p className="ct-err" role="alert">{bad}</p>}
        {live === null && !bad && <div className="ct-next">{next.map((x) => <button key={x} className="ct-btn" onClick={() => send(x)}>{x}</button>)}</div>}
        <div ref={end} />
      </div>
      <form className="ct-ask" onSubmit={(e) => { e.preventDefault(); void send(q); }}>
        <textarea ref={field} rows={2} value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); void send(q); } }} placeholder="Your question" aria-label="Your question" maxLength={600} />
        <button className="ct-main" disabled={!q.trim() || live !== null}>Ask</button>
      </form>
      <p className="ct-small">Answers are written by AI and can be wrong. Open the lines they cite to check. <Link href="/search">Search the record yourself</Link></p>
    </>
  );
}
