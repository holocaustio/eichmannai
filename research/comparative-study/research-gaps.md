# Research gaps, missing data and confounding factors

## A. Preservation risks (act on these first)

> **Items 1 and 2 were dealt with on 2026-12-22:** `pipeline/work/` and all database versions are archived with checksums (ARCHIVE.md), and each version now has its own database. The text below is the finding as made on 2026-12-21.

1. **The gen-2 dataset is not in git.**
   - `pipeline/.gitignore` excludes `work/` (400 MB, 24,541 files). That includes every intermediate and final gen-2 output:
     - turn-segmented sessions;
     - raw model extractions with checksums;
     - resolution decisions;
     - fact-check and judge verdicts;
     - the cost meter with model ids;
     - the published records.
   - Today these exist only in the working copy of this environment, and in the live D1 database (published subset only).
   - The rejected claims (`graph-set-aside.json`), raw outputs, meter and judge results are **not** in D1.
   - **Recommendation:** archive `pipeline/work/` as one dated, checksummed bundle, for example in object storage or as a release asset, and cite its SHA-256 in the paper. This is a decision for the owner; this study did not upload anything.
2. **The live database is named "staging".**
   - D1 `eichmann-trial-staging` (created 2026-12-04T23:18Z) serves both staging and production (`app/wrangler.embedded.jsonc`, `app/wrangler.staging.jsonc`).
   - It has no versioned snapshot. A later rebuild would overwrite the state the paper describes.
   - **Recommendation:** export the database (`wrangler d1 export`) at the date of submission. Not done here: the study was asked not to touch the database.
3. **Gen-1 artifacts are preserved** in git (`76a1598`) and are still served publicly, e.g. `/data/entities-consolidated.json` returns 200 on the production worker. That is good for reproducibility. Note that the site no longer uses them.
4. **Some sources are LFS pointers only** in this checkout (75 files), for example `downloads/pdf/filestoprocess/Vol5_*.pdf`, `docs-out/article.pdf` and the OCR traineddata. Their content is on the LFS server, if anywhere. This was not verified.

## B. Missing model metadata

| Stage | What is missing |
|---|---|
| Gen-1 OCR | Which engine produced each file in `OCR/` and `OCR_clean/` (Tesseract, Cloud Vision or Document AI). DOCUMENTATION.md describes attempts, not the final choice per file. |
| Gen-1 Hebrew NER and LLM pass | Model actually used: code says `o4-mini` (`hebner_pipeline.py`), DOCUMENTATION.md says GPT-4. No run log. |
| Gen-1 English NER | spaCy `en_core_web_lg`: package version UNKNOWN. |
| Gen-1 consolidation and semantic edges | `gpt-4o` per code at the last commit; the model snapshot/date, the exact prompt at run time, token usage and seed are UNKNOWN. Edges are not reproducible. |
| Gen-1 testimony cutting | `o4-mini` / `gpt-4o` per code; which script produced which file is UNKNOWN. |
| Gen-1 cost | UNKNOWN (DOCUMENTATION.md gives estimates). |
| Gen-2, all model stages | Recorded: model id returned by the API, tier, tokens, cost and time (`meter.jsonl`), plus prompt version and per-file checksum. **Unrecorded:** the provider's model snapshot or weights, which change behind a model name. The model names (`gpt-6-luna`, `gpt-5.6-terra`) are the provider's labels; their training data and size are not public. |
| Gen-2 prompts | The prompt text lives in the scripts at commit `aed00d5`/`588acc6`. Output checksums tie each output to a prompt version, not to a git commit. |
| Extraction eval (task "kehilot two-pass") | An earlier test of two extraction designs on sample testimonies is mentioned in project history but has **no preserved output** in `pipeline/work/`. |

## C. Missing or incomplete historical data

- **Sessions absent from the turn base:**
  - English: 7, 8 (the opening speech was added separately into 006) and 116–118 (the Judgment, held as 115).
  - Hebrew: 7, 8, 115–118. The Judgment exists in English only (`verdict.md`).
