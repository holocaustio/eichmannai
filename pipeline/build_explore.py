"""The Explore page's graph, in the shape the page reads (nodes + edges), from the new records.

Nodes: every record (people, places, organisations, documents, named events), each witness,
and the trial's sessions. Edges: witness -> each name in their testimony (MENTIONED, with how
many times), and every checked fact between two records (its predicate). `core` marks what the
network view draws: witnesses and the records two or more witnesses name.
Writes pipeline/work/d1/50-explore.sql (doc key 'explore') and work/explore.json.
"""
import glob, json, os, sys
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from build_d1 import doc_sql  # noqa: E402

PUB = os.path.join(HERE, 'work/public')
OLD = os.path.join(HERE, '../app/public/data/entities-consolidated.json')
TYPE = {'PERSON': 'PERSON', 'FAMILY': 'PERSON', 'PLACE': 'LOCATION', 'ORG': 'ORGANIZATION', 'EVENT': 'EVENT', 'DOC': 'DOCUMENT', 'COLLECTIVE': 'GROUP', 'OBJECT': 'DOCUMENT', 'WORK': 'DOCUMENT'}

index = json.load(open(os.path.join(PUB, 'index.json')))
witnesses = index['witnesses']
own = {w['entityId']: w['id'] for w in witnesses if w.get('entityId')}
nodes, edges = [], []
wnode = {w['id']: f"witness:{w['id']}" for w in witnesses}
for w in witnesses:
    nodes.append({'id': wnode[w['id']], 'name': w['nameEn'], 'hebrewName': w['nameHe'], 'type': 'WITNESS', 'isWitness': True,
                  'witnessId': w['id'], 'sessions': w['sessions'], 'mentions': 0, 'core': True})
def nid(eid):
    return wnode[own[eid]] if eid in own else eid

recs = {}
for f in glob.glob(os.path.join(PUB, 'records/*.json')):
    r = json.load(open(f))
    recs[r['id']] = r
wit_mentions = {}
for r in recs.values():
    if r['id'] in own:
        continue
    sessions = sorted({e['s'] for e in r.get('evidence', [])})
    nodes.append({'id': r['id'], 'name': r['nameEn'], 'hebrewName': r.get('nameHe'), 'type': TYPE.get(r['group'], r['group']),
                  'mentions': r.get('mentions', 0), 'sessions': sessions, 'witnessCount': len(r.get('witnesses', [])),
                  'core': len(r.get('witnesses', [])) >= 2})
    for w in r.get('witnesses', []):
        if w['id'] in wnode:
            edges.append({'id': f"m:{w['id']}:{r['id']}", 'source': wnode[w['id']], 'target': r['id'], 'type': 'MENTIONED', 'n': w['n']})
            wit_mentions[w['id']] = wit_mentions.get(w['id'], 0) + w['n']
seen = set()
for r in recs.values():
    for fct in r.get('facts', []):
        if fct.get('dir') != 'out' or not fct.get('other') or fct['other'] not in recs:
            continue
        s, o = nid(r['id']), nid(fct['other'])
        key = (s, fct['predicate'], o)
        if s == o or key in seen:
            continue
        seen.add(key)
        edges.append({'id': f"f:{len(seen)}", 'source': s, 'target': o, 'type': fct['predicate']})
for n in nodes:
    if n.get('isWitness'):
        n['mentions'] = wit_mentions.get(n['witnessId'], 0)
# the court sessions, with their dates, from the archive's calendar
old = json.load(open(OLD))
for n in old['nodes']:
    if n.get('type') == 'SESSION':
        nodes.append({'id': n['id'], 'name': n['name'], 'type': 'SESSION', 'number': n.get('number'), 'date': n.get('date'), 'phase': n.get('phase'), 'mentions': n.get('mentions', 0)})

counts = {}
for n in nodes:
    counts[n['type']] = counts.get(n['type'], 0) + 1
doc = {'metadata': {'totalNodes': len(nodes), 'totalEdges': len(edges), 'typeCounts': counts,
                    'note': 'Every edge is backed by testimony: a witness naming a record, or a checked fact with its quote.'},
       'nodes': nodes, 'edges': edges}
os.makedirs(os.path.join(HERE, 'work/d1'), exist_ok=True)
json.dump(doc, open(os.path.join(HERE, 'work/explore.json'), 'w'), ensure_ascii=False)
with open(os.path.join(HERE, 'work/d1/50-explore.sql'), 'w') as f:
    f.write("DELETE FROM docs WHERE key = 'explore';\n")
    f.write(doc_sql('explore', doc))
core = {n['id'] for n in nodes if n.get('core')}
print(counts, 'edges', len(edges), 'core nodes', len(core), 'core edges', sum(1 for e in edges if e['source'] in core and e['target'] in core),
      'MB', round(os.path.getsize(os.path.join(HERE, 'work/explore.json')) / 1e6, 2))
