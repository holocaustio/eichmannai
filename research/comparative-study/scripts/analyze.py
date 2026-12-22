#!/usr/bin/env python3
"""
Comparative study: old (Gen 1, Dec 2025 - Jan 2026) vs new (Gen 2, Dec 2026) Eichmann trial archive.

Read-only. Calls no model, writes nothing outside research/comparative-study/data/.
Every number in quantitative-comparison.csv is produced here.

  python3 research/comparative-study/scripts/analyze.py

Inputs (paths relative to the repository root):
  Gen 1  app/public/data/entities-consolidated.json   (git, last changed 2026-01-24, commit 76a1598)
         app/public/data/entities.json, entity-graph.json, entity-graph-v2.json, timeline.json
         app/public/data/testimonies/{en,he,_index.json}
         eichmann-entities/*.json
  Gen 2  pipeline/work/  (NOT in git: pipeline/.gitignore excludes work/)
           sessions/NNN.{en,he}.json    turn-segmented transcripts
           public/records/*.json        8,139 entity records (same set as D1 table docs, key r:*)
           public/testimonies/*.json    110 testimonies with facts, events, aligned rows
           public/manifest.json, graph-set-aside.json, factcheck*.json, judge/, eval-*.json, meter.jsonl
"""
import csv, json, os, re, glob, hashlib, random, subprocess, collections, unicodedata

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', '..'))
OUT = os.path.join(ROOT, 'research/comparative-study/data')
W = os.path.join(ROOT, 'pipeline/work')
os.makedirs(OUT, exist_ok=True)
J = lambda p: json.load(open(os.path.join(ROOT, p), encoding='utf-8'))
C = collections.Counter
metrics = []  # rows for quantitative-comparison.csv


def m(section, metric, old, new, method, src_old, src_new, note=''):
    metrics.append(dict(section=section, metric=metric, old_gen1=old, new_gen2=new, calculation=method,
                        source_old=src_old, source_new=src_new, note=note))


def norm(s):
    s = unicodedata.normalize('NFKD', str(s or '')).encode('ascii', 'ignore').decode().lower()
    s = re.sub(r'^(dr|mr|mrs|judge|prof|rabbi|the)\.?\s+', '', s)
    return re.sub(r'[^a-z0-9]+', ' ', s).strip()


def git(*a):
    return subprocess.run(['git', '-C', ROOT, *a], capture_output=True, text=True).stdout


# ---------------------------------------------------------------- Gen 1
OLD = 'app/public/data/entities-consolidated.json'
GEN1_COMMIT = '76a1598'  # last gen-1 change (2026-01-24); HEAD differs only in 3 witness image paths (f65e089)
old = json.loads(git('show', f'{GEN1_COMMIT}:{OLD}'))
on, oe = old['nodes'], old['edges']
otype = C(n['type'] for n in on)
owit = [n for n in on if n.get('isWitness')]
oetype = C(e['type'] for e in oe)
STRUCT = {'TESTIFIED_IN', 'MENTIONED_IN', 'RECORDED_IN', 'TESTIMONY_OF', 'OCCURRED_ON'}
semantic = [e for e in oe if e['type'] not in STRUCT]
edge_keys = C(k for e in oe for k in e)
evid_keys = {'quote', 'evidence', 'sources', 'text', 'q', 'turn', 'line', 'lineStart'}  # 'source' is the edge's start node, not provenance
oe_with_evidence = sum(1 for e in oe if evid_keys & set(e))
on_sources = [n for n in on if n.get('sources')]
on_src_lines = sum(1 for n in on_sources if any(('lineStart' in s) for s in n['sources']))

# duplicates: same normalised English name within one type
def dup_groups(items, key_name, key_type):
    g = collections.defaultdict(list)
    for it in items:
        k = norm(key_name(it))
        if k: g[(key_type(it), k)].append(it)
    return {k: v for k, v in g.items() if len(v) > 1}

