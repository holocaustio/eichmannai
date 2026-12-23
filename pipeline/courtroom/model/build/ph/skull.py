"""last step: the skull is drawn on to the photographed outline, after all smoothing. reads _al0, writes _al"""
import sys; sys.path.insert(0,'ph'); from align import *
HAIR=dict(eichmann=.007,landau=.0035,raveh=.005,halevi=.011,hausner=.004,servatius=.013,bach=.008,baror=.008)
# the back of the neck down to the collar, traced; how much of it is thickness rather than the bend of the neck
NAPE=dict(landau=([(772,570),(772,653),(794,708),(812,735)],.0),raveh=([(745,552),(736,625),(736,684),(752,722)],.0),halevi=([(827,607),(831,690),(840,728)],.45),hausner=([(644,325),(652,380),(650,405)],.6),servatius=([(76,470),(68,517),(51,584),(27,627)],.45),baror=([(119,237),(99,341),(85,423),(49,475)],.35))
USE=dict(landau=lambda x,y:(x>470)&(y<620)|(x<=470)&(y<560),raveh=lambda x,y:(x>450)&(y<560)|(x<=450)&(y<470),halevi=lambda x,y:(y<560)&(x>230)|(x<=300)&(y>330)&(y<580),hausner=lambda x,y:(x>450)&(y<300)|(x<=450)&(y<285)&(y>0),
 eichmann=lambda x,y:((x<=700)&(y<600)|(x>700)&(y<500)),servatius=lambda x,y:(x<=420)&(y<520)|(x>420)&(y<300),bach=lambda x,y:(y<560)&(x>180),baror=lambda x,y:(y<480)&(x<=700)|(x>640)&(y<420))
