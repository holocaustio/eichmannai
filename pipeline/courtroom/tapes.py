"""Where on the archive's tapes each part of the record is heard.

Nobody has timed the 417 sound tapes against the transcript, so the places here are estimates, of two kinds:

* For about half of the tapes the archive's description quotes the words the tape opens with. Found again in the Hebrew
  record, those words fix the start. A line is then about a minute from its sound.
* The other descriptions tell in order what is heard. Those tapes go where the record fits the telling best, around the
  fixed ones and not on top of each other (Tapes.arrange). Tried on 73 tapes with the name of the witness hidden, this
  found the right witness for 63; it can still be several minutes off.

The court spoke at a steady 3.9 characters a second (median of 135 pairs of tapes with fixed starts, the middle 80%
between 3.0 and 6.7), and within a tape the place is by proportion.
"""
import collections, json, re
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parents[2]
RATE = 3.87
# The judgment, by hand: the archive notes the protocol page each tape begins and ends on, and often the words.
# (tape, English line of session 115 it starts at, line it ends at)
JUDGMENT = [('2sua03BM4VY', 0, 64), ('F_w95S4kptk', 64, 154), ('PhAU-np2zFM', 154, 187), ('1WTIlYgFsUQ', 187, 261), ('e8ksV6vw4qg', 352, 439), ('2fIMmec6x3U', 440, 524),
            ('lAj3mxwSUjU', 525, 564), ('QK0itRml0TI', 565, 631), ('rgeE21hrY40', 683, 740), ('mpSeR9KEhPg', 740, 821), ('XrIswIwCsc4', 821, 908), ('zI0nY319u6c', 909, 990),
            ('4J0KQwNNWRw', 990, 1047), ('dRL_HnKF2Fs', 1047, 1133), ('MxSIDleyTAI', 1133, 1207)]
# Tapes whose description quotes the opening of the sitting although their title says they come later in it: (tape, first words heard)
LATER = {'X1T_pxwDbHY': 'ליל הבדולח', 'rAI6rTIuDBA': 'הגד לנאשם לקום'}
# Tapes that go on from where another one stops: (tape, the one before it)
FOLLOWS = {'McDUquULTxo': 'rAI6rTIuDBA'}
GRID = 200                          # characters: how finely the places of a session's tapes are tried
SILENT = str.maketrans({'״': None, '"': None, '׳': None, "'": None, '־': ' ', '-': ' '})


def words(text):
    return re.sub(r'[^א-ת0-9]+', ' ', text.translate(SILENT)).split()


def stems(word):
    """the word, and the word without a Hebrew one-letter prefix"""
    return [word, word[1:]] if len(word) >= 4 and word[0] in 'והבלכמש' else [word]


