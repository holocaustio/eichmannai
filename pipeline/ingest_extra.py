"""The parts of the court record that are not witness testimony and were left out of the
session files: the Attorney General's opening speech (sessions 6-8, one Nizkor file) and the
Judgment (sessions 115-118, read over two days; the archive's verdict text).

Adds them to pipeline/work/sessions (006.en.json gets the speech after the arraignment;
115.en.json holds the Judgment) and writes pipeline/work/d1/60-extra-turns.sql, which adds
just these turns to an already-loaded D1 (ids from 900000, so nothing loaded is touched).
"""
import json, os, re, sys
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
sys.path.insert(0, HERE)
from build_d1 import fold, q, chunks  # noqa: E402

W = os.path.join(HERE, "work")
FIRST_ID = 900000


def paragraphs(lines):
    """Hard-wrapped lines into paragraphs: a blank line, or a short line ending a sentence, closes one."""
    out, cur = [], []
    for ln in lines:
        s = ln.strip()
        if not s:
            if cur:
                out.append(" ".join(cur)); cur = []
            continue
        cur.append(s)
        if len(s) < 55 and re.search(r'[.:;?!"”)]$', s):
            out.append(" ".join(cur)); cur = []
    if cur:
        out.append(" ".join(cur))
    return [re.sub(r"\s+", " ", p).strip() for p in out if p.strip()]


def opening_speech():
    text = open(os.path.join(ROOT, "downloads/nizkor-transcripts/vol1/006-007-008.md"), encoding="utf-8").read()
    body = []
    for part in re.split(r"<!-- Part \d+ -->", text)[1:]:
        part = re.split(r"\n\[\s*\n\s*Previous", part)[0]
        part = re.sub(r"^\s*The Trial of Adolf Eichmann\s*\nSessions 6-7-8\s*\n\s*\(Part \d+ of \d+\)\s*", "", part)
        part = re.sub(r"THE ATTORNEY GENERAL'S OPENING SPEECH\s*", "", part)
        part = re.sub(r"SESSION No\. \d+, [^\n]*\n", "", part)
        body += part.split("\n") + [""]
    paras = paragraphs(body)
    turns = []
    for k, p in enumerate(paras):
        heading = len(p) < 60 and not re.search(r"[.,;]$", p)
        turns.append({"speaker": "Attorney General" if k == 0 else None, "kind": "HEADING" if heading else ("SPEAKER" if k == 0 else "TEXT"), "text": p})
    return turns


def judgment():
    text = open(os.path.join(ROOT, "app/public/data/verdict.md"), encoding="utf-8").read()
    text = re.sub(r"\[\[[A-Z]+:[^|\]]+\|([^\]]+)\]\]", r"\1", text)  # the archive's entity marks
    lines = [ln for ln in text.split("\n") if not ln.startswith(("#", "---", "**", "Before His Honour", "His Honour"))]
    turns = []
    for p in paragraphs(lines):
        p = p.replace("  ", " ").strip()
        if not p:
            continue
        heading = len(p) < 60 and not re.search(r"[.,;]$", p)
        turns.append({"speaker": None, "kind": "HEADING" if heading else "TEXT", "text": p})
    return turns


