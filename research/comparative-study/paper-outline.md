# Paper outline (proposal only – not the paper)

This is a skeleton for the paper with Renana Kedar. It lists the questions, testable hypotheses, and the findings the evidence in this folder supports right now. Every figure comes from a file in this folder, and the file is named next to it. Where a finding depends on human validation that has not happened yet, it is marked **PENDING VALIDATION**.

Working title (placeholder): *From model memory to cited testimony: two generations of an AI-built archive of the Eichmann trial*

---

## 1. Research questions

- **RQ1 – Provenance.** How did the share of archive claims that can be traced to a specific passage of the trial record change between the two generations?
- **RQ2 – Model vs. pipeline.** Which differences come from a change of model, and which come from a change of pipeline design (deterministic grounding, turn segmentation, text re-reading, alignment)?
- **RQ3 – More vs. more accurate.** Does the larger gen-2 archive (8,139 records, 4,444 facts) contain more *correct* information, or mainly more information? What is the precision of each generation, as judged by a historian?
- **RQ4 – New questions.** Which historical questions can the gen-2 archive answer that gen 1 could not answer at all? Examples: cross-witness entities, dated sequences, the defendant's own testimony, Hebrew–English alignment.
- **RQ5 – Error classes.** What kinds of error does each generation make? Which of them only a historian can detect?
- **RQ6 – Preservation and reproducibility.** Can an AI-built archive of a trial record be audited after the fact? What has to be kept for that to be possible?

## 2. Hypotheses (to test, not yet confirmed)

| # | Hypothesis | Test | Status |
|---|---|---|---|
| H1 | Gen-2 claims are traceable to source text; gen-1 relationships are not | Deterministic check: does `text[a:b] == q` at the cited session and turn? Gen-1 provenance fields | **Supported, deterministic** (D grounding rows; `data/grounding-summary.json`) |
| H2 | Most gain in testimony completeness comes from pipeline changes, not model changes | Compare text losses with where they arose (OCR, file splitting, contamination) | Supported descriptively (`version-history.md`, `case-studies.md` §8); not an experiment |
| H3 | Precision of gen-2 facts, by human judgment, is at least 80% | Renana's workbook, fact strata; aim for n ≥ 200 | **PENDING VALIDATION.** The model judge gives 120/150 = 80% (Wilson 73–86%), and the judge is not ground truth |
| H4 | Gen-1 semantic relationships are mostly historically plausible but unsourced | Co-occurrence in the transcript (deterministic) plus historian review of the 10 workbook edges | Co-occurrence: 282 strict / 100 lenient / 53 none, out of 435. Plausibility: **PENDING VALIDATION** |
| H5 | Gen-2 entity resolution both over-merges and under-merges | Duplicate analysis plus workbook merge strata | Shown by examples (21 split groups; T/37 with 27 labels); rates **PENDING VALIDATION** |
| H6 | Grounding a quote does not prove a claim is correct | Cases where the quote is exact but the claim is wrong (reversed direction, date supplied by the model, document read aloud) | Shown by examples (`case-studies.md` §5, §9) |

## 3. Proposed structure

1. **Introduction.** The Eichmann trial record as a source. Why AI-built archives of testimony need audit.
2. **Related work.** Placeholder; not researched here. Topics: digital Holocaust archives, LLM information extraction, knowledge-graph provenance, evaluating models against human judgment.
3. **The corpus.** 121 sessions; EN 44,151 turns and HE 43,052 turns; 110 witnesses; Israel State Archives audio (428 tapes, 417 placed in sessions).
4. **The two generations** (`version-history.md`).
   - Gen 1: OCR, then per-file model extraction, then consolidation, then semantic edges generated from model knowledge. Models are named in the code; none were logged at run time.
   - Gen 2: turn segmentation; extraction with quote and offsets; deterministic grounding; model fact-check; resolution; Hebrew alignment. Every model call is metered (4,109 calls).
   - State plainly which component changed between the generations.
5. **Method** (`README.md` Methodology; `evidence-quality-analysis.md`).
   - Three tiers of evidence: deterministic checks, model judgments, human validation.
   - Reproducible scripts; a stratified sample (seed 20261221).
6. **Results**
   - 6.1 Scale and composition (A rows).
   - 6.2 Relationships and provenance (B and D rows; the claim funnel 6,950 → 6,766 → 4,444).
   - 6.3 Testimony completeness and alignment (C rows).
   - 6.4 Discoverability: new kinds of question (E rows; 912 entities named by 2+ witnesses).
   - 6.5 Human-validated precision: **PENDING VALIDATION**.
7. **Case studies.** Choose 4–6 of the 10 in `case-studies.md`. Suggested:
   - Sobibor (absent in gen 1)
   - The defendant's testimony
   - Hungary, 19 March 1944
   - T/37 over-merge
   - Gen-1 edge provenance
   - Hebrew contamination
