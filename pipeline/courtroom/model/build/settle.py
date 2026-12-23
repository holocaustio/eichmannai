"""drape from the finished pose: the pattern is carried into the pose, cleared of the body, then falls and settles. metres, y up"""
import sys,pickle,time,numpy as np,drape as D,people as M
def pushout(X,t,a,B,gap,it,floor=.004,sm=.35):
    b,u=B,np.unique(a['Ct']); n=M.normals(B,a['Ct']); P=np.r_[B[u],B[a['Ct']].mean(1)]; N=np.r_[n[u],n[a['Ct']].mean(1)]; N/=np.maximum(np.linalg.norm(N,axis=1,keepdims=True),1e-9); tr=D.cKDTree(P)
    for k in range(it):
        d,i=tr.query(X,k=4); h=((X[:,None]-P[i])*N[i]).sum(-1).mean(1); m=(d[:,0]<.13)&(h<gap); X=X.copy(); X[m]+=(N[i].mean(1)*(gap-h)[:,None])[m]; X[:,1]=np.maximum(X[:,1],floor)
        if k<it-1: Y=M.smooth(X,t,1,.5); f=np.clip(M.smooth(m.astype(float)[:,None]*np.ones((1,3)),t,3,.5)[:,:1]*2,0,1)*sm*2; X=X*(1-f)+Y*f
    return X
def settle(n,which,a,mass=.2,stiff=25,bend=.08,q=6,frames=36,damp=5,air=1.,fr=6,cdist=.005,selfc=False,chair=True,pre=5,log=True,X0=None,Ct=None):
    import bpy
    bpy.ops.wm.read_factory_settings(use_empty=True); sc=bpy.context.scene; sc.gravity=(0,-9.8,0); sc.render.fps=24; nm=n.removeprefix('s_'); Dm=D.mats_of(nm,which); P=D.POSES[nm]; hip=P['hip']
    B=D.skin(a['CV'],a['Cw'],Dm); X=D.skin(a['X'],a['w'],Dm) if X0 is None else X0; a=dict(a,Ct=a['Ct'] if Ct is None else Ct); free=(a['pin']<.99)[:,None]; X1=pushout(X,a['t'],a,B,.012,pre); X=np.where(free,X1,X)
    def ob(k,V,F): me=bpy.data.meshes.new(k); me.from_pydata(V.tolist(),[],[list(map(int,f)) for f in F]); o=bpy.data.objects.new(k,me); sc.collection.objects.link(o); return o
    def coll(o,th=.005,f=fr): o.modifiers.new('c','COLLISION'); c=o.collision; c.thickness_outer=th; c.thickness_inner=.03; c.cloth_friction=f; c.damping=.4
    coll(ob('body',B,a['Ct']))
    if which=='sit' and chair:
        for (v,f) in (D.boxm(-.245,.245,hip-.17,hip-.108,-.235,.27),D.boxm(-.235,.235,hip+.1,hip+.36,-.30,-.27)): coll(ob('ch',v,f),.004,20)
        s=(X[:,1]<hip-.10)&(abs(X[:,0])<.25)&(X[:,2]<.28)&(X[:,2]>-.24)&(X[:,1]>hip-.2)&free[:,0]; X[s,1]=hip-.10
        s=(X[:,2]<-.262)&(X[:,1]<hip+.37)&(X[:,1]>hip+.09)&(abs(X[:,0])<.24)&free[:,0]; X[s,2]=-.262
    v,f=D.boxm(-2,2,-.05,.0,-2,2); coll(ob('fl',v,f))
    g=ob('cloth',X,a['t']); vg=g.vertex_groups.new(name='PIN'); [vg.add([int(i)],float(a['pin'][i]),'REPLACE') for i in np.where(a['pin']>1e-3)[0]]
    m=g.modifiers.new('cl','CLOTH'); s=m.settings; s.quality=q; s.mass=mass; s.tension_stiffness=s.compression_stiffness=stiff; s.shear_stiffness=stiff*.4; s.bending_stiffness=bend; s.tension_damping=s.compression_damping=damp; s.shear_damping=damp*.6; s.bending_damping=.5; s.air_damping=air; s.vertex_group_mass='PIN'; s.pin_stiffness=1.
    g.shape_key_add(name='Basis'); sk=g.shape_key_add(name='rest'); sk.data.foreach_set('co',a['X'].ravel()); sk.value=0; s.rest_shape_key=sk
    k=m.collision_settings; k.collision_quality=3; k.distance_min=cdist; k.use_self_collision=selfc; k.self_distance_min=.004; m.point_cache.frame_start=1; m.point_cache.frame_end=frames; t=time.time()
    for fr_ in range(1,frames+1): sc.frame_set(fr_)
    e=g.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); out=np.empty(len(X)*3); e.vertices.foreach_get('co',out); out=out.reshape(-1,3); tri=a['t']
    e_=np.unique(np.sort(np.r_[tri[:,[0,1]],tri[:,[1,2]]],1),axis=0); st=np.linalg.norm(out[e_[:,0]]-out[e_[:,1]],axis=1)/np.linalg.norm(a['X'][e_[:,0]]-a['X'][e_[:,1]],axis=1)
    if log: print(n,which,'stretch p50 %.2f p95 %.2f p99 %.2f'%tuple(np.percentile(st,[50,95,99])),len(X),'verts %.0fs'%(time.time()-t),'bbox',out.min(0).round(2),out.max(0).round(2),flush=True)
    return X,out
