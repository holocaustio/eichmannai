from ras import *
from scipy.interpolate import RBFInterpolator
from scipy.spatial import cKDTree
from scipy.optimize import minimize
import time; t0=time.time()
import sys; from lms import L as LM; n_=sys.argv[1]; me_=LM[n_]
V,F,N=load(n_+'.ply'); q=np.load(n_+'_cam.npy'); T=1024; u,z=proj(V,q); R=Ro.from_euler('YXZ',q[:3],degrees=True); n=R.apply(N)
L=np.array(me_['pairs'],float)
W=RBFInterpolator(L[:,:2],L[:,2:]-L[:,:2],kernel='thin_plate_spline',smoothing=20)
gx=np.arange(0,1025,16); G=W(np.stack(np.meshgrid(gx,gx,indexing='xy'),-1).reshape(-1,2).astype(float)).reshape(65,65,2)
from scipy.ndimage import map_coordinates as mc
uv=u*T; d=np.stack([mc(G[...,k],[uv[:,1]/16,uv[:,0]/16],order=1,mode='nearest') for k in(0,1)],1); w=uv+d
im=cv2.imread(n_+'_col.png'); im=cv2.fastNlMeansDenoisingColored(im,None,3,5,5,15); bg=cv2.erode((im.min(-1)<246).astype('u1'),np.ones((me_.get('er',9),)*2,'u1')).astype(float)
C=np.stack([mc(im[...,k].astype(float),[w[:,1],w[:,0]],order=1,mode='nearest') for k in range(3)],1); inb=mc(bg,[w[:,1],w[:,0]],order=1,mode='constant')
Z,_=splat(u,z,np.zeros((len(V),1)),T); i=np.clip((u*T).astype(int),0,T-1); vis=(z>Z[i[:,1],i[:,0]]-.03)
# keep a margin off depth edges so the frames do not print onto the cheek
Zm=cv2.dilate(np.maximum(Z,-9).astype('f4'),np.ones((9,9))); edge=z>Zm[i[:,1],i[:,0]]-.10
conf=np.clip((n[:,2]-.12)/.45,0,1)*vis*edge*(inb>.95); 
print('seen',(conf>.2).mean(),round(time.time()-t0,1))
# symmetry plane of the head only
hd=V[(V[:,1]>-.15)]; S=hd[np.random.default_rng(0).choice(len(hd),2500,False)]; tr=cKDTree(hd)
def refl(P,a): m=np.array([np.cos(a[1])*np.cos(a[0]),np.sin(a[1]),np.cos(a[1])*np.sin(a[0])]); return P-2*np.outer((P@m)-a[2],m)
def at0(p,back=.05): i=np.flatnonzero(np.hypot(*(u*T-p).T)<6); return V[i[z[i]>z[i].max()-back]].mean(0)
md_=np.array([at0(me_['f'][k]) for k in('nose','chin')])
def c(a): m=np.array([np.cos(a[1])*np.cos(a[0]),np.sin(a[1]),np.cos(a[1])*np.sin(a[0])]); return .5*(abs(a[0]-me_['yaw']) if 'yaw' in me_ else 0)+me_.get('mid',.6)*np.abs(md_@m-a[2]).mean()+np.minimum(tr.query(refl(S,a),workers=4)[0],.08).mean()
import os,types
SC=n_+'_sym.npy'
if os.path.exists(SC): b=types.SimpleNamespace(x=np.load(SC),fun=0)
else:
    b=min((minimize(c,[a0,r0,md_.mean(0)@np.array([np.cos(a0),0,np.sin(a0)])],method='Nelder-Mead',options=dict(maxiter=120)) for a0 in me_.get('a0',(-.75,-.35,0,.35,.75)) for r0 in(-.12,.12)),key=lambda r:r.fun); np.save(SC,b.x)
