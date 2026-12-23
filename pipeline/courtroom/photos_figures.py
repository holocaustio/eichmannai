#!/usr/bin/env python3
"""Step 3 of the witness figures: what the courtroom loads.

One grey picture for each witness, three panels side by side: the photograph, the outline, and the depth. The engine
(app/src/app/courtroom/engine/relief.ts) stands it at the witness stand and pushes the surface out by the depth, so it
has shape when the camera moves. The face is the photograph, resized and sharpened a little and otherwise untouched.
index.json holds the sizes in metres.

  python3 pipeline/courtroom/photos_figures.py [name ...]    # -> app/public/courtroom/witnesses/<name>.webp and index.json
  python3 pipeline/courtroom/photos_sheet.py                 # all of them at one scale, to look at
"""
import json, multiprocessing, sys

import cv2, numpy as np
from scipy import ndimage as nd

from photos_cut import PHOTOS, ROOT, WORK

OUT = ROOT / 'app' / 'public' / 'courtroom' / 'witnesses'
# the caption band at the foot of the photograph is taller where the names take two lines
TWO_LINES = set('de-nur musmanno gilbert greenspan grynszpan lindenstrauss loewenstein lubetkin-zukermann melchior melkmann-michman dworzecki'.split())
# where there are several people: the place of the witness's head, as a share of the width and the height. Set by eye from the captions
HEAD_AT = {'auerbach': (.58, .15), 'aviel': (.77, .2), 'bar-shalom': (.25, .1), 'baron': (.28, .15), 'biskowitz': (.36, .1), 'burger': (.38, .27), 'buzminsky': (.62, .25), 'fleischman': (.69, .23),
           'gordon_avraham': (.8, .15), 'grueber': (.67, .3), 'gurfein': (.4, .22), 'kratky': (.36, .2), 'less': (.41, .22), 'lichtman': (.18, .22), 'lindenstrauss': (.38, .08), 'lubetkin-zukermann': (.33, .13),
           'maerz': (.26, .2), 'meyer': (.49, .25), 'musmanno': (.41, .18), 'pachter': (.56, .37), 'ross': (.26, .2), 'sabludovsky': (.7, .14), 'szenes': (.8, .13), 'zimmet': (.64, .2)}
# by hand: pixels to the metre, and the row below which nothing belongs to the witness (a coat hung over the rail)
BY_HAND = {'mark': {'ppm': 400, 'cut': 350}, 'yishai': {'ppm': 545}}
# the photograph ends in the middle of a plain dark coat: the outline of the back goes on outside the picture
BEYOND = {'grueber': [(430, 240), (470, 246), (487, 251), (505, 275), (517, 325), (520, 400), (513, 470), (500, 530), (400, 530), (400, 300)]}
EYE_TO_CROWN, SHOULDERS, EARS = .122, .345, .150                      # metres, average adult
REACH = .36                                                           # how far a hand held out comes in front of the chest
TALLEST = .76                                                         # eyes above the desk, standing
FACES = json.loads((WORK / 'faces.json').read_text())


def person(name):
    D = np.load(WORK / 'cut' / f'{name}.npz')
    pick = 0
    if name in HEAD_AT:
        far = []
        for q in range(int(D['n'])):
            m = D[f'det{q}'] > 127
            h, w = m.shape
            top = np.where(m.any(1))[0][0]
            x = np.where(m[top:top + 25].any(0))[0].mean()
            far.append((np.hypot(x / w - HEAD_AT[name][0], top / h + .04 - HEAD_AT[name][1]), q))
        pick = min(far)[1]
    f = lambda key: D[f'{key}{pick}'].astype('f4') / 255
    return D['d'], f('al'), f('det'), f('oth'), D[f'box{pick}']


