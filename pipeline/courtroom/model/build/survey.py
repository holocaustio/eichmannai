import numpy as np,sys
USEC=len(sys.argv)>1
from scipy.optimize import least_squares
# variables: name -> (prior, sigma)
V=dict(M=(.45,.04),ph=(.72,.10),pz=(-.7,1.2),pl=(-.8,1),pr=(.8,1),
 bx0=(-7,2),bx1=(-4,1.5),bz0=(-.5,1.5),bz1=(1.2,1.5),R=(1.05,.15),TOP=(2.75,.4),
 bx1b=(-4,1.5),bz1b=(1.2,1.5),bx0b=(-7,2),bz0b=(-.5,1.5),T2=(2.75,.4),T3=(2.75,.4),T4=(2.75,.4),
 lx0=(-3.3,1.5),lx1=(-1.5,1.5),lz0=(-2.7,1.5),lz1=(-1.6,1.5),dh=(1.45,.15), rx0=(1.5,1.5),rx1=(3.3,1.5),rz0=(-2.7,1.5),rz1=(-1.6,1.5),
 jx0=(-3.2,1),jx1=(3.2,1),jz=(-3.5,1),jh=(1.85,.15),sh=(.82,.15),
 tx0=(-3.5,1.5),tx1=(-.5,1.5),tz0=(1.2,1.5),tz1=(2.0,1.5),th=(.755,.01),
 wx0=(4.1,2),wx1=(5.5,2),wz0=(.1,1.5),wz1=(1.7,1.5),wh=(1.05,.2),BZ=(-6,1),ey=(3.72,.4),ew=(.40,.05),
 cx1=(4.0,1.5),ch=(1.5,.2),cz=(-3.9,1))
K=list(V); ix={k:i for i,k in enumerate(K)}; nv=len(K)
A=[('bx1','R','bz1',514,395),('bx0','R','bz1b',40,455),('bx1','TOP','bz1',502,122),('bx0','T2','bz1b',28,155),
 ('tx0','th','tz0',524,433),('tx0','th','tz1',562,464),('tx1','th','tz1',1085,416),('tx1','th','tz0',1040,389),
 ('lx1','dh','lz1',705,250),('lx1','M','lz1',705,372),('rx0','dh','rz1',1085,222),('rx0','dh','rz0',1003,198),('rx1','dh','rz1',1250,215),
 ('rx0','M','rz1',1085,345),('jx1','jh','jz',1140,124),('jx1',None,'jz',1140,215),('cx1','ch','cz',1267,148),
 ('pl','ph','pz',843,367),('pr','ph','pz',984,352),('pl','M','pz',843,397),
 ('wx0','wh','wz1',1387,316),('wx1','wh','wz1',1628,318),(-1,'ey','BZ',669,3),(1,'ey','BZ',765,2)]
Bp=[('bx1','R','bz1',186,512),('bx1b','R','bz0',380,465),('bx1','TOP','bz1',160,205),('bx1b','T3','bz0',365,172),('bx1b',0,'bz0',395,634),
 ('lx1','dh','lz1',775,445),('lx0','dh','lz1',606,390),('lx1','dh','lz0',972,400),('lx1','M','lz1',778,612),
 ('rx0','dh','rz1',1240,617),('rx0','dh','rz0',1440,545),('rx1','dh','rz1',1540,715),('rx0','M','rz1',1236,800),('rx1','M','rz1',1520,925),
 ('jx0','jh','jz',828,262),(-1,'ey','BZ',1458,118),
 ('pl','ph','pz',864,668),('pr','ph','pz',1023,742),('pl','M','pz',858,690),('pr',0,'pz',1025,860),('pl',0,'pz',800,752)]
