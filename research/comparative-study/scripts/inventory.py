#!/usr/bin/env python3
"""Artifact inventory: python3 research/comparative-study/scripts/inventory.py -> artifact-inventory.csv
Dates come from git (first and last commit touching the path) and, for files outside git, from the file's own
internal timestamp or its modification time in this checkout. Read-only."""
import csv, glob, hashlib, json, os, subprocess, datetime

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', '..'))


def git(*a): return subprocess.run(['git', '-C', ROOT, *a], capture_output=True, text=True).stdout.strip()


def info(path):
    p = os.path.join(ROOT, path)
    files = [p] if os.path.isfile(p) else [f for f in glob.glob(p + '/**/*', recursive=True) if os.path.isfile(f)]
    size = sum(os.path.getsize(f) for f in files)
    tracked = git('ls-files', '--', path)
    log = git('log', '--format=%h %ad', '--date=short', '--', path).splitlines()
    sha = ''
    if os.path.isfile(p) and size < 300_000_000:
        sha = hashlib.sha256(open(p, 'rb').read()).hexdigest()[:16]
    lfs_pointer = os.path.isfile(p) and size < 200 and open(p, 'rb').read(40).startswith(b'version https://git-lfs')
    mtime = datetime.datetime.fromtimestamp(max((os.path.getmtime(f) for f in files), default=0), tz=datetime.timezone.utc).strftime('%Y-%m-%d') if files else ''
    return dict(files=len(files), bytes=size, in_git='yes' if tracked else 'NO', git_first=log[-1] if log else '', git_last=log[0] if log else '',
                git_commits=len(log), sha256_16=sha + (' (LFS pointer only; content not in this checkout)' if lfs_pointer else ''), mtime_checkout=mtime)


def stamp(path, *keys):
    try:
        d = json.load(open(os.path.join(ROOT, path)))
        for k in keys:
            cur = d
            for part in k.split('.'): cur = cur[part]
            if cur: return f'{k}={cur}'
    except Exception: pass
    return ''


