#!/usr/bin/env python3
"""Step 1 of the witness figures: lift the people out of the photographs taken at the witness stand.

Three open models, nothing generated: a person detector (torchvision Mask R-CNN, BSD) says who is where, a matting network
(BiRefNet, MIT) draws the exact outline, and Depth Anything V2 Small (Apache 2.0) says how far away each point is.
Up to four people are kept for each photograph; photos_figures.py picks the witness. About 35 s a photograph on two CPU cores.

  git clone https://huggingface.co/ZhengPeng7/BiRefNet pipeline/work/courtroom/photos/biref    # once
  python3 pipeline/courtroom/photos_cut.py [name ...]    # -> pipeline/work/courtroom/photos/cut/<name>.npz; skips what is done
"""
import os, sys, time
from pathlib import Path

import cv2, numpy as np, torch
from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
PHOTOS = ROOT / 'app' / 'public' / 'images' / 'witnesses'
WORK = ROOT / 'pipeline' / 'work' / 'courtroom' / 'photos'


def main():
    from torchvision.models.detection import MaskRCNN_ResNet50_FPN_V2_Weights, maskrcnn_resnet50_fpn_v2
    from transformers import AutoModelForImageSegmentation, pipeline
    torch.set_num_threads(int(os.environ.get('TH', '2')))
    weights = MaskRCNN_ResNet50_FPN_V2_Weights.DEFAULT
    people = maskrcnn_resnet50_fpn_v2(weights=weights, box_score_thresh=.35).eval()
    sys.path.insert(0, str(WORK / 'biref'))
    outline = AutoModelForImageSegmentation.from_pretrained(str(WORK / 'biref'), trust_remote_code=True).float().eval()
    depth = pipeline('depth-estimation', 'depth-anything/Depth-Anything-V2-Small-hf')

    def matte(im):
        x = np.asarray(im.resize((1024, 1024), Image.BICUBIC)).astype('f4') / 255
        x = torch.tensor(((x - [.485, .456, .406]) / [.229, .224, .225]).transpose(2, 0, 1)[None]).float()
        with torch.no_grad():
            m = outline(x)[-1].sigmoid()[0, 0].numpy()
        return cv2.resize(m, im.size)

    (WORK / 'cut').mkdir(parents=True, exist_ok=True)
    for name in sys.argv[1:] or sorted(p.stem for p in PHOTOS.glob('*.jpg')):
        out, t = WORK / 'cut' / f'{name}.npz', time.time()
        if out.exists():
            continue
        im = Image.open(PHOTOS / f'{name}.jpg').convert('RGB')
        w, h = im.size
        with torch.no_grad():
            o = people([weights.transforms()(im)])[0]
        found = [(float(s), b.numpy(), m[0].numpy()) for s, l, b, m in zip(o['scores'], o['labels'], o['boxes'], o['masks']) if l == 1 and s > .5]

        def score(p):
            """the witness is large, near the middle, and not cut off by the bottom edge like the heads in the foreground"""
            s, (x0, y0, x1, _), m = p
            area = (m > .5).sum() / (w * h)
            return s * area ** .5 * (1 - .8 * (y0 / h > .62)) * (1 - .5 * (x0 / w < .02 and x1 / w < .42)) * (1 - .55 * abs((x0 + x1) / 2 / w - .55))

        found.sort(key=score, reverse=True)
        d = cv2.resize(depth(im)['predicted_depth'].squeeze().numpy(), (w, h), interpolation=cv2.INTER_CUBIC)
        rec, top = {'d': d.astype('f4'), 'n': 0}, score(found[0])
        for i, p in enumerate(found[:4]):
            _, (x0, y0, x1, y1), m = p
            if i and (score(p) < .30 * top or (m > .5).sum() < .03 * w * h):
                continue
            pw, ph, k = x1 - x0, y1 - y0, rec['n']
            c = max(0, int(x0 - .22 * pw)), max(0, int(y0 - .14 * ph)), min(w, int(x1 + .22 * pw)), min(h, int(y1 + .10 * ph))
            al = np.zeros((h, w), 'f4')
            al[c[1]:c[3], c[0]:c[2]] = matte(im.crop(c))
            others = np.max([q[2] for q in found if q is not p], 0) if len(found) > 1 else np.zeros((h, w), 'f4')
            for key, v in (('al', al), ('det', m), ('oth', others)):
                rec[f'{key}{k}'] = (v * 255).astype('u1')
            rec[f'box{k}'] = p[1]
            rec['n'] += 1
        np.savez_compressed(out, **rec)
        print(name, f'{time.time() - t:.0f}s', len(found), 'people,', rec['n'], 'kept', flush=True)


if __name__ == '__main__':
    main()