class Tapes:
    def __init__(self, db):
        self.db = db
        index = json.loads((ROOT / 'datawork' / 'isa-audio' / 'index.json').read_text())
        self.by = collections.defaultdict(list)
        self.dur = {}
        judged = {t for t, _, _ in JUDGMENT}
        for r in index['recordings']:
            if r.get('media') == 'audio' and r.get('recordSession') and r.get('duration'):
                self.dur[r['id']] = r['duration']
                if r['id'] not in judged:
                    self.by[r['recordSession']].append(r)
        self.text, self.spoken, self.places, self.stand, self.moved = {}, {}, {}, {}, None

    def witnesses(self, stand):
        """who is on the stand when: {(session, witness): (from, to)}, Hebrew lines. Call before session()"""
        for (s, w), (a, b) in stand.items():
            start, total = self.record(s)[1:3]
            self.stand[s, w] = start.get(a, 0), start.get(b, total)

    def record(self, s):
        """the session's Hebrew words, where each stands, and the character offset of every line"""
        if s not in self.text:
            W, P, start, off = [], [], {}, 0
            for i, t in self.db.execute("SELECT i,text FROM turns WHERE lang='he' AND session=? ORDER BY i", (s,)):
                start[i] = off
                w = words(t)
                for k, x in enumerate(w):
                    W.append(x); P.append(off + len(t) * k // len(w))
                off += len(t) + 1
            grams = collections.defaultdict(list)
            for k in range(len(W) - 2):
                grams[tuple(W[k:k + 3])].append(k)
            self.text[s], self.spoken[s] = (P, start, off, grams), W
        return self.text[s]

    def quoted(self, r):
        """the offset of the words the description quotes, or None"""
        P, start, _, grams = self.record(r['recordSession'])
        if r['id'] in LATER:
            for i, t in self.db.execute("SELECT i,text FROM turns WHERE lang='he' AND session=? ORDER BY i", (r['recordSession'],)):
                at = t.translate(SILENT).find(LATER[r['id']])
                if at >= 0:
                    return start[i] + at
        q = words(re.sub(r'\w+\s*$', '', r.get('description') or ''))
        hits = [(j, k) for j in range(len(q) - 2) for k in grams.get(tuple(q[j:j + 3]), ())[:6]]
        votes = collections.Counter((k - j) // 25 for j, k in hits)
        if not votes:
            return None
        b, _ = votes.most_common(1)[0]
        near = [(j, k) for j, k in hits if b - 1 <= (k - j) // 25 <= b + 1]
        middle = sorted(k - j for j, k in near)[len(near) // 2]
        near = [(j, k) for j, k in near if abs(k - j - middle) < 25]
        at = P[min(near)[1]] if len({j for j, _ in near}) >= 6 else None
        # "continues", "part two": then the quoted opening of the sitting is a heading, not what is heard
        if at is not None and at < 300 and re.search('המשך|ממשיך|חלק שני|סיום', r['title']):
            return None
        return at

    def told(self, r, s=None):
        """how well the record fits the archive's summary of the tape, for every place the tape could start.
        The summary tells in order what is heard, so its rare words should come in that order at the pace of the tape"""
        s, L = s or r['recordSession'], r['duration'] * RATE
        if s not in self.places:
            at = collections.defaultdict(list)
            P, _, total, _ = self.record(s)
            for w, p in zip(self.spoken[s], P):
                for k in stems(w):
                    at[k].append(p)
            self.places[s] = {k: np.array(v, 'f4') for k, v in at.items()}, np.arange(0, total + 1, GRID, dtype='f4')
        at, grid = self.places[s]
        told, used, fit = words(r.get('description') or ''), set(), np.zeros(len(grid), 'f4')
        for j, w in enumerate(told):
            known = [(len(at[k]), k) for k in stems(w) if k in at and len(k) > 2]
            if not known or min(known)[0] > 40 or min(known)[1] in used:
                continue
            n, k = min(known)
            used.add(k)
            here = grid[:, None] + j / len(told) * L * .9
            fit += np.log(60 / n) * np.exp(-((at[k][None] - here) / (.22 * L)) ** 2).max(1)
        # the witness the archive names is heard on the tape, and is called to the stand on it unless it "continues"
        head = ' '.join(told[:12])
        on, ends = re.search('המשך|ממשיכ|ממשיך|סיום|סיים|סיימ', head), re.search('סיום|סיים|סיימ', head)
        for w in r.get('witnesses') or []:
            if w['how'] in ('name', 'text') and (s, w['id']) in self.stand:
                a, b = self.stand[s, w['id']]
                fit += 8 * ((grid < b - 300) & (grid + L > a + 300))
                if ends and set(told[:12]) & {k for x in words(w['he']) for k in stems(x) if len(k) > 2}:
                    fit += 8 * ((grid > b - 4000) & (grid < b))          # "X finished": the end of X's testimony
                fit += 5 * ((grid > a - 300) if on else (grid <= a + 300) & (grid + .8 * L > a))
        return fit

    def sitting(self, r):
        """the session a tape belongs to. The archive's numbers are one off here and there: a tape without a quote moves to
        the sitting before or after when its summary fits there far better"""
        s = r['recordSession']
        if self.quoted(r) is not None or r['id'] in FOLLOWS:
            return s
        fits = {k: float(self.told(r, k).max()) for k in (s - 1, s, s + 1) if k != 115 and self.record(k)[2]}
        k = max(fits, key=fits.get) if fits else s
        return k if k != s and fits[k] >= 25 and fits[k] >= 1.45 * fits.get(s, 0) else s

    def arrange(self, total, fixed, loose):
        """places all tapes of a session at once: those with a quote where it is, the others where the summaries fit best,
        none on top of another. Returns {tape: offset}"""
        ids = [*fixed, *loose]
        steps, full = total // GRID + 1, 1 << len(ids)
        best = np.full((steps + 1, full), -1e9, 'f4')
        best[0, 0] = 0
        how = {}
        for g in range(steps):
            better = best[g] > best[g + 1]
            best[g + 1][better] = best[g][better]
            for n, tid in enumerate(ids):
                if tid in fixed and fixed[tid] // GRID != g:
                    continue
                gain = 1000 if tid in fixed else 4 + loose[tid][g]
                free = np.array([m for m in range(full) if not m >> n & 1])
                free = free[best[g][free] > -1e8]
                if not len(free):
                    continue
                for tight, cost in ((1, 0), (.85, .5), (.67, 1.5), (.35, 8)):
                    if tight < .5 and tid not in fixed:
                        continue
                    to = min(steps, g + max(1, int(self.dur[tid] * RATE * tight / GRID)))
                    new = best[g][free] + gain - cost - (0 if g + self.dur[tid] * RATE * .67 / GRID <= steps else 6)
                    m = free | 1 << n
                    up = new > best[to][m]
                    best[to][m[up]] = new[up]
                    for x in m[up]:
                        how[to, int(x)] = (g, n)
        # back from the end: a state either came from the step before unchanged, or from a tape that ended there
        out, g, m = {}, steps, int(best[steps].argmax())
        while g > 0:
            if best[g - 1][m] == best[g][m]:
                g -= 1
                continue
            g, n = how[g, m]
            m &= ~(1 << n)
            out[ids[n]] = fixed.get(ids[n], g * GRID)
        return out

    def session(self, s):
        """[(tape, from offset, to offset, seconds, start is quoted)], in order"""
        _, start, total, _ = self.record(s)
        if not start:
            return []
        if self.moved is None:
            self.moved = {r['id']: self.sitting(r) for rs in self.by.values() for r in rs}
        fixed, loose, seen = {}, {}, []
        mine = [r for k in (s - 1, s, s + 1) for r in self.by.get(k, []) if self.moved[r['id']] == s]
        for r in sorted(mine, key=lambda r: self.quoted(r) is None):       # of two copies, the one with a known start
            said = set(words(r.get('description') or '')[2:32])
            if any(len(said & x) >= .7 * min(len(said), len(x)) for x in seen if len(said) > 9 and len(x) > 9):
                continue                                       # the archive has this tape twice
            seen.append(said)
            q = self.quoted(r)
            if q is not None:
                fixed[r['id']] = q
            else:
                loose[r['id']] = self.told(r, s)
        rows = [[at, tid not in fixed, tid, self.dur[tid]] for tid, at in self.arrange(total, fixed, loose).items()]
        rows.sort()
        for r in rows:
            prev = next((x for x in rows if x[2] == FOLLOWS.get(r[2])), None)
            if prev:
                nxt = next((x[0] for x in rows if x[0] > prev[0] and not x[1]), total)
                r[0] = int(prev[0] + (nxt - prev[0]) * prev[3] / (prev[3] + r[3]))
        rows.sort()
        out = []
        for k, (at, guess, tid, dur) in enumerate(rows):
            if out and at - out[-1][1] < 400:          # two recordings of the same stretch: keep the first
                continue
            nxt, near = next(((x[0], x[1]) for x in rows[k + 1:] if x[0] - at >= 400), (total, False))
            rate = (nxt - at) / dur
            # up to the next tape, if that is a believable pace; less stretch where a place is only the best fit
            end = nxt if 2.6 <= rate <= (6 if guess or near else 7) else min(nxt, at + dur * RATE)
            out.append((tid, at, end, dur, not guess))
        return out