def matte(name):
    """the witness alone: the fine outline, held to the person the detector found, without neighbours, caption or crumbs"""
    depth, al, det, others, box = person(name)
    h = al.shape[0]
    near = cv2.GaussianBlur(cv2.dilate((det > .5).astype('u1'), np.ones((15, 15), 'u1')).astype('f4'), (0, 0), 3)
    m = np.where((others > .5) & (det < .5), 0, np.minimum(al, near))
    sure = cv2.erode((det > .85).astype('u1'), np.ones((9, 9), 'u1')).astype('f4')
    m = np.maximum(m, cv2.GaussianBlur(sure, (0, 0), 2) * sure)
    m[int(h * (.838 if name in TWO_LINES else .904)) - 2:] = 0
    m[BY_HAND.get(name, {}).get('cut', h):] = 0
    lab, k = nd.label(m > .35)
    if k > 1:
        size = nd.sum(m > .35, lab, range(1, k + 1))
        keep = np.isin(lab, [1 + i for i in range(k) if size[i] > .04 * size.max()])
        m = np.where(keep | (m <= .35), m, 0) * cv2.dilate(keep.astype('u1'), np.ones((5, 5), 'u1'))
    return m, depth, box


def measure(name, m, box):
    """where the eyes are, and how many pixels make a metre"""
    def overlap(f):
        x0, y0, x1, y1 = f['box']; a0, b0, a1, b1 = box
        both = max(0, min(x1, a1) - max(x0, a0)) * max(0, min(y1, b1) - max(y0, b0))
        return both / ((x1 - x0) * (y1 - y0) + (a1 - a0) * (b1 - b0) - both)
    k = np.array(max(FACES[name], key=overlap)['k'])
    eye = k[[1, 2], :2].mean(0)
    x = int(np.clip(k[:3, 0].mean(), 0, m.shape[1] - 1))
    rows = np.where(m[:int(eye[1]) + 2, max(0, x - 12):x + 13].max(1) > .5)[0]
    up = eye[1] - (rows.min() if len(rows) else eye[1] - 30)
    ears = abs(k[3, 0] - k[4, 0])
    guess = [up / EYE_TO_CROWN, np.hypot(*(k[5, :2] - k[6, :2])) / SHOULDERS] + ([ears / EARS] if ears > .55 * up else [])
    # seen from the side the shoulders look narrow: the head decides between a small and a large one
    ppm = float(np.clip(np.median(guess), up / .145, up / .100))
    return eye, BY_HAND.get(name, {}).get('ppm', ppm)


