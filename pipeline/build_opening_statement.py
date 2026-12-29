#!/usr/bin/env python3
"""The reading copies of the Attorney General's opening speech shown at /opening-statement.

English: downloads/nizkor-transcripts/vol1/006-007-008.md (page furniture out, hard-wrapped lines joined)
Hebrew:  downloads/pdf/filestoprocess/Vol1_p114.pdf (Git LFS), printed pages 55-99, read by position

  python3 pipeline/build_opening_statement.py        (needs pdfplumber)

Writes app/public/data/opening-statement-en.md and app/public/data/opening-statement.md:
`## ` headings, blank-line separated paragraphs (a paragraph opening with `**name**` is that
speaker's), `> ` quoted documents (one line a paragraph) and
`<!-- missing: ... -->` where a source has a hole. Entity links already in the English file are
carried over to the same words. No word is changed except by the FIX tables below, each with its reason.
"""
import os, re, sys, unicodedata

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA = os.path.join(ROOT, "app/public/data")
EN_SRC = os.path.join(ROOT, "downloads/nizkor-transcripts/vol1/006-007-008.md")
HE_SRC = os.path.join(ROOT, "downloads/pdf/filestoprocess/Vol1_p114.pdf")

# ---------------------------------------------------------------- English
# Damage from digitising, each beyond doubt from its own sentence; the transcript's spelling, grammar and
# typing slips are left as they are. Every entry must still be found, so a changed source is noticed.
FIX_EN = {
    "posSession": "possession",  # a search-and-replace of "session"
    # scanner misreadings, all but the first four in the last chapters
    "Gradis@62ka": "Gradiska", "that 5only": "that only", "anti_Semitism": "anti-Semitism", "theDNAS": "the DNAS",
    "to bum the bodies": "to burn the bodies", "ordered to cat in": "ordered to eat in", "was shom;": "was shorn;",
    "were bom,": "were born,", "At the comer,": "At the corner,", "charnbers": "chambers", "oftheir": "of their",
    "2 5 square": "25 square", "twenty-ive": "twenty-five", "insta1lations": "installations", "com munity": "community",
    "a -waiting room": 'a "waiting room', "Giinther": "Günther", "H6ss": "Höss", "HerzI": "Herzl", "Hatarn": "Hatam",
    "Sturmbannffihrer": "Sturmbannführer", "Standartenfdhrer": "Standartenführer", "At Beliec": "At Belzec",
    # these two are as the printed Hebrew edition gives them
    "Owiccim": "Oświęcim", "Winterhiffiswerk damit in Miskredit komml": "Winterhilfswerk damit in Miskredit kommt",
    # spaces lost or added
    "1December": "1 December", "1January": "1 January", "victims'ashes": "victims' ashes", "do,'he": "do,' he",
    "matters,both": "matters, both", "Luxembourg- he": "Luxembourg - he", '" Wasch': '"Wasch',
    # the transcript's notes, all to one form: {note}
    "*{*": "{", "{2Poetry and Truth,Part": "{Poetry and Truth, Part", "},which": "}, which",
}
# What the first build of the page took in from the web page around the text
FURNITURE = re.compile(r"The Trial of .* Sessions 6-7-8|link to .* trial$|educational purposes|^\s*(\(Part \d+ of|<!--|---|\[ Prev|domain:|Home\W|Search Nizkor|empty|©)|^\s*(> \"When I stand before you here|## THE ATTORNEY)")
MARK = re.compile(r"\[\[[A-Z_]+:[^\]|]+\|([^\]]+)\]\]")
HEADINGS_EN = {
    "Introduction", "The SS, the SD and the Gestapo", "The Accused", "The Final Solution of the Jewish Problem",
    "The Extermination in Northern, Western, and Southern Europe.", "The Extermination of Hungarian Jewry",
    "The Camps", "A World That Has Vanished",
}


def join_lines(lines):
    """Hard-wrapped lines into one; a word broken at its hyphen closes up, a dash keeps its space."""
    out = ""
    for ln in lines:
        s = re.sub(r"\s+", " ", ln).strip()
        out += s if not out or re.search(r"\w[-־]$", out) else " " + s
    return out


