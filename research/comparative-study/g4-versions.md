# G4.0, G4.1 and G4.2

Compiled 2026-12-22. All figures: `data/g4-versions.csv`, produced by `scripts/compare_g4_versions.py` from the archived copies (ARCHIVE.md). No model was run for G4.1 or G4.2.

## Names used for the versions

Two studies ran in parallel and named the versions differently. The names in the last column are the ones to use in the paper.

| In this folder | In the local research folder | Use |
|---|---|---|
| Gen 1 (G1b) | G3 | **G3**: the graph to November 2026 |
| Gen 2 (G2a–G2k) | G4.0 | **G4.0**: live 2026-12-06 to 2026-12-20 |
| not covered | G4.1 | **G4.1**: live 2026-12-20 to 2026-12-22 |
| not covered | – | **G4.2**: live since 2026-12-22 (worker version `419aefe4`) |

Everything else in this folder that says "gen 2" describes **G4.0**.

## What each version is

| | G4.0 | G4.1 | G4.2 |
|---|---|---|---|
| Database | `eichmann-trial-staging` | `eichmann-trial-g41` | `eichmann-trial-g42` |
| Made by | the pipeline | rules applied to the published G4.0 data | the pipeline, re-run from the preserved model outputs with the G4.1 and G4.2 rules |
| Records | 8,139 | 8,118 | 8,142 |
| Facts | 4,444 | 4,334 | 4,309 |
| Events | 2,658 | 2,658 | 2,658 |
| Quotes found exactly at the cited place | 7,102 of 7,102 | 6,992 of 6,992 | 6,967 of 6,967 |

The transcript (87,203 turns) is identical in all three.

## G4.1 (2026-12-20, PR #18)

- Every fact says who spoke the words.
- 110 facts held back: 41 denied in the next answer, 69 with a negation in the quote. These are what the rules flagged, not an error rate; some of the held facts are true.
- 399 groups of people no longer shown as places; 140 objects and 112 works no longer shown as documents.
- 21 duplicate records merged.

**Can the pipeline reproduce it?** Tested 2026-12-22 by running the merged code on the preserved G4.0 model outputs. It gave the same 4,334 facts, but 8,115 records instead of 8,118: the code ignored rank when comparing surnames, and merged three officers with others of the same surname (for example Obersturmfuehrer Mueller of Plaszow with Oberfuehrer Mueller). The published G4.1 data does not have this error. The code is corrected in G4.2.

## G4.2 (2026-12-22)

| Rule | Result | Limit |
|---|---|---|
| A person cannot be "led by" an organisation or place, or "authored by" a document: the two ends are turned round | 183 facts (`data/g42-changed-facts.csv`) | Corrects direction only. It does not test whether the person did lead or write |
| A fact linking a record to itself is held back | 25 facts | – |
| A numbered part of an exhibit, such as T/37(215), gets its own record | T/37 goes from 27 other names to 5; 24 new records (22 parts of T/37, one each of T/43 and T/47) | Only where the number is in the name the model gave |
| Every event says who spoke the words | 2,658 events; 200 are not in the witness's own words | Says who spoke, not whether it is true |
| An event is marked when its date is not all in the cited lines (three turns before to one after) | 332 of 1,288 dated events | **A label, not an error count.** Many of these dates are stated earlier in the testimony |

**For the paper:** the 183 backwards facts are a systematic error, and the model fact-check in G4.0 did not catch it: it marked 182 of them SUPPORTED and turned the other one the wrong way round. Its prompt asked for reversed relations to be flagged.

## Still open: needs a historian

- Predicates that overstate, e.g. MIGRATED_TO for a business trip.
- Facts whose quote is genuine but does not state the relation.
- Facts resting only on "Yes" or "Correct".
- Spelling variants kept apart (Ponar / Ponary).
- Held facts that are true.

## Corrections to earlier documents

1. **This folder: the Bahir date was not an error.** An earlier version said that "Arrival at Sobibor" (s65 t35) contradicts its quote. The event runs from 18 March, when the transport left, to 20 March, when it arrived. Both dates are in the testimony.
2. **This folder: the production database.** An earlier version, dated 2026-12-21, said production read `eichmann-trial-staging`. That was already out of date: G4.1 had gone live on 2026-12-20.
3. **`CHANGELOG-G4.1.md` in the local folder: the fact-check did stop publication.** It says the verdicts "did not stop publication". They did: `build-graph.mjs` drops NOT_STATED (2,223) and CONTRADICTED (91) and turns REVERSED (194) round. The figures it quotes are of claims that were withheld or turned, not published. **Correct this before citing it.**
4. **The same changelog and `files-vs-database.md`** say the raw model outputs are unavailable and that there is no token ledger. Both exist and are archived (ARCHIVE.md). `meter.jsonl` records 4,109 calls and US$5.53.

## The two folders

The local folder is on the owner's computer and could not be read from this environment. What is said about it here comes from the transcript of the session that wrote it. **Both folders are named `comparative-study`: do not copy one over the other.** Keep this one as `comparative-study-cloud` next to it.

## Validation workbook

It samples G4.0. `data/workbook-status.csv` compares its 83 entity, fact and event rows with the later versions: 1 fact is no longer published, 3 entities are shown under another type, 2 events have the new date label, and the other 77 are unchanged. If the paper reports on G4.1, draw the fact sample again from G4.1 before review.
