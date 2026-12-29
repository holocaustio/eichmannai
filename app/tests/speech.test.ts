import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { parseSpeech, speechParts } from '@/lib/speech';

const root = path.resolve(import.meta.dirname, '../..');
const read = (f: string) => readFileSync(path.join(root, f), 'utf8');
const en = read('app/public/data/opening-statement-en.md');
const he = read('app/public/data/opening-statement.md');
const plain = (s: string) => s.replace(/\[\[[A-Z_]+:[^\]|]+\|([^\]]+)\]\]/g, '$1');

describe('the opening speech, English', () => {
  it('has nothing from the web page it was copied from', () => {
    expect(en).not.toMatch(/Nizkor|Site Map|Previous|footer-default|educational purposes|\(Part \d+ of|^empty$|^domain:/m);
  });

  it('keeps every word of the source, and adds none', () => {
    const source = read('downloads/nizkor-transcripts/vol1/006-007-008.md')
      .split(/<!-- Part \d+ -->/).slice(1)
      .map((p) => p.split(/\n\[\s*\n\s*Previous/)[0].replace(/^[\s\S]*?\(Part \d+ of \d+\)/, ''))
      .join('\n');
    const letters = (s: string) => s.replace(/[^\p{L}\p{N}]+/gu, '');
    const from = letters(source.slice(source.indexOf('\nIntroduction\n')));
    const got = letters(plain(en).replace(/<!--.*-->/g, ''));
    // the corrections listed in FIX_EN are single letters; anything lost or invented is longer
    expect(Math.abs(from.length - got.length)).toBeLessThan(15);
    const chunks = from.match(/.{60}/g)!;
    const lost = chunks.filter((c) => !got.includes(c));
    expect(lost.length).toBeLessThanOrEqual(35);
  });

  it('says where the source has holes', () => {
    expect(parseSpeech(en).filter((b) => b.kind === 'missing').map((b) => b.what)).toEqual(['part 6', 'closing words']);
  });
});

describe('the opening speech, Hebrew', () => {
  it('has its punctuation after the word, brackets the right way round and no stray glyphs', () => {
    expect(he).not.toMatch(/ [,.;:)](?!\.)/);
    expect(he).not.toMatch(/^[^()\n]*\)/m);
    expect(he).not.toMatch(/[☻\ue000-\uf8ff\u202a-\u202e\u05bfÎÏÌ]/);
    expect(he).not.toContain('ישיבות מס׳');
  });

  it('closes every bracket it opens, once', () => {
    const wrong = he.split('\n').filter((p) => /[()]/.test(p.replace(/\([^()]*\)/g, '')));
    expect(wrong).toEqual([]);
  });

  it('puts vowel points on their letter', () => {
    expect(he).not.toMatch(/(^|[\s"״(])[\u05b0-\u05bc]/m);
    expect(he).toContain('בִּכְיֵנוּ'.normalize('NFC'));
  });

  it('runs from the first chapter to the closing words, and names who else speaks', () => {
    const blocks = parseSpeech(he);
    expect(blocks[0]).toEqual({ kind: 'heading', text: 'הקדמה' });
    expect(blocks.filter((b) => b.kind === 'heading')).toHaveLength(10);
    expect(blocks.at(-1)).toMatchObject({ text: 'ושופטי ישראל יחרצו דין אמת וצדק.' });
    expect(blocks.flatMap((b) => (b.kind === 'paragraph' && b.speaker ? [b.speaker] : []))).toEqual(['השופט הלוי', 'היועץ המשפטי']);
  });

  it('has the words the notes about the English holes point to', () => {
    const starts = parseSpeech(he).flatMap((b) => ('text' in b ? [b.text] : []));
    for (const from of ['ההשמדה בפולין', 'אשמתו של אדולף אייכמן היא בייזום']) expect(starts.some((t) => t.startsWith(from))).toBe(true);
  });
});

describe('parseSpeech', () => {
  it('keeps a quoted document together, verse in lines', () => {
    expect(parseSpeech('> one\n>\n> two\n> three')).toEqual([{ kind: 'quote', paragraphs: [['one'], ['two', 'three']] }]);
  });
  it('separates notes from the words spoken', () => {
    expect(speechParts('"live!"{Ezekiel 16:6} is', false).map((p) => p.kind)).toEqual(['text', 'note', 'text']);
    expect(speechParts('קריאות “Sieg Heil!”, אילו', true)[1]).toEqual({ kind: 'foreign', text: '“Sieg Heil!”' });
  });
});
