#!/usr/bin/env python3
"""Hebrew protocol PDFs -> reading-order lines, per page, per session.

The published Hebrew volumes are digital (not scans) but place each letter
separately on a two-column page, so plain text extraction interleaves the
columns and scrambles questions and answers. Here every character is placed by
its coordinates: right column top to bottom, then the left column; within a
line, right to left, with Latin and digit runs kept left to right.

Usage: he_pdf_extract.py <pdf> [<pdf> ...] --out <dir>
Writes <dir>/<pdf-stem>.lines.jsonl: one line per text line
  {page, col, top, bold, text}
"""
import json, os, re, sys, unicodedata
import pdfplumber

WORD_GAP = 1.5   # letters touch (gap ~0); a word space is >= 2.4pt
LINE_TOL = 3.0   # chars on one line share a top within this

def is_rtl(ch):
    return unicodedata.bidirectional(ch) in ("R", "AL")

def is_ltr(ch):
    return unicodedata.bidirectional(ch) in ("L", "EN", "AN")

def is_bold(c):
    f = c.get("fontname", "")
    return "Frankb" in f or "Bold" in f or "bold" in f

MIRROR = {"(": ")", ")": "(", "[": "]", "]": "[", "<": ">", ">": "<"}

def visual_to_logical(chars):
    """chars sorted left->right visually. Return logical RTL string."""
    out = []
    for i, c in enumerate(chars):
        if i and c["x0"] - chars[i - 1]["x1"] > WORD_GAP:
            out.append(" ")
        out.append(c["text"])
    visual = "".join(out)
    # Reverse the whole line, then restore left-to-right runs (Latin, digits).
    rev = visual[::-1]
    res, run = [], []
    def flush():
        if run:
            res.append("".join(run)[::-1])
            run.clear()
    i = 0
    while i < len(rev):
        ch = rev[i]
        if is_ltr(ch) or (run and ch in ".,:/-" and i + 1 < len(rev) and is_ltr(rev[i + 1])):
            run.append(ch)
        elif run and ch == " " and i + 1 < len(rev) and is_ltr(rev[i + 1]) and not any(is_rtl(x) for x in rev[i+1:i+2]):
            run.append(ch)
        else:
            flush()
            res.append(MIRROR.get(ch, ch))
        i += 1
    flush()
    return re.sub(r"\s+", " ", "".join(res)).strip()

def page_lines(page, pno):
    chars = [c for c in page.chars if c["text"].strip()]
    if not chars:
        return []
    mid = page.width / 2
    # The gutter: find the x with fewest chars near the middle.
    xs = sorted(c["x0"] for c in chars)
    best, split = None, mid
    for x in range(int(mid - 60), int(mid + 60), 2):
        n = sum(1 for c in chars if x <= c["x0"] < x + 6)
        if best is None or n < best:
            best, split = n, x + 3
    out = []
    for col, sel in (("R", lambda c: c["x0"] >= split), ("L", lambda c: c["x0"] < split)):
        cs = sorted([c for c in chars if sel(c)], key=lambda c: (c["top"], c["x0"]))
        rows = []
        for c in cs:
            if rows and abs(rows[-1][0] - c["top"]) <= LINE_TOL:
                rows[-1][1].append(c)
            else:
                rows.append([c["top"], [c]])
        for top, rc in rows:
            rc.sort(key=lambda c: c["x0"])
            text = visual_to_logical(rc)
            if not text:
                continue
            isb = [is_bold(c) for c in rc]
            bold = sum(isb) > len(rc) / 2
            # The speaker label is the bold run at the logical start (the right end).
            k = len(rc)
            while k > 0 and isb[k - 1]:
                k -= 1
            label = visual_to_logical(rc[k:]) if 0 < k < len(rc) and len(rc) - k <= 40 else ""
            out.append({"page": pno, "col": col, "top": round(top, 1), "bold": bold, "label": label, "text": text})
    # Full-width lines (page header) sit above both columns: put them first.
    out.sort(key=lambda l: (0 if l["top"] < 40 else 1, 0 if l["col"] == "R" else 1, l["top"]))
    return out

def main():
    args = sys.argv[1:]
    outdir = args[args.index("--out") + 1]
    pdfs = [a for a in args if a.endswith(".pdf")]
    os.makedirs(outdir, exist_ok=True)
    for path in pdfs:
        stem = os.path.splitext(os.path.basename(path))[0]
        n = 0
        with pdfplumber.open(path) as pdf, open(os.path.join(outdir, stem + ".lines.jsonl"), "w") as fh:
            for pno, page in enumerate(pdf.pages, 1):
                for line in page_lines(page, pno):
                    fh.write(json.dumps(line, ensure_ascii=False) + "\n")
                    n += 1
        print(f"{stem}: {n} lines", file=sys.stderr)

if __name__ == "__main__":
    main()