8. **Error taxonomy.** Gen-1 errors and gen-2 errors side by side (`evidence-quality-analysis.md` error-pattern table).
9. **Discussion.** Model vs. pipeline; more vs. more accurate; what "grounded" does and does not guarantee; the historian's role.
10. **Preservation and reproducibility** (`research-gaps.md`). Intermediate outputs were outside version control until archived on 2026-12-22 (`ARCHIVE.md`). Gen-1 run metadata is missing.
11. **Limitations** (below).
12. **Conclusion.** Write only after validation.

## 4. Findings the current evidence supports

Each finding states its evidence type: **[det]** deterministic or counted, **[model]** a model judgment, **[obs]** a documented example.

**Provenance**
1. **[det]** No gen-1 edge carries a source passage: 0 of 6,318. The earlier gen-1 file `entities.json` kept file and line sources (95 of 95 nodes), but consolidation dropped them (0 of 1,209).
2. **[det]** All 4,444 published gen-2 facts and all 2,658 events carry a quote that matches the source exactly at the cited session, turn and character offsets.

**Gen-1 semantic relationships**
3. **[det]** The 435 gen-1 semantic relationships were generated by a model from its own knowledge (`add_semantic_edges.py`), not extracted from text.
4. **[det]** Of those 435, 282 name both ends in the same or an adjacent transcript turn, 100 match only by surname or loosely, and 53 have no such passage.
5. **[det]** The earlier metric "73 of 100 gen-1 links have no passage" (EVAL-RESULTS.md) is biased by how it was measured, and should not be cited.

**Testimony text**
6. **[det]** Gen-1 testimony text has large losses and contamination: 9 of 108 Hebrew extractions failed; 91 of 108 Hebrew files are missing more than 10% of the testimony; one Hebrew file is 76.9% another witness's text. Gen 2 repairs this mainly by deterministic re-reading of the source.

**Scale and new coverage**
7. **[det]** Gen 2 is larger:
   - 8,139 records against 890 entity nodes
   - 49 predicate types against 12
   - It adds the defendant's testimony: 28.6% of facts and 20.0% of events.
   - It adds Hebrew–English alignment: 31,755 of 34,413 rows aligned.
   - Size is not accuracy (RQ3).

**Model judgments**
8. **[model]** On 150 gen-2 facts, the model judge rated:
   - 120 supported (80%; Wilson 73–86%)
   - 12 partly supported
   - 14 not supported
   - 4 contradicted

   This is an estimate only, not ground truth.
9. **[model]** The fact-check stage set aside 2,412 claims, mostly as NOT_STATED (2,223).

**Documented gen-2 errors**
10. **[obs]** Documented error classes in gen 2:
    - 21 split-entity groups
    - Over-merged records (T/37)
    - Wrong entity types
    - Reversed claims (183 found by rule; the model fact-check had marked 182 of them SUPPORTED; `g4-versions.md`)
    - Dates supplied by the model
    - 25 self-loop facts
    - Documents read in court attributed to the testifying witness
    - Weak quotes: 115 facts whose quote is a bare yes/no answer

**Preservation**
11. **[obs]** Gen-1 data files are still publicly served. Gen-2 intermediate outputs (`pipeline/work/`, about 400 MB) are outside version control; archived 2026-12-22 (`ARCHIVE.md`).

## 5. What is needed before the paper can claim more

- Renana completes `renana-validation-workbook.csv` (119 rows) with the model columns hidden.
- A second reviewer double-codes 30 items, for Cohen's κ.
- The fact stratum is extended to at least 200 items, for a usable precision interval.
- Recall: there is no gold standard. A small hand-annotated set of sessions would be needed to estimate what each generation missed.
- Gen-1 run metadata (which model actually ran, and when) can't be recovered from the repository. Only the code's defaults are known. Ask whoever ran gen 1 whether any logs exist.
- Redraw the fact sample from the version the paper reports on (`data/workbook-status.csv`).

## 6. Limitations

- **Two generations, many confounders.** Model, prompts, segmentation, OCR inputs and resolution logic all changed at once, so no single difference can be attributed to the model alone.
- **Gen-1 models.** Which models gen 1 used is known only from the code's defaults (o4-mini, gpt-4o, gpt-4o-mini and others). The models were never logged, so the paper must say "named in code", not "used".
- **Model judges.** The model judge and fact-checker belong to the same model family as the extractor, so their errors may be correlated with its errors.
- **No recall measure.** Precision can be estimated from the workbook; recall cannot.
- **Which version.** Figures here describe G4.0. The live site is G4.2 (`g4-versions.md`). Choose one baseline for the paper and keep the others as comparisons; every version is archived.
- **Single annotator.** Until double-coding is done, there is one expert annotator.
- **Language.** The Hebrew analysis relies on alignment with English turns. Hebrew-only phenomena are under-examined.
