#!/usr/bin/env python3
"""G4.0, G4.1 and G4.2 side by side, from offline copies of the three D1 databases. Read-only; no model.

  python3 scripts/compare_g4_versions.py g4.0.sqlite g4.1.sqlite g4.2.sqlite
Writes data/g4-versions.csv, data/g42-changed-facts.csv and data/workbook-status.csv.
The files are in the archive listed in ARCHIVE.md. G4.2's is rebuilt with pipeline/build-graph.mjs.
"""
import collections, csv, json, os, sqlite3, sys
HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

def load(path):
    db = sqlite3.connect(f"file:{path}?mode=ro", uri=True)
    parts = collections.defaultdict(list)
    for k, j in db.execute("select key,json from docs where key like 'r:%' or key like 't:%' order by key,part"):
        parts[k].append(j)
    docs = {k: json.loads("".join(v)) for k, v in parts.items() if k.count(":") == 1}
    turns = {(s, i): t for s, i, t in db.execute("select session,i,text from turns where lang='en'")}
    n = db.execute("select count(*) from turns").fetchone()[0]
    return docs, turns, n

names = ["G4.0", "G4.1", "G4.2"]
V = dict(zip(names, map(load, sys.argv[1:4])))
rows = []
def row(metric, fn, note=""):
    rows.append([metric, *[fn(*V[n]) for n in names], note])
recs = lambda d: {k[2:]: v for k, v in d.items() if k[0] == "r"}
facts = lambda d: [(k[2:], f) for k, v in d.items() if k[0] == "t" for f in v["facts"]]
events = lambda d: [(k[2:], f) for k, v in d.items() if k[0] == "t" for f in v["events"]]
row("Transcript turns, EN+HE", lambda d, t, n: n)
row("Records", lambda d, t, n: len(recs(d)))
for g in ("PERSON", "PLACE", "ORG", "DOC", "COLLECTIVE", "OBJECT", "WORK", "FAMILY", "EVENT"):
    row(f"Records shown as {g}", lambda d, t, n, g=g: sum(r["group"] == g for r in recs(d).values()))
row("Facts", lambda d, t, n: len(facts(d)))
row("Events", lambda d, t, n: len(events(d)))
row("Fact and event quotes found exactly at the cited place", lambda d, t, n: f"{sum(t[(f['evidence']['s'], f['evidence']['t'])][f['evidence']['a']:f['evidence']['b']] == f['evidence']['q'] for _, f in facts(d)+events(d))} of {len(facts(d))+len(events(d))}")
row("Facts labelled with who said it", lambda d, t, n: sum("said" in f for _, f in facts(d)))
row("Facts not in the witness's own words", lambda d, t, n: sum(f.get("said", {}).get("role") not in ("WITNESS", "ACCUSED") for _, f in facts(d)) if any("said" in f for _, f in facts(d)) else "not labelled")
row("Events labelled with who said it", lambda d, t, n: sum("said" in f for _, f in events(d)))
row("Events not in the witness's own words", lambda d, t, n: sum(f.get("said", {}).get("role") not in ("WITNESS", "ACCUSED") for _, f in events(d)) if any("said" in f for _, f in events(d)) else "not labelled")
row("Dated events", lambda d, t, n: sum(bool(f.get("dateStart")) for _, f in events(d)))
row("Dated events whose date is not all in the cited lines", lambda d, t, n: sum(f.get("dateBasis") == "CONTEXT" for _, f in events(d)) if any("dateBasis" in f for _, f in events(d)) else "not labelled", "rule: 3 turns before to 1 after; a label, not an error count")
row("Facts linking a record to itself", lambda d, t, n: sum(f["subject"] == f["object"] for _, f in facts(d)))
def back(d, t, n):
    r = recs(d); g = lambda i: (r.get(i) or {}).get("group")
    return sum(g(f["subject"]) == "PERSON" and ((f["predicate"] == "LED_BY" and g(f["object"]) in ("ORG", "PLACE", "COLLECTIVE", "EVENT")) or (f["predicate"] == "AUTHORED_BY" and g(f["object"]) in ("DOC", "WORK", "OBJECT"))) for _, f in facts(d))
