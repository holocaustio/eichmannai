#!/usr/bin/env python3
"""Line up the English and the Hebrew record of every session.

The two were transcribed separately and split into lines differently, so line 40 of one is not line 40 of
the other. For each session this finds which lines say the same thing: same speaker, similar length, the
same numbers and document marks. Writes pipeline/work/courtroom/align.json:
  {session: [[english line, hebrew line, how many lines in a row match], ...]}
"""
import json, math, re, sqlite3
import multiprocessing as mp
from pathlib import Path

import numpy as np

WORK = Path(__file__).resolve().parents[1] / 'work' / 'courtroom'
WHO = {'P': ('Presiding Judge', 'אב בית הדין'), 'H': ('Attorney General', 'היועץ המשפטי'), 'S': ('Dr. Servatius', 'Dr Servatius', 'ד״ר סרבציוס'),
       'B': ('State Attorney Bach', 'Mr. Bach', 'מר בך'), 'O': ('State Attorney Bar-Or', 'מר בר־אור'), 'E': ('Accused', 'The Accused', 'הנאשם', 'אייכמן'),
       'V': ('Judge Halevi', 'השופט הלוי'), 'R': ('Judge Raveh', 'השופט רוה'), 'Q': ('Q',), 'A': ('A',)}
CLASS = {name: k for k, names in WHO.items() for name in names}
# Session 114 of the Hebrew record runs on into the judgment, which the English record keeps as session 115.
HEBREW_JUDGMENT = (114, 64)


def kind(speaker):
    if speaker in CLASS:
        return CLASS[speaker]
    if speaker and (speaker.startswith('Witness') or speaker.startswith('העד')):
        return 'W'
    return 'x' if speaker else 'n'


def lines(db, lang, session):
    rows = db.execute('SELECT i,speaker,text FROM turns WHERE lang=? AND session=? ORDER BY i', (lang, session)).fetchall()
    return [(i, kind(sp), len(t), set(re.findall(r'\d{2,}', t))) for i, sp, t in rows]


def align(session):
    db = sqlite3.connect(WORK / 'trial.sqlite')
    E, H = lines(db, 'en', session), lines(db, 'he', session)
    if session == 114:
        H = [h for h in H if h[0] < HEBREW_JUDGMENT[1]]
    n, m = len(E), len(H)
    if not n or not m:
        return session, None
    ratio = sum(h[2] for h in H) / max(1, sum(e[2] for e in E))
    band, skip = max(60, abs(n - m) + 40), -0.45
    score, back = np.full((n + 1, m + 1), -1e9), np.zeros((n + 1, m + 1), 'i1')
    score[0] = [skip * j for j in range(m + 1)]
    back[0] = 2
    for i in range(1, n + 1):
        score[i, 0], back[i, 0] = skip * i, 1
        _, ek, el, en = E[i - 1]
        mid = int(i * m / n)
        for j in range(max(1, mid - band), min(m, mid + band) + 1):
            _, hk, hl, hn = H[j - 1]
            s = 1.0 if ek == hk else -0.2 if {ek, hk} <= set('AWE') or {ek, hk} <= set('QHBOS') else -1.4
            s += 0.5 - 0.55 * abs(math.log((hl + 12) / (el * ratio + 12)))
            if en and hn:
                same = len(en & hn)
                s += min(2.4, 1.2 * same) if same else -0.3
            a, b, c = score[i - 1, j - 1] + s, score[i - 1, j] + skip, score[i, j - 1] + skip
            score[i, j], back[i, j] = max((a, 0), (b, 1), (c, 2), key=lambda v: v[0])
    pairs, i, j = [], n, m
    while i > 0 and j > 0:
        if back[i, j] == 0:
            pairs.append((E[i - 1][0], H[j - 1][0])); i -= 1; j -= 1
        elif back[i, j] == 1:
            i -= 1
        else:
            j -= 1
    runs = []
    for a, b in reversed(pairs):
        if runs and runs[-1][0] + runs[-1][2] == a and runs[-1][1] + runs[-1][2] == b:
            runs[-1][2] += 1
        else:
            runs.append([a, b, 1])
    return session, runs


def main():
    with mp.Pool() as pool:
        out = {s: r for s, r in pool.map(align, range(1, 122), chunksize=4) if r}
    (WORK / 'align.json').write_text(json.dumps(out))
    print(len(out), 'sessions,', sum(r[2] for v in out.values() for r in v), 'lines matched')


if __name__ == '__main__':
    main()
