#!/usr/bin/env python3
"""The running order of the courtroom experience (/courtroom): five parts, scene by scene.

The words themselves stay in the trial database; this file only says where they are. For each scene it gives
the lines of the record it covers in both languages, the moments worth stopping at, and the archive's sound
tapes with the line each one starts from. Every quotation used as a landmark is looked up in the record, and
the build fails if one is not there.

  python3 pipeline/courtroom/pull.py        # the record, from the database (read only)
  python3 pipeline/courtroom/align.py       # English against Hebrew
  python3 pipeline/courtroom/programme.py   # -> app/public/data/courtroom/programme.json
"""
import bisect, collections, json, re, sqlite3
from pathlib import Path

from tapes import JUDGMENT, Tapes

ROOT = Path(__file__).resolve().parents[2]
WORK = ROOT / 'pipeline' / 'work' / 'courtroom'
OUT = ROOT / 'app' / 'public' / 'data' / 'courtroom' / 'programme.json'
db = sqlite3.connect(WORK / 'trial.sqlite')
ALIGN = {int(k): v for k, v in json.loads((WORK / 'align.json').read_text()).items()}
TAPES = Tapes(db)
TEXT = {(l, s, i): t for l, s, i, t in db.execute('SELECT lang,session,i,text FROM turns')}
LAST = {(l, s): n for l, s, n in db.execute('SELECT lang,session,max(i) FROM turns GROUP BY 1,2')}
doc = lambda key: json.loads(db.execute('SELECT json FROM docs WHERE key=?', (key,)).fetchone()[0])
IMAGES = json.loads((ROOT / 'app' / 'public' / 'data' / 'witness-images.json').read_text())
DATES = json.loads((ROOT / 'app' / 'src' / 'lib' / 'session-dates.json').read_text())