def resample(p,k=24): p=np.array(p,float); s=np.r_[0,np.cumsum(np.linalg.norm(np.diff(p,axis=0),axis=1))]; u=np.linspace(0,s[-1],k); return np.c_[np.interp(u,s,p[:,0]),np.interp(u,s,p[:,1])]
def go(n,iters=14):
    d=pickle.load(open(f'ph/{n}_al0.pkl','rb')); P=d['P'].copy(); pose=d['pose']; hm=d['hm']; m=np.load(f'ph/{n}_m.npy'); Rq,k,t=pose; S0=np.ptp(d['L'][:468,1]); near=d['near']; mir=np.array([-1,1,1.]); T3=quads(BV,BU)[0]; ey=LP(P)[[33,263],1].mean(); C,N=contour(m,USE[n]); er=np.zeros(len(P)); er[np.r_[E1,E2]]=1; er=np.clip(smooth(np.repeat(er[:,None],3,1),T3,3,.6)[:,0]*2.5,0,1)
    NP=False
    if NP: q=resample(NAPE[n][0]); Nq=None
    s=lambda v:(lambda u:u*u*(3-2*u))(np.clip(v,0,1)); hd=(P[HT][:,:,1]>5.9).all(1)
    # from the front and from behind a skull is round: no corners, no peak
    def rounded(P,amt):
        V=P[:13380]; yc=ey+.35; o=(V[:,1]>yc-.05)&(er[:13380]<.02)&(abs(V[:,0])<1.3); i=np.where(o)[0]; v=V[i]; zs=np.linspace(v[:,2].min(),v[:,2].max(),26); top=[];wd=[]
        for z_ in zs: q_=v[abs(v[:,2]-z_)<.10]; md=q_[abs(q_[:,0])<.22]; top.append(md[:,1].max() if len(md) else np.nan); lw=q_[abs(q_[:,1]-yc)<.14]; wd.append(abs(lw[:,0]).max() if len(lw) else np.nan)
        f_=lambda a_:gaussian_filter(np.interp(np.arange(len(a_)),np.where(~np.isnan(a_))[0],np.array(a_)[~np.isnan(a_)]),1.6); top,wd=f_(np.array(top)),f_(np.array(wd)); T_z=np.interp(v[:,2],zs,top); W_z=np.interp(v[:,2],zs,wd)
        u=np.clip(abs(v[:,0])/np.maximum(W_z,.2),0,.999); h=np.clip((v[:,1]-yc)/np.maximum(T_z-yc,.2),0,1.2); r=(u**2.15+h**2.15)**(1/2.15); g=np.clip((T_z-yc)/.35,0,1)*s((v[:,1]-yc)/.35); k_=1+(1/np.maximum(r,.3)-1)*g*amt; k_=np.clip(k_,.8,1.25); c_=np.c_[0*u,0*u+yc,v[:,2]]; Q_=P.copy(); Q_[i]=c_+(v-c_)*k_[:,None]; return Q_
    P=rounded(P,.85)
    for it in range(iters):
        xy,z=proj(P,pose); f=700/np.ptp(xy[:13380][P[:13380,1]>6.2][:,1]); o=xy[HT[hd]].reshape(-1,2).min(0)-10; wh=np.ceil((xy[HT[hd]].reshape(-1,2).max(0)-o)*f).astype(int)+12; T_=HT[hd]; tid,bc,_=raster((xy-o)*f,z,T_,wh[1],wh[0]); mk=(tid>=0).astype('u1'); cs,_=cv2.findContours(mk,cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE); c=max(cs,key=cv2.contourArea)[:,0]; c=c[::max(1,len(c)//420)]
        g=mk.astype(float); n2=-np.stack([gaussian_filter(g,4,order=q_) for q_ in((0,1),(1,0))],-1)[c[:,1],c[:,0]]; n2/=np.linalg.norm(n2,axis=1)[:,None]+1e-9; tr=T_[tid[c[:,1],c[:,0]]]; b=bc[c[:,1],c[:,0]][...,None]; P3=(P[tr]*b).sum(1); h3=(hm[tr]*b[...,0]).sum(1); isear=er[tr].max(1)>.3; p2=c/f+o
        # photographed outline, less the depth of the short hair that will stand on it
        D=C[None]-p2[:,None]; al=(D*n2[:,None]).sum(-1); ac=np.linalg.norm(D-al[...,None]*n2[:,None],axis=-1); cost=ac+.1*abs(al)+1e4*((n2@N.T)<.5); j=cost.argmin(1); r=np.arange(len(j)); ok=(cost[r,j]<1e3)&(ac[r,j]<S0*.03)&(abs(al[r,j])<S0*.3)&~isear&(P3[:,1]>ey+.12); a=al[r,j]-h3*HAIR[n]*10*.55*k
        A=P3[ok]; dv=(a[ok,None]*n2[ok]*[1,-1]/k)@Rq[:2]
        if NP:
            D=q[None]-p2[:,None]; al2=(D*n2[:,None]).sum(-1); ac2=np.linalg.norm(D-al2[...,None]*n2[:,None],axis=-1); j2=(ac2+.05*abs(al2)).argmin(1); side=np.sign(np.median(q[:,0])-np.median(xy[HT[hd]].reshape(-1,2)[:,0])); k2=(ac2[r,j2]<S0*.03)&(P3[:,1]<ey+.05)&(P3[:,1]>6.1)&(P3[:,2]<.35)&(n2[:,0]*side>.3)&~isear; dn=(np.clip(al2[r,j2][k2],-.02*S0,.4*S0)[:,None]*n2[k2]*[1,-1]/k)@Rq[:2]; 
            if it==0: first=P3[k2],dn
            A=np.r_[A,P3[k2]]; dn=dn-(1-NAPE[n][1])*((lambda K:(K@first[1])/(K.sum(1)[:,None]+1e-6))(np.exp(-((P3[k2][:,None,1:2]-first[0][None,:,1:2])**2).sum(-1)/(2*.08**2)))); dv=np.r_[dv,dn]
        if n not in('bach','baror'): dv[:,0]*=1
        A=np.r_[A,A*mir]; dv=np.r_[dv,dv*mir]; w=s((P[:,1]-ey-.12)/.35); bk=s((.30-P[:,2])/.35)*s((P[:,1]-6.0)/.35); w=np.maximum(w,bk)*(1-er)*(abs(P[:,0])<1.6); w[13380:]=0; ii=np.where(w>1e-3)[0]; dp=np.zeros((len(P),3))
        sg=.34 if it<6 else .22
        for ch in np.array_split(ii,24): K=np.exp(-((P[ch][:,None]-A[None])**2).sum(-1)/(2*sg**2)); dp[ch]=(K@dv)/(K.sum(1)+1.2)[:,None]
        P=P+dp*w[:,None]*.85
        if it==iters-1 or it==0: print(n,it,'outline off by %.1f%% of head height (worst %.1f%%)'%(abs(a[ok]).mean()/S0*100/1.35,np.percentile(abs(a[ok]),97)/S0*100/1.35))
    P=P+(rounded(P,.5)-P)
    # the nape: as full as the man, and even
    import phys; nk=P[BM['joints']['neck01____head']].mean(0); na=phys.PH[n][4]; y=P[:,1]; ax=abs(P[:,0]); g=np.exp(-((y-(nk[1]+.10))/.62)**2)*np.clip((nk[2]+.35-P[:,2])/.5,0,1)*np.clip(1.25-ax,0,1)*(ax<1.25); P[:,2]-=na/10*g; P[:,0]*=1+.045*na*g
    Q=smooth(P,T3,40,.5); w=s((nk[1]+.85-y)/.35)*s((y-5.6)/.4)*s((.25-P[:,2])/.35)*(1-er)*(ax<1.4); w[13380:]=0; P=P+(Q-P)*(w*.9)[:,None]
    # ears ride with the skull round them
    for E in(E1,E2):
        rim=np.where((er>.02)&(er<.6)&(np.sign(P[:,0])==np.sign(P[E,0].mean())))[0]; P[E]+=(P[rim]-d['P'][rim]).mean(0)*.6
    Q=P
    for _ in range(3): Q=smooth(smooth(Q,T3,1,.5),T3,1,-.53)
    w=(s((P[:,1]-ey-.2)/.3)+0)*(1-er); w=np.maximum(w,s((.15-P[:,2])/.3)*(1-er)*s((P[:,1]-6.1)/.3)); w[13380:]=0; P=P+(Q-P)*w[:,None]
    print(n,'nape moved %.1f cm, crown %.1f cm'%((d['P'][:13380][(abs(P[:13380,0])<.1)&(abs(P[:13380,1]-6.7)<.15)&(P[:13380,2]<0)][:,2].mean()-P[:13380][(abs(P[:13380,0])<.1)&(abs(P[:13380,1]-6.7)<.15)&(P[:13380,2]<0)][:,2].mean())*10,(P[:13380,1].max()-d['P'][:13380,1].max())*10)); d['P']=P; pickle.dump(d,open(f'ph/{n}_al.pkl','wb'))
def clay(n):
    P=pickle.load(open(f'ph/{n}_al.pkl','rb'))['P']; T3=quads(BV,BU)[0]; T3=T3[(T3<13380).all(1)]; T3=T3[(P[T3][:,:,1]>5.4).all(1)&(abs(P[T3][:,:,0])<2.2).all(1)]; Nn=normals(P,quads(BV,BU)[0]); o=[]
    for a_ in(0,np.pi*.5,np.pi*.75,np.pi):
        R=cv2.Rodrigues(np.array([.07,0,0.]))[0]@cv2.Rodrigues(np.array([0,a_,0.]))[0]; q_=(P-[0,7.6,.2])@R.T; tid,bc,_=raster(np.c_[q_[:,0]*118+170,-q_[:,1]*118+200],q_[:,2],T3,400,340); m=tid>=0; nz=(Nn[T3[tid[m]]]*bc[m][...,None]).sum(1)@R.T; g=np.full((400,340,3),32.); g[m]=(25+200*np.clip(nz@np.array([-.55,.5,.67]),0,1)+20*np.clip(nz[:,0],0,1))[:,None]; o.append(g)
    return np.hstack(o).clip(0,255).astype('u1')
if __name__=='__main__':
    for n in sys.argv[1:]: go(n); cv2.imwrite(f'ph/{n}_cl.png',clay(n))