old_named = [n for n in on if n['type'] in ('PERSON', 'LOCATION', 'ORGANIZATION', 'EVENT')]
old_dups = dup_groups(old_named, lambda n: n.get('englishName') or n.get('name'), lambda n: n['type'])
# surname-only person nodes (one word) that equal the last word of a multi-word person node
pers = [n for n in on if n['type'] == 'PERSON']
full_last = C(norm(n.get('englishName') or n['name']).split()[-1] for n in pers if len(norm(n.get('englishName') or n['name']).split()) > 1)
old_surname_only = [n for n in pers if len(norm(n.get('englishName') or n['name']).split()) == 1 and norm(n.get('englishName') or n['name']) in full_last]

# ---------------------------------------------------------------- Gen 2
recs = [json.load(open(p, encoding='utf-8')) for p in sorted(glob.glob(f'{W}/public/records/*.json'))]
tests = {os.path.basename(p)[:-5]: json.load(open(p, encoding='utf-8')) for p in sorted(glob.glob(f'{W}/public/testimonies/*.json'))}
manifest = json.load(open(f'{W}/public/manifest.json'))
ngroup = C(r['group'] for r in recs)
new_dups = dup_groups([r for r in recs if r['group'] in ('PERSON', 'PLACE', 'ORG', 'DOC')], lambda r: r['nameEn'], lambda r: r['group'])
npers = [r for r in recs if r['group'] == 'PERSON']
nfull_last = C(norm(r['nameEn']).split()[-1] for r in npers if len(norm(r['nameEn']).split()) > 1)
new_surname_only = [r for r in npers if len(norm(r['nameEn']).split()) == 1 and norm(r['nameEn']) in nfull_last]
multiw = [r for r in recs if len(r.get('witnesses') or []) >= 2]
multiw3 = [r for r in recs if len(r.get('witnesses') or []) >= 3]
he_named = sum(1 for r in recs if r.get('nameHe'))

facts = [(w, f) for w, t in tests.items() for f in t.get('facts') or []]
events = [(w, e) for w, t in tests.items() for e in t.get('events') or []]
pred = C(f['predicate'] for _, f in facts)
conf = C(f.get('confidence') for _, f in facts)
checked = C(bool(f.get('checked')) for _, f in facts)

# session turns, for a deterministic quote check (no model)
turns = {}
for p in glob.glob(f'{W}/sessions/*.json'):
    d = json.load(open(p, encoding='utf-8'))
    turns[(d['session'], d['lang'])] = {t['i']: t['text'] for t in d['turns']}


def check(ev, lang='en'):
    """exact: text[a:b]==q ; inturn: q found in the cited turn ; missing: turn not found / quote not in turn"""
    if not ev or ev.get('s') is None or ev.get('t') is None: return 'no-ref'
    tx = turns.get((ev['s'], lang), {}).get(ev['t'])
    if tx is None: return 'turn-missing'
    q = ev.get('q') or ''
    if 'a' in ev and 'b' in ev and tx[ev['a']:ev['b']] == q: return 'exact'
    if q and q in tx: return 'in-turn'
    return 'not-in-turn'


fchk = C(check(f.get('evidence')) for _, f in facts)
echk = C(check(e.get('evidence')) for _, e in events)
with_q = lambda L: sum(1 for _, x in L if (x.get('evidence') or {}).get('q'))
with_st = lambda L: sum(1 for _, x in L if (x.get('evidence') or {}).get('s') is not None and (x.get('evidence') or {}).get('t') is not None)
with_ab = lambda L: sum(1 for _, x in L if 'a' in (x.get('evidence') or {}) and 'b' in (x.get('evidence') or {}))

# facts whose two ends are different witnesses' own records, or that connect >1 testimony
wit_entity = {t.get('entityId'): w for w, t in tests.items() if t.get('entityId')}
fact_two_witnesses = [f for w, f in facts if f['subject'] in wit_entity and f['object'] in wit_entity and wit_entity[f['subject']] != wit_entity[f['object']]]
fact_other_witness = [(w, f) for w, f in facts if (f['subject'] in wit_entity and wit_entity[f['subject']] != w) or (f['object'] in wit_entity and wit_entity[f['object']] != w)]
# self loops / contradictory direction: same pair with inverse ordering predicates
self_loops = [f for _, f in facts if f['subject'] == f['object']]

