#!/usr/bin/env python3
"""The new graph against production's (app/public/data/entities-consolidated.json).

Deterministic part, $0:
  provenance     share of nodes and links that carry a quote and a transcript position
  witnesses      TESTIFIED_IN sessions in production vs the sessions the new cut found
  coverage       production nodes that have a new entity (old-id-map), and for the rest,
                 whether the name occurs in any testimony at all (a miss) or not (not testimony)
  breadth        entities, facts, events, entities named by several witnesses

It also draws the samples that judge.mjs sends to gpt-5.6-terra:
  facts 150, mentions 100, events 50 (new) and links 100 (production's non-structural edges,
  shown with the testimony passages where both ends are named).
Writes work/eval-graph.json and work/judge/items.json.
"""
import glob, json, os, random, re, statistics
from collections import Counter, defaultdict

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
W = os.path.join(ROOT, "pipeline/work")
PUB = os.path.join(W, "public")
random.seed(1961)
load = lambda p: json.load(open(p, encoding="utf-8"))
TITLE_WORDS = {"obergruppenfuehrer","sturmbannfuehrer","untersturmfuehrer","oberscharfuehrer","regierungsrat","standartenfuehrer","hauptsturmfuehrer","obersturmbannfuehrer","pope","professor","doctor","judge","rabbi","the"}
GRP = {"LOCATION": "PLACE", "ORGANIZATION": "ORG", "EVENT": "DOC"}
STRUCT = {"MENTIONED_IN", "TESTIFIED_IN", "OCCURRED_ON", "RECORDED_IN", "TESTIMONY_OF"}