def english_blocks():
    text = open(EN_SRC, encoding="utf-8").read()
    pieces = re.split(r"<!-- Part (\d+) -->", text)
    blocks, last = [], 0
    for n, part in zip(map(int, pieces[1::2]), pieces[2::2]):
        if n != last + 1:
            blocks.append(("missing", f"part {last + 1}"))
        last = n
        part = re.split(r"\n\[\s*\n\s*Previous", part)[0]
        part = re.sub(r"^\s*The Trial of Adolf Eichmann\s*\nSessions 6-7-8\s*\n\s*\(Part \d+ of \d+\)\s*", "", part)
        if n == 1:  # title, session list and the editor's note: the page says these itself
            part = part[part.index("\nIntroduction\n"):]
        for para in re.split(r"\n\s*\n", part):
            lines = [ln for ln in para.split("\n") if ln.strip()]
            if lines:  # quoted documents are indented; a stray line of a paragraph can be off by itself
                indented = sum(ln.startswith("     ") for ln in lines) > len(lines) / 2
                verse = len(lines) > 3 and max(map(len, lines)) < 56 and lines[0].startswith('"')
                blocks.append(("quote", "\n".join(ln.strip() for ln in lines)) if verse else
                              ("quote" if indented else "p", join_lines(lines)))
    blocks.append(("missing", "closing words"))
    everything = "\n".join(t for _, t in blocks)
    gone = [a for a in FIX_EN if a not in everything]
    if gone:
        sys.exit(f"no longer in the English source: {gone}")
    out = []
    for kind, t in blocks:
        for a, b in FIX_EN.items():
            t = t.replace(a, b)
        if kind == "p" and t in HEADINGS_EN:
            kind = "h"
        # a page break of the source inside a sentence
        if kind == "p" and out and out[-1][0] == "p" and re.search(r"[\w,]$", out[-1][1]):
            out[-1] = ("p", out[-1][1] + " " + t)
            continue
        out.append((kind, t))
    return out


def carry_links(blocks, old):
    """Entity links of the current file onto the same words of the new text, in order. A link is
    placed only where the letters before it are the same, so it cannot slip to another mention."""
    letters = lambda s: re.sub(r"[\W_]+", "", MARK.sub(r"\1", s))  # noqa: E731
    paras = [p for p in re.split(r"\n\s*\n", old) if not FURNITURE.search(p) and not p.startswith("**")]
    old = "\n\n".join(paras)
    links = [(m.group(0), m.group(1), letters(old[max(0, m.start() - 200):m.start()])[-15:]) for m in MARK.finditer(old)]
    out, i, seen = [], 0, ""
    for kind, t in blocks:
        res, pos = "", 0
        while kind != "missing" and i < len(links):
            whole, words, before = links[i]
            k = t.find(words, pos)
            while k >= 0 and not (seen + letters(t[:k])).endswith(before):
                k = t.find(words, k + 1)
            if k < 0:
                break
            res += t[pos:k] + whole
            pos = k + len(words)
            i += 1
        out.append((kind, res + t[pos:]))
        if kind != "missing":
            seen = (seen + letters(t))[-400:]
    return out, links[i:]


# ---------------------------------------------------------------- Hebrew
# Glyphs the volume's fonts file under the wrong character; each checked against the printed page:
# the smiling face is a shin with its left dot, U+E801 a vav with holam; the Latin font's Î Ï Ì ç
# stand where German and Polish names have ö ü ä ę (Göring, Stürmer, schlägt, Częstochowa).
GLYPH = {"☻": "שׂ", "\ue801": "וֹ", "Î": "ö", "Ï": "ü", "Ì": "ä", "ç": "ę",
         "ֿ": "־", "׃": ":", "‐": "-"}  # the maqaf is filed as rafe, the colon as sof pasuq
MIRROR = {"(": ")", ")": "(", "[": "]", "]": "["}
FIX_HE = {"Litzmann-stadt": "Litzmannstadt",  # hyphenated at a line end
          ".G.m.b.H": "G.m.b.H.", "--": "–",
          "!Deutschland erwache Juda verrecke": "Deutschland erwache Juda verrecke!", "( Mein": "(Mein"}