a=b.x; print('sym',b.fun,a,round(time.time()-t0,1)); np.save('sym.npy',a)
ok=conf>.15; K=cKDTree(V[ok]); dd,j=K.query(refl(V,a),workers=4,k=1); j=np.flatnonzero(ok)[j]; mn=refl(N,[a[0],a[1],0]); ax_=np.array([np.cos(a[1])*np.cos(a[0]),np.sin(a[1]),np.cos(a[1])*np.sin(a[0])]); off=V@ax_-a[2]; cm=np.clip((np.abs(off)-me_.get('mirin',.10))/.08,0,1)*np.clip((.09-dd)/.05,0,1)*(np.einsum('ij,ij->i',mn,N[j])>.2)*conf[j]
wt=conf+(1-conf)*cm*.8*(1-conf)**2; Q=(C*conf[:,None]+C[j]*(cm*.8*(1-conf)**3)[:,None]); den=conf+cm*.8*(1-conf)**3; known=den>.12; col=np.zeros_like(C); col[known]=Q[known]/den[known,None]
un=np.flatnonzero(~known); kn=np.flatnonzero(known); dd,j=cKDTree(np.c_[V[kn],N[kn]*.12]).query(np.c_[V[un],N[un]*.12],k=12,workers=4); ww=1/(dd+.01)**2; col[un]=(col[kn][j]*ww[...,None]).sum(1)/ww.sum(1)[:,None]
print('filled',len(un)/len(V),round(time.time()-t0,1)); 
# hair on the unseen back of the head, then soften every estimated patch
import tintpoly; hp=tintpoly.hair(n_); hv=mc(hp,[w[:,1],w[:,0]],order=1)*(conf>.6); hs=np.median(C[hv>.5],0); hcol=C[hv>.5]; print('hair',hs)
up=V[:,1]-V[:,0]*np.tan(a[1])*np.sign(np.cos(a[1])); back=(V[:,2]<-.02)&(V[:,1]>-.28)&~known; rng=np.random.default_rng(1)
col[back]=hs*(.9+.25*rng.random((back.sum(),1)))
lum=col.mean(1); skin=(col[:,2]>95)&(col[:,2]>col[:,0]*1.12); so=np.flatnonzero(skin&(conf<.75)); al=np.flatnonzero(skin); ts=cKDTree(V[al]); _,jj=ts.query(V[so],k=40,workers=4)
for it in range(14): m_=col[al][jj].mean(1); b_=np.clip((.75-conf[so])/.5,0,1)[:,None]*.9; col[so]=col[so]*(1-b_)+m_*b_

# stand the head on the body
d=np.load(f'../build/mh_{n_}.npz'); PM=d['P']; H=PM[:len(d['reg'])][d['reg']==0]; md=H[np.abs(H[:,0])<.12]; md=md[md[:,2]>d['eL'][2]-.6]; nm=H[H[:,2].argmax()]; ch=md[(md[:,1]>nm[1]-.75)&(md[:,1]<nm[1]-.42)]; ch=ch[ch[:,2].argmax()]
f_=me_['f']; U=u*T
def at(p,back=.05): i=np.flatnonzero(np.hypot(*(U-p).T)<6); return V[i[z[i]>z[i].max()-back]].mean(0)
pt={k:at(p) for k,p in f_.items()}; a3=pt; mm=np.array([np.cos(a[1])*np.cos(a[0]),np.sin(a[1]),np.cos(a[1])*np.sin(a[0])]); sg=np.sign(pt['ear']@mm-a[2])*me_.get('side',1); mm=mm*sg; dd0=a[2]*sg
if 'sym' in me_:
    pass
