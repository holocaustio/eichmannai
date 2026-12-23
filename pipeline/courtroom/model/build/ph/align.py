"""moves the clean head on to the photograph: features, ear, jaw and outline. symmetric, smooth."""
import sys; sys.path.insert(0,'/work/courtroom/build/ph')
from fitp import *; from facefit import *
from scipy.optimize import least_squares
import shape as SH
PB=lambda sx:(BASE[:13380,0]*sx>.69)&(BASE[:13380,2]>.33)&(BASE[:13380,2]<.64)&(BASE[:13380,1]>6.74)&(BASE[:13380,1]<7.365)
E1,E2=np.where(PB(1))[0],np.where(PB(-1))[0]; EL=E1; Q_=BASE[EL]; _k=lambda m,v:EL[np.where(m)[0][v[m].argmin()]]
EV=dict(top=_k((Q_[:,0]>.74)&(Q_[:,2]>.44)&(Q_[:,2]<.58),-Q_[:,1]),back=_k(Q_[:,0]>.74,Q_[:,2]),bottom=_k((Q_[:,2]>.42)&(Q_[:,1]<6.95),Q_[:,1]))
ba=lambda f:(lambda x,y:f(x/4+95,y/4+145)); bc_=lambda f:(lambda x,y:f(x/10+160,y/10+10)); sc=lambda n,L:[tuple((np.array(p)-CF[n]['box'][:2])*CF[n]['up']) for p in L]
AN=dict(  # ear points in the photograph; which part of the cut-out's outline is the skull (use) and which is hair standing off it (hair)
 landau=dict(ear=dict(top=(695,547),back=(738,606),bottom=(658,742)),use=lambda x,y:(x>480)&(y<640)|(x<=480)&(y<870)),
 raveh=dict(ear=dict(top=(690,443),back=(740,520),bottom=(650,680)),use=lambda x,y:(x>450)&(y<600)|(x<=450)&(y<900)),
 halevi=dict(ear=dict(top=(795,512),back=(815,580),bottom=(775,712)),use=lambda x,y:(x<330)&(y>745)&(y<880),hair=lambda x,y:(y<560),thick=lambda x,y:.08+.26*np.clip((340-y)/110,0,1)),
 hausner=dict(ear=dict(top=(605,255),back=(642,330),bottom=(567,418)),use=lambda x,y:((x>450)&(y<275)|(x<=450)&(y<640))&~((x<262)&(y>270)&(y<420))),
 baror=dict(ear=dict(zip(('top','back','bottom'),sc('baror',CF['baror']['ear']))),use=ba(lambda x,y:(x>184)&(y>237)),hair=ba(lambda x,y:(y<232)),thick=ba(lambda x,y:.08+.09*np.clip((x-222)/20,0,1)+.09*np.clip((200-y)/20,0,1))),
 bach=dict(ear=dict(zip(('top','back','bottom'),sc('bach',CF['bach']['ear']))),use=bc_(lambda x,y:(x<190)&(y>34)&(y<85)),hair=bc_(lambda x,y:((x>181)&(y<33))|(x>215)&(y<66)),thick=bc_(lambda x,y:.10+.13*np.clip((31-y)/8,0,1))),
 eichmann=dict(phone=(425,915),use=lambda x,y:((x<=700)&(y<560)|(x>700)&(y<1080))&~((x>900)&(y>500)&(y<790))),
 servatius=dict(ear=dict(top=(237,400),back=(184,480),bottom=(238,606)),use=lambda x,y:((x<=130)&(y>290)&(y<590)|(x>420)&(y<880)&(y>395))&~((x>675)&(y>500)&(y<665)),hair=lambda x,y:((x<=420)&(y<590)|(x>420)&(y<390))&~((x>215)&(x<350)&(y<168)),thick=lambda x,y:.05+.18*np.clip((270-y)/90,0,1)+.22*np.clip((x-540)/90,0,1)),
)
HP=dict(baror=sc('baror',[(254,238),(248,222),(240,218),(232,220),(228,228),(218,238),(205,246),(198,240),(196,232),(192,222),(183,218),(172,222),(165,232),(160,240),(152,248),(140,243),(128,236),(118,241),(108,235),(110,205),(120,180),(140,158),(180,150),(215,158),(240,185),(264,212),(266,240)]),
 bach=sc('bach',[(181,31),(183,31.5),(191,31),(192,34),(190,40),(186,45),(191,48),(193,57),(196,58),(198,55),(203,50),(208,50.5),(212,57),(213,66),(216,72),(224,75),(235,60),(238,48),(236,32),(226,20),(210,15),(196,15),(185,20),(178,29)]),  # the hair, traced on the photograph
 landau=[(600,285),(560,335),(510,360),(497,400),(497,470),(520,520),(555,565),(605,592),(622,592),(640,560),(690,540),(735,560),(750,620),(752,665),(800,665),(800,400),(740,290),(690,270)],
 raveh=[(470,120),(500,200),(492,300),(500,380),(515,425),(560,452),(622,458),(650,450),(690,435),(730,460),(748,520),(730,650),(770,650),(800,420),(790,320),(720,190),(600,120)],
 hausner=[(455,95),(462,170),(470,220),(505,245),(555,262),(575,250),(605,246),(630,268),(645,290),(665,290),(640,190),(560,100)],
 eichmann=[(250,640),(250,420),(330,280),(420,200),(520,160),(640,140),(780,150),(880,230),(920,300),(880,290),(760,245),(640,238),(520,262),(445,330),(430,420),(415,480),(425,560),(445,650),(405,745),(350,760),(300,680)],
 halevi=[(236,590),(256,500),(288,402),(330,385),(430,372),(500,385),(540,440),(575,480),(612,475),(640,445),(665,485),(700,508),(770,500),(800,505),(825,560),(828,660),(870,660),(870,400),(800,260),(690,200),(500,130),(330,170),(220,280),(195,420),(205,560)],
 servatius=[(760,400),(690,378),(640,330),(600,290),(550,270),(500,290),(485,330),(420,345),(395,385),(350,395),(300,400),(237,395),(190,420),(172,480),(180,560),(210,620),(200,680),(150,650),(40,600),(60,460),(110,290),(160,190),(250,110),(330,80),(420,110),(600,160),(720,240),(780,330)],
)
def contour(m,use,k=1.):
    cs,_=cv2.findContours((m>.5).astype('u1'),cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE); c=max(cs,key=cv2.contourArea)[:,0].astype(float); s=lambda v:gaussian_filter(v,4,mode='wrap'); c=np.c_[s(c[:,0]),s(c[:,1])]
    t=np.roll(c,-3,0)-np.roll(c,3,0); n=np.c_[t[:,1],-t[:,0]]; n/=np.linalg.norm(n,axis=1)[:,None]+1e-9
    q=np.clip((c+n*6).astype(int),0,[m.shape[1]-1,m.shape[0]-1]); 
    if m[q[:,1],q[:,0]].mean()>.5: n=-n
    b=(c[:,0]>4)&(c[:,1]>4)&(c[:,0]<m.shape[1]-5)&(c[:,1]<m.shape[0]-5)&use(c[:,0],c[:,1]); return c[b],n[b]
