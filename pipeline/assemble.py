#!/usr/bin/env python3
"""Assemble each witness's testimony from the judged segments, in both languages.

Writes pipeline/work/testimonies/<witnessId>.json:
  {witnessId, english, hebrew, sessions, en: {segments, turns}, he: {...}}
Each turn keeps its session and turn index, so every line links back to the
transcript. Turns inside an interruption (a document read out, legal argument) stay in,
marked with the reason, so a reader can show or fold them.
"""
import glob, json, os, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
W = os.path.join(ROOT, "pipeline/work")

def load(path):
    return json.load(open(path, encoding="utf-8"))

def main(sessions=None):
    bb = load(os.path.join(W, "backbone.json"))
    out = {}
    for f in sorted(glob.glob(os.path.join(W, "boundaries/*.json"))):
        b = load(f)
        if sessions and b["session"] not in sessions:
            continue
        turns = load(os.path.join(W, f"sessions/{b['session']:03d}.{b['lang']}.json"))["turns"]
        for seg in b["segments"]:
            rec = out.setdefault(seg["witnessId"], {"en": {"segments": [], "turns": []}, "he": {"segments": [], "turns": []}})
            side = rec[b["lang"]]
            side["segments"].append({"session": b["session"], "startTurn": seg["startTurn"], "endTurn": seg["endTurn"],
                                     "startChar": seg.get("startChar", 0), "part": seg["part"], "confidence": seg["confidence"],
                                     "interruptions": seg["interruptions"], "gatesPassed": b["gatesPassed"], "decidedBy": b["decidedBy"]})
            skip = {i: x["reason"] for x in seg["interruptions"] for i in range(x["startTurn"], x["endTurn"] + 1)}
            for i in range(seg["startTurn"], seg["endTurn"] + 1):
                t = dict(turns[i])
                if i in skip:
                    t["interruption"] = skip[i]
                if i == seg["startTurn"] and seg.get("startChar"):
                    t["text"] = t["text"][seg["startChar"]:]
                t["session"] = b["session"]
                side["turns"].append(t)
    # A witness found in one language only, in a session the other language also has:
    # not their testimony (session 69: the anonymous in-camera witnesses A and B appear in
    # the Hebrew volume only, and were read as earlier witnesses). Dropped and listed.
    judged = {(load(f)["session"], load(f)["lang"]) for f in glob.glob(os.path.join(W, "boundaries/*.json"))}
    for wid, rec in out.items():
        for lang, other in (("en", "he"), ("he", "en")):
            mine = {s["session"] for s in rec[other]["segments"]}
            lone = {s["session"] for s in rec[lang]["segments"] if s["session"] not in mine and (s["session"], other) in judged}
            if lone and mine:
                rec.setdefault("droppedSegments", []).extend({"lang": lang, **s} for s in rec[lang]["segments"] if s["session"] in lone)
                rec[lang]["segments"] = [s for s in rec[lang]["segments"] if s["session"] not in lone]
                rec[lang]["turns"] = [t for t in rec[lang]["turns"] if t["session"] not in lone]
                print(f"{wid}: {lang} segment in session {sorted(lone)} has no {other} counterpart; dropped", file=sys.stderr)
    byid = {w["id"]: w for w in bb["witnesses"]}
    os.makedirs(os.path.join(W, "testimonies"), exist_ok=True)
    for wid, rec in out.items():
        w = byid[wid]
        for lang in ("en", "he"):
            rec[lang]["segments"].sort(key=lambda s: (s["session"], s["startTurn"]))
            rec[lang]["turns"].sort(key=lambda t: (t["session"], t["i"]))
            rec[lang]["chars"] = sum(len(t["text"]) for t in rec[lang]["turns"] if "interruption" not in t)
            rec[lang]["charsAll"] = sum(len(t["text"]) for t in rec[lang]["turns"])
        rec.update(witnessId=wid, english=w["english"], hebrew=w["hebrew"], siteKey=w.get("siteKey"), backboneSessions=w["sessions"])
        json.dump(rec, open(os.path.join(W, f"testimonies/{wid}.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=0)
    print(f"{len(out)} testimonies assembled", file=sys.stderr)

if __name__ == "__main__":
    main([int(x) for x in sys.argv[1].split(",")] if len(sys.argv) > 1 else None)