src=[];dst=[];wt_=[]
eL,eR=d['eL'],d['eR']; side=me_.get("side",1)
def add(p,t,w): src.append(p);dst.append(t);wt_.append(w)
add((pt['e1']+pt['e2'])/2 if 'e2' in pt else pt['e1'],((eL+eR)/2 if 'e2' in pt else (eL if side>0 else eR))+[0,0,.13],2.); 
if 'e2' in pt: xs=sorted((pt['e1'],pt['e2']),key=lambda p:p@mm); add(xs[0],eR+[0,0,.13],1.); add(xs[1],eL+[0,0,.13],1.)
add(pt['nose'],nm,1.5); add(pt['chin'],ch,1.5); ea=np.array([me_.get('earx',.86),(eL[1]+eR[1])/2-.12,eL[2]-.85]); es=np.sign(pt['ear']@mm-dd0); add(pt['ear'],ea*[es,1,1],1.); add(pt['ear']-2*(pt['ear']@mm-dd0)*mm,ea*[-es,1,1],1.)
src=np.array(src);dst=np.array(dst);wt_=np.array(wt_); ms=np.average(src,0,wt_);mt=np.average(dst,0,wt_); K_=((src-ms)*wt_[:,None]).T@(dst-mt); A_,S_,B_=np.linalg.svd(K_); Dg=np.diag([1,1,np.sign(np.linalg.det(A_@B_))]); Rm=(A_@Dg@B_).T; sc=(S_*np.diag(Dg)).sum()/(wt_[:,None]*(src-ms)**2).sum(); 
yax=np.array([0,1,0])-mm[1]*mm; yax/=np.linalg.norm(yax); R0=np.stack([mm,yax,np.cross(mm,yax)]); s1=(src-ms)@R0.T; d1=dst-mt; num=(wt_*(s1[:,1]*d1[:,2]-s1[:,2]*d1[:,1])).sum(); den_=(wt_*(s1[:,1]*d1[:,1]+s1[:,2]*d1[:,2])).sum(); th_=np.arctan2(num,den_); Rm=Ro.from_euler('X',th_).as_matrix()@R0; r1=(src-ms)@Rm.T; sc=me_.get('scale') or (wt_[:,None]*r1*d1).sum()/(wt_[:,None]*r1**2).sum(); mt=mt+[-(mt[0]+sc*(dd0-ms@mm)),0,0]; print('pitch',np.degrees(th_).round(1))
X=sc*(V-ms)@Rm.T+mt; print('scale',round(sc,3),'err',np.linalg.norm(sc*(src-ms)@Rm.T+mt-dst,axis=1).round(2)); np.save(n_+'_X.npy',X); N3=N@Rm.T

xx,yy_,zz=X.T; lm_=col.mean(1); r2=np.random.default_rng(5); hzm=(zz<np.where(np.abs(xx)>.72,.10,.32))&(yy_>7.55)&(yy_<me_.get('hairtop',99))&(conf<.5)&(lm_>hs.mean()*1.25); col[hzm]=hs*(.85+.3*r2.random((hzm.sum(),1)))
skf=(conf>.6)&(hv<.2)&(np.abs(xx)<.6)&(zz>.9)&(yy_>8.15)&(yy_<8.7); fs=np.median(col[skf],0) if skf.sum()>50 else None
if fs is not None and me_.get('fore',True):
    st=(np.abs(xx)<.66)&(zz>.95)&(yy_>8.12)&(yy_<me_.get('foretop',8.75))&(conf<.35)&(lm_<fs.mean()*.62); col[st]=fs; print('stray',st.sum())

if n_!='baror':
    fc=(conf>.6)&(hv<.2)&(zz>.5)&(yy_>7.0)&(yy_<7.9)&(col[:,2]>col[:,0]*1.12)&(lm_>80); fm=np.median(col[fc],0); lm_=col.mean(1)
    b2=(yy_>6.55)&(yy_<7.62)&(zz>.15)&(np.abs(xx)<.95)&(conf<.80)&((lm_<fm.mean()*.62)|((col.max(1)-col.min(1))<22))&~((np.abs(xx)>.7)&(n_=='servatius')); gd=np.flatnonzero((yy_>6.9)&(yy_<7.75)&(zz>.0)&(lm_>fm.mean()*.75)&(col[:,2]>col[:,0]*1.12)); _,j_=cKDTree(X[gd]).query(X[b2],k=60,workers=2); col[b2]=col[gd][j_].mean(1)*.5+fm*.5; print('chin',b2.sum())