ACTS = [
    ('opening', 'The opening', 'The charges are read, and Gideon Hausner opens for the prosecution.'),
    ('witnesses', 'The witnesses', 'Over sixty sessions, 109 people testify from the stand.'),
    ('defence', 'The defence', 'Robert Servatius opens his case and questions his own client.'),
    ('accused', 'Eichmann questioned', 'Hausner cross-examines him. Then the three judges put their own questions.'),
    ('verdict', 'The verdict', 'The last speeches, the judgment and the sentence.'),
]
# scene: (act, id, title, note, [(session, first line, last line)], [(moment, session, the words it opens with)])
COURT = [
    ('opening', 'charges', 'Are you Adolf Eichmann?', 'The presiding judge, Moshe Landau, reads out the indictment: fifteen counts.', [(1, 0, 8)], [
        ('The accused gives his name', 1, 'Adolf Eichmann, are you Adolf Eichmann'),
        ('The indictment', 1, 'You are accused before this Court in terms of an indictment')]),
    ('opening', 'plea', 'Guilty or not guilty?', 'Fifteen counts, and the same answer to each.', [(6, 1, 34)], [
        ('The first count', 6, 'Are you guilty or not guilty on the first count?')]),
    ('opening', 'six-million', 'Six million accusers', 'Hausner turns to the bench and begins.', [(6, 36, 52)], [
        ('“I am not standing alone”', 6, 'When I stand before you here, Judges of Israel')]),
    ('opening', 'the-war', 'How it was made possible', 'Nazism, its leaders and what it taught.', [(6, 53, 148)], [
        ('The soil it grew in', 6, 'There have been Hitlers everywhere and at all times'),
        ('The SS, the SD and the Gestapo', 6, 'The persecution of the Jews in Germany, in the occupied and satellite countries')]),
    ('opening', 'the-man', 'The man in the booth', 'Who Eichmann was, as the prosecution saw him.', [(6, 149, 196)], [
        ('His life until the war', 6, 'Now for a few personal details concerning the Accused')]),
    ('opening', 'final-solution', 'The Final Solution', 'Country by country.', [(6, 197, 449)], [
        ('From plan to murder', 6, 'The Nazi programmes and the methods used to put them into effect'),
        ('The children of Drancy', 6, 'On the day of deportation, they would be wakened at 5 o')]),
    ('opening', 'hungary', 'Hungary, 1944', 'The last large Jewish community within reach.', [(6, 450, 502)], [
        ('Eight hundred thousand people', 6, 'Finally, in 1944, Hungary was the only country')]),
    ('opening', 'camps', 'The camps', 'Hausner describes what the witnesses will tell.', [(6, 503, 563)], [
        ('The extermination camps', 6, 'But the "Final Solution" was not to be kept waiting')]),
    ('opening', 'vanished-world', 'A world that has vanished', 'The end of the opening speech.', [(6, 564, 584)], [
        ('The communities that are gone', 6, 'Ancient communities were destroyed of which I shall mention only a few'),
        ('The last words', 6, 'Landmarks of Jewish history have been obliterated')]),
    ('defence', 'defence-opens', 'The case for the defence', 'Eichmann may stay silent. He chooses to testify under oath.', [(75, 187, 203)], [
        ('“I wish to be sworn”', 75, 'The case for the Prosecution has now been concluded'),
        ('Servatius: two worlds', 75, 'In this case two worlds are opposing each other')]),
    ('defence', 'own-counsel', 'Questioned by his own counsel', 'Servatius takes his client through the documents, for thirteen sessions.', 'servatius', None),
    ('accused', 'cross-examination', 'Hausner cross-examines', 'Sixteen sessions of questions, on documents and on guilt.', 'hausner', [
        ('“An accomplice to the murder of millions”', 88, 'You do admit, therefore, that you were an accomplice'),
        ('“I would gladly jump into my grave”', 88, 'Towards the end of the War you told several persons')]),
    ('accused', 'the-judges-ask', 'The judges ask', 'Each of the three judges questions him, partly in German.', 'judges', [
        ('Judge Raveh asks about Kant', 105, 'precisely aware of Kant')]),
    ('verdict', 'prosecution-closes', 'The prosecution sums up', 'Hausner’s closing speech.', [(110, 0, 999), (111, 0, 999), (112, 0, 999), (113, 0, 999)], [
        ('What the trial has shown', 110, 'in this trial there has unfolded before our eyes the image of a regime')]),
    ('verdict', 'defence-closes', 'The defence sums up', 'Servatius answers, count by count.', [(114, 1, 67)], [
        ('The first words', 114, 'Were the comments of the Attorney General on the intent and the character'),
        ('The main charge', 114, 'I now turn to the main charge in the First Count'),
        ('His standing', 114, 'The Accused did not have any standing which lifted him'),
        ('Obedience', 114, 'The Accused has declared that in his heart he rejected')]),
    ('verdict', 'judgment', 'The judgment', 'The three judges read it in turn, over two days in December 1961.', [(115, 0, 1207)], [
        ('What the court must decide', 115, 'This is not the first time that the Holocaust has been discussed'),
        ('Country by country', 115, 'We shall now review the implementation of the Final Solution'),
        ('Hungary', 115, 'The last act in the tragedy of European Jewry'),
        ('His conscience', 115, 'the Accused closed his ears to the voice of his conscience'),
        ('His testimony', 115, 'one consistent attempt to deny the truth'),
        ('Guilty', 115, 'We, therefore, convict the Accused, pursuant to the first count')]),
    ('verdict', 'penalty', 'What penalty?', 'The prosecution asks for death. Servatius pleads against it.', [(120, 1, 20)], [
        ('Hausner', 120, 'most of the points that can be made in an argument on sentencing'),
        ('Servatius', 120, 'You have found the Accused guilty on all counts')]),
    ('verdict', 'last-word', 'Eichmann’s last word', 'He is asked if he wishes to add anything.', [(120, 21, 23)], [
        ('To the court', 120, 'I have heard the Court')]),
    ('verdict', 'sentence', 'The sentence', '15 December 1961.', [(121, 0, 3)], [
        ('The reasons', 121, 'After considering the appropriate sentence'),
        ('The sentence', 121, 'This Court sentences Adolf Eichmann to death')]),
]
plain = lambda t: t.translate(str.maketrans({'“': '"', '”': '"', '’': "'", '‘': "'"}))


