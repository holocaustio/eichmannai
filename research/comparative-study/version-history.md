# Version history of the Eichmann Trial AI archive

Compiled 2026-12-21 from the git history of `holocaustio/eichmannai` (73 commits on `master`, 2025-12-25 to 2026-12-21; 17 pull requests), from the preserved artifacts, and from the gen-2 cost meter. Nothing was re-run.

**Conventions:**
- **Dates** are commit dates, unless marked as a timestamp inside the file.
- **Models:**
  - *recorded* means written by the run itself (an API response or an output field).
  - *in code* means named in the script at that commit. Code alone does not prove which model actually produced a given file.
- **UNKNOWN** means no preserved evidence.

## Summary matrix

| Version | Date | Model(s) | Prompt | Input | Output | Methodology |
|---|---|---|---|---|---|---|
| **G0 – sources** | 2025-12-25 → 2026-01-24 | OCR: Tesseract (heb/eng/deu/fra traineddata committed), Google Cloud Vision, Google Document AI Layout Parser (all *in code / DOCUMENTATION.md*; which one produced each OCR file is **UNKNOWN**) | n/a | Hebrew protocol PDFs (Israel State Archives / Yad Vashem); Nizkor English transcripts (Wayback Machine); archive.org djvu text; Renana Kedar's material (added 2026-01-24) | `downloads/pdf/OCR`, `OCR_clean`, `downloads/nizkor-transcripts` (138 files), `downloads/renanacontent` (207 files) | Scraping plus OCR. Column-order problems in the Hebrew OCR are documented in DOCUMENTATION.md. |
| **G1a – Hebrew co-occurrence graphs** | files stamped 2025-12-26 → 2025-12-29; committed 7f1b688 (12-27), afb777e and 1e3f13e (12-29) | DictaBERT NER `dicta-il/dictabert-ner` plus OpenAI consolidation (*in code*: `hebner_pipeline.py` MODEL_OPENAI = `o4-mini`; DOCUMENTATION.md says GPT-4). Recorded: **UNKNOWN** | In code only; not versioned | 1–28 Hebrew OCR files (e.g. `Vol2_p6575.txt`, `test-file.txt`, `OCR_clean`) | `eichmann-entities/entities.json` (677 nodes / 9,206 edges), `entities-python.json` (545 / 45,920), `app/public/data/entity-graph.json` (134 / 908), `entity-graph-v2.json` (95 / 356), `app/public/data/entities.json` (95 / 432, stamp 2025-12-29T13:41) | Local NER, then LLM clean-up. Edges are co-occurrence in a passage, weighted by count. Nodes keep file and line ranges (`sources`). |
| **G1b – English graph, final gen 1** | consolidated file first committed 1e3f13e 2025-12-29; grown to 1,195 nodes / 5,864 edges by abd1e9f 2025-12-31; semantic edges added by 29e8595 2026-01-01; last content change 76a1598 2026-01-24 | NER: spaCy `en_core_web_lg` (*in code*: `extract_nizkor.py`). Consolidation: `gpt-4o`, temperature 0.1 (*in code*: `consolidate_entities.py`; file metadata `source: "consolidate_entities.py (OpenAI)"`). Semantic edges: `gpt-4o`, temperature 0.2 (*in code*: `add_semantic_edges.py`). Recorded: **UNKNOWN** | Quoted in DOCUMENTATION.md ("You are an expert historian specializing on the Holocaust… Only include relationships you are CERTAIN about"); no version id | Nizkor English sessions | `app/public/data/entities-consolidated.json`: 1,209 nodes / 6,318 edges (435 semantic) | NER per session, then LLM de-duplication. Edges entity→session (MENTIONED_IN). Semantic edges were generated **from the entity list and the model's background knowledge, not from transcript passages**. No edge carries a quote or position. |
| **G1c – testimony files** | _index.json stamp 2025-12-29T20:55; edits until f7d6b92 2026-01-21 | Testimony cutting: `o4-mini` / `gpt-4o` (*in code*: `extract_testimony.py`, `extract_pdf_testimony.py`). Excerpts: `gpt-5-nano-2025-08-07` (*in code*: `generate_excerpts.py`). Recorded: **UNKNOWN** | In code only | Hebrew OCR plus Nizkor | `app/public/data/testimonies/{en,he}` (108 EN, 109 HE files), `_index.json` (99 extracted, 9 failed) | Witness-name search in volume text, then LLM-assisted cutting. Some files were hand-edited (f7d6b92, Ka-Tzetnik). |
| **G1d – presentation** | 2025-12-29 → 2026-01-24 | `gpt-5-nano-2025-08-07` for site assistant/excerpts (*in code*) | — | G1b, G1c | Next.js site on Vercel | Graph explorer and witness pages. Trial calendar `timeline.json` (121 sessions, 8 milestones). |
| — gap — | 2026-01-24 → 2026-11-22 | — | — | — | — | No commits (Dependabot PRs only). |
| **Hosting move** | 3e16d95 2026-11-22, 5ab4022 2026-11-23 | none | — | — | Cloudflare Workers (OpenNext) | Data unchanged. |
| **G2a – transcript base** | db4fdce, 2b0a5ac 2026-12-04 | none for reading order and turn segmentation (`he_pdf_extract.py`, `turns.py` are deterministic) | — | Hebrew protocol PDFs (text layer re-read with column order), Nizkor EN | `pipeline/work/sessions/` 231 files: EN 116 sessions / 44,151 turns, HE 115 / 43,052 | Every session split into speaker turns with a stable index. |
| **G2b – testimony boundaries** | 2026-12-04 (meter 21:37–22:38Z) | **Recorded:** `gpt-6-luna` (436 calls) with escalation to `gpt-5.6-terra` (28 calls, flex tier) | `eichmann-boundaries-v2` | G2a turns plus deterministic markers ("I call…", oath) | `pipeline/work/boundaries/`, `testimonies[].segments` (decidedBy recorded per segment) | Model proposes start and end turns. Deterministic gates check them. Segments without a counterpart in the other language are dropped. |
| **G2c – EN/HE alignment** | 2b0a5ac 2026-12-04 | none (`align.py`) | — | G2a | aligned rows (31,755 of 34,413 rows have both languages) | Deterministic turn alignment. |
| **G2d – extraction** | 2026-12-04 21:53–22:48Z | **Recorded:** `gpt-6-luna`, effort none, 1,095 calls. Every output file has `model` and `promptVersion` | `eichmann-extract-v2`; schema `config/trial-extraction.schema.v1.json`; ontology `trial-ontology.v1.json` | One witness testimony at a time, in passages | `pipeline/work/extract/*.json` (110): 19,253 mentions, 6,950 claims, 2,675 events | Claims must cite a quote. Each quote is located in the transcript (session, turn, character range). |
| **G2e – entity resolution** | 22:41–22:52Z | **Recorded:** `text-embedding-3-small` (15 calls) to find candidates, `gpt-6-luna` (763 calls) to decide | in code | G2d mentions | `pipeline/work/resolve/` (candidates, decisions); `resolvedBy` on each record | Embeddings propose candidate pairs; the model decides each merge; the decision is stored on the record. |
| **G2f – graph build and grounding** | 10b92db, 588acc6 2026-12-04 | none (`build-graph.mjs`) | — | G2d + G2e | records, testimonies | Deterministic grounding: re-anchors short quotes and sets aside claims whose cited lines name neither end. |
| **G2g – model fact-check** | aed00d5; meter 23:11–23:16Z | **Recorded:** `gpt-6-luna` effort medium, 895 calls | `eichmann-factcheck-v3` | each claim plus its passage | `factcheck.json`, `factcheck-judged.json`, `graph-set-aside.json` (2,412 withheld) | SUPPORTED claims are kept, REVERSED ones turned round, NOT_STATED and CONTRADICTED ones withheld. **4,444 facts published.** |
| **G2h – Hebrew names** | aed00d5; 23:14–23:15Z | **Recorded:** `gpt-6-luna`, 226 calls | `eichmann-hebrew-v1` | EN line with the marked name, plus the aligned HE line | `hebrew-spellings.json`; 7,408 of 8,139 records have `nameHe` | The model copies the Hebrew spelling from the aligned line; a spelling is kept only if it appears in that line exactly. |
| **G2i – reading paths** | 22:53–23:25Z | **Recorded:** `gpt-6-luna`, effort high, 4 calls | `eichmann-paths-v1` | record summaries | `reading-paths.json` (9 paths, 22 timeline entries) | Unknown ids are rejected. |
| **G2j – automated evaluation** | 588acc6; 22:54–22:57Z | **Recorded:** `gpt-5.6-terra`, flex, 647 calls | `eichmann-judge-v1` | 400 sampled items | `judge/results.json`, `EVAL-RESULTS.md` | Model-as-judge (not ground truth) plus deterministic text comparison (`eval_prod.py`, `eval_graph.py`). |
| **G2k – database and site** | 17b12cd 2026-12-04 → 321f48e 2026-12-06; D1 created 2026-12-04T23:18Z; manifest builtAt 2026-12-04T23:24Z | — | — | G2f–G2i | D1 `eichmann-trial-staging` (serves staging AND production); site PRs #13–#17 | Full-text search (trigram FTS5), readers and MCP. |
| **G2l – audio index** | d51a629 … 0283e95 2026-12-16 | none for matching (YouTube Data API metadata plus deterministic text matching). Transcriber script written but **not run** on the archive | — | 754 Israel State Archives YouTube items | `datawork/isa-audio/`, `app/public/data/session-audio.json` | Tape → session → witness mapping, labelled named / text / estimated. |
| **G4.1** | live 2026-12-20; PR #18 merged 2026-12-22 | none | — | G4.0 published data | D1 `eichmann-trial-g41` | Deterministic corrections. See g4-versions.md. |
| **G4.2** | 2026-12-22, staging only | none | — | preserved G4.0 model outputs | D1 `eichmann-trial-g42` | Pipeline re-run with added deterministic rules. See g4-versions.md. |