if me_.get('dome'):
    lo_,hi_=me_['dome']; sel=(yy_>8.05)&(yy_<lo_+.12)&(np.abs(xx)<1.05); c0=np.array([0,8.0,(np.percentile(zz[sel],1)+np.percentile(zz[sel],99))/2]); D_=X-c0; A2=np.c_[D_[sel][:,0]**2,D_[sel][:,1]**2,D_[sel][:,2]**2]; k_=np.linalg.lstsq(A2,np.ones(len(A2)),rcond=None)[0]; k_[1]=np.clip(k_[1],1/1.12**2,1/.98**2); rr=np.sqrt(np.clip((D_**2)@k_,1e-6,None)); wd=np.clip((yy_-lo_)/(hi_-lo_),0,1); wd=wd*wd*(3-2*wd); X=X*(1-wd[:,None])+(c0+D_/rr[:,None])*wd[:,None]; np.save(n_+'_X.npy',X); print('dome',1/np.sqrt(k_))

if me_.get('relief'):
    from scipy.sparse import coo_matrix
    e_=np.r_[F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]]; nv=len(X); Aj=coo_matrix((np.ones(len(e_)*2),(np.r_[e_[:,0],e_[:,1]],np.r_[e_[:,1],e_[:,0]])),(nv,nv)).tocsr(); Aj.data[:]=1; dg=np.asarray(Aj.sum(1)).ravel()+1e-9
    def lap(P_,m,it,k=.6):
        P_=P_.copy()
        for _ in range(it): P_[m]=P_[m]*(1-k)+(Aj[m]@P_)/dg[m][:,None]*k
        return P_
    def bump(o=np.array([0,7.75,.45]),b=.075):
        d_=X-o; r_=np.linalg.norm(d_,axis=1); th=np.arctan2(d_[:,0],d_[:,2]); ph=np.arcsin(d_[:,1]/r_); i1=((th+np.pi)/.045).astype(int); i2=((ph+1.6)/.045).astype(int); g_=np.full((142,74),np.nan)
        fr=(N3*d_).sum(1)>0; k_=i1*74+i2
        o_=np.lexsort((r_,k_)); o_=o_[fr[o_]]; kk,st=np.unique(k_[o_],return_index=True); ct=np.diff(np.r_[st,len(o_)]); g_.ravel()[kk]=r_[o_][st+(ct*.3).astype(int)]
        from scipy.ndimage import generic_filter; h_=generic_filter(np.where(np.isnan(g_),9,g_),lambda q_:np.nanpercentile(np.where(q_>8,np.nan,q_),18) if (q_<8).any() else np.nan,size=7); return r_-h_[i1,i2]
    bp=bump(); lm_=col.mean(1); face=(zz>.35)&(yy_>6.75)&(yy_<8.6)&(np.abs(xx)<.88); eyeb=(yy_>7.72)&(yy_<8.3)
    fr_=face&eyeb&(bp>me_.get('fb',.085))&~((np.abs(xx)<.24)&(yy_<7.95))&(yy_<8.2); cab=(yy_<7.45)&(zz>.25)&(bp>.028)&(np.abs(xx)>.24)&(np.abs(xx)<.95); print('frame',fr_.sum(),'cable',cab.sum())
    grey=face&(((col[:,2]-col[:,0])<20)|(lm_<70))&((conf<.55)|cab)&~fr_&~((yy_>8.38)&(hv>.3)); grey=grey|(face&~fr_&(yy_>8.10)&(yy_<8.42)&(np.abs(xx)<.62)&(lm_<82)&(X[:,2]>1.0)); ok_=np.flatnonzero(face&~grey&~fr_&(col[:,2]-col[:,0]>28)&(lm_>95)); _,j_=cKDTree(X[ok_]).query(X[grey|cab],k=50,workers=2); col[grey|cab]=col[ok_][j_].mean(1)
    col[fr_]=np.array(me_['relief'])*(.8+.5*r2.random((fr_.sum(),1)))
    from scipy.ndimage import binary_dilation
    m_=cab.copy(); 
    for _ in range(3): m_=m_|(Aj@m_.astype(float)>0)
    X=lap(X,np.flatnonzero(m_&(yy_<7.45)),70); hm=np.flatnonzero((yy_>8.0)&(zz<1.6)&(((col[:,2]-col[:,0])<24)&(lm_>75))); X=lap(X,hm,14); np.save(n_+'_X.npy',X)

