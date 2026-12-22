# Case studies: a searchable transcript vs. an evidence-grounded knowledge graph

**How the examples were made:**
- Every example below was pulled from the preserved data by `scripts/case_studies.py`. Its raw output is in `data/case-studies-data.json`.
- No model was run for this document. Quotes are copied from the records, and each was re-checked against the transcript turn it cites. All 4,444 fact quotes and 2,658 event quotes are found exactly at their cited character offsets (`scripts/analyze.py`).
- That check proves the quote is where the record says it is. **It does not prove the claim is historically correct.** Every claim marked ⚑ needs a historian.

**How to read the references:**
- *s* = session, *t* = turn index in the English (Nizkor) transcript.
- Each reference opens in the reader at `https://theeichmanntrial.org/t/<witness>#s<s>-t<t>-en`. The aligned Hebrew line sits next to it.

---

## 1. One place, nine independent testimonies: Sobibor

**Question:** which witnesses spoke about Sobibor, and what did each say?

**Gen 1:** the final gen-1 graph (`entities-consolidated.json`, commit 76a1598) has **no Sobibor node**. It has nodes for Treblinka, Belzec, Chelmno, Majdanek and Auschwitz-Birkenau. A gen-1 user could only full-text search the session files.

**Gen 2:** record `place-sobibor` (Hebrew name סוביבור, subtype CAMP) lists 9 witnesses and 24 mentions. The first quote per witness:

| Witness | Session/turn | Quote |
|---|---|---|
| Ada Lichtman | s20 t499 | "in the Sobibor Camp." |
| Yitzhak Zuckerman | s25 t460 | "in Treblinka, in Sobibor, and in Janoska" |
| Josef Melkmann-Michman | s34 t194 | "She was sent off immediately on the transport to Sobibor." |
| Ernst Abeles | s49 t253 | "Opole, Sobibor." |
| Dov Freiberg | s64 t366 | "the train arrived at the concentration camp of Sobibor" |
| Yacov Biskowitz | s65 t180 | "to the Sobibor camp" |
| Moshe Bahir | s65 t35 | "I reached Sobibor on 20 March 1942" |
| David Wdowinsky | s67 t322 | "escaped from Sobibor" |
| Adolf Eichmann | s93 t267 | "They were sent to Sobibor." |

The record also links 31 events (dated and undated) to Sobibor, from 5 witnesses. Among them:
- Freiberg, imprisoned "from May 1942 until October 1943, 14 October" (s64 t565).
- Bahir, "Until 14 October 1943, the day of the revolt" (s65 t71).

Two witnesses date the revolt independently, in consecutive sessions.

⚑ **Errors visible in this record:**
- *Corrected 2026-12-22:* an earlier version listed Bahir's "Arrival at Sobibor" date as an error. It is not: the event runs from 18 March (departure) to 20 March 1942 (arrival), and he states both.
- **A witness date that needs checking.** The date he gives should be checked against the historiography of when the camp opened.
- **A weak quote behind a fact.** The fact "Dov Freiberg WITNESSED Sobibor" rests on "I stood amongst the men." (s64 t373). The quote is genuine, but on its own it is weak evidence for the claim.

## 2. The defendant's own testimony

**Gen 1:** has no testimony file for Adolf Eichmann (`app/public/data/testimonies/en/Adolf_Eichmann.md` does not exist). He appears as node `person_775` with sessions listed and "mentions: 52". That number equals the count of sessions it lists: it is a session count, not a count of passages.

**Gen 2:**
- **Coverage.** His testimony covers 31 sessions (75–107; sessions 85 and 89 are not in his segments) and 9,924 aligned rows (EN 9,529, HE 9,150).
- **Content.** From it come 1,269 published facts and 531 events. The top predicates are MENTIONED_IN 195, AUTHORED_BY 160, WORKED_AT 126 and ORDERED 82.
- **Cross-reference.** 44 witnesses name him (the record lists them).