def find(session, words):
    for i in range(LAST['en', session] + 1):
        at = plain(TEXT.get(('en', session, i), '')).find(plain(words))
        if at >= 0:
            return i, at, at + len(words)
    raise SystemExit(f'not in session {session}: {words}')


class Bridge:
    """English line <-> Hebrew line, through the matched lines and by length in between"""
    def __init__(self, s):
        self.s, self.hs = s, 114 if s == 115 else s
        self.eo, self.ho = self.offsets('en', s), self.offsets('he', self.hs)
        if s == 115:                    # the judgment: the last lines of the Hebrew session 114, fixed by the words the tapes begin with
            pts = [(i, h) for i, h in JUDGMENT_HE]
        else:
            pts = [(a + k, b + k) for a, b, n in ALIGN.get(s, []) for k in range(n)]
        self.pts = [(self.eo[a], self.ho[b]) for a, b in pts if a in self.eo and b in self.ho]
        if s == 6:                     # the opening speech is printed in pieces of many pages in Hebrew: lined up by the names and numbers in it
            self.pts = [q for q in self.pts if q[0] <= self.eo[36]] + by_names(s, self.eo, self.ho, self.eo[36], self.ho[35])
        if self.ho:
            first = 0 if s != 115 else self.pts[0][1] if self.pts else 0
            self.pts = [(0, first)] + [p for p in self.pts if p[0] > 0] + [(self.eo['end'], self.ho['end'])]
            keep = [self.pts[0]]
            for p in self.pts[1:]:
                if p[0] >= keep[-1][0] and p[1] >= keep[-1][1]:
                    keep.append(p)
            self.pts = keep

    @staticmethod
    def offsets(lang, s):
        out, off = {}, 0
        for i in range(LAST.get((lang, s), -1) + 1):
            if (lang, s, i) in TEXT:
                out[i] = off
                off += len(TEXT[lang, s, i]) + 1
        if out:
            out['end'] = off
        return out

    @staticmethod
    def line(offs, x):
        k = [i for i in offs if i != 'end']
        return k[max(0, bisect.bisect_right([offs[i] for i in k], x + 1) - 1)]

    def swap(self, x, a, b):
        p = self.pts
        k = min(len(p) - 2, max(0, bisect.bisect_right([q[a] for q in p], x) - 1))
        (u, v) = (p[k], p[k + 1])
        t = 0 if v[a] == u[a] else (x - u[a]) / (v[a] - u[a])
        return u[b] + (v[b] - u[b]) * min(1, max(0, t))

    def he(self, i):
        return self.line(self.ho, self.swap(self.eo[i], 0, 1)) if len(self.pts) > 1 else None

    def he_at(self, i, a):
        """English line and place in it -> [Hebrew line, how far into it]"""
        x = self.swap(self.eo[i] + a, 0, 1)
        return self.he_place(x)

    def he_place(self, x):
        h = self.line(self.ho, x)
        return [h, round(min(.99, max(0, (x - self.ho[h]) / max(1, len(TEXT['he', self.hs, h])))), 2)]

    def en_at(self, x):
        """Hebrew offset -> [English line, how far into it]"""
        e = self.swap(x, 1, 0)
        i = self.line(self.eo, e)
        n = max(1, len(TEXT['en', self.s, i]))
        return [i, round(min(.99, max(0, (e - self.eo[i]) / n)), 2)]


