#!/usr/bin/env python3
"""Print each judged segment with the text around its start and end, for checking by eye."""
import json, sys, os
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
bb = {w["id"]: w for w in json.load(open(os.path.join(ROOT, "pipeline/work/backbone.json")))["witnesses"]}
def show(s, lang, ctx=1, width=150):
    b = json.load(open(os.path.join(ROOT, f"pipeline/work/boundaries/{s:03d}.{lang}.json")))
    t = json.load(open(os.path.join(ROOT, f"pipeline/work/sessions/{s:03d}.{lang}.json")))["turns"]
    print(f"\n===== session {s} {lang}  turns={len(t)} gates={'ok' if b['gatesPassed'] else b['problems']} by={b['decidedBy']}")
    if b["unexpectedWitnesses"]: print("  unexpected:", b["unexpectedWitnesses"])
    for seg in b["segments"]:
        w = bb.get(seg["witnessId"], {})
        print(f"-- {seg['witnessId']} {w.get('english')} [{seg['startTurn']}-{seg['endTurn']}] {seg['part']} {seg['confidence']} interruptions={[(x['startTurn'],x['endTurn'],x['reason'][:40]) for x in seg['interruptions']]}")
        for label, c in (("START", seg["startTurn"]), ("END", seg["endTurn"])):
            for i in range(max(0, c - ctx), min(len(t), c + ctx + 1)):
                mark = ">>" if i == c else "  "
                txt = t[i]["text"].replace("\n", " ")
                print(f"   {label if i==c else '     '} {mark}{i:4d} {t[i]['kind']:7} {t[i]['speaker'][:22]:22} {txt[:width]}")
for arg in sys.argv[1:]:
    s, lang = arg.split(":")
    show(int(s), lang)