def drape2(n,which,a,**kw):
    """the body of the gown first, as if there were no hands in the way; then the sleeves over the arms"""
    g=lambda *p:a['Cw'][:,[D.J[k] for k in D.order if k.startswith(p)]].sum(1); arm=g('lowerarm','wrist','finger','metacarpal'); C1=a['Ct'][(g('upperarm','lowerarm','wrist','finger','metacarpal')[a['Ct']]<.55).all(1)]; _,X=settle(n,which,a,Ct=C1,**kw)
    # hands hang outside the cloth, not in it
    Dm=D.mats_of(n,which); B=D.skin(a['CV'],a['Cw'],Dm); isl=a['sleeve']; h=np.where(g('wrist','finger','metacarpal')>.6)[0]; tr=D.cKDTree(B[h]); body=~isl&(a['pin']<.01); t=a['t']
    for _ in range(4):
        d,i=tr.query(X); m=body&(d<.035)&(abs(X[:,0])>.10); X[m,0]-=np.sign(X[m,0])*(.036-d[m])*1.2; Y=M.smooth(X,t,1,.4); k=np.clip(M.smooth((m*1.)[:,None]*np.ones((1,3)),t,4,.5)[:,:1]*2,0,1)*body[:,None]; X=X*(1-k)+Y*k
    X0=D.skin(a['X'],a['w'],Dm); s=isl[:,None]
    # sleeves start again from the arm; the part next to the armhole goes with where the body has settled
    ring=np.unique(t[(isl[t].any(1))&(~isl[t].all(1))]); ring=ring[~isl[ring]]; dd,i=D.cKDTree(X0[ring]).query(X0,k=4); w=1/(dd+.01); sh=((X-X0)[ring][i]*w[...,None]).sum(1)/w.sum(1)[:,None]*np.exp(-(dd[:,0]/.12)**2)[:,None]; X1=np.where(s,X0+sh,X)
    b=dict(a,pin=np.where(isl,0.,1.)); _,Z=settle(n,which,b,X0=X1,**{**kw,'chair':False}); return Z
if __name__=='__main__':
    n,w=sys.argv[1:3]; kw=eval('dict(%s)'%(sys.argv[3] if len(sys.argv)>3 else '')); T=sys.argv[4] if len(sys.argv)>4 else ''; a=pickle.load(open(f'sim/{n}.pkl','rb')); X=drape2(n,w,a,**kw); np.save(f'sim/{n}_{w}{T}.npy',X)
