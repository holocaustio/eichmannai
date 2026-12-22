#!/usr/bin/env python3
"""Pull the records behind case-studies.md. Read-only, no model calls.
   python3 research/comparative-study/scripts/case_studies.py  ->  data/case-studies-data.json"""
import json, os, glob, collections

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', '..'))
W = os.path.join(ROOT, 'pipeline/work')
R = {json.load(open(p))['id']: json.load(open(p)) for p in glob.glob(f'{W}/public/records/*.json')}
T = {os.path.basename(p)[:-5]: json.load(open(p)) for p in glob.glob(f'{W}/public/testimonies/*.json')}
turns = {}
for p in glob.glob(f'{W}/sessions/*.json'):
    d = json.load(open(p)); turns[(d['session'], d['lang'])] = {t['i']: t for t in d['turns']}
old = json.loads(__import__('subprocess').run(['git','-C',ROOT,'show','76a1598:app/public/data/entities-consolidated.json'],capture_output=True,text=True).stdout)
out = {}


def ref(ev):
    return {'witness': ev.get('w'), 'session': ev.get('s'), 'turn': ev.get('t'), 'chars': [ev.get('a'), ev.get('b')], 'quote': ev.get('q'),
            'url': f"https://theeichmanntrial.org/s/{ev.get('s')}"}


def first_per_witness(rec):
    seen = {}
    for ev in rec.get('evidence') or []:
        seen.setdefault(ev['w'], ref(ev))
    return seen


# 1 one place across independent testimonies
r = R['place-sobibor']
sob_events = [dict(eventWitness=e['witness'], type=e['type'], title=e['titleEn'], date=e.get('dateStart'), **ref(e['evidence'])) for e in r.get('events') or []]
out['1_place_across_witnesses'] = {'record': r['id'], 'nameHe': r['nameHe'], 'witnesses': r['witnesses'], 'mentions': r['mentions'],
                                   'firstQuotePerWitness': first_per_witness(r), 'events': sob_events,
                                   'gen1': [n for n in old['nodes'] if n.get('name') in ('Sobibor', 'Sobibór')][:1]}
g1 = out['1_place_across_witnesses']['gen1']
if g1:
    nid = g1[0]['id']; out['1_place_across_witnesses']['gen1_edges'] = collections.Counter(e['type'] for e in old['edges'] if nid in (e['source'], e['target']))
    out['1_place_across_witnesses']['gen1'] = {k: g1[0].get(k) for k in ('id', 'name', 'type', 'sessions', 'mentions')}

# 2 Eichmann's own testimony
e = T['adolf-eichmann']
out['2_eichmann_testimony'] = {'sessions': e['sessions'], 'rows': len(e['rows']), 'rowsEn': sum(1 for x in e['rows'] if x.get('en')), 'rowsHe': sum(1 for x in e['rows'] if x.get('he')),
                               'facts': len(e['facts']), 'events': len(e['events']), 'segmentsEn': len(e['segments']['en']),
                               'witnessesNamingEichmann': len(R['person-adolf-eichmann']['witnesses']),
                               'gen1_testimony_file': os.path.exists(f'{ROOT}/app/public/data/testimonies/en/Adolf_Eichmann.md'),
                               'predicates': collections.Counter(f['predicate'] for f in e['facts']).most_common(12),
                               'sampleFacts': [dict(claim=f"{f['subjectName']} {f['predicate']} {f['objectName']}", **ref(f['evidence'])) for f in e['facts'] if f['predicate'] in ('ORDERED', 'LED_BY', 'WORKED_AT')][:6]}

# 3 one exhibit referred to by several witnesses (and what resolution merged into it)
r = R['doc-t-37']
out['3_exhibit_T37'] = {'record': r['id'], 'aliases': r['aliases'], 'summaries': r['summaries'], 'witnesses': r['witnesses'], 'evidence': [ref(x) for x in r['evidence']]}

# 4 witnesses who appear in another witness's testimony
wit_entity = {t['entityId']: w for w, t in T.items() if t.get('entityId')}
cross = []
for w, t in T.items():
    for f in t['facts']:
        for side in ('subject', 'object'):
            o = f[side]
            if o in wit_entity and wit_entity[o] != w:
                cross.append(dict(speaker_=w, about=wit_entity[o], claim=f"{f['subjectName']} {f['predicate']} {f['objectName']}", **ref(f['evidence'])))
