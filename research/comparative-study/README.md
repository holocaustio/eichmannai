# Eichmann Trial AI Archive – longitudinal comparative study: research dataset

**Prepared:** 2026-12-21, for an academic paper co-authored with Renana Kedar.
**Status:** research dataset, comparative analysis and validation materials. **The paper itself is not written yet.**

## Objective

Establish whether, and how, two generations of AI-assisted processing turned the Eichmann trial record into structured, searchable, interconnected and evidence-verifiable historical knowledge. Two separations matter throughout:
- *more* information vs *more accurate* information;
- model improvements vs pipeline improvements.

## Ground rules this study kept

- **No model was run.** No extraction, embedding, judging or transcription took place. Every model output cited here was produced earlier and is preserved.
- **Nothing was overwritten.**
  - No artifact in the repository was changed; the only additions are the folder `research/comparative-study/`.
  - The Cloudflare D1 database was only read (`SELECT` queries and metadata).
  - Nothing was deployed.
- **Every number is produced by a script in `scripts/`** from files named in its output row. Re-running the scripts reproduces this folder.
- **Model judgments are labelled as such** and are never called ground truth.
- **Missing information is marked UNKNOWN.**

## Update, 2026-12-22

- **This folder describes G4.0** ("gen 2"). The live site moved to G4.1 on 2026-12-20 and to G4.2 on 2026-12-22. See **g4-versions.md**, which also corrects two statements made here earlier.
- **The data is now preserved.** See **ARCHIVE.md**.

## The two generations

| | Gen 1 | Gen 2 |
|---|---|---|
| Built | 2025-12-25 → 2026-01-24 | 2026-12-04 → 2026-12-16 |
| Baseline used here | git commit `76a1598`: `app/public/data/entities-consolidated.json`, `testimonies/`, `entities.json`, `entity-graph*.json`, `eichmann-entities/` | `pipeline/work/` (not in git), plus D1 `eichmann-trial-staging` (live until 2026-12-20) |
| Unit of text | OCR file and line range / whole Nizkor session | numbered speaker turn, EN and HE, with character offsets |
| Core task | named-entity recognition, then LLM consolidation; relationships generated from model knowledge | claim and event extraction with a mandatory quote, located in the transcript; model fact-check |
| Models | per code: DictaBERT, spaCy, gpt-4o, o4-mini, gpt-5-nano (not logged at run time) | recorded per call: gpt-6-luna, gpt-5.6-terra, text-embedding-3-small |

Full timeline and version matrix: **version-history.md**.

## Files in this folder

| File | Contents |
|---|---|
| `version-history.md` | Chronology, version matrix (model, prompt, input, output, method), PR and commit references |
| `artifact-inventory.csv` | 51 artifacts with location, git first/last commit, internal timestamp, size, checksum, description, relevance |
| `quantitative-comparison.csv` | 64 metrics, old vs new, each with its calculation and source files |
| `evidence-quality-analysis.md` | Deterministic checks, existing model judgments and their limits, error patterns, the human-validation protocol |
| `case-studies.md` | 10 evidence-backed examples, each with session/turn references |
| `renana-validation-workbook.csv` | 119-item stratified sample for independent historical review (UTF-8 with BOM; opens in Excel and Google Sheets) |
| `research-gaps.md` | Preservation risks, missing metadata, missing data, unverifiable claims, confounders |
| `g4-versions.md` | G4.0, G4.1 and G4.2 compared; version names; corrections; how this folder relates to the local one |
| `ARCHIVE.md` | Where the preserved copies are, with checksums |
| `paper-outline.md` | Proposed structure, research questions, hypotheses, findings the evidence supports, limitations |
| `data/` | Detail tables behind the metrics: duplicates, predicates, gen-1 edge co-occurrence, gen-1 file history, gen-2 model calls, case-study records |
| `scripts/` | `analyze.py`, `case_studies.py`, `workbook.py`, `inventory.py`, each read-only |

**Reproduce** (needs `pipeline/work/` present; Python 3 standard library only):

```
python3 research/comparative-study/scripts/analyze.py
python3 research/comparative-study/scripts/case_studies.py
python3 research/comparative-study/scripts/workbook.py
python3 research/comparative-study/scripts/inventory.py
```

## Methodology

1. **Artifact audit:**
   - git history (73 commits, 17 PRs) and file-level history of every gen-1 data file;
   - internal timestamps;
   - the gen-2 cost meter (4,109 calls, with the model id the API returned);
   - per-output `model` / `promptVersion` / checksum fields.
2. **Version reconstruction:**
   - a model is called *recorded* only where the run wrote it down;
   - otherwise it is *in code*, or UNKNOWN.
3. **Quantitative comparison:**
   - counts by type;
   - duplicates (normalised-name collisions);
   - relationship provenance;
   - testimony coverage and alignment;
   - a deterministic re-check of every published quote against its cited turn and character offsets;
   - a direct transcript co-occurrence test of all 435 gen-1 semantic edges.
4. **Existing evaluations:** read from `pipeline/EVAL-RESULTS.md` and the stored judge and fact-check outputs. Their limits are documented, including one biased measure that this study corrected.
5. **Case studies:** chosen to show what each generation can and cannot answer, including gen-2 errors.
6. **Validation sample:** stratified, seeded and reproducible, with reader links to the exact line.

## Data sources

**Primary:**
- the Hebrew protocol of the Israel State Archives (PDF; text layer re-read in gen 2);
- the English transcript of the Nizkor Project (Wayback Machine);
- the Israel State Archives YouTube audio (metadata only).