Total recorded gen-2 model spend: **US$5.53** across 4,109 calls (`data/gen2-model-calls.csv`). Gen-1 spend is UNKNOWN; DOCUMENTATION.md gives estimates only.

## Growth of the gen-1 graph file

`app/public/data/entities-consolidated.json` (`data/gen1-file-history.csv`):

| Commit | Date | Nodes | Edges | Note |
|---|---|---|---|---|
| 1e3f13e | 2025-12-29 | 203 | 2,076 | first version |
| 582f04a | 2025-12-29 | 331 | 2,128 | |
| c0ce337 | 2025-12-30 | 279 | 227 | rebuilt |
| a422349 | 2025-12-30 | 279 | 2,766 | |
| abd1e9f | 2025-12-31 | 1,195 | 5,864 | English (Nizkor/spaCy) graph merged in |
| 29e8595 | 2026-01-01 | 1,195 | 6,299 | +435 GPT-4o semantic edges (DOCUMENTATION.md reports 435) |
| d702415 | 2026-01-21 | 1,207 | 6,318 | commit message: node/edge totals and session dates updated |
| **76a1598** | **2026-01-24** | **1,209** | **6,318** | **commit message: new anonymous witnesses; last gen-1 content; baseline for this study** |
| f65e089 | 2026-12-09 | 1,209 | 6,318 | three witness image paths only (gen-2 era fix) |

