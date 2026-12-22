# Preserved copies of the data

Made 2026-12-22. Private Cloudflare R2 bucket `eichmann-research-archive`, folder `2026-12-22/`. Each file was downloaded again after upload and its checksum matched.

| File | What it is |
|---|---|
| `g4.0-pipeline-work-2026-12-22.tar.gz` | All of `pipeline/work/` (24,541 files): segmented sessions, raw model extractions, resolution decisions, fact-check and judge verdicts, set-aside claims, cost meter |
| `g4.0-pipeline-work-files.sha256` | A checksum for each file inside it |
| `g4.0-d1-2026-12-22.sqlite.gz` | The site's database until 2026-12-20 |
| `g4.1-d1-2026-12-22.sqlite.gz` | The database live 2026-12-20 to 2026-12-22 |
| `g4.2-d1-2026-12-22.sqlite.gz` | The database live since 2026-12-22 |
| `g4.2-held-facts.json` | Every claim held back by the G4.1 and G4.2 rules, with the reason |

The database copies hold the content tables (`turns`, `names`, `docs`, `meta`), checked against the live database by row count and total text length. The full-text search indexes are left out; they are rebuilt from these tables.

SHA-256:

```
b5151aeadb37fc50e6c29f36c3ff4c58c599e41b5d888de330b217e73ed0a24a  g4.0-pipeline-work-2026-12-22.tar.gz
7d01a46cb018a4c740e1d9492ff8b03ecaad595eac4a29e942d7b1076e8f9993  g4.0-d1-2026-12-22.sqlite
38a5d7bf7cec58017d5608a96315ad32f489204a1d3ee40dec186939000ddf7d  g4.1-d1-2026-12-22.sqlite
8cfd13137a3468851395e8c5325c0a4c6246a07bcebaf6d024f7d70670bb29e8  g4.2-d1-2026-12-22.sqlite
4d8b1bce5f729f539b5ed9a799d6925d73b7e810cfd21d8ece50a13d4b231bbc  g4.0-d1-2026-12-22.sqlite.gz
8ff7731413107bcfdac32b7307f3994cfd65f7af1c90cf6b6d2bbd9855d792e8  g4.1-d1-2026-12-22.sqlite.gz
04dd634aa710042d6c4a7412e795990b021e6a279566a5d60ef71fd16189c7c8  g4.2-d1-2026-12-22.sqlite.gz
ae941dc874597fe75b09ae4b8c9863a2355941f3334bb49a2cf24e1066005927  g4.0-pipeline-work-files.sha256
4d34307fb8d1c5d3fda206ebe7a108b62cd9d4fe7714e3231434e8d87e2b549c  g4.2-held-facts.json
```