Examples of what this makes queryable, from his testimony:
- "I was a sales official for the Austrian Vacuum Oil Company" (s75 t258), recorded as Eichmann WORKED_AT Austrian Vacuum Oil Company.
- "Streckenbach, the personnel chief of the Head Office for Reich Security" (s75 t253).
- "directed such a Central Office for Relocation in Litzmannstadt (Lodz)" (s76 t18), about Krumey.

⚑ **Errors in the same set:**
- **A reversed claim.** The fact is stored as "Mueller LED_BY Department IV" (s75 t323, "Department Chief SS Gruppenfuehrer Mueller"). The intended reading is Department IV LED_BY Mueller.
- **The fact-check missed it.** The model fact-check exists to turn such claims round (194 REVERSED), and it did not catch this one.
- **A rule for reading the defendant's facts.** Facts drawn from the defendant's testimony are his statements. They are not established facts, and the data does not yet separate the two (see research-gaps.md).

## 3. An exhibit referred to by several witnesses: T/37, and an over-merge

Record `doc-t-37` is named by 7 witnesses:
- Eichmann 22 mentions, Avner Less 7.
- Bedrich Steiner, Avraham Gordon, Moshe Rosenberg, Arieh Breslauer and Raya Cagan, 1 each.

The quotes:
- Less (s10 t25): "the first carton T/37 (first part)", "the second carton T/37 (second part)".
- Steiner (s50 t360): "It received No. T/37(271)."
- A. Gordon (s54 t164): "has already been marked T/37(7)".
- M. Rosenberg (s60 t57): "The certificate was given the number T/37(215)."
- Breslauer (s61 t112): "T/37(216)."
- Cagan (s70 t51): "was given the reference number T/37(306)."

**What this shows:**
- *For discoverability:* gen 2 links exhibit references across testimonies; gen 1 had no document type at all.
- *For accuracy:* resolution merged **27 different labels** into one record, among them T/37(5), T/37(106), "Communication from Himmler, T/37(134)", "Certificate T/37(215)" and "Booklet T/37 (a)". Its summaries describe cartons of tapes, a booklet and a certificate.

⚑ Whether these are parts of one exhibit series or distinct items is a question for the historian (workbook stratum `resolution:model-merge`). As stored, a count such as "7 witnesses refer to T/37" should not be read as 7 witnesses referring to the same document.

## 4. Witnesses who appear in other witnesses' testimonies

There are 172 published facts in which one witness speaks about another witness. Witnesses named by the most other witnesses:
- Eichmann, by 43 others
- Yoel Brand, by 6
- Philippe Freudiger, by 5
- Abba Kovner, by 3
- Ernst Abeles, by 3
- Yitzhak Zuckerman, Abraham Hadjaj and Hansi Brand, by 2 each

Examples:
- **Yehuda Bacon** (s69 t294): "Dr. Janowich, too, identified Eichmann".
- **Benno Cohen** (s15):
  - "The first meeting was, as far as I remember, in 1937." (t29)
  - "After that I met him shortly before I left the country, in 1939." (t41)
  - "I recognized him and Eppstein and Stahl also recognized him." (t298)

Gen 1 had only co-occurrence: two witnesses linked because both were MENTIONED_IN the same session. It could not express that one witness described meeting another person.

⚑ The same extraction produced "Adolf Eichmann POSSIBLY_SAME_AS Adolf Eichmann" (s15 t206). It is one of **25 self-loop facts** that are still published.

## 5. A sequence rebuilt from independent testimonies: Hungary, 1944

There are 44 dated events in Hungary or Budapest in 1944, from 14 witnesses (sorted list in `data/case-studies-data.json`, key `5_sequence_hungary_1944`).

**The date of the German entry.** Seven events carry the date **19 March 1944**. Reading each cited turn (and the turn before it) shows how far each one stands on its own:

