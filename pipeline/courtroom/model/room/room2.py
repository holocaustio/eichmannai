import sys,os,json; sys.path.insert(0,'/work/courtroom/real')
import parts; from parts import *
bpy.ops.wm.read_factory_settings(use_empty=True); sc=parts.sc=bpy.context.scene; OD=os.environ.get('OUT',S+'out/'); os.makedirs(OD,exist_ok=True)
for n,k in dict(wood=.6,dark=.9,oak=.6,beech=.4,carpet=1.,panel=.8,white=.4,hallfloor=.5,plaster=.5,brick=1.,hide=.8,seatcloth=.8).items(): mat(n,tex=n,nstr=k)
mat('paper',tex='paper',rough=.88); mat('emblem',tex='emblem',nstr=1.)
mat('black',(.013,.013,.014),rough=.48); mat('lamp',(1,1,1),emit=((1,.93,.82),6)); mat('frame',(.74,.675,.59),rough=.42); mat('door',(.33,.25,.18),rough=.6)
mat('steel',(.62,.62,.61),rough=.22,metal=1); mat('grey',(.22,.235,.245),rough=.42,metal=.35); mat('mike',(.028,.034,.046),rough=.34,metal=.3); mat('mesh',(.33,.33,.32),rough=.45,metal=.9)
mat('book1',(.052,.058,.072),rough=.62); mat('book2',(.135,.058,.045),rough=.62); mat('folder',(.27,.36,.40),rough=.8); mat('buff',(.50,.42,.29),rough=.8); mat('glass',(.85,.93,.92),rough=.03,alpha=.10); mat('frost',(.80,.83,.79),rough=.75,alpha=.80)
def plain(name,V,F,m,g,smooth=False):
    a=proxy(name,V,F,m,g); b=a.copy(); b.data=a.data.copy(); sc.collection.objects.link(b); D[g].append(b)
    if smooth:
        for o in(a,b): o.data.polygons.foreach_set('use_smooth',np.ones(len(F),bool))
    return a
def swept(P,prof,m,g):                                                # a rail: the outline prof [(out,up)] drawn along the plan line P
    P=np.array(P,float); T=np.gradient(P,axis=0); T/=np.linalg.norm(T,axis=1)[:,None]; N=np.stack([-T[:,1],T[:,0]],1); L=np.concatenate([[0],np.cumsum(np.linalg.norm(np.diff(P,axis=0),axis=1))]); k=len(prof); s=SIZE[m]
    e=np.concatenate([[0],np.cumsum([math.dist(prof[i],prof[(i+1)%k]) for i in range(k)])]); V=[(p[0]+n[0]*o,y,p[1]+n[1]*o) for p,n in zip(P,N) for o,y in prof]; F=[];uv=[]
    for i in range(len(P)-1):
        for j in range(k): F.append([i*k+j,(i+1)*k+j,(i+1)*k+(j+1)%k,i*k+(j+1)%k]); uv+=[(L[i]/s,e[j]/s),(L[i+1]/s,e[j]/s),(L[i+1]/s,e[j+1]/s),(L[i]/s,e[j+1]/s)]
    F+=[list(range(k)),[(len(P)-1)*k+j for j in range(k)][::-1]]; uv+=[(0,0)]*2*k; o=raw('sw',V,F,m,uv,None,True); bm=bmesh.new(); bm.from_mesh(o.data); bmesh.ops.recalc_face_normals(bm,faces=bm.faces); bm.to_mesh(o.data); bm.free(); D[g].append(o); return o
def rounded(o0,o1,y0,y1,r):
    c=[(o0+r,y0+r,math.pi),(o1-r,y0+r,1.5*math.pi),(o1-r,y1-r,0),(o0+r,y1-r,.5*math.pi)]; return [(x+r*math.cos(a+t),y+r*math.sin(a+t)) for x,y,a in c for t in(0,math.pi/6,math.pi/3,math.pi/2)]
