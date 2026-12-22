#!/usr/bin/env python3
"""SQL files for the staging D1 (eichmann-trial-staging), kehilot's search pattern.

  python3 pipeline/build_d1.py        -> pipeline/work/d1/{00-schema,10-docs,20-names,30-turns,40-fts}.sql

Tables
  turns      every turn of every session, English and Hebrew, with the witness whose
             testimony it belongs to (or none: procedure, prosecution, judgment)
  turns_fts  trigram FTS5 over the folded text: substring search in both languages
  names      every name form that autocomplete offers (witnesses, entities, named events,
             sessions), English and Hebrew spellings, with a weight
  names_fts  trigram FTS5 over the folded forms (substring anywhere in a name)
  docs       reader and record JSON, in parts under D1's statement size limit
Folding (the worker's lib/fold.ts does the same): one character for one character,
lower case, accents removed, Hebrew final letters to their plain forms, anything that
is not a letter or digit to a space.
"""
import glob, json, os, re, unicodedata

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
W = os.path.join(ROOT, "pipeline/work")
PUB = os.path.join(W, "public")
OUT = os.path.join(W, "d1")
VERSION = "G4.2"  # written to meta.version, so the site's database says which version it is
PART = 40_000  # bytes of UTF-8 per statement value; D1 allows 100 KB statements
FINALS = str.maketrans("ךםןףץ", "כמנפצ")
SPECIAL = {"ł": "l", "Ł": "l", "đ": "d", "ø": "o", "Ø": "o", "ı": "i", "ß": "s"}

def fold(s):
    out = []
    for ch in s:
        if ch in SPECIAL:
            out.append(SPECIAL[ch]); continue
        d = unicodedata.normalize("NFD", ch)[:1] or ch
        d = d.lower().translate(FINALS)
        out.append(d if (d.isalnum() and len(d) == 1) else " ")
    return "".join(out)

def q(s):
    return "NULL" if s is None else "'" + str(s).replace("'", "''") + "'"

