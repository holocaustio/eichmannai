import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { findTerms, fold, foldQuery } from '@/lib/fold';

const SAMPLES = [
  'Abba Kovner, Vilna: “We shall not go like sheep.”',
  'Łódź, Kraków, Gross-Rosen, Müller, Weiß',
  'אבא קובנר, וילנה: ״ישיבה מס׳ 27״',
  'שָׁלוֹם ץ ף ן ם ך',
  'Session 121 [The Accused rises]',
  '',
];

describe('fold', () => {
  it.each(SAMPLES)('keeps every character in its place: %s', (text) => {
    expect(fold(text)).toHaveLength(text.length);
  });

  it('ignores case, accents and Hebrew final letters', () => {
    expect(foldQuery('  KRAKÓW ')).toBe('krakow');
    expect(foldQuery('Łódź')).toBe('lodz');
    expect(fold('שלום')).toBe(fold('שלומ'));
  });

  it('matches fold() in pipeline/build_d1.py, which built the index', () => {
    const script = [
      'import importlib.util, json, sys',
      's = importlib.util.spec_from_file_location("b", sys.argv[1]); m = importlib.util.module_from_spec(s); s.loader.exec_module(m)',
      'print(json.dumps([m.fold(x) for x in json.loads(sys.argv[2])]))',
    ].join('\n');
    const file = path.resolve(import.meta.dirname, '../../pipeline/build_d1.py');
    const run = spawnSync('python3', ['-B', '-c', script, file, JSON.stringify(SAMPLES)], { encoding: 'utf8' });
    expect(run.status, run.stderr || String(run.error)).toBe(0);
    expect(SAMPLES.map(fold)).toEqual(JSON.parse(run.stdout));
  });
});

describe('findTerms', () => {
  it('points at the exact words in the original text', () => {
    const text = 'I was born in Kraków, and Kraków I left.';
    expect(findTerms(text, ['krakow']).map(([a, b]) => text.slice(a, b))).toEqual(['Kraków', 'Kraków']);
  });

  it('prefers the longer term and never overlaps', () => {
    const text = 'the Warsaw Ghetto';
    expect(findTerms(text, ['warsaw', 'warsaw ghetto']).map(([a, b]) => text.slice(a, b))).toEqual(['Warsaw Ghetto']);
  });
});
