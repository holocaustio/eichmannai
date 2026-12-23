"""the skull: a real one (the base head's), bent only in broad smooth ways until its outline is the photographed one.
a fold, corner or slab cannot be made this way. reads _al0, writes _al"""
import sys; sys.path.insert(0,'ph'); import skull as OLD; from align import *; import phys
HAIR=OLD.HAIR; USE=OLD.USE; mir=np.array([-1,1,1.]); s=lambda v:(lambda u:u*u*(3-2*u))(np.clip(v,0,1))
T3=quads(BV,BU)[0]
NP=dict(servatius=(220,1.62),bach=(150,1.4),baror=(150,1.4),eichmann=(60,1.0)); LEN=dict(eichmann=.87,landau=.87,raveh=.86,halevi=.86,hausner=.98,servatius=.86,bach=.86,baror=.85); FH=dict(eichmann=.7,servatius=4.); FO=dict(eichmann=0,landau=.03,raveh=0,halevi=0,hausner=.02,servatius=.0,bach=0,baror=0)
def har(d):
    """even in x, up to 4th order, about the middle of the skull"""
    x,y,z=d.T; q=[np.ones(len(d)),y,z, y*y-1/3,z*z-1/3,y*z, y**3-.6*y,z**3-.6*z,y*y*z-z/5,z*z*y-y/5, y**4,z**4,y*y*z*z,y**3*z,z**3*y]
    return np.stack(q,1),np.array([.02,.25,.25,.6,.6,.6,2.2,2.2,2.2,2.2,7,7,7,7,7.])