def chunks(s, limit=PART):
    """Split a string into pieces of at most `limit` UTF-8 bytes, at spaces where possible."""
    out, cur, size = [], [], 0
    for ch in s:
        b = len(ch.encode("utf-8")) * (2 if ch == "'" else 1)
        if size + b > limit and cur:
            piece = "".join(cur)
            cut = piece.rfind(" ", len(piece) // 2)
            if cut > 0:
                out.append(piece[:cut]); cur = [piece[cut:]]; size = len(cur[0].encode("utf-8"))
            else:
                out.append(piece); cur = []; size = 0
        cur.append(ch); size += b
    if cur or not out:
        out.append("".join(cur))
    return out

def load(p):
    return json.load(open(p, encoding="utf-8"))

SCHEMA = """
DROP TABLE IF EXISTS turns_fts; DROP TABLE IF EXISTS turns; DROP TABLE IF EXISTS names_fts; DROP TABLE IF EXISTS names; DROP TABLE IF EXISTS docs; DROP TABLE IF EXISTS meta;
CREATE TABLE turns (id INTEGER PRIMARY KEY, lang TEXT NOT NULL, session INTEGER NOT NULL, i INTEGER NOT NULL, speaker TEXT, kind TEXT, witness TEXT, text TEXT NOT NULL);
CREATE INDEX turns_loc ON turns (session, lang, i);
CREATE INDEX turns_witness ON turns (witness, lang);
-- contentless: rowid = turn id * 100 + part (a long turn is indexed in parts)
CREATE VIRTUAL TABLE turns_fts USING fts5(norm, content='', tokenize='trigram');
CREATE TABLE names (id INTEGER PRIMARY KEY, target TEXT NOT NULL, kind TEXT NOT NULL, label TEXT NOT NULL, label_he TEXT, sub TEXT, form TEXT NOT NULL, norm TEXT NOT NULL, weight INTEGER NOT NULL);
CREATE INDEX names_norm ON names (norm);
CREATE VIRTUAL TABLE names_fts USING fts5(norm, content='names', content_rowid='id', tokenize='trigram');
CREATE TABLE docs (key TEXT NOT NULL, part INTEGER NOT NULL, json TEXT NOT NULL, PRIMARY KEY (key, part));
CREATE TABLE meta (key TEXT PRIMARY KEY, value TEXT NOT NULL);
"""

def doc_sql(key, obj):
    """INSERTs for one document, cut into exact pieces under the statement limit (no cutting at
    spaces: the parts are concatenated back as they are)."""
    s = json.dumps(obj, ensure_ascii=False, separators=(",", ":"))
    out, part, cur, size = [], 0, [], 0
    for ch in s:
        b = len(ch.encode("utf-8")) * (2 if ch == "'" else 1)
        if size + b > PART and cur:
            out.append(f"INSERT INTO docs VALUES ({q(key)},{part},{q(''.join(cur))});"); part += 1; cur, size = [], 0
        cur.append(ch); size += b
    out.append(f"INSERT INTO docs VALUES ({q(key)},{part},{q(''.join(cur))});")
    return "\n".join(out) + "\n"


def main():
    os.makedirs(OUT, exist_ok=True)
    bb = load(os.path.join(W, "backbone.json"))
    index = load(os.path.join(PUB, "index.json"))
    open(os.path.join(OUT, "00-schema.sql"), "w").write(SCHEMA)

    # ---- docs
    docs = []
    def doc(key, obj):
        docs.append(doc_sql(key, obj))
    witness_list = []
    for f in sorted(glob.glob(os.path.join(PUB, "testimonies/*.json"))):
        t = load(f)
        rows = t.pop("rows")
        by_s = {}
        for r in rows:
            s = (r.get("en") or r.get("he"))["s"]
            by_s.setdefault(s, []).append(r)
        t["rowSessions"] = sorted(by_s)
        doc(f"t:{t['witnessId']}", t)
        for s, rs in by_s.items():
            doc(f"t:{t['witnessId']}:{s}", rs)
    for f in sorted(glob.glob(os.path.join(PUB, "records/*.json"))):
        r = load(f)
        doc(f"r:{r['id']}", r)
    for w in index["witnesses"]:
        witness_list.append({k: w.get(k) for k in ("id", "nameEn", "nameHe", "role", "sessions", "entityId", "summaryEn", "topics")})
    doc("witnesses", witness_list)
    if os.path.exists(os.path.join(PUB, "reading-paths.json")):
        doc("paths", load(os.path.join(PUB, "reading-paths.json")))
    doc("manifest", load(os.path.join(PUB, "manifest.json")))
    open(os.path.join(OUT, "10-docs.sql"), "w").write("\n".join(docs) + "\n")

    # ---- names (autocomplete)
    names = []
    def name(target, kind, label, label_he, sub, forms, weight):
        seen = set()
        for form in forms:
            if not form:
                continue
            n = " ".join(fold(form).split())
            if len(n) < 2 or n in seen:
                continue
            seen.add(n)
            names.append((target, kind, label, label_he, sub, form, n, weight))
    for w in bb["witnesses"]:
        iw = next((x for x in index["witnesses"] if x["id"] == w["id"]), {})
        ss = iw.get("sessions") or w.get("sessions") or []
        role = "The Accused" if w.get("role") == "ACCUSED" else "Witness"
        sub = f"{role} · session{'s' if len(ss) > 1 else ''} {ss[0]}{'–' + str(ss[-1]) if len(ss) > 1 else ''}" if ss else role
        forms = [w["english"], w["hebrew"], w.get("siteName"), *(w.get("variants") or [])]
        forms += [re.sub(r"^(Dr\.|Prof\.|Judge|Mrs?\.)\s+", "", w["english"])]
        name(f"t:{w['id']}", "witness", w["english"], w["hebrew"], sub, forms, 100000)
    he_spell = load(os.path.join(W, "hebrew-spellings.json")) if os.path.exists(os.path.join(W, "hebrew-spellings.json")) else {}
    have_record = {os.path.basename(f)[:-5] for f in glob.glob(os.path.join(PUB, "records/*.json"))}
    kinds = {"PERSON": "person", "FAMILY": "family", "PLACE": "place", "ORG": "organisation", "DOC": "document", "EVENT": "event", "COLLECTIVE": "group of people", "OBJECT": "object", "WORK": "work"}
    witness_of = {w["entityId"]: w for w in index["witnesses"] if w.get("entityId")}
    for e in index["entities"]:
        if e["id"] not in have_record or "-@" in e["id"]:
            continue
        if e["id"] in witness_of:
            # the witness's own entity: its spellings lead to the testimony, not a second entry
            w = witness_of[e["id"]]
            name(f"t:{w['id']}", "witness", w["nameEn"], w.get("nameHe"), None, [e["nameEn"], *(e.get("aliases") or [])[:12], e.get("nameHe")], 100000)
            continue
        n = e.get("witnesses") or 0
        sub = f"{kinds.get(e['group'], e['group'].lower())} · named by {n} witness{'es' if n != 1 else ''}" if n else kinds.get(e["group"], "")
        forms = [e["nameEn"], *(e.get("aliases") or [])[:12], e.get("nameHe"), *(he_spell.get(e["id"]) or [])[:5]]
        name(f"e:{e['id']}", kinds.get(e["group"], "entity"), e["nameEn"], e.get("nameHe"), sub, forms, n * 100 + min(e.get("mentions") or 0, 99) + (300 if e["group"] == "EVENT" else 0))
    sessions = sorted({int(os.path.basename(f)[:3]) for f in glob.glob(os.path.join(W, "sessions/*.en.json"))})
    for s in sessions:
        if s == 115:
            name("s:115", "session", "Session 115 · The Judgment", "ישיבה 115 · פסק הדין", "Full text", ["Session 115", "ישיבה 115", "The Judgment", "פסק הדין"], 60)
            continue
        name(f"s:{s}", "session", f"Session {s}", f"ישיבה {s}", "Full transcript", [f"Session {s}", f"ישיבה {s}"], 50)
    rows = [f"INSERT INTO names (target,kind,label,label_he,sub,form,norm,weight) VALUES ({','.join(q(x) for x in r)});" for r in names]
    rows.append("INSERT INTO names_fts(rowid, norm) SELECT id, norm FROM names;")
    open(os.path.join(OUT, "20-names.sql"), "w").write("\n".join(rows) + "\n")

    # ---- turns, with the witness each belongs to
    owner = {}
    for f in glob.glob(os.path.join(W, "testimonies/*.json")):
        t = load(f)
        for lang in ("en", "he"):
            for x in t[lang]["turns"]:
                owner[(lang, x["session"], x["i"])] = t["witnessId"]
    out, fts = [], []
    n = 0
    for f in sorted(glob.glob(os.path.join(W, "sessions/*.json"))):
        d = load(f)
        lang = "en" if f.endswith(".en.json") else "he"
        s = d.get("session") or int(os.path.basename(f)[:3])
        for x in d["turns"]:
            n += 1
            pieces = chunks(x["text"])
            out.append(f"INSERT INTO turns VALUES ({n},{q(lang)},{s},{x['i']},{q(x.get('speaker'))},{q(x.get('kind'))},{q(owner.get((lang, s, x['i'])))},{q(pieces[0])});")
            for p in pieces[1:]:
                out.append(f"UPDATE turns SET text = text || {q(p)} WHERE id = {n};")
            for k, p in enumerate(pieces):
                fts.append(f"INSERT INTO turns_fts(rowid, norm) VALUES ({n * 100 + k},{q(fold(p))});")
    open(os.path.join(OUT, "30-turns.sql"), "w").write("\n".join(out) + "\n")
    fts.append(f"INSERT OR REPLACE INTO meta VALUES ('built', {q(json.dumps({'turns': n, 'names': len(names), 'docs': len(docs)}))});")
    fts.append(f"INSERT OR REPLACE INTO meta VALUES ('version', {q(VERSION)});")
    open(os.path.join(OUT, "40-fts.sql"), "w").write("\n".join(fts) + "\n")
    sizes = {os.path.basename(p): round(os.path.getsize(p) / 1e6, 1) for p in sorted(glob.glob(os.path.join(OUT, "*.sql")))}
    print(f"{n} turns, {len(names)} name forms, {len(docs)} doc parts; MB: {sizes}")

if __name__ == "__main__":
    main()