| Event | Turn | Date said in the turn? |
|---|---|---|
| Freudiger | s51 t365 | yes: "On 19 March 1944 I received a personal telephone call at six in the morning" |
| Hansi Brand | s58 t94 | yes: "After March 19, a totally different situation…" |
| Tibor Ferencz | s54 t768 | yes: "…the first day the Germans entered Hungary, on 19 March" |
| Alexander Brodie | s52 t527 | yes: "On 19 March 1944, in the morning" |
| Avraham Gordon | s54 t27 | in the question just before ("It was a Sunday, the day on which the German army occupied Hungary") |
| Yoel Brand | s56 t81 | no: the date was supplied by the extraction model from context |
| "Adolf Eichmann" | s88 t122 | the turn is an affidavit by Alois Steger read into the record during Eichmann's testimony, not Eichmann's own statement |

So four witnesses state the date themselves, a fifth confirms it in answer to a dated question, one date was added by the model, and one is a document read aloud.

⚑ **Attribution:** documents read into the record during a testimony are attributed to the testifying witness. This affects the whole of Eichmann's testimony (sessions 75–107), where many documents were read. It belongs in the human validation.

**The sequence continues:**
- Freudiger and Dr. Emil Deutsch go to the German officers on 20 March "at 10:00-10:30 in the morning" (s51 t365, t375).
- Elisheva Szenes arrested on 21 March (s53 t91).
- First deportation train on 15 May (Freudiger s52 t159).
- Horthy's halt of the deportations in early July (s52 t272).
- Arrow Cross takeover on 16 October (Ferencz s54 t770).
- Foot marches in October–November (Hansi Brand s58 t329; Breslauer s61 t298).

**Why this matters:** in gen 1 these were 11 sessions of text with no dates attached below the session. In gen 2, every step can be checked against its line.

⚑ **Some steps rest on short answers whose meaning comes from the preceding question.** Examples: "Yes." (Eichmann s103 t4, event "Eichmann sent to Hungary"); "In June." (s52 t229). The record keeps the question for facts, but the event list shown here does not. A historian should read those turns in context.

## 6. Gen-1 semantic edges checked against the transcript

- **Where they came from.** Gen 1 added 435 entity-to-entity edges by asking `gpt-4o` for "FACTUAL relationships" between names in a list (DOCUMENTATION.md, "Semantic Relationship Extraction with OpenAI"; temperature 0.2 in `add_semantic_edges.py`).
- **What the edges store.** None carries a quote, a session or a position.
- **Are the pairs discussed at the trial?** This study searched all 435 edges directly against the English transcript (`scripts/analyze.py` → `data/gen1-semantic-edges-cooccurrence.csv`):
  - **282** have both names in the same or an adjacent turn.
  - **100** do only with lenient (surname) matching.
  - **53** have no such turn.

  So most pairs *are* discussed at the trial. For example, "Adolf Eichmann — PARTICIPATED_IN — Wannsee Conference": both are named at s112 t2, and "Wannsee" occurs in 133 English turns. But being discussed is not the same as the trial stating the relationship.
- **Correction to the earlier evaluation.** EVAL-RESULTS.md (2026-12-04) reported "73 of 100 have no testimony passage naming both". That method only counted passages where both ends were *marked gen-2 records* inside testimony segments, so an end with no gen-2 record (the Wannsee Conference had none) always failed. **That figure overstates the lack of support and should not be cited.** For the 27 it could test, a model judge (gpt-5.6-terra) returned 16 supported, 2 partly, 9 not supported.
- **Visible type and direction errors:** "Germany — LOCATED_IN — Buchenwald" (inverted), "Wannsee Conference — PARTICIPATED_IN — Holocaust" (wrong predicate).

**The finding for the paper is provenance and checkability, not falsehood:**
- A gen-1 edge cannot be traced to any line of the trial. Its prompt asked for the model's own knowledge of "FACTUAL relationships", so the edge may be true without being *the trial's* evidence.
- Every published gen-2 fact points to the turn that supports it. That does not make each one true: see cases 1–3 and 10.

## 7. English and Hebrew, line by line

Abraham Aviel, session 29: each English turn is paired with its Hebrew turn, and names are marked in both languages.

