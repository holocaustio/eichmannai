# AI agents sign in for MCP and Markdown

Status: approved
Date: 2026-12-25

## Goal
The owner wants to know which AI agents use The Eichmann Trial, and to be able to stop one. Agents sign in or register once, free, for the MCP server and all Markdown content. People keep reading everything without an account.

## Not doing
- Locking APIs. They stay exactly as they are.
- Hiding the web pages from agents. They are public.
- Limits or prices per agent. We only count.

## Acceptance criteria
- [x] Given no key, when an agent calls the MCP server or reads any Markdown content, then it gets 401 and is told how to sign in.
- [x] Given a key or a token from an assistant someone allowed, then both work, and the use is counted by tool and day.
- [x] Given a person's browser, then every page and Markdown link opens as before.
- [x] Given the sign-in service is down, then the locked addresses answer 503 and the rest of the site works.
- [x] Given a blocked agent, then it is stopped on its next request.

## Rules it touches
None. No testimony, link or database changes. The staging Worker gets the same lock.

## Proof
| Criterion | How it is proven |
|---|---|
| All of the above | `node scripts/e2e-agents.mjs eichmann <this folder>` in holocaustio/auth, against the built Worker |
| Service down | `npm test` in holocaustio/auth, "gate" tests |

## Risk and rollback
Assistants that are connected today stop working until they sign in again. Undo: deploy the previous version of the Worker. No data changes.

## Open questions
None.
