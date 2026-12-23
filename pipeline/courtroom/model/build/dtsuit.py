import numpy as np,pickle,people as M,cast as C
def SUIT(f,P,joints,V,w,tri,ut,uv,mat):
    if len(V)<6000: V,w,uv,tri,ut=M.subdiv(V,w,uv,tri,ut); V=M.smooth(V,tri,1,.35)
    y0=P[:13380,1].min(); J=lambda X:(X-[0,y0,0])*.1; free=np.zeros(len(V))
    for n,r in(('lowerarm01',1.35),('lowerleg01',1.7),('upperarm01',.8),('upperleg01',1.5)):
        for s in 'LR': d=np.linalg.norm(V-joints[f'{n}.{s}'],axis=1); free=np.maximum(free,np.clip(1.5-d/r,0,1))
    ar=w[:,[M.J[f'{b}.{s}'] for b in('upperarm01','upperarm02','lowerarm01','lowerarm02') for s in 'LR']].sum(1); lg=w[:,[M.J[f'{b}.{s}'] for b in('upperleg01','upperleg02','lowerleg01') for s in 'LR']].sum(1); free=np.maximum(free,np.maximum(ar,lg)*.55)
    c=np.linalg.norm(V[:,[0,2]]-[0,joints['neck01'][2]],axis=1); free*=np.clip((joints['neck01'][1]-.9-V[:,1])/.5+(c>1.35),0,1); wr=np.minimum(*[np.linalg.norm(V-joints['wrist.'+s],axis=1) for s in 'LR']); free*=np.clip((wr-.5)/.5,0,1)
    e=np.concatenate([tri[:,[0,1]],tri[:,[1,2]]]); from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components; nc,lab=connected_components(coo_matrix((np.ones(len(e)),(e[:,0],e[:,1])),shape=(len(V),)*2),False); sz=np.bincount(lab); free[sz[lab]<2500]=0
    t,_=M.quads(M.BV,M.BU); t=t[(t<13380).all(1)]
    pickle.dump(dict(X=J(V),w=w,t=tri,pin=1-free*.72,grow=np.full(len(V),1.)*(free>.02),CV=J(P)-0*P,Ct=t,Cw=M.W,j={n:J(joints[n]) for n in M.order}),open(f'sim/s_{f.name}.pkl','wb')); print('suit',f.name,len(V),nc,np.sort(sz)[::-1][:8],round(free.mean(),2),flush=True)
M.SUIT=SUIT; ob=M.build; R='robinson interpreter1 interpreter2 steno1 steno2 clerk1 clerk2 guard1 guard2 officer witness_m witness_f'.split()+['eichmann']
import sys
if len(sys.argv)>1: R=sys.argv[1].split(',')
C.build=lambda n,*a,**k: ob(n,*a,**k) if n in R else None
C.cast()