if me_.get('mirin')==0:
    lm_=col.mean(1); ml=(np.abs(xx)<.30)&(zz>.9)&(yy_>6.8)&(yy_<me_.get('brow',8.6))&(lm_<100)&~((np.abs(xx)>.10)&(yy_>7.75)&(yy_<8.2))&~((yy_>7.15)&(yy_<7.42)&(np.abs(xx)<.27)&(lm_>45)); gg=np.flatnonzero((np.abs(xx)<.6)&(zz>.8)&(yy_>6.8)&(yy_<8.6)&(lm_>120)&(col[:,2]>col[:,0]*1.1)); _,j_=cKDTree(X[gg]).query(X[ml],k=40,workers=2); col[ml]=col[gg][j_].mean(1); print('mid',ml.sum())

if me_.get('mirin')==0:
    FI=np.load(n_+'_front.npz')['I']; dx,dy=me_.get('fshift',(0,0)); px=(xx-dx)*184.3+512; py=512-(yy_-dy-7.75)*184.3; fc_=np.stack([mc(FI[...,i_],[py,px],order=1,mode='nearest') for i_ in range(3)],1)
    hl=me_.get('hairline',8.78); lm_=col.mean(1); hc=hl+.13*np.exp(-((xx-me_.get('side',1)*.42)/.15)**2)+.09*np.exp(-((xx+me_.get('side',1)*.46)/.15)**2)-.16*np.clip((np.abs(xx)-.5)/.15,0,1); sm_=lambda v:np.clip(v,0,1)**2*(3-2*np.clip(v,0,1))
    hb=(zz>.5)&(np.abs(xx)<.62)&(yy_>hc+.018*np.sin(xx*57)+.012*np.sin(xx*131+1))&(yy_<9.6)&(lm_>hs.mean()*1.2); col[hb]=hs*(.85+.3*r2.random((hb.sum(),1)))
    fs=(me_.get('side',1)*xx<0)|(np.abs(xx)<.7); sd_=(np.abs(xx)>.55)&(yy_>8.30)&(zz<1.10+.10*np.sin(yy_*9))&(lm_>hs.mean()*1.25); sd_|=(np.abs(xx)>.55)&(yy_>8.62)&(lm_>hs.mean()*1.25)&(me_.get('side',1)*xx<0); sd_|=(((yy_>8.45)&(zz<.95))|((yy_>7.8)&(zz<.30)&(np.abs(xx)<.8)))&(lm_>hs.mean()*1.6); col[sd_]=hs*(.85+.3*r2.random((sd_.sum(),1))); print('side hair',sd_.sum())
    ref=np.median(col[(np.abs(xx)>.45)&(np.abs(xx)<.8)&(zz>.7)&(yy_>7.2)&(yy_<7.9)&(lm_>110)],0); f0=np.median(fc_[(np.abs(xx)<.5)&(zz>.9)&(yy_>7.3)&(yy_<8.4)],0); fc_=fc_*(ref/f0)
    wf=sm_((.66-np.abs(xx))/.20)*sm_((N3[:,2]-.12)/.3)*sm_((zz-.55)/.25)*sm_((yy_-me_.get('flo',6.9))/.15)*sm_((hc-.02-yy_)/.05); col=col*(1-wf[:,None])+fc_*wf[:,None]
