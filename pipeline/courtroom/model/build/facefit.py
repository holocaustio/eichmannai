"""Fits the MakeHuman head to a dated, public-domain press photograph and projects the photograph on to its skin."""
import numpy as np,cv2,sys,json
from people import *
from lmk import detect,R
from scipy.optimize import lsq_linear
from scipy.ndimage import gaussian_filter
HEADV=np.where(np.isin(BA['regions'],[0,1]))[0]; hs=np.zeros(len(BASE),bool); hs[HEADV]=True
HF=hs[BV].all(1); HT,HU=quads(BV,BU,HF)
def raster(xy,z,tri,H,W_):
    """z-buffer: per pixel triangle and barycentrics (larger z wins)"""
    zb=np.full((H,W_),-1e9); tid=np.full((H,W_),-1,int); bc=np.zeros((H,W_,3))
    a,b,c=xy[tri[:,0]],xy[tri[:,1]],xy[tri[:,2]]; den=(b[:,0]-a[:,0])*(c[:,1]-a[:,1])-(c[:,0]-a[:,0])*(b[:,1]-a[:,1])
    lo=np.floor(np.minimum(np.minimum(a,b),c)).astype(int); hi=np.ceil(np.maximum(np.maximum(a,b),c)).astype(int)+1
    for t in np.where(abs(den)>1e-9)[0]:
        x0,y0=max(lo[t,0],0),max(lo[t,1],0); x1,y1=min(hi[t,0],W_),min(hi[t,1],H)
        if x0>=x1 or y0>=y1: continue
        X,Y=np.meshgrid(np.arange(x0,x1)+.5,np.arange(y0,y1)+.5)
        u=((X-a[t,0])*(c[t,1]-a[t,1])-(c[t,0]-a[t,0])*(Y-a[t,1]))/den[t]; v=((b[t,0]-a[t,0])*(Y-a[t,1])-(X-a[t,0])*(b[t,1]-a[t,1]))/den[t]; w=1-u-v
        m=(u>=-1e-3)&(v>=-1e-3)&(w>=-1e-3); 
        if not m.any(): continue
        Z=w*z[tri[t,0]]+u*z[tri[t,1]]+v*z[tri[t,2]]; s=zb[y0:y1,x0:x1]; m&=Z>s
        s[m]=Z[m]; tid[y0:y1,x0:x1][m]=t; bc[y0:y1,x0:x1][m]=np.stack([w,u,v],-1)[m]
    return tid,bc,zb