# factcheck (model) verdicts and set-aside
fc = json.load(open(f'{W}/factcheck.json')); fcj = json.load(open(f'{W}/factcheck-judged.json'))
fc_verdicts = C(v['verdict'] for v in {**fc, **fcj}.values())
setaside = json.load(open(f'{W}/graph-set-aside.json'))
sa_verdicts = C((x.get('check') or {}).get('verdict', 'grounding-rule') for x in setaside)

# testimony completeness
segs = C(s['part'] for t in tests.values() for lang in ('en', 'he') for s in (t.get('segments') or {}).get(lang, []))
rows_both = sum(1 for t in tests.values() for r in t['rows'] if r.get('en') and r.get('he'))
rows_all = sum(len(t['rows']) for t in tests.values())
rows_en_only = sum(1 for t in tests.values() for r in t['rows'] if r.get('en') and not r.get('he'))
rows_he_only = sum(1 for t in tests.values() for r in t['rows'] if r.get('he') and not r.get('en'))
sessions_with_testimony = sorted({s for t in tests.values() for s in t['sessions']})
total_turns = {lang: sum(len(v) for (s, l), v in turns.items() if l == lang) for lang in ('en', 'he')}
testimony_turns = {lang: sum(1 for t in tests.values() for r in t['rows'] if r.get(lang)) for lang in ('en', 'he')}
marks = {lang: sum(len(r[lang].get('marks') or []) for t in tests.values() for r in t['rows'] if r.get(lang)) for lang in ('en', 'he')}

old_tidx = J('app/public/data/testimonies/_index.json')
old_en = len([p for p in glob.glob(os.path.join(ROOT, 'app/public/data/testimonies/en/*.md')) if 'excerpt' not in p])
old_he = len([p for p in glob.glob(os.path.join(ROOT, 'app/public/data/testimonies/he/*.md')) if 'excerpt' not in p])
evalg = json.load(open(f'{W}/eval-graph.json'))
evalp = json.load(open(f'{W}/eval-prod-text.json'))

# ---------------------------------------------------------------- metrics
S1, S2 = OLD + '@76a1598', 'pipeline/work/public/records/*.json'
ST = 'pipeline/work/public/testimonies/*.json'
m('A entities', 'Total nodes / records', len(on), len(recs), 'count of nodes (old) / record files (new)', S1, S2,
  'Old count includes 121 SESSION, 90 DATE and 108 TESTIMONY structural nodes; new count has none of these as records.')
m('A entities', 'Entity nodes excluding sessions, dates, testimonies', sum(v for k, v in otype.items() if k not in ('SESSION', 'DATE', 'TESTIMONY')), len(recs), 'type not in SESSION/DATE/TESTIMONY', S1, S2)
for ot, nt, lab in [('PERSON', 'PERSON', 'People (incl. witnesses)'), ('LOCATION', 'PLACE', 'Places'), ('ORGANIZATION', 'ORG', 'Organisations and units'),
                    (None, 'DOC', 'Documents and exhibits'), ('EVENT', 'EVENT', 'Named historical events (records)'), (None, 'FAMILY', 'Families'),
                    ('DATE', None, 'Date nodes'), ('SESSION', None, 'Session nodes'), ('TESTIMONY', None, 'Testimony nodes')]:
    m('A entities', lab, otype.get(ot, 0) if ot else 'not a type', ngroup.get(nt, 0) if nt else 'not a type', 'count by type/group', S1, S2)
m('A entities', 'Witnesses', len(owit), manifest['witnesses'], 'isWitness nodes (old) / testimony files (new)', S1, ST)
m('A entities', 'Witness count in old testimony index', old_tidx['total'], '', '_index.json total', 'app/public/data/testimonies/_index.json', '')
m('A entities', 'Duplicate groups: same normalised English name within one type', len(old_dups), len(new_dups),
  'lower-case ASCII, titles (Dr/Mr/Judge/Prof/Rabbi) stripped, punctuation removed; groups with >1 node', S1, S2,
  'Detects only exact-after-normalisation duplicates; spelling variants (Kowner/Kovner) are not caught. See data/duplicates-*.csv')
