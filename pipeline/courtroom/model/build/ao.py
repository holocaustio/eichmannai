import sys,pickle,numpy as np,people as M,drape as D,time
for q in sys.argv[1:]:
    k,wh=q.rsplit('_',1); n=k.removeprefix('s_'); a=pickle.load(open(f'sim/{k}.pkl','rb')); H=np.load(f'sim/fine/{k}_{wh}.npz'); X=M.smooth(H['X'].astype(float),H['t'],1,.4)[:len(a['X'])]; t=time.time(); o=M.shade(X,a['t'],D.skin(a['CV'],a['Cw'],D.mats_of(n,wh)),a['Ct']); np.save(f'sim/fine/{q}_ao.npy',o); print(q,'%.0fs'%(time.time()-t),np.percentile(o,[5,25,50,75,95]).round(2),flush=True)
