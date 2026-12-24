# The Eichmann Trial: guide for agents

theeichmanntrial.org publishes the record of the 1961 trial, in English and Hebrew, with every fact linked to
the line it comes from. Researchers and students quote it. **A misattributed or altered word of
testimony is the worst bug this project can have.**

This repository is public. Never commit keys, private correspondence, or anything not meant for everyone.

## Commands

Run app commands from `app/`.

| | |
|---|---|
| Install | `cd app && npm ci` |
| **Verify** | `npm run verify` (types and tests; no Git LFS download needed) |
| Tests while working | `npm run test:watch` |
| Transcripts, needed to run or build | `git lfs pull --include="downloads/pdf/OCR_clean/*"` from the root |
| Run locally | `node scripts/gen-bundled-data.mjs`, then `npm run dev` |
| Lint | `npm run lint` has about 20 old errors. Add none; it is not part of verify yet |

Without the trial database (`DB` binding) the database routes answer 503. That is expected locally.

## Map

- `app/` the website (Next.js on Cloudflare Workers). `app/src/lib/trial.ts` is the one reading layer for pages, Markdown and MCP
- `app/src/lib/fold.ts` search folding. `app/src/lib/said.ts` whose words a fact comes from
- `app/src/generated/`, `app/public/ocr/` are generated. Never edit by hand
- `pipeline/` the current pipeline that builds the trial database. Results: `pipeline/EVAL-RESULTS.md`
- `datawork/`, `eichmann-entities/`, `DOCUMENTATION.md` the first-generation work, kept as history. Don't extend it or trust its numbers
- `downloads/` source material. Read only
- `research/` the comparative study. `chatgpt-plugin/` the ChatGPT plugin

## Never break

1. **Testimony is quoted exactly.** Never paraphrase, correct, complete or translate inside a quotation. Fix a source error
   in the pipeline with a note, never in the page.
2. **Say who spoke.** A question from counsel, the Court or the Accused is never shown as the witness's words (`saidLine`).
3. **Every fact links to its line**, by session, turn and language. No line, no fact. A date that is not in the cited lines says so.
4. **English and Hebrew are separate records of the trial.** Don't fill a gap in one from the other without marking it.
5. **Folding is one character for one character**, and `fold()` in `app/src/lib/fold.ts` must match `pipeline/build_d1.py`.
   Otherwise highlights land on the wrong words. Tests check both.
6. **Links are permanent.** People cite `/witnesses/…#s…-t…-en`. Keep old addresses and ids working (`old-id-map.json`).
7. **The live database is read only** from the site. A new build gets a new database; the previous one stays for rollback.
8. **Paid pipeline steps** (`extract`, `judge`, `factcheck`, transcription) need an estimate and the owner's yes.

## Deploying

Only with the owner's go-ahead, from an up-to-date `master`, with transcripts pulled. From `app/`:
`npm run deploy:staging` first (its own worker), check it, then `npm run deploy:embedded` for production.
Staging and production currently read the **same** database, so staging is not a safe place to try database changes.

## How we work

1. **Spec before code** for anything bigger than a small fix: `docs/specs/_template.md`. The owner
   approves it before building. The `feature` skill walks through the whole flow.
2. **Prove it.** `npm run verify` must pass before you say something is done. Report what you ran and
   what you did not check.
3. **Never get to green by weakening a test.** If a test is wrong, say so and explain.
4. **Branch and pull request**, never a direct commit to `master`.
5. **Ask first** for: deploys, merges, anything that writes to a live database, spends model
   credits, deletes data, or changes sign-in or access. Settle smaller choices yourself and say which you made.
6. **Mistakes become guards.** After a bug or a repeated correction, use the `lesson` skill: a test
   first, a rule here only if a test can't cover it.