def correspond():
    """which mesh point each of the 468 landmarks sits on, from a frontal render of the neutral head"""
    P=morph(macros('male',.35)); N=512; k=N/3.4; c=P[HEADV].mean(0); parts=[]
    xy=lambda V:np.c_[(V[:,0])*k+N/2,N/2-(V[:,1]-7.55)*k+20]
    skin=np.asarray(img('skin_middleage_caucasian_male.jpg',1024)).astype(float)
    tid,bc,zb=raster(xy(P),P[:,2],HT,N,N); im=np.full((N,N,3),150.); m=tid>=0; n=normals(P,quads(BV,BU)[0])
    def shade(tid,bc,m,tri,ut,uv,V,nn,tex):
        u=(uv[ut[tid[m]]]*bc[m][...,None]).sum(1); q=(nn[tri[tid[m]]]*bc[m][...,None]).sum(1); h=tex.shape[0]
        c=tex[np.clip(((1-u[:,1])*h).astype(int),0,h-1),np.clip((u[:,0]*h).astype(int),0,h-1)]; return c[:,:3]*np.clip(.35+.75*(q@np.array([.25,.35,.9])),.2,1.1)[:,None]
    im[m]=shade(tid,bc,m,HT,HU,BUV,P,n,skin)
    mm,V,w,a=fit('proxies/eyes_high-poly.pack',P); fv,fu=faces(a); uv=a['uvs'].reshape(-1,2); eu=uv[fu].mean(1); t,u=quads(fv,fu,~((eu[:,0]>.86)&(eu[:,1]<.16)))
    ti,b2,z2=raster(xy(V),V[:,2],t,N,N); m2=(ti>=0)&(z2>zb); im[m2]=shade(ti,b2,m2,t,u,uv,V,normals(V,t),np.asarray(img('eyes_brown.png',512)).astype(float))
    mm,V,w,a=fit('proxies/eyebrows_eyebrow010.pack',P); fv,fu=faces(a); t,u=quads(fv,fu); ti,b2,z2=raster(xy(V),V[:,2]+.05,t,N,N); m3=(ti>=0); bt=np.asarray(img('eyebrows_eyebrow010.png',512,'RGBA')).astype(float); uv=a['uvs'].reshape(-1,2)
    uu=(uv[u[ti[m3]]]*b2[m3][...,None]).sum(1); s=bt[np.clip(((1-uu[:,1])*512).astype(int),0,511),np.clip((uu[:,0]*512).astype(int),0,511)]; al=s[:,3:]/255; im[m3]=im[m3]*(1-al)+al*40
    I=Image.fromarray(np.clip(im,0,255).astype('u1')); I.save('../neutral.png'); L=detect(I); assert L,'no face on the neutral head'
    L=L[0][:468]; T_=[];B_=[]; ys,xs=np.where(m); pts=np.c_[xs,ys]
    for p in L[:,:2]:
        x,y=int(p[0]),int(p[1])
        if not(0<=x<N and 0<=y<N and m[y,x]): j=np.argmin(((pts-p)**2).sum(1)); x,y=pts[j]
        T_.append(HT[tid[y,x]]);B_.append(bc[y,x])
    return np.array(T_),np.array(B_)
CT,CB=correspond()
LP=lambda X:(X[CT]*CB[...,None]).sum(1)
OVAL=[10,338,297,332,284,251,389,356,454,323,361,288,397,365,379,378,400,377,152,148,176,149,150,136,172,58,132,93,234,127,162,21,54,103,67,109]
wt=np.ones(468); wt[OVAL]=.35
for i in[33,133,159,145,362,263,386,374,61,291,0,17,13,14,1,4,2,98,327,168,6,197,195,5,70,63,105,66,107,336,296,334,293,300,152]: wt[i]=2.5
wt[152]=1.5
# symmetric facial shape basis
SB={}
for t in T:
    c,_,n=t.partition('/')
    if c in('head','forehead','nose','mouth','chin','cheek','eyes','eyebrows') and 'age' not in t and 'african' not in t:
        if '/r-' in t: continue
        if '-in' in n and 'trans' in n and c in('nose','mouth','head'): continue
        if '-out' in n and 'trans' in n and c in('nose','mouth','head'): continue
        SB[t]=[t]+([t.replace('/l-','/r-')] if '/l-' in t else [])
NB=list(SB)
def delta(names):
    D=np.zeros_like(BASE)
    for n in names: i,d=target(n); np.add.at(D,i,d)
    return D
DB_=np.stack([delta(SB[n]) for n in NB]); DL=np.stack([LP(d) for d in DB_])
def procrustes(X,Y,w):
    w=w/w.sum(); mx=(X*w[:,None]).sum(0);my=(Y*w[:,None]).sum(0); A=(Y-my).T@((X-mx)*w[:,None]); U,s,Vt=np.linalg.svd(A); d=np.sign(np.linalg.det(U@Vt)); Rm=U@np.diag([1,1,d])@Vt
    k=(s*[1,1,d]).sum()/(((X-mx)**2).sum(1)*w).sum(); return Rm,k,my-k*Rm@mx
