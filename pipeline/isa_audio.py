"""Index the Eichmann trial recordings on the Israel State Archives YouTube channel.

The archive (@israelarchive) has uploaded the trial's sound recordings, plus some filmed
sessions, among ~4,700 other videos. Titles are inconsistent: some name the session and the
time of day ("ישיבה 24-אחה"צ. ..."), some only quote the transcript, some are just an archive
number. This script finds every trial upload, tells audio from film, and places each one in
the trial: session, morning/afternoon, the stretch of the Hebrew protocol it covers, and the
witnesses heard in it.

How each upload is placed
  1. Candidates: the archive's "משפט אייכמן" playlist, every title that names the trial or a
     session, and everything in the stretches of the channel's upload history where the trial
     uploads sit (so oddly titled ones are not missed).
  2. Audio or film: YouTube keeps three frames from each video (at 25/50/75%). Audio uploads
     show the archive's logo or framed stock photos; filmed sessions show full-frame courtroom
     footage. Frames are classified by layout, and a frame that matches a photo used across
     many audio uploads counts as a photo.
  3. Session: read from the title where it says so, and checked against the text. The title
     and description usually quote the protocol, so their word 4-grams are looked up in our
     Hebrew session text (pipeline/work/sessions/*.he.json); the session with the most hits,
     and the turns they fall in, place the upload. Where the title and the text disagree the
     row is flagged.
  4. Witnesses: the matched turns are mapped to the witness boundaries in
     pipeline/work/boundaries/*.he.json.

Stages (cached under pipeline/work/isa/, so a re-run only fetches what is new):
  python3 pipeline/isa_audio.py list      channel + playlists via yt-dlp --flat-playlist
  YT_API_KEY=... python3 pipeline/isa_audio.py api   descriptions via the YouTube Data API (fast)
  python3 pipeline/isa_audio.py describe  descriptions from the watch pages (slow, throttled;
                                          YouTube rate-limits; re-run to resume)
  python3 pipeline/isa_audio.py frames    the three frames per candidate, classified
  python3 pipeline/isa_audio.py build     the index -> datawork/isa-audio/
  python3 pipeline/isa_audio.py all
"""
import collections, glob, json, os, re, subprocess, sys, time, urllib.request, concurrent.futures as cf
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
W = ROOT / 'pipeline/work/isa'
OUT = ROOT / 'datawork/isa-audio'
SESS = ROOT / 'pipeline/work/sessions'
BOUND = ROOT / 'pipeline/work/boundaries'
TESTI = ROOT / 'pipeline/work/testimonies'
PARTNER = ROOT / 'app/public/data/session-videos.json'
CHANNEL = 'https://www.youtube.com/@israelarchive'
TRIAL_PL = 'PL12783A32DBA52BC1'          # "משפט אייכמן-Eichmann Trial"
INTERROG_PL = 'PLYj_GrkJgmYLxDQrFfoKXGEu2m85bMuHl'  # "חקירת אייכמן": the 1960 police interrogation, not the trial
UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126 Safari/537.36'

TRIAL_WORDS = re.compile(r'אייכמן|ישיבה|ישיבות|Eichmann|eichmann|Yeshiva|האוזנר|סרבציוס|סרוואציוס|לנדוי|לנדאו|אב"ד|בעמ\'')
RELATED = re.compile(r'החקירה המשטרתית|\(חקירת\)|לשכה 06|חקירת אייכמן|לכידתו|בן גוריון על|ZDF|2DF|ששה מיליון קטגורים|מתנדבי')
NOT_TRIAL = re.compile(r'חקירת אדולף|ועדת|ועדה|מלחמת|כנסת|פרוטוקול הועדה|ארגנטינה|תמלול ישיבת')


def load(p, default=None):
    p = Path(p)
    return json.loads(p.read_text()) if p.exists() else default


# ---------- stage 1: list ----------
def stage_list():
    W.mkdir(parents=True, exist_ok=True)
    def flat(url, out):
        r = subprocess.run(['yt-dlp', '--flat-playlist', '-J', url], capture_output=True, text=True)
        (W / out).write_text(r.stdout)
        print(out, len(json.loads(r.stdout).get('entries') or []))
    flat(f'{CHANNEL}/videos', 'ch_videos.json')
    flat(f'https://www.youtube.com/playlist?list={TRIAL_PL}', f'pl_{TRIAL_PL}.json')
    flat(f'https://www.youtube.com/playlist?list={INTERROG_PL}', f'pl_{INTERROG_PL}.json')
    flat('https://www.youtube.com/@TheEichmannTrial/videos', 'partner_ch.json')


def channel():
    return load(W / 'ch_videos.json')['entries']


def candidates():
    d = channel()
    ids = {x['id'] for x in load(W / f'pl_{TRIAL_PL}.json')['entries']}
    for i, e in enumerate(d):
        # the trial uploads sit in these stretches of the upload history (newest first)
        desc = (load(W / 'meta2' / f"{e['id']}.json", {}) or {}).get('description') or ''
        if TRIAL_WORDS.search(e.get('title') or '') or re.search(r'אייכמן|Eichmann', desc) or i < 1300 or 2700 <= i < 3000 or 3400 <= i < 3700:
            ids.add(e['id'])
    return sorted(ids)


