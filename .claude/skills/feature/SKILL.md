---
name: feature
description: Take a feature or non-trivial change from idea to a reviewed pull request - spec, approval, build, verify, review. Use when asked to add, build or change something that takes more than a small edit.
---

# Feature: spec, build, prove

Small fixes (a typo, a colour, one obvious line) skip steps 1 and 2.

1. **Spec.** Read `AGENTS.md` and the code involved. Copy `docs/specs/_template.md` to
   `docs/specs/YYYY-MM-DD-<slug>.md` and fill it in, one page at most. Every acceptance
   criterion needs a row under "Proof".
2. **Stop.** Show the owner the goal, criteria and open questions. Build only after a yes.
3. **Branch.** Work on a new branch from an up-to-date default branch. Never commit to the default branch.
4. **Test first where logic changes.** Write the failing test, see it fail for the right reason,
   then make it pass. Never weaken or delete a test to get to green; if a test is wrong, say so.
5. **Build** the smallest change that meets the criteria. No unrelated clean-up in the same branch.
6. **Verify.** Run `npm run verify` in `app/`. Fix the cause of any failure and run it again.
7. **Look.** Open every page you changed, at desktop and phone width, in English and in Hebrew. If a quotation is involved, compare it with the source line.
8. **Review.** Read the whole diff against the spec as if someone else wrote it; use a separate
   reviewer agent if one is available. Check: quotations unchanged, the right speaker named, every fact linked to its line, old links still work, nothing private in a public repository.
9. **Pull request.** Fill in the template with real command output. Say what was not checked.
10. **Stop.** Merging and deploying are the owner's decision.