NAMES = [('Hungary', 'הונגריה'), ('Slovakia', 'סלובקיה'), ('Drancy', 'דרנסי'), ('Treblinka', 'טרבלינקה'), ('Madagascar', 'מדגסקר'), ('Holland', 'הולנד'), ('Rumania', 'רומניה'), ('Yugoslavia', 'יוגוסלביה'),
         ('Warsaw', 'ורשה'), ('Denmark', 'דנמרק'), ('Wannsee', 'ואנזה'), ('Majdanek', 'מיידנק'), ('Sobibor', 'סוביבור'), ('Belzec', 'בלז'), ('Chelmno', 'חלמנו'), ('Theresienstadt', 'טרזיינשטט'), ('Horthy', 'הורטי'), ('Lublin', 'לובלין'),
         ('Salonika', 'סלוניקי'), ('Athens', 'אתונה'), ('Bulgaria', 'בולגריה'), ('Greece', 'יוון'), ('Italy', 'איטליה'), ('Belgium', 'בלגיה'), ('Croatia', 'קרואטיה'), ('Budapest', 'בודפשט'), ('Vienna', 'וינה'), ('Prague', 'פראג'), ('Goering', 'גרינג'),
         ('Kaltenbrunner', 'קלטנברונר'), ('Streicher', 'שטרייכר'), ('Wisliceny', 'ויסליצני'), ('Hoess', 'הס'), ('Bergen-Belsen', 'ברגן'), ('Kiev', 'קייב'), ('Riga', 'ריגה'), ('Minsk', 'מינסק'), ('Lodz', 'לודז')]


def by_names(s, eo, ho, e0, h0):
    """the longest run of names and numbers that come in the same order in both languages"""
    en = ''.join(TEXT['en', s, i] + '\n' for i in eo if i != 'end')
    he = ''.join(TEXT['he', s, i] + '\n' for i in ho if i != 'end')
    k = (len(he) - h0) / (len(en) - e0)
    places = collections.defaultdict(lambda: ([], []))
    for side, text in enumerate((en, he)):
        for m in re.finditer(r'(?<![\d,.])\d[\d,]{2,}(?!\d)', text):
            places[m.group().replace(',', '').strip()][side].append(m.start())
        for w in NAMES:
            places[w][side].extend(m.start() for m in re.finditer(w[side], text))
    pairs = sorted((a, b) for x, y in places.values() for a in x for b in y if a > e0 and b > h0 and abs((a - e0) * k + h0 - b) < .045 * len(he))
    best, back = [], []
    for n, (a, b) in enumerate(pairs):
        v, w = 1, -1
        for m in range(max(0, n - 400), n):
            x, y = pairs[m]
            if x < a and y < b:
                off = abs((b - y) - k * (a - x))
                g = best[m] + 1 - min(2.5, off / 250)
                if g > v:
                    v, w = g, m
        best.append(v); back.append(w)
    n = max(range(len(pairs)), key=best.__getitem__)
    out = []
    while n >= 0:
        out.append(pairs[n]); n = back[n]
    return [(e0, h0)] + out[::-1]


JUDGMENT_HE = []
_cache = {}
def bridge(s):
    if s not in _cache:
        _cache[s] = Bridge(s)
    return _cache[s]


def judgment_in_hebrew():
    """where the Hebrew judgment stands in the Hebrew session 114, matched by its numbers and paragraph marks"""
    start = next(i for i in range(60, LAST['he', 114]) if re.search('פסק.?דין|בית המשפט המחוזי', TEXT.get(('he', 114, i), '')[:400]))
    num = lambda t: re.findall(r'(?:T|ת)/(\d+)', t)
    seen = {}
    for i in range(start, LAST['he', 114] + 1):
        for x in num(TEXT.get(('he', 114, i), '')):
            seen.setdefault(x, []).append(i)
    pts, low = [(0, start)], start
    eo, ho = Bridge.offsets('en', 115), Bridge.offsets('he', 114)
    a0, a1, b0, b1 = 0, eo['end'], ho[start], ho['end']
    for i in range(LAST['en', 115] + 1):
        want = b0 + (eo.get(i, 0) - a0) / (a1 - a0) * (b1 - b0)
        for x in set(num(TEXT.get(('en', 115, i), ''))):
            near = [h for h in seen.get(x, []) if abs(ho[h] - want) < .02 * (b1 - b0)]
            if len(near) == 1 and near[0] >= low:
                pts.append((i, near[0])); low = near[0]
                break
    return pts