- **Testimony sessions:** Eichmann's segments skip sessions 85 and 89. Whether those sessions held other business or his testimony was missed is **not verified**.
- **The two anonymous witnesses (A and B, session 69)** exist in the Hebrew volume only. The pipeline drops segments without an English counterpart, so they are **not in the gen-2 archive**.
- **Documents and exhibits:**
  - The archive records *references* to exhibits (T/…), not the exhibits themselves.
  - Exhibit numbering is not normalised (see T/37, case-studies.md §3).
- **Named historical events:** only 17 records. Extraction produced per-testimony events (2,658), but these are not merged across witnesses: "German entry into Hungary" exists as several separate events.
- **Audio:**
  - Mapping is tape-level only; there is no time code inside tapes.
  - 4 witnesses have no tape.
  - 39 witnesses are mapped by estimate only.
  - The transcription script exists but was not run.
- **Hebrew names:** 731 of 8,139 records have no Hebrew name. In D1 they hold an empty string in `names.label_he` (731 targets, 759 rows; checked 2026-12-21), so the database and the records agree.
- **Renana Kedar's material** (`downloads/renanacontent/`: 104 testimony texts, 101 protocol .docx, a session list) is in the repository since 2026-01-24. It is **not used by the gen-2 pipeline**; its use in gen 1 is UNKNOWN. It is a possible independent reference text for validation.

## D. Unverifiable or weakly verifiable claims

- **Context-dependent quotes.** 115 published facts and 24 events rest on a bare answer ("Yes.", "Correct."). Their meaning depends on the preceding question; the question is stored for facts but not for events.
- **Dates added by the model.** Some dates on events were supplied by the extraction model from context, not stated in the quoted turn (e.g. Yoel Brand, s56 t81). The data has no flag that separates a stated date from an inferred one.
- **Statements are not separated from facts.** The data has no field for stance or assertion type: testimony, defendant's claim, document read aloud, counsel's question. A historian will need this; it is currently not recoverable without reading.
- **No ground truth.** No gold-standard annotation of the trial exists in the repository. All accuracy figures are model judgments (see evidence-quality-analysis.md).

## E. Confounding factors in the old-vs-new comparison

1. **Everything changed at once:**
   - source preparation (OCR reading order → PDF text layer re-read in column order);
   - unit (file/line → speaker turn);
   - task (NER → claim extraction with quotes);
   - models (gpt-4o / o4-mini / spaCy / DictaBERT → gpt-6-luna / gpt-5.6-terra);
   - post-processing (deterministic grounding plus a model filter);
   - schema and ontology.

   The two generations alone cannot attribute any gain to "AI advances" as opposed to pipeline design. Separating them would need an ablation, i.e. re-running models, which this study was told not to do. **The paper should say so.**
2. **Pipeline improvements that need no model.**
   - The largest testimony-text gains (missing and foreign text in gen-1 files) come from deterministic re-reading of the PDF text layer and turn segmentation.
   - The quote-location guarantee comes from deterministic code (`build-graph.mjs`).
3. **Different units of count.**
   - Gen-1 "mentions" count sessions or OCR lines.
   - Gen-2 "mentions" count marked name occurrences in turns.
   - Gen-1 "edges" are mostly entity→session links (5,883 of 6,318).
   - Raw totals are not comparable without the breakdowns in `quantitative-comparison.csv`.
4. **Granularity inflation.**
   - Gen 2 creates finer records: "Treblinka entrance gate", "Hut No. 18 Majdanek", per-testimony generic groups.
   - 8,139 vs 1,209 overstates the growth in distinct historical entities. No de-duplicated count exists yet.
5. **The comparison baseline was itself edited.**
   - Gen-1 testimony files were hand-corrected in places (e.g. f7d6b92, Ka-Tzetnik).
   - The gen-1 graph was edited in December 2026 (f65e089, image paths only).
   - This study uses commit 76a1598 as the gen-1 baseline.
6. **Author overlap.** The same project built both generations, and gen-2's evaluation (EVAL-RESULTS.md) was written by the gen-2 pipeline's authors. One of its measures was biased in gen 2's favour (old-link passage search, case-studies.md §6). Independent validation is needed before claims of improvement.
7. **Time.** About 11 months separate the generations. The provider models changed over that span, and so did the developers' experience. The data cannot separate the two.