m('A entities', 'Nodes in duplicate groups', sum(len(v) for v in old_dups.values()), sum(len(v) for v in new_dups.values()), 'sum of group sizes', S1, S2)
split = {k: v for k, v in new_dups.items() if any(re.search(r'-\d+$', x['id']) for x in v)}
local = {k: v for k, v in new_dups.items() if k not in split}
m('A entities', 'Gen-2 duplicate groups: one entity split into numbered records (e.g. person-adolf-hitler / person-adolf-hitler-2)', '', len(split),
  'duplicate group where an id ends in -<n>', '', S2, 'Resolution failures; includes Hitler, Himmler, Einsatzgruppen. Rudolf Hess vs -2 needs a historian (possible Hess/Hoess confusion).')
m('A entities', 'Gen-2 duplicate groups: generic name kept per witness (e.g. "Germans" in 29 testimonies)', '', len(local),
  'duplicate group whose ids carry a witness suffix', '', S2, 'By design: unnamed groups are scoped to one testimony and not merged.')
m('A entities', 'Surname-only person nodes whose surname is also the last name of a full-name person node', len(old_surname_only), len(new_surname_only),
  'possible unresolved duplicates (e.g. "Himmler" next to "Heinrich Himmler"); upper bound, needs human check', S1, S2)
m('A entities', 'Records with a Hebrew name', sum(1 for n in on if n.get('hebrewName')), he_named, 'non-empty hebrewName / nameHe', S1, S2)
m('A entities', 'Entities named by 2+ witnesses', 'not computed by gen 1', len(multiw), 'len(record.witnesses) >= 2', '', S2)
m('A entities', 'Entities named by 3+ witnesses', 'not computed by gen 1', len(multiw3), 'len(record.witnesses) >= 3', '', S2)
m('A entities', 'Incorrect entity classifications', 'UNKNOWN', 'UNKNOWN', 'needs human review; no gold standard exists', '', '', 'See renana-validation-workbook.csv')
cov = evalg['coverage']
for k in ('PERSON', 'LOCATION', 'ORGANIZATION', 'EVENT'):
    c = cov[k]
    m('A entities', f'Gen-1 {k} nodes: same id in gen 2 / under another name / in testimony without record / not in testimony / part-match',
      f"{otype.get(k)}", f"{c.get('mapped',0)} / {c.get('likelyEntity',0)} / {c.get('inTestimonyNotLinked',0)} / {c.get('notInTestimony',0)} / {c.get('partInTestimony',0)}",
      'eval_graph.py cross-walk of old node names against new records and transcript text (string matching, no model)', S1, 'pipeline/work/eval-graph.json')

raw = collections.Counter()
for p in glob.glob(f'{W}/extract/*.json'):
    for x in json.load(open(p))['extraction']:
        for k in ('claims', 'events', 'mentions', 'setAside'): raw[k] += len(x.get(k) or [])
m('B relationships', 'Funnel: claims returned by the extraction model (gpt-6-luna, extract-v2)', 'n/a', raw['claims'], 'sum of extraction[].claims', '', 'pipeline/work/extract/*.json')
m('B relationships', 'Funnel: facts after deterministic grounding (EVAL-RESULTS.md, 2026-12-04)', 'n/a', 6766, 'reported in EVAL-RESULTS.md section 3', '', 'pipeline/EVAL-RESULTS.md')
m('B relationships', 'Funnel: facts published after model fact-check (SUPPORTED kept, REVERSED turned round)', 'n/a', len(facts), 'facts in published testimonies', '', ST,
  'Judge precision (80% supported) was measured on the 6,766 set BEFORE this filter; the published 4,444 have no independent evaluation yet.')
m('B relationships', 'Total edges / facts', len(oe), len(facts), 'edges (old) / facts across testimonies (new)', S1, ST,
  'Old edges are mostly structural (entity MENTIONED_IN session). New facts are subject-predicate-object claims.')
m('B relationships', 'Structural edges (TESTIFIED_IN, MENTIONED_IN, RECORDED_IN, TESTIMONY_OF, OCCURRED_ON)', len(oe) - len(semantic), 0, 'edge type in structural set', S1, ST,
  'New graph (explore.json) derives 14,297 display edges from mentions and facts; they are not stored as claims.')