def proj(P,pose): q=P@pose[0].T*pose[1]; return np.c_[q[:,0]+pose[2][0],-(q[:,1]+pose[2][1])],q[:,2]
def rbf(A,D,w,X,lam):
    """biharmonic spline with an affine part"""
    n=len(A); K=np.linalg.norm(A[:,None]-A[None],axis=-1); K[np.arange(n),np.arange(n)]+=lam/np.maximum(w,1e-3)*(-1); T_=np.c_[np.ones(n),A]; M=np.zeros((n+4,n+4)); M[:n,:n]=K; M[:n,n:]=T_; M[n:,:n]=T_.T; R_=np.zeros((n+4,3)); R_[:n]=D; c=np.linalg.solve(M+1e-9*np.eye(n+4),R_)
    out=np.zeros_like(X)
    for ch in np.array_split(np.arange(len(X)),max(1,len(X)//2000)): out[ch]=np.linalg.norm(X[ch][:,None]-A[None],axis=-1)@c[:n]+np.c_[np.ones(len(ch)),X[ch]]@c[n:]
    return out
def hairmask(P,pose,n,near):
    """per vertex: 1 where the photograph shows hair (mirrored for the far side, reasoned for the back)"""
    im=np.zeros((1400,1200),'u1'); cv2.fillPoly(im,[np.int32(HP[n])],1); im=cv2.GaussianBlur(im.astype('f4'),(0,0),6); T3=quads(BV,BU)[0]; Nn=normals(P,T3); out=np.zeros(len(P)); W_=np.zeros(len(P))
    for s_ in(1,-1):
        Q=P*[s_,1,1]; xy,_=proj(Q,pose); nz=((Nn*[s_,1,1])@pose[0].T)[:,2]; x=np.clip(xy.astype(int),0,[1199,1399]); w=np.clip((nz-.05)/.25,1e-6,1)*(1 if s_*near>0 or s_==1 else 1); w=np.where(Q[:,0]*near>-.05,w,w*.02) if s_==-1 else w; out+=im[x[:,1],x[:,0]]*w; W_+=w
    m=out/W_; seen=np.clip(W_*4,0,1); ey=LP(P)[[33,263],1].mean(); back=np.clip((P[:,1]-(ey-.42))/.15,0,1)*((P[:,2]<.35)|((P[:,1]>ey+.75)&('hair' in AN[n]))); m=m*seen+(1-seen)*back; ear=np.zeros(len(P),bool); ear[np.r_[E1,E2]]=True; m[ear]=0; m[(P[:,1]<ey-.75)|(P[:,1]<6.5)]=0
    return m*(BA['regions']==0) if len(BA['regions'])==len(P) else m
WIDE=dict(bach=(1.,1.),baror=(1.,1.),servatius=(1.17,1.10),landau=(1.10,1.03),raveh=(1.07,1.0),eichmann=(.97,1.0),halevi=(1.0,1.0),hausner=(1.0,1.0))   # crown, jaw
def widen(P,n):
    a,b=WIDE[n]; ey=LP(P)[[33,263],1].mean(); t=np.clip((P[:,1]-(ey-.1))/.6,0,1); t=t*t*(3-2*t); f=np.clip((P[:,1]-6.3)/.5,0,1); P=P.copy(); P[:,0]*=1+((b-1)*(1-t)+(a-1)*t)*f*(abs(P[:,0])<1.3); return P
def polish(P,hm,ey):
    """even out the scalp"""
    T3=quads(BV,BU)[0]; Q=smooth(P,T3,14,.5); w=np.clip((P[:,1]-ey-.42)/.35,0,1)*(abs(P[:,0])<1.25); w=np.maximum(w,np.clip((P[:,1]-ey+.1)/.3,0,1)*np.clip((.2-P[:,2])/.3,0,1)*(abs(P[:,0])<.78)); w[13380:]=0; er=np.zeros(len(P)); er[np.r_[E1,E2]]=1; er=np.clip(smooth(np.repeat(er[:,None],3,1),T3,3,.6)[:,0]*2.5,0,1); w=w*(1-er)
    c=np.array([0,ey,.35]); k=np.linalg.norm(P-c,axis=1).clip(.1)/np.linalg.norm(Q-c,axis=1).clip(.1); k=np.median(k[w>.9]); return P+((c+(Q-c)*k)-P)*w[:,None]
def align(n,iters=7,verbose=True):
    fn=f'ph/{n}_al.pkl'; d=fitted(n); an=AN[n]; L=d['L'][:468,:2]; m=np.load(f'ph/{n}_m.npy'); S0=np.ptp(L[:,1]); P=SH.warp(d['P0'],n,bool(an.get('hair'))); P=widen(P,n); pose=d['pose']; C,N=contour(m,an['use']); kk0=pose[1]
    if 'hair' in an: Ch,Nh=contour(m,an['hair']); C=np.r_[C,Ch-Nh*(an['thick'](Ch[:,0],Ch[:,1])*pose[1])[:,None]]; N=np.r_[N,Nh]
    near=1 if pose[0][2,0]>0 else -1    # which ear the camera sees
    mir=np.array([-1,1,1.]); hd=np.where((P[:13380,1]>6.0)&(abs(P[:13380,0])<1.6))[0]
    # mirrored vertex index
    from scipy.spatial import cKDTree
    wL=np.ones(468); wL[OVAL]=.12; wL[[152,148,377]]=.5; wL[[33,133,159,145,362,263,386,374,61,291,0,17,13,14,1,4,2,98,327]]=2
    wL=d.get('lw',wL); eid=[];ept=[]
    if 'ear' in an:
        for k,p in an['ear'].items(): v=EV[k]; eid.append(v if near>0 else None); ept.append(p)
        if near<0:   # the same point on the other ear
            tr=cKDTree(BASE[:13380]); eid=[tr.query(BASE[EV[k]]*mir)[1] for k in an['ear']]
    ept=np.array(ept,float).reshape(-1,2)
    for it in range(iters):
        X=LP(P); A=[X];T2=[L];w=[wL*(.55 if it<iters-3 else 1)+1e-6]
        if len(eid): A.append(P[eid]);T2.append(ept);w.append(np.full(len(eid),4.))
        if 'phone' in an:
            e=EL if near>0 else np.array([cKDTree(BASE[:13380]).query(BASE[v]*mir)[1] for v in EL]); c=P[e].mean(0); a=c+[near*.22,0,0]; A.append(a[None]);T2.append(np.array([an['phone']],float));w.append(np.array([5.]))
        # outline pairs
        xy,z=proj(P,pose); f=640/np.ptp(xy[hd,1]); o=xy[hd].min(0)-10; H=int(np.ptp(xy[hd,1])*f)+int(20*f);W_=int(np.ptp(xy[hd,0])*f)+int(20*f); tid,bc,_=raster((xy-o)*f,z,HT,H,W_); mk=(tid>=0).astype('u1'); cs,_=cv2.findContours(mk,cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE); c=max(cs,key=cv2.contourArea)[:,0]; c=c[::max(1,len(c)//260)]
        nn=np.stack([gaussian_filter(mk.astype(float),4,order=q) for q in((0,1),(1,0))],-1); n2=-nn[c[:,1],c[:,0]]; n2/=np.linalg.norm(n2,axis=1)[:,None]+1e-9
        P3=(P[HT[tid[c[:,1],c[:,0]]]]*bc[c[:,1],c[:,0]][...,None]).sum(1); p2=c/f+o
        D=C[None]-p2[:,None]; along=(D*n2[:,None]).sum(-1); across=np.linalg.norm(D-along[...,None]*n2[:,None],axis=-1); ok=(n2@N.T)>.6; cost=across+.15*abs(along)+1e4*(~ok); j=cost.argmin(1); g=(cost[np.arange(len(j)),j]<S0*.12)&(across[np.arange(len(j)),j]<S0*.05); 
        ear_=np.isin(HT[tid[c[:,1],c[:,0]]][:,0],np.r_[EL,E1,E2]); g&=~ear_; bp=(BASE[HT[tid[c[:,1],c[:,0]]]]*bc[c[:,1],c[:,0]][...,None]).sum(1); g&=np.where(bp[:,2]<.45,bp[:,1]>(6.95 if n=='servatius' else 7.25),bp[:,1]>6.72)
        tgt=p2+along[np.arange(len(j)),j][:,None]*n2; A.append(P3[g]);T2.append(tgt[g]);w.append(np.full(g.sum(),.9)); cerr=np.linalg.norm(tgt[g]-p2[g],axis=1).mean()/S0
        A=np.concatenate(A);T2=np.concatenate(T2);w=np.concatenate(w)
        # camera
        Rq,k,t=pose
        def cam(q): return cv2.Rodrigues(q[:3])[0]@Rq,k*np.exp(q[3]),t+q[4:6]*S0
        def res(q): x,_=proj(A,cam(q)); return np.r_[((x-T2)*np.sqrt(w)[:,None]/S0).ravel(),q[:2]*(3. if 'lw' in d else 0)]
        if it<iters-2: pose=cam(least_squares(res,np.zeros(6),loss='soft_l1',f_scale=.02).x)
        Rq,k,t=pose; x,_=proj(A,pose); e2=(T2-x)*[1,-1]/k
        if it==iters-1 or verbose and it%3==0: print(n,it,'yaw %.0f'%np.degrees(np.arctan2(Rq[0,2],Rq[2,2])),'features %.4f ear %.4f outline %.4f n=%d'%(np.linalg.norm(e2[:468],axis=1).mean()*k/S0,np.linalg.norm(e2[468:468+max(1,len(eid))],axis=1).mean()*k/S0,cerr,g.sum()))
        # displacement in the head frame; on the midline it may not move sideways
        B=Rq[:2]; d3=e2@B; mid=np.exp(-(A[:,0]/.12)**2)[:,None]; By=B[:,1:]; dm=np.c_[np.zeros(len(A)),e2@np.linalg.pinv(By).T]; lim=np.linalg.norm(dm,axis=1)[:,None]/np.maximum(np.linalg.norm(d3,axis=1)[:,None],1e-6); yw=abs(np.degrees(np.arctan2(Rq[0,2],Rq[2,2]))); no=468+len(eid); mid[no:]=np.maximum(mid[no:],np.clip((yw-26)/12,0,1)*(.95 if n!='eichmann' else .6)); mid*=(lim<2.6); d3=d3*(1-mid)+dm*mid
        # the side turned away is seen edge-on: trust it less
        s=np.clip(.5+near*A[:,0]*1.4,.12,1); s[468:468+len(eid)]=1; ww=w*s
        AA=np.r_[A,A*mir]; DD=np.r_[d3,d3*mir]; WW=np.r_[ww,ww]; key=np.unique(np.round(AA/.045),axis=0,return_inverse=True)[1].reshape(-1); K=key.max()+1; sw=np.bincount(key,WW,K); a_=np.stack([np.bincount(key,AA[:,i]*WW,K)/sw for i in range(3)],1); d_=np.stack([np.bincount(key,DD[:,i]*WW,K)/sw for i in range(3)],1)
        # the shoulders stay put
        base=P[:13380]; low=base[(base[:,1]>5.4)&(base[:,1]<6.1)&(abs(base[:,0])<1.2)][::6]; a_=np.r_[a_,low]; d_=np.r_[d_,np.zeros_like(low)]; sw=np.r_[sw,np.full(len(low),1.)]
        mv=np.where((P[:,1]>5.6)&(abs(P[:,0])<2.)&(P[:,2]>-2.2))[0]; u=rbf(a_,d_,sw,P[mv],.05); u=(u+rbf(a_,d_,sw,P[mv]*mir,.05)*mir)/2; fade=np.clip((P[mv,1]-5.7)/.5,0,1)[:,None]; P[mv]+=.75*u*fade
    if n in('halevi','hausner'):
        P0=d['P0']; ey=LP(P)[[33,263],1].mean(); e0=LP(P0)[[33,263],1].mean(); r0=BA['regions'][:13380]==0; a,b=P[:13380][r0],P0[:13380][r0]; sy=(a[:,1].max()-ey)/(b[:,1].max()-e0); g_=lambda q,e:np.percentile(abs(q[(q[:,1]>e+.3)&(q[:,1]<e+.7),0]),97); sx=g_(a,ey)/g_(b,e0); T=P0.copy(); up=np.clip((P0[:,1]-e0+.2)/.5,0,1); T[:,1]=ey+(P0[:,1]-e0)*(1+(sy-1)*up); T[:,0]*=1+(sx-1)*up; wb=np.clip((.25-P0[:,2])/.75,0,1); wb=wb*wb*(3-2*wb)*np.clip((P0[:,1]-6.2)/.6,0,1); wb[13380:]=0; er=np.zeros(len(P)); er[np.r_[E1,E2]]=1; wb*=1-np.clip(smooth(np.repeat(er[:,None],3,1),quads(BV,BU)[0],3,.6)[:,0]*2.5,0,1); print(n,'back of skull was',round(P[:13380,2][r0].min(),2),'becomes',round(T[:13380,2][r0].min(),2)); P=P+(T-P)*wb[:,None]
    P=polish(P,None,LP(P)[[33,263],1].mean()); hm=hairmask(P,pose,n,near); 
    if 'hair' in an:       # hair that stands off the skull
        C2,N2=contour(m,an['hair']); v=P-SH.C0; v/=np.linalg.norm(v,axis=1)[:,None]; xy,_=proj(P,pose); xm,_=proj(P*mir,pose); H0=np.where(P[:,0]*near>-.05,an['thick'](xy[:,0],xy[:,1]),an['thick'](xm[:,0],xm[:,1])); H0=smooth(np.repeat(H0[:,None],3,1),quads(BV,BU)[0],14,.6)[:,0]; H=H0.copy()
        for it in range(4):
            Q=P+v*(H*hm)[:,None]; xy,z=proj(Q,pose); f=640/np.ptp(xy[hd,1]); o=xy[hd].min(0)-20; Hh=int(np.ptp(xy[hd,1])*f)+int(40*f);W_=int(np.ptp(xy[hd,0])*f)+int(40*f); tid,bc,_=raster((xy-o)*f,z,HT,Hh,W_); mk=(tid>=0).astype('u1'); cs,_=cv2.findContours(mk,cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE); c=max(cs,key=cv2.contourArea)[:,0]; c=c[::max(1,len(c)//300)]; tr=HT[tid[c[:,1],c[:,0]]]; b=bc[c[:,1],c[:,0]][...,None]; P3=(P[tr]*b).sum(1); hh=(hm[tr]*b[...,0]).sum(1); p2=c/f+o; vv=(v[tr]*b).sum(1)@pose[0].T; vv=vv[:,:2]*[1,-1]*pose[1]; vl=np.linalg.norm(vv,axis=1); u=vv/np.maximum(vl,1e-6)[:,None]
            D=C2[None]-p2[:,None]; al=(D*u[:,None]).sum(-1); ac=np.linalg.norm(D-al[...,None]*u[:,None],axis=-1); jj=(ac+.05*abs(al)).argmin(1); r=np.arange(len(jj)); ok=(ac[r,jj]<S0*.03)&(abs(al[r,jj])<S0*.5)&(vl>.4*pose[1])&(hh>.4); add=al[r,jj][ok]/vl[ok]; A_=np.r_[P3[ok],P3[ok]*mir]; add=np.r_[add,add]
            g_=np.exp(-((P[:,None]-A_[None])**2).sum(-1)/(2*.22**2)) if 0 else None
            for ch in np.array_split(np.where(hm>.01)[0],20): K=np.exp(-((P[ch][:,None]-A_[None])**2).sum(-1)/(2*.26**2)); H[ch]+=.7*(K@add)/(K.sum(1)+3)
            H=np.clip(H,H0*.4,H0*1.9+.03)
        print(n,'hair stands off by up to %.2f, outline left %.4f'%((H*hm).max(),abs(al[r,jj][ok]).mean()/S0)); P=P+v*(H*hm)[:,None]; d['H']=H*hm
        Q=smooth(P,quads(BV,BU)[0],12,.5); w_=(hm*np.clip((P[:,1]-LP(P)[[33,263],1].mean()-.35)/.3,0,1))[:,None]; w_[13380:]=0; er=np.zeros(len(P)); er[np.r_[E1,E2]]=1; w_*=(1-np.clip(smooth(np.repeat(er[:,None],3,1),quads(BV,BU)[0],3,.6)[:,:1]*2.5,0,1)); P=P+((Q-SH.C0)*(1.035 if n=='halevi' else 1.012)+SH.C0-P)*w_
    d=dict(d,P=P,pose=pose,near=near,hm=hm); pickle.dump(d,open(fn,'wb')); return d
if __name__=='__main__':
    for n in sys.argv[1:]:
        d=align(n); P=d['P']; Rq,k,t=d['pose']; im=d['im'][...,::-1].copy(); f=900/im.shape[0]; im=cv2.resize(im,None,fx=f,fy=f); T3=quads(BV,BU)[0]; Nn=normals(P,T3); o=[im]
        xy,z=proj(P,d['pose']); xy*=f; tid,bc,_=raster(xy,z,HT,*im.shape[:2]); m=tid>=0; ov=im.copy(); cs,_=cv2.findContours(m.astype('u1'),cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE); cv2.drawContours(ov,cs,-1,(0,255,255),2)
        for p in d['L'][:468,:2]*f: cv2.circle(ov,(int(p[0]),int(p[1])),1,(0,255,0),-1)
        for p in AN[n].get('ear',{}).values(): cv2.circle(ov,(int(p[0]*f),int(p[1]*f)),4,(0,0,255),-1)
        nz=(Nn[HT[tid[m]]]*bc[m][...,None]).sum(1)@Rq.T; g=im*.35; g[m]=g[m]+(np.clip(nz@np.array([.3,.5,.8]),0,1)*160)[:,None]; o+=[ov,g.astype('u1')]
        for a in(0,np.pi/2):   # front and side
            Ry=cv2.Rodrigues(np.array([0,a,0.]))[0]; q=P@Ry.T; xy=np.c_[(q[:,0]-(0 if a==0 else .35))*240+300,-(q[:,1]-7.75)*240+430]; tid,bc,_=raster(xy,q[:,2],HT,900,600); m=tid>=0; g=np.zeros((900,600,3)); nz=(Nn[HT[tid[m]]]*bc[m][...,None]).sum(1)@Ry.T; g[m]=(np.clip(nz@np.array([.35,.5,.75]),0,1)*230)[:,None]; o.append(g.astype('u1'))
        cv2.imwrite(f'ph/{n}_al.png',np.hstack(o))
