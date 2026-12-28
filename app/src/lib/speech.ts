// The Attorney General's opening speech as pipeline/build_opening_statement.py writes it:
// `## ` headings, blank-line separated paragraphs, `> ` quoted documents (a line break inside one
// is a line of verse, an empty `>` line starts its next paragraph), `**name** ` where someone else
// speaks, `{…}` for the transcript's own notes, `<!-- missing: … -->` where a source has a hole.

export type SpeechBlock =
  | { kind: 'heading'; text: string }
  | { kind: 'paragraph'; text: string; speaker?: string }
  | { kind: 'quote'; paragraphs: string[][] }
  | { kind: 'missing'; what: string };

export function parseSpeech(md: string): SpeechBlock[] {
  return md.split(/\n{2,}/).map((b) => b.trim()).filter(Boolean).map((b): SpeechBlock => {
    const missing = /^<!-- missing: (.*) -->$/.exec(b);
    if (missing) return { kind: 'missing', what: missing[1] };
    if (b.startsWith('## ')) return { kind: 'heading', text: b.slice(3) };
    if (b.startsWith('>')) {
      const lines = b.split('\n').map((l) => l.replace(/^>\s?/, ''));
      const paragraphs: string[][] = [[]];
      for (const l of lines) {
        if (l) paragraphs[paragraphs.length - 1].push(l);
        else paragraphs.push([]);
      }
      return { kind: 'quote', paragraphs: paragraphs.filter((p) => p.length) };
    }
    const spoken = /^\*\*([^*]+)\*\* ([\s\S]*)$/.exec(b);
    return spoken ? { kind: 'paragraph', speaker: spoken[1], text: spoken[2] } : { kind: 'paragraph', text: b };
  });
}

/** A line cut into its own words, the transcript's notes, and foreign phrases printed in quotation
 *  marks, which need their own direction inside Hebrew or their marks land on the wrong side. */
export type SpeechPart = { kind: 'text' | 'note' | 'foreign'; text: string };

export function speechParts(text: string, he: boolean): SpeechPart[] {
  const re = he ? /“[^”א-ת]*[A-Za-z][^”א-ת]*”/g : /\{([^}]*)\}/g;
  const out: SpeechPart[] = [];
  let last = 0;
  for (const m of text.matchAll(re)) {
    if (m.index > last) out.push({ kind: 'text', text: text.slice(last, m.index) });
    out.push(he ? { kind: 'foreign', text: m[0] } : { kind: 'note', text: m[1] });
    last = m.index + m[0].length;
  }
  if (last < text.length) out.push({ kind: 'text', text: text.slice(last) });
  return out;
}