def spans_of(witness, sessions=None, frm=None, to=None):
    seg = doc('t:' + witness)['segments']
    he = {x['session']: x for x in seg.get('he') or []}
    out = []
    for x in sorted(seg['en'], key=lambda v: (v['session'], v['startTurn'])):
        s = x['session']
        a, b = x['startTurn'], min(x['endTurn'], LAST['en', s])
        if frm and (s, b) < frm or to and (s, a) > to:
            continue
        if frm and s == frm[0]:
            a = max(a, frm[1])
        if to and s == to[0]:
            b = min(b, to[1])
        out.append((s, a, b))
    return out


def part(s, a, b):
    b = min(b, LAST['en', s])
    B = bridge(s)
    p = {'s': s, 'en': [a, b]}
    if len(B.pts) > 1:
        ha, hb = B.he(a), B.he(b)
        p['he'] = [ha, max(ha, hb)]
        if B.hs != s:
            p['hs'] = B.hs
        x, y = B.he_at(a, 0), B.he_at(b, len(TEXT['en', s, b]))
        if s in (6, 115):              # the Hebrew record prints these speeches in pieces of many pages: say how far in
            p['he'], p['hf'] = [x[0], y[0]], [x[1], y[1]]
    return p


# A tape is [YouTube id, seconds, session, 1 if its start is fixed by quoted words, places in English, places in Hebrew]; the places are
# evenly spaced in time from its first second to its last. Speech is timed in the language it was written down in, so the other one gets more of them.
STEPS = 8


def tapes_for(parts):
    out = []
    for p in parts:
        s, (a, b) = p['s'], p['en']
        B = bridge(s)
        if s == 115:
            for t, x, y in JUDGMENT:
                if y >= a and x <= b:
                    u, v = B.eo[x], B.eo[y] + len(TEXT['en', s, y])
                    out.append([t, TAPES.dur[t], s, 1, [[x, 0], [y, .99]], [B.he_place(B.swap(u + (v - u) * k / STEPS, 0, 1)) for k in range(STEPS + 1)]])
            continue
        if len(B.pts) < 2:
            continue
        for t, x, y, dur, quoted in TAPES.session(s):
            u, v = B.en_at(x), B.en_at(y - 1)
            if v[0] >= a and u[0] <= b:
                out.append([t, dur, s, int(quoted), [B.en_at(x + (y - 1 - x) * k / STEPS) for k in range(STEPS + 1)], [B.he_place(x), B.he_place(y - 1)]])
    return out


def stop(title, s, i, a, b, quote=None):
    x = {'t': title, 's': s, 'i': i, 'a': a, 'b': b}
    if quote:
        x['q'] = quote
    if len(bridge(s).pts) > 1:
        x['h'] = bridge(s).he_at(i, a)
    return x


def on_the_stand():
    """the Hebrew lines of every witness in every session, for placing the tapes"""
    out = {}
    for w in doc('witnesses'):
        for x in spans_of(w['id']) if w['id'] != 'adolf-eichmann' else []:
            p = part(*x)
            if p.get('he') and 'hs' not in p:
                out[p['s'], w['id']] = tuple(p['he'])
    return out


def moments(witness, parts):
    out = []
    for m in doc('t:' + witness)['card'].get('keyMoments') or []:
        at = m.get('at')
        if at and any(p['s'] == at['session'] and p['en'][0] <= at['turn'] <= p['en'][1] for p in parts):
            out.append(stop(m['titleEn'], at['session'], at['turn'], at.get('start', 0), at.get('end', 0), m['evidenceQuote']))
    return out


