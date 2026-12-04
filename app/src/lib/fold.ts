// Search folding, one character for one character (so positions in the folded text are
// positions in the original): lower case, accents removed, Hebrew final letters to their
// plain forms, anything that is not a letter or digit to a space.
// Must match fold() in pipeline/build_d1.py, which built the index.
const FINALS: Record<string, string> = { 'ך': 'כ', 'ם': 'מ', 'ן': 'נ', 'ף': 'פ', 'ץ': 'צ' };
const SPECIAL: Record<string, string> = { 'ł': 'l', 'Ł': 'l', 'đ': 'd', 'ø': 'o', 'Ø': 'o', 'ı': 'i', 'ß': 's' };
const ALNUM = /^[\p{L}\p{N}]$/u;

export function fold(s: string): string {
  let out = '';
  for (let k = 0; k < s.length; k++) {
    const ch = s[k];
    if (SPECIAL[ch]) { out += SPECIAL[ch]; continue; }
    let d = ch.normalize('NFD')[0] || ch;
    d = d.toLowerCase();
    if (d.length !== 1) d = ' ';
    d = FINALS[d] || d;
    out += ALNUM.test(d) ? d : ' ';
  }
  return out;
}

/** Folded, with runs of spaces collapsed: the form queries are matched in. */
export function foldQuery(s: string): string {
  return fold(s).trim().replace(/\s+/g, ' ');
}

/** Ranges [a, b) in `text` where any of the folded terms occurs. */
export function findTerms(text: string, terms: string[]): [number, number][] {
  const f = fold(text);
  const out: [number, number][] = [];
  for (const t of terms.filter((x) => x.length >= 2).sort((a, b) => b.length - a.length)) {
    let k = -1;
    while ((k = f.indexOf(t, k + 1)) >= 0) {
      if (!out.some(([a, b]) => k < b && a < k + t.length)) out.push([k, k + t.length]);
    }
  }
  return out.sort((a, b) => a[0] - b[0]);
}