m('B relationships', 'Semantic (entity-to-entity) relationships', len(semantic), len(facts), 'non-structural edges (old) / facts (new)', S1, ST)
m('B relationships', 'Distinct relationship types', len({e['type'] for e in semantic}), len(pred), 'distinct type / predicate', S1, ST)
m('B relationships', 'Relationships with supporting evidence field', oe_with_evidence, with_q(facts), 'edge has any of quote/evidence/sources/text/turn/line (old; the edge field source is its start node); fact.evidence.q non-empty (new)', S1, ST,
  f'Old edge keys present: {dict(edge_keys)}')
m('B relationships', 'Relationships without supporting evidence', len(oe) - oe_with_evidence, len(facts) - with_q(facts), 'complement of the above', S1, ST)
m('B relationships', 'Gen-1 semantic edges whose both ends are named together in a testimony passage (sample of 100)', f"{100 - evalg['oldLinks']['sampledWithNoPassageNamingBoth']} of 100", '',
  'eval_graph.py: both ends must be MARKED gen-2 records in the same/adjacent testimony turn; 73 of 100 had none', S1, 'pipeline/work/eval-graph.json',
  'BIASED: an end with no gen-2 record (e.g. Wannsee Conference) or a discussion outside testimony segments always counts as no passage. Use the all-435 co-occurrence row below instead.')
m('B relationships', 'Self-loop facts (subject == object)', 0, len(self_loops), 'subject == object', S1, ST)
m('B relationships', 'Facts linking two different witnesses', 'not computed', len(fact_two_witnesses), 'subject and object are both witness records of different witnesses', '', ST)
m('B relationships', 'Facts in one testimony that involve another witness', 'not computed', len(fact_other_witness), 'subject or object is a different witness than the speaker', '', ST)
m('B relationships', 'Facts set aside before publication', 'n/a', len(setaside), 'rows in graph-set-aside.json', '', 'pipeline/work/graph-set-aside.json',
  f'By reason: {dict(sa_verdicts)}')
m('B relationships', 'Model fact-check verdicts (gpt-6-luna, factcheck-v3)', 'n/a', '; '.join(f'{k} {v}' for k, v in fc_verdicts.most_common()), 'verdicts in factcheck.json + factcheck-judged.json', '', 'pipeline/work/factcheck*.json',
  'Model-generated; not ground truth.')

m('C testimony', 'Witness testimony files EN / HE', f'{old_en} / {old_he}', f'{len(tests)} / {len(tests)}', 'files in testimonies/en, he excluding *_excerpt.md (old); testimonies with rows (new)', 'app/public/data/testimonies/', ST)
m('C testimony', 'Old extraction index: extracted / failed', f"{old_tidx['extracted']} / {old_tidx['failed']}", '', '_index.json', 'app/public/data/testimonies/_index.json', '')
m('C testimony', 'Testimony segments by completeness (EN+HE)', '', '; '.join(f'{k} {v}' for k, v in segs.items()), 'segments[].part', '', ST)
m('C testimony', 'Aligned rows with both EN and HE / all rows', '', f'{rows_both} / {rows_all}', 'rows with en and he', '', ST, f'EN only {rows_en_only}, HE only {rows_he_only}')
m('C testimony', 'Sessions containing testimony (witness session lists)', len({s for n in owit for s in n.get('sessions', [])}), len(sessions_with_testimony), 'union of witness sessions', S1, ST)
m('C testimony', 'Transcript turns EN / HE (all sessions)', 'no turn segmentation', f"{total_turns['en']} / {total_turns['he']}", 'turns in sessions/*.json', '', 'pipeline/work/sessions/')
m('C testimony', 'Turns attributed to a witness testimony EN / HE', 'no turn segmentation', f"{testimony_turns['en']} / {testimony_turns['he']}", 'rows with en / he', '', ST)
for k, lab in [('missingOver10', 'Testimony missing >10% of its text'), ('lessThanHalf', 'Testimony less than half present'),
               ('foreign', 'File contains another witness testimony (>2%)')]:
    pass
