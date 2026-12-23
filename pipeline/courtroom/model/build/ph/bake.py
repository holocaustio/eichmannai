"""clean head + photograph -> textured head (own unwrap, every texel straight from the picture)"""
import sys; sys.path.insert(0,'/work/courtroom/build/ph')
from align import *
S=2048
SKIN=dict(
 landau=[(0,0),(900,0),(900,640),(772,660),(788,735),(803,770),(788,830),(748,888),(688,926),(600,980),(560,1008),(530,1008),(455,985),(440,990),(330,985),(300,930),(285,900),(150,880),(0,800)],
 raveh=[(0,0),(900,0),(900,650),(760,690),(744,720),(742,760),(698,825),(636,890),(556,965),(503,1020),(480,1010),(412,980),(398,940),(370,922),(250,922),(0,900)],
 halevi=[(0,0),(900,0),(900,700),(832,715),(826,780),(808,850),(786,888),(736,936),(676,996),(608,1046),(590,1040),(510,965),(490,958),(440,948),(380,902),(0,890)],
 hausner=[(0,0),(700,0),(700,380),(640,395),(600,440),(566,480),(542,520),(506,590),(494,640),(480,652),(450,645),(400,600),(0,600)],
 eichmann=[(0,0),(1200,0),(1200,860),(1078,960),(1066,1030),(1038,1072),(955,1112),(918,1130),(890,1175),(850,1205),(800,1222),(650,1222),(585,1185),(540,1140),(526,1080),(484,1026),(300,960),(0,900)],
 baror=sc('baror',[(95,145),(290,145),(290,350),(195,350),(180,344),(163,328),(158,316),(143,295),(121,279),(105,266),(95,260)]),
 bach=sc('bach',[(160,10),(245,10),(245,70),(226,71),(218,75),(208,80),(200,86),(195,91),(191,88.5),(187,85.5),(178,84.5),(160,84)]),
 servatius=[(0,0),(771,0),(771,1050),(600,1050),(500,935),(455,930),(420,933),(376,922),(362,895),(335,845),(285,785),(225,714),(145,658),(70,618),(30,604),(0,585)])
# spectacle frames and wires: painted out of the skin, rebuilt as solid objects
RIM=dict(
 eichmann=[([(360,768),(500,770),(664,764)],66),([(655,764),(700,727),(760,697),(820,682),(862,680)],26),([(858,676),(905,650),(935,640)],64),([(853,690),(850,740)],38),([(850,740),(836,802),(802,842),(762,857),(720,838),(692,802),(678,768)],27),([(925,650),(960,610),(1010,572),(1045,558),(1083,572)],30),([(1083,572),(1085,620),(1080,680),(1055,722),(1010,747),(975,752),(950,732),(925,690)],22),([(985,540),(1098,552)],44)],
 halevi=[([(570,590),(640,558),(700,534),(768,514)],62),([(425,612),(450,592),(480,582),(530,576),(580,584)],36),([(428,612),(436,655),(465,688),(508,701),(548,692),(570,655),(576,600)],17),([(392,628),(428,618)],26),([(212,640),(262,616),(330,608),(392,624)],32),([(258,645),(264,690),(290,722),(330,738),(368,724),(390,685),(396,636)],17),([(216,640),(262,690)],30)],
 servatius=[([(384,440),(470,464),(556,492)],34),([(536,512),(524,556)],11),([(552,510),(541,546)],11),([(556,490),(590,500),(612,530),(618,560),(606,592)],28),([(606,592),(590,612),(566,628),(540,632),(524,600),(521,566)],12),([(618,556),(642,562)],18),([(640,584),(645,555),(680,549),(718,560)],28),([(640,580),(650,640),(690,600),(715,560)],15)],
 hausner=[([(245,322),(310,297),(400,285),(556,262)],36),([(160,395),(200,372),(238,350)],24),([(165,388),(240,386)],20),([(240,330),(245,385)],22)])
OCC=dict(  # things in front of the head that cannot be painted out: that skin is taken from the other side or grown back
 eichmann=[[(230,585),(300,585),(395,742),(390,790),(430,796),(505,845),(556,940),(552,985),(515,1012),(530,1060),(540,1135),(500,1160),(480,1050),(440,1015),(370,985),(230,930)],[(995,572),(1090,560),(1090,700),(1050,720),(1010,640)]],
 servatius=[np.c_[300+112*np.cos(np.linspace(0,6.28,40)),510+112*np.sin(np.linspace(0,6.28,40))].tolist(),[(290,150),(352,146),(325,190),(300,270),(302,370),(310,420),(270,420),(252,330),(250,260),(262,190)],[(318,590),(352,590),(385,680),(415,760),(448,850),(476,935),(452,935),(425,870),(388,765),(360,690)]])
HT_=dict(halevi=np.array([1.08,1.0,.93]),raveh=np.array([1.08,1.0,.93]),landau=np.array([1.06,1.0,.95]),bach=np.array([1.05,1.0,.96]),servatius=np.array([1.03,1.0,.95]))
GN=dict(eichmann=1.,halevi=1.,landau=1.,raveh=1.,servatius=1.,hausner=1.)
def ncv(v,w,s): 
    g=lambda q:cv2.GaussianBlur(q.astype('f4'),(0,0),s) if s<30 else cv2.resize(cv2.GaussianBlur(cv2.resize(q.astype('f4'),None,fx=.125,fy=.125,interpolation=cv2.INTER_AREA),(0,0),s/8),(q.shape[1],q.shape[0]))
    b=g(w); return np.stack([g(v[...,i]*w) for i in range(v.shape[-1])],-1)/np.maximum(b,1e-5)[...,None],b
