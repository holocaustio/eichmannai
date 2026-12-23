import numpy as np,trimesh,cv2
from scipy.spatial.transform import Rotation as Ro
def load(p='e1.ply'):
    m=trimesh.load(p,process=False); V=np.array(m.vertices); F=np.array(m.faces)[:,::-1]
    fn=np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]]); N=np.zeros_like(V)
    for j in range(3): N+=np.stack([np.bincount(F[:,j],fn[:,k],len(V)) for k in range(3)],1)
    return V,F,N/(np.linalg.norm(N,axis=1,keepdims=True)+1e-12)
def proj(P,q):
    yaw,pit,rol,s,tx,ty,k=q; p=Ro.from_euler('YXZ',[yaw,pit,rol],degrees=True).apply(P); w=1/(1-k*p[:,2]); return np.c_[tx+s*p[:,0]*w,ty-s*p[:,1]*w],p[:,2]
def splat(u,z,val,T,r=2):
    # nearest-point z-buffer, (2r+1)^2 footprint
    i=np.floor(u*T).astype(int); Z=np.full(T*T,-9.); A=np.zeros((T*T,)+val.shape[1:]); 
    for dx in range(-r,r+1):
        for dy in range(-r,r+1):
            x,y=i[:,0]+dx,i[:,1]+dy; ok=np.flatnonzero((x>=0)&(x<T)&(y>=0)&(y<T)); k=y[ok]*T+x[ok]; zz=z[ok]-.002*(abs(dx)+abs(dy)); o=np.argsort(zz,kind='stable'); k,zz,id=k[o],zz[o],ok[o]
            l=np.full(T*T,-1); l[k]=np.arange(len(k)); h=np.flatnonzero(l>=0); b=h[zz[l[h]]>Z[h]]; Z[b]=zz[l[b]]; A[b]=val[id[l[b]]]
    return Z.reshape(T,T),A.reshape((T,T)+val.shape[1:])