A = [
 # gen-0 sources
 ('downloads/pdf/OCR', 'source', 'Hebrew protocol volumes (Israel State Archives / Yad Vashem PDFs) and OCR text', 'Primary Hebrew source; OCR quality bounds gen-1 Hebrew extraction', ''),
 ('downloads/pdf/OCR_clean', 'source', 'Cleaned OCR text of the Hebrew volumes (input of gen-1 Hebrew pass, metadata source=OCR_clean)', 'Gen-1 input', ''),
 ('downloads/pdf/filestoprocess', 'source', 'Further PDFs (Vol5/Vol6 bands, judgment, summaries); many are LFS pointers not fetched in this checkout', 'Completeness of source set', ''),
 ('downloads/txt', 'source', 'archive.org djvu text of the English volumes (adolfeichmann b001..)', 'Alternative English source', ''),
 ('downloads/nizkor-transcripts', 'source', 'English session transcripts scraped from the Nizkor Project (Wayback Machine)', 'English source for both generations', ''),
 ('downloads/renanacontent', 'source', 'Material supplied by Renana Kedar: 104 testimony texts (edut/), 101 protocol .docx, session list CSV, all_clean.txt', 'Independent source set; committed 2026-01-24 (76a1598); not used by gen-2 pipeline (UNKNOWN whether used by gen 1)', ''),
 ('app/public/data/opening-statement.md', 'source', 'Opening statement of the Attorney General (Hebrew with English heading)', 'Reader content', ''),
 ('app/public/data/verdict.md', 'source', 'The Judgment (English) with entity markers', 'Reader content', ''),
 # gen 1
 ('eichmann-entities', 'gen1', 'Earliest entity experiments: JS extractors, raw local NER output (extracted_entities_raw.json 2025-12-27), entities.json, entities-python.json, witness-index.json (108 witnesses from Yad Vashem list)', 'Earliest AI extraction stage', 'extracted_entities_raw.json:extracted_at'),
 ('eichmann-entities/extracted_entities_raw.json', 'gen1', 'Raw local NER output for one file (Vol2_p6575.txt)', 'Earliest extraction output', 'extracted_at'),
 ('eichmann-entities/entities.json', 'gen1', '677 nodes / 9,206 co-occurrence edges from test-file.txt', 'Early Hebrew co-occurrence graph', 'metadata.extractedAt'),
 ('eichmann-entities/entities-python.json', 'gen1', '545 nodes / 45,920 edges, Python pass on Vol2_p6575.txt', 'Early Hebrew co-occurrence graph', 'metadata.extractedAt'),
 ('eichmann-entities/witness-index.json', 'gen1', 'Canonical list of 108 witnesses (Yad Vashem) with source file + line ranges', 'Witness baseline', ''),
 ('datawork/python-pipeline', 'gen1', 'Gen-1 Python pipeline: DictaBERT/spaCy NER, OpenAI consolidation, semantic edges, testimony extraction, vector-store upload', 'Gen-1 methodology (code)', ''),
 ('datawork/entity-graph.json', 'gen1', 'Copy of entity-graph.json in datawork', 'Duplicate of app copy (compare sha)', ''),
 ('datawork/entity-graph-v2.json', 'gen1', 'Copy of entity-graph-v2.json in datawork', 'Duplicate of app copy (compare sha)', ''),
 ('datawork/trial-index.json', 'gen1', 'Trial file index: volumes, normalised witnesses (Hebrew canonical), session-file mapping', 'Gen-1 source mapping', 'metadata.createdAt'),
 ('datawork/trial-index-web.json', 'gen1', 'Web copy of trial index', '', 'metadata.createdAt'),
 ('app/public/data/entity-graph.json', 'gen1', '134 nodes / 908 co-occurrence edges (session 1)', 'Earliest graph on the site', ''),
 ('app/public/data/entity-graph-v2.json', 'gen1', '95 nodes / 356 edges from one Hebrew file (Vol2_p6575.txt), with roles and Hebrew contexts', 'Early Hebrew graph', 'metadata.file'),
 ('app/public/data/entities.json', 'gen1', '95 nodes / 432 edges from 28 OCR_clean files; nodes carry file + line sources', 'Hebrew pass with passage provenance', 'metadata.extractedAt'),
 ('app/public/data/entities-consolidated.json', 'gen1', 'Gen-1 final graph: 1,209 nodes / 6,318 edges (435 GPT-4o semantic edges); served by the site until Dec 2026', 'Main gen-1 comparison baseline', 'metadata.lastUpdated'),
 ('app/public/data/timeline.json', 'gen1', 'Trial calendar: 121 sessions, 7 phases, 8 milestones', 'Gen-1 timeline (calendar, not testimony events)', 'metadata.generatedAt'),
 ('app/public/data/testimonies', 'gen1', 'Gen-1 testimony files: en/ (Nizkor), he/ (OCR), excerpts, _index.json (99 extracted / 9 failed)', 'Gen-1 testimony baseline', ''),
 ('app/public/data/testimonies/_index.json', 'gen1', 'Hebrew testimony extraction index', '', 'extractedAt'),
 ('app/public/data/witness-images.json', 'gen1', 'Witness portrait paths', 'Presentation', ''),
 ('DOCUMENTATION.md', 'gen1', 'Gen-1 technical narrative: scraping, OCR, GPT-4 / DictaBERT / spaCy NER, GPT-4o consolidation and semantic edges, results table', 'Only record of gen-1 models and prompts', ''),
 # gen 2
 ('pipeline', 'gen2', 'Gen-2 pipeline code (turns, backbone, boundaries, extract, resolve, build-graph, factcheck, hebrew-names, paths, evals, D1 build) and EVAL-RESULTS.md', 'Gen-2 methodology (code)', ''),
 ('pipeline/config', 'gen2', 'Extraction schema v1, ontology v1, named events', 'Gen-2 schema', ''),
 ('pipeline/EVAL-RESULTS.md', 'gen2', 'Gen-2 vs production evaluation, 2026-12-04', 'Existing evaluation', ''),
 ('pipeline/work', 'gen2-untracked', 'ALL gen-2 intermediate and final outputs (sessions, boundaries, extract, resolve, records, testimonies, factcheck, judge, meter). Excluded by pipeline/.gitignore', 'Primary gen-2 dataset; exists only in this environment and in D1', ''),
 ('pipeline/work/sessions', 'gen2-untracked', '231 session files (EN+HE), turn-segmented transcripts', 'Gen-2 transcript base', ''),
 ('pipeline/work/extract', 'gen2-untracked', '110 raw extraction outputs (model gpt-6-luna, prompt eichmann-extract-v2) with checksums', 'Raw model output', ''),
 ('pipeline/work/public/records', 'gen2-untracked', '8,139 entity records (same set as D1 docs r:*)', 'Gen-2 graph', ''),
 ('pipeline/work/public/testimonies', 'gen2-untracked', '110 testimonies: aligned rows, segments, facts, events, card', 'Gen-2 testimony + claims', ''),
 ('pipeline/work/public/manifest.json', 'gen2-untracked', 'Build manifest', '', 'builtAt'),
 ('pipeline/work/meter.jsonl', 'gen2-untracked', '4,109 metered API calls: model returned by API, tier, tokens, USD, timestamp', 'Model provenance for gen 2', ''),
 ('pipeline/work/judge', 'gen2-untracked', 'Model judge items and results (gpt-5.6-terra), before/after grounding', 'Existing automated evaluation', ''),
 ('pipeline/work/factcheck.json', 'gen2-untracked', 'Fact-check verdicts (gpt-6-luna, factcheck-v3)', 'Automated filter', ''),
 ('pipeline/work/graph-set-aside.json', 'gen2-untracked', '2,412 claims withheld from publication with reason', 'Precision filter record', ''),
 ('pipeline/work/eval-graph.json', 'gen2-untracked', 'Old vs new graph cross-walk', 'Existing comparison', ''),
 ('pipeline/work/eval-prod-text.json', 'gen2-untracked', 'Old vs new testimony text comparison per witness', 'Existing comparison', ''),
 ('pipeline/work/d1', 'gen2-untracked', 'SQL used to load D1', 'Database reconstruction', ''),
 ('docs-out', 'gen2', 'Hebrew article on the rebuild (HTML; PDF is an LFS pointer here)', 'Project narrative', ''),
 # audio / video
 ('datawork/isa-audio', 'audio', 'Israel State Archives YouTube index: 754 items, 428 trial audio tapes, witness mapping (named/text/estimated)', 'Audio integration', 'index.json:builtAt'),
 ('app/public/data/session-audio.json', 'audio', 'Site audio data: 114 sessions, 417 tapes, 106 witnesses', 'Audio integration', ''),
 ('app/public/data/session-videos.json', 'video', 'Session video ids (partner YouTube channel)', 'Video integration', ''),
 ('pipeline/isa_audio.py', 'audio', 'Audio indexing pipeline (YouTube Data API; deterministic matching)', '', ''),
 ('pipeline/isa_transcribe.py', 'audio', 'Audio transcription script (not run on the full set)', '', ''),
]