def picture(n,d):
    im=d['im'].copy(); up=CF[n]['up']; h,w=im.shape[:2]
    if up>1:
        lo=cv2.resize(im,(w//up,h//up),interpolation=cv2.INTER_AREA); lo=cv2.fastNlMeansDenoising(lo[...,0],None,5 if n not in('hausner','bach','baror') else 2,3,11); hi=cv2.resize(lo.astype('f4'),(w,h),interpolation=cv2.INTER_LANCZOS4); hi=hi+(.9 if n not in('bach','hausner','baror') else .25)*(hi-cv2.GaussianBlur(hi,(0,0),up*.9)); hi=hi if n!='bach' else cv2.GaussianBlur(cv2.bilateralFilter(cv2.bilateralFilter((128+(hi-128)*.80).astype('f4'),0,26,11),0,18,11),(0,0),2); im=np.repeat(hi[...,None],3,-1)
    elif n=='eichmann': im=cv2.fastNlMeansDenoisingColored(im,None,5,9,5,17).astype('f4')
    else: im=cv2.fastNlMeansDenoising(im[...,0],None,7,5,15); im=np.repeat(im[...,None],3,-1).astype('f4')
    im=np.clip(im,0,255).astype('u1'); rm=np.zeros((h,w),'u1')
    for pl,wd in RIM.get(n,[]): cv2.polylines(rm,[np.int32(pl)],False,255,int(wd))
    m=np.load(f'ph/{n}_m.npy')
    # the picture beyond the outline is replaced by the nearest skin before painting out, so no wall bleeds in
    out=(m<.6).astype('u1'); ek=dict(bach=27,baror=15,eichmann=17,servatius=11).get(n,9); er=cv2.erode((m>.6).astype('u1'),np.ones((ek,ek),'u1')); src=im.copy()
    dt,lb=cv2.distanceTransformWithLabels(1-er,cv2.DIST_L2,5,labelType=cv2.DIST_LABEL_PIXEL); ys,xs=np.where(er>0); idx=np.zeros(lb.max()+1,int); idx[lb[ys,xs]]=np.arange(len(ys)); near=idx[lb]; ext=im[ys[near],xs[near]]; im=np.where((er>0)[...,None],im,ext)
    if rm.any(): im=cv2.inpaint(im,cv2.dilate(rm,np.ones((3,3),'u1')),5,cv2.INPAINT_TELEA)
    ok=np.zeros((h,w),'f4'); cv2.fillPoly(ok,[np.int32(SKIN[n])],1.)
    for o in OCC.get(n,[]): cv2.fillPoly(ok,[np.int32(o)],0.)
    ok=cv2.erode(ok,np.ones((13,13),'u1')); ok*=cv2.dilate(er,np.ones((ek+4,ek+4),'u1')); ok=cv2.GaussianBlur(ok,(0,0),4)*(ok>0); return im.astype('f4'),ok
def chart(P,V_e):
    """fisheye unwrap about the face, ears and the back of the skull on patches of their own"""
    ey=LP(P)[[33,263],1].mean(); O=np.array([0,ey+.05,.42]); return O
def fish(X,O):
    d=X-O; r=np.linalg.norm(d,axis=1); th=np.arccos(np.clip(d[:,2]/r,-1,1)); a=np.arctan2(d[:,1],d[:,0]); q=.488*(th/np.radians(158))**.87; return np.c_[.5+q*np.cos(a),.5+q*np.sin(a)],np.degrees(th)
# the head's skin runs on under the collar
HX=hs.copy(); HX[:13380]|=(BASE[:13380,1]>5.15)&(abs(BASE[:13380,0])<.95)&(BA['regions'][:13380]!=0)
def combed(P,pos,ey,seed,low=None):
    """hair lying the way it grows: out from the whorl at the crown, down the back and sides"""
    rng=np.random.default_rng(seed); top=P[:13380][abs(P[:13380,0])<.3][:,1].max(); c=np.array([0,ey+.30,.05]); a=np.array([.10,top-.05,-.22])-c; a/=np.linalg.norm(a); e1=np.cross(a,[0,0,1.]); e1/=np.linalg.norm(e1); e2=np.cross(a,e1); v=pos-c; v=v/np.maximum(np.linalg.norm(v,axis=-1,keepdims=True),1e-6); rho=np.arccos(np.clip(v@a,-1,1)); phi=np.arctan2(v@e1,v@e2)
    lo=np.sin(pos[...,0]*4.1+pos[...,1]*2.3+seed)*.018+np.sin(pos[...,1]*7.3-pos[...,2]*5.1+seed*2)*.010; phi=phi+lo*np.clip(rho,0,1)+.16*rho; out=0
    for w_,NF,sg,sr in((.80,3400,.9,3.2),(.42,1500,1.3,3.),(.20,420,1.6,3.)):
        tb=rng.normal(size=(96,NF)).astype('f4'); tb=np.stack([gaussian_filter1d_(r,sg) for r in tb]); tb=cv2.GaussianBlur(np.r_[tb,tb,tb],(0,0),sigmaX=.01,sigmaY=sr)[96:192]; tb/=tb.std(); tb=np.c_[tb,tb[:,:8]]; x=((phi/(2*np.pi))%1*NF).astype('f4'); y=(rho/np.pi*95).astype('f4'); v_=cv2.remap(tb,x,y,cv2.INTER_LINEAR); out=out+w_*v_*(1 if low is None else np.where(low,{3400:.12,1500:.9,420:1.7}[NF],1))
    return out/.9*np.clip(rho/.10,.25,1)
def gaussian_filter1d_(r,s):
    from scipy.ndimage import gaussian_filter1d; return gaussian_filter1d(r,s,mode='wrap')
TOPLINE=dict(landau=.30,raveh=-.2,hausner=.02,eichmann=-.2)   # how far below the top of the skull the hair begins at the back
def nape(n,P,pos,ey,hf,H_far=None):
    """where no lens looked, the hairline of a man's haircut: down behind the ear, soft at the nape"""
    s=lambda v:(lambda u:u*u*(3-2*u))(np.clip(v,0,1)); eb=P[E1][:,1].min(); et=P[E1][:,1].max(); ez=P[E1][:,2].min(); x=abs(pos[...,0]); y=pos[...,1]; z=pos[...,2]; wb=.035*np.sin(pos[...,0]*23+y*9)+.022*np.sin(pos[...,0]*61+z*31)
    line=eb-.20+.05*np.cos(pos[...,0]*7.)+.30*np.clip((x-.52)/.35,0,1)**2+wb; m=s((y-line)/.30); mid=s((.66-x)/.16)*s((ez+.42-z)/.12); behind=np.maximum(s((ez-.02-z)/.10+np.clip((y-et-.02)/.12,0,1)),mid); m=m*behind; top=P[:13380][abs(P[:13380,0])<.3][:,1].max()
    if n in TOPLINE: m=m*s((top-TOPLINE[n]-y+wb*.7)/.34+.05)
    k=s((ez+.10-z)/.22); k=np.maximum(k,mid*s((eb+.3-y)/.2)); return hf*(1-k)+m*k
def head(n):
    d=pickle.load(open(f'ph/{n}_al.pkl','rb')); P=d['P']; pose=d['pose']; near=d['near']; ey=LP(P)[[33,263],1].mean()
    r=BA['regions']; F=HX[BV].all(1); c0=BASE[BV].mean(1); uvc=BUV[BU].mean(1); mouth=(uvc[:,1]<.14)&(uvc[:,0]>.75); sock=(uvc[:,0]<.16)&(uvc[:,1]>.54)&(uvc[:,1]<.64); F&=~sock
    tri,ut=quads(BV,BU,F&~mouth); us=np.unique(tri); rm=-np.ones(len(P),int); rm[us]=np.arange(len(us)); hm=d['hm']
    X,w,U,t,u=round_(P[us],np.c_[W[us],hm[us]],BUV,rm[tri],ut); hv=w[:,-1]; w=w[:,:-1]; 
    # a second level keeps the outline round close up
    X,w,U,t,u=round_(X,np.c_[w,hv],U,t,u); hv=w[:,-1]; w=w[:,:-1]
    
    m,Ve,we,a=fit('proxies/eyes_high-poly.pack',P); fv,fu=faces(a); eu=a['uvs'].reshape(-1,2)[fu].mean(1); te,ue=quads(fv,fu,~((eu[:,0]>.86)&(eu[:,1]<.16))); wh=np.zeros((len(Ve),len(order))); wh[:,J['head']]=1
    # inside of the mouth: dark
    tm,um=quads(BV,BU,F&mouth); um_=np.unique(tm); rm2=-np.ones(len(P),int); rm2[um_]=np.arange(len(um_)); Xm=P[um_]; wm=W[um_]; tm=rm2[tm]
    n1=len(X); XX=np.r_[X,Ve,Xm]; WW=np.r_[w,wh,wm]; TT=np.r_[t,te+n1,tm+n1+len(Ve)]; HV=np.r_[hv,np.zeros(len(Ve)+len(Xm))]; N=np.r_[normals(X,t),normals(Ve,te),normals(Xm,tm)]
    kind=np.r_[np.zeros(len(t),int),np.ones(len(te),int),np.full(len(tm),2)]; O=chart(P,Ve); c=XX[TT].mean(1); fuv,_=fish(XX,O); _,th=fish(c,O)
    e_=np.zeros(len(P),bool); e_[np.r_[E1,E2]]=True; ev=np.zeros(len(P)); ev[e_]=1; ev=round_(P[us],ev[us][:,None],BUV,rm[tri],ut); ev=round_(ev[0],ev[1],ev[2],ev[3],ev[4])[1][:,0]
    ear=np.zeros(len(TT),bool); ear[:len(t)]=(ev[t].min(1)>.5)
    ch=np.where(ear&(c[:,0]>0),1,np.where(ear,2,np.where(th>150,3,0))); tn_=np.cross(XX[TT][:,1]-XX[TT][:,0],XX[TT][:,2]-XX[TT][:,0]); tn_/=np.linalg.norm(tn_,axis=1)[:,None]+1e-12; eb_=P[E1][:,1].min(); ez_=P[E1][:,2].min(); ch[(kind==0)&~ear&(c[:,1]<eb_+.32)&(c[:,1]>eb_-1.5)&(abs(c[:,0])<.95)&(c[:,2]<ez_+.05)&(tn_[:,2]<-.30)]=5; ch[kind==2]=4
    # patch layouts (corners of the square)
    UV=np.zeros((len(TT),3,2)); C3=XX[TT]; UV[:]=fuv[TT]; B=.148; box={}
    for q,(ox,oy) in((1,(.004,.004)),(2,(.996-B,.004)),(3,(.004,.996-B)),(5,(.996-B,.996-B))):
        s_=ch==q; 
        if not s_.any(): continue
        A=C3[s_]; p2=A[...,[2,1]] if q<3 else A[...,[0,1]]; lo=p2.reshape(-1,2).min(0); hi=p2.reshape(-1,2).max(0); sc=(B-.006)/(hi-lo).max(); UV[s_]=(p2-lo)*sc*(.86 if q==5 else 1)+[ox+.003,oy+.003]
    UV[ch==4]=[.99,.99]
    # texel -> surface
    pos=np.zeros((S,S,3),'f4'); nor=np.zeros((S,S,3),'f4'); hvm=np.zeros((S,S),'f4'); mhu=np.zeros((S,S,2),'f4'); GU=np.r_[U[u],a['uvs'].reshape(-1,2)[ue],np.zeros((len(tm),3,2))]; hit=np.zeros((S,S),bool); ch_=np.zeros((S,S),'u1'); knd=np.zeros((S,S),'u1')
    rad=np.linalg.norm(C3-O,axis=-1); 
    for q in(0,1,2,3,5):
        s_=np.where(ch==q)[0]; 
        if not len(s_): continue
        xy=np.c_[UV[s_].reshape(-1,2)[:,0],1-UV[s_].reshape(-1,2)[:,1]]*S; zz=(rad[s_] if q in(0,3,5) else abs(C3[s_][...,0])).reshape(-1); x0=np.floor(xy.min(0)-3).clip(0).astype(int); x1=np.ceil(xy.max(0)+3).clip(0,S).astype(int); id_=np.arange(len(s_)*3).reshape(-1,3); tid,bc,_=raster(xy-x0,zz,id_,x1[1]-x0[1],x1[0]-x0[0]); mm=tid>=0; T_=TT[s_][tid[mm]]; b=bc[mm][...,None]
        sl=(slice(x0[1],x1[1]),slice(x0[0],x1[0])); 
        for arr,val in((pos,(XX[T_]*b).sum(1)),(nor,(N[T_]*b).sum(1)),(hvm,(HV[T_]*b[...,0]).sum(1)),(knd,kind[s_][tid[mm]]),(mhu,(GU[s_][tid[mm]]*b).sum(1))): z_=arr[sl]; z_[mm]=val
        z_=hit[sl]; z_[mm]=True; z_=ch_[sl]; z_[mm]=q
    # the picture
    im,ok=picture(n,d); Hh,Ww=im.shape[:2]; Rq,kk,tt=pose; xy,z=proj(XX,pose); f=.6; vz=raster(xy*f,z,TT[kind<2],int(Hh*f)+1,int(Ww*f)+1)[2]
    vz=cv2.erode(vz.astype('f4'),np.ones((3,3),'u1'))
    Lx,_=proj(LP(P),pose); dL=d['L'][:468,:2]-Lx; S0=np.ptp(d['L'][:,1]); wl=np.ones(468); wl[OVAL]=.15; wl=np.minimum(wl,d['lw']) if 'lw' in d else wl
    from scipy.interpolate import RBFInterpolator
    gx,gy=np.meshgrid(np.arange(0,Ww+16,16),np.arange(0,Hh+16,16)); G=np.c_[gx.ravel(),gy.ravel()].astype(float); K=np.exp(-((G[:,None]-Lx[None])**2).sum(-1)/(2*(.045*S0)**2))*wl; D=(K@dL)/(K.sum(1)+.8)[:,None]; D=D.reshape(gx.shape+(2,)).astype('f4')
    Pm=pos[hit]; Nm=nor[hit]; Nm/=np.linalg.norm(Nm,axis=1,keepdims=True).clip(1e-6)
    kpq=[]
    def look(s_):
        q=Pm*[s_,1,1]; nn=(Nm*[s_,1,1])@Rq.T; p,z=proj(q,pose)
        r_=lambda A,p,fl:np.concatenate([cv2.remap(A,p[i:i+30000,0].astype('f4').reshape(-1,1),p[i:i+30000,1].astype('f4').reshape(-1,1),fl,borderMode=cv2.BORDER_REPLICATE).reshape(len(p[i:i+30000]),-1) for i in range(0,len(p),30000)])
        p2=p+r_(D,p/16,cv2.INTER_LINEAR); hh=r_(hpi,p2,cv2.INTER_LINEAR)[:,0]; kpq.append(r_(kpi,p2,cv2.INTER_LINEAR)[:,0]); c=r_(im,p2,cv2.INTER_CUBIC); o=r_(ok,p2,cv2.INTER_LINEAR)[:,0]; zs=r_(vz,p*f,cv2.INTER_NEAREST)[:,0]; ins=(p[:,0]>2)&(p[:,1]>2)&(p[:,0]<Ww-3)&(p[:,1]<Hh-3); return c,np.clip((nn[:,2]-ct)/.55,0,2)*(z>zs-.05*kk)*o*ins,hh
    yw=abs(np.degrees(np.arctan2(Rq[0,2],Rq[2,2]))); prof='lw' in d; ct=.03 if prof else .10; hpi=np.zeros((Hh,Ww),'f4'); cv2.fillPoly(hpi,[np.int32(HP[n])],1.); hpi=cv2.GaussianBlur(hpi,(0,0),5); kpi=np.zeros((Hh,Ww),'f4'); cv2.fillPoly(kpi,[np.int32((np.array([(124,206),(150,200),(188,197),(228,199),(239,196),(232,188),(212,172),(190,150),(150,150),(118,180)])-CF[n]['box'][:2])*CF[n]['up'])],1.) if n=='baror' else None; c1,w1,h1=look(1); kp1=kpq[-1]; c2,w2,h2=look(-1); kp2=kpq[-1]; 
    def img_(v,ch=3): a=np.zeros((S,S,ch),'f4'); a[hit]=v if v.ndim>1 else v[:,None]; return a
    C1,W1,C2,W2=img_(c1),img_(w1,1)[...,0],img_(c2),img_(w2,1)[...,0]
    # one sharp seam for detail, a broad one for tone
    pf=.45 if yw<37 else .97; PF=pf+(max(.80,pf)-pf)*np.clip((pos[...,1]-ey-.30)/.35,0,1); V1=np.clip(W1*9,0,1);V2=np.clip(W2*9,0,1); p=np.where(W1+W2>0,W1**5/(W1**5+(PF*W2)**5+1e-9),.5); p=ncv(p[...,None],np.maximum(V1,V2)+1e-4,4)[0][...,0]; p=p*V1/(p*V1+(1-p)*V2+1e-6)
    lo1,b1=ncv(C1,W1**1.5+V1*.004,34); lo2,b2=ncv(C2,W2**1.5+V2*.004,34); b1=cv2.GaussianBlur(V1,(0,0),29); b2=cv2.GaussianBlur(V2,(0,0),29); pl=ncv(p[...,None],np.maximum(V1,V2)+1e-4,60)[0][...,0]; pl=pl*np.clip(b1/.03,0,1); q2=(1-pl)*np.clip(b2/.03,0,1); bw1=cv2.GaussianBlur(W1**2,(0,0),16)+1e-5; bw2=cv2.GaussianBlur(W2**2,(0,0),16)*PF+1e-5; pl=pl*bw1; q2=q2*bw2; pl=pl/(pl+q2+1e-9)
    hseen_=lambda:img_(h1,1)[...,0]*p+img_(h2,1)[...,0]*(1-p)
    A_=np.clip(np.maximum(W1,W2)*5-.15,0,1); nob=np.zeros((S,S),'f4')
    if prof:   # seen only from the side: no brow between the brows, and nothing taken from skin seen edge-on
        uvl,_=fish(LP(P),O); pq=lambda ids:np.int32(np.c_[uvl[ids,0],1-uvl[ids,1]]*S); gl=np.zeros((S,S),'f4'); cv2.fillPoly(gl,[cv2.convexHull(pq([107,336,285,55,8,193,417]))],1.); cv2.fillPoly(gl,[cv2.convexHull(pq([107,336,109,338,10]))],1.); gl=cv2.GaussianBlur(gl,(0,0),14); A_=A_*(1-np.clip(gl*1.3,0,1)); [cv2.fillPoly(nob,[cv2.convexHull(pq(i))],1.) for i in([70,63,105,66,107,55,65,52,53,46],[300,293,334,296,336,285,295,282,283,276])]; nob=cv2.dilate(nob,np.ones((25,25),'u1'))
    hi=(C1-lo1)*p[...,None]+(C2-lo2)*(1-p[...,None]); lo=lo1*pl[...,None]+lo2*(1-pl[...,None]); col=lo+hi
    if prof:
        ea=np.maximum(W1,W2)*.55+ct; vv=np.maximum(V1,V2)*(knd==0)+1e-5; fr=(ch_==0)
        eyes_=np.zeros((S,S),'f4')
        if n=='baror':   # looking down in the photograph: lids kept as tone, their creases are not where an open eye has them
            uvl,_=fish(LP(P),O); [cv2.ellipse(eyes_,(int(uvl[i,0]*S),int((1-uvl[i,1])*S)),(int(.040*S),int(.024*S)),0,0,360,1.,-1) for i in(159,145,386,374,133,362,33,263)]; eyes_=cv2.GaussianBlur(eyes_,(0,0),14)
            sm=ncv(col,vv*(knd==0)+1e-5,15)[0]; sl_=sm.mean(-1); skm=np.median(col[(A_>.8)&(knd==0)&(hseen_()<.05)&(pos[...,1]>ey-1.)].mean(-1)); sm=sm*(np.maximum(sl_,.80*skm+.12*sl_)/np.maximum(sl_,1))[...,None]; col=col+(sm-col)*(eyes_*fr*.9)[...,None]
        for s_,a_,b_ in((5,.42,.26),(11,.27,.15),(22,.16,.07)): k_=np.clip((a_-ea)/(a_-b_),0,1)*fr; col=col+(ncv(col,vv,s_)[0]-col)*k_[...,None]
    # what no lens saw: grown from its surroundings, coarse to fine
    hseen=img_(h1,1)[...,0]*p+img_(h2,1)[...,0]*(1-p); wA=A_*(A_>.35); hf,hb=ncv(hseen[...,None],wA,40); hb=np.clip(hb/.08,0,1)*(np.hypot(*(np.mgrid[0:S,0:S]/S-.5))<.40); hfill=np.clip(hvm,0,1)*(1-hb)+hf[...,0]*hb; hfill=np.clip((hfill-.5)*4+.5,0,1); hfill=nape(n,P,pos,ey,hfill,H_far=hvm); 
    if not prof:   # the strip behind the ear that the ear hid from the lens is hair, not skin
        _ez=P[E1][:,2].min(); _eb=P[E1][:,1].min(); _s=lambda v:(lambda u:u*u*(3-2*u))(np.clip(v,0,1)); bh0=_s((_ez+.12-pos[...,2])/.10)*_s((pos[...,1]-_eb+.25)/.12)*np.clip((.985-hseen)/.12,0,1)*np.clip(hfill*1.6-.2,0,1); bh0=cv2.dilate(bh0.astype('f4'),np.ones((7,7),'u1')); A_=A_*(1-np.clip(bh0,0,1))
    H_=np.clip(hseen*A_+hfill*(1-A_),0,1)*(knd==0); 
    if prof:   # the hairline runs straight across what the side view hid
        cx=(abs(np.arange(S)/S-.5)<.14)[None,:]&(np.arange(S)[:,None]/S<.55)&(np.arange(S)[:,None]/S>.05); bl_=lambda v:cv2.GaussianBlur(v,(0,0),sigmaX=75,sigmaY=5); hx=bl_(hseen*wA)/(bl_(wA)+1e-5); hx=np.clip((hx-.5)*6+.5,0,1); k_=(1-A_)*cx; H_=H_*(1-k_)+hx*k_
    def grow(wq):
        b_=None
        for s_ in(260,120,60,28,12,5):
            f_,bb=ncv(col,wq,s_); a_=np.clip(bb/.05,0,1)[...,None]; b_=f_ if b_ is None else b_*(1-a_)+f_*a_
        return b_
    bs=grow(wA*(1-H_)**2*(knd==0)*(1-nob)+1e-5*wA); bh=grow(wA*H_**2+1e-5*wA); s5=(ch_==5)&hit; f5,_=fish(pos[s5],O); disc_=(np.hypot(*(np.mgrid[0:S,0:S]/S-.5))<.5); f5=(np.c_[f5[:,0],1-f5[:,1]]*S).astype('f4'); f5=np.clip((f5-S/2)*np.minimum(1,.47*S/np.maximum(np.linalg.norm(f5-S/2,axis=1),1))[:,None]+S/2,0,S-1).astype(int); [b__.__setitem__(s5,cv2.GaussianBlur(b__.astype('f4'),(0,0),6)[f5[:,1],f5[:,0]]) for b__ in(bs,bh)]
    def atlas(im_,sel):
        q=mhu[sel]; h_=im_.shape[0]; o_=np.zeros((S,S,3),'f4'); o_[sel]=im_[np.clip(((1-q[:,1])*h_).astype(int),0,h_-1),np.clip((q[:,0]*h_).astype(int),0,h_-1)]; return o_
    sk0=atlas(np.asarray(img('skin_middleage_caucasian_male.jpg',2048)).astype('f4'),hit&(knd==0)); ls=lum(sk0); ls=ls/np.maximum(ncv(ls[...,None],(hit&(knd==0)).astype('f4'),90)[0][...,0],1); bs=bs*np.clip(1+(ls-1)*.9,.3,1.35)[...,None]
    ew=np.asarray(img('eyes_brown.png',512)).astype('f4'); eb=atlas(ew,hit&(knd==1)); bs=np.where((knd==1)[...,None],lum(eb)[...,None]*.62,bs); base=bs*(1-H_[...,None])+bh*H_[...,None]
    # hair where it was not seen keeps the tone of the hair that was, and its grain
    hw=wA*(H_>.8); hs_=np.percentile(col[hw>.5].mean(-1),35) if (hw>.5).any() else 60; bl=base.mean(-1); hk=(H_*(1-A_))[...,None]; base=base*(1-hk*.5)+hk*.5*base*(hs_/np.maximum(bl,8))[...,None].clip(.3,1.2)
    cb=combed(P,pos,ey,len(n),ch_==5); bl2=ncv(bh.mean(-1)[...,None],(H_>.3)*hit+1e-5,40)[0][...,0]; tn=.72*np.clip(bl2,.55*hs_,1.35*hs_)+.28*hs_*np.clip(.92+.10*(pos[...,1]-ey),.78,1.05); hv_=tn*(1+dict(servatius=.10,halevi=.15,bach=.13,eichmann=.13).get(n,.095)*cb+.05*cv2.GaussianBlur(np.random.default_rng(9).normal(size=(S,S)).astype('f4'),(0,0),1.1)*2.6); hk2=(H_*(1-A_))[...,None]; bs_=bs*(1-H_[...,None])+np.repeat(hv_[...,None],3,-1)*(bh/np.maximum(bh.mean(-1,keepdims=True),1))*H_[...,None]; base=base*(1-(hk2>0))+bs_*(hk2>0); rng=np.random.default_rng(5); nz=rng.normal(size=(S,S)).astype('f4'); yy,xx=np.mgrid[0:S,0:S]; st=cv2.GaussianBlur(cv2.warpPolar(cv2.GaussianBlur(cv2.warpPolar(nz,(S//2,S),(S/2,S/2),S/2,cv2.WARP_POLAR_LINEAR),(0,0),sigmaX=7,sigmaY=.8),(S,S),(S/2,S/2),S/2,cv2.WARP_POLAR_LINEAR|cv2.WARP_INVERSE_MAP),(0,0),.7); st/=st.std(); hstd=(hi[hw>.5].mean(-1).std() if (hw>.5).any() else 5); base=base+(cv2.GaussianBlur(nz,(0,0),1.6)*3*(1-H_)*1.5)[...,None]
    if prof:
        wh=wA*(H_>.6); ax=bl_(wh); cxh=bl_(np.nan_to_num(col)*wh[...,None])/(ax[...,None]+1e-5); k_=(np.clip(ax/.04,0,1)*cx*(H_>.02))[...,None]*H_[...,None]; base=base*(1-k_)+(cxh+(st*3.5)[...,None])*k_
        col=np.where((np.maximum(np.clip((.30-ea)/.15,0,1),eyes_)*fr*(1-H_)>0)[...,None],col*(1+(np.clip(1+(ls-1)*.9,.3,1.35)-1)*(np.maximum(np.clip((.30-ea)/.15,0,1),eyes_)*(1-H_)))[...,None],col)
    # the photographed hair gets the same grain, less where the picture has its own; blotches in it are evened out
    if not prof or n=='bach': lh=ncv(col.mean(-1)[...,None],A_*(H_>.7)+1e-5,26)[0][...,0]; md_=np.median(lh[(A_>.6)&(H_>.8)]); kq=(H_*A_*(knd==0))[...,None]; col=col*(1+(np.clip((.55*md_+.45*lh)/np.maximum(lh,1),.6,1.35 if n=='eichmann' else 2.2)-1)[...,None]*kq*(.8 if n!='halevi' else .25)); col=col*(1+(dict(servatius=.05,eichmann=.05,halevi=.05,bach=.06).get(n,.025)*cb)[...,None]*kq)
    if n=='eichmann': kq=(H_*(knd==0))[...,None]; q_=ncv(col,A_*(H_>.6)+1e-5,3.0)[0]; col=col+(q_-col)*kq*A_[...,None]*.85; g_=col.mean(-1,keepdims=True); col=col+(g_*np.array([1.09,.99,.90])-col)*kq*.75; g_=base.mean(-1,keepdims=True); base=base+(g_*np.array([1.09,.99,.90])-base)*kq*.75
    if n=='servatius': kq=(H_*A_*(knd==0))[...,None]*np.clip((.75-pos[...,2])/.3,0,1)[...,None]; q_=ncv(col,A_*(H_>.6)+1e-5,7.)[0]; col=col+(q_*(1+.10*cb[...,None])-col)*kq*.38
    ab=cv2.GaussianBlur(cv2.erode((A_*(H_>.5)).astype('f4'),np.ones((9,9),'u1')),(0,0),16); A_=np.where((H_>.5)&(knd==0),np.minimum(A_,np.clip(ab*1.35,0,1)),A_)
    if prof: sw=(.10,.22) if n=='bach' else (.28,.35); A_=np.where((pos[...,2]<.1)&(knd==0),A_*np.clip((abs(pos[...,0])-sw[0])/sw[1],0,1),A_)
    if n=='baror':   # the cap is plain cloth: no hair is combed over it
        K0=np.maximum(np.maximum(img_(kp1,1)[...,0]*(pos[...,0]*near>=0),img_(kp2,1)[...,0]*(pos[...,0]*near<0)),((pos[...,1]>ey+1.02)&(pos[...,2]<.75)&(H_>.5)).astype('f4'))*hit; K0=cv2.GaussianBlur(K0.astype('f4'),(0,0),3); pl_=ncv(col,A_*(K0>.8)+1e-5,40)[0]; base=base*(1-K0[...,None])+pl_*K0[...,None]
    out=col*A_[...,None]+base*(1-A_[...,None])
    if prof: out=np.where((knd==1)[...,None],out*.25+.75*lum(eb)[...,None]*.60,out)   # the eye itself, not the lid that hid it
    if n=='eichmann': out=np.where((knd==1)[...,None],out*.45+.55*lum(eb)[...,None]*np.array([.62,.55,.50]),out)   # behind the reflections
    ec_=[P[np.where((BASE[:13380,0]*q>.69)&(BASE[:13380,2]>.33)&(BASE[:13380,2]<.64)&(BASE[:13380,1]>6.74)&(BASE[:13380,1]<7.365))[0]].mean(0) for q in(1,-1)]; nr=np.maximum(*[np.clip((.52-np.linalg.norm((pos-e)*[1,.75,1.],axis=-1))/.22,0,1) for e in ec_]); bh_=np.clip((ec_[0][2]+.06-pos[...,2])/.12,0,1); out=out*(1-.42*nr*bh_*(1-A_)*(1-H_)*(knd==0))[...,None]   # shade behind the ears
    out=np.clip(out,0,255)
    if prof:   # stray light on dark hair, and the cap a tone darker than the hair
        l_=out.mean(-1); hm_=np.median(l_[(A_>.8)&(H_>.9)]); kn=1.35*hm_; out=out*(1+(np.where(l_>kn,kn+(l_-kn)*.3,l_)/np.maximum(l_,1)-1)*np.clip((H_-.6)/.3,0,1))[...,None]
        # the front of the face was turned from the lens and lay in shade: brought up to the tone of the cheek
        l_=out.mean(-1); wq=(1-H_)*(knd==0)*hit+1e-5; ll=ncv(l_[...,None],wq,45)[0][...,0]; ck=np.median(l_[(A_>.8)&(H_<.05)&(knd==0)&(pos[...,1]>ey-1.)]); rg=np.clip((pos[...,1]-(ey-.55))/.25,0,1)*(1-H_)*(knd==0)*np.clip((pos[...,2]-.9)/.25,0,1); rg=cv2.GaussianBlur(rg.astype('f4'),(0,0),20); out=out*(1+(np.clip(.93*ck/np.maximum(ll,1),1,1.7)-1)*rg)[...,None]
    if n=='bach':   # seen in profile, the hollow of the eye was carried across the bridge of the nose
        uvl,_=fish(LP(P),O); ids=[9,107,55,193,122,196,197,419,351,417,285,336]; lp_=np.zeros((S,S),'f4'); cv2.fillPoly(lp_,[cv2.convexHull(np.int32(np.c_[uvl[ids,0],1-uvl[ids,1]]*S))],1.); lp_=cv2.GaussianBlur(cv2.dilate(lp_,np.ones((23,23),'u1')),(0,0),9); l_=out.mean(-1); ll=ncv(l_[...,None],(knd==0)*hit*(H_<.05)+1e-5,9)[0][...,0]; ck=np.median(l_[(A_>.8)&(H_<.05)&(knd==0)&(pos[...,1]>ey-1.)]); out=out*(1+(np.clip(.90*ck/np.maximum(ll,1),1,3.4)-1)*np.clip(lp_*1.15,0,1))[...,None]
    if n=='servatius':   # the shadow the nose threw on the lip belongs to that lamp, not to the man
        uvl,_=fish(LP(P),O); lp_=np.zeros((S,S),'f4'); cv2.fillPoly(lp_,[cv2.convexHull(np.int32(np.c_[uvl[[2,98,327,206,426,61,291,0,37,267,216,436],0],1-uvl[[2,98,327,206,426,61,291,0,37,267,216,436],1]]*S))],1.); mt_=np.zeros((S,S),'f4'); cv2.fillPoly(mt_,[np.int32(np.c_[uvl[[61,185,40,39,37,0,267,269,270,409,291,375,321,405,314,17,84,181,91,146],0],1-uvl[[61,185,40,39,37,0,267,269,270,409,291,375,321,405,314,17,84,181,91,146],1]]*S)],1.); lp_=cv2.GaussianBlur(lp_*(1-cv2.dilate(mt_,np.ones((5,5),'u1'))),(0,0),7); l_=out.mean(-1); ll=ncv(l_[...,None],(knd==0)*hit*(H_<.05)+1e-5,11)[0][...,0]; ck=np.median(l_[(A_>.8)&(H_<.05)&(knd==0)&(pos[...,1]>ey-1.)]); out=out*(1+(np.clip(.80*ck/np.maximum(ll,1),1,3.2)-1)*lp_)[...,None]
    KP=np.zeros((S,S),'f4')
    if n=='baror': KP=np.maximum(img_(kp1,1)[...,0]*(pos[...,0]*near>=0),img_(kp2,1)[...,0]*(pos[...,0]*near<0)); KP=np.maximum(KP,((pos[...,1]>ey+1.02)&(pos[...,2]<.75)&(H_>.5)).astype('f4')*(hit)); KP=cv2.GaussianBlur(cv2.medianBlur((KP*255).astype('u1'),15).astype('f4')/255*hit,(0,0),3)/np.maximum(cv2.GaussianBlur(hit.astype('f4'),(0,0),3),.2); out=out*(1-.42*KP)[...,None]
    if n=='servatius': out=out*(1-.17*np.clip(H_*1.2-.1,0,1)*np.clip((.95-pos[...,2])/.4,0,1)*(knd==0))[...,None]
    # a hairline is a thinning, not an edge; and black hair is not a black cap
    if n not in('baror',):
        Hb=ncv((H_*(knd==0))[...,None],(hit&(knd==0)).astype('f4')+1e-5,9 if n!='bach' else 5)[0][...,0]; ed=np.clip(4*Hb*(1-Hb),0,1)*(knd==0)*(ch_!=1)*(ch_!=2); sf=ncv(out,(hit&(knd==0)).astype('f4')+1e-5,8 if n!='bach' else 4)[0]; wsp=np.clip(.5+.2*cb,0,1); out=out+(sf*(1-.10*wsp[...,None])-out)*(ed*.75)[...,None]
        gl_=dict(raveh=.50,hausner=.40,halevi=.32,eichmann=.30,bach=.22).get(n,0); out=out*(1+gl_*np.clip(H_*1.3-.15,0,1)*np.clip(.85+.15*cb,.3,1.4)*(knd==0))[...,None]
    if not prof and n!='servatius':   # one head of hair, one tone: no pale patch where a lamp caught it, no step at the nape
        l_=ncv(out.mean(-1)[...,None],H_*(knd==0)+1e-5,7)[0][...,0]; md_=np.median(l_[(H_>.9)&hit]); kn=1.30*md_; out=out*(1+(np.where(l_>kn,kn+(l_-kn)*.25,l_)/np.maximum(l_,1)-1)*np.clip((H_-.4)/.4,0,1))[...,None]
    yb=P[E1][:,1].min()+.32; l_=out.mean(-1); hh_=hit&(H_>.85)&(pos[...,2]<P[E1][:,2].min()); a0=hh_&(ch_!=5)&(pos[...,1]>yb)&(pos[...,1]<yb+.14); a5=hh_&(ch_==5)&(pos[...,1]>yb-.14)
    if a0.sum()>200 and a5.sum()>200: r_=np.clip(np.median(l_[a0])/max(np.median(l_[a5]),1),.6,1.6); print(n,'nape tone x%.2f'%r_); out=out*(1+(r_-1)*H_*(ch_==5))[...,None]
    # rim light on the back of the hair is the photograph's, not the hair's
    l_=out.mean(-1); cp=np.where(l_>165,165+(l_-165)*.35,l_); out=out*(1+(cp/np.maximum(l_,1)-1)*np.clip(H_*1.2-.1,0,1))[...,None]
    sk_=(A_>.8)&(H_<.05)&(pos[...,1]>ey-1.); m_=np.median(out[sk_].mean(-1)); 
    if not CF[n].get('color'):   # black-and-white source: tinted by hand, light and shade stay the photograph's
        l_=out.mean(-1); l_=np.clip(l_*(148/m_)**.6,0,255); x_=np.clip(l_/255,0,1)[...,None]; tone=np.array([1.27,.95,.78])*(1-x_)+np.array([1.15,.985,.865])*x_; hair_t=HT_.get(n,np.array([1.03,1.0,.97])); uvl,_=fish(LP(P),O)
        def spot(ids,sg,poly=False):
            g_=np.zeros((S,S),'f4')
            if poly: cv2.fillPoly(g_,[np.int32(np.c_[uvl[ids,0],1-uvl[ids,1]]*S)],1.)
            else: [cv2.circle(g_,(int(uvl[i,0]*S),int((1-uvl[i,1])*S)),int(sg*1.2),1.,-1) for i in ids]
            return cv2.GaussianBlur(g_,(0,0),sg)[...,None]
        LIPS=[61,185,40,39,37,0,267,269,270,409,291,375,321,405,314,17,84,181,91,146]; red=spot(LIPS,7,True)*.8+spot([50,280,205,425],60)*.22+spot([1,4,5],26)*.30; ears_=np.zeros((S,S,1),'f4'); ears_[:int(.16*S)]=0; ears_[int(.845*S):,:int(.16*S)]=.45; ears_[int(.845*S):,int(.845*S):]=.45
        skc=tone*(1+(red+ears_)*(np.array([1.14,.90,.90])-1)); h_=np.clip(H_*1.15,0,1)[...,None]; out=l_[...,None]*(skc*(1-h_)+hair_t*h_)
    else:
        out=out*(148/m_)**.6; s3=np.median(out[sk_],0); l_=out.mean(-1,keepdims=True); q_=((.15+.55*(1-A_))*(1-np.clip(H_*1.5,0,1))*(knd==0))[...,None]; out=out*(1-q_)+l_*(s3/s3.mean())*q_
    if prof:   # the front of the face, which a side view cannot show: real skin in this man's tone, brows as hairs of their own, features from the light of the room
        s3_=np.median(out[sk_],0); sy=atlas(np.asarray(img('skin_%s.jpg'%('young_caucasian_male' if n=='bach' else 'middleage_caucasian_male'),2048)).astype('f4'),hit&(knd==0)); q3=(hit&(knd==0)).astype('f4'); lsy=sy/np.maximum(ncv(sy,q3,140)[0],1); uvl,_=fish(LP(P),O); pp=lambda ids:np.int32(np.c_[uvl[ids,0],1-uvl[ids,1]]*S)
        lips=np.zeros((S,S),'f4'); cv2.fillPoly(lips,[pp(LIPS)],1.); lips=cv2.GaussianBlur(lips,(0,0),4)
        az=np.degrees(np.arctan2(abs(pos[...,0]),np.maximum(pos[...,2]-.30,1e-3))); wf=np.clip((62-az)/22,0,1)*(1-np.clip(H_*1.6,0,1))*(knd==0)*hit*(ch_==0)*np.clip((pos[...,1]-(ey-(1.75 if n=='bach' else 1.35)))/(.3 if n=='bach' else .18),0,1); nz=LP(P)[2]
        if n=='baror':   # moustache and beard stay the photograph's, evened out where it was seen edge-on
            low=np.clip((nz[1]+.02-pos[...,1])/.06,0,1); bt=np.zeros((S,S),'f4'); cv2.fillPoly(bt,[cv2.convexHull(pp([98,327,426,436,432,434,430,431,394,369,396,175,171,140,169,211,210,214,212,216,206,152,148,377,176,400]))],1.); cv2.fillPoly(bt,[cv2.convexHull(pp([176,400,152,140,369,32,262]))],1.); bt=cv2.GaussianBlur(bt,(0,0),16)*low; ms=np.clip(bt,0,1)*(1-lips); hb_=np.array([62,47,38.]); gr=cv2.GaussianBlur(np.random.default_rng(3).normal(size=(S,S)).astype('f4'),(0,0),sigmaX=.9,sigmaY=3.2); gr/=gr.std(); beard=hb_*(1+.22*gr[...,None])
        fc=s3_*np.clip(lsy,.35,1.35)**.9; fc=fc*np.clip(1+(skc/tone-1)*(.8 if n=='bach' else .35),.7,1.35)
        if n=='baror': fc=fc*(1-ms[...,None]*.86)+beard*ms[...,None]*.86
        wf=wf*(1-.75*lips); by=LP(P)[[105,334,66,296],1].mean(); bb=np.clip(1-abs(pos[...,1]-by)/.20,0,1); bb=bb*bb*(3-2*bb); wf=wf*(1-bb*np.clip((az-24)/14,0,1)); wf=cv2.GaussianBlur(wf.astype('f4'),(0,0),7)*(knd==0); out=out*(1-wf[...,None])+fc*wf[...,None]
    sk3=np.median(out[sk_],0)
    # past the edges of each patch
    miss=~hit; dt,lb=cv2.distanceTransformWithLabels(miss.astype('u1'),cv2.DIST_L2,5,labelType=cv2.DIST_LABEL_PIXEL); ys,xs=np.where(hit); idx=np.zeros(lb.max()+1,int); idx[lb[ys,xs]]=np.arange(len(ys)); q=idx[lb]; out=np.where(miss[...,None],out[ys[q],xs[q]],out); yy0=int(.03*S); out[:int(.018*S),int(.98*S):]=[26,17,15]
    out=np.clip(out,0,255).astype('u1'); Image.fromarray(out).save(f'ph/{n}_tex.png')
    key=np.unique(np.c_[TT.reshape(-1),np.round(UV.reshape(-1,2)*1e6).astype(np.int64)],axis=0,return_index=True,return_inverse=True); fi,inv=key[1],key[2].reshape(-1); vi=TT.reshape(-1)[fi]
    np.savez(f'ph/{n}_head.npz',vi=vi,ns=n1,O=O,sk=sk3,H=cv2.resize(np.clip(H_*(1-KP*1.2),0,1)*(knd==0)*hit,(1024,1024),interpolation=cv2.INTER_AREA),p=XX[vi],n=N[vi],uv=UV.reshape(-1,2)[fi],w=WW[vi],i=inv.reshape(-1,3),hv=HV[vi],P=P,cov=(A_*255).astype('u1')); return n
def shot(n,views,px=620):
    q=np.load(f'ph/{n}_head.npz'); T_=np.asarray(Image.open(f'ph/{n}_tex.png')).astype('f4'); d=pickle.load(open(f'ph/{n}_al.pkl','rb')); out=[]; Rq,k,t=d['pose']; L=d['L']; S0=np.ptp(L[:,1]); f=px*.52/S0; c=np.array([L[:,0].mean(),L[:,1].mean()-.16*S0]); X=q['p']; O=np.array([0,LP(d['P'])[[33,263],1].mean()+.1,.42])
    a=cv2.resize(d['im'],None,fx=f,fy=f,interpolation=cv2.INTER_AREA if f<1 else cv2.INTER_CUBIC); cx,cy=(c*f).astype(int); a=np.pad(a,((px,px),(px,px),(0,0)),mode='edge')[cy+px-px//2:cy+px+px//2,cx+px-px//2:cx+px+px//2]; out.append(a)
    for v in views:
        A=2
        if v=='photo': xy,z=proj(X,d['pose']); xy=((xy-c)*f+px/2)*A; NR=q['n']@Rq.T
        else:
            yaw,pit=np.radians(v); R=cv2.Rodrigues(np.array([pit,0,0.]))[0]@cv2.Rodrigues(np.array([0,yaw,0.]))[0]; Y=(X-O)@R.T; xy=np.c_[Y[:,0],-Y[:,1]]*k*f*A+px/2*A; z=Y[:,2]*k; NR=q['n']@R.T
        tid,bc,_=raster(xy,z,q['i'],px*A,px*A); m=tid>=0; T3=q['i'][tid[m]]; b=bc[m][...,None]; uv=(q['uv'][T3]*b).sum(1); g=np.full((px*A,px*A,3),(150.,148,145)); p=np.c_[uv[:,0],1-uv[:,1]]*S-.5; pd=(-len(p))%1000; pp=np.pad(p,((0,pd),(0,0))).astype('f4').reshape(-1,1000,2); cc=cv2.remap(T_,pp[...,0],pp[...,1],cv2.INTER_LINEAR).reshape(-1,3)[:len(p)]; g[m]=cc; out.append(cv2.resize(g.astype('f4'),(px,px),interpolation=cv2.INTER_AREA).astype('u1'))
    return np.hstack(out)
if __name__=='__main__':
    import time
    for n in sys.argv[1:]:
        t0=time.time(); head(n); t1=time.time(); near=pickle.load(open(f'ph/{n}_al.pkl','rb'))['near']; s_=1 if near>0 else -1; Image.fromarray(shot(n,['photo',(0,0),(-s_*75,5),(s_*40,5)],520)).save(f'ph/{n}_b.png'); print(n,'baked',round(t1-t0),'drawn',round(time.time()-t1),flush=True)