def solve(L,macro,reg=.55,iters=7,verbose=None):
    """L: landmarks in photo pixels (x right, y down, z away) -> weights, pose"""
    Y=np.c_[L[:468,0],-L[:468,1],-L[:468,2]]; P0=morph(macro); X0=LP(P0); w=np.zeros(len(NB)); S0=np.ptp(Y[:,1])
    for it in range(iters):
        X=X0+np.tensordot(w,DL,1); Rm,k,t=procrustes(X,Y,wt)
        from scipy.optimize import least_squares
        # refine the pose on the picture plane only
        def pose(q): 
            a=cv2.Rodrigues(q[:3])[0]@Rm; return a,k*np.exp(q[3]),t[:2]+q[4:6]*S0
        def res(q):
            a,kk,tt=pose(q); return (((kk*(X@a.T)[:,:2]+tt)-Y[:,:2])*np.sqrt(wt)[:,None]/S0).ravel()
        q=least_squares(res,np.zeros(6),loss='soft_l1',f_scale=.01).x; Rq,kq,tq=pose(q)
        A=np.concatenate([(kq*(DL@Rq.T)[:,:,j]*np.sqrt(wt)/S0).T for j in(0,1)]+[(kq*(DL@Rq.T)[:,:,2]*np.sqrt(wt)*.18/S0).T])
        base=kq*(X0@Rq.T); bz=Y[:,2]-np.average(Y[:,2]-base[:,2],weights=wt)-base[:,2]
        b=np.concatenate([((Y[:,j]-base[:,j]-tq[j])*np.sqrt(wt)/S0) for j in(0,1)]+[bz*np.sqrt(wt)*.18/S0])
        r=reg*np.sqrt(468)*.012; A2=np.r_[A,r*np.eye(len(NB))]; b2=np.r_[b,np.zeros(len(NB))]; w=lsq_linear(A2,b2,(0,1.0)).x
    X=X0+np.tensordot(w,DL,1); e=np.linalg.norm(kq*(X@Rq.T)[:,:2]+tq-Y[:,:2],axis=1)/S0
    return w,(Rq,kq,tq),e.mean(),Y
def warp(P,pose,Y,amount=.8):
    """what the shape basis cannot reach: a smooth, symmetric residual in the picture plane"""
    Rq,k,t=pose; X=LP(P); d=np.c_[(Y[:,:2]-t)/k-(X@Rq.T)[:,:2],np.zeros(468)]@Rq      # back in the head frame
    sel=np.setdiff1d(np.arange(468),[i for i in OVAL if i not in(152,148,377,176,400)]); 
    n=(Rq@np.array([1,0,0]))[2]                                                        # which cheek faces the lens
    X2=X*[-1,1,1]; d2=d*[-1,1,1]
    vis=np.clip(.5+X[:,0]*np.sign(n)*-1*0+.5*np.tanh(3*X[:,0]*n*2.5),.05,1); A=np.r_[X[sel],X2[sel]]; D=np.r_[d[sel],d2[sel]]; w=np.r_[vis[sel],vis[sel]]
    out=P.copy(); near=np.where((abs(P[:,0])<1.6)&(P[:,1]>5.9)&(P[:,2]>-.6))[0]
    for c in np.array_split(near,60):
        g=((P[c][:,None]-A[None])**2).sum(-1); K=np.exp(-g/(2*.16**2))*w; s=K.sum(1); f=s/(s+.6); out[c]+=amount*f[:,None]*(K@D)/np.maximum(s,1e-9)[:,None]
    return out
def lum(a): return a@np.array([.299,.587,.114])
def clean_photo(im,L,glasses,deno=0):
    a=np.asarray(im.convert('RGB')).copy()
    if deno: a=cv2.fastNlMeansDenoisingColored(a,None,deno,deno,5,15)
    if glasses:
        S0=np.ptp(L[:,1]); g=lum(a.astype(float)); y0=int(min(L[70,1],L[300,1],L[105,1],L[334,1])-.06*S0); y1=int(max(L[111,1],L[340,1],L[119,1])+.03*S0); x0=int(L[:,0].min()-.05*S0);x1=int(L[:,0].max()+.32*S0)
        loc=cv2.GaussianBlur(g,(0,0),S0*.05); m=np.zeros(g.shape,'u1'); r=g[y0:y1,x0:x1]; m[y0:y1,x0:x1]=((r<loc[y0:y1,x0:x1]*glasses)).astype('u1')
        for idx in((33,246,161,160,159,158,157,173,133,155,154,153,145,144,163,7),(362,398,384,385,386,387,388,466,263,249,390,373,374,380,381,382)): cv2.fillPoly(m,[cv2.convexHull(L[list(idx),:2].astype(int))],0)
        m=cv2.dilate(m,np.ones((3,3),'u1'),iterations=max(1,int(S0*.007))); a=cv2.inpaint(a,m,max(3,int(S0*.02)),cv2.INPAINT_TELEA)
    return a.astype(float)