def build(name):
    m, depth, box = matte(name)
    h, w = m.shape
    grey = cv2.cvtColor(cv2.imread(str(PHOTOS / f'{name}.jpg')), cv2.COLOR_BGR2GRAY).astype('f4')
    eye, ppm = measure(name, m, box)
    ys, xs = np.where(m > .5)
    body = nd.binary_erosion(m > .5, iterations=max(3, int(.05 * ppm)))
    by, bx = np.where(body)
    low = by > eye[1] + .25 * ppm
    trunk = float(np.median(bx[low])) if low.sum() > 50 else eye[0]
    cols = np.arange(max(0, int(trunk - .17 * ppm)), min(w, int(trunk + .17 * ppm)))
    foot = np.array([np.where(m[:, c] > .5)[0].max() if (m[:, c] > .5).any() else 0 for c in cols])
    desk = float(np.median(foot[foot > 0]))                            # where the desk cut the body off
    axis = .5 * trunk + .5 * eye[0]

    # the body goes on below the edge of the desk, out of sight, so that no gap shows from above
    ext, edge = int(.34 * ppm), int(.05 * ppm) + 4
    P = max(edge, ext) + 8
    pad = lambda a: np.pad(a, ((P, P), (P, P)))
    m, grey, desk = pad(m), pad(grey), desk + P
    d = np.pad(depth.astype('f4'), P, mode='edge')
    x0, x1, y0, y1 = xs.min() - edge + P, xs.max() + edge + 1 + P, ys.min() - edge + P, int(desk) + ext
    more = np.zeros_like(m)
    if name in BEYOND:
        more = cv2.GaussianBlur(cv2.fillPoly(more, [np.array(BEYOND[name], 'i4') + P], 1.), (0, 0), 1.5)
        x1 = max(x1, max(x for x, _ in BEYOND[name]) + edge + P)
    row = np.arange(m.shape[0])[:, None]
    grown = m.copy()
    for c in cols + P:
        r = np.where(m[:, c] > .5)[0]
        if len(r) and r.max() > desk - .30 * ppm:
            grown[r.max() - 2:y1, c] = 1
    grown = np.maximum(m, cv2.GaussianBlur(grown, (0, 0), 1.2) * (row > desk - .3 * ppm))

    grown = np.maximum(grown, more)

    # outside the outline the nearest tone of the figure goes on, so no light or dark rim of the old background shows
    solid = cv2.erode((m > .92).astype('u1'), np.ones((3, 3), 'u1')) > 0
    near = nd.distance_transform_edt(~solid, return_distances=False, return_indices=True)
    tone = np.where(solid, grey, cv2.GaussianBlur(grey[near[0], near[1]], (0, 0), 2.2))
    tone *= 1 - .55 * np.clip((row - desk) / ext, 0, 1) * ~solid

    # depth: the chest is zero, towards the photographer is positive; the outline curves away so that the edge is round, not cut
    lo, hi = np.percentile(d[solid], [2, 98])
    chest = float(np.median(d[P:-P, P:-P][body])) if body.any() else float(np.median(d[solid]))
    z = np.clip((d[near[0], near[1]] - chest) * REACH / max(1e-3, hi - lo), -.16, REACH)
    z = cv2.GaussianBlur(cv2.medianBlur(z.astype('f4'), 5), (0, 0), .007 * ppm)
    e = np.clip(nd.distance_transform_edt(grown > .5) / (.045 * ppm), 0, 1)
    z -= .055 * (1 - np.sqrt(np.clip(1 - (1 - e) ** 2, 0, 1)))

    f = min(1.7, 690 / ppm, 1000 / (y1 - y0))
    size = int((x1 - x0) * f) // 2 * 2, int((y1 - y0) * f) // 2 * 2
    fit = lambda a, how=cv2.INTER_CUBIC: cv2.resize(a[y0:y1, x0:x1].astype('f4'), size, interpolation=how)
    a = fit(tone)
    a = np.clip(a + .45 * (a - cv2.GaussianBlur(a, (0, 0), 1.6)), 0, 255)
    panels = [a, np.clip(fit(grown), 0, 1) * 255, np.clip((fit(z, cv2.INTER_LINEAR) + .24) / .64, 0, 1) * 255]
    cv2.imwrite(str(OUT / f'{name}.webp'), np.hstack(panels).astype('u1'), [cv2.IMWRITE_WEBP_QUALITY, 88])

    high = (desk - P - eye[1]) / ppm
    sink = max(0, high - TALLEST)                                      # photographed with nothing in front: the desk hides the rest
    r3 = lambda v: round(float(v), 3)
    return {'w': r3((x1 - x0) / ppm), 'h': r3((y1 - y0) / ppm), 'x': r3((x0 - P - axis) / ppm), 'y': r3((desk - y1) / ppm - sink), 'ex': r3((eye[0] - axis) / ppm), 'ey': r3(high - sink), 'up': int(high > .60)}


if __name__ == '__main__':
    cv2.setNumThreads(1)
    OUT.mkdir(parents=True, exist_ok=True)
    names = sys.argv[1:] or sorted(p.stem for p in (WORK / 'cut').glob('*.npz') if (PHOTOS / f'{p.stem}.jpg').exists())
    index = json.loads((OUT / 'index.json').read_text()) if sys.argv[1:] and (OUT / 'index.json').exists() else {}
    with multiprocessing.Pool(2) as pool:
        index.update(zip(names, pool.map(build, names)))
    (OUT / 'index.json').write_text(json.dumps(dict(sorted(index.items())), separators=(',', ':')))
    print(len(names), 'figures,', sum(p.stat().st_size for p in OUT.glob('*.webp')) // 1024, 'KB')
