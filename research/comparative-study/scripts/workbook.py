#!/usr/bin/env python3
"""Reproducible validation sample for independent historical review.
   python3 research/comparative-study/scripts/workbook.py   (seed fixed: same rows every run)
Writes renana-validation-workbook.csv. Read-only; calls no model.
Automated columns are labelled by origin: 'deterministic' (string check by this script) or 'model:<name>' (a stored
judgment from the pipeline run of 2026-12-04, not ground truth). Reviewer columns are left blank."""
import csv, glob, json, os, random, re, collections

SEED = 20261221
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', '..'))
W = os.path.join(ROOT, 'pipeline/work')
rnd = random.Random(SEED)
R = {json.load(open(p))['id']: json.load(open(p)) for p in sorted(glob.glob(f'{W}/public/records/*.json'))}
T = {os.path.basename(p)[:-5]: json.load(open(p)) for p in sorted(glob.glob(f'{W}/public/testimonies/*.json'))}
turns = {}
for p in glob.glob(f'{W}/sessions/*.json'):
    d = json.load(open(p)); turns[(d['session'], d['lang'])] = {t['i']: t['text'] for t in d['turns']}
fc = {**json.load(open(f'{W}/factcheck.json')), **json.load(open(f'{W}/factcheck-judged.json'))}
judge = json.load(open(f'{W}/judge/results.json'))
# EN turn -> aligned HE turn, per witness
he_of = {}
for w, t in T.items():
    for r in t['rows']:
        if r.get('en') and r.get('he'): he_of[(r['en']['s'], r['en']['i'])] = (r['he']['s'], r['he']['i'], r['he']['text'])

rows = []


def link(w, s, t, lang='en'):
    return f'https://theeichmanntrial.org/t/{w}#s{s}-t{t}-{lang}' if w else f'https://theeichmanntrial.org/s/{s}#s{s}-t{t}-{lang}'


def qcheck(ev):
    tx = turns.get((ev.get('s'), 'en'), {}).get(ev.get('t'))
    if tx is None: return 'turn not found'
    if tx[ev.get('a', 0):ev.get('b', 0)] == ev.get('q'): return 'quote at cited offsets'
    return 'quote in turn' if ev.get('q') and ev['q'] in tx else 'QUOTE NOT FOUND'


def add(stratum, gen, rid, claim, ev=None, nameHe='', model='', model_note='', extra=''):
    ev = ev or {}
    he = he_of.get((ev.get('s'), ev.get('t')))
    rows.append({
        'item': f'{len(rows) + 1:03d}', 'stratum': stratum, 'generation': gen, 'record_id': rid, 'claim_or_name': claim, 'name_he': nameHe,
        'quote_en': ev.get('q', ''), 'turn_text_en': turns.get((ev.get('s'), 'en'), {}).get(ev.get('t'), '') if ev else '',
        'turn_text_he_aligned': he[2] if he else '', 'witness': ev.get('w', ''), 'session': ev.get('s', ''), 'turn_en': ev.get('t', ''),
        'turn_he': he[1] if he else '', 'chars': f"{ev['a']}-{ev['b']}" if 'a' in ev else '', 'open_in_reader': link(ev.get('w'), ev['s'], ev['t']) if ev.get('s') else '',
        'auto_quote_check (deterministic)': qcheck(ev) if ev.get('q') else '', 'auto_model_verdict': model, 'auto_model_note': model_note, 'context': extra,
        'R_correct (Y/N/Partly/Cannot tell)': '', 'R_evidence_relevant (Y/N)': '', 'R_context_preserved (Y/N)': '', 'R_attribution_correct (Y/N)': '',
        'R_translation_correct (Y/N/NA)': '', 'R_historically_ambiguous (Y/N)': '', 'R_confidence (1-5)': '', 'R_notes': ''})


# entity records: is this a real, correctly typed entity, and does the quote name it?
for group, n in (('PERSON', 15), ('PLACE', 10), ('ORG', 10), ('DOC', 8), ('EVENT', 5)):
    pool = sorted(k for k, r in R.items() if r['group'] == group and r.get('evidence') and not r.get('witnessId'))
    for k in rnd.sample(pool, n):
        r = R[k]; ev = rnd.choice(r['evidence'])
        add(f'entity:{group}', 'gen2', k, f"{r['nameEn']} [{group}{'/' + ','.join(r.get('subtypes') or []) if r.get('subtypes') else ''}]", ev, r.get('nameHe') or '',
            f"model:gpt-6-luna (resolve)" if (r.get('resolvedBy') or '').startswith('model') else '', r.get('resolvedBy') or '',
            f"aliases: {'; '.join(r.get('aliases') or [])[:300]} | witnesses: {len(r['witnesses'])} | mentions: {r['mentions']}")