C=[('bx1','R','bz1',990,908),('bx1','TOP','bz1',978,130),('bx0','R','bz1b',350,822),('bx0','T2','bz1b',358,290),('bx1b','R','bz0',1145,800),('bx1b','T3','bz0',1133,305),('bx0b','T4','bz0b',738,410),('bx0b','R','bz0b',741,742)] if USEC else []
# points on lines along x (unknown x): y,z and image line
LA=[('sh','jz',(705,296),(1000,279)),('M','jz',(705,322),(1000,306)),('ph','pz',(518,389),(843,367)),('ph','pz',(984,352),(1385,322)),('jh','jz',(508,146),(1140,124))]
LB=[('sh','jz',(972,504),(1240,600)),('M','jz',(972,552),(1235,650)),('ph','pz',(476,496),(864,668)),('ph','pz',(1023,742),(1525,940)),(0,'pz',(490,597),(800,752)),('jh','jz',(828,262),(1573,420))]
def proj(c,P):
    x,y,z,yaw,pit,rol,f,u0,v0=c; d=P-np.array([x,y,z]); cy,sy=np.cos(yaw),np.sin(yaw); r=np.array([cy,0,sy]); fw=np.array([sy*np.cos(pit),-np.sin(pit),-cy*np.cos(pit)]); up=np.cross(r,fw); cr,sr=np.cos(rol),np.sin(rol); r2=cr*r+sr*up; u2=-sr*r+cr*up
    w=np.maximum(d@fw,.05); return np.stack([u0+f*1000*(d@r2)/w,v0-f*1000*(d@u2)/w],-1)
def val(v,k):
    if k is None: return None
    return v[ix[k]] if isinstance(k,str) else k
def res(q,full=False):
    v=q[:nv]; ca,cb,cc=q[nv:nv+9],q[nv+9:nv+18],q[nv+18:nv+27]; r=[]; names=[]
    for tag,L,c in(('A',A,ca),('B',Bp,cb),('C',C,cc)):
        for X,Y,Z,u,w in L:
            if Y is None: continue
            x=X*v[ix['ew']] if X in(1,-1) and Y=='ey' else val(v,X); p=proj(c,np.array([[x,val(v,Y),val(v,Z)]]))[0]; r+=[(p[0]-u)/5,(p[1]-w)/5]; names.append((tag,X,Y,Z,p[0]-u,p[1]-w))
    for L,c in((LA,ca),(LB,cb)):
        for Y,Z,a,b in L:
            p=proj(c,np.array([[-3.,val(v,Y),val(v,Z)],[3.,val(v,Y),val(v,Z)]])); d=p[1]-p[0]; n=np.array([-d[1],d[0]])/np.hypot(*d); r+=[(np.array(a)-p[0])@n/5,(np.array(b)-p[0])@n/5]
    pr=[(v[i]-V[k][0])/V[k][1] for k,i in ix.items()]; pr+=[(ca[7]-900)/60,(ca[8]-530)/60,(cb[7]-786)/60,(cb[8]-660)/60,ca[5]/.02,cb[5]/.02,cc[5]/.03,(cc[7]-882)/40,(cc[8]-588)/40,(cc[6]-1.1)/.4]+[(v[ix[a]]-v[ix[b]])/.6 for a,b in(('bx1b','bx1'),('bz1b','bz1'),('bx0b','bx0'),('bz0b','bz0'))]
    if full: return names
    return np.r_[np.array(r),np.array(pr)*.7]
v0=[V[k][0] for k in K]
a=[1,6,13,-.1,.3,0,1.9,900,530]; b=[5,6,6,-.8,.5,0,1.8,786,660]; c=[-2.5,1.7,4,-.6,0,0,1.1,882,588]
s=least_squares(res,np.r_[v0,a,b,c],loss='soft_l1',x_scale='jac',max_nfev=400); q=s.x; print('cost',round(s.cost,1),s.nfev); print({k:round(q[i],2) for k,i in ix.items()})
for j in range(3): print('ABC'[j],q[nv+9*j:nv+9*j+9].round(2))
for n in res(q,True):
    if max(abs(n[4]),abs(n[5]))>9: print(n[:4],round(n[4]),round(n[5]))
np.save('survey%d.npy'%USEC,q)