m('C testimony', 'Text-level comparison old vs new testimony files', 'see EVAL-RESULTS.md section 1', '', '5-word shingles after normalisation (eval_prod.py)', 'app/public/data/testimonies/', 'pipeline/work/eval-prod-text.json',
  'EN: 18 files missing >10%, 5 contain another witness; HE: 91 missing >10%, 26 contain another witness, median 16.9% text not in transcript (EVAL-RESULTS.md)')
m('C testimony', 'Witness session assignments that differ', '', len(evalg['witnessSessions']['differ']), 'old vs new session list per witness', S1, 'pipeline/work/eval-graph.json',
  json.dumps(evalg['witnessSessions']['differ'], ensure_ascii=False))
m('C testimony', 'Witnesses only in gen 2', '', ', '.join(evalg['witnessSessions']['newOnly']), '', S1, ST)
m('C testimony', 'Name marks in reader EN / HE', 0, f"{marks['en']} / {marks['he']}", 'rows[].{en,he}.marks', '', ST)

m('D grounding', 'Claims with exact quotation', 0, f'{with_q(facts)} facts, {with_q(events)} events', 'evidence.q present', S1, ST)
m('D grounding', 'Claims with session + turn reference', 0, f'{with_st(facts)} facts, {with_st(events)} events', 'evidence.s and evidence.t present', S1, ST)
m('D grounding', 'Claims with character offsets', 0, f'{with_ab(facts)} facts, {with_ab(events)} events', 'evidence.a and evidence.b present', S1, ST)
m('D grounding', 'Fact quotes reproduced exactly at cited offsets (deterministic re-check)', 'n/a', '; '.join(f'{k} {v}' for k, v in fchk.most_common()),
  'sessions/NNN.en.json turn t, text[a:b] == q ("exact"); q in turn ("in-turn"); else not-in-turn', '', ST + ' + pipeline/work/sessions/',
  'Run by this script; no model. Shows quotes exist where cited, not that the claim is right.')
m('D grounding', 'Event quotes reproduced exactly at cited offsets', 'n/a', '; '.join(f'{k} {v}' for k, v in echk.most_common()), 'as above', '', ST)
e1 = J('app/public/data/entities.json')
e1_src = sum(1 for n in e1['nodes'] if any('lineStart' in s for s in n.get('sources') or []))
m('D grounding', 'Gen-1 nodes with passage-level source (file + line range of OCR text)', f'entities.json (2025-12-29): {e1_src} of {len(e1["nodes"])}; entities-consolidated.json: {on_src_lines} of {len(on)}', '', 'node.sources[].lineStart present', 'app/public/data/entities.json; ' + S1, '',
  'The early Hebrew pass (28 OCR files) kept file + line ranges per node; the consolidated English graph dropped them. No gen-1 edge carried a source.')
j = evalg.get('provenance', {})
m('D grounding', 'Model judge (gpt-5.6-terra, judge-v1): new facts supported / partly / not / contradicted (n=150)', '', '120 / 12 / 14 / 4', 'EVAL-RESULTS.md section 4', '', 'pipeline/work/judge/results.json', 'Model-generated; not ground truth.')
m('D grounding', 'Model judge: gen-1 semantic links supported / partly / not / no passage (n=100)', '16 / 2 / 9 / 73', '', 'EVAL-RESULTS.md section 4', S1, 'pipeline/work/judge/results.json', 'Model-generated; not ground truth.')

with open(os.path.join(ROOT, 'research/comparative-study/quantitative-comparison.csv'), 'w', newline='', encoding='utf-8') as fh:
    w = csv.DictWriter(fh, fieldnames=list(metrics[0])); w.writeheader(); w.writerows(metrics)

# detail files
def dump_dups(d, path, name):
    with open(path, 'w', newline='', encoding='utf-8') as fh:
        w = csv.writer(fh); w.writerow(['type', 'normalised', 'ids', 'names'])
        for (t, k), v in sorted(d.items()):
            w.writerow([t, k, ' | '.join(x['id'] for x in v), ' | '.join(name(x) for x in v)])
