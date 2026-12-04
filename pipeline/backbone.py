#!/usr/bin/env python3
"""The witness backbone: who testified, in which order, in which sessions.

Source of truth for order and sessions is Renana's hand-made sheet
(downloads/renanacontent/Detailed transcript list of Eichmann Trial - Sheet1.csv).
Names are matched to the site's witness index (English, Hebrew, variants) so the
boundary judge can recognise the witness in either language.

Writes pipeline/work/backbone.json:
  {witnesses: [{id, pw, order, sheetName, english, hebrew, variants, sessions, siteKey}],
   sessions: {N: [witness ids in order of appearance]}}
"""
import csv, json, os, re, sys, unicodedata

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SHEET = os.path.join(ROOT, "downloads/renanacontent/Detailed transcript list of Eichmann Trial - Sheet1.csv")
INDEX = os.path.join(ROOT, "eichmann-entities/witness-index.json")

def fold(s):
    s = s.lower()
    for a, b in (("ü", "u"), ("ö", "o"), ("ä", "a"), ("ue", "u"), ("oe", "o"), ("´", ""), ("-", ""), ("(", " "), (")", " ")):
        s = s.replace(a, b)
    s = unicodedata.normalize("NFKD", s).encode("ascii", "ignore").decode()
    s = re.sub(r"\b(dr|mr|mrs|judge|prof)\b\.?", " ", s)
    s = s.replace("w", "v").replace("ch", "h").replace("kh", "h").replace("ck", "k").replace("z", "s").replace("j", "y").replace("b", "v").replace("ie", "i").replace("ei", "i")
    s = re.sub(r"[^a-z ]", " ", s)
    s = re.sub(r"(.)\1+", r"\1", s)
    return s.split()

def edit(x, y):
    d = list(range(len(y) + 1))
    for i, cx in enumerate(x, 1):
        prev, d[0] = d[0], i
        for j, cy in enumerate(y, 1):
            prev, d[j] = d[j], min(d[j] + 1, d[j - 1] + 1, prev + (cx != cy))
    return d[-1]

def surname_key(words):
    return words[-1] if words else ""

def stable_id(name, taken):
    """A witness id that never moves: the English name, folded to a URL slug
    (titles dropped). Sort order and sheet corrections cannot change it."""
    n = unicodedata.normalize("NFKD", name).encode("ascii", "ignore").decode()
    n = re.sub(r"\(.*?\)", " ", n)
    n = re.sub(r"\b(Dr|Prof|Judge|Mr|Mrs|Ms)\.?\s+", " ", n)
    slug = re.sub(r"[^a-z0-9]+", "-", n.lower()).strip("-")
    k, i = slug, 2
    while k in taken:
        k, i = f"{slug}-{i}", i + 1
    taken.add(k)
    return k

