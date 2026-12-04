#!/usr/bin/env python3
"""Testimony text: the new cut against what production serves today.

Production files: pipeline/work/prod/{en,he}/<siteKey>.md, downloaded from
theeichmanntrial.org (identical to app/public/data/testimonies).

Text is compared as 5-word shingles after normalising (link markup, labels,
punctuation, niqqud and case removed), so formatting differences do not count;
only words and their order do. For each witness and language:

  covers    share of the new testimony that the production file contains
  leak      share of the production file that is another witness's testimony (and whose)
  outside   share that is transcript but no testimony (procedure, documents read between witnesses)
  unfound   share found nowhere in the transcript, in any session (garbled order, invented or mis-read text)
  qq        questions directly followed by another question: an answer lost
Writes pipeline/work/eval-prod-text.json and prints a summary.
"""
import glob, json, os, re, statistics, sys
from collections import Counter, defaultdict

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
W = os.path.join(ROOT, "pipeline/work")
K = 5
NIQQUD = re.compile(r"[֑-ׇ]")

def norm_words(text, lang):
    text = re.sub(r"\[\[[A-Z_]+:[^|\]]+\|([^\]]+)\]\]", r"\1", text)      # [[PERSON:id|Name]] -> Name
    text = NIQQUD.sub("", text)
    text = text.replace("־", " ").replace("–", " ").replace("-", " ")
    text = re.sub(r"[^\w\s]", " ", text.lower())
    return text.split()

def shingles(words):
    return {" ".join(words[k:k + K]) for k in range(len(words) - K + 1)}

LABEL_EN = re.compile(r"^\*\*([^*]{1,80}?)[:.]\*\*\s*", re.M)
def prod_turns(md, lang):
    """Turns of a production file: its bold labels, in order."""
    body = md.split("---", 1)[1] if "---" in md else md
    turns = []
    for para in re.split(r"\n\s*\n", body):
        p = para.strip()
        if not p or p.startswith("#"):
            continue
        m = LABEL_EN.match(p)
        lab = m.group(1).strip() if m else ""
        turns.append((lab, p[m.end():] if m else p))
    return turns

def is_q(lab, lang):
    return lab in ("Q", "שאלה", "ש")
def is_a(lab, lang):
    return lab in ("A", "תשובה", "ת")

def main():
    bb = json.load(open(os.path.join(W, "backbone.json")))
    tests = {w["id"]: json.load(open(os.path.join(W, "testimonies", f"{w['id']}.json"))) for w in bb["witnesses"]}
    res = []
    for lang in ("en", "he"):
        # every new testimony's shingles, and which witness owns each
        owner = defaultdict(set)
        new_sh = {}
        for wid, t in tests.items():
            sh = set()
            for turn in t[lang]["turns"]:
                sh |= shingles(norm_words(turn["text"], lang))
            new_sh[wid] = sh
            for s in sh:
                owner[s].add(wid)
        # the whole transcript, every session
        corpus = set()
        for f in glob.glob(os.path.join(W, f"sessions/*.{lang}.json")):
            words = []
            for turn in json.load(open(f))["turns"]:
                words += norm_words(turn["text"], lang)
            corpus |= shingles(words)
        for w in bb["witnesses"]:
            key = w.get("siteKey")
            pf = os.path.join(W, "prod", lang, f"{key}.md") if key else None
            t = tests[w["id"]]
            new_turns = t[lang]["turns"]
            new_qq = sum(1 for a, b in zip(new_turns, new_turns[1:]) if a["kind"] == "Q" and b["kind"] == "Q")
            new_q = sum(1 for x in new_turns if x["kind"] == "Q")
            row = {"id": w["id"], "name": w["english"], "lang": lang, "sessions": sorted({s["session"] for s in t[lang]["segments"]}),
                   "newWords": sum(len(norm_words(x["text"], lang)) for x in new_turns), "newQ": new_q, "newQQ": new_qq}
            if not pf or not os.path.exists(pf):
                row["prod"] = None
                res.append(row)
                continue
            md = open(pf, encoding="utf-8").read()
            ptext = "\n".join(x[1] for x in prod_turns(md, lang))
            psh = shingles(norm_words(ptext, lang))
            mine = new_sh[w["id"]]
            others = Counter()
            outside = unfound = 0
            for s in psh:
                if s in mine:
                    continue
                o = owner.get(s)
                if o:
                    for x in o:
                        others[x] += 1
                elif s in corpus:
                    outside += 1
                else:
                    unfound += 1
            leak = sum(1 for s in psh if s not in mine and owner.get(s))
            pt = prod_turns(md, lang)
            labs = [lab for lab, _ in pt]
            qq = sum(1 for a, b in zip(labs, labs[1:]) if is_q(a, lang) and is_q(b, lang))
            nq = sum(1 for a in labs if is_q(a, lang))
            n = max(len(psh), 1)
            row.update({
                "prod": key, "prodWords": len(norm_words(ptext, lang)),
                "covers": round(len(psh & mine) / max(len(mine), 1), 3),
                "leak": round(leak / n, 3), "leakFrom": [[x, c] for x, c in others.most_common(3)],
                "outside": round(outside / n, 3), "unfound": round(unfound / n, 3),
                "prodQ": nq, "prodQQ": qq,
                "mirrored": sum(1 for _, x in pt if re.match(r"^[.\],:;?!]|^\][^\[]*\[", x.strip())),
            })
            res.append(row)
    json.dump(res, open(os.path.join(W, "eval-prod-text.json"), "w"), ensure_ascii=False, indent=1)

    for lang in ("en", "he"):
        rows = [r for r in res if r["lang"] == lang and r.get("prod")]
        none = [r["name"] for r in res if r["lang"] == lang and not r.get("prod")]
        med = lambda k: statistics.median(r[k] for r in rows)
        print(f"\n=== {lang.upper()}: {len(rows)} witnesses with a production file; none for: {', '.join(none)}")
        print(f"production covers of the new testimony: median {med('covers'):.1%}; under 90%: {sum(r['covers'] < .9 for r in rows)}; under 50%: {sum(r['covers'] < .5 for r in rows)}")
        print(f"production holds another witness's testimony (>2% of file): {sum(r['leak'] > .02 for r in rows)} witnesses")
        print(f"production text found nowhere in the transcript: median {med('unfound'):.1%}; files over 10%: {sum(r['unfound'] > .10 for r in rows)}")
        print(f"answers lost (question after question): production {sum(r['prodQQ'] for r in rows)} of {sum(r['prodQ'] for r in rows)} questions; new {sum(r['newQQ'] for r in rows)} of {sum(r['newQ'] for r in rows)}")
        if lang == "he":
            print(f"production turns with mirrored punctuation: {sum(r['mirrored'] for r in rows)}")
        worst = sorted(rows, key=lambda r: (r["leak"] + r["unfound"] + (1 - r["covers"])), reverse=True)[:12]
        for r in worst:
            lf = ", ".join(f"{bb_name(x)}" for x, _ in r["leakFrom"][:2])
            print(f"  {r['name'][:28]:28} s{','.join(map(str, r['sessions']))[:14]:14} covers {r['covers']:.0%}  leak {r['leak']:.0%}{' ('+lf+')' if r['leak']>.02 else ''}  outside {r['outside']:.0%}  unfound {r['unfound']:.0%}  qq {r['prodQQ']}/{r['prodQ']}")

_names = {}
def bb_name(x):
    if not _names:
        for w in json.load(open(os.path.join(W, "backbone.json")))["witnesses"]:
            _names[w["id"]] = w["english"]
    return _names.get(x, x)

if __name__ == "__main__":
    main()