def planks(P,y0,y1,m,g,w=.092,depth=.007,ch=.006,side=1):              # upright boards along a curve
    P=np.array(P,float); L=np.concatenate([[0],np.cumsum(np.linalg.norm(np.diff(P,axis=0),axis=1))]); n=int(L[-1]/w); at=lambda l:np.array([np.interp(l,L,P[:,0]),np.interp(l,L,P[:,1])]); V=[];F=[];uv=[];col=[]; s=SIZE[m]
    for i in range(n):
        a,b=at(L[-1]*i/n),at(L[-1]*(i+1)/n); d=(b-a); ln=np.linalg.norm(d); d/=ln; nn=np.array([-d[1],d[0]])*side; t=tone(m); of=rng.uniform(0,1,2); k=len(V); dp=depth+rng.uniform(-.001,.001)
        for q in(a,a+d*ch+nn*dp,b-d*ch+nn*dp,b): V+=[(q[0],y0,q[1]),(q[0],y1,q[1])]
        for j in range(3):
            f=[k+2*j,k+2*j+2,k+2*j+3,k+2*j+1]; f=f if side<0 else f[::-1]; F.append(f); tt=np.array(t)*(1 if j==1 else .55); tt[3]=1
            for v in f: q=v-k; uv.append((V[v][1]/s+of[0],(q//2)*ln/3/s+of[1])); col.append(tt)
    o=raw('pl',V,F,m,uv,col); D[g].append(o); return o
# ------------------------------------------------------------- stage shell, measured from two 1961 photographs (survey.py)
BZ=-5.4; CY=5.9; BW=4.9; HY=-.78
def arc(x,zc,ze,hw): r=((zc-ze)**2+hw**2)/(2*(zc-ze)); return zc-r+math.sqrt(r*r-x*x)
IN=lambda x:arc(x,3.62,1.9,7.5); OUT=lambda x:arc(x,4.75,2.95,8.6)
WX=lambda z:BW+(z-BZ)*(8.8-BW)/(3.2-BZ)
XE=8.04; H=math.pi/2
poly([(-BW,BZ),(BW,BZ)]+[(x,IN(x)) for x in np.linspace(XE,-XE,40)],0,'carpet','stage')
boards((-BW,BZ),(BW,BZ),0,CY+.6,'stage'); boards((-8.8,3.2),(-BW,BZ),HY-.2,CY+.9,'stage'); boards((BW,BZ),(8.8,3.2),HY-.2,CY+.9,'stage')
plain('c',[(-BW-.1,CY-.1,BZ-.05),(BW+.1,CY-.1,BZ-.05),(8.9,CY+.9,3.2),(-8.9,CY+.9,3.2)],[[0,1,2,3]],'plaster','stage')
# ------------------------------------------------------------- middle tier, parapet, steps
M=.50; PZ=-1.05
poly([(-BW,BZ),(BW,BZ),(WX(PZ),PZ),(-WX(PZ),PZ)],M,'carpet','stage')
def parapet(x0,x1): box(x0,x1,.07,.545,PZ-.03,PZ+.05,'white'); box(x0,x1,0,.07,PZ-.03,PZ+.035,'black'); box(x0-.01,x1+.01,.545,.585,PZ-.05,PZ+.07,'dark')
parapet(-6.88,-.62); parapet(.62,6.88)
for i in range(3): box(-.6,.6,M/3*i,M/3*(i+1),PZ,PZ+1.0-.33*i,'carpet')
box(-.64,-.60,0,.545,PZ,PZ+.36,'white'); box(.60,.64,0,.545,PZ,PZ+.36,'white')
for s in(-1,1):                                                      # dark skirting where the boards meet the floor
    seg((s*WX(PZ),PZ),(s*(BW-.0),BZ),.03,M,M+.085,'black','props'); seg((s*WX(PZ),PZ),(s*WX(1.9),1.9),.03,0,.085,'black','props')
# ------------------------------------------------------------- the bench
D0=1.08; JZ=-2.87; DS=.74
box(-2.84,2.84,M,D0,BZ,JZ-.02,'carpet',skip='db')
for s in(-1,1): c,d=sorted((s*2.84,s*4.83)); box(c,d,M,DS,BZ,-3.96,'carpet',skip='db')
box(-2.84,2.84,M,.56,JZ-.02,JZ+.03,'black'); box(-2.84,2.84,.56,.80,JZ-.02,JZ+.05,'white'); box(-2.84,2.84,.80,1.77,JZ-.06,JZ+.06,'wood',sheets=.71,grain=1); box(-2.845,2.845,1.77,1.80,JZ-.06,JZ+.065,'wood',grain=0,t=1.12)
box(-2.80,2.80,1.80,1.87,JZ-.06,JZ,'black'); box(-2.88,2.88,1.87,1.98,JZ-.74,JZ+.10,'wood',detail=False)
box(-2.88,2.88,1.955,1.98,JZ-.74,JZ+.10,'wood',detail=True,g='stage',skip='lrdtbf') if False else None
for i in range(3): a=-2.88+1.92*i; slab((a+(.0008 if i else 0),1.87,JZ-.74),(1.92-(.0016 if i<2 else .0008),0,0),(0,.11,0),(0,0,.84),'wood',.005,2,0,1.02+.03*(i%2),'stage')
box(-2.84,-2.76,D0,1.87,JZ-.70,JZ-.06,'wood',grain=1); box(2.76,2.84,D0,1.87,JZ-.70,JZ-.06,'wood',grain=1)
for s in(-1,1):                                                     # the lower desks at either end, whose clerks sat turned to the bench
    a,b=sorted((s*2.88,s*4.83)); box(a,b,M,DS+.02,-3.98,-3.90,'white'); box(a,b,DS+.02,1.50,-4.01,-3.92,'wood',sheets=.65,grain=1); box(a,b,1.50,1.56,-4.05,-3.88,'wood')
    c,d=sorted((s*2.88,s*3.78)); box(c,d,1.48,1.53,-5.02,-4.01,'oak'); c,d=sorted((s*3.70,s*3.74)); box(c,d,DS,1.48,-5.0,-4.05,'wood',grain=1)
# ------------------------------------------------------------- interpreters' and stenographers' desks: closed to the hall and to the middle of the floor
for s in(-1,1):
    x0,x1=sorted((s*1.53,s*3.04)); box(x0,x1,M,1.39,-1.46,-1.38,'wood',sheets=.755,grain=1); box(x0-.004,x1+.004,1.39,1.43,-1.49,-1.35,'wood')
    c,d=sorted((s*1.53,s*1.61)); box(c,d,M,1.39,-2.80,-1.46,'wood',sheets=.67,grain=1); c,d=sorted((s*1.50,s*1.64)); box(c,d,1.39,1.43,-2.80,-1.35,'wood')
    a,b=sorted((s*1.61,s*2.06)); box(a,b,1.25,1.30,-2.78,-1.46,'oak')
# ------------------------------------------------------------- counsel tables: the defence against the booth, the prosecution turned towards the witness
TZ0,TZ1=.68,1.36
def table(o,ang,L,W):
    c,s=math.cos(ang),math.sin(ang); f=lambda u,v:(o[0]+u*c-v*s,o[1]+u*s+v*c); U=np.array([c,0,s]); N=np.array([-s,0,c]); at=lambda u,y,v:(f(u,v)[0],y,f(u,v)[1])
    seg(f(0,W/2),f(L,W/2),W,.72,.765,'oak',detail=False); seg(f(.06,W/2),f(L-.06,W/2),W-.14,.60,.72,'oak',detail=False)
    for u in(.10,L-.10):
        for v in(.10,W-.10): seg(f(u-.025,v),f(u+.025,v),.05,0,.63,'oak',detail=False)
    S_=lambda u,y,v,du,dy,dv,**k: slab(at(u,y,v),U*du,(0,dy,0),N*dv,'oak',group='stage',**k)
    S_(0,.737,0,L,.028,W,r=.006,t=1.03); S_(.05,.60,.05,L-.10,.137,.022); S_(.05,.60,.05,.022,.137,W-.10,grain=2); S_(L-.072,.60,.05,.022,.137,W-.10,grain=2)
    S_(.05,.713,W-.072,L-.10,.024,.022); S_(.05,.60,W-.072,L-.10,.02,.022); nd=2 if L<2 else 3; w=(L-.10-.05)/nd   # drawers on counsel's side
    for i in range(nd):
        a=.075+w*i; S_(a+.012,.622,W-.075,w-.024,.089,.022,r=.002); S_(.05 if i==0 else a-.012,.60,W-.072,.037 if i==0 else .024,.137,.022,grain=1); slab(at(a+w/2-.055,.700,W-.0535),U*.11,(0,.012,0),N*.004,'black',.0015,1,0,None,'props')
    S_(L-.087,.60,W-.072,.037,.137,.022,grain=1)
    for u in(.05,L-.10):
        for v in(.05,W-.10):
            for y,k in((.0,.036),(.0,0)):
                if not k: continue
                P=at(u,0,v); q=.007; X=U*.05; Z=N*.05; b=[np.array(P)+U*(q if u<1 else .05-q-k+q)+N*(q if v<.3 else 0)]
                lo=np.array(P)+U*(0 if u<1 else .05-k)+N*(0 if v<.3 else .05-k); V=[lo+U*i*k+N*j*k for i,j in((0,0),(1,0),(1,1),(0,1))]+[np.array(P)+(0,.605,0)+X*i+Z*j for i,j in((0,0),(1,0),(1,1),(0,1))]
                F=[[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7],[0,3,2,1]]; o_=raw('leg',[tuple(x) for x in V],F,'oak',[(x,y_) for f_ in F for x,y_ in((0,0),(0,.04),(.5,.04),(.5,0))],tone('oak'))
                bm=bmesh.new(); bm.from_mesh(o_.data); bmesh.ops.recalc_face_normals(bm,faces=bm.faces); bmesh.ops.bevel(bm,geom=[e for e in bm.edges if len(e.link_faces)==2],offset=.003,segments=1,affect='EDGES'); bm.to_mesh(o_.data); bm.free(); o_.data.polygons.foreach_set('use_smooth',np.ones(len(o_.data.polygons),bool)); parts.D['stage'].append(o_)
    return f
T1=table((-3.60,TZ0),0,1.83,TZ1-TZ0); T2=table((-1.75,TZ0),0,1.72,TZ1-TZ0); PA=.145; T3=table((.80,.36),PA,2.62,.70)
box(.10,.52,.752,.78,.72,1.16,'oak','props'); box(.13,.49,.68,.752,.75,.77,'oak','props'); box(.13,.49,.68,.752,1.11,1.13,'oak','props')   # the prosecutor's lectern on its own small table
for x in(.12,.46):
    for z in(.74,1.10): box(x,x+.038,0,.752,z,z+.038,'oak','props',grain=1)
box(.13,.49,.78,1.06,.78,.80,'wood','props',grain=1); box(.13,.15,.78,1.06,.80,1.10,'wood','props',grain=1); box(.47,.49,.78,1.06,.80,1.10,'wood','props',grain=1); slab((.10,1.118,.74),(.42,0,0),(0,.022,0),(0,-.07,.42),'wood',.004,2,0,1.05,'props'); slab((.10,1.046,1.152),(.42,0,0),(0,.034,0),(0,0,.012),'wood',.003,1,0,None,'props')
# ------------------------------------------------------------- the booth: not square. Long side to the hall, tapering towards the court
F0=.42; R=1.03; TOP=2.70
FR,FL,RL,RR=(-3.62,.95),(-6.08,1.12),(-6.28,-.75),(-3.84,-.35); BQ=[FL,FR,RR,RL]
def inset(P,d):
    c=np.mean(P,0); return [tuple(np.array(p)+(c-np.array(p))/np.linalg.norm(c-np.array(p))*d) for p in P]
BI=inset(BQ,.05)
for k in range(4): seg(BI[k],BI[(k+1)%4],.06,0,R,'wood',ext=.03,r=.004)
poly(BI,F0,'carpet','stage')
for k in range(4): seg(BI[k],BI[(k+1)%4],.078,R,R+.05,'frame',ext=.039); seg(BI[k],BI[(k+1)%4],.052,TOP,TOP+.05,'frame',ext=.026)
lerp2=lambda p,q,t:(p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t)
for p in BI: seg((p[0]-.026,p[1]),(p[0]+.026,p[1]),.052,R+.045,TOP,'frame',grain=1)
for p in [lerp2(BI[0],BI[1],t) for t in(1/3,2/3)]+[lerp2(BI[3],BI[2],.5)]: seg((p[0]-.013,p[1]),(p[0]+.013,p[1]),.034,R+.045,TOP,'frame',grain=1)
for t in(1/3,2/3): seg(lerp2(BI[0],BI[1],t),lerp2(BI[3],BI[2],t),.026,TOP+.012,TOP+.046,'frame')
seg(lerp2(BI[0],BI[3],.5),lerp2(BI[1],BI[2],.5),.026,TOP+.012,TOP+.045,'frame')
SH=[lerp2(BI[1],BI[0],.03),lerp2(BI[1],BI[0],.21),lerp2(BI[2],BI[3],.21),lerp2(BI[2],BI[3],.03)]
seg(lerp2(SH[0],SH[1],.5),lerp2(SH[3],SH[2],.5),.44,R-.02,R+.03,'wood',ext=-.03)   # shelf in front of the accused
# ------------------------------------------------------------- witness stand, at the end of the prosecution's table
WQ=[(3.42,-.15),(3.42,.72),(4.72,1.06),(4.72,-.15)]; WI=inset(WQ,.05); WF=.2; WH=1.0
poly(WI,WF,'carpet','stage')
for k in(0,1,3): seg(WI[k],WI[(k+1)%4],.07,0,WH,'wood',ext=.03,r=.004); seg(WI[k],WI[(k+1)%4],.11,WH,WH+.04,'wood',ext=.05,r=.006)
box(3.42,3.80,WH+.04,WH+.13,-.10,.66,'oak',r=.005,grain=2)
# ------------------------------------------------------------- the two curved balustrades and the ramp between
def curve(fn,x0,x1,y0,y1,th,m,g='stage',n=40):
    xs=np.linspace(x0,x1,n); V=[];F=[]
    for x in xs:
        z=fn(x)
        for(dz,y) in((0,y0),(0,y1),(-th,y1),(-th,y0)): V.append((x,y,z+dz))
    for i in range(n-1):
        for k in range(3): a=i*4+k; F.append([a,a+4,a+5,a+1])
    F+=[[0,1,2,3],[(n-1)*4+k for k in(3,2,1,0)]]; return proxy('curve',V,F,m,g)
for fn,x0,x1,y0,y1 in((IN,-XE,XE,HY-.1,.88),(OUT,-7.2,8.66,HY,.30)):
    curve(fn,x0,x1,y0,y1,.07,'dark'); curve(fn,x0,x1,y1,y1+.06,.13,'dark'); xs=np.linspace(x0,x1,160)
    planks([(x,fn(x)-.006) for x in xs],y0,y1,'dark','stage',side=1); planks([(x,fn(x)-.064) for x in xs],y0,y1,'dark','stage',side=-1)
    swept([(x,fn(x)) for x in np.linspace(x0,x1,90)],rounded(-.105,.028,y1,y1+.06,.016),'dark','stage')
def strip(f0,f1,y,m,g):
    V=[];F=[]
    for x in xs2: V+=[(x,y,f0(x)),(x,y,f1(x))]
    for i in range(len(xs2)-1): F.append([2*i,2*i+1,2*i+3,2*i+2])
    return plain('s',V,F,m,g)
xs2=np.linspace(-XE,XE,30); strip(lambda x:IN(x)-.02,lambda x:OUT(x),HY+.22,'hallfloor','hall')
# ------------------------------------------------------------- hall
HX=11.2; HB=25.0; fl=lambda z:HY+max(0,z-7.2)*.125
def wall(p,q,y0,y1,m,g,flip=False): plain('w',[(p[0],y0,p[1]),(q[0],y0,q[1]),(q[0],y1,q[1]),(p[0],y1,p[1])],[[0,1,2,3][::-1] if flip else [0,1,2,3]],m,g)
plain('hf',[(-HX,HY,.8),(HX,HY,.8),(HX,HY,7.2),(-HX,HY,7.2)],[[3,2,1,0]],'hallfloor','hall'); plain('hf2',[(-HX,HY,7.2),(HX,HY,7.2),(HX,fl(HB),HB),(-HX,fl(HB),HB)],[[3,2,1,0]],'hallfloor','hall')
for s in(-1,1):
    f=s>0; boards((s*HX,6.6),(s*8.8,3.2),HY-.2,7.6,'hall',f)
    wall((s*(HX-.5),8.6),(s*(HX-.5),6.6),HY-.2,8,'brick','hall',f); wall((s*(HX-.5),6.6),(s*HX,6.6),HY-.2,8,'brick','hall',f); wall((s*HX,8.6),(s*(HX-.5),8.6),HY-.2,8,'brick','hall',f); wall((s*HX,HB),(s*HX,8.6),HY-.2,8.4,'brick' if s<0 else 'plaster','hall',f)
    for y in(1.0,2.6): a,b=sorted((s*(HX-.5),s*(HX-.53))); box(a,b,y,y+.42,7.3,7.75,'black','hall')
    a,b=sorted((s*HX,s*(HX-.06))); box(a,b,HY+.2,HY+2.5,9.0,10.5,'door','hall')
    a,b=sorted((s*HX,s*(HX-1.7))); box(a,b,3.5,4.45,8.7,15.5,'dark','hall',detail=False); x=s*(HX-1.7); planks([(x,z) for z in np.linspace(8.7,15.5,40)],3.5,4.4,'dark','hall',w=.12,side=1 if s>0 else -1); box(min(a,b),max(a,b),3.5,3.53,8.7,15.5,'dark','hall'); box(x-.05,x+.05,4.4,4.45,8.68,15.52,'dark','hall'); wall((s*HX,8.69),(x,8.69),3.5,4.4,'dark','hall',s<0)
plain('w',[(HX,0,HB),(-HX,0,HB),(-HX,8.6,HB),(HX,8.6,HB)],[[0,1,2,3]],'plaster','hall')
box(-HX,HX,4.0,4.95,19.6,19.75,'dark','hall',detail=False); planks([(x,19.61) for x in np.linspace(-HX,HX,60)],4.0,4.9,'dark','hall',w=.12,side=-1); box(-HX,HX,4.9,4.95,19.56,19.78,'dark','hall')
plain('balc',[(-HX,4.0,19.7),(HX,4.0,19.7),(HX,5.0,HB),(-HX,5.0,HB)],[[0,1,2,3]],'plaster','hall'); plain('balct',[(-HX,4.1,19.7),(HX,4.1,19.7),(HX,5.6,HB),(-HX,5.6,HB)],[[3,2,1,0]],'hallfloor','hall')
V=[];F=[];n=18                                                       # hall ceiling: dark boarded wood, bowed; proscenium edge
for i in range(n): z=2.9+(HB-2.9)*i/(n-1); y=6.75+1.5*math.sin(min(1,(z-2.9)/12)*H); V+=[(-HX-.1,y,z),(HX+.1,y,z)]
plain('hc',V,[[2*i,2*i+1,2*i+3,2*i+2] for i in range(n-1)],'dark','hall',True); plain('pro',[(-HX,CY+.75,2.9),(HX,CY+.75,2.9),(HX,7.0,2.9),(-HX,7.0,2.9)],[[0,1,2,3]],'dark','hall')
lights=[]
for z,xsn in((5.2,(-7,-3.5,0,3.5,7)),(9.5,(-7.5,-2.5,2.5,7.5)),(14,(-7.5,-2.5,2.5,7.5)),(18,(-7.5,-2.5,2.5,7.5))):
    y=6.75+1.5*math.sin(min(1,(z-2.9)/12)*H)-.10
    for x in xsn: lathe((x,y,z),[(.001,.004),(.17,.004)],'lamp',20,(0,-1,0)); lathe((x,y+.02,z),[(.17,.0),(.17,.028),(.205,.028),(.205,0)],'black',24,(0,-1,0)); lights.append((x,y-.05,z))
# ------------------------------------------------------------- hanging light bars
for z,y in((-4.4,4.55),(-3.3,4.75),(-2.0,4.95),(-.4,5.15)):
    for k in range(4):
        x0=-5.2+k*2.65; box(x0,x0+2.58,y,y+.09,z,z+.15,'black','props'); slab((x0+.03,y+.092,z+.03),(2.52,0,0),(0,.006,0),(0,0,.09),'lamp',0,1)
        for x in(x0+.2,x0+2.38): tube([(x,y+.09,z+.075),(x,CY+.5,z+.075)],.008,'steel',seg=6)
# ------------------------------------------------------------- the emblem: a shield of enamelled metal
import cv2
E_=cv2.imread(MT+'emblem_a.png',cv2.IMREAD_UNCHANGED); h_,w_=E_.shape; ct=max(cv2.findContours(E_,cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE)[0],key=len); ct=cv2.approxPolyDP(ct,1.2,True)[:,0]; W_,H_=.88,.88*h_/w_; y0=2.80
P=[(-W_/2+W_*p[0]/w_, y0+H_*(1-p[1]/h_)) for p in ct]; n=len(P); z0,z1=BZ+.02,BZ+.055; V=[(x,y,z1) for x,y in P]+[(x,y,z0) for x,y in P]; uv=[(p[0]/w_,1-p[1]/h_) for p in ct]
o=raw('emblem',V[:n],[list(range(n))],'emblem',uv); (o.data.polygons[0].normal.y>0) and o.data.flip_normals(); G['props'].append(o)
o=raw('rim',V,[[i,(i+1)%n,n+(i+1)%n,n+i] for i in range(n)],'black',[(0,0)]*4*n); bm=bmesh.new(); bm.from_mesh(o.data); bmesh.ops.recalc_face_normals(bm,faces=bm.faces); (lambda f:f.normal.dot(f.calc_center_median()-Vv(B(0,y0+H_/2,z0)))<0)(max(bm.faces,key=lambda f:abs(f.calc_center_median().x))) and bmesh.ops.reverse_faces(bm,faces=bm.faces); bm.to_mesh(o.data); bm.free(); G['props'].append(o)
# ------------------------------------------------------------- microphones: a heavy grey foot, a bent chrome stem, the large microphone and the small one beside it
def smooth_path(P,n=8):
    P=[np.array(p,float) for p in P]; Q=[2*P[0]-P[1]]+P+[2*P[-1]-P[-2]]; out=[]
    for i in range(1,len(Q)-2):
        for t in np.linspace(0,1,n,endpoint=False): a,b,c,d=Q[i-1:i+3]; out.append(tuple(.5*(2*b+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t**3)))
    return out+[tuple(P[-1])]
def mic(x,y,z,dx,dz,h=.36,double=True,cable=None):
    L=math.hypot(dx,dz) or 1; d=np.array([dx/L,0,dz/L]); s=np.array([-d[2],0,d[0]]); o=np.array([x,y,z],float); up=np.array([0,1,0])
    slab(tuple(o-d*.075-s*.036+up*.002),d*.115,(0,.020,0),s*.072,'grey',.008,2); slab(tuple(o-d*.03-s*.022+up*.018),d*.055,(0,.022,0),s*.044,'grey',.009,2)
    b=o+up*.035; st=smooth_path([b,b+up*h*.5,b+up*h*.82+d*.01,b+up*h+d*.055,b+up*(h+.012)+d*.11],7); tube(st,.0052,'steel',seg=8); lathe(tuple(b+up*h*.45),[(.0053,0),(.0085,.001),(.0085,.018),(.0053,.019)],'steel',10)
    e=np.array(st[-1]); a=d*.93+up*.36; a/=np.linalg.norm(a)
    c=e+up*.022-s*.016; lathe(tuple(c-a*.085),[(.004,-.014),(.0065,-.012),(.0065,.0),(.0118,.004),(.0118,.118)],'mike',16,a); lathe(tuple(c+a*.033),[(.0121,0),(.0131,.002),(.0131,.034),(.0105,.040),(.001,.041)],'mesh',16,a); lathe(tuple(c-a*.02),[(.0122,0),(.0146,.0005),(.0146,.013),(.0122,.0135)],'steel',16,a)
    lathe(tuple(c-a*.012-up*.026),[(.004,0),(.004,.016)],'steel',8,up)
    if double:
        a2=d*.97+up*.22; a2/=np.linalg.norm(a2); c2=e-up*.012+s*.026; lathe(tuple(c2-a2*.08),[(.003,-.01),(.0055,-.008),(.0085,.0),(.0088,.10),(.0108,.108)],'grey',14,a2); lathe(tuple(c2+a2*.028),[(.0112,0),(.0155,.006),(.0165,.018),(.0135,.030),(.006,.036),(.001,.037)],'mesh',16,a2); tube([tuple(e-d*.02),tuple(c2-a2*.01)],.0042,'steel',seg=7)
        tube(smooth_path([c2-a2*.09,c2-a2*.14-up*.03,e-d*.09-up*.12+s*.03,b+up*h*.3-d*.03,o-d*.06+up*.02+s*.02],5),.0026,'black',seg=6)
    w=c-a*.098; tube(smooth_path([w,w-a*.05-up*.008,w-a*.075-up*.07,b+up*h*.35-d*.075-s*.02,o-d*.10+up*.012,o-d*.17+up*.004-s*.05]+([cable] if cable else []),6),.0028,'black',seg=6)
JX=(-1.38,0,1.38)
for x in JX: mic(x-.28,1.98,JZ-.12,0,-1,.24)
for z in(-1.78,-2.4): mic(-1.72,1.30,z+.16,-1,0,.24); mic(1.72,1.30,z+.16,1,0,.24)
mic(-1.95,.765,.82,0,1,.34); mic(.40,1.10,.84,0,1,.25); mic(*(lambda p:(p[0],.765,p[1]))(T3(1.7,.14)),0,1,.34); mic(-3.95,R+.03,.52,-1,0,.32); mic(3.60,WH+.13,.30,1,0,.30)
# ------------------------------------------------------------- papers, files and books
def sheet(x,y,z,w=.21,d=.297,h=.004,folder=None,loose=2,a=None):
    a=rng.uniform(-.25,.25) if a is None else a; c,s=math.cos(a),math.sin(a); U=np.array([c,0,s]); N=np.array([-s,0,c]); o=np.array([x,y,z],float)
    if folder: slab(tuple(o-U*(w/2+.012)-N*(d/2+.01)),U*(w+.024),(0,.0025,0),N*(d+.02),folder,.0008,1); o=o+(0,.0025,0)
    slab(tuple(o-U*w/2-N*d/2),U*w,(0,h,0),N*d,'paper',.0004,1,0,1.0,page=(int(rng.integers(0,2)),) if rng.random()<.8 else (-1,)); o=o+(0,h,0)
    for k in range(loose):
        b=a+rng.uniform(-.22,.22); c,s=math.cos(b),math.sin(b); U=np.array([c,0,s]); N=np.array([-s,0,c]); q=o+(rng.uniform(-.03,.03),.0006*k,rng.uniform(-.03,.03)); slab(tuple(q-U*w/2-N*d/2),U*w,(0,.0006,0),N*d,'paper',0,1,0,float(rng.uniform(.93,1.02)),page=(int(rng.integers(0,2)),) if rng.random()<.8 else (-1,))
def book(o,U,Y,N,w,h,d,m):                                           # lies with its spine along U: covers, a rounded spine, the block of pages set back
    o=np.array(o,float);U=np.array(U,float);Y=np.array(Y,float);N=np.array(N,float); slab(tuple(o),U*w,Y*.003,N*d,m,.001,1); slab(tuple(o+Y*(h-.003)),U*w,Y*.003,N*d,m,.001,1); slab(tuple(o+U*.003+Y*.003+N*.004),U*(w-.006),Y*(h-.006),N*(d-.008),'paper',.0005,1,0,.93,page=(-1,)); slab(tuple(o-N*.004),U*w,Y*h,N*.008,m,min(.0035,h*.3),2)
def books(x,y,z,n):
    for k in range(n): w=rng.uniform(.30,.36); h=rng.uniform(.032,.05); a=rng.uniform(-.12,.12); c,s=math.cos(a),math.sin(a); U=np.array([c,0,s]);N=np.array([-s,0,c]); book(np.array([x,y,z])-U*w/2-N*.12,U,(0,1,0),N,w,h,rng.uniform(.22,.245),['book2','buff','book1','book1','buff'][k%5]); y+=h+.0005
def openbook(x,y,z,a=0,w=.20,d=.28,h=.018):
    c,s=math.cos(a),math.sin(a); U=np.array([c,0,s]); N=np.array([-s,0,c]); o=np.array([x,y,z]); slab(tuple(o-U*(w+.008)-N*(d/2+.006)),U*(2*w+.016),(0,.003,0),N*(d+.012),'book1',.001,1)
    for sd,k in((-1,0),(1,1)):
        V=[];F=[];uv=[]; us=np.linspace(0,1,9)
        for u in us: hh=.003+h*(1-u**2.2)*(1-math.exp(-u*14))+.0015; V+=[tuple(o+U*sd*u*w-N*d/2+(0,hh,0)),tuple(o+U*sd*u*w+N*d/2+(0,hh,0))]
        for i in range(8): F.append([2*i,2*i+1,2*i+3,2*i+2]); uv+=[(k*.5+.5*(u if sd>0 else 1-u),v) for u,v in((us[i],1),(us[i],0),(us[i+1],0),(us[i+1],1))]
        n0=len(V); 
        for i in range(9): V+=[tuple(np.array(V[2*i+1])*(1,0,1)+(0,o[1]+.003,0)),tuple(np.array(V[2*i])*(1,0,1)+(0,o[1]+.003,0))]
        for i in range(8): F+= [[2*i+1,n0+2*i,n0+2*i+2,2*i+3],[2*i,2*i+2,n0+2*i+3,n0+2*i+1]]; uv+=[(.02,.02)]*8
        F.append([16,17,n0+16,n0+17]); uv+=[(.02,.02)]*4; ob=raw('ob',V,F,'paper',uv,None,True); bm=bmesh.new(); bm.from_mesh(ob.data); bmesh.ops.recalc_face_normals(bm,faces=bm.faces); (max(bm.faces,key=lambda f:abs(f.normal.z)).normal.z<0) and bmesh.ops.reverse_faces(bm,faces=bm.faces); bm.to_mesh(ob.data); bm.free(); G['props'].append(ob)
for i,x in enumerate(JX): openbook(x+[.02,-.02,.05][i],1.98,JZ-.42,[.05,-.03,.08][i]); sheet(x+.42,1.98,JZ-.36,h=.012,folder='folder' if i!=1 else 'buff'); sheet(x-.50 if i else x-.55,1.98,JZ-.40,h=.006)
books(.76,1.98,JZ-.28,4); books(2.18,1.98,JZ-.30,3); books(2.58,1.98,JZ-.30,4)
for x,h,fo in((-3.22,.004,None),(-2.86,.012,'folder'),(-2.46,.006,None),(-1.52,.03,'folder'),(-1.20,.006,None),(-.76,.018,'buff'),(-.46,.004,None)): sheet(x,.765,1.06+rng.uniform(-.08,.08),h=h,folder=fo,loose=int(rng.integers(1,5)))
for u,h,fo in((.78,.006,None),(1.12,.02,'folder'),(1.46,.004,None),(1.92,.012,'buff'),(2.30,.03,'folder')): p=T3(u,.40+rng.uniform(-.05,.07)); sheet(p[0],.765,p[1],h=h,folder=fo,loose=int(rng.integers(1,5)),a=PA+rng.uniform(-.2,.2))
for z in(-1.72,-1.98,-2.35,-2.6): sheet(-1.83,1.30,z,.297,.21); sheet(1.83,1.30,z,.297,.21,.01,folder='buff')
for s in(-1,1): sheet(s*3.45,1.53,-4.5,.297,.21); sheet(s*3.3,1.53,-4.25,.297,.21,.02,folder='folder')
sheet(3.62,WH+.13,.08,loose=1); sheet(-4.02,R+.03,.14,h=.003,loose=1); sheet(.31,1.098,.95,h=.004,loose=1,a=.02)
u=.10; Ud=np.array([math.cos(PA),0,math.sin(PA)]); Nd=np.array([-math.sin(PA),0,math.cos(PA)])                    # the prosecution's row of binders, the last ones leaning
for k in range(9):
    w=rng.uniform(.045,.075); h=rng.uniform(.27,.315); ln=0 if k<6 else .16+.05*(k-6); p=T3(u,.02); X=Ud*math.cos(ln)-np.array([0,1,0])*math.sin(ln); Y=np.array([0,1,0])*math.cos(ln)+Ud*math.sin(ln); m=['buff','book1','buff','book2','buff','buff','book1','buff','book2'][k]; q=np.array([p[0],.766+w*math.sin(ln),p[1]])
    slab(tuple(q),X*w,Y*h,Nd*.24,m,.004,2,1); slab(tuple(q+X*.004+Y*.004-Nd*.0005+Nd*.24),X*(w-.008),Y*(h-.008),Nd*.0015,'paper',0,1,1,.95,page=(-1,)); slab(tuple(q+X*w*.2+Y*h*.55-Nd*.0012),X*w*.6,Y*h*.26,Nd*.002,'paper',0,1,1,1.,page=(-1,)); u+=w*math.cos(ln)+.004+(.02 if k>=5 else 0)
# a receiver and headphones left on the defence table, as in the colour photograph of 1961
slab((-3.33,.765,.80),(.062,0,.01),(0,.105,0),(-.006,0,.036),'grey',.005,2); q=np.array([-3.14,.778,.83]); tube(smooth_path([q+np.array([.085*math.cos(t),.004+.004*math.sin(t*2),.085*math.sin(t)]) for t in np.linspace(.35,2.8,9)],3),.0035,'black',seg=7)
for t in(.3,2.85): c=q+np.array([.085*math.cos(t),.004,.085*math.sin(t)]); lathe(tuple(c),[(.001,-.012),(.026,-.012),(.030,-.004),(.030,.004),(.024,.012),(.001,.013)],'black',16)
tube(smooth_path([q+(.085,.0,.03),q+(.12,-.008,.09),q+(.02,-.008,.14),q+(-.10,-.008,.10),q+(-.17,-.004,.01)],8),.0024,'black',seg=6)
# ------------------------------------------------------------- glass of the booth
frost=[raw('fr',[(p[0],TOP+.052,p[1]) for p in BI],[[0,1,2,3]],'frost')]; glass=[]
for k in range(4): p,q=BI[k],BI[(k+1)%4]; glass.append(raw('g',[(p[0],R+.05,p[1]),(q[0],R+.05,q[1]),(q[0],TOP,q[1]),(p[0],TOP,p[1])],[[0,1,2,3]],'glass'))
# ------------------------------------------------------------- chairs
def proto(name,fn): k=len(G['props']); fn(); obs=G['props'][k:]; del G['props'][k:]; return join(obs,name)
sq=lambda u,v,k:(u*math.sqrt(1-k*v*v/2),v*math.sqrt(1-k*u*u/2))        # a rectangle with its corners drawn in
def c_counsel():                                                      # the light plywood armchair of the photographs
    def back(u,v):
        a,b=sq(u,v,.62); w=np.interp(b,[-1,-.45,0,.6,1],[.40,.62,.80,.82,.74]); f=a*w; y=.705+.158*b; return (.285*math.sin(f),y,-.262+.285*(1-math.cos(f))-(y-.56)*.24)
    shell(back,15,11,.0115,'beech',.003)
    def seat(u,v):
        a,b=sq(u,v,.45); w=.232-.030*(b<0)*b*b; return (a*w,.447+.014*a*a-.012*(1-b*b)-.030*max(0,b-.45)**2*3.2+.010*max(0,-b-.5),.005+.228*b)
    shell(seat,13,13,.013,'beech',.003)
    for s in(-1,1):
        AP=smooth_path([(s*.198,.660,-.205),(s*.252,.664,-.135),(s*.276,.662,-.02),(s*.268,.656,.085),(s*.240,.650,.165)],6); AP=np.array(AP); n=len(AP)
        def arm(u,v,AP=AP,s=s):
            i=(u+1)/2*(len(AP)-1); j=min(int(i),len(AP)-2); p=AP[j]+(AP[j+1]-AP[j])*(i-j); d=AP[j+1]-AP[j]; d=d/np.linalg.norm(d); nn=np.array([d[2],0,-d[0]]); hw=.031*(1-abs(u)**7)**.5*(.86+.14*u)+.004; return tuple(p+nn*v*hw)
        shell(arm,21,5,.019,'beech',.006)
        tube([(s*.262,0,.232),(s*.258,.22,.203),(s*.254,.44,.170),(s*.252,.655,.128)],[.0125,.0165,.0185,.015],'beech',seg=10); tube([(s*.212,0,-.318),(s*.200,.24,-.268),(s*.188,.46,-.232),(s*.180,.640,-.236)],[.012,.0165,.0175,.012],'beech',seg=10)
        a=np.array([s*.250,.395,.176]); b=np.array([s*.194,.345,-.252]); d=b-a; sd=np.array([-d[2],0,d[0]]); sd=sd/np.linalg.norm(sd)*.018; slab(tuple(a-sd/2),d,(0,.046,0),sd,'beech',.004,1)
    slab((-.245,.385,.165),(.49,0,0),(0,.045,0),(0,0,.018),'beech',.004,1); slab((-.19,.36,-.25),(.38,0,0),(0,.042,0),(0,0,.018),'beech',.004,1)
def c_judge():                                                        # the tall leather chairs of the bench, wider at the top
    def back(u,v,o=0): y=.95+.47*v; w=.262+.062*(v+1)/2; return (u*w,y,-.255-(y-.48)*.14-.014*(1-u*u)*(1-v**4)+o)
    shell(back,13,15,.062,'hide',.012)
    for o in(.031,-.031):
        rim=[back(u,-1,o) for u in np.linspace(-1,1,8)]+[back(1,v,o) for v in np.linspace(-1,1,10)[1:]]+[back(u,1,o) for u in np.linspace(1,-1,8)[1:]]+[back(-1,v,o) for v in np.linspace(1,-1,10)[1:]]; tube([(x*.992,y,z) for x,y,z in rim],.0042,'hide',seg=6,caps=False,t=.9)
    slab((-.275,.405,-.235),(.55,0,0),(0,.12,0),(0,0,.52),'hide',.038,4); slab((-.265,.36,-.22),(.53,0,0),(0,.05,0),(0,0,.48),'beech',.005,1)
    for s in(-1,1):
        slab((s*.318-.034,.688,-.285),(.068,0,0),(0,.024,0),(0,.012,.53),'beech',.007,2,2); slab((s*.318-.016,0,.185),(.032,0,0),(0,.695,0),(0,0,.044),'beech',.006,1,1); slab((s*.318-.016,0,-.27),(.032,0,0),(0,.695,0),(0,0,.044),'beech',.006,1,1); slab((s*.318-.012,.36,-.24),(.024,0,0),(0,.055,0),(0,0,.44),'beech',.004,1,2)
def c_seat():
    slab((-.245,.395,-.20),(.49,0,0),(0,.075,0),(0,0,.46),'seatcloth',.028,2); a=math.atan(.2); slab((-.245,.455,-.205),(.49,0,0),(0,.45,-.09),(0,.011,.055),'seatcloth',.022,2); slab((-.25,.40,-.222),(.50,0,0),(0,.52,-.104),(0,.002,.012),'beech',.003,1)
    for x in(-.268,.268): slab((x-.012,0,-.16),(.024,0,0),(0,.625,0),(0,0,.26),'black',.004,1); slab((x-.024,.625,-.24),(.048,0,0),(0,.026,0),(0,0,.46),'beech',.008,2,2)
P={'chair_counsel':proto('chair_counsel',c_counsel),'chair_judge':proto('chair_judge',c_judge),'seat':proto('seat',c_seat)}
def put(kind,x,y,z,ry,name): o=bpy.data.objects.new(name,P[kind].data); sc.collection.objects.link(o); o.location=B(x,y,z); o.rotation_euler=(0,0,ry); return o
CH=[put('chair_judge',x,D0,-4.02,0,f'cj{i}') for i,x in enumerate(JX)]
CH+=[put('chair_counsel',x,0,1.80,math.pi,f'cc{i}') for i,x in enumerate((-3.15,-2.4,-1.55,-.75))]
CH+=[put('chair_counsel',T3(u,1.14)[0],0,T3(u,1.14)[1],math.pi-PA,f'cc{i+4}') for i,u in enumerate((.42,1.05,1.68,2.31))]
CH+=[put('chair_counsel',s*2.48,M,z,-s*H,f'cd{i}') for i,(s,z) in enumerate(((-1,-1.80),(-1,-2.42),(1,-1.80),(1,-2.42)))]
CH+=[put('chair_counsel',s*4.2,DS,-4.5,-s*H,f'cw{i}') for i,s in enumerate((-1,1))]
CH+=[put('chair_counsel',x,y,z,r,f'cg{i}') for i,(x,y,z,r) in enumerate(((-5.55,F0,-.22,H),(-5.5,F0,.62,H),(-4.55,F0,.25,H),(-3.35,0,-.62,.3),(4.25,WF,.30,-H),(5.75,0,-.2,-.75)))]
occ=[]                                                               # seats of the hall: plain boxes stand in for them while the light is baked
for r in range(16):
    z=7.6+r*.98
    for a,b in((-9.6,-4.7),(-3.6,3.6),(4.7,9.6)):
        for y0,y1,z0,z1 in((.36,.47,z-.25,z+.2),(.4,.9,z+.2,z+.28)): k=len(G['hall']); box(a,b,fl(z)+y0,fl(z)+y1,z0,z1,'seatcloth','hall',detail=False); occ.append(G['hall'].pop())
stage=join(G['stage'],'stage_plain',False); hall=join(G['hall'],'hall_plain',False); props=join(G['props'],'props'); gl=join(glass,'booth_glass',False); show={g:join(D[g],g) for g in('stage','hall')}
print({o.name:len(o.data.polygons) for o in(stage,hall,props,*show.values(),*P.values())})
for o in[*P.values(),*show.values()]: o.hide_render=True
for k in P: P[k].location=(0,60,0)
# ------------------------------------------------------------- light
def area(x,y,z,sx,sy,pw,rot,col=(1,.94,.85)): l=bpy.data.lights.new('a','AREA'); l.shape='RECTANGLE'; l.size=sx; l.size_y=sy; l.energy=pw; l.color=col; o=bpy.data.objects.new('a',l); sc.collection.objects.link(o); o.location=B(x,y,z); o.rotation_euler=rot; return o
for z,y in((-4.4,4.55),(-3.3,4.75),(-2.0,4.95),(-.4,5.15)): area(0,y+.13,z+.075,10.4,.1,95,(math.pi,0,0)); area(0,y-.02,z+.075,10.4,.1,70,(0,0,0))
def spot(x,y,z,tx,ty,tz,pw,ang,blend=.6,rad=.12,col=(1,.92,.80)): l=bpy.data.lights.new('s','SPOT'); l.energy=pw; l.spot_size=ang; l.spot_blend=blend; l.shadow_soft_size=rad; l.color=col; o=bpy.data.objects.new('s',l); sc.collection.objects.link(o); o.location=B(x,y,z); o.rotation_euler=(Vv(B(tx,ty,tz))-Vv(B(x,y,z))).to_track_quat('-Z','Y').to_euler(); return o
for k in range(5): x=-4+2*k; spot(x,5.6,BZ+.65,x,0,BZ+.05,130,1.5,.7,.05)       # the scalloped wash on the back wall
for x,y,z in lights: spot(x,y,z,x,0,z,120 if z<6 else 85,2.2,1,.18)
KEY=[spot(x,6.5,6.2,tx,.8,-1.2,900,1.15,.8,.1) for x,tx in((-5.2,-1.5),(5.2,1.5))]
w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[1].default_value=0
sc.render.engine='CYCLES'; sc.cycles.device='CPU'; sc.cycles.max_bounces=8; sc.cycles.diffuse_bounces=7; sc.cycles.use_adaptive_sampling=True
gl.hide_render=True; frost[0].hide_render=True; frost[0].name='booth_roof'; frost[0].data.name='booth_roof'
# ------------------------------------------------------------- a place on the light map for every plain surface, then for the joinery in front of it
for o in(stage,hall):
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active=o; lm=o.data.uv_layers.new(name='LM'); o.data.uv_layers.active=lm
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=math.radians(50),island_margin=.0025,area_weight=0); bpy.ops.uv.pack_islands(margin=.003,rotate=True); bpy.ops.object.mode_set(mode='OBJECT')
for o in(stage,hall):                                                 # where on the maps there is a surface at all: lmout.py needs it to tell shade from nothing
    uv=np.empty(len(o.data.loops)*2,'f4'); o.data.uv_layers['LM'].data.foreach_get('uv',uv); np.savez_compressed(OD+f'uv_{o.name[:-6]}.npz',uv=uv.reshape(-1,2),n=np.array([len(p.loop_indices) for p in o.data.polygons]),mat=np.array([p.material_index for p in o.data.polygons]))
if os.environ.get('SAVE'): bpy.ops.wm.save_as_mainfile(filepath=OD+'room.blend')
def bake(o,tag,filt,RES,SP,only_key=False):
    im=bpy.data.images.new(tag,RES,RES,float_buffer=True)
    for s in o.material_slots:
        t=s.material.node_tree; n=t.nodes.new('ShaderNodeTexImage'); n.image=im; n.name='BAKE'; t.nodes.active=n; u=t.nodes.new('ShaderNodeUVMap'); u.uv_map='LM'; t.links.new(u.outputs[0],n.inputs[0]); n.select=True
        for q in t.nodes:                                            # colour textures keep using the first UV set
            if q.type=='TEX_IMAGE' and q.name!='BAKE' and not q.inputs[0].is_linked: v=t.nodes.new('ShaderNodeUVMap'); v.uv_map='UVMap'; t.links.new(v.outputs[0],q.inputs[0])
    for l in bpy.data.objects:
        if l.type=='LIGHT': l.hide_render=only_key and l not in KEY
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active=o; sc.cycles.samples=SP if not only_key else 32; sc.render.bake.margin=6; sc.render.bake.use_pass_color=False; bpy.ops.object.bake(type='DIFFUSE',pass_filter=filt,margin=6)
    a=np.empty(RES*RES*4,'f4'); im.pixels.foreach_get(a); a=a.reshape(RES,RES,4)[::-1].copy()
    for s in o.material_slots: t=s.material.node_tree; [t.nodes.remove(n) for n in list(t.nodes) if n.name.startswith('BAKE')]
    return a
if os.environ.get('EXPORT'):
    for a,b in((show['stage'],stage),(show['hall'],hall)): take_light(a,b); a.data.uv_layers.active=a.data.uv_layers['UVMap']; a.data.uv_layers['UVMap'].active_render=True
    vis=[*show.values(),props,gl,frost[0],*P.values(),*CH]; bpy.ops.object.select_all(action='DESELECT'); names={}
    for o in vis: o.hide_render=False; o.select_set(True)
    for k in P: P[k].location=(0,0,0)
    bpy.ops.export_scene.gltf(filepath=OD+'room_raw.glb',export_format='GLB',export_yup=True,export_apply=False,use_selection=True,export_image_format='AUTO',export_vertex_color='ACTIVE',export_active_vertex_color_when_no_material=True)
    for k in P: P[k].location=(0,60,0)
    for o in[*show.values(),*P.values()]: o.hide_render=True
if os.environ.get('BAKE'):
    RES=int(os.environ.get('RES','2048')); SP=int(os.environ.get('SP','96'))
    for o in(stage,hall):
        n=o.name[:-6]
        if n not in os.environ.get('ONLY','stage,hall'): continue
        full=bake(o,'f',{'DIRECT','INDIRECT'},RES,SP); key=bake(o,'k',{'DIRECT'},RES,SP,True); np.savez_compressed(OD+f'lm_{n}.npz',full=full[...,:3].astype('f2'),key=key[...,:3].astype('f2')); print('baked',n,full[...,:3].mean(),key[...,:3].mean())