def main():
    index = json.load(open(INDEX, encoding="utf-8"))["witnesses"]
    rows = list(csv.reader(open(SHEET, encoding="utf-8")))
    entries, session = [], None
    for r in rows[1:]:
        if re.fullmatch(r"\d+", r[0].strip()):
            session = int(r[0])
        elif r[0].strip():
            continue  # footer rows (totals) carry no session
        m = re.match(r"(PWV?)\s*(\d+)", r[2].strip(), re.I)
        if not m:
            continue
        pw = f"{m.group(1).upper()}{int(m.group(2))}"
        name = r[3].strip()
        e = next((x for x in entries if x["pw"] == pw), None)
        if e:
            if session not in e["sessions"]:
                e["sessions"].append(session)
        else:
            entries.append({"pw": pw, "sheetName": name, "sessions": [session]})

    used = set()
    def score(entry, w):
        a = fold(entry["sheetName"])
        cands = [fold(w["english"])] + [fold(v) for v in w.get("variants", []) if re.search(r"[A-Za-z]", v)]
        best = 0
        for b in cands:
            if not b:
                continue
            s = 0
            if surname_key(a) and surname_key(a) == surname_key(b):
                s += 2
            s += len(set(a) & set(b))
            # near surname (small edit distance), e.g. Kobner/Kowner, Foldi/Poeldy
            sa, sb = surname_key(a), surname_key(b)
            if s < 2 and sa and sb and edit(sa, sb) <= 2 and len(sa) > 3:
                s += 2
            # first names must not contradict (Eliyahu vs Moshe Rosenberg)
            if len(a) > 1 and len(b) > 1 and a[0] != b[0] and edit(a[0], b[0]) > 2 and not (set(a[:-1]) & set(b)):
                s -= 2
            best = max(best, s)
        return best

    # Global assignment: best-scoring pairs first, so an early sheet row cannot
    # take a witness that matches a later row better.
    # Pairs the name heuristics cannot settle (checked by hand against the transcripts).
    OVERRIDES = {"Naftali bar shalom": "Naftali Bar-Shalom", "Hella Rufeisen": "Batsheva Rufeisen",
                 "Elihau Rosenberg": "Eliyahu Rosenberg"}
    for k, e in enumerate(entries):
        target = OVERRIDES.get(e["sheetName"])
        i = next((i for i, w in enumerate(index) if w["english"] == target), None)
        if i is not None:
            used.add(i)
            e["_override"] = i
    pairs = sorted(((score(e, w), -k, k, i) for k, e in enumerate(entries) for i, w in enumerate(index)), reverse=True)
    taken = {k: e.pop("_override") for k, e in enumerate(entries) if "_override" in e}
    for sc, _, k, i in pairs:
        if sc < 2 or k in taken or i in used:
            continue
        taken[k] = i
        used.add(i)
    unmatched = []
    for k, e in enumerate(entries):
        if k in taken:
            w = index[taken[k]]
            e.update(english=w["english"], hebrew=w.get("hebrew", ""), variants=w.get("variants", []),
                     siteKey=re.sub(r"[^\w\-]", "", w["english"].replace(" ", "_").replace("'", "")))
        else:
            e.update(english=e["sheetName"].title(), hebrew="", variants=[], siteKey=None)
            unmatched.append(e["sheetName"])

    graph = json.load(open(os.path.join(ROOT, "app/public/data/entities-consolidated.json"), encoding="utf-8"))
    by_name = {n["name"]: n for n in graph["nodes"] if n.get("isWitness")}
    for i, w in enumerate(index):
        if i in used:
            continue
        node = by_name.get(w["english"]) or next((n for n in by_name.values() if fold(n["name"])[-1:] == fold(w["english"])[-1:]), None)
        sess = sorted((node or {}).get("sessions") or [])
        entries.append({"pw": None, "sheetName": None, "sessions": sess, "english": w["english"], "hebrew": w.get("hebrew", ""),
                        "variants": w.get("variants", []), "siteKey": re.sub(r"[^\w\-]", "", w["english"].replace(" ", "_").replace("'", "")),
                        "backboneSource": "site-graph (not in sheet)"})
    # Sessions the sheet has wrong, found by the boundary judge and checked by
    # hand against the speaker labels of the transcript.
    SESSION_FIXES = {"Henryk Zvi Zimerman": [62], "Lesley Gordon": [62], "Yacov Friedman": [64], "Dov Freiberg": [64]}
    for e in entries:
        if e["english"] in SESSION_FIXES:
            e["sheetSessions"], e["sessions"] = e["sessions"], SESSION_FIXES[e["english"]]
    entries.sort(key=lambda e: (min(e["sessions"]) if e["sessions"] else 999, e.get("pw") is None))
    sessions = {}
    # Display names with typos in the site index, spelled as the transcript labels
    # spell them. The site's spelling stays as a variant and as siteName.
    NAME_FIXES = {"Jospeh Zalman Kleinman": "Joseph Zalman Kleinman", "Dr. Martin Poeldy": "Dr. Martin Földi",
                  "Shimon Servernik": "Shimon Srebrnik", "Mordeichai Eliezer Greenspan": "Mordechai Eliezer Grynszpan",
                  "Hansie Brand": "Hansi Brand", "Mordeichai Zurawski": "Mordechai Zurawski",
                  "Zivia Lubetkin Zukermann": "Zivia Lubetkin-Zuckerman", "Yitzhak Zukermann": "Yitzhak Zuckerman",
                  "Kalman Teigmann": "Kalman Teigman", "Yhiel De-Nur (Ka-Tzetnik)": "Yehiel De-Nur (Ka-Tzetnik)"}
    for e in entries:
        if e["english"] in NAME_FIXES:
            e["siteName"] = e["english"]
            e["variants"] = sorted(set(e.get("variants", []) + [e["english"]]))
            e["english"] = NAME_FIXES[e["english"]]
    taken = set()
    for order, e in enumerate(entries, 1):
        e["order"] = order
        e["id"] = stable_id(e["english"], taken)
        for s in e["sessions"]:
            sessions.setdefault(s, []).append(e["id"])
    # The Accused testified on oath for the defence, sessions 75-107. He is in
    # neither the sheet nor the witness index; added last so no other id moves.
    acc = {"pw": None, "sheetName": None, "sessions": list(range(75, 108)), "english": "Adolf Eichmann", "hebrew": "אדולף אייכמן",
           "variants": ["Accused", "The Accused", "הנאשם", "Eichmann", "אייכמן"], "siteKey": None, "siteNodeId": "person_775",
           "backboneSource": "accused (defence case, on oath)", "role": "ACCUSED", "order": len(entries) + 1, "id": stable_id("Adolf Eichmann", taken)}
    entries.append(acc)
    for s in acc["sessions"]:
        sessions.setdefault(s, []).append(acc["id"])
    out = {"source": os.path.relpath(SHEET, ROOT), "witnesses": entries, "sessions": sessions,
           "unmatchedSiteIndex": [w["english"] for i, w in enumerate(index) if i not in used]}
    os.makedirs(os.path.join(ROOT, "pipeline/work"), exist_ok=True)
    json.dump(out, open(os.path.join(ROOT, "pipeline/work/backbone.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    print(f"{len(entries)} witnesses; sheet names without a site match: {unmatched}; site witnesses not in sheet: {out['unmatchedSiteIndex']}", file=sys.stderr)

if __name__ == "__main__":
    main()
