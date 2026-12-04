#!/usr/bin/env python3
"""Split the trial into sessions and speaker turns, in both languages.

English: Nizkor session markdown (downloads/nizkor-transcripts/vol*/NNN.md).
Hebrew:  reading-order lines from he_pdf_extract.py (pipeline/work/he/*.lines.jsonl).

Writes pipeline/work/sessions/<NNN>.<lang>.json:
  {session, lang, source, turns: [{i, speaker, kind, text, page?, part?}]}
kind: SPEAKER (a labelled speaker), Q, A, STAGE (bracketed direction).
The original text is kept as is (only page furniture and line breaks removed).
"""
import glob, json, os, re, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "pipeline", "work", "sessions")

# ---------------------------------------------------------------- English
SKIP_EN = re.compile(r"^(<!--|---$|The Trial of Adolf Eichmann Session|\[Previous\|Index|Session No\. \d+$|# |\*\*(Volume|Session|Parts|Source|Scraped):\*\*)")
SPK_EN = re.compile(r"^\*\*([^*]{1,80}?):\*\*\s*(.*)$", re.S)
QA_EN = re.compile(r"^\*\*([QA])\.\*\*\s*(.*)$", re.S)

NIZKOR_FOOTER = re.compile(r"INFOLINKS_OFF.*?(?:in all of its forms and manifestations\.|(?=<!-- Part)|\Z)", re.S)
DEBRIS = re.compile(r"^.*(PetaboxLoader|load_resource:|RedisCDXSource|exclusion\.robots|esindex:|CDXLines|LoadShardBlock|captures_list|FILE ARCHIVED ON|Wayback Machine).*$", re.M)

def clean_en(text):
    """Nizkor page footers and web-archive debris out; the '****Q.****' and
    '****Witness X:** **' variants back to ordinary labels, each on its own paragraph."""
    text = NIZKOR_FOOTER.sub("", text)
    text = DEBRIS.sub("", text)
    text = re.sub(r"\*\*\*\*([QA])\.\*\*\*\*\s*", r"**\1.** ", text)
    text = re.sub(r"\*\*\*\*([^*\n]{1,80}?):\*\*\s*(\*\*)?", r"**\1:** ", text)
    text = re.sub(r"\n(?=\*\*(?:[QA]\.|[^*\n>]{1,80}?:)\*\*)", "\n\n", text)
    return text

def english(path):
    text = clean_en(open(path, encoding="utf-8").read())
    turns, part, seen_parts, skipping = [], 0, set(), False
    for para in re.split(r"\n\s*\n", text):
        p = para.strip()
        if not p:
            continue
        m = re.match(r"<!-- Part (\d+) -->", p)
        if m:
            part = int(m.group(1))
            skipping = part in seen_parts  # the scraper sometimes saved a part more than once
            seen_parts.add(part)
            continue
        if skipping:
            continue
        if SKIP_EN.match(p) or "FILE ARCHIVED ON" in p:
            continue
        p = re.sub(r"\s*\n\s*", " ", p)
        m = QA_EN.match(p)
        if m:
            turns.append({"speaker": m.group(1), "kind": m.group(1), "text": m.group(2).strip(), "part": part})
            continue
        m = SPK_EN.match(p)
        if m:
            turns.append({"speaker": m.group(1).strip(), "kind": "SPEAKER", "text": m.group(2).strip(), "part": part})
            continue
        if re.match(r"^\[[^\]]+\]\.?$", p):
            turns.append({"speaker": "", "kind": "STAGE", "text": p, "part": part})
            continue
        if turns:  # continuation paragraph of the previous turn
            turns[-1]["text"] += "\n" + p
        else:
            turns.append({"speaker": "", "kind": "STAGE", "text": p, "part": part})
    return turns

# ---------------------------------------------------------------- Hebrew
FIX_HE = str.maketrans({"ֿ": "־", "ẁ": "־", "׃": ":"})
SPK_HE = re.compile(
    r"^(אב בית הדין|השופט [^\s:]+|היועץ המשפטי|ד״ר [^\s:]+|מר [^\s:]+|גב׳ [^\s:]+|עו״ד [^\s:]+"
    r"|העדה? [^\s:]+|המתורגמן|הנאשם|הסנגור|התובע):\s+(.*)$")
QA_HE = re.compile(r"^([שת])\.\s*(.*)$")
STAGE_HE = re.compile(r"^[\(\[][^\)\]]{2,120}[\)\]]\.?$")
END_PUNCT = re.compile(r"[.?!:״”\)\]…—–-]$")

LABEL_OK = re.compile(r"^(ש\.|ת\.|אב בית ה?דין|השופט|היו?עץ המשפט|ד״ר|מר|גב׳|הגב׳|עו״ד|העדה?|המתורגמן|המזכיר|הנאשם|הסנגור|התובע)")

SPEAKER_SHAPE = re.compile(r"^(אב בית ה?דין|השופט \S+|היו?עץ המשפטי|ד״ר \S+|מר \S+|גב׳ \S+|הגב׳ \S+|עו״ד \S+|העדה? \S+|המתורגמן|המזכיר|הנאשם|הסנגור|התובע)$")

LOOSE_LABEL = re.compile(r"^(אב בית ה?דין|השופט|היו?עץ המשפטי|ד״ר|מר|גב׳|הגב׳|עו״ד|העדה?|המתורגמן|המזכיר|הנאשם|הסנגור|התובע)( \S+){0,3}$")