def main():
    global JUDGMENT_HE
    JUDGMENT_HE = judgment_in_hebrew()
    TAPES.witnesses(on_the_stand())
    scenes = []
    cross, judges = (88, 125), (105, 177)
    for act, sid, title, note, spans, stops in COURT:
        if spans == 'servatius':
            spans = spans_of('adolf-eichmann', frm=(75, 204), to=(88, 98))
        elif spans == 'hausner':
            spans = spans_of('adolf-eichmann', frm=cross, to=(104, 999))
        elif spans == 'judges':
            spans = spans_of('adolf-eichmann', frm=judges, to=(107, 286))
        parts = [part(*x) for x in spans]
        marks = [stop(t, s, *find(s, w)) for t, s, w in stops or []]
        if act in ('defence', 'accused') and sid != 'defence-opens':
            marks += moments('adolf-eichmann', parts)
        marks.sort(key=lambda m: (m['s'], m['i'], m['a']))
        scenes.append({'id': sid, 'act': act, 'title': title, 'note': note, 'parts': parts, 'stops': marks, 'tapes': tapes_for(parts)})
    people = []
    for w in doc('witnesses'):
        if w['id'] == 'adolf-eichmann':
            continue
        spans = spans_of(w['id'])
        if not spans:
            print('no testimony lines:', w['id']); continue
        card = doc('t:' + w['id'])['card']
        parts = [part(*x) for x in spans]
        s, a = parts[0]['s'], parts[0]['en'][0]
        he = parts[0].get('he') or [0, -1]
        said = [sp or '' for (sp,) in db.execute("SELECT speaker FROM turns WHERE lang='he' AND session=? AND i BETWEEN ? AND ?", (s, *he))]
        woman = sum(x.startswith('העדה ') for x in said) > sum(x.startswith('העד ') for x in said)
        people.append({'id': w['id'], 'act': 'witnesses', 'title': w['nameEn'], 'he': w['nameHe'], 'note': card.get('witnessBackgroundEn') or '', 'who': w['id'],
                       'photo': (IMAGES.get(w['id']) or '').split('/')[-1].replace('.jpg', '') or None, 'woman': woman, 'topics': card.get('topics') or [],
                       'parts': parts, 'stops': sorted(moments(w['id'], parts), key=lambda m: (m['s'], m['i'], m['a'])), 'tapes': tapes_for(parts)})
    people.sort(key=lambda p: (p['parts'][0]['s'], p['parts'][0]['en'][0]))
    k = next(i for i, x in enumerate(scenes) if x['act'] == 'defence')
    scenes[k:k] = people
    # which judge is reading which lines of the judgment, as far as the tapes say
    readers = [[0, 60, 'landau'], [64, 261, 'halevi'], [352, 564, 'raveh'], [565, 683, 'landau'], [740, 821, 'halevi'], [909, 989, 'raveh'], [1048, 1207, 'landau']]
    used = {p['s'] for x in scenes for p in x['parts']}
    # matched lines, [English, Hebrew, how many in a row], to keep one's place when the language changes
    lines = {str(s): [[a, b, n] for a, b, n in ALIGN.get(s, []) if n > 1] for s in sorted(used) if s not in (6, 115)}
    out = {'lines': lines, 'acts': [{'id': a, 'title': t, 'note': n} for a, t, n in ACTS], 'scenes': scenes, 'readers': readers, 'dates': {str(s): DATES.get(str(s)) for s in sorted(used)}}
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(json.dumps(out, ensure_ascii=False, separators=(',', ':')))
    print(len(scenes), 'scenes,', sum(len(x['stops']) for x in scenes), 'moments,', sum(bool(x['tapes']) for x in scenes), 'scenes with sound,', OUT.stat().st_size // 1024, 'KB')
    print('judgment points', len(JUDGMENT_HE), 'women', sum(bool(p.get('woman')) for p in people), 'no stops', [x['id'] for x in scenes if not x['stops']], 'no tapes', [x['id'] for x in scenes if not x['tapes']])


if __name__ == '__main__':
    main()
