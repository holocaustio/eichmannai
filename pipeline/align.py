#!/usr/bin/env python3
"""Pair each English turn with its Hebrew turn, per session. No model, $0.

The two transcripts are the same proceedings, so their turns run in the same
order; they differ where one edition splits or merges a paragraph. A global
alignment (Needleman-Wunsch, banded) scores a pair by:
  - kind: Q/Q, A/A, SPEAKER/SPEAKER, STAGE/STAGE;
  - speaker: English label <-> Hebrew label, learned from a first pass
    (the most frequent partner of each English label across all sessions);
  - length: Hebrew runs ~0.64 of English; a pair far from that ratio scores lower.
A turn with no partner is a gap. A gap next to a pair whose partner is short
usually means a split: recorded as a join (en i -> he j, j+1).

Writes pipeline/work/align/<NNN>.json: {session, pairs: [[en|null, he|null, score]], stats}
and pipeline/work/align/speakers.json (the learned label map).
"""
import glob, json, math, os, re, sys
from collections import Counter, defaultdict

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
W = os.path.join(ROOT, "pipeline/work")
OUT = os.path.join(W, "align")
RATIO = 0.64
GAP = -1.2
BAND = 80

def load(s, lang):
    p = os.path.join(W, f"sessions/{s:03d}.{lang}.json")
    return json.load(open(p, encoding="utf-8"))["turns"] if os.path.exists(p) else None

def norm_en(sp):
    return re.sub(r"^(The )?", "", sp or "").strip()

def kind(t):
    # a witness's labelled answer and an "A." line are the same turn in the other edition
    if t["kind"] == "SPEAKER" and re.match(r"^(Witness\b|העדה?\s|(The )?Accused$|הנאשם$)", t["speaker"] or ""):
        return "A"
    return t["kind"]

def score(e, h, spmap):
    if kind(e) != kind(h):
        return -1.5
    s = 1.0
    if e["kind"] == "SPEAKER" and h["kind"] == "SPEAKER" and spmap:
        want = spmap.get(norm_en(e["speaker"]))
        s += 1.0 if want and want == h["speaker"] else (-0.5 if want else 0)
    le, lh = max(len(e["text"]), 1), max(len(h["text"]), 1)
    d = abs(math.log(lh / (le * RATIO)))
    s -= min(d, 3) * 0.6
    return s

def align(en, he, spmap):
    n, m = len(en), len(he)
    NEG = -1e9
    D = [[NEG] * (m + 1) for _ in range(n + 1)]
    P = [[0] * (m + 1) for _ in range(n + 1)]
    D[0][0] = 0
    for i in range(n + 1):
        c = i * m / max(n, 1)
        lo, hi = max(0, int(c - BAND)), min(m, int(c + BAND))
        for j in range(lo, hi + 1):
            if i == 0 and j == 0:
                continue
            best, how = NEG, 0
            if i and j and D[i - 1][j - 1] > NEG:
                v = D[i - 1][j - 1] + score(en[i - 1], he[j - 1], spmap)
                if v > best: best, how = v, 1
            if i and D[i - 1][j] > NEG and D[i - 1][j] + GAP > best:
                best, how = D[i - 1][j] + GAP, 2
            if j and D[i][j - 1] > NEG and D[i][j - 1] + GAP > best:
                best, how = D[i][j - 1] + GAP, 3
            D[i][j], P[i][j] = best, how
    pairs, i, j = [], n, m
    while i or j:
        how = P[i][j]
        if how == 1:
            pairs.append([i - 1, j - 1, round(score(en[i - 1], he[j - 1], spmap), 2)]); i -= 1; j -= 1
        elif how == 2:
            pairs.append([i - 1, None, None]); i -= 1
        else:
            pairs.append([None, j - 1, None]); j -= 1
    return pairs[::-1]

def main():
    os.makedirs(OUT, exist_ok=True)
    sessions = sorted({int(os.path.basename(f)[:3]) for f in glob.glob(os.path.join(W, "sessions/*.en.json"))})
    data = {s: (load(s, "en"), load(s, "he")) for s in sessions}
    data = {s: v for s, v in data.items() if v[0] and v[1]}
    # pass 1: no speaker map; learn it from SPEAKER pairs
    co = defaultdict(Counter)
    for s, (en, he) in data.items():
        for a, b, _ in align(en, he, None):
            if a is not None and b is not None and en[a]["kind"] == "SPEAKER":
                co[norm_en(en[a]["speaker"])][he[b]["speaker"]] += 1
    spmap = {k: c.most_common(1)[0][0] for k, c in co.items() if sum(c.values()) >= 2 and c.most_common(1)[0][1] / sum(c.values()) >= 0.5}
    json.dump(spmap, open(os.path.join(OUT, "speakers.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    tot = Counter()
    for s, (en, he) in data.items():
        pairs = align(en, he, spmap)
        matched = [p for p in pairs if p[0] is not None and p[1] is not None]
        good = [p for p in matched if p[2] is not None and p[2] > 0]
        st = {"en": len(en), "he": len(he), "pairs": len(matched), "confident": len(good),
              "enOnly": sum(1 for p in pairs if p[1] is None), "heOnly": sum(1 for p in pairs if p[0] is None)}
        tot.update(st)
        json.dump({"session": s, "pairs": pairs, "stats": st}, open(os.path.join(OUT, f"{s:03d}.json"), "w"), separators=(",", ":"))
    print(f"{len(data)} sessions; speaker map {len(spmap)} labels; en turns {tot['en']}, he {tot['he']}; "
          f"paired {tot['pairs']} ({tot['confident']} confident = {tot['confident'] / tot['pairs']:.1%}); en-only {tot['enOnly']}, he-only {tot['heOnly']}", file=sys.stderr)

if __name__ == "__main__":
    main()
