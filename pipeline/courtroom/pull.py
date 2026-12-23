#!/usr/bin/env python3
"""Copy the trial record out of the database into a local file, for building the courtroom's programme.

Read only. Reads the D1 database `eichmann-trial-*` over Cloudflare's API and writes
pipeline/work/courtroom/trial.sqlite (not committed).

  CLOUDFLARE_API_TOKEN=... python3 pipeline/courtroom/pull.py [database id]
"""
import concurrent.futures as cf, json, os, sqlite3, sys, urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
WORK = ROOT / 'pipeline' / 'work' / 'courtroom'
ACCOUNT = os.environ.get('CLOUDFLARE_ACCOUNT_ID', '8cc7d574e891da867fb2fd691d0c015d')


def database():
    if len(sys.argv) > 1:
        return sys.argv[1]
    text = (ROOT / 'app' / 'wrangler.staging.jsonc').read_text()
    return text.split('"database_id":')[1].split('"')[1]


def query(db, sql, *params):
    head = {'content-type': 'application/json', 'user-agent': 'curl/8'}
    if os.environ.get('CLOUDFLARE_API_TOKEN'):
        head['authorization'] = 'Bearer ' + os.environ['CLOUDFLARE_API_TOKEN']
    req = urllib.request.Request(f'https://api.cloudflare.com/client/v4/accounts/{ACCOUNT}/d1/database/{db}/query',
                                 data=json.dumps({'sql': sql, 'params': list(params)}).encode(), headers=head)
    for left in (2, 1, 0):
        try:
            return json.loads(urllib.request.urlopen(req, timeout=100).read())['result'][0]['results']
        except Exception:
            if not left:
                raise


def main():
    db = database()
    WORK.mkdir(parents=True, exist_ok=True)
    out = sqlite3.connect(WORK / 'trial.sqlite')
    out.executescript('DROP TABLE IF EXISTS turns; DROP TABLE IF EXISTS docs; CREATE TABLE turns(lang,session,i,speaker,kind,witness,text); CREATE TABLE docs(key PRIMARY KEY,json);')
    doc = lambda key: ''.join(r['json'] for r in query(db, 'SELECT json FROM docs WHERE key=? ORDER BY part', key))
    with cf.ThreadPoolExecutor(8) as pool:
        want = [(lang, r['session']) for lang in ('en', 'he') for r in query(db, 'SELECT DISTINCT session FROM turns WHERE lang=?', lang)]
        for (lang, s), rows in zip(want, pool.map(lambda a: query(db, 'SELECT i,speaker,kind,witness,text FROM turns WHERE lang=? AND session=? ORDER BY i', *a), want)):
            out.executemany('INSERT INTO turns VALUES(?,?,?,?,?,?,?)', [(lang, s, r['i'], r['speaker'], r['kind'], r['witness'], r['text']) for r in rows])
        listed = doc('witnesses')
        keys = ['t:' + w['id'] for w in json.loads(listed)]
        out.execute('INSERT INTO docs VALUES(?,?)', ('witnesses', listed))
        out.executemany('INSERT INTO docs VALUES(?,?)', zip(keys, pool.map(doc, keys)))
    out.commit()
    print(out.execute('SELECT lang,count(*) FROM turns GROUP BY 1').fetchall(), out.execute('SELECT count(*) FROM docs').fetchone())


if __name__ == '__main__':
    main()
