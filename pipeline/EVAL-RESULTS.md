# New pipeline vs production (theeichmanntrial.org)

Run date 2026-12-04. Production snapshot downloaded from the live site; it matches
`app/public/data` exactly. Nothing in `app/` was changed. OpenAI spend for the
whole run: **$4.41 of the $20 budget**.

Reproduce: `python3 pipeline/eval_prod.py`, `python3 pipeline/eval_graph.py`, then
`node --import ./pipeline/lib/openai-meter.mjs pipeline/judge.mjs`.

## 1. Testimony text (108 witnesses that have a production file)

Compared as 5-word shingles after normalisation, so only the words and their order count.

| | Production EN | Production HE | New EN / HE |
|---|---|---|---|
| Testimony missing more than 10% | 18 files | 91 files | 0 by construction (cut from the full sessions) |
| Testimony less than half there | 8 files | 17 files | — |
| File contains another witness's testimony (>2%) | 5 | 26 | 0 |
| Text found nowhere in the transcript | 0% | median 16.9% per file; 100 of 108 files over 10% | 0 |
| Question followed by another question (answer lost or misplaced) | 13 / 7,308 | 668 / 7,306 (9%) | EN 40 / 8,267, HE 21 / 8,245 |
| Turns with mirrored punctuation (`.text`, `]x[`) | — | 14,658 | 31 / 33,238 |
| Words, same 108 witnesses | 552k | 447k | 643k / 441k |

The worst English truncations, as production words / new words:
* Avner Less: 1.1k / 33.9k.
* Freudiger: 23% of the testimony.
* Yoel Brand: 29%.
* Fleischman: 30%.
* Wells: 38%.
* Benno Cohen: 40%.
* Musmanno: 42%.
* Ross: 46%.

The worst Hebrew files mostly hold other witnesses:
* Perla Mark: 77% of the file is Dworzecki and Henschel.
* Yacov Friedman: 73% is Auerbach and Berman.
* Gedalia Ben Zvi: 72% is Pachter and Gurfein.
* Mordechai Grynszpan: none of his own testimony.
* Vera Alexander, Tibor Ferencz and Aharon Choter Yishai: none of their own testimony.

Production's Hebrew also interleaves questions and answers out of order (Aharon Zilberman: 59% of the file is not in the transcript in that order).

New only:
* Adolf Eichmann's own testimony (sessions 75–107, both languages).
* Haim Behrendt.

## 2. Witnesses and sessions

* 108 of 108 production witnesses map to a new testimony.
* Sessions agree except for Zimerman and Gordon. Production says 61–62; the transcript has them in 62 only.
* Found and fixed during this eval: the Hebrew volume's in-camera witnesses A and B (session 69, anonymous, Hebrew only) had been assigned to Srebrnik and Teigman.
  * The new rule drops any segment that has no counterpart in the other language.
  * These were the only two such cases.

## 3. Graph

| | Production | New |
|---|---|---|
| Nodes / records | 1,209 (498 people, 298 places, 84 orgs, 10 events, plus sessions and dates) | 8,122 entities (1,614 people, 2,312 places, 2,257 orgs and units, 1,916 documents and exhibits, 23 families) |
| Links with a quote or transcript position | 0 of 6,318 | every fact (6,766) and event (2,658): exact quote plus session, turn and character range |
| Names marked in the reader | — | 16,701 EN, 7,944 HE |
| Entities named by 2+ / 3+ witnesses | — | 898 / 420 (basis of "mentioned together") |
| Timeline | trial calendar (121 sessions, 8 milestones) | 1,303 dated events from testimony; 22-entry timeline and 10 reading paths, each step linked to a turn |

Coverage of production's nodes in the new graph:

| Kind | Same id | Under another name | In testimony, no record | Not in testimony |
|---|---|---|---|---|
| People | 245 | 95 (mostly surname only) | 9 | 39 |
| Places | 256 | 11 | 12 | 19 |
| Orgs | 61 | 16 | 7 | — |
| Events | 0 | 5 | 5 | — |

The 5 events in testimony with no record are Kristallnacht, the two World Wars, the Moscow Declaration and Operation Reinhardt. Named historical events are not records in the new graph yet.

## 4. Precision: gpt-5.6-terra reads each claim against the passage it cites

| Sample | Supported | Partly (detail wrong) | Not supported | Contradicted |
|---|---|---|---|---|
| New facts (150) | 120 (80%) | 12 (8%) | 14 | 4 |
| New name marks (100) | 98 | — | 2 | — |
| New events (50) | 36 | 10 | 4 | — |
| Production links (100 of 435 non-structural) | 16 | 2 | 9 | 0 (73 have no testimony passage naming both ends) |

* Before the grounding pass, the new facts scored 114 / 150 supported, with 28 not supported or contradicted.
* The grounding pass is in `build-graph.mjs` and needs no model calls. It:
  * re-anchors short quotes such as "Yes." on the line that names the claim;
  * sets aside facts whose cited lines name neither end (184 of 6,950);
  * marks only the name, not the whole sentence.
* The remaining errors are of three kinds: a reversed direction (X ordered Y read as Y ordered X), a negation missed (an escape attempt that failed), and a fact drawn from the wider passage.
