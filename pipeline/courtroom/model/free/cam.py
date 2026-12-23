import numpy as np,trimesh,cv2
from scipy.optimize import differential_evolution,minimize
from scipy.spatial.transform import Rotation as Ro
m=trimesh.load('e1.ply',process=False); V=np.array(m.vertices); rng=np.random.default_rng(0); P=V[rng.choice(len(V),60000,False)]
im=cv2.imread('eich_in.png'); S=256; g=cv2.resize(im,(S,S),interpolation=cv2.INTER_AREA); M=(cv2.imread('eich_in.png').min(-1)<247).astype('f4'); M=cv2.morphologyEx(M,cv2.MORPH_CLOSE,np.ones((15,15))); M=cv2.resize(M,(S,S),interpolation=cv2.INTER_AREA)>.5
def proj(P,q):
    yaw,pit,rol,s,tx,ty,k=q; p=Ro.from_euler('YXZ',[yaw,pit,rol],degrees=True).apply(P); w=1/(1-k*p[:,2]); return np.c_[tx+s*p[:,0]*w,ty-s*p[:,1]*w],p[:,2]
def cost(q):
    u,_=proj(P,q); i=(u*S).astype(int); ok=((i>=0)&(i<S)).all(1); A=np.zeros((S,S),'u1'); A[i[ok,1],i[ok,0]]=1; A=cv2.morphologyEx(A,cv2.MORPH_CLOSE,np.ones((5,5),'u1'))>0; return 1-(A&M).sum()/(A|M).sum()+ .5*(1-ok.mean())
r=differential_evolution(cost,[(20,50),(-15,15),(-12,12),(.38,.60),(.42,.58),(.42,.58),(0,.5)],maxiter=60,popsize=14,seed=1,tol=1e-6); a=r
b=differential_evolution(cost,[(-50,-20),(-15,15),(-12,12),(.38,.60),(.42,.58),(.42,.58),(0,.5)],maxiter=60,popsize=14,seed=1,tol=1e-6)
r=min((a,b),key=lambda z:z.fun); print(a.fun,b.fun,r.x); np.save('cam.npy',r.x)
q=r.x; u,z=proj(V,q); T=1024; i=(u*T).astype(int).clip(0,T-1); F=np.array(m.faces)[:,::-1]; fn=np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]]); N=np.zeros_like(V); [np.add.at(N,F[:,j],fn) for j in range(3)]; N/=np.linalg.norm(N,axis=1,keepdims=True)+1e-9
n=Ro.from_euler('YXZ',q[:3],degrees=True).apply(N); o=np.argsort(z); A=np.full((T,T),255.); A[i[o,1],i[o,0]]=(40+200*np.clip(n@[.4,.5,.77],0,1))[o]; A=cv2.medianBlur(A.astype('u1'),3); cv2.imwrite('A.png',A)
B=cv2.cvtColor(im,cv2.COLOR_BGR2GRAY); e=cv2.Canny(A,60,140); O=im.copy(); O[e>0]=(0,0,255); cv2.imwrite('cam.png',np.hstack([cv2.cvtColor(A,cv2.COLOR_GRAY2BGR),O]))
