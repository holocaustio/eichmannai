# Sign in, and Ask for signed-in people

Status: approved for building (Alon, 26 December: "go through SDLC always yes, PR and all")
Date: 2026-12-26

## Goal
Readers can sign in from the top right of every page with their Holocaust IO account, the same one as Yad Kehilot and Anne Frank AI. Asking the AI needs that account, so its cost is no longer open to anyone.

## Not doing
- Locking anything else. Testimony, search, sessions, records and `/api/v2` stay open without an account.
- Limits on how many questions a person asks, saved conversations, or roles.
- Changing how the assistant answers.

## Acceptance criteria
- [ ] Given nobody is signed in, when any page opens, then "Sign in" is at the top right, on desktop and phone.
- [ ] Given a reader signs in or creates an account, then they return to the page they were on, and the top right shows their initials and "Sign out".
- [ ] Given nobody is signed in, when they press any Ask button (testimony, opening speech, Judgment) or ask from the search field, then they are asked to sign in or create an account, and no question is sent.
- [ ] Given they came to sign in by pressing Ask, then Ask opens when they return.
- [ ] Given a request straight to the AI addresses without a live session, then the answer is 401 and the AI is never called.
- [ ] Given the accounts service fails, then the AI addresses answer 503, the AI is not called, and every page still reads as before.
- [ ] Given a sign-in that did not finish, then the page says so and offers another try.
- [ ] Given someone is signed in on another Holocaust IO site, when they open this one, then they are signed in without pressing anything. A visitor who isn't comes back to the same page and line, at most once an hour, with no message; robots are never sent.
- [ ] The privacy policy describes accounts truthfully.

## Rules it touches
Quotations, speakers, links and folding: none. The trial database stays read only; accounts live in the accounts service. No keys in this public repository.

## Proof
| Criterion | How it is proven |
|---|---|
| AI addresses refuse, and never call the AI | `tests/ask-access.test.ts` |
| Sign-in link, prompts, return, failed sign-in, sign-out | Browser run against the site, desktop and phone width |
| Whole sign-in against the accounts service | `scripts/e2e-eichmann.mjs` in holocaustio/auth |
| Signed in from another site | `tests/silent-sign-in.test.ts`, `scripts/e2e-eichmann.mjs`, browser run |
| Privacy policy | Read by the owner in the pull request |

## Risk and rollback
Sign-in failing would stop Ask, but nothing else. Rollback: deploy the previous version of the Worker.
Going live needs a key for this site first (`scripts/connect-site.mjs eichmann eichmannai` in holocaustio/auth). Without it, sign-in and Ask do not work.

## Open questions
None. Choices made: the Judgment and search "Ask" are locked too, since they use the same AI. The unused address `POST /api/testimony`, which also spends on the AI, gets the same lock.