def main():
    sql, n = [], FIRST_ID
    # opening speech: after the arraignment in session 6
    path = os.path.join(W, "sessions/006.en.json")
    s6 = json.load(open(path, encoding="utf-8"))
    s6["turns"] = [t for t in s6["turns"] if t.get("part") != "opening-speech"]
    start = max(t["i"] for t in s6["turns"]) + 1
    speech = opening_speech()
    for k, t in enumerate(speech):
        s6["turns"].append({"i": start + k, **t, "part": "opening-speech"})
    s6["sources"] = ["downloads/nizkor-transcripts/vol1/006.md", "downloads/nizkor-transcripts/vol1/006-007-008.md"]
    json.dump(s6, open(path, "w", encoding="utf-8"), ensure_ascii=False, indent=0)
    # the Judgment
    jud = judgment()
    j = {"session": 115, "lang": "en", "source": "app/public/data/verdict.md (Judgment, sessions 115-118)",
         "turns": [{"i": k, **t, "part": "judgment"} for k, t in enumerate(jud)]}
    json.dump(j, open(os.path.join(W, "sessions/115.en.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=0)

    # (turns_fts is contentless: a row leaves the index only through its 'delete' command,
    # with the text it was indexed with; every step below can be run again safely)
    for s, turns in ((6, [t for t in s6["turns"] if t.get("part") == "opening-speech"]), (115, j["turns"])):
        for t in turns:
            pieces = chunks(t["text"])
            for k, p in enumerate(pieces):
                sql.append(f"INSERT INTO turns_fts(turns_fts, rowid, norm) SELECT 'delete', {n * 100 + k}, {q(fold(p))} WHERE EXISTS (SELECT 1 FROM turns WHERE id = {n});")
            sql.append(f"DELETE FROM turns WHERE id = {n};")
            sql.append(f"INSERT INTO turns VALUES ({n},'en',{s},{t['i']},{q(t.get('speaker'))},{q(t.get('kind'))},NULL,{q(pieces[0])});")
            for p in pieces[1:]:
                sql.append(f"UPDATE turns SET text = text || {q(p)} WHERE id = {n};")
            for k, p in enumerate(pieces):
                sql.append(f"INSERT INTO turns_fts(rowid, norm) VALUES ({n * 100 + k},{q(fold(p))});")
            n += 1
    # Hebrew: inside the opening speech (session 6) and one read-out passage (session 9) the
    # first word of a paragraph was taken for a speaker's name; it goes back into the text
    real = {"אב בית הדין", "היועץ המשפטי", "השופט הלוי", "השופט רוה"}
    for s, lo, hi in ((6, 36, 58), (9, 41, 41)):
        path = os.path.join(W, f"sessions/{s:03d}.he.json")
        d = json.load(open(path, encoding="utf-8"))
        for t in d["turns"]:
            if lo <= t["i"] <= hi and t.get("speaker") and t["speaker"] not in real:
                old_pieces = chunks(t["text"])
                t["text"] = f"{t['speaker']} {t['text'].lstrip()}"
                t["speaker"], t["kind"] = None, "TEXT"
                new_pieces = chunks(t["text"])
                where = f"lang='he' AND session={s} AND i={t['i']} AND speaker IS NOT NULL"
                for k, p in enumerate(old_pieces):
                    sql.append(f"INSERT INTO turns_fts(turns_fts, rowid, norm) SELECT 'delete', id * 100 + {k}, {q(fold(p))} FROM turns WHERE {where};")
                for k, p in enumerate(new_pieces):
                    sql.append(f"INSERT INTO turns_fts(rowid, norm) SELECT id * 100 + {k}, {q(fold(p))} FROM turns WHERE {where};")
                # (in pieces: a statement must stay under D1's size limit)
                sql.append(f"UPDATE turns SET text = {q(new_pieces[0])}, kind = 'FIXING' WHERE {where};")
                for p in new_pieces[1:]:
                    sql.append(f"UPDATE turns SET text = text || {q(p)} WHERE lang='he' AND session={s} AND i={t['i']} AND kind = 'FIXING';")
                sql.append(f"UPDATE turns SET speaker = NULL, kind = 'TEXT' WHERE lang='he' AND session={s} AND i={t['i']} AND kind = 'FIXING';")
        json.dump(d, open(path, "w", encoding="utf-8"), ensure_ascii=False, indent=0)
    sql.append("INSERT OR REPLACE INTO names (target,kind,label,label_he,sub,form,norm,weight) SELECT 's:115','session','Session 115 · The Judgment','ישיבה 115 · פסק הדין','Full text','The Judgment','the judgment',60 WHERE NOT EXISTS (SELECT 1 FROM names WHERE target='s:115');")
    out = os.path.join(W, "d1/60-extra-turns.sql")
    open(out, "w", encoding="utf-8").write("\n".join(sql) + "\n")
    words = lambda ts: sum(len(t["text"].split()) for t in ts)  # noqa: E731
    print(f"opening speech: {len(speech)} paragraphs, {words(speech)} words; judgment: {len(jud)} paragraphs, {words(jud)} words; {n - FIRST_ID} turns -> {out}")
    print("speech starts:", speech[0]["text"][:120]); print("speech ends:", speech[-1]["text"][-160:])
    print("judgment starts:", jud[0]["text"][:160]); print("judgment ends:", jud[-1]["text"][-160:])


if __name__ == "__main__":
    main()
