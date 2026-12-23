"""sleeves that crumpled into themselves: only the crumpled patch goes back to the drape it came from, relaxed. usage: unknot.py key_wh ..."""
import sys,os,shutil,pickle,numpy as np,people as M
def nrm(X,t): n=np.cross(X[t[:,1]]-X[t[:,0]],X[t[:,2]]-X[t[:,0]]); return n/(np.linalg.norm(n,axis=1)[:,None]+1e-12)
def folds(X,t):
    e=np.r_[t[:,[0,1]],t[:,[1,2]],t[:,[2,0]]]; f=np.tile(np.arange(len(t)),3); es=np.sort(e,1); k=es[:,0].astype(np.int64)*len(X)+es[:,1]; o=np.argsort(k); k=k[o];f=f[o]; m=k[1:]==k[:-1]; a,b=f[:-1][m],f[1:][m]; n=nrm(X,t); d=(n[a]*n[b]).sum(1)<-.1; v=np.zeros(len(X)); v[t[a[d]].reshape(-1)]=1; v[t[b[d]].reshape(-1)]=1; return v,d.mean()
def dens(v,t,it=5): return M.smooth(np.repeat(v[:,None],3,1),t,it,.6)[:,0]
os.makedirs('sim/fine/raw',exist_ok=True)
for q in sys.argv[1:]:
    p=f'sim/fine/{q}.npz'; r=f'sim/fine/raw/{q}.npz'
    if not os.path.exists(r): shutil.copy(p,r)
    H=np.load(r); t=H['t']; X=H['X'].astype(float); B=H['base'].astype(float); v,f0=folds(X,t); _,fb=folds(B,t); X1=X.copy(); pn=pickle.load(open(f'sim/{q.rsplit("_",1)[0]}.pkl','rb'))['pin']; u=H['u']; pn=np.r_[pn,(pn[u[:,0]]+pn[u[:,1]])/2]; keep=np.clip((.97-pn)/.12,0,1)[:,None]
    for rd in range(6):
        v,f1=folds(X1,t); g=np.clip((dens(v,t,8)-.10)/.18,0,1); g=dens(g,t,6)[:,None]*1.0; g=np.clip(g*1.3,0,1)*(keep if q.startswith('s_') else 1)
        S=M.smooth(B if rd<2 else X1,t,14+6*rd,.5); X1=X1*(1-g)+S*g
    _,f2=folds(X1,t); np.savez_compressed(p,**{**{k:H[k] for k in H.files},'X':X1.astype('f4')}); print(q,'folded %.4f -> %.4f (drape %.4f), moved max %.0f mm'%(f0,f2,fb,np.linalg.norm(X1-X,axis=1).max()*1e3),flush=True)
