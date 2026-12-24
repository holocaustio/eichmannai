"""light maps out: take out the stray bright specks, denoise with Blender's own denoiser, fill what no light sample could reach, pack. usage: lmout.py <dir>"""
import numpy as np,json,sys,cv2,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))); import dn
from scipy.ndimage import distance_transform_edt as edt
src=sys.argv[1]; info={}; T=np.array([.913,1.,1.117],'f4'); K_=np.ones((5,5),'u1')          # T: the lamps a little whiter than they were baked
def surface(n,R):
    d=np.load(f'{src}/uv_{n}.npz'); m=np.zeros((R,R),'u1'); i=0
    for c in d['n']: q=d['uv'][i:i+c]*[R,-R]+[0,R]; i+=c; cv2.fillPoly(m,[np.round((q-.5)*256).astype('i4')],1,shift=8)
    return m
def nearest(a,ok): ix=edt(~ok,return_distances=False,return_indices=True); return a[ix[0],ix[1]]
def specks(a,ok):
    """a texel far brighter than the ones around it is a stray light path, not light"""
    b=nearest(a,ok); l=b.max(-1); med=cv2.GaussianBlur(cv2.medianBlur(l,5),(0,0),1.5); return b*np.where(l>med*3+.02,med/np.maximum(l,1e-6),1)[...,None]
def smooth(f,ok,sr=.035,r=4):
    """what is left of the noise: neighbours of nearly the same brightness on the same surface are averaged"""
    w=ok.astype('f4'); g=cv2.GaussianBlur(f*w[...,None],(0,0),2.2)/np.maximum(cv2.GaussianBlur(w,(0,0),2.2),1e-3)[...,None]; num=np.zeros_like(f); den=np.zeros(w.shape,'f4')
    for dy in range(-r,r+1):
        for dx in range(-r,r+1): sh=lambda x:np.roll(x,(dy,dx),(0,1)); k=sh(w)*np.exp(-(dx*dx+dy*dy)/12.5-((sh(g)-g)**2).sum(-1)/(2*sr*sr)); num+=sh(f)*k[...,None]; den+=k
    return np.where(den[...,None]>1e-4,num/np.maximum(den,1e-4)[...,None],f)
for n in('stage','hall'):
    d=np.load(f'{src}/lm_{n}.npz'); full,key=d['full'].astype('f4')*T,d['key'].astype('f4')*T; R=len(full); s=surface(n,R); a=np.clip(full-key,0,None); lit=((full.max(-1)>0)&(s>0)).astype('u1')
    solid=cv2.morphologyEx(lit,cv2.MORPH_OPEN,K_); thin=cv2.dilate(lit&(1-solid),np.ones((9,9),'u1'))&(1-solid)   # solidly lit; half dark, where few samples arrive
    ok=((solid>0)|((thin>0)&(s>0))); a=specks(a,ok); L=a.max(-1)[ok]; K=float(np.percentile(L,{'stage':99.6,'hall':99}[n])); v=np.clip(dn.oidn(a/K),0,1); v=np.where(v<=.0031308,v*12.92,1.055*np.maximum(v,1e-6)**(1/2.4)-.055).astype('f4')
    w=(s>0).astype('f4'); far=np.where(ok[...,None],v,0); g=cv2.GaussianBlur(far*w[...,None],(0,0),13)/np.maximum(cv2.GaussianBlur(w,(0,0),13),.05)[...,None]       # deep shade: too few samples for an edge, so it has none
    t=cv2.GaussianBlur(cv2.dilate(((thin>0)&(s>0)&(v.max(-1)<.30)).astype('f4'),np.ones((13,13),'u1')),(0,0),6)[...,None]; t=np.clip(t*1.4,0,1)*np.clip((.42-g.max(-1,keepdims=True))/.15,0,1); v=v*(1-t)+g*t; ok=ok|((s>0)&(t[...,0]>.5))
    f=smooth(v,ok); f=nearest(f,ok); f=f+(np.random.default_rng(0).random(f.shape,'f4')-.5)/255
    cv2.imwrite(f'{src}/lm_{n}.webp',(np.clip(f,0,1)*255+.5).astype('u1')[...,::-1],[cv2.IMWRITE_WEBP_QUALITY,int(os.environ.get('QL','90'))]); info[n]=round(K,4); print(n,'surface',round(float((s>0).mean()),3),'solid',round(float(solid.mean()),3),'half dark',round(float(((thin>0)&(s>0)).mean()),3))
print(info); json.dump(info,open(f'{src}/lm.json','w'))