def speaker_vocabulary(all_rows):
    """Speaker labels as printed. Most volumes set them in bold; some do not, so
    the bold labels found anywhere (plus each witness's surname) are matched at
    the start of lines everywhere."""
    counts = {}
    for r in all_rows:
        lab = (r.get("label") or "").translate(FIX_HE).strip().rstrip(":")
        if lab:
            counts[lab] = counts.get(lab, 0) + 1
    vocab = {lab for lab, n in counts.items() if n >= 2 and (SPEAKER_SHAPE.match(lab) or (n >= 3 and len(lab.split()) == 1 and len(lab) >= 2))}
    try:
        bb = json.load(open(os.path.join(ROOT, "pipeline/work/backbone.json"), encoding="utf-8"))
        for w in bb["witnesses"]:
            parts = re.sub(r"[()'\"]", " ", w.get("hebrew") or "").split()
            for tail in ([parts[-1]] if parts else []) + ([" ".join(parts[-2:])] if len(parts) > 2 else []):
                vocab.add("העד " + tail)
                vocab.add("העדה " + tail)
    except FileNotFoundError:
        pass
    vocab -= {"ש.", "ת."}
    return sorted(vocab, key=len, reverse=True)

def hebrew_sessions(lines_files):
    files = sorted(lines_files)
    rows_by_file = {f: [json.loads(r) for r in open(f, encoding="utf-8")] for f in files}
    vocab = speaker_vocabulary([r for rows in rows_by_file.values() for r in rows])
    ROLE = re.compile(r"^(אב בית הדין|היועץ המשפטי|הנאשם|ד״ר סרבציוס|השופט \S+)( |$)")
    sessions, cur, prev = {}, None, None
    for f in files:
        role_lines = [r for r in rows_by_file[f] if ROLE.match(r["text"])]
        # Where nearly every label is set in bold, an unbolded "העד X" opens a
        # sentence ("העד דינור לא יוכל להמשיך"), not a turn.
        strict = len(role_lines) > 50 and sum(bool(r.get("label")) for r in role_lines) / len(role_lines) >= 0.9
        for l in rows_by_file[f]:
            if l["top"] < 40:  # running header: page number, "משפט אייכמן"
                continue
            t = l["text"].translate(FIX_HE).strip()
            m = re.match(r"^ישיבה מס׳\s*(\d+)$", t)
            if m:
                cur = int(m.group(1))
                sessions.setdefault(cur, {"source": os.path.basename(f), "turns": []})
                prev = None
                continue
            if cur is None:
                continue
            turns = sessions[cur]["turns"]
            starts = prev is None or bool(END_PUNCT.search(prev)) or len(prev) < 35
            label = (l.get("label") or "").translate(FIX_HE).strip()
            bold_start = bool(label) and t.startswith(label)
            if (bold_start or starts) and re.match(r"^[שת]\.(\s|$)", t):
                k = "Q" if t[0] == "ש" else "A"
                turns.append({"speaker": k, "kind": k, "text": t[2:].strip(), "page": l["page"]})
                prev = t
                continue
            spk = None
            if bold_start and LOOSE_LABEL.match(label.rstrip(":")) and label not in ("ש.", "ת."):
                spk = label.rstrip(":").strip()
            spk = spk or next((v for v in vocab if t.startswith(v) and (len(t) == len(v) or t[len(v)] in " :(")
                               and not (strict and v.startswith("העד"))), None)
            if spk and (starts or bold_start):
                turns.append({"speaker": spk, "kind": "SPEAKER", "text": t[len(spk):].lstrip(" :"), "page": l["page"]})
            elif STAGE_HE.match(t) and starts:
                turns.append({"speaker": "", "kind": "STAGE", "text": t, "page": l["page"]})
            elif turns:
                sep = "\n" if (prev and END_PUNCT.search(prev) and len(prev) < 35) else " "
                turns[-1]["text"] += sep + t
            else:
                turns.append({"speaker": "", "kind": "STAGE", "text": t, "page": l["page"]})
            prev = t
    return sessions

def write(session, lang, source, turns):
    os.makedirs(OUT, exist_ok=True)
    for i, t in enumerate(turns):
        t["i"] = i
        if lang == "en":  # Nizkor bold is only ever label markup; a label inside a read-out document keeps its words
            t["text"] = t["text"].replace("**", "").strip()
    path = os.path.join(OUT, f"{session:03d}.{lang}.json")
    json.dump({"session": session, "lang": lang, "source": source, "turns": turns},
              open(path, "w", encoding="utf-8"), ensure_ascii=False, indent=0)

def main():
    n_en = 0
    for path in glob.glob(os.path.join(ROOT, "downloads/nizkor-transcripts/vol*/*.md")):
        stem = os.path.basename(path)[:-3]
        if not re.fullmatch(r"\d{3}", stem):
            continue  # combined 006-007-008 and defence submissions handled later
        write(int(stem), "en", os.path.relpath(path, ROOT), english(path))
        n_en += 1
    he = hebrew_sessions(glob.glob(os.path.join(ROOT, "pipeline/work/he/*.lines.jsonl")))
    for s, d in he.items():
        write(s, "he", d["source"], d["turns"])
    print(f"english sessions: {n_en}; hebrew sessions: {len(he)}", file=sys.stderr)

if __name__ == "__main__":
    main()