# facts (relationships), stratified by the extractor's own confidence
facts = [(w, f) for w, t in sorted(T.items()) for f in t['facts']]
by_conf = collections.defaultdict(list)
for wf in facts: by_conf[wf[1].get('confidence')].append(wf)
for conf, n in (('HIGH', 15), ('MEDIUM', 6), ('LOW', 4)):
    for w, f in rnd.sample(by_conf[conf], n):
        ev = f['evidence']
        key = f"{w}|{ev['s']}|{ev['t']}|{ev['a']}|{f['subjectName']}|{f['predicate']}|{f['objectName']}"
        v = fc.get(key)
        add(f'fact:{conf}', 'gen2', f"{f['subject']} -> {f['object']}", f"{f['subjectName']} — {f['predicate']} — {f['objectName']}", ev,
            model=f"model:gpt-6-luna (factcheck-v3): {v['verdict']}" if v else 'model:gpt-6-luna (factcheck-v3): kept (key not matched)',
            model_note=(v or {}).get('reason', ''), extra=f"question: {(f.get('question') or {}).get('text', '') if isinstance(f.get('question'), dict) else (f.get('question') or '')}")

# dated events from testimony
evs = [(w, e) for w, t in sorted(T.items()) for e in t['events'] if e.get('dateStart')]
for w, e in rnd.sample(evs, 10):
    add('event:dated', 'gen2', e['id'], f"{e['titleEn']} ({e['type']}, {e['dateStart']}{', ' + e['placeName'] if e.get('placeName') else ''})", e['evidence'],
        extra=e.get('summaryEn', ''))

# Hebrew name marks: does the marked Hebrew span name the same entity as the English?
marks = []
for w, t in sorted(T.items()):
    for r in t['rows']:
        if r.get('he') and r.get('en'):
            for a, b, ent, *_ in r['he'].get('marks') or []:
                marks.append((w, r, a, b, ent))
for w, r, a, b, ent in rnd.sample(marks, 10):
    e = R.get(ent, {})
    ev = {'w': w, 's': r['en']['s'], 't': r['en']['i'], 'q': ''}
    add('translation:he-mark', 'gen2', ent, f"HE span \"{r['he']['text'][a:b]}\" = {e.get('nameEn', ent)}", ev, e.get('nameHe') or '',
        extra=f"HE turn s{r['he']['s']} t{r['he']['i']} chars {a}-{b}")

# testimony boundaries
segs = [(w, lang, s) for w, t in sorted(T.items()) for lang in ('en',) for s in t['segments'][lang]]
for w, lang, s in rnd.sample(segs, 8):
    ev = {'w': w, 's': s['session'], 't': s['startTurn'], 'q': ''}
    add('testimony:boundary', 'gen2', w, f"{T[w]['nameEn']}: testimony {s['part']} session {s['session']} turns {s['startTurn']}-{s['endTurn']}", ev,
        model=f"model:{s.get('decidedBy')} (boundaries-v2), confidence {s.get('confidence')}",
        extra=f"first turn: {turns.get((s['session'], 'en'), {}).get(s['startTurn'], '')[:200]} || last turn: {turns.get((s['session'], 'en'), {}).get(s['endTurn'], '')[:200]}")

# gen-1 semantic edges: is there any testimony basis?
old = json.loads(__import__('subprocess').run(['git','-C',ROOT,'show','76a1598:app/public/data/entities-consolidated.json'],capture_output=True,text=True).stdout)
names = {n['id']: n.get('englishName') or n['name'] for n in old['nodes']}
nm = {n['id']: n['name'] for n in old['nodes']}
sem = [e for e in old['edges'] if e.get('semantic')]
jl = {x['claim']: x for x in judge if x['kind'] == 'oldlink'}
for e in rnd.sample(sem, 10):
    claim = f"{names.get(e['source'], e['source'])} — {e['type']} — {names.get(e['target'], e['target'])}"
    alt = f"{nm.get(e['source'], e['source'])} — {e['type']} — {nm.get(e['target'], e['target'])}"
    j = jl.get(claim) or jl.get(alt)
    add('gen1:semantic-edge', 'gen1', e['id'], claim, model=f"model:gpt-5.6-terra (judge-v1): {j['verdict']}" if j else '',
        model_note=(j or {}).get('reason', ''), extra='gen-1 edge carries no quote or source; generated by gpt-4o from entity lists (DOCUMENTATION.md)')

# gen-2 merges made by a model: are these the same entity?
merged = sorted(k for k, r in R.items() if (r.get('resolvedBy') or '').startswith('model') and len(r.get('aliases') or []) >= 1)
for k in rnd.sample(merged, 8):
    r = R[k]
    add('resolution:model-merge', 'gen2', k, f"{r['nameEn']} = {' = '.join(r['aliases'][:6])}", rnd.choice(r['evidence']) if r.get('evidence') else None,
        r.get('nameHe') or '', 'model:gpt-6-luna (resolve)', r['resolvedBy'])

out = os.path.join(ROOT, 'research/comparative-study/renana-validation-workbook.csv')
with open(out, 'w', newline='', encoding='utf-8-sig') as fh:
    w = csv.DictWriter(fh, fieldnames=list(rows[0])); w.writeheader(); w.writerows(rows)
print(len(rows), 'rows', collections.Counter(r['stratum'] for r in rows))
print(collections.Counter(r['auto_quote_check (deterministic)'] for r in rows))
