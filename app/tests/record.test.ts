import { describe, expect, it } from 'vitest';
import DATES from '@/lib/session-dates.json';
import { markText } from '@/lib/marker';
import { dateNote, saidLine } from '@/lib/said';
import { LAST_SESSION, linePath, sessionInfo } from '@/lib/trial';

describe('whose words these are', () => {
  it('names the witness only for the witness\'s own words', () => {
    expect(saidLine({ role: 'WITNESS', speaker: 'Witness' }, 'Abba Kovner')).toBe('Abba Kovner');
    for (const role of ['QUESTION', 'DEFENCE', 'PROSECUTION', 'COURT', 'OTHER']) {
      expect(saidLine({ role, speaker: '' }, 'Abba Kovner')).toContain("not the witness's words");
    }
  });

  it('marks the Accused as speaking for himself', () => {
    expect(saidLine({ role: 'ACCUSED', speaker: 'Accused' }, 'Adolf Eichmann')).toContain('his own account');
  });

  it('says when a date is not in the cited lines', () => {
    expect(dateNote('CONTEXT')).toBe('date not in the lines cited');
    expect(dateNote(null)).toBe('');
  });
});

describe('sessions', () => {
  // Known gap: no date on file for session 119. Add it from the source, then remove it here.
  const UNDATED = [119];

  it('has a date for every session but the known gaps, in order', () => {
    const dates = DATES as Record<string, string>;
    let previous = '';
    for (let n = 1; n <= LAST_SESSION; n++) {
      if (UNDATED.includes(n)) { expect(dates[n]).toBeUndefined(); continue; }
      expect(dates[n], `session ${n}`).toMatch(/^1961-\d\d-\d\d/);
      expect(dates[n] >= previous, `session ${n} is not before session ${n - 1}`).toBe(true);
      previous = dates[n];
    }
  });

  it('opened on Tuesday 11 April 1961', () => {
    expect(sessionInfo(1)).toMatchObject({ date: '1961-04-11', day: 'Tuesday' });
  });
});

describe('links people cite', () => {
  it('keep their form', () => {
    expect(linePath(27, 14, 'en', { nameEn: 'Abba Kovner' })).toBe('/witnesses/Abba%20Kovner#s27-t14-en');
    expect(linePath(27, 14, 'he')).toBe('/s/27?lang=he#s27-t14-he');
  });
});

describe('markText', () => {
  const matcher = { byFirst: new Map([['life', [['life']]]]), target: new Map([['life', 'e:org-life']]), he: false };
  it('links a name, not the same common word', () => {
    expect(markText(matcher, 'He sold it to Life in 1960.')).toEqual([[14, 18, 'org-life']]);
    expect(markText(matcher, 'He saved my life.')).toEqual([]);
  });
});
