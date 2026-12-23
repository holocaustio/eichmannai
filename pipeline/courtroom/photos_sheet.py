#!/usr/bin/env python3
"""All witness figures at one scale behind one desk line: a wrong person, a wrong size or a bad outline shows at once.
  python3 pipeline/courtroom/photos_sheet.py [name ...]    # -> pipeline/work/courtroom/photos/sheet.png"""
import json, sys

import cv2, numpy as np

from photos_cut import WORK
from photos_figures import OUT

PX, ACROSS = 125, 13
W, H, DESK = int(1.15 * PX), int(1.45 * PX), int(1.12 * PX)
index, tiles = json.loads((OUT / 'index.json').read_text()), []
for name in sys.argv[1:] or sorted(index):
    im, r = cv2.imread(str(OUT / f'{name}.webp'), 0), index[name]
    w = im.shape[1] // 3
    size = int(r['w'] * PX), int(r['h'] * PX)
    a, m = (cv2.resize(im[:, k * w:(k + 1) * w], size, interpolation=cv2.INTER_AREA).astype('f4') for k in (0, 1))
    m /= 255
    t = np.full((H, W), 150., 'f4')
    x, y = int(W * .5 + r['x'] * PX), DESK - int(r['y'] * PX) - size[1]
    x0, x1, y0, y1 = max(0, x), min(W, x + size[0]), max(0, y), min(H, y + size[1])
    s, q = np.s_[y0:y1, x0:x1], np.s_[y0 - y:y1 - y, x0 - x:x1 - x]
    t[s] = t[s] * (1 - m[q]) + a[q] * m[q]
    t[DESK:] *= .55
    t = np.clip(t, 0, 255).astype('u1')
    cv2.putText(t, name[:17], (3, H - 6), 0, .38, 255, 1)
    tiles.append(t)
tiles += [tiles[0] * 0] * (-len(tiles) % ACROSS)
cv2.imwrite(str(WORK / 'sheet.png'), np.vstack([np.hstack(tiles[i:i + ACROSS]) for i in range(0, len(tiles), ACROSS)]))
print(WORK / 'sheet.png')
