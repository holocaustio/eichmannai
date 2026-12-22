# Evidence quality analysis

This document separates three kinds of evidence. They must not be mixed in the paper:

| Kind | What it can show | Where |
|---|---|---|
| **Deterministic checks** (string matching, counts; reproducible, no model) | That a quote exists where it is cited; coverage; duplicates; text overlap | `scripts/analyze.py`, `pipeline/eval_prod.py`, `pipeline/eval_graph.py` |
| **Model judgments** (an LLM reads a claim against a passage) | A scalable *estimate* of support. Not ground truth: the judge can err, and shares biases with the extractor | `pipeline/work/judge/`, `pipeline/work/factcheck*.json`, EVAL-RESULTS.md §4 |
| **Human historical validation** | Correctness, context, attribution, translation, ambiguity | **Not yet done.** `renana-validation-workbook.csv` is prepared for it |

## 1. Deterministic results (re-run 2026-12-21)

**Quote location:**
- All **4,444** published facts and **2,658** events carry a quote, a session, a turn and character offsets.
- In every one, `turn.text[a:b] == quote`.
- That is partly by construction (the pipeline locates quotes and sets aside those it cannot place), so this proves *traceability*, not truth.

**Weak quotes:**
- 203 fact quotes and 48 event quotes are 12 characters or fewer.
- 115 fact quotes and 24 event quotes are bare answers ("Yes.", "Correct.").
- Facts keep the preceding question (4,443 of 4,444); events do not.
- These are the claims most dependent on context.

**Self-loops:** 25 published facts have the same subject and object (e.g. "Adolf Eichmann POSSIBLY_SAME_AS Adolf Eichmann", s15 t206).

**Duplicates:**
- 21 groups where one entity is split into numbered records (Hitler, Himmler, Einsatzgruppen…).
- 85 generic group names kept per testimony by design.
- 58 surname-only person records whose surname matches a full-name record. This is an upper bound on possible unresolved duplicates.

**Gen-1 testimony text** (EVAL-RESULTS.md §1, deterministic 5-word shingles):
- 18 EN and 91 HE files miss more than 10% of the testimony.
- 5 EN and 26 HE files contain more than 2% of another witness's testimony.
- In the HE files, a median of 16.9% of the text is found nowhere in the transcript.

**Gen-1 semantic edges:**
- 282 of 435 have both ends named in the same or an adjacent transcript turn; 53 have no such turn. This was re-measured here.
- The EVAL-RESULTS figure "73 of 100 with no passage" is **biased**, because it required both ends to be gen-2 records (case-studies.md §6).
- No gen-1 edge carries provenance.

## 2. Existing model judgments (2026-12-04)

**Judge:** `gpt-5.6-terra`, prompt `eichmann-judge-v1`, 647 calls. Items in `judge/items.json`, verdicts in `judge/results.json`.

| Sample | n | Supported | Partly | Not supported | Contradicted / no passage |
|---|---|---|---|---|---|
| Gen-2 facts | 150 | 120 | 12 | 14 | 4 contradicted |
| Gen-2 facts, *before* the grounding pass | 150 | 114 | — | 28 not supported or contradicted | |
| Gen-2 name marks | 100 | 98 | — | 2 | |
| Gen-2 events | 50 | 36 | 10 | 4 | |
| Gen-1 semantic links | 100 | 16 | 2 | 9 | 73 "no passage" (biased, see above) |

**Fact-check filter:** `gpt-6-luna`, prompt `eichmann-factcheck-v3`, 895 calls. It read each of the 6,766 grounded facts:
- 4,247 SUPPORTED
- 2,226 NOT_STATED
- 194 REVERSED
- 89 CONTRADICTED

After it ran, 4,444 facts were published and 2,412 claims withheld (`graph-set-aside.json`).

**Limits of this evidence:**
1. **The 80% precision figure was measured before the fact-check filter.** The 4,444 published facts have **no** independent evaluation yet, by model or human.
2. **Extractor and fact-checker are the same model family** (`gpt-6-luna`). Their errors may be correlated.
3. **Sample sizes are small** (50–150). With n = 150 and 80% observed, a 95% Wilson interval is roughly 73%–86%.
4. **Recall was not measured.** Nothing estimates how many facts stated in the testimony were *not* extracted. The fact-check removed a third of extracted claims as NOT_STATED, which suggests the extractor over-reaches; it says nothing about what it missed.
5. **No judgment covers historical truth.** The judge was asked whether a passage supports a claim, not whether the claim is historically correct.

## 3. Error patterns observed in this audit

From reading records, not from a sample. See case-studies.md for references.

| Pattern | Example | Where it comes from |
|---|---|---|
| Reversed direction | "Mueller LED_BY Department IV" (s75 t323); 183 such facts, found by rule (g4-versions.md) | extraction; fact-check missed it |
| Date supplied for an event without being in the cited lines | 332 of 1,288 dated events; a rule-based label, not an error count (g4-versions.md) | extraction (events) |
| Date supplied from context | Yoel Brand, 19 March 1944 (s56 t81), not in the turn | extraction |
| Attribution of read documents to the witness | Steger affidavit read during Eichmann's testimony (s88 t122) | segmentation: a testimony includes documents read into it |
| Over-merge in resolution | `doc-t-37`: 27 labels incl. "Certificate T/37(215)", "Booklet T/37 (a)" | resolution (model) |
| Under-merge in resolution | `person-heinrich-himmler` vs `-2` | resolution (model) |
| Mis-typed entity | `place-orthodox-jews` | extraction |
| Weak evidence relevance | "Dov Freiberg WITNESSED Sobibor": "I stood amongst the men." (s64 t373) | extraction plus quote re-anchoring |
| Defendant's statements stored as facts | 1,269 of 4,444 facts (28.6%) come from Eichmann's testimony | data model: no `assertedBy` / stance field |

## 4. Proposed human validation

**Instrument:** `renana-validation-workbook.csv`, 119 items. Seed 20261221; rebuild with `python3 scripts/workbook.py`.

**Strata:**
- Entities: 15 people, 10 places, 10 organisations, 8 documents, 5 named events
- 25 facts, by the extractor's confidence: 15 HIGH, 6 MEDIUM, 4 LOW
- 10 dated events
- 10 Hebrew name marks (translation)
- 8 testimony boundaries
- 10 gen-1 semantic edges
- 8 model merges in resolution

**Each row gives the reviewer:**
- the claim
- the quote
- the full English turn and the aligned Hebrew turn
- session and turn numbers
- a link that opens the exact line in the reader
- the stored automated verdicts, labelled by origin (`deterministic`, or `model:<name>`)

**Reviewer columns (prefix `R_`):**
- correct (Y / N / Partly / Cannot tell)
- evidence relevant
- context preserved
- attribution correct
- translation correct
- historically ambiguous
- confidence 1–5
- notes

**Procedure:**
1. The reviewer reads the cited line in the reader, both languages, and at least one turn before and after.
2. The reviewer fills the `R_` columns *without* reading the `auto_` columns first. Hide them in the spreadsheet before starting.
3. A second reviewer, if available, takes 30 items at random to measure agreement (Cohen's κ).
4. Analysis:
   - human vs model agreement, per stratum;
   - precision per stratum with Wilson intervals;
   - error taxonomy using the patterns in §3 plus any new ones.

**Before publication, scale the facts stratum to ≥ 200 items.** That gives about ±5 points precision on the published facts. It is cheap, because the reader link removes look-up time.

**Recall (optional, harder):** pick 3 testimonies of different length and type (survivor, expert, the defendant). Have the historian list what they would expect a researcher to find, then check what the graph holds.
