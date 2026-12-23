#!/usr/bin/env python3
"""Step 2 of the witness figures: eyes, nose, ears and shoulders in every photograph (torchvision Keypoint R-CNN, BSD).
They give the size of the figure and where to point the camera. Nobody is identified. Five minutes on two CPU cores.

  python3 pipeline/courtroom/photos_faces.py    # -> pipeline/work/courtroom/photos/faces.json
"""
import json

import cv2, torch, torchvision

from photos_cut import PHOTOS, WORK

if __name__ == '__main__':
    torch.set_num_threads(2)
    model, out = torchvision.models.detection.keypointrcnn_resnet50_fpn(weights='DEFAULT').eval(), {}
    for f in sorted(PHOTOS.glob('*.jpg')):
        a = cv2.imread(str(f))[..., ::-1].copy()
        with torch.no_grad():
            r = model([torch.from_numpy(a).permute(2, 0, 1).float() / 255])[0]
        out[f.stem] = [{'s': float(s), 'box': [float(v) for v in b], 'k': [[float(v) for v in p] for p in k[:7]], 'ks': [float(v) for v in q[:7]]}
                       for s, b, k, q in zip(r['scores'], r['boxes'], r['keypoints'], r['keypoints_scores']) if s > .6]
    (WORK / 'faces.json').write_text(json.dumps(out))
    print(len(out), 'photographs')