# ---------- stage 2: describe ----------
def _walk(o, key):
    if isinstance(o, dict):
        for k, v in o.items():
            if k == key:
                yield v
            yield from _walk(v, key)
    elif isinstance(o, list):
        for v in o:
            yield from _walk(v, key)


def describe_one(vid):
    f = W / 'meta2' / f'{vid}.json'
    if f.exists():
        return 'cached'
    req = urllib.request.Request(f'https://www.youtube.com/watch?v={vid}&hl=he', headers={'User-Agent': UA, 'Accept-Language': 'he,en;q=0.8'})
    h = urllib.request.urlopen(req, timeout=40).read().decode('utf-8', 'replace')
    m = re.search(r'var ytInitialData\s*=\s*(\{.+?\});</script>', h)
    if not m:
        raise RuntimeError('blocked' if 'sorry' in h[:3000].lower() else 'no data')
    j = json.loads(m.group(1))
    desc = next((x.get('content') for x in _walk(j, 'attributedDescription') if isinstance(x, dict)), None)
    title, date = None, None
    for r in _walk(j, 'videoPrimaryInfoRenderer'):
        title = ''.join(t.get('text', '') for t in r.get('title', {}).get('runs', []))
        date = r.get('dateText', {}).get('simpleText')
        break
    f.write_text(json.dumps({'id': vid, 'title': title, 'description': desc, 'dateText': date}, ensure_ascii=False))
    return 'ok'


def stage_describe(limit=None):
    (W / 'meta2').mkdir(parents=True, exist_ok=True)
    todo = [v for v in trial_ids_for_describe() if not (W / 'meta2' / f'{v}.json').exists()]
    print('to describe', len(todo))
    for n, vid in enumerate(todo[:limit]):
        for attempt in range(4):
            try:
                describe_one(vid)
                break
            except Exception as e:  # 429 / captcha: back off
                print(vid, e, flush=True)
                if attempt == 3:
                    print('YouTube is blocking; stopping. Re-run later to resume.')
                    return
                time.sleep(120 * (attempt + 1))
        time.sleep(3)
        if n % 50 == 0:
            print(n, flush=True)


def stage_api():
    """Descriptions, exact durations and publish dates from the YouTube Data API (50 per call).
    Needs YT_API_KEY in the environment; never stored."""
    key = os.environ['YT_API_KEY']
    (W / 'meta2').mkdir(parents=True, exist_ok=True)
    ids = [e['id'] for e in channel()]   # the whole channel: cheap, and catches trial uploads outside the usual stretches
    n = 0
    for k in range(0, len(ids), 50):
        batch = ids[k:k + 50]
        url = 'https://www.googleapis.com/youtube/v3/videos?part=snippet,contentDetails&maxResults=50&id=' + ','.join(batch)
        req = urllib.request.Request(url, headers={'X-Goog-Api-Key': key})
        j = json.loads(urllib.request.urlopen(req, timeout=60).read())
        for it in j.get('items', []):
            sn = it['snippet']
            dur = it['contentDetails'].get('duration', '')
            m = re.match(r'P(?:(\d+)D)?T?(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?', dur)
            secs = sum(int(x or 0) * f for x, f in zip(m.groups(), (86400, 3600, 60, 1))) if m else None
            (W / 'meta2' / f"{it['id']}.json").write_text(json.dumps({
                'id': it['id'], 'title': sn.get('title'), 'description': sn.get('description'),
                'published': sn.get('publishedAt'), 'duration': secs, 'via': 'api'}, ensure_ascii=False))
            n += 1
    print('described via API', n, 'of', len(ids))


def trial_ids_for_describe():
    # only what may be trial: playlist members and titles with trial words, minus clear non-trial
    T = {e['id']: e for e in channel()}
    pl = {x['id'] for x in load(W / f'pl_{TRIAL_PL}.json')['entries']}
    return [v for v in candidates() if v in pl or (TRIAL_WORDS.search(T.get(v, {}).get('title', '')) and not NOT_TRIAL.search(T.get(v, {}).get('title', '')))]


# ---------- stage 3: frames ----------
def frame_type(p):
    import numpy as np
    from PIL import Image
    try:
        im = Image.open(p).convert('RGB')
    except Exception:
        return None
    a = np.asarray(im, dtype=float)
    g = a.mean(axis=2)
    sat = (a.max(axis=2) - a.min(axis=2))
    if (g > 225).mean() > 0.25 and (sat > 60).mean() > 0.02:
        return 'logo'                       # the archive's logo card
    if g.mean() < 35 and 0.005 < (g > 180).mean() < 0.12 and ((g > 60) & (g < 170)).mean() < 0.03:
        return 'slate'                      # "EICHMANN TRIAL / NTSC-PAL" film slate
    cols = np.where((g > 40).mean(axis=0) > 0.15)[0]
    rows = np.where((g > 40).mean(axis=1) > 0.15)[0]
    if len(cols) == 0 or len(rows) == 0:
        return 'black'
    if (cols[-1] - cols[0] + 1) / g.shape[1] < 0.8:
        return 'photo'                      # a framed still on black
    if sat[g > 40].mean() > 12:
        return 'photo'                      # tinted (sepia) print, not the grey film
    return 'footage'