def go(n,iters=16,lam=.30,verbose=True):
    d=pickle.load(open(f'ph/{n}_al0.pkl','rb')); F=d['P']; pose=d['pose']; hm=d['hm']; m=np.load(f'ph/{n}_m.npy'); Rq,k,t=pose; S0=np.ptp(d['L'][:468,1]); ey=LP(F)[[33,263],1].mean(); er=np.zeros(len(F)); er[np.r_[E1,E2]]=1; er=np.clip(smooth(np.repeat(er[:,None],3,1),T3,3,.6)[:,0]*2.5,0,1); er0=er
    # the base head, brought to this face by scale and shift alone
    LB=LP(BASE)[:468]; LF=LP(F)[:468]; core=[33,133,362,263,1,4,168,6,61,291,152,234,454,9,151]; g=np.zeros(3);c0=LB[core].mean(0);c1=LF[core].mean(0); sc=np.array([ (abs(LF[[234,454],0]).mean()/abs(LB[[234,454],0]).mean()), (LF[9,1]-LF[152,1])/(LB[9,1]-LB[152,1]), 1.]); sc[2]=(sc[0]*sc[1])**.5; B0=(BASE-c0)*sc+c1; B0[:,0]=BASE[:,0]*sc[0]
    eB=LP(B0)[[33,263],1].mean(); B0[:,1]+=ey-eB; B0[:,2]+=(LF[[9,107,336],2]-LP(B0)[[9,107,336],2]).mean()
    O=np.array([0,ey+.22,LF[9,2]-1.02*sc[2]]); V=B0-O; r=np.linalg.norm(V,axis=1); D=V/r[:,None]; H,reg=har(D); cr=np.zeros(len(F),bool); cr[:13380]=(F[:13380,1]>ey-.9)&(abs(F[:13380,0])<1.5)
    # the brow is the photograph's; the skull has to meet it
    bi=np.where(cr&(er0<.02)&(B0[:,1]>ey+.20)&(B0[:,1]<ey+.42)&(B0[:,2]>O[2]+.35))[0]; h_b=((F[bi]-B0[bi])*D[bi]).sum(1)/r[bi]
    C,N=contour(m,USE[n]); X=np.zeros(H.shape[1]); hd=(F[HT][:,:,1]>5.9).all(1); up=s((B0[:,1]-ey-.22)/.55); bk=s((O[2]+.10-B0[:,2])/.45)*s((B0[:,1]-(ey-.75))/.45); w=np.maximum(up,bk)*(1-er)*cr
    build=lambda X:F*(1-w)[:,None]+w[:,None]*(O+D*(r*np.exp(H@X))[:,None])
    for it in range(iters):
        P=build(X); xy,z=proj(P,pose); f=620/np.ptp(xy[:13380][P[:13380,1]>6.2][:,1]); o=xy[HT[hd]].reshape(-1,2).min(0)-10; wh=np.ceil((xy[HT[hd]].reshape(-1,2).max(0)-o)*f).astype(int)+12; T_=HT[hd]; tid,bc,_=raster((xy-o)*f,z,T_,wh[1],wh[0]); mk=(tid>=0).astype('u1'); c=max(cv2.findContours(mk,cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE)[0],key=cv2.contourArea)[:,0]; c=c[::max(1,len(c)//360)]
        g=mk.astype(float); n2=-np.stack([gaussian_filter(g,4,order=q_) for q_ in((0,1),(1,0))],-1)[c[:,1],c[:,0]]; n2/=np.linalg.norm(n2,axis=1)[:,None]+1e-9; tr=T_[tid[c[:,1],c[:,0]]]; b=bc[c[:,1],c[:,0]][...,None]; W_=(w[tr]*b[...,0]).sum(1); h3=(hm[tr]*b[...,0]).sum(1); p2=c/f+o
        Dl=C[None]-p2[:,None]; al=(Dl*n2[:,None]).sum(-1); ac=np.linalg.norm(Dl-al[...,None]*n2[:,None],axis=-1); cost=ac+.1*abs(al)+1e4*((n2@N.T)<.5); j=cost.argmin(1); i_=np.arange(len(j)); ok=(cost[i_,j]<1e3)&(ac[i_,j]<S0*.03)&(abs(al[i_,j])<S0*.35)&(W_>.5)
        a=(al[i_,j]-h3*HAIR[n]*10*.55*k)[ok]; tk=tr[ok]; bk_=b[ok]; H3=(H[tk]*bk_).sum(1); r3=(np.linalg.norm(P[tk]-O,axis=2)*bk_[...,0]).sum(1); D3=(D[tk]*bk_).sum(1); D3/=np.linalg.norm(D3,axis=1)[:,None]; nw=np.c_[n2[ok]*[1,-1],np.zeros(ok.sum())]@Rq; gain=(D3*nw).sum(1).clip(.25)*k*r3
        # length of the skull: a man's, unless the camera saw it from the side
        Hc=(P[:13380,1].max()-LP(P)[152,1]); bd=np.where(cr&(D[:,2]<-.86)&(abs(D[:,0])<.35)&(D[:,1]>-.35)&(D[:,1]<.30))[0]; Lt=LEN[n]*Hc; have=(LF[9,2]-(P[bd,2]).min()); wl_=0 if n in('bach','baror','eichmann') else 5; hb=np.full(len(bd),(Lt-have)/(O[2]-P[bd,2]).mean())
        fd=np.where(cr&(abs(B0[:,0])<.45)&(D[:,2]>.30)&(B0[:,1]>ey+.45)&(D[:,1]<.95))[0]
        # linear step: gain*(H dX)=a ; the brow ; and as little bending as will do
        A=[H[bd]*wl_/np.sqrt(len(bd)), H[fd]*FH.get(n,3.)/np.sqrt(len(fd)), H3*gain[:,None]/S0*24/np.sqrt(len(a)), H[bi]*9/np.sqrt(len(bi)), np.diag(np.sqrt(lam)*reg*.30)]; y=[hb*wl_/np.sqrt(len(bd)), (X[0]-H[fd]@X+FO[n])*FH.get(n,3.)/np.sqrt(len(fd)), a/S0*24/np.sqrt(len(a)), (h_b-H[bi]@X)*9/np.sqrt(len(bi)), -np.sqrt(lam)*reg*.30*X]; dX=np.linalg.lstsq(np.vstack(A),np.concatenate(y),rcond=None)[0]; X=X+dX*.8
    P=build(X); e=abs(a)/S0*100/1.35
    # ears ride with the skull
    for E in(E1,E2):
        rim=np.where((er>.02)&(er<.6)&(np.sign(P[:,0])==np.sign(P[E,0].mean()))&(P[:,1]>5))[0]; P[E]+=(P[rim]-F[rim]).mean(0)*.6
    # join, and the nape: as full as the man
    nk=P[BM['joints']['neck01____head']].mean(0); na=phys.PH[n][4]; yy=P[:,1]; ax=abs(P[:,0]); g=np.exp(-((yy-(nk[1]+.10))/.62)**2)*np.clip((nk[2]+.35-P[:,2])/.5,0,1)*np.clip(1.25-ax,0,1)*(ax<1.25); P[:,2]-=na/10*g; P[:,0]*=1+.045*na*g
    Q=smooth(P,T3,NP.get(n,(90,1.25))[0],.5); w2=s((nk[1]+NP.get(n,(90,1.25))[1]-yy)/.55)*s((yy-5.6)/.4)*s((O[2]-.05-P[:,2])/.45)*(1-er)*(ax<1.4); w2[13380:]=0; P=P+(Q-P)*(w2*.9)[:,None]
    # behind and below the ears: the one smooth surface that joins this skull to this neck
    P=join(P,cr_(P,er,ey,nk,O))
    Q=P
    for _ in range(4): Q=smooth(smooth(Q,T3,1,.5),T3,1,-.53)
    Q=smooth(Q,T3,3,.5); w3=s((yy-ey-.15)/.25)*(1-er)*cr; P=P+(Q-P)*w3[:,None]
    # a nose has a round tip and a straight bridge
    q=LP(P); tip=q[4]; br=q[6]; u=br-tip; h_=np.clip(((P-tip)@u)/(u@u),0,1)[:,None]; dn=np.linalg.norm(P-(tip+h_*u),axis=1); kn,rn=dict(servatius=(16,.26),landau=(5,.20),raveh=(6,.20),hausner=(4,.18),bach=(3,.18),baror=(3,.16),eichmann=(3,.18),halevi=(3,.18))[n]; wn=s((rn*1.5-dn)/(rn*.9))*(P[:,2]>tip[2]-.55); wn[13380:]=0; Q=P
    for _ in range(kn): Q=smooth(smooth(Q,T3,2,.5),T3,1,-.62)
    P=P+(Q-P)*wn[:,None]
    d['P']=P; pickle.dump(d,open(f'ph/{n}_al.pkl','wb')); print(n,'outline off by %.1f%% (worst %.1f%%)'%(e.mean(),np.percentile(e,97)),'|',measure(P,ey)); return P
def cr_(P,er,ey,nk,O):
    y=P[:,1]; eb=P[E1][:,2].min(); g=np.zeros(len(P),bool); g[:13380]=True; t_=(y>nk[1]+.10)&(y<ey+.42)&(P[:,2]<eb+.22)&(abs(P[:,0])<1.35)&(er<.02); 
    low=(P[:,2]<nk[2]+.55); return g&t_&low&(y>5.9)
def join(P,G):
    from scipy.sparse import coo_matrix,diags; from scipy.sparse.linalg import spsolve
    t=T3[(T3<13380).all(1)]; e=np.concatenate([t[:,[0,1]],t[:,[1,2]],t[:,[2,0]]]); e=np.unique(np.sort(e,1),axis=0); n=13380; A=coo_matrix((np.ones(2*len(e)),(np.r_[e[:,0],e[:,1]],np.r_[e[:,1],e[:,0]])),shape=(n,n)).tocsr(); dg=np.asarray(A.sum(1)).ravel(); L=diags(1/np.maximum(dg,1))@A-diags((dg>0)*1.); K=(L.T@L).tocsr(); i=np.where(G[:13380]&(dg>0))[0]; b=np.where(~G[:13380]|(dg==0))[0]; Q=P.copy(); Q[i]=spsolve(K[i][:,i].tocsc(),-(K[i][:,b]@P[b])); print('joined',len(i),'max move %.1f mm'%(np.linalg.norm(Q[i]-P[i],axis=1).max()*100)); return Q
def midline(P,ey):
    """the profile from brow to nape, evenly spaced (cm)"""
    q=P[T3[(T3<13380).all(1)]]; q=q[(q[:,:,1].min(1)>ey-.35)&(abs(q[...,0]).max(1)<1.5)]; s_=[]
    for a,b in((0,1),(1,2),(2,0)):
        x0,x1=q[:,a,0]-.02,q[:,b,0]-.02; k=x0*x1<0; u=(x0/(x0-x1))[k][:,None]; s_.append(q[k,a]*(1-u)+q[k,b]*u)
    v=np.concatenate(s_)[:,1:]*10; c=np.array([ey*10+2.2,np.median(v[:,1])]); th=np.arctan2(v[:,0]-c[0],v[:,1]-c[1]); rr=np.hypot(*(v-c).T); t=np.linspace(np.radians(2),np.radians(185),120); R=np.array([rr[abs((th-x+np.pi)%(2*np.pi)-np.pi)<.05].max() if (abs((th-x+np.pi)%(2*np.pi)-np.pi)<.04).any() else np.nan for x in t]); R=np.interp(t,t[~np.isnan(R)],R[~np.isnan(R)]); R=gaussian_filter(R,4,mode='nearest'); return c+np.c_[np.sin(t),np.cos(t)]*R[:,None],t
def measure(P,ey):
    M,t=midline(P,ey); L=np.linalg.norm(M[t<.6][:,None]-M[t>2.3][None],axis=-1).max(); hd=P[:13380][(P[:13380,1]>ey+.25)&(abs(P[:13380,0])<1.3)]; br=np.ptp(hd[:,0])*10; H=(M[:,0].max()-LP(P)[152,1]*10); d1=np.gradient(M,axis=0); d2=np.gradient(d1,axis=0); K=abs(d1[:,0]*d2[:,1]-d1[:,1]*d2[:,0])/np.linalg.norm(d1,axis=1)**3; u=(t>.35)&(t<2.7); return 'length/height %.2f (0.80-0.92) breadth/length %.2f (0.72-0.86) tightest bend %.1f cm radius (over 4) at %d deg'%(L/H,br/L,1/K[u].max(),np.degrees(t[u][K[u].argmax()]))
if __name__=='__main__':
    for n in sys.argv[1:]: go(n)