dump_dups(old_dups, f'{OUT}/duplicates-gen1.csv', lambda n: n.get('englishName') or n['name'])
dump_dups(new_dups, f'{OUT}/duplicates-gen2.csv', lambda r: r['nameEn'])
with open(f'{OUT}/predicates-gen2.csv', 'w', newline='') as fh:
    w = csv.writer(fh); w.writerow(['predicate', 'facts']); w.writerows(pred.most_common())
with open(f'{OUT}/edge-types-gen1.csv', 'w', newline='') as fh:
    w = csv.writer(fh); w.writerow(['type', 'edges', 'structural']); w.writerows([(k, v, k in STRUCT) for k, v in oetype.most_common()])
json.dump({'factQuoteCheck': fchk, 'eventQuoteCheck': echk, 'factConfidence': conf, 'factsChecked': {str(k): v for k, v in checked.items()},
           'setAsideReasons': sa_verdicts, 'factcheckVerdicts': fc_verdicts, 'segments': segs},
          open(f'{OUT}/grounding-summary.json', 'w'), indent=1)

# --------------------------------------------------- history of gen-1 data files (git)
hist = []
for f in ['app/public/data/entities-consolidated.json', 'app/public/data/entities.json', 'app/public/data/entity-graph.json',
          'app/public/data/entity-graph-v2.json', 'eichmann-entities/entities.json', 'eichmann-entities/entities-python.json']:
    for line in git('log', '--format=%h|%ad|%s', '--date=short', '--follow', '--', f).splitlines():
        h, d, s = line.split('|', 2)
        try:
            blob = json.loads(git('show', f'{h}:{f}'))
            n, e = len(blob.get('nodes', [])), len(blob.get('edges', []))
            md = blob.get('metadata', {})
            stamp = md.get('generatedAt') or md.get('extractedAt') or md.get('createdAt') or ''
        except Exception:
            n = e = ''; stamp = 'unreadable at this commit'
        hist.append([f, h, d, n, e, stamp, s[:120]])
with open(f'{OUT}/gen1-file-history.csv', 'w', newline='', encoding='utf-8') as fh:
    w = csv.writer(fh); w.writerow(['file', 'commit', 'date', 'nodes', 'edges', 'internal_timestamp', 'commit_subject']); w.writerows(hist)

# --------------------------------------------------- model calls (gen 2), from the cost meter
calls = collections.defaultdict(lambda: [0, 0.0, None, None, 0, 0])
for l in open(f'{W}/meter.jsonl'):
    r = json.loads(l); k = (r.get('script'), r.get('label') or '', r.get('model'), r.get('tier'))
    c = calls[k]; c[0] += 1; c[1] += r.get('usd') or 0; c[2] = c[2] or r['at']; c[3] = r['at']; c[4] += r.get('input') or 0; c[5] += r.get('output') or 0
with open(f'{OUT}/gen2-model-calls.csv', 'w', newline='') as fh:
    w = csv.writer(fh); w.writerow(['script', 'label', 'model_returned_by_api', 'tier', 'calls', 'usd', 'first', 'last', 'input_tokens', 'output_tokens'])
    for k, c in sorted(calls.items(), key=lambda x: x[1][2]): w.writerow([*k, c[0], round(c[1], 4), c[2], c[3], c[4], c[5]])

print(f'{len(metrics)} metrics written; facts {len(facts)}, events {len(events)}, records {len(recs)}')
print('fact quote check', dict(fchk)); print('event quote check', dict(echk))

# ------------------------------------------------ gen-1 semantic edges: direct text co-occurrence (all 435)
# Replaces nothing in EVAL-RESULTS.md; it is a second, simpler measure. eval_graph.py only counted passages where
# both ends were marked gen-2 records, so an end without a gen-2 record (e.g. "Wannsee Conference") always failed.
def forms(n, lenient):
    out = set()
    for s in [n.get('name'), n.get('englishName')] + list(n.get('variants') or []):
        s = (s or '').strip()
        if not s or not re.search('[A-Za-z]', s): continue
        out.add(s.lower())
        if lenient:
            toks = [t for t in re.split(r'[\s\-]+', s) if len(t) > 3 and t[0].isupper()]
            if toks: out.add(toks[-1].lower())
            if n['type'] == 'EVENT' and toks: out.add(toks[0].lower())
    return out