if n_=='baror':
    far=np.flatnonzero((xx>.28)&(zz<.85)&(yy_>6.7)&(yy_<9.0)); near=np.flatnonzero((xx<-.1)&(conf>.3)); _,j_=cKDTree(X[near]).query(X[far]*[-1,1,1],k=6,workers=2); wq=np.clip((.85-zz[far])/.15,0,1)[:,None]; col[far]=col[far]*(1-wq)+col[near][j_].mean(1)*wq
    kp=(yy_>8.72+.22*np.clip(zz,-.3,1.1))&(zz<1.12); hr=(yy_>hc-.02)&~kp&(col[:,0]-col[:,2]<-0)&(col[:,2]-col[:,0]>14)&(col.mean(1)<110); hr|=(yy_>8.6)&~kp&(col[:,2]-col[:,0]>14)&(col.mean(1)<100); col[hr]=hs*(.8+.35*r2.random((hr.sum(),1))); col[kp]=np.array([26,24,23.])*(.95+.1*r2.random((kp.sum(),1)))
    bd=sm_((.50-np.abs(xx))/.10)*sm_((7.20+.10*np.clip((np.abs(xx)-.26)/.1,0,1)*2-yy_)/.07)*sm_((zz-.75)/.15)*sm_((yy_-6.62)/.06); bc=np.array([34,38,44.])*(.6+.8*r2.random((len(xx),1))); col=col*(1-bd[:,None])+bc*bd[:,None]
if n_=='hausner':
    from scipy.sparse import coo_matrix
    e_=np.r_[F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]]; nv=len(X); Aj=coo_matrix((np.ones(len(e_)*2),(np.r_[e_[:,0],e_[:,1]],np.r_[e_[:,1],e_[:,0]])),(nv,nv)).tocsr(); Aj.data[:]=1; dg=np.asarray(Aj.sum(1)).ravel()+1e-9
    lm_=col.mean(1); face=(zz>.05)&(yy_>6.9)&(np.abs(xx)<1.0); dk=face&((lm_<92)|(col[:,2]-col[:,0]<26))&(yy_<8.6)&~((yy_>8.28)&(zz<.55)); dk|=(yy_>8.4)&(zz>.30)&(np.abs(xx)<.8)&((lm_<100)|(col[:,2]-col[:,0]<26)); dk|=face&fr_
    for _ in range(4): dk=dk|((Aj@dk.astype(float)>0)&face)
    gd=np.flatnonzero((yy_>7.0)&(zz>.2)&~dk&(lm_>105)&(col[:,2]-col[:,0]>28)); _,j_=cKDTree(X[gd]).query(X[dk],k=60,workers=2); col[dk]=col[gd][j_].mean(1)
    fb=face&(yy_>7.72)&(yy_<8.42)&(bp>.035)&~((np.abs(xx)<.2)&(yy_<8.0))&~((np.abs(xx)>.78)&(zz<.35))
    for _ in range(3): fb=fb|((Aj@fb.astype(float)>0)&face)
    mi=np.flatnonzero(fb); X=X.copy()
    for _ in range(260): X[mi]=X[mi]*.35+(Aj[mi]@X)/dg[mi][:,None]*.65
    np.save(n_+'_X.npy',X); xx,yy_,zz=X.T; print('clean',dk.sum(),fb.sum())
    br=np.exp(-(((np.abs(xx)-.32)/.24)**4+((yy_-8.27-.05*np.cos((np.abs(xx)-.30)*5))/.045)**2))*(zz>.7)*.62; col=col*(1-br[:,None])+hs*.8*br[:,None]