def main():
    old = load(os.path.join(W, "prod/entities-consolidated.json"))
    onodes = {n["id"]: n for n in old["nodes"]}
    idmap = load(os.path.join(PUB, "old-id-map.json"))["map"]
    bb = load(os.path.join(W, "backbone.json"))
    index = load(os.path.join(PUB, "index.json"))
    tests = {w["id"]: load(os.path.join(PUB, "testimonies", f"{w['id']}.json")) for w in bb["witnesses"]}
    out = {}

    # ---- provenance
    evid_keys = {"quote", "evidence", "evidenceQuote", "turn", "passage", "page"}
    out["provenance"] = {
        "old": {"nodes": len(old["nodes"]), "edges": len(old["edges"]),
                "nodesWithQuote": sum(1 for n in old["nodes"] if evid_keys & set(n)),
                "edgesWithQuote": sum(1 for e in old["edges"] if evid_keys & set(e))},
    }
    facts = [f for t in tests.values() for f in t["facts"]]
    events = [e for t in tests.values() for e in t["events"]]
    out["provenance"]["new"] = {
        "facts": len(facts), "factsWithQuote": sum(1 for f in facts if f.get("evidence", {}).get("q")),
        "events": len(events), "eventsWithQuote": sum(1 for e in events if (e.get("evidence") or {}).get("q")),
        "enMarks": sum(len(r["en"].get("marks", [])) for t in tests.values() for r in t["rows"] if r.get("en")),
        "heMarks": sum(len(r["he"].get("marks", [])) for t in tests.values() for r in t["rows"] if r.get("he")),
        "quoteCheck": dict(sum((Counter({k: v for k, v in (t.get("quoteCheck") or {}).items() if isinstance(v, int)}) for t in tests.values()), Counter())),
    }

    # ---- witnesses and their sessions
    otest = defaultdict(set)
    for e in old["edges"]:
        if e["type"] == "TESTIFIED_IN":
            otest[e["source"]].add(int(re.sub(r"\D", "", e["target"])))
    rows = []
    for oid, nid in idmap.items():
        if not nid.startswith("witness:") or not onodes[oid].get("isWitness") or not onodes[oid].get("testimony"):
            continue
        w = nid.split(":", 1)[1]
        new_s = set(tests[w]["sessions"])
        old_s = otest.get(oid, set()) | set(onodes[oid].get("sessions") or [])
        if old_s != new_s:
            rows.append({"witness": tests[w]["nameEn"], "old": sorted(old_s), "new": sorted(new_s)})
    out["witnessSessions"] = {"witnessesOld": sum(1 for n in old["nodes"] if n.get("isWitness")), "mapped": len({v for v in idmap.values() if v.startswith("witness:")}),
                              "differ": rows, "newOnly": [t["nameEn"] for w, t in tests.items() if f"witness:{w}" not in idmap.values()]}

    # ---- coverage of production's nodes
    corpus = " ".join(r["en"]["text"] for t in tests.values() for r in t["rows"] if r.get("en")).lower()
    cov = defaultdict(Counter)
    names_lc = defaultdict(list)
    for e in load(os.path.join(W, "resolve/entities.json"))["entities"]:
        names_lc[e["group"]].append(" | ".join([e["nameEn"]] + e.get("aliases", [])).lower())
    for w, t in tests.items():
        names_lc["PERSON"].append(t["nameEn"].lower())
    misses = defaultdict(list)
    for n in old["nodes"]:
        ty = n["type"]
        if ty in ("SESSION", "TESTIMONY", "DATE") or n.get("isWitness"):
            continue
        if n["id"] in idmap:
            cov[ty]["mapped"] += 1
            continue
        name = n["name"].lower()
        toks = [x for x in re.findall(r"[a-zà-ž']+", name) if len(x) > 3]
        core = [x for x in toks if x not in TITLE_WORDS]
        if core and any(all(c in nm for c in (core[-1:] if ty == "PERSON" else core[-2:])) for nm in names_lc.get(GRP.get(ty, ty), [])):
            cov[ty]["likelyEntity"] += 1
            continue
        if name in corpus:
            cov[ty]["inTestimonyNotLinked"] += 1
            misses[ty].append(n["name"])
        elif toks and toks[-1] in corpus:
            cov[ty]["partInTestimony"] += 1
            misses[ty].append(n["name"] + " ~")
        else:
            cov[ty]["notInTestimony"] += 1
    out["coverage"] = {k: dict(v) for k, v in cov.items()}
    out["coverageMissesSample"] = {k: random.sample(v, min(25, len(v))) for k, v in misses.items()}

    # ---- breadth
    ents = index["entities"]
    out["breadth"] = {
        "old": dict(Counter(n["type"] for n in old["nodes"])), "oldLinks": dict(Counter(e["type"] for e in old["edges"])),
        "new": dict(Counter(e["group"] for e in ents)),
        "newNamedBy3plus": sum(1 for e in ents if e["witnesses"] >= 3),
        "newNamedBy2plus": sum(1 for e in ents if e["witnesses"] >= 2),
        "facts": len(facts), "factsByPredicate": dict(Counter(f["predicate"] for f in facts).most_common(15)),
        "events": len(events), "eventsDated": sum(1 for e in events if e.get("dateStart")),
        "eventsByType": dict(Counter(e["type"] for e in events).most_common(12)),
    }
    if os.path.exists(os.path.join(W, "prod/timeline.json")):
        tl = load(os.path.join(W, "prod/timeline.json"))
        out["breadth"]["oldTimeline"] = len(tl.get("events", tl) if isinstance(tl, dict) else tl)

    # ---- judge samples
    turn = {}       # (w, s, i) -> row en text, and the rows in order per testimony
    order = {}
    for w, t in tests.items():
        seq = [r for r in t["rows"] if r.get("en")]
        order[w] = seq
        for k, r in enumerate(seq):
            turn[(w, r["en"]["s"], r["en"]["i"])] = (k, r)
    def ctx(w, s, i, before=1):
        hit = turn.get((w, s, i))
        if not hit:
            return None
        k, r = hit
        prev = [order[w][j]["en"] for j in range(max(0, k - before), k)]
        return "\n".join([f"{p['sp']}: {p['text']}" for p in prev] + [f">> {r['en']['sp']}: {r['en']['text']}"])
    ename = {e["id"]: e["nameEn"] for e in ents}
    items = []
    for f in random.sample([f for f in facts if f.get("evidence")], 150):
        ev = f["evidence"]
        c = ctx(ev["w"], ev["s"], ev["t"])
        if c:
            items.append({"kind": "fact", "id": f"{ev['w']}:{ev['s']}:{ev['t']}:{f['predicate']}", "claim": f"{f['subjectName']} — {f['predicate']} — {f['objectName']}", "quote": ev["q"], "passage": c, "w": ev["w"]})
    allmarks = [(w, r["en"], m) for w, t in tests.items() for r in t["rows"] if r.get("en") for m in r["en"].get("marks", []) if not m[2].startswith("local:")]
    for w, r, m in random.sample(allmarks, 100):
        rec = load(os.path.join(PUB, "records", f"{m[2]}.json"))
        items.append({"kind": "mention", "id": f"{w}:{r['s']}:{r['i']}:{m[0]}", "claim": f"The words \"{r['text'][m[0]:m[1]]}\" refer to: {rec['nameEn']} ({rec['group'].lower()}{'; also called ' + ', '.join(rec['aliases'][:5]) if rec['aliases'] else ''}).",
                      "quote": r["text"][m[0]:m[1]], "passage": ctx(w, r["s"], r["i"]), "w": w})
    for e in random.sample([e for e in events if (e.get("evidence") or {}).get("q")], 50):
        ev = e["evidence"]
        c = ctx(ev["w"], ev["s"], ev["t"])
        if c:
            items.append({"kind": "event", "id": e["id"], "claim": f"{e['titleEn']}. {e['summaryEn']} (date: {e.get('dateText') or e.get('dateStart') or 'none'}; place: {e.get('placeName') or 'none'})", "quote": ev["q"], "passage": c, "w": ev["w"]})
    # production links: passages where both ends are named (same or adjacent turn)
    marks_at = defaultdict(set)
    for w, r, m in allmarks:
        marks_at[(w, r["s"], r["i"])].add(m[2])
    where = defaultdict(set)
    for k, ids in marks_at.items():
        for x in ids:
            where[x].add(k)
    def rid(oid):
        v = idmap.get(oid)
        if not v:
            return None
        return v.split(":", 1)[1] if v.startswith("entity:") else (tests[v.split(":", 1)[1]]["entityId"] if v.startswith("witness:") else None)
    links = [e for e in old["edges"] if e["type"] not in STRUCT]
    nolink = 0
    sample_links = random.sample(links, 100)
    for e in sample_links:
        a, b = rid(e["source"]), rid(e["target"])
        claim = f"{onodes[e['source']]['name']} — {e['type']} — {onodes[e['target']]['name']}"
        ps = []
        if a and b:
            for (w, s, i) in sorted(where.get(a, set())):
                if any((w, s, i + d) in where.get(b, set()) for d in (-1, 0, 1)):
                    ps.append(ctx(w, s, i))
                if len(ps) >= 3:
                    break
        if not ps:
            nolink += 1
        items.append({"kind": "oldlink", "id": e["id"], "claim": claim, "quote": "", "passage": "\n---\n".join(ps) if ps else "", "w": ""})
    out["oldLinks"] = {"nonStructural": len(links), "sampled": len(sample_links), "sampledWithNoPassageNamingBoth": nolink,
                       "endsMapped": sum(1 for e in links if rid(e["source"]) and rid(e["target"]))}
    os.makedirs(os.path.join(W, "judge"), exist_ok=True)
    json.dump(items, open(os.path.join(W, "judge/items.json"), "w"), ensure_ascii=False, indent=1)
    json.dump(out, open(os.path.join(W, "eval-graph.json"), "w"), ensure_ascii=False, indent=1)
    print(json.dumps({k: v for k, v in out.items() if k != "coverageMissesSample"}, ensure_ascii=False, indent=1)[:6000])
    print(Counter(i["kind"] for i in items))

if __name__ == "__main__":
    main()
