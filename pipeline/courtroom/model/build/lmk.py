import mediapipe as mp,sys,numpy as np
from PIL import Image
from mediapipe.tasks import python as P
from mediapipe.tasks.python import vision as V
R='/work/courtroom/ref/'
def detector(n=6,conf=.25): return V.FaceLandmarker.create_from_options(V.FaceLandmarkerOptions(base_options=P.BaseOptions(model_asset_path=R+'face_landmarker.task'),num_faces=n,min_face_detection_confidence=conf,min_face_presence_confidence=.2,output_facial_transformation_matrixes=True))
D=None
def detect(im):
    global D
    D=D or detector()
    a=np.asarray(im.convert('RGB')).copy(); r=D.detect(mp.Image(image_format=mp.ImageFormat.SRGB,data=a)); s=np.array([im.width,im.height,im.width])
    return [np.array([[p.x,p.y,p.z] for p in f])*s for f in r.face_landmarks]
if __name__=='__main__':
    for f in sys.argv[1:]:
        im=Image.open(R+f); W,H=im.size; out=[]
        for t in(1,2,3):                                   # whole, then tiles, for small faces
            for i in range(t*2-1):
                for j in range(t*2-1):
                    w,h=W/t,H/t; x,y=int(i*w/2),int(j*h/2); c=im.crop((x,y,int(x+w),int(y+h)))
                    for q in detect(c): q=q+[x,y,0]; out.append(q) if all(np.linalg.norm(q[:,:2].mean(0)-o[:,:2].mean(0))>np.ptp(o[:,0])*.5 for o in out) else 0
        print(f,W,H,[(q[:,:2].min(0).astype(int).tolist(),q[:,:2].max(0).astype(int).tolist()) for q in out])