**Also in the repository:** Yad Vashem's witness list; archive.org djvu text; material supplied by Renana Kedar (`downloads/renanacontent/`, not used by either pipeline as far as the record shows).

## Database and data-integrity audit (Phase 6)

**Where each dataset lives** (D1 read on 2026-12-21; database `eichmann-trial-staging`, id `5d3a959b…`, created 2026-12-04T23:18Z, 145.6 MB, 14 tables):

| Dataset | D1 | Static files in the site | Repository only | Not in git |
|---|---|---|---|---|
| Turn-segmented transcript EN/HE | `turns` (EN 44,151 in 116 sessions; HE 43,052 in 115) + trigram FTS | — | — | `pipeline/work/sessions/` |
| Entity records (8,139) | `docs` key `r:*` | — | — | `pipeline/work/public/records/` |
| Testimonies with facts and events (110) | `docs` key `t:*` (269 parts) | — | — | `pipeline/work/public/testimonies/` |
| Search names (19,351 forms) | `names` + FTS | — | — | `pipeline/work/d1/` |
| Explore graph, reading paths, witness list | `docs` (`explore`, `paths`, `witnesses`) | — | — | `pipeline/work/` |
| Raw extractions, resolution decisions, fact-check, judge, set-aside claims, cost meter | **no** | — | — | `pipeline/work/` only |
| Gen-1 graph and testimony files | no | `app/public/data/` (still served publicly) | — | in git |
| Audio and video indexes | no | `session-audio.json`, `session-videos.json` | `datawork/isa-audio/` | — |
| Opening statement, Judgment | judgment turns in `turns` (session 115, EN) | `opening-statement.md`, `verdict.md` | — | — |
| Source PDFs, OCR, Nizkor HTML, Renana's material | no | — | `downloads/` (75 LFS objects are pointers only in this checkout) | — |

**Are both generations preserved?**
- **Gen 1:** fully, in git, and every intermediate version can be rebuilt from history (`data/gen1-file-history.csv`).
- **Gen 2:** only the published subset (in D1) and the code (in git). The intermediate data and the rejected claims were only in this environment's `pipeline/work/`; archived 2026-12-22 (ARCHIVE.md).

**Discrepancies found:**
1. **The production site read the database named "staging"** until 2026-12-20. It read `eichmann-trial-g41` from then, and reads `eichmann-trial-g42` since 2026-12-22.
2. **`meta.built` in D1 says 85,445 turns; the table holds 87,203.** The difference (1,758) is the opening speech and the Judgment, added afterwards by `ingest_extra.py` (`60-extra-turns.sql`). The metadata was not updated.
3. **EVAL-RESULTS.md (2026-12-04) is not the published state:**
   - It reports 6,766 facts; 4,444 were published after the later fact-check.
   - It reports 8,122 entities; 8,139 are published (17 named-event records added later).
   - It reports 16,701 EN / 7,944 HE name marks; now 17,076 / 14,076, after the Hebrew-names stage.
4. **EVAL-RESULTS.md's "73 of 100 gen-1 links have no passage" is biased** (case-studies.md §6). The re-measured figure: 282 / 100 / 53 of 435 (strict / lenient only / none).
5. **Witness-attributed English turns:** D1 33,089 vs testimony files 33,092. Three turns differ; not explained.
6. **Witness counts across sources:**
   - Yad Vashem list and gen-1 docs: 108 witnesses.
   - Gen-1 graph: 110 witness nodes, including the anonymous witnesses added 2026-01-24.
   - Gen 2: 110, which adds Haim Behrendt and the defendant. The in-camera witnesses A and B are dropped.
7. **Audio:** 428 trial audio tapes indexed; 417 in the site data. The 11 missing could not be placed in a session from their title or description (e.g. "משפט אייכמן", "ארכיון המדינה משפט אייכמן ישיבה לפני פסק דין").
8. **The gen-1 graph file was edited in the gen-2 period.** f65e089 (2026-12-09) changed three witness image paths. This study uses `76a1598`.

## Limitations (summary; detail in research-gaps.md)

- The generations differ in sources, segmentation, task, models and post-processing all at once. Gains cannot be credited to models alone.
- There is no ground truth. Accuracy figures are model judgments on small samples. The 4,444 published facts have not been evaluated since the final filter.
- Recall is unmeasured.
- Gen-1 model use is known only from code and narrative.
- Gen-2 raw data is not archived outside this environment.

## Headline observations the evidence supports (not conclusions)

- **Provenance.** No gen-1 relationship carries a source. Every published gen-2 fact and event carries a quote found exactly at its cited session, turn and character range.
- **Gen-1 relationships came from model knowledge.** The 435 gen-1 semantic relationships were generated from model knowledge. Most of them (282 strictly, 382 leniently) concern pairs that are discussed together in the transcript, but none is tied to a passage.
- **Testimony text was fixed by the pipeline, not the model.** Gen-2 testimony text fixes large gen-1 losses and contamination (e.g. 91 of 108 Hebrew testimony files missing more than 10% of the testimony), mainly through deterministic re-reading of the source.
- **Gen 2 opens new questions, with its own error classes.** It makes new questions answerable: cross-witness entities (912 named by 2+ witnesses), dated sequences, the defendant's testimony, bilingual alignment. It also introduces errors that need a historian: over- and under-merging, reversed claims, dates supplied by the model, and documents read in court attributed to the witness.