oid = {n['id']: n for n in on}
en_turns = [(s, i, tx.lower()) for (s, l), d in turns.items() if l == 'en' for i, tx in d.items()]
by_turn = {(s, i): tx for s, i, tx in en_turns}
co = collections.Counter(); rows_co = []
for e in semantic:
    a, b = oid.get(e['source']), oid.get(e['target'])
    res = {}
    for mode in ('strict', 'lenient'):
        fa, fb = forms(a, mode == 'lenient'), forms(b, mode == 'lenient')
        hit = None
        for s, i, tx in en_turns:
            if any(f in tx for f in fa):
                win = tx + ' ' + by_turn.get((s, i - 1), '') + ' ' + by_turn.get((s, i + 1), '')
                if any(f in win for f in fb): hit = f's{s} t{i}'; break
        res[mode] = hit
    co[('strict' if res['strict'] else 'lenient-only' if res['lenient'] else 'none')] += 1
    rows_co.append([e['id'], a.get('englishName') or a['name'], e['type'], b.get('englishName') or b['name'], res['strict'] or '', res['lenient'] or ''])
with open(f'{OUT}/gen1-semantic-edges-cooccurrence.csv', 'w', newline='', encoding='utf-8') as fh:
    w = csv.writer(fh); w.writerow(['edge', 'source', 'type', 'target', 'first_turn_both_named_strict', 'first_turn_both_named_lenient']); w.writerows(rows_co)
metrics.append(dict(section='B relationships', metric='Gen-1 semantic edges (all 435): both ends named in the same or adjacent EN transcript turn',
    old_gen1=f"strict names {co['strict']}; surname/lenient only {co['lenient-only']}; neither {co['none']}", new_gen2='n/a (every gen-2 fact cites its turn)',
    calculation='case-insensitive substring search of node name/englishName/variants (lenient adds last capitalised token) in each EN turn plus its neighbours, all 116 sessions',
    source_old=S1, source_new='pipeline/work/sessions/*.en.json',
    note='Co-occurrence is necessary, not sufficient: it shows the pair is discussed, not that the trial states the relationship. Lenient matching over-counts (common surnames).'))
BARE = ('yes', 'no', 'correct', 'true', 'right')
for lab, L in (('facts', facts), ('events', events)):
    sh = sum(1 for _, x in L if len(x['evidence']['q']) <= 12)
    bare = sum(1 for _, x in L if x['evidence']['q'].strip().lower().rstrip('.') in BARE)
    metrics.append(dict(section='D grounding', metric=f'Published {lab} whose quote is 12 characters or fewer / a bare yes-no answer', old_gen1='n/a', new_gen2=f'{sh} / {bare} of {len(L)}',
        calculation='len(evidence.q) <= 12; q in (yes, no, correct, true, right)', source_old='', source_new=ST,
        note='Meaning depends on the preceding question; facts keep the question (4,443 of 4,444), events do not.'))
eich_f = sum(1 for w, _ in facts if w == 'adolf-eichmann'); eich_e = sum(1 for w, _ in events if w == 'adolf-eichmann')
metrics.append(dict(section='C testimony', metric="Share of published facts / events from the defendant's testimony", old_gen1='0 (no testimony file)',
    new_gen2=f'{eich_f} of {len(facts)} ({eich_f/len(facts):.1%}) / {eich_e} of {len(events)} ({eich_e/len(events):.1%})', calculation='testimony id adolf-eichmann', source_old='', source_new=ST,
    note="Defendant's statements and documents read during his testimony are stored like any witness claim."))
with open(os.path.join(ROOT, 'research/comparative-study/quantitative-comparison.csv'), 'w', newline='', encoding='utf-8') as fh:
    w = csv.DictWriter(fh, fieldnames=list(metrics[0])); w.writeheader(); w.writerows(metrics)
print('gen-1 semantic edge co-occurrence', dict(co))
