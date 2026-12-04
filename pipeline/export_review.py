#!/usr/bin/env python3
"""Data for the review page (pipeline/review/): what the run produced, small
enough to read in a browser. Nothing here goes to the website.

  python3 pipeline/export_review.py w1,w2,...   (witnesses to show in the reader)
"""
import glob, json, os, sys
from collections import Counter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
W = os.path.join(ROOT, "pipeline/work")
PUB = os.path.join(W, "public")
OUT = os.path.join(ROOT, "pipeline/review/data")
EICHMANN_SESSIONS = {75, 76}  # the reader shows the start of his testimony; the rest is in the data

def load(p):
    return json.load(open(p, encoding="utf-8"))

def main(sample):
    os.makedirs(os.path.join(OUT, "t"), exist_ok=True)
    bb = load(os.path.join(W, "backbone.json"))
    index = load(os.path.join(PUB, "index.json"))
    manifest = load(os.path.join(PUB, "manifest.json"))
    ledger = [json.loads(l) for l in open(os.path.join(W, "meter.jsonl"))]
    spend = Counter()
    calls = Counter()
    for l in ledger:
        spend[(l["script"], l["model"])] += l["usd"]
        calls[(l["script"], l["model"])] += 1

    # sessions strip: every judged session, both languages, segments as fractions
    strip = []
    for f in sorted(glob.glob(os.path.join(W, "boundaries/*.json"))):
        b = load(f)
        n = b["turnCount"] or 1
        strip.append({"s": b["session"], "l": b["lang"], "n": n, "ok": b["gatesPassed"], "by": b["decidedBy"], "acc": b.get("acceptedBy"),
                      "seg": [[x["witnessId"], round(x["startTurn"] / n, 4), round((x["endTurn"] + 1) / n, 4), x["part"]] for x in b["segments"]]})

    ev = {r["id"]: r for r in load(os.path.join(W, "eval-boundaries.json"))}
    rows = []
    for w in bb["witnesses"]:
        tf = os.path.join(PUB, "testimonies", f"{w['id']}.json")
        if not os.path.exists(tf):
            rows.append({"id": w["id"], "name": w["english"], "missing": True})
            continue
        t = load(tf)
        e = ev.get(w["id"], {})
        qc = t.get("quoteCheck") or {}
        rows.append({
            "id": w["id"], "name": w["english"], "he": w["hebrew"], "role": t["card"].get("roleInTrial"), "source": w.get("backboneSource") or "sheet",
            "sessions": t["sessions"], "enTurns": e.get("enTurns"), "heTurns": e.get("heTurns"), "ratio": e.get("newRatio"), "oldRatio": e.get("oldRatio"),
            "gap": max([g for g in e.get("langPositionGap", []) if isinstance(g, (int, float))] or [0]),
            "oldForeign": e.get("oldForeignLabels", []), "quotes": qc.get("quotes", 0), "dropped": qc.get("dropped", 0), "setAside": qc.get("setAside", 0),
            "entities": len(t["entities"]), "facts": len(t["facts"]), "events": len(t["events"]), "summary": t["card"].get("summaryEn", "")})

    # sample readers, and every entity they mark
    ent_ids = set()
    for wid in sample:
        t = load(os.path.join(PUB, "testimonies", f"{wid}.json"))
        if wid == "adolf-eichmann":
            t["rows"] = [r for r in t["rows"] if (r.get("en") or r.get("he"))["s"] in EICHMANN_SESSIONS]
            t["trimmed"] = f"sessions {', '.join(map(str, sorted(EICHMANN_SESSIONS)))} of 75-107 shown"
        for r in t["rows"]:
            for side in ("en", "he"):
                for m in (r.get(side) or {}).get("marks", []):
                    if not m[2].startswith("local:"):
                        ent_ids.add(m[2])
        json.dump(t, open(os.path.join(OUT, "t", f"{wid}.json"), "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
    records = {}
    for eid in ent_ids:
        p = os.path.join(PUB, "records", f"{eid}.json")
        if not os.path.exists(p):
            continue
        r = load(p)
        r["evidenceShown"] = len(r["evidence"][:12])
        r["evidence"] = r["evidence"][:12]
        r["facts"] = r["facts"][:12]
        r["events"] = r["events"][:8]
        records[eid] = r
    json.dump(records, open(os.path.join(OUT, "records.json"), "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))

    paths = load(os.path.join(PUB, "reading-paths.json")) if os.path.exists(os.path.join(PUB, "reading-paths.json")) else None
    top = [e for e in index["entities"] if not e["id"].count("-@")][:40]
    summary = {
        "manifest": manifest, "witnessCount": len(bb["witnesses"]), "sample": sample,
        "names": {w["id"]: w["english"] for w in bb["witnesses"]},
        "spend": [{"script": k[0], "model": k[1], "usd": round(v, 4), "calls": calls[k]} for k, v in sorted(spend.items(), key=lambda x: -x[1])],
        "spendTotal": round(sum(spend.values()), 3), "strip": strip, "rows": rows, "top": top, "paths": paths,
        "align": [load(f)["stats"] for f in glob.glob(os.path.join(W, "align/*.json")) if not f.endswith("speakers.json")],
    }
    json.dump(summary, open(os.path.join(OUT, "summary.json"), "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
    sizes = {f: os.path.getsize(f) for f in glob.glob(os.path.join(OUT, "**/*.json"), recursive=True)}
    print(f"review data: {len(sizes)} files, {sum(sizes.values()) / 1e6:.1f} MB; {len(records)} entity records", file=sys.stderr)

if __name__ == "__main__":
    main(sys.argv[1].split(",") if len(sys.argv) > 1 else ["abba-kowner", "ada-lichtman", "elisheva-szenes", "adolf-eichmann"])