| EN (Nizkor) | HE (State Archives protocol) |
|---|---|
| s29 t272 "I call Avraham Aviel." | s29 t278, p. 235: "אני קורא לאברהם אביאל (Aviel)." |
| s29 t285 "It was in the district of **Lida**." | s29 t291: "זה במחוז **לידה** (Lida)." |

**Coverage in numbers:**
- 31,755 of 34,413 testimony rows have both languages (2,658 one-sided).
- Name marks: 17,076 EN and 14,076 HE.
- Gen 1 kept the two languages as separate files. EVAL-RESULTS.md found 26 Hebrew files containing more than 2% of another witness's testimony (see case 9).

## 8. Audio and the transcript

**What the index covers:**
- 428 trial audio tapes of the Israel State Archives on YouTube were indexed.
- 417 of them are in the site data, across 114 sessions.
- 106 of 110 witnesses are mapped: 67 named in a tape's archive description or matched by text, 39 estimated only.

**Example: session 24.**
- Tape `tszifhIe6w0` has the archive description "המשך עדותה של שרה מגטו לודג'. עדותו של עד נוסף מלודג'. עדותה של אסתר שילה. עדותו של בוזימינסקי יוסף. עדותו של ישראל כרמל." ("…testimony of Ester Shilo, of Joseph Buzminsky, of Israel Carmel"). It is therefore mapped as *named* for Ester Shilo and Israel Carmel, and as *estimated* for Henryk Ross.
- Tape `OdHuccy5Lqo` was matched by text to turns 263–339. It is *estimated* for Carmel.

**What the mapping is not:**
- It is to the tape, not to a time inside it.
- The transcription script exists but has not been run, so there is no audio-to-turn alignment yet.
- Gen 1 had session videos only.

## 9. The gen-1 testimony files: missing and foreign text

Deterministic 5-word-shingle comparison of each gen-1 file with the turn-segmented transcript (`eval_prod.py`, `pipeline/work/eval-prod-text.json`):

| Gen-1 file (HE) | Share that is another witness | From |
|---|---|---|
| Perla Mark | 76.9% | Mark Dworzecki |
| Yacov Friedman | 73.2% | Rachel Auerbach |
| Gedalia Ben Zvi | 72.0% | Zvi Pachter |

| Gen-1 file (EN) | Words, gen 1 → gen 2 | Share of the testimony present in gen 1 |
|---|---|---|
| Avner Less | 1,114 → 33,885 | 2.9% |
| Philippe Freudiger | 5,116 → 22,304 | 23% |
| Yoel Brand | 8,514 → 26,360 | 29% |

**Mostly not a model-accuracy problem:**
- The early errors were mainly ones of OCR reading order and witness-name search.
- Gen 2 fixed them by re-reading the PDF text layer in column order (`he_pdf_extract.py`), which is deterministic.

This is the clearest case where the improvement comes from the **pipeline, not the model** (see research-gaps.md, confounders).

## 10. Gen-2 entity resolution: where the graph is wrong

The same records also show the limits of the current graph:
- **Split entities.**
  - Heinrich Himmler exists twice. `person-heinrich-himmler` has 1 mention, created from the alias "Reichsführer-SS and Chief of German Police". `person-heinrich-himmler-2` has 176 mentions.
  - Adolf Hitler, Rolf Günther and the Einsatzgruppen are split the same way: 21 such pairs in all (`data/duplicates-gen2.csv`).
  - `person-rudolf-hess` / `-2` may be Hess and Höss. ⚑ needs a historian.
- **Mis-typed records.** `place-orthodox-jews` is a PLACE.
- **Granularity.**
  - Kistarcsa appears as `place-kistarcsa-camp` and `place-kistarcsa-concentration-camp`.
  - Drancy appears as "internment camp" and "concentration camp" records.
  - 85 generic group names ("Germans", "German army") are kept separately per testimony, by design.
- **Effect.** Raw entity counts (8,139 vs 1,209) overstate growth in *distinct* historical entities. The quantitative comparison reports both.