## What changed between gen 1 and gen 2

1. **Transcript unit.**
   - Gen 1 worked on files and line ranges of OCR text, or on whole Nizkor sessions.
   - Gen 2 works on numbered speaker turns in both languages, with character offsets.
2. **Segmentation.**
   - Gen 1 cut testimonies by witness-name search; 9 of 108 Hebrew testimonies failed (`_index.json`).
   - Gen 2 decides start and end turns with a model, checks them with deterministic gates, and records `decidedBy` per segment.
3. **Extraction scope.**
   - Gen 1 extracted named entities per session (NER), then cleaned them up with an LLM.
   - Gen 2 extracts typed claims (subject, predicate, object) and events from each testimony, each with a quote.
4. **Relationships.**
   - Gen 1: co-occurrence plus 435 edges generated from model knowledge.
   - Gen 2: 49 predicates. Every published fact has a quote, a session, a turn and character offsets.
5. **Entity resolution.**
   - Gen 1: one LLM pass over name lists.
   - Gen 2: embedding candidates plus a model decision per pair, with the decision text stored (`resolvedBy`).
6. **Evidence grounding.**
   - Absent in gen 1, except node-level file and line ranges in the early Hebrew pass (G1a).
   - Introduced in gen 2 (G2d), with deterministic re-anchoring (G2f) and a model filter (G2g).
7. **Provenance of model use.**
   - Gen 1: no run log; models are known only from code and narrative.
   - Gen 2: every call is metered with the model id the API returned, and outputs carry `model` and `promptVersion`.
8. **Confounds:**
   - Models, prompts, schema, transcript preparation, segmentation and post-processing all changed at once.
   - The two generations cannot attribute gains to the model alone (see research-gaps.md).

## Pull requests

| PR | Merged | Content |
|---|---|---|
| #1–#12 | — | Dependabot dependency bumps (#5–#7, #9–#12 still open) |
| #13 | 2026-12-09 | Design round 2 |
| #14 | 2026-12-09 | ChatGPT plugin, privacy and terms |
| #15 | 2026-12-16 | Session videos from the partner YouTube channel |
| #16 | 2026-12-16 | Courtroom audio: archive index, audio player, transcriber |
| #17 | 2026-12-17 | SEO, share images |
| #18 | 2026-12-22 | G4.1 data corrections (live since 2026-12-20) |

The gen-2 pipeline commits (db4fdce → 321f48e, 2026-12-04/06) went to `master` directly. They were not reviewed as a pull request.