SPEAKER_HE = re.compile(r"^(השופט הלוי|היועץ המשפטי) ")  # an exchange with the bench inside the speech
WORD_GAP = 1.5  # points; letters of one word touch
GUTTER = 291  # between the two columns
is_latin = lambda c: c[0].isalpha() and unicodedata.bidirectional(c[0]) == "L"  # noqa: E731
is_digit = lambda c: c[0].isdigit()  # noqa: E731


def row_items(chars):
    """One printed line as [character with its vowel points, space before it], right to left."""
    marks = [c for c in chars if (unicodedata.combining(c["text"]) and c["text"] != "ֿ") or c["text"] == "´"]
    base = sorted((c for c in chars if c not in marks), key=lambda c: -c["x0"])
    own = {id(c): "" for c in base}
    for m in marks:  # a point belongs to the letter it is printed under or over, not the one before it
        mid = (m["x0"] + m["x1"]) / 2
        b = min(base, key=lambda c: abs((c["x0"] + c["x1"]) / 2 - mid))
        own[id(b)] += "\u0301" if m["text"] == "´" else m["text"]
    out = []
    for i, c in enumerate(base):
        gap = i > 0 and base[i - 1]["x0"] - c["x1"] > WORD_GAP
        out.append([unicodedata.normalize("NFC", GLYPH.get(c["text"], c["text"]) + own[id(c)]) , gap])
    return out


def logical(items):
    """Reading order: right to left, with Latin phrases and numbers turned back left to right."""
    n, out, i = len(items), "", 0
    ch = lambda k: items[k][0]  # noqa: E731
    while i < n:
        j = i
        # closing quote or exclamation mark printed at the right end of a Latin phrase
        while j < n and ch(j) in "“”‘’!?.," and not (j > i and items[j][1]):
            j += 1
        if (ch(i) == "-" or ch(i) == ")" and i == 0) and i + 1 < n and not items[i + 1][1] and is_latin(ch(i + 1)):
            rest = "".join(ch(x) for x in range(i + 1, n))
            stop = re.search(r"[()\u0590-\u05ff]", rest)
            if ch(i) == "-" or not stop or stop.group(0) != "(":
                j = i + 1
        opened = j > i and j < n and not items[j][1] and is_latin(ch(j)) and (any(ch(k) in "“”-)" for k in range(i, j)))
        if not opened:
            j = i
        if not (is_latin(ch(j)) or is_digit(ch(j))):
            out += (" " if items[i][1] else "") + MIRROR.get(ch(i), ch(i))
            i += 1
            continue
        end, latin, k = j, is_latin(ch(j)), j + 1
        while k < n:
            c = ch(k)
            if is_latin(c) or is_digit(c):
                between = range(end + 1, k + 1)
                spaced = any(items[x][1] for x in between)
                mids = "".join(ch(x) for x in range(end + 1, k))
                if is_latin(c) and latin and not re.search(r"[()\[\]]", mids):
                    end = k
                elif not spaced and re.fullmatch(r"[.,:/–]*|-", mids):
                    end = k
                    latin = latin or is_latin(c)
                else:
                    break
            elif unicodedata.bidirectional(c[0]) == "R":
                break
            k += 1
        if latin:
            # A phrase broken over two printed lines keeps its bracket or hyphen on the Latin side
            after = (ch(end + 1) if end + 1 < n and not items[end + 1][1] else "")
            if after and after in "“”‘’" or after == "(" and end + 1 == n - 1 and not (i and ch(i - 1) == ")"):
                end += 1
        lead = " " if items[i][1] else ""
        run = ""
        for x in range(end, i - 1, -1):
            run += ch(x) + (" " if x > i and items[x][1] else "")
        out += lead + run
        i = end + 1
    return out