def stage_frames():
    import imagehash
    from PIL import Image
    (W / 'thumbs').mkdir(parents=True, exist_ok=True)
    def one(vid):
        out = {}
        for f in ('hqdefault', '1', '2', '3'):
            p = W / 'thumbs' / f'{vid}_{f}.jpg'
            try:
                if not p.exists():
                    p.write_bytes(urllib.request.urlopen(f'https://i.ytimg.com/vi/{vid}/{f}.jpg', timeout=30).read())
                out[f] = {'phash': str(imagehash.phash(Image.open(p))), 'type': frame_type(p)}
            except Exception:
                out[f] = None
        return vid, out
    with cf.ThreadPoolExecutor(12) as ex:
        res = dict(ex.map(one, candidates()))
    (W / 'frames.json').write_text(json.dumps(res))
    print('frames', len(res))


# ---------- matching ----------
NIQ = re.compile(r'[֑-ׇ]')


def words(s):
    s = NIQ.sub('', s or '').replace('״', '"').replace('׳', "'")
    return re.sub(r'[^\w֐-׿]+', ' ', s).split()


class Protocol:
    """Word 4-grams of the Hebrew protocol -> (session, turn)."""
    def __init__(self, n=4):
        self.n, self.turns, g = n, {}, collections.defaultdict(set)
        for f in sorted(SESS.glob('*.he.json')):
            d = json.loads(f.read_text())
            self.turns[d['session']] = len(d['turns'])
            for t in d['turns']:
                w = words(t['text'])
                for k in range(len(w) - n + 1):
                    g[' '.join(w[k:k + n])].add((d['session'], t['i']))
        self.g = {k: v for k, v in g.items() if len({s for s, _ in v}) <= 3}   # drop boilerplate

    def match(self, text):
        w = words(text)
        hits, pos = collections.Counter(), collections.defaultdict(list)
        for k in range(len(w) - self.n + 1):
            v = self.g.get(' '.join(w[k:k + self.n]))
            if not v:
                continue
            for s in {s for s, _ in v}:
                hits[s] += 1
            for s, i in v:
                pos[s].append(i)
        if not hits:
            return None
        (s, c), *rest = hits.most_common(3)
        p = sorted(pos[s])
        return {'session': s, 'hits': c, 'runnerUp': rest[0][1] if rest else 0,
                'turnFrom': p[0], 'turnTo': p[-1], 'turnMid': p[len(p) // 2]}


def strong(m):
    return m and m['hits'] >= 3 and m['hits'] >= 2.5 * max(1, m['runnerUp'])


# ---------- title parsing ----------
def title_sessions(t):
    t = t or ''
    found = []
    for pat in (r'(?:[יh]?שי?ב(?:ה|ות|ת))\s*(?:מס[\'׳.]*\s*|מספר\s*)?(\d{1,3}(?:\s*[+,ו]\s*\d{1,3})*)', r'מספר ישיבה\s*(\d{1,3})',
                r'Session(?:s)?\s*(?:No\.?\s*)?(\d{1,3}(?:\s*-\s*\d{1,3})?)', r'Yeshiva\s*(\d{1,3})', r'^משפט אייכמן[\s-]*(\d{1,3})\b'):
        for m in re.finditer(pat, t):
            g = m.group(1)
            if re.search(r'\d+\s*-\s*\d+', g) and 'Session' in m.group(0):
                a, b = map(int, re.findall(r'\d+', g))
                found += list(range(a, b + 1))
            else:
                found += [int(x) for x in re.findall(r'\d+', g)]
    return sorted({n for n in found if 1 <= n <= 121})


def time_of_day(t):
    t = t or ''
    parts = []
    if re.search(r'בוקר|לפנה"צ|לפני הצהריים|Morning', t):
        parts.append('morning')
    if re.search(r'אחה"צ|אחה״צ|אחר הצהריים|אחר-הצהריים|Afternoon', t):
        parts.append('afternoon')
    if re.search(r'ערב|Evening', t):
        parts.append('evening')
    return parts


def part_no(t):
    """The archive's part number in film titles: '... ישיבת בוקר 2', '(2)', 'סרט 3', 'חלק ב'."""
    t = t or ''
    m = re.search(r'(?:ישיבת (?:בוקר|אחר הצהריים|ערב)|ישיבה מספר \d+)\s+\(?(\d)\)?\s*$', t) or re.search(r'\((\d)\)\s*$', t) or re.search(r'(?:סרט|חלק|קלטת)\s*(\d+)', t) or re.search(r'ישיבה\D{0,12}\d+\D+?\s(\d)\s*$', t)
    return int(m.group(1)) if m else None


def pages(t):
    return [int(x) for x in re.findall(r'עמ[\'׳]\s*(\d{3,4})', t or '')]


# ---------- stage 4: build ----------
def witness_segments():
    seg = collections.defaultdict(list)
    names = {}
    for f in TESTI.glob('*.json'):
        d = json.loads(f.read_text())
        names[d['witnessId']] = (d.get('english'), d.get('hebrew'))
    for f in BOUND.glob('*.he.json'):
        d = json.loads(f.read_text())
        for s in d.get('segments') or []:
            seg[d['session']].append((s['startTurn'], s['endTurn'], s['witnessId']))
    return seg, names


ALIAS = {7: 6, 8: 6, 116: 115, 117: 115, 118: 115}   # sittings our record holds under another session

# Parts of the trial that are not a witness's testimony, by session (our record's numbering).
PROCEEDINGS = [
    ('preliminaries', 'Preliminary arguments on the court’s jurisdiction', range(1, 6)),
    ('opening', 'Arraignment and the Attorney General’s opening speech', [6]),
    ('closing-prosecution', 'Closing speech for the prosecution (Hausner)', range(110, 114)),
    ('closing-defence', 'Closing speech for the defence (Servatius)', [114]),
    ('judgment', 'The Judgment', [115]),
    ('compensation', 'Application for compensation', [119]),
    ('sentence-arguments', 'Arguments on the sentence', [120]),
    ('sentence', 'The sentence', [121]),
]


def _spans(tapes, n, anchor):
    """Turn spans for a session's tapes in recording order. Tapes that quote the protocol are
    fixed at the quoted turns; the tapes between two fixed ones share the gap by length."""
    out = {}
    idx = [i for i, r in enumerate(tapes) if anchor(r)]
    bounds = [(-1, (0, 0))] + [(i, anchor(tapes[i])) for i in idx] + [(len(tapes), (n, n))]
    for (i0, an0), (i1, an1) in zip(bounds, bounds[1:]):
        if 0 <= i0 < len(tapes):
            out[tapes[i0]['id']] = an0
        mid = tapes[i0 + 1:i1]
        if not mid:
            continue
        lo = an0[1] + 1 if i0 >= 0 else 0
        hi = an1[0] - 1 if i1 < len(tapes) else n - 1
        lo, hi = min(lo, hi), max(lo, hi)
        tot, acc = sum(r['duration'] or 1 for r in mid), 0
        for r in mid:
            dd = r['duration'] or 1
            a = lo + int((hi - lo + 1) * acc / tot)
            b = lo + int((hi - lo + 1) * (acc + dd) / tot) - 1
            acc += dd
            out[r['id']] = (a, max(a, b))
    return out


def estimate_spans(rows, P, seg, names):
    """Which witnesses each audio tape holds, without listening to it.

    Within a session the archive's item codes (base-36, in the descriptions) run in recording
    order, so the session's tapes are ordered by code. Tapes whose description quotes the
    protocol are fixed at those turns; the others share the gaps between them by length.
    Checked by hiding each quoting tape in turn and predicting it: the witness speaking at the
    quoted line is among the predicted witnesses for 120 of 131 tapes (92%), about 1.1 witnesses per tape.
    Witnesses named in a description or matched by quoted text are 'exact'; the rest 'estimated'."""
    by = collections.defaultdict(list)
    for r in rows:
        if r['category'] == 'trial' and r['media'] == 'audio' and r['session']:
            r['recordSession'] = ALIAS.get(r['session'], r['session'])
            by[r['recordSession']].append(r)
    for S, tapes in by.items():
        n = P.turns.get(S)
        tapes.sort(key=lambda r: (int(r['itemCode'], 36) if r['itemCode'] else 10 ** 12, r['uploadOrder']))
        sp = _spans(tapes, n, lambda r: (r['match']['turnFrom'], r['match']['turnTo']) if r['match'] else None) if n else {}
        # a quoting tape holds far more than the lines it quotes: widen it to its expected
        # length (turns per second of this session's audio) around the quoted lines
        rate = n / max(1, sum(r['duration'] or 0 for r in tapes)) if n else 0
        for r in tapes:
            if r['match'] and r['id'] in sp:
                qa, qb = sp[r['id']]
                half = max(0, int((r['duration'] or 0) * rate) - (qb - qa)) // 2
                sp[r['id']] = (max(0, qa - half), min(n - 1, qb + half))
        for r in tapes:
            r['estTurns'] = list(sp[r['id']]) if r['id'] in sp else None
            exact = {w['id'] for w in r['witnesses']}
            for w in r['witnesses']:
                w['how'] = r['witnessesFrom'] or 'exact'
            if r['estTurns']:
                a, b = r['estTurns']
                r['witnesses'] += [{'id': w, 'en': (names.get(w) or (None,))[0], 'he': (names.get(w) or (None, None))[1], 'how': 'estimated'}
                                   for x, y, w in seg.get(S, []) if x <= b and y >= a and w not in exact]
            r['proceedings'] = [k for k, _, ss in PROCEEDINGS if S in ss]


def stage_build():
    OUT.mkdir(parents=True, exist_ok=True)
    ch = channel()
    order = {e['id']: i for i, e in enumerate(ch)}          # 0 = newest upload
    T = {e['id']: e for e in ch}
    pl = {x['id'] for x in load(W / f'pl_{TRIAL_PL}.json')['entries']}
    frames = load(W / 'frames.json', {})
    meta = {Path(f).stem: json.loads(Path(f).read_text()) for f in glob.glob(str(W / 'meta2' / '*.json'))}
    P = Protocol()
    seg, names = witness_segments()

    # photo pool: frame hashes shared by many uploads are stock photos, not footage
    import imagehash
    reps, members = [], []
    stills = {v for v, fr in frames.items() if any((fr.get(k) or {}).get('type') in ('logo', 'photo') for k in ('1', '2', '3'))}
    for v, fr in frames.items():
        if v not in stills:
            continue
        for k in ('1', '2', '3'):
            if fr.get(k):
                h = imagehash.hex_to_hash(fr[k]['phash'])
                for n, r in enumerate(reps):
                    if r - h <= 8:
                        members[n].add(v)
                        break
                else:
                    reps.append(h)
                    members.append({v})
    pool = [reps[n] for n in range(len(reps)) if len(members[n]) >= 5]

    def media(v):
        fr = frames.get(v) or {}
        types = []
        for k in ('1', '2', '3'):
            x = fr.get(k)
            if not x:
                continue
            t = x['type']
            if t == 'footage' and any(r - imagehash.hex_to_hash(x['phash']) <= 8 for r in pool):
                t = 'photo'   # a stock photo shown full-frame
            types.append(t)
        if 'slate' in types or types.count('footage') >= 2:
            return 'film', types
        if types and 'footage' not in types:
            return 'audio', types
        return ('unclear' if types else 'unknown'), types

    rows = []
    for v in candidates():
        e = T.get(v, {'id': v, 'title': (meta.get(v) or {}).get('title') or '', 'duration': None})
        title = (meta.get(v) or {}).get('title') or e.get('title') or ''
        desc = (meta.get(v) or {}).get('description') or ''
        desc = desc.split('לאתר ארכיון המדינה')[0].strip()
        if NOT_TRIAL.search(title):
            continue
        ts = title_sessions(title)
        m = P.match(title + '\n' + desc)
        in_pl = v in pl
        is_trial = in_pl or bool(ts) or strong(m) or bool(re.search(r'אייכמן|Eichmann', title))
        if not is_trial:
            continue
        kind, ftypes = media(v)
        related = bool(RELATED.search(title)) and not ts
        dur = (meta.get(v) or {}).get('duration') or e.get('duration')
        if dur and dur < 700 and re.search(r'Israel State Archives|Witnesses at|Verdict -|Opening Session of', title):
            kind = 'compilation'   # the archive's short English montages
        # decide the session
        # The archive often labels a whole tape by the morning sitting's number, while the court
        # numbered every sitting; a strong match to the protocol text wins over the title. Weak
        # matches (or the Judgment, whose Hebrew text we do not hold) keep the title, flagged.
        session, how, flag = None, None, None
        if strong(m) and (not ts or m['session'] in ts):
            session, how = m['session'], 'text' + ('+title' if ts else '')
        elif ts and strong(m):
            if m['hits'] >= 10 and not any(115 <= t <= 118 for t in ts):
                session, how = m['session'], f'text (title says {"+".join(map(str, ts))})'
            else:
                session, how = ts[0], 'title'
                flag = f'text points to session {m["session"]} ({m["hits"]} matches); kept the title'
        elif ts:
            session, how = ts[0], 'title'
        elif strong(m):
            session, how = m['session'], 'text'
        pg = pages(title + ' ' + desc)
        judgment = (not session and pg and min(pg) >= 1600) or (session and 115 <= session <= 118)
        if judgment and not session:
            session, how = 115, 'pages (Judgment)'
        wit, wfrom = [], None
        if m and session == m['session'] and strong(m):
            for a, b, w in seg.get(session, []):
                if a <= m['turnTo'] and b >= m['turnFrom']:
                    wit.append(w)
            wfrom = 'text' if wit else None
        if session:
            # a title or description that names a witness heard in that session
            txt = ' '.join(words(title + ' ' + desc))
            for a, b, w in seg.get(session, []):
                he = (names.get(w) or (None, None))[1] or ''
                sur = words(he)[-1] if words(he) else ''
                if len(sur) >= 3 and re.search(rf'(?<![\u0590-\u05FF]){re.escape(sur)}(?![\u0590-\u05FF])', txt) and w not in wit:
                    wit.append(w)
            wfrom = wfrom or ('name' if wit else None)
        mc = re.search(r'\b(00[0-9a-z]{5})\b', (meta.get(v) or {}).get('description') or '')
        rows.append({
            'category': 'related' if related else 'trial', 'itemCode': mc.group(1) if mc else None,
            'id': v, 'url': f'https://www.youtube.com/watch?v={v}', 'title': title,
            'description': desc[:600], 'duration': dur, 'uploadOrder': len(ch) - order.get(v, len(ch)),
            'inTrialPlaylist': in_pl, 'media': kind, 'frames': ftypes,
            'sessions': ts, 'session': session, 'part': part_no(title), 'sessionFrom': how, 'timeOfDay': time_of_day(title),
            'protocolPages': pg, 'match': m if strong(m) else None, 'flag': flag,
            'witnessesFrom': wfrom,
            'witnesses': [{'id': w, 'en': names.get(w, (None,))[0], 'he': names.get(w, (None, None))[1]} for w in wit],
        })

    tod_rank = {'morning': 0, 'afternoon': 1, 'evening': 2}
    def key(r):
        return (r['session'] or 999, tod_rank.get((r['timeOfDay'] or ['?'])[0], 1),
                (r['match'] or {}).get('turnMid', 10 ** 6), r['part'] or 0, min(r['protocolPages'] or [10 ** 6]), r['uploadOrder'])
    rows.sort(key=key)

    estimate_spans(rows, P, seg, names)

    partner = load(PARTNER, {}).get('sessions', {})
    pdur = {x['id']: x.get('duration') for x in (load(W / 'partner_ch.json', {}) or {}).get('entries', [])}
    sessions = {}
    for n in range(1, 122):
        rs = [r for r in rows if r['session'] == n and r['category'] == 'trial']
        pv = partner.get(str(n), [])
        sessions[n] = {
            'session': n,
            'partnerFilm': [{'id': x['videoId'], 'duration': pdur.get(x['videoId'])} for x in pv],
            'archiveFilm': [r['id'] for r in rs if r['media'] == 'film'],
            'archiveAudio': [r['id'] for r in rs if r['media'] == 'audio'],
            'audioSeconds': sum(r['duration'] or 0 for r in rs if r['media'] == 'audio'),
            'filmSeconds': sum(pdur.get(x['videoId']) or 0 for x in pv),
        }
    # witnesses: every witness in our record, the archive audio that holds their testimony
    # (exactly, by matched text or name) and the audio of the sessions they were heard in
    wit = {}
    for n, segs in sorted(seg.items()):
        for a, b, w in segs:
            x = wit.setdefault(w, {'en': (names.get(w) or (None,))[0], 'he': (names.get(w) or (None, None))[1],
                                   'sessions': [], 'audioExact': [], 'audioSession': [], 'partnerFilm': []})
            if n not in x['sessions']:
                x['sessions'].append(n)
                x['audioSession'] += sessions[n]['archiveAudio']
                x['partnerFilm'] += [p['id'] for p in sessions[n]['partnerFilm']]
    for x in wit.values():
        x['audioEstimated'] = []
    for r in rows:
        if r['media'] == 'audio' and r['category'] == 'trial':
            for w in r['witnesses']:
                if w['id'] in wit:
                    wit[w['id']]['audioEstimated' if w.get('how') == 'estimated' else 'audioExact'].append(r['id'])
    procs = {k: {'title': t, 'sessions': list(ss), 'audio': [r['id'] for r in rows if r.get('proceedings') and k in r['proceedings']]} for k, t, ss in PROCEEDINGS}

    out = {'source': CHANNEL, 'playlist': f'https://www.youtube.com/playlist?list={TRIAL_PL}',
           'builtAt': time.strftime('%Y-%m-%dT%H:%M:%SZ', time.gmtime()),
           'counts': collections.Counter(f"{r['category']} {r['media']}" for r in rows), 'withDescription': sum(1 for r in rows if r['id'] in meta),
           'recordings': rows, 'sessions': sessions,
           'witnesses': wit, 'proceedings': procs}
    (OUT / 'index.json').write_text(json.dumps(out, ensure_ascii=False, indent=1, default=list))
    write_md(out, names)
    print(dict(out['counts']), 'recordings', len(rows))


def hms(s):
    if not s:
        return ''
    return f'{s // 3600}:{s % 3600 // 60:02d}:{s % 60:02d}' if s >= 3600 else f'{s // 60}:{s % 60:02d}'


def write_md(out, names):
    rows = out['recordings']
    trial = [r for r in rows if r['category'] == 'trial' and r['session']]
    unplaced = [r for r in rows if r['category'] == 'trial' and not r['session']]
    related = [r for r in rows if r['category'] == 'related']
    c = out['counts']
    L = ['# Eichmann trial recordings on the Israel State Archives YouTube channel', '',
         f'Source: {out["source"]} · built {out["builtAt"]} by `pipeline/isa_audio.py`.', '',
         f'- Trial recordings placed in a session: **{len(trial)}** ({sum(r["media"] == "audio" for r in trial)} audio, {sum(r["media"] == "film" for r in trial)} film)',
         f'- Trial uploads not yet placed: {len(unplaced)} (mostly film excerpts titled only "משפט אייכמן" or an archive number)',
         f'- Related, not the trial (1960 police interrogation, documentaries): {len(related)}',
         f'- Descriptions read: {out["withDescription"]} (from the YouTube Data API)', '',
         'Audio vs film is read from YouTube\'s three frames of each upload: audio uploads show the archive\'s logo or framed stock photos, film shows courtroom footage. '
         '`text` = placed by matching the title/description against our Hebrew protocol (turn numbers `t…` are in our session record); `title` = from the title only; `name` = a witness named in the title.', '',
         '## Sessions: film vs archive audio', '',
         'Film = the partner\'s session video (eichmanntrial.com). Audio = the State Archives\' sound recordings of that session.', '',
         '"Audio beyond film" is how much longer the audio runs than the film: roughly the part of the session that exists only as sound.', '',
         '| Session | Film (partner) | Archive audio | Audio beyond film | Audio parts | Archive film parts |', '|---|---|---|---|---|---|']
    for n, s in out['sessions'].items():
        film = hms(s['filmSeconds']) if s['partnerFilm'] else '—'
        extra = max(0, s['audioSeconds'] - s['filmSeconds'])
        L.append(f'| {n} | {film} | {hms(s["audioSeconds"]) or "—"} | {("**" + hms(extra) + "**") if extra >= 1800 else hms(extra)} | {len(s["archiveAudio"]) or ""} | {len(s["archiveFilm"]) or ""} |')
    L += ['', '## Witnesses and their audio', '',
          '**Named** = the tape\'s description names the witness or quotes their testimony. **Estimated** = the tape\'s place in the day (by archive item code and length) covers their testimony. '
          '**Session** = all audio of the sessions they were heard in.', '',
          '| Witness | Sessions | Audio, named | Audio, estimated | Session audio |', '|---|---|---|---|---|']
    link = lambda vs: ' '.join(f'[▶](https://www.youtube.com/watch?v={v})' for v in dict.fromkeys(vs))
    covered = 0
    for w, x in sorted(out['witnesses'].items(), key=lambda kv: kv[1]['sessions'][0]):
        covered += bool(x['audioExact'] or x['audioEstimated'])
        L.append(f'| {x["en"] or w} {x["he"] or ""} | {", ".join(map(str, x["sessions"]))} | {link(x["audioExact"])} | {link(x["audioEstimated"])} | {len(x["audioSession"]) or "—"} |')
    L += ['', f'{covered} of {len(out["witnesses"])} witnesses have at least one tape named or estimated.', '',
          '## Opening, closing, judgment and other proceedings', '',
          '| Part | Sessions | Audio |', '|---|---|---|']
    for k, x in out['proceedings'].items():
        ss = x['sessions']
        L.append(f'| {x["title"]} | {ss[0]}{"–" + str(ss[-1]) if len(ss) > 1 else ""} | {link(x["audio"]) or "—"} |')
    def table(rs):
        out_ = ['| Session | Part | Media | Length | Witnesses | Title | Placed by |', '|---|---|---|---|---|---|---|']
        for r in rs:
            w = ', '.join((x['en'] or x['id']) + ('' if x.get('how') == 'estimated' else ' ✓') for x in r['witnesses'])
            span = f' t{r["match"]["turnFrom"]}–{r["match"]["turnTo"]}' if r['match'] else ''
            part = '/'.join(r['timeOfDay']) + (f' #{r["part"]}' if r['part'] else '') + span
            t = r['title'].replace('|', '/')[:90]
            flag = f' ⚠ {r["flag"]}' if r['flag'] else ''
            out_.append(f'| {r["session"] or "?"} | {part} | {r["media"]} | {hms(r["duration"])} | {w} | [{t}]({r["url"]}) | {r["sessionFrom"] or "—"}{flag} |')
        return out_
    L += ['', '## Recordings in trial order', ''] + table(trial)
    L += ['', '## Trial uploads not yet placed', ''] + table(unplaced)
    L += ['', '## Related (not the trial)', ''] + table(related)
    (OUT / 'index.md').write_text('\n'.join(L) + '\n')
    import csv
    with open(OUT / 'index.csv', 'w', newline='') as f:
        cw = csv.writer(f)
        cw.writerow(['category', 'session', 'time_of_day', 'part', 'turn_from', 'turn_to', 'media', 'seconds', 'witnesses_named', 'witnesses_estimated', 'item_code', 'placed_by', 'flag', 'url', 'title'])
        for r in trial + unplaced + related:
            cw.writerow([r['category'], r['session'] or '', '/'.join(r['timeOfDay']), r['part'] or '', (r['match'] or {}).get('turnFrom', ''), (r['match'] or {}).get('turnTo', ''),
                         r['media'], r['duration'] or '', '; '.join(x['en'] or x['id'] for x in r['witnesses'] if x.get('how') != 'estimated'),
                         '; '.join(x['en'] or x['id'] for x in r['witnesses'] if x.get('how') == 'estimated'), r.get('itemCode') or '', r['sessionFrom'] or '', r['flag'] or '', r['url'], r['title']])


if __name__ == '__main__':
    st = sys.argv[1] if len(sys.argv) > 1 else 'build'
    if st in ('list', 'all'):
        stage_list()
    if st == 'api' or (st == 'all' and os.environ.get('YT_API_KEY')):
        stage_api()
    elif st in ('describe', 'all'):
        stage_describe()
    if st in ('frames', 'all'):
        stage_frames()
    if st in ('build', 'all'):
        stage_build()


# ---------- review page data ----------
def stage_review():
    """Data for the marking page: each witness (and each part of the proceedings) by session,
    with the first and last lines of that stretch in Hebrew and English, and the session's audio
    tapes in recording order, the likely ones first, each with a hint of where to start listening."""
    idx = json.loads((OUT / 'index.json').read_text())
    seg, names = witness_segments()
    en_seg = collections.defaultdict(dict)
    for f in BOUND.glob('*.en.json'):
        d = json.loads(f.read_text())
        for s in d.get('segments') or []:
            en_seg[d['session']][s['witnessId']] = (s['startTurn'], s['endTurn'])
    turns = {}
    def T(S, lang):
        if (S, lang) not in turns:
            f = SESS / f'{S:03d}.{lang}.json'
            turns[(S, lang)] = json.loads(f.read_text())['turns'] if f.exists() else []
        return turns[(S, lang)]
    def lines(S, lang, a, b):
        t = [x for x in T(S, lang)[a:b + 1] if x.get('text')]
        fmt = lambda x: {'who': x.get('speaker') or '', 'text': x['text'][:260]}
        return [fmt(x) for x in t[:3]], [fmt(x) for x in t[-3:]]
    tapes_by = collections.defaultdict(list)
    for r in idx['recordings']:
        if r.get('recordSession'):
            tapes_by[r['recordSession']].append(r)
    for v in tapes_by.values():
        v.sort(key=lambda r: (int(r['itemCode'], 36) if r['itemCode'] else 10 ** 12, r['uploadOrder']))

    def tape_rows(S, wid, a, b):
        out = []
        for r in tapes_by.get(S, []):
            how = next((w.get('how') for w in r['witnesses'] if w['id'] == wid), None)
            est = r.get('estTurns')
            hint = None
            if est and est[0] <= a <= est[1] and r['duration']:
                hint = int(r['duration'] * (a - est[0]) / max(1, est[1] - est[0] + 1))
            elif est and est[0] > a and est[0] <= b:
                hint = 0
            likely = 'named' if how and how != 'estimated' else 'estimated' if how == 'estimated' else None
            if wid is None and est and est[0] <= b and est[1] >= a:
                likely = 'estimated'
            out.append({'id': r['id'], 'title': r['title'], 'code': r['itemCode'], 'dur': r['duration'],
                        'tod': r['timeOfDay'], 'likely': likely, 'hint': hint, 'est': est})
        return out

    items = []
    for w, x in idx['witnesses'].items():
        segs = []
        for S in x['sessions']:
            ab = next(((a, b) for a, b, ww in seg.get(S, []) if ww == w), None)
            if not ab:
                continue
            he0, he1 = lines(S, 'he', *ab)
            eab = en_seg.get(S, {}).get(w)
            en0, en1 = lines(S, 'en', *eab) if eab else ([], [])
            segs.append({'session': S, 'turns': list(ab), 'heStart': he0, 'heEnd': he1, 'enStart': en0, 'enEnd': en1,
                         'tapes': tape_rows(S, w, *ab)})
        items.append({'id': w, 'kind': 'witness', 'en': x['en'], 'he': x['he'], 'first': x['sessions'][0], 'segments': segs})
    for k, x in idx['proceedings'].items():
        segs = []
        for S in x['sessions']:
            n = len(T(S, 'he'))
            if not n:
                continue
            he0, he1 = lines(S, 'he', 0, n - 1)
            en0, en1 = lines(S, 'en', 0, len(T(S, 'en')) - 1)
            segs.append({'session': S, 'turns': [0, n - 1], 'heStart': he0, 'heEnd': he1, 'enStart': en0, 'enEnd': en1,
                         'tapes': tape_rows(S, None, 0, n - 1)})
        items.append({'id': 'p-' + k, 'kind': 'proceeding', 'en': x['title'], 'he': '', 'first': x['sessions'][0], 'segments': segs})
    items.sort(key=lambda i: (i['first'], i['segments'][0]['turns'][0] if i['segments'] else 0))
    (OUT / 'review.json').write_text(json.dumps(items, ensure_ascii=False, separators=(',', ':')))
    print('review items', len(items), 'segments', sum(len(i['segments']) for i in items),
          'tapes listed', sum(len(s['tapes']) for i in items for s in i['segments']))


if __name__ == '__main__' and len(sys.argv) > 1 and sys.argv[1] == 'review':
    stage_review()


# ---------- site: the audio list the website plays ----------
def stage_site():
    idx = json.loads((OUT / 'index.json').read_text())
    rows = [r for r in idx['recordings'] if r.get('media') == 'audio' and r.get('category') == 'trial' and r.get('session')]
    rows.sort(key=lambda r: (r['session'], r.get('itemCode') or 'zzz', r.get('uploadOrder') or 0))
    sessions = {}
    for r in rows:
        sessions.setdefault(str(r['session']), []).append({
            'id': r['id'], 'title': r['title'], 'dur': r.get('duration'),
            'part': r.get('timeOfDay') or None})
    witnesses = {}
    for wid, w in idx['witnesses'].items():
        v = {'named': w.get('audioExact') or [], 'likely': w.get('audioEstimated') or []}
        if not (v['named'] or v['likely']):
            continue
        witnesses[wid] = v                      # the witness page id, e.g. israel-carmel
    out = {
        'source': 'Israel State Archives', 'channelUrl': 'https://www.youtube.com/@israelarchive',
        'note': 'Courtroom sound recordings of the trial, by session, in recording order.',
        'aliases': {str(k): v for k, v in ALIAS.items()},
        'sessions': sessions, 'witnesses': witnesses,
    }
    p = ROOT / 'app/public/data/session-audio.json'
    p.write_text(json.dumps(out, ensure_ascii=False, separators=(',', ':')))
    print('site audio:', len(sessions), 'sessions,', sum(len(v) for v in sessions.values()), 'tapes,',
          len(witnesses), 'witnesses ->', p)


if __name__ == '__main__' and len(sys.argv) > 1 and sys.argv[1] == 'site':
    stage_site()