named_by_others = collections.Counter()
for ent, w in wit_entity.items():
    rr = R.get(ent)
    if rr: named_by_others[w] = sum(1 for x in rr['witnesses'] if x['id'] != w)
out['4_cross_witness'] = {'factsInvolvingAnotherWitness': len(cross), 'examples': cross[:12],
                          'witnessesNamedByMostOtherWitnesses': named_by_others.most_common(10)}

# 5 a sequence from independent testimonies: dated events in Hungary, 1944
hu = {'place-hungary', 'place-budapest'} | {k for k, v in R.items() if v['group'] == 'PLACE' and any(x.get('dir') == 'out' and x['predicate'] == 'LOCATED_IN' and x['other'] in ('place-hungary',) for x in v.get('facts') or [])}
seq = []
for w, t in T.items():
    for ev in t['events']:
        if (ev.get('dateStart') or '').startswith('1944') and ev.get('place') in hu:
            seq.append(dict(date=ev['dateStart'], speaker=w, type=ev['type'], title=ev['titleEn'], place=ev.get('placeName'), **ref(ev['evidence'])))
seq.sort(key=lambda x: x['date'])
out['5_sequence_hungary_1944'] = {'events': len(seq), 'witnesses': len({x['speaker'] for x in seq}), 'items': seq}

# 6 gen-1 semantic edges checked against the transcript
judge = json.load(open(f'{W}/judge/results.json'))
oldlinks = [x for x in judge if x['kind'] == 'oldlink']
out['6_gen1_semantic_edges'] = {'judged': len(oldlinks), 'verdicts': collections.Counter(x['verdict'] for x in oldlinks),
                                'examplesNoPassage': [x['claim'] for x in oldlinks if x['verdict'] == 'NO_PASSAGE'][:10],
                                'examplesSupported': [dict(claim=x['claim'], reason=x.get('reason')) for x in oldlinks if x['verdict'] == 'SUPPORTED'][:5],
                                'documentationNote': 'DOCUMENTATION.md, "Semantic Relationship Extraction with OpenAI": edges generated with gpt-4o from entity lists, prompt "You are an expert historian"'}

# 7 English/Hebrew alignment of one exchange
a = T['abraham-aviel']['rows']
out['7_aligned_row'] = [r for r in a if r.get('en') and r.get('he') and r['en'].get('marks') and r['he'].get('marks')][:3]

# 8 audio
au = json.load(open(f'{ROOT}/app/public/data/session-audio.json'))
named = sum(1 for v in au['witnesses'].values() if v.get('named'))
likely = sum(1 for v in au['witnesses'].values() if not v.get('named') and v.get('likely'))
out['8_audio'] = {'sessionsWithTapes': len(au['sessions']), 'tapes': sum(len(v) for v in au['sessions'].values()), 'witnessesMapped': len(au['witnesses']),
                  'witnessesNamedInTapeTitle': named, 'witnessesOnlyLikely': likely, 'example_israel_carmel': au['witnesses'].get('israel-carmel'),
                  'session24': au['sessions'].get('24'), 'source': au.get('source')}

# 9 gen-1 testimony files that hold other witnesses' words
ev = json.load(open(f'{W}/eval-prod-text.json'))
worst = sorted([x for x in ev if x['lang'] == 'he'], key=lambda x: -x.get('leak', 0))[:6]
out['9_gen1_contamination'] = [{k: x.get(k) for k in ('id', 'name', 'lang', 'prod', 'covers', 'leak', 'leakFrom', 'unfound')} for x in worst]
trunc = sorted([x for x in ev if x['lang'] == 'en'], key=lambda x: x.get('covers', 1))[:6]
out['9_gen1_truncation_en'] = [{k: x.get(k) for k in ('id', 'name', 'prodWords', 'newWords', 'covers')} for x in trunc]

# 10 resolution problems in gen 2
out['10_gen2_resolution'] = {k: {kk: R[k].get(kk) for kk in ('nameEn', 'nameHe', 'aliases', 'mentions', 'witnesses', 'resolvedBy', 'subtypes')}
                             for k in ('person-heinrich-himmler', 'person-heinrich-himmler-2', 'person-rudolf-hess', 'person-rudolf-hess-2', 'place-orthodox-jews', 'place-orthodox-jews-2') if k in R}

json.dump(out, open(f'{ROOT}/research/comparative-study/data/case-studies-data.json', 'w'), ensure_ascii=False, indent=1, default=dict)
for k, v in out.items(): print(k, json.dumps(v, ensure_ascii=False, default=dict)[:700], '\n')