if me_.get('eyes'):
    vs=np.sign((xx*conf).sum()); lm_=col.mean(1); hz=np.clip((.06-vs*xx)/.12,0,1)*np.clip((zz+.15)/.2,0,1)*(yy_>6.95)
    far=np.flatnonzero(hz>0); near=np.flatnonzero((vs*xx>-.03)&(conf>.2)); _,j_=cKDTree(X[near]).query(X[far]*[-1,1,1],k=5,workers=2); col[far]=col[far]*(1-hz[far,None])+col[near][j_].mean(1)*hz[far,None]
    FI=np.load(n_+'_front.npz')['I']; ex,ey=me_['eyes']; skn=np.median(col[(np.abs(xx)>.35)&(np.abs(xx)<.65)&(yy_>7.4)&(yy_<7.75)&(zz>.7)],0); ks=me_.get('eyek',1.0); sm2=lambda v:np.clip(v,0,1)**2*(3-2*np.clip(v,0,1))
    fsk=np.median(FI[495:540,430:455].reshape(-1,3),0); px=(xx-np.sign(xx)*(ex-.30))/ks*1; px=np.sign(xx)*(.30+(np.abs(xx)-ex)/ks)*184.3+512; py=512-(7.97+(yy_-ey)/ks-7.75)*184.3
    fe=np.stack([mc(FI[...,i_],[py,px],order=1,mode='nearest') for i_ in range(3)],1)*(skn/fsk)
    raw=fe/(skn/fsk); fe=raw.mean(1)[:,None]/fsk.mean()*skn; st_=raw.max(1)-raw.min(1); lr=raw.mean(1); nw=np.clip((52-st_)/24,0,1)*np.clip((lr-70)/50,0,1); fe=fe*(1-nw[:,None])+np.array([188,196,204.])*(np.clip(lr/185,.55,1.05)*.9)[:,None]*nw[:,None]; iw=np.clip((78-lr)/25,0,1); fe=fe*(1-iw[:,None])+(np.array([38,48,62.])*np.clip(lr/40,.35,1.3)[:,None])*iw[:,None]
    rr_=np.sqrt(((np.abs(xx)-ex)/.215)**2+(np.where(yy_>ey,(yy_-ey)/.095,(yy_-ey)/.15))**2); we=sm2((1.05-rr_)/.35)*(zz>.6); col=col*(1-we[:,None])+fe*we[:,None]
    sock=np.exp(-(((np.abs(xx)-ex*.75)/.3)**2+((yy_-ey-.06)/.17)**2))*(zz>.7)*(1-we); t_=np.maximum(col.mean(1),1); lf=np.maximum(skn.mean()*.52/t_,1); col*=(1+(lf-1)*np.clip(sock*1.1,0,.8))[:,None]; print('eyes',vs,skn.round())
if n_=='landau':
    q_=np.exp(-((np.abs(xx)/.66)**6+((yy_-8.20)/.17)**4))*(zz>.7)*(1-we); tl=col.mean(1)/skn.mean(); col=col*(1-q_[:,None])+(skn*np.clip(tl,.80,1.05)[:,None])*q_[:,None]
    br=np.exp(-(((np.abs(xx)-.34)/.25)**4+((yy_-8.25-.05*np.cos((np.abs(xx)-.30)*5))/.05)**2))*(zz>.7)*.7; col=col*(1-br[:,None])+hs*.9*br[:,None]
    er_=(np.abs(xx)>.84)&(yy_>7.45)&(yy_<8.35)&(zz>-.15)&(col.mean(1)<skn.mean()*.72); col[er_]=skn*.88
if n_=='halevi':
    tm=(xx<-.60+.55*np.clip(yy_-8.50,0,.5)+.022*np.sin(yy_*41)+.014*np.sin(yy_*97+zz*30))&(yy_>8.34+.03*np.sin(zz*25))&(col.mean(1)>62); col[tm]=hs*(.85+.3*r2.random((tm.sum(),1))); print('temple',tm.sum())
np.savez_compressed(n_+'_paint.npz',hs=hs,col=col.astype('f4'),known=known,conf=conf)
def view(yaw,S=600):
    r=Ro.from_euler('Y',yaw,degrees=True); p=r.apply(X-[0,7.75,.5]); m=r.apply(N3); s=.62+.38*np.clip(m@[.3,.55,.78],0,1); uu=np.c_[.5+p[:,0]*.27,.5-p[:,1]*.27]; Z,A=splat(uu,p[:,2],col*s[:,None]*1.1,S); A[Z<-8]=255; return A.clip(0,255).astype('u1')
np.save(n_+'_bp.npy',bp) if me_.get('relief') else 0; sd=-me_.get('side',1); cv2.imwrite(n_+'_look.png',np.hstack([cv2.resize(cv2.imread(n_+'_col.png'),(600,600),interpolation=cv2.INTER_AREA)]+[view(y) for y in(35*sd,0,-40*sd)])); print(round(time.time()-t0,1))
