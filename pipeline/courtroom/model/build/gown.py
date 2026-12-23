"""an advocate's gown as a tailor cuts it: fitted yoke, body and sleeves gathered into it, plain front bands. bind pose, dm.
returns verts, weights, tris, pin, rest-shape, uv(cm on the cloth)"""
import numpy as np
from scipy.spatial import cKDTree
from scipy.ndimage import gaussian_filter,gaussian_filter1d,maximum_filter
import people as M
J=M.J; ss=lambda t:(lambda u:u*u*(3-2*u))(np.clip(t,0,1))
def pattern(P,jt,SV,ST,Sw,seed=0,full=1.55,sleeve=1.45,LAM=.27,band=.62,close=8.,length=1.0,front=27.):
    rng=np.random.default_rng(seed); arms=Sw[:,[J[f'{b}.{s}'] for b in('upperarm01','upperarm02','lowerarm01','lowerarm02','wrist') for s in 'LR']].sum(1)
    nk=jt['neck01']; sh=jt['upperarm01.L']; x0,y0=sh[0],sh[1]; zc=(jt['spine02'][2]+nk[2])/2; Q=np.array([0,nk[1]-1.55,zc]); SN=M.normals(SV,ST)
    # --- surface of the clothed body as seen from inside the chest, by direction (azimuth from the front, polar from up)
    tr=[];c=SV-Q; r=np.linalg.norm(c,axis=1); az=np.arctan2(c[:,0],c[:,2]); po=np.arccos(np.clip(c[:,1]/r,-1,1)); NA,NP=180,90; G=np.zeros((NA,NP))
    F=SV[ST]; dense=np.concatenate([F.mean(1),(F[:,0]+F[:,1])/2,(F[:,1]+F[:,2])/2,(F[:,0]+F[:,2])/2,SV]); wa=np.concatenate([arms[ST].mean(1),arms[ST[:,[0,1]]].mean(1),arms[ST[:,[1,2]]].mean(1),arms[ST[:,[0,2]]].mean(1),arms]); c=dense-Q; r=np.linalg.norm(c,axis=1); k=(r<3.2)&(dense[:,1]<nk[1]+.45)&((wa<.75)|(abs(dense[:,0])<x0+.45)); ia=((np.arctan2(c[k,0],c[k,2])/(2*np.pi)%1)*NA).astype(int)%NA; ip=np.clip((np.arccos(np.clip(c[k,1]/r[k],-1,1))/np.pi*NP).astype(int),0,NP-1); np.maximum.at(G,(ia,ip),r[k])
    hole=G<=0; G2=maximum_filter(G,5,mode=('wrap','nearest')); G=np.where(hole,G2,G); G=gaussian_filter(G,(2.0,1.4),mode=('wrap','nearest'))
    def ray(a,p):
        a=np.asarray(a)/(2*np.pi)%1*NA-.5; p=np.clip(np.asarray(p)/np.pi*NP-.5,0,NP-1.001); i=np.floor(a).astype(int); j=np.floor(p).astype(int); u=a-i; v=p-j; g=lambda x,y:G[x%NA,np.clip(y,0,NP-1)]; return g(i,j)*(1-u)*(1-v)+g(i+1,j)*u*(1-v)+g(i,j+1)*(1-u)*v+g(i+1,j+1)*u*v
    at=lambda a,p,off:Q+(ray(a,p)+off)[...,None]*np.stack([np.sin(p)*np.sin(a),np.cos(p),np.sin(p)*np.cos(a)],-1)
    # --- torso only, by height: what the hanging cloth rests on
    HY=np.linspace(jt['foot.L'][1]-.5,nk[1],110); NB=96; T=np.zeros((len(HY),NB)); k=wa<.30; d=dense[k]; iy=np.clip(((d[:,1]-HY[0])/(HY[1]-HY[0])).round().astype(int),0,len(HY)-1); ib=((np.arctan2(d[:,0],d[:,2]-zc)/(2*np.pi)%1)*NB).astype(int)%NB; np.maximum.at(T,(iy,ib),np.hypot(d[:,0],d[:,2]-zc))
    T=np.where(T<=0,maximum_filter(T,(5,7),mode=('nearest','wrap')),T); T=gaussian_filter(T,(1.5,2),mode=('nearest','wrap')); hip=np.searchsorted(HY,jt['upperleg01.L'][1]-.2); T[:hip]=np.maximum(T[:hip],T[hip])
    T=np.maximum.accumulate(T[::-1],0)[::-1]*.55+T*.45     # hangs from shoulder blades and chest
    def tor(a,y):
        v=np.clip((y-HY[0])/(HY[1]-HY[0]),0,len(HY)-1.001); b=np.asarray(a)/(2*np.pi)%1*NB-.5; i=np.floor(v).astype(int); j=np.floor(b).astype(int); p=v-i; q=b-j; return T[i,j%NB]*(1-p)*(1-q)+T[i+1,j%NB]*p*(1-q)+T[i,(j+1)%NB]*(1-p)*q+T[i+1,(j+1)%NB]*p*q
    # --- directions of the seam (half: front edge -> shoulder -> middle of the back)
    a0,aa,ab=np.radians([front,60.,122.]); polar=lambda p,y:p   # azimuths: front edge, front armhole, back armhole
    def seam(a):   # polar angle of the yoke seam: 9 cm down the chest, just over the point of the shoulder, 11 cm down the back
        t=np.abs((np.degrees(a)+180)%360-180); return np.radians(np.interp(t,[0,36,62,78,92,106,122,150,180],[62,60,55,57,60,58,54,54,55]))
    def neckp(a): t=np.abs((np.degrees(a)+180)%360-180); return np.radians(np.interp(t,[0,36,62,92,122,150,180],[43,40,31,25.5,23.5,23.5,24]))
    A=np.linspace(a0,np.pi,400); S_=at(A,seam(A),.12); L=np.r_[0,np.cumsum(np.linalg.norm(np.diff(S_,axis=0),axis=1))]; cut=lambda q:np.interp(q,A,L); D=.070
    nf=int(round((cut(aa)-cut(a0))*1.25/D)); nt=int(round((cut(ab)-cut(aa))*sleeve/D)); nb=int(round((cut(np.pi)-cut(ab))*full/D))
    az=np.r_[np.interp(np.linspace(0,cut(aa),nf+1),L,A),np.interp(np.linspace(cut(aa),cut(ab),nt+1),L,A)[1:],np.interp(np.linspace(cut(ab),L[-1],nb+1),L,A)[1:]]; h=len(az); AZ=np.r_[az,2*np.pi-az[::-1][1:]]; N=len(AZ); ia,ib_=nf,nf+nt; Ls=np.interp(az,A,L); LS=np.r_[Ls,2*L[-1]-Ls[::-1][1:]]
    zone=np.zeros(N,bool); zone[ia+1:ib_]=True; zone|=zone[::-1]
    # irregular gathers
    ph=np.cumsum(np.r_[0,np.diff(LS)/LAM*(1+.35*gaussian_filter1d(rng.normal(size=N-1),5)*2.2)]); amp=.75+.45*gaussian_filter1d(rng.normal(size=N),6)*3; amp=np.clip(amp,.3,1.3); edge=np.minimum(LS-LS[0],LS[-1]-LS); amp*=ss((edge-band)/.35); wave=np.sin(2*np.pi*ph)*amp; wave2=np.sin(2*np.pi*ph*.5+1.)*np.clip(amp,0,1)*ss((edge-band)/.5)
    V=[];Wn=[];pin=[];uv=[]; idx={}
    def put(X,p,u): i=np.arange(len(X))+sum(map(len,V)); V.append(X); pin.append(np.broadcast_to(p,len(X)).astype(float)); uv.append(u); return i
    ny=7; TR=[]
    def grid(I,flip=False):
        a,b,c_,d_=I[:-1,:-1].ravel(),I[:-1,1:].ravel(),I[1:,:-1].ravel(),I[1:,1:].ravel(); q=np.arange(len(a))%2
        t=np.where(q[:,None]==0,np.c_[a,c_,b],np.c_[a,c_,d_]); t2=np.where(q[:,None]==0,np.c_[b,c_,d_],np.c_[a,d_,b]); t=np.r_[t,t2]; ok=(t>=0).all(1); TR.append(t[ok][:,::-1] if flip else t[ok])
    I=[]
    for i in range(ny):
        u=i/(ny-1); o_=np.degrees(AZ); lo_=np.interp(np.where(o_>180,360-o_,o_),[front,62,180],[front+(46-front)*(1-u)**1.2,62,180]); A_=np.radians(np.where(o_>180,360-lo_,lo_)); p=neckp(A_)*(1-u)+seam(A_)*u; I.append(put(at(A_,p,.10+.03*u),1.,np.c_[LS*10,np.full(N,u*10)]))
    yoke=np.array(I); grid(yoke); X0=V[-1]
    # --- body: upper part (front and back), then all the way round
    yu=y0-1.75; n1=9; n2=34; yb=jt['foot.L'][1]+(1.35 if length==1 else length); up=[np.where(zone,-1,yoke[-1])]; keepc=np.where(~zone)[0]; rad0=np.hypot(X0[:,0],X0[:,2]-zc)
    # columns keep their place on the seam but spread evenly round the body lower down
    AL=np.r_[np.interp(np.arange(h),[0,ia,ib_,h-1],np.radians([20-close,64,112,180]))]; AL=np.r_[AL,2*np.pi-AL[::-1][1:]]; a_s=np.arctan2(X0[:,0],X0[:,2]-zc)%(2*np.pi)
    def hang(cols,y,u,below):   # u 0..1 from seam to hem
        k=ss(below/1.6); a=a_s[cols]*(1-k)+AL[cols]*k; r=np.maximum(tor(a,y)+.16+.20*k+.55*u,rad0[cols]*(1-ss(below/1.1)))
        w_=ss(below/.45); r=r+wave[cols]*(.085+.06*u)*w_+wave2[cols]*.13*u*w_; b=a+np.cos(2*np.pi*ph[cols])*amp[cols]*.012*w_; return np.c_[np.sin(b)*r,y,zc+np.cos(b)*r]
    ys=X0[:,1]
    for i in range(1,n1+1):
        c_=keepc; y=ys[c_]+(yu-ys[c_])*i/n1; row=np.full(N,-1); row[c_]=put(hang(c_,y,0*y,ys[c_]-y),max(0,.55-.35*i) if i<2 else 0.,np.c_[LS[c_]*15,10+(ys[c_]-y)*10]); up.append(row)
    U=np.array(up); 
    allc=np.arange(N); row=U[-1].copy(); z_=np.where(zone)[0]; row[z_]=put(hang(z_,np.full(len(z_),yu),0*z_,np.full(len(z_),1.6)),0.,np.c_[LS[z_]*15,np.full(len(z_),30.)]); B=[row]
    for i in range(1,n2+1): u=i/n2; y=yu+(yb-yu)*u; B.append(put(hang(allc,np.full(N,y),u,ys-y),0.,np.c_[LS*15,np.full(N,30+(yu-y)*10)]))
    B=np.array(B); 
    # upper grids: split where the armholes are
    m1,m2=N-1-ib_,N-1-ia
    for lo,hi in((0,ia),(ib_,m1),(m2,N-1)): grid(U[:,lo:hi+1])
    grid(B)
    # --- sleeves
    ns=22
    for sd,(p,q) in(('L',(ia,ib_)),('R',(m1,m2))):
        top=yoke[-1][p:q+1]; dn=U[1:,q]; bot=B[0][p:q+1][::-1]; upw=U[1:,p][::-1]; ring=np.r_[top,dn,bot[1:],upw[1:]]; ring=ring[np.sort(np.unique(ring,return_index=True)[1])]; XV=np.concatenate(V); R0=XV[ring]; n=len(ring)
        a_,e_,w_=[jt[f'{b}.{sd}'] for b in('upperarm01','lowerarm01','wrist')]; ln=np.r_[0,np.linalg.norm(e_-a_),np.linalg.norm(w_-e_)].cumsum(); C=lambda s:np.stack([np.interp(s,ln,[a_[i],e_[i],w_[i]]) for i in range(3)],-1); ax_=(w_-a_)/np.linalg.norm(w_-a_); upv=np.array([0,1.,0]); upv=upv-ax_*(upv@ax_); upv/=np.linalg.norm(upv); sdv=np.cross(upv,ax_)
        c0=R0.mean(0); rel=R0-c0; th=np.unwrap(np.arctan2(rel@sdv,rel@upv)); tot=th[-1]-th[0]; sg=np.sign(tot); s_ar=np.r_[0,np.cumsum(np.linalg.norm(np.diff(np.r_[R0,R0[:1]],axis=0),axis=1))]; 
        nt_=len(top); g=np.zeros(n); g[:nt_]=np.linspace(-.27,.27,nt_); g[nt_:]=np.linspace(.27,.73,n-nt_+2)[1:-1]; g=g*2*np.pi*sg; phs=np.cumsum(np.full(n,1/7.)*(1+.5*gaussian_filter1d(rng.normal(size=n),4,mode='wrap')*2)); phs*=round(phs[-1])/phs[-1]; am=np.clip(.8+.4*gaussian_filter1d(rng.normal(size=n),5,mode='wrap')*3,.3,1.3); am[nt_+2:n-2]*=.55
        rows=[ring]; Lh=ln[-1]*.97; s0=.35
        for i in range(1,ns+1):
            u=i/ns; s=s0+(Lh-s0)*u; cen=C(s); k=ss(u/.38); rr=.80+.50*u**1.3; e=1+.18*u*np.cos(g+np.pi)   # deeper underneath
            wv=np.sin(2*np.pi*phs)*am*(.075+.03*u)*ss(u/.12); circ=cen+((rr*e+wv)[:,None]*(np.cos(g)[:,None]*upv+np.sin(g)[:,None]*sdv)); base_=R0+(cen-c0)*(u/.38 if u<.38 else 1)*.9
            rows.append(put(circ*k+base_*(1-k),0.,np.c_[np.arange(n)*.7*1.0,np.full(n,s*10)]))
        SR=np.array(rows); grid(np.c_[SR,SR[:,:1]],flip=False)
    X=np.concatenate(V); t=np.concatenate(TR); pin=np.concatenate(pin); uv=np.concatenate(uv)
    # weights: the yoke and sleeves go with the coat beneath, the skirt with the thighs
    nr=cKDTree(SV); isl=np.zeros(len(X),bool); isl[B.max()+1:]=True; tors=np.where(arms<.3)[0]; w=np.zeros((len(X),Sw.shape[1])); i=nr.query(X[isl])[1]; w[isl]=Sw[i]; q=~isl&(pin>0); d_,i=nr.query(X[q],k=6); w[q]=Sw[i].mean(1); q=~isl&(pin<=0); i=cKDTree(SV[tors]).query(X[q],k=6)[1]; w[q]=Sw[tors][i].mean(1)
    lo=ss((jt['pelvis.L'][1]+.9-X[:,1])/1.1)*(~isl); wv=np.zeros_like(w); th=np.clip((jt['pelvis.L'][1]+.35-X[:,1])/1.3,0,1); kn=np.clip((jt['lowerleg01.L'][1]+.4-X[:,1])/.9,0,1); l=np.clip(.5+X[:,0]/2.2,0,1); wv[:,J['root']]=1-th
    for sd,qq in(('L',l),('R',1-l)): wv[:,J['upperleg01.'+sd]]+=th*(1-kn)*qq; wv[:,J['lowerleg01.'+sd]]+=th*kn*qq
    w=w*(1-lo[:,None])+wv*lo[:,None]
    e=np.concatenate([t[:,[0,1]],t[:,[1,2]],t[:,[2,0]]]); dg=np.bincount(e.ravel(),minlength=len(X)).clip(1)[:,None]
    for _ in range(12): s_=np.zeros_like(w); np.add.at(s_,e[:,0],w[e[:,1]]); np.add.at(s_,e[:,1],w[e[:,0]]); w=w*.5+.5*s_/dg
    w/=w.sum(1,keepdims=True); nn=M.normals(X,t); m=(X[:,1]<yu)&~isl
    if ((X-[0,0,zc])*nn)[m][:,[0,2]].sum()<0: t=t[:,::-1]
    ring_=np.zeros(len(X),bool); ring_[:]=False
    return X,w,t,pin,uv,isl
if __name__=='__main__':
    import sys,pickle,cv2; from clay import shade
    out=[]
    for n in sys.argv[2:]:
        a=pickle.load(open(f'sim/{n}.pkl','rb')); X=a['X']*10; print(n,len(X),'verts',len(a['t']),'tris'); V=np.r_[a['CV'],a['X']]; t=np.r_[a['Ct'],a['t']+len(a['CV'])]; out.append(np.vstack([shade(V,t,r,S=620,H=760,sc=430,c=(0,.85,0)) for r in(.5,np.pi/2,np.pi+.35)]))
    cv2.imwrite(sys.argv[1],np.hstack(out))