rows = []
for path, gen, desc, rel, key in A:
    if not os.path.exists(os.path.join(ROOT, path)):
        rows.append(dict(path=path, generation=gen, description=desc, research_relevance=rel, status='MISSING in this checkout')); continue
    i = info(path)
    st = ''
    if key:
        f, _, k = key.partition(':') if ':' in key else (path, '', key)
        st = stamp(f if ':' in key else path, k or key)
    rows.append(dict(path=path, generation=gen, description=desc, research_relevance=rel, status='present', internal_timestamp=st, **i))
rows.append(dict(path='Cloudflare D1 eichmann-trial-staging (5d3a959b-09b6-4cf3-9a38-af9afd94c1a2)', generation='gen2-live',
                 description='Live database behind staging AND production: turns 87,203 (EN 44,151 / HE 43,052), names 19,351, docs (8,139 records, 269 testimony parts, explore, paths, witnesses); created 2026-12-04T23:18Z; 145.6 MB',
                 research_relevance='What the public site serves; not in git', status='read via API 2026-12-21', in_git='NO'))
rows.append(dict(path='https://theeichmanntrial.org', generation='gen2-live', description='Public site; worker eichmannai; code = master 6819f84 (2026-12-21)',
                 research_relevance='Published state', status='live', in_git='code only'))
cols = ['path', 'generation', 'status', 'in_git', 'git_first', 'git_last', 'git_commits', 'internal_timestamp', 'mtime_checkout', 'files', 'bytes', 'sha256_16', 'description', 'research_relevance']
with open(os.path.join(ROOT, 'research/comparative-study/artifact-inventory.csv'), 'w', newline='', encoding='utf-8') as fh:
    w = csv.DictWriter(fh, fieldnames=cols); w.writeheader(); [w.writerow({c: r.get(c, '') for c in cols}) for r in rows]
print(len(rows), 'artifacts')
for r in rows: print(r['generation'], r['path'][:50], r.get('in_git'), r.get('git_first'), r.get('git_last'), r.get('files'), r.get('internal_timestamp', '')[:40])