row("LED_BY / AUTHORED_BY facts running backwards (person LED_BY organisation), named records", back)
row("Names in the T/37 record", lambda d, t, n: len(recs(d)["doc-t-37"]["aliases"]))
csv.writer(open(f"{HERE}/data/g4-versions.csv", "w", newline="", encoding="utf-8-sig")).writerows([["metric", *names, "note"], *rows])
for r in rows: print(r)

key = lambda w, f: (w, f["evidence"]["s"], f["evidence"]["t"], f["evidence"]["q"], f["predicate"])
def index(d):
    m = collections.defaultdict(list)
    for w, f in facts(d): m[key(w, f)].append(f)
    return m
a, b = index(V["G4.1"][0]), index(V["G4.2"][0])
out = []
for k, fs in a.items():
    new = b.get(k, [])
    for f in fs:
        if any((g["subject"], g["object"]) == (f["subject"], f["object"]) for g in new): continue
        sw = next((g for g in new if g["subjectName"] == f["objectName"] and g["objectName"] == f["subjectName"]), None)
        what = "held: a record linked to itself" if f["subject"] == f["object"] else "turned round" if sw else "same fact, record id changed" if any(g["subjectName"] == f["subjectName"] and g["objectName"] == f["objectName"] for g in new) else "duplicate after turning"
        out.append([what, k[0], k[1], k[2], f"{f['subjectName']} {f['predicate']} {f['objectName']}", f"{sw['subjectName']} {sw['predicate']} {sw['objectName']}" if sw else "", k[3]])
csv.writer(open(f"{HERE}/data/g42-changed-facts.csv", "w", newline="", encoding="utf-8-sig")).writerows([["change", "witness", "session", "turn", "G4.1", "G4.2", "quote"], *sorted(out)])
print(collections.Counter(o[0] for o in out))

# Which rows of the validation workbook (sampled from G4.0) still stand in the later versions
wb = list(csv.DictReader(open(f"{HERE}/renana-validation-workbook.csv", encoding="utf-8-sig")))
out = []
for x in wb:
    if x["generation"] != "gen2": continue
    st = []
    for n in names[1:]:
        d = V[n][0]; r = recs(d)
        if x["stratum"].startswith("fact"):
            s_, o = x["claim_or_name"].split(" — ")[0], x["claim_or_name"].split(" — ")[-1]
            p = x["claim_or_name"].split(" — ")[1]
            m = [f for w, f in facts(d) if w == x["witness"] and str(f["evidence"]["s"]) == x["session"] and str(f["evidence"]["t"]) == x["turn_en"] and f["predicate"] == p and f["evidence"]["q"] == x["quote_en"]]
            st.append("unchanged" if any((f["subjectName"], f["objectName"]) == (s_, o) for f in m) else "turned round" if any((f["subjectName"], f["objectName"]) == (o, s_) for f in m) else "not published")
        elif x["stratum"].startswith("event"):
            f = next((f for _, f in events(d) if f["id"] == x["record_id"]), None)
            st.append("not published" if not f else "unchanged" + (", date labelled as not in the cited lines" if f.get("dateBasis") == "CONTEXT" else ""))
        elif x["stratum"].startswith("entity"):
            g0 = recs(V["G4.0"][0]).get(x["record_id"]); g = r.get(x["record_id"])
            st.append("id merged into another record" if not g else "unchanged" if g0 and (g["group"], g["mentions"]) == (g0["group"], g0["mentions"]) else f"changed (shown as {g['group']}, {g['mentions']} mentions)")
        else:
            st.append("not compared")
    out.append([x["item"], x["stratum"], x["claim_or_name"], *st])
csv.writer(open(f"{HERE}/data/workbook-status.csv", "w", newline="", encoding="utf-8-sig")).writerows([["item", "stratum", "claim_or_name", "in G4.1", "in G4.2"], *out])
for o in out:
    if o[3] not in ("unchanged", "not compared") or o[4] not in ("unchanged", "not compared"): print(o)
print(len(out), collections.Counter((o[3].split(" (")[0], o[4].split(" (")[0]) for o in out))
