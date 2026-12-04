#!/usr/bin/env python3
"""Compare the new testimony boundaries with what the site serves today.

For each assembled testimony: turn counts and characters per language, the
Hebrew/English length ratio, whether the two languages cover the same stretch
(relative position in the session), and the old site file's problems: lines of
another witness inside it, or a Hebrew length far from the English one.
"""
import json, os, re, sys, glob, statistics

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
W = os.path.join(ROOT, "pipeline/work")
SITE = os.path.join(ROOT, "app/public/data/testimonies")

def old_files(key):
    if not key:
        return None, None
    en = os.path.join(SITE, "en", key + ".md")
    he = os.path.join(SITE, "he", key + ".md")
    return (open(en).read() if os.path.exists(en) else None, open(he).read() if os.path.exists(he) else None)

def foreign_labels(text, own):
    labs = set(re.findall(r"\*\*Witness ([A-Z][\w\-' ]+?):\*\*", text or ""))
    own_l = own.lower()
    return sorted(l for l in labs if not any(p[:4].lower() in own_l for p in l.split() if len(p) > 3))

def main():
    rows = []
    for f in sorted(glob.glob(os.path.join(W, "testimonies/*.json"))):
        t = json.load(open(f))
        en, he = t["en"], t["he"]
        old_en, old_he = old_files(t.get("siteKey"))
        new_ratio = he["charsAll"] / en["charsAll"] if en["charsAll"] else None
        old_ratio = (len(old_he) / len(old_en)) if old_en and old_he else None
        # positional agreement: relative start/end inside each session
        agree = []
        for k, se in enumerate(en["segments"]):
            same = [x for x in en["segments"] if x["session"] == se["session"]]
            hs = [x for x in he["segments"] if x["session"] == se["session"]]
            sh = hs[same.index(se)] if same.index(se) < len(hs) else None
            if not sh:
                agree.append("missing-he")
                continue
            ne = json.load(open(os.path.join(W, f"sessions/{se['session']:03d}.en.json")))["turns"]
            nh = json.load(open(os.path.join(W, f"sessions/{se['session']:03d}.he.json")))["turns"]
            d = max(abs(se["startTurn"] / len(ne) - sh["startTurn"] / len(nh)), abs(se["endTurn"] / len(ne) - sh["endTurn"] / len(nh)))
            agree.append(round(d, 3))
        rows.append({
            "id": t["witnessId"], "name": t["english"], "sessions": sorted({s["session"] for s in en["segments"]}),
            "enTurns": len(en["turns"]), "heTurns": len(he["turns"]), "enChars": en["chars"], "heChars": he["chars"],
            "newRatio": round(new_ratio, 2) if new_ratio else None,
            "oldRatio": round(old_ratio, 2) if old_ratio else None,
            "oldForeignLabels": foreign_labels(old_en, t["english"] + " " + " ".join([t.get("siteKey") or ""])),
            "newForeignLabels": foreign_labels("\n".join(f"**{x['speaker']}:** " for x in en["turns"]), t["english"]),
            "langPositionGap": agree,
            "oldEnChars": len(old_en) if old_en else None, "oldHeChars": len(old_he) if old_he else None,
        })
    json.dump(rows, open(os.path.join(W, "eval-boundaries.json"), "w"), ensure_ascii=False, indent=1)
    print(f"{'witness':30} {'sess':12} {'en/he turns':>12} {'new he/en':>9} {'old he/en':>9}  lang-gap  old foreign labels -> new")
    for r in rows:
        print(f"{r['name'][:30]:30} {str(r['sessions'])[:12]:12} {r['enTurns']:5}/{r['heTurns']:<6} {str(r['newRatio']):>9} {str(r['oldRatio']):>9}  {str(r['langPositionGap'])[:18]:18} {r['oldForeignLabels']} -> {r['newForeignLabels']}")
    ratios = [r["newRatio"] for r in rows if r["newRatio"]]
    print(f"\nnew he/en ratio: median {statistics.median(ratios):.2f}, range {min(ratios):.2f}-{max(ratios):.2f}")

if __name__ == "__main__":
    main()
