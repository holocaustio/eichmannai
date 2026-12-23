"""broad head shape from the photo sculpts, and hair painted on the scalp"""
import numpy as np,os
from scipy.ndimage import gaussian_filter
from PIL import Image
import cv2
C0=np.array([0,7.75,.45]); NT,NP=72,36
def _ang(p): d=p-C0; r=np.linalg.norm(d,axis=1); return np.arctan2(d[:,0],d[:,2]),np.arcsin(d[:,1]/np.maximum(r,1e-6)),r
def _map(p,s=2.6):
    p=np.r_[p,p*[-1,1,1]]; t,f,r=_ang(p); i=((t+np.pi)/(2*np.pi)*NT).astype(int)%NT; j=np.clip(((f+np.pi/2)/np.pi*NP).astype(int),0,NP-1)
    k=i*NP+j; o=np.argsort(r); g=np.full(NT*NP,np.nan)
    for c in np.unique(k): g[c]=np.percentile(r[k==c],80)
    g=g.reshape(NT,NP); w=(~np.isnan(g)).astype(float); m=('wrap','nearest'); a=gaussian_filter(np.nan_to_num(g)*w,s,mode=m); b=gaussian_filter(w,s,mode=m); return a/np.maximum(b,1e-6),b
def _skip(p): return (np.abs(p[:,0])>.80)&(p[:,1]>7.35)&(p[:,1]<8.5)&(p[:,2]>-.25)&(p[:,2]<.75)
def warp(P,name,hairy,k=.75):
    fn=f'../free/{name}_X.npy'
    if not os.path.exists(fn): return P
    X=np.load(fn); col=np.load(f'../free/{name}_paint.npz')['col']; lum=col.mean(1); ok=(X[:,1]>6.95)&~_skip(X)&~((X[:,1]<7.5)&((lum<70)|(X[:,2]<.35))); X=X[ok]
    H=P[:13380]; h=H[(H[:,1]>6.95)&(np.abs(H[:,0])<1.2)&(H[:,2]>-1.2)]; h=h[~_skip(h)&~((h[:,1]<7.5)&(h[:,2]<.35))]
    A,wa=_map(X); B,wb=_map(h); R=np.clip(np.nan_to_num(A/np.maximum(B,1e-3),nan=1.),.88,1.16); R=1+(R-1)*np.clip(np.minimum(wa,wb)/.12,0,1)*k
    t,f,r=_ang(P); from scipy.ndimage import map_coordinates as mc
    q=mc(np.r_[R,R,R],[(t+np.pi)/(2*np.pi)*NT-.5+NT,(f+np.pi/2)/np.pi*NP-.5],order=1,mode='nearest')
    top=8.35 if hairy else 99; w=np.clip((P[:,1]-6.55)/.7,0,1)*np.clip((top+.55-P[:,1])/.55,0,1)*(np.linalg.norm(P-C0,axis=1)<2.4); w=w*w*(3-2*w)
    print('shape',name,R.min().round(2),R.max().round(2)); O=C0+(P-C0)*(1+(q-1)*w)[:,None]
    if name in HC: O[:,1]+=.13*np.exp(-(O[:,0]**2/.30+(O[:,2]-.25)**2/.55))*np.clip((O[:,1]-8.5)/.4,0,1)   # a rounder crown
    return O
s=lambda v:np.clip(v,0,1)**2*(3-2*np.clip(v,0,1))
def mask(X,name):
    x,y,z=np.abs(X[:,0]),X[:,1],X[:,2]; wob=.030*np.sin(y*31+z*11)+.02*np.sin(y*73+z*47)
    ear=(x>.80)&(y>7.35)&(y<8.42)&(z>-.12)&(z<.60)
    nape=s((y-7.35-.25*np.clip(z+.1,0,1))/.25)
    if name in('landau','raveh'):
        e=(.50 if name=='raveh' else .58)-(.42 if name=='raveh' else .55)*np.clip(y-8.45,0,2)+wob; m=s((e-z)/.16)*nape
        side=np.clip((y-7.75)/.2,0,1); m*=np.where(z>.1,side,1)
    else:   # servatius: a full crop
        front=s((y-(8.70+.07*np.cos(X[:,0]*4.5)+wob))/.09); sd=s((.60-.25*np.clip(8.6-y,0,1)+wob-z)/.14)*np.where(z>.1,np.clip((y-7.8)/.2,0,1),1); m=np.maximum(front,sd)*np.maximum(nape,front)
    return m*(1-ear)
HC=dict(landau=((66,60,54),.90,.03),raveh=((44,39,36),.95,.045),servatius=((150,144,135),.95,.11))
def crop(P,im,name):
    from facefit import raster,HU,HT; from people import BUV
    col,a,_=HC[name]; S=2048; uv=np.c_[BUV[:,0],1-BUV[:,1]]*1024; tid,bc,_=raster(uv,np.zeros(len(uv)),HU,1024,1024); m=tid>=0; X=(P[HT[tid[m]]]*bc[m][...,None]).sum(1)
    M=np.zeros((1024,1024)); M[m]=mask(X,name); M=cv2.resize(gaussian_filter(M,1.2),(S,S)); r=np.random.default_rng(4); n=gaussian_filter(r.normal(size=(S,S)),(3.2,.8)); n/=n.std(); n2=gaussian_filter(r.normal(size=(S,S)),14); n2/=n2.std()
    A=np.clip(M*a*(1+.16*n),0,.97)[...,None]; sk=np.asarray(im.convert('RGB').resize((S,S))).astype(float); return Image.fromarray(np.clip(sk*(1-A)+np.array(col)*(1+(.20 if name!='servatius' else .26)*n+.08*n2)[...,None]*A,0,255).astype('u1'))
def lift(P,name):
    d=HC[name][2]; H=np.zeros(len(P)); i=np.arange(13380); i=i[P[i,1]>7.2]; H[i]=mask(P[i],name); v=P-C0; v/=np.linalg.norm(v,axis=1)[:,None]
    if name=='servatius': H=H*(1+.9*np.clip((P[:,1]-8.8)/.4,0,1)*np.clip((P[:,2]-.5)/.5,0,1))
    return P+v*(H*d)[:,None]

def clean(P,im):
    """no printed hair on Halevi's temples"""
    from facefit import raster,HU,HT; from people import BUV
    uv=np.c_[BUV[:,0],1-BUV[:,1]]*1024; tid,bc,_=raster(uv,np.zeros(len(uv)),HU,1024,1024); m=tid>=0; X=(P[HT[tid[m]]]*bc[m][...,None]).sum(1); e=P[:13380]
    a=np.asarray(im.convert('RGB').resize((2048,2048))).astype(float); M=np.zeros((1024,1024)); x,y,z=np.abs(X[:,0]),X[:,1],X[:,2]; M[m]=s((x-.30)/.12)*s((y-8.36)/.10)*(z>.3)*(x<.9)
    F=np.zeros((1024,1024)); F[m]=((x<.3)&(y>8.35)&(y<8.62)&(z>.9)); F=cv2.resize(F,(2048,2048))>.5; c=np.median(a[F],0); M=cv2.resize(gaussian_filter(M,5),(2048,2048)); hp=a-np.stack([gaussian_filter(a[...,i],12) for i in range(3)],-1)
    return Image.fromarray(np.clip(a*(1-M[...,None])+(c*.97+np.clip(hp,-10,10))*M[...,None],0,255).astype('u1'))