UVR=None
def project(P,pose,photo,L,skin,TS=2048,strength=1.,color=False,scalp=False,haircol=None,upscale=1,lowkeep=.35,occl=None):
    """photograph -> skin atlas"""
    global UVR
    if UVR is None:
        uv=np.c_[BUV[:,0],1-BUV[:,1]]*1024; UVR=raster(uv,np.zeros(len(uv)),HU,1024,1024)
    tid,bc,_=UVR; m=tid>=0; tri=HT[tid[m]]; b=bc[m][...,None]; X=(P[tri]*b).sum(1); Nn=normals(P,quads(BV,BU)[0]); N_=(Nn[tri]*b).sum(1); N_/=np.linalg.norm(N_,axis=1,keepdims=True)
    Rq,k,t=pose; H,W_=photo.shape[:2]
    pv=P@Rq.T; sx=pv[:,0]*k+t[0]; sy=-(pv[:,1]*k+t[1]); f=min(1.,700/np.ptp(sy[HEADV])); ox,oy=sx[HEADV].min(),sy[HEADV].min(); SH=int(np.ptp(sy[HEADV])*f)+4;SW=int(np.ptp(sx[HEADV])*f)+4
    zb=raster(np.c_[(sx-ox)*f,(sy-oy)*f],pv[:,2],HT,SH,SW)[2]
    def samp(X,N_):
        q=X@Rq.T; n=N_@Rq.T; x=q[:,0]*k+t[0]; y=-(q[:,1]*k+t[1]); xi=np.clip(((x-ox)*f).astype(int),0,SW-1); yi=np.clip(((y-oy)*f).astype(int),0,SH-1); vis=q[:,2]>zb[yi,xi]-.05
        n_=len(x); pd=(-n_)%1024; g_=lambda v:np.pad(v,(0,pd)).astype('f4').reshape(-1,1024); c=cv2.remap(photo.astype('f4'),g_(x),g_(y),cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE).reshape(-1,3)[:n_]; w=np.clip((n[:,2]-.12)/.6,0,1)**1.5*vis
        if occl is not None: w=w*occl(x,y)
        return c,w
    c1,w1=samp(X,N_); c2,w2=samp(X*[-1,1,1],N_*[-1,1,1]); w2=w2*.9
    a=np.zeros((1024,1024,3));A_=np.zeros((1024,1024)); 
    p1=w1**3;p2=w2**3; s=p1+p2+1e-9; a[m]=(c1*p1[:,None]+c2*p2[:,None])/s[:,None]; cov=np.clip(np.maximum(w1,w2)*2.2,0,1); A_[m]=cov
    # region: face (and scalp when the hair is painted), fading at the neck and the back
    ey=np.average(X[:,1],weights=None); eyeY=LP(P)[[33,263],1].mean(); fz=LP(P)[[33,263],2].mean()
    top=LP(P)[10,1]; chin=LP(P)[152,1]; reg=np.clip((X[:,1]-(chin-.28))/.22,0,1)
    if not scalp: reg=reg*np.clip((X[:,2]-(fz-1.05))/.35,0,1)*np.clip((top+.10-X[:,1])/.22,0,1)
    else: reg=reg*np.clip((X[:,2]-(fz-2.1))/.5,0,1)
    Rg=np.zeros((1024,1024)); Rg[m]=reg; A_*=Rg; er=cv2.erode(np.where(m,A_,1).astype('f4'),np.ones((9,9),'u1')); A_=np.where(m,np.minimum(A_,gaussian_filter(er,7)*1.15),0).clip(0,1)
    base=np.asarray(skin.resize((1024,1024),Image.LANCZOS)).astype(float)
    # de-light: keep the picture's own detail, take overall tone from skin
    def nb(v,s): return gaussian_filter(v*A_,s)/np.maximum(gaussian_filter(A_,s),1e-3)
    g=lum(a); low=nb(g,46); lowb=gaussian_filter(lum(base)*(m),46)/np.maximum(gaussian_filter(m.astype(float),46),1e-3)
    glob=(g*A_).sum()/A_.sum(); ratio=(g/np.maximum(low,8))*(low/glob)**lowkeep; ratio=np.clip(1+(ratio-1)*strength,.16,1.45)
    tone=np.stack([gaussian_filter(base[...,i]*m,60)/np.maximum(gaussian_filter(m.astype(float),60),1e-3) for i in range(3)],-1)
    if color:
        ch=np.stack([nb(a[...,i],5) for i in range(3)],-1); cg=np.maximum(lum(ch)[...,None],1); mean=np.stack([(ch[...,i]/cg[...,0]*A_).sum()/A_.sum() for i in range(3)]); tm=(tone/lum(tone)[...,None])[m].mean(0); chroma=np.clip((ch/cg)/mean,.6,1.5)*(.55*tm+.45*mean); new=ratio[...,None]*lum(tone)[...,None]*chroma
    else:
        # shadows run a little redder than highlights, as skin does
        new=tone*ratio[...,None]**np.array([.88,1.04,1.10])
    fine=lum(base)/np.maximum(gaussian_filter(lum(base),2.2),1); new*= (1+(fine-1)*.7)[...,None]
    out=base*(1-A_[...,None])+new*A_[...,None]
    if haircol is not None:                                 # cropped hair where the camera never saw: sides and back
        hx=np.zeros((1024,1024)); y,z=X[:,1],X[:,2]; rng=np.random.default_rng(1); edge=.10*np.sin(X[:,0]*19)+0
        back=np.clip((fz-.72-z+(eyeY+.25-y)*.12)/.22,0,1); nape=np.clip((y-(chin+.42))/.2,0,1); crown=np.clip(((eyeY+haircol[1])+.55*np.clip((fz-1.3-z),0,1)-y)/.22,0,1); ears=np.clip((abs(X[:,0])<.80).astype(float)+(z<fz-1.1),0,1)
        hx[m]=back*nape*crown*ears; hx=gaussian_filter(hx,1.5)*(1-.55*A_); n=gaussian_filter(rng.normal(size=(1024,1024)),(1.6,.7)); n/=n.std(); hc=np.array(haircol[0])[None,None]*(1+.22*n[...,None]); out=out*(1-hx[...,None]*.9)+hc*hx[...,None]*.9
    res=Image.fromarray(np.clip(out,0,255).astype('u1')); full=np.asarray(skin.resize((TS,TS),Image.LANCZOS)).astype(float); up=np.asarray(res.resize((TS,TS),Image.LANCZOS)).astype(float); mk=cv2.resize((m).astype('f4'),(TS,TS))[...,None]
    dt=lum(full)/np.maximum(gaussian_filter(lum(full),3),1); return Image.fromarray(np.clip(full*(1-mk)+up*(1+(dt-1)[...,None]*.4)*mk,0,255).astype('u1'))
if __name__=='__main__':
    im=Image.open(R+'Adolf_Eichmann_at_Trial1961.jpg'); L=detect(im)[0]; w,pose,e,Y=solve(L,macros('male',.55,.42,.45)); print('err',e,'yaw',np.degrees(np.arctan2(pose[0][0,2],pose[0][2,2]))); print(sorted(((round(float(v),2),n) for n,v in zip(NB,w) if v>.15),reverse=True)[:14])