def hebrew_rows():
    """The speech's printed lines in reading order: right column, then left, page by page."""
    import pdfplumber
    rows = []
    with pdfplumber.open(HE_SRC) as pdf:
        for page in pdf.pages[54:99]:
            chars = [c for c in page.chars if c["text"].strip() and c["top"] >= 40]
            for lo, hi in ((GUTTER, 999), (0, GUTTER)):
                lines = []
                for c in sorted((c for c in chars if lo <= (c["x0"] + c["x1"]) / 2 < hi), key=lambda c: c["bottom"]):
                    if lines and abs(lines[-1][0]["bottom"] - c["bottom"]) <= 3:
                        lines[-1].append(c)
                    else:
                        lines.append([c])
                left, right = (304, 540) if lo else (43, 279)
                for k, ln in enumerate(lines):
                    rows.append({
                        "first": k == 0, "y": max(c["bottom"] for c in ln),
                        "inset": right - max(c["x1"] for c in ln) > 6,  # a paragraph's first line, or a quoted document
                        "short": min(c["x0"] for c in ln) - left > 6,  # does not fill the column: closes a paragraph
                        "far": min(c["x0"] for c in ln) - left > 80,
                        "bold": sum("Frankb" in c["fontname"] for c in ln) > len(ln) / 2,
                        "text": logical(row_items(ln))})
    return rows


def hebrew_blocks():
    rows = hebrew_rows()
    rows = [r for r in rows if not (r["bold"] and r["text"] == "היועץ המשפטי")]  # half of the title, over both columns
    texts = [r["text"] for r in rows]
    rows = rows[texts.index("הקדמה"):next(i for i, t in enumerate(texts) if t.startswith("ושופטי ישראל יחרצו דין אמת")) + 1]
    groups, prev = [], None
    for r in rows:
        if prev is None or r["bold"] != prev["bold"]:
            new = True
        elif r["first"]:  # top of a column: the last paragraph may still be open
            quoted = len(groups[-1]) > 1 and groups[-1][-1]["inset"]
            new = prev["short"] or r["inset"] != quoted and not (len(groups[-1]) == 1 and r["inset"])
        else:
            new = r["y"] - prev["y"] > 14.5
        if new:
            groups.append([])
        groups[-1].append(r)
        prev = r
    out = []
    for g in groups:
        lines = [r["text"] for r in g]
        if g[0]["bold"]:
            out.append(("h", join_lines(lines)))
        elif len(g) > 2 and all(r["inset"] and r["far"] for r in g):
            out.append(("quote", "\n".join(lines)))  # verse keeps its lines
        elif len(g) > 1 and all(r["inset"] for r in g):
            out.append(("quote", join_lines(lines)))
        else:
            out.append(("p", SPEAKER_HE.sub(r"**\1** ", join_lines(lines))))
    for a, b in FIX_HE.items():
        out = [(k, t.replace(a, b)) for k, t in out]
    return out


# ---------------------------------------------------------------- output
def markdown(blocks):
    out = []
    for i, (kind, t) in enumerate(blocks):
        if kind == "missing":
            out.append(f"<!-- missing: {t} -->")
        elif kind == "h":
            out.append("## " + t.rstrip("."))
        elif kind == "quote":
            q = "\n".join("> " + ln for ln in t.split("\n"))
            if i and blocks[i - 1][0] == "quote":
                out[-1] += "\n>\n" + q
            else:
                out.append(q)
        else:
            out.append(t)
    return "\n\n".join(out) + "\n"


def main():
    en_path, he_path = os.path.join(DATA, "opening-statement-en.md"), os.path.join(DATA, "opening-statement.md")
    en, left = carry_links(english_blocks(), open(en_path, encoding="utf-8").read())
    if left:
        sys.exit(f"{len(left)} entity links found no place in the text, first: {left[0]}")
    he = hebrew_blocks()
    open(en_path, "w", encoding="utf-8").write(markdown(en))
    open(he_path, "w", encoding="utf-8").write(markdown(he))
    for name, b in (("English", en), ("Hebrew", he)):
        print(f"{name}: {len(b)} blocks, {sum(len(MARK.sub(chr(92) + '1', t).split()) for _, t in b)} words")


if __name__ == "__main__":
    main()
