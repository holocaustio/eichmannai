"""the finished drape, simulated again at four times the detail: a little more cloth than body, so it buckles where a sleeve bends or a back leans.
usage: fine.py <pickle name> <sit|stand> [ease] [bend]"""
import sys,pickle,time,numpy as np,drape as D,people as M
def halves(t,nv):
    e=np.sort(np.concatenate([t[:,[0,1]],t[:,[1,2]],t[:,[2,0]]]),1); u,i=np.unique(e,axis=0,return_inverse=True); a,b,c=(i.reshape(3,-1)+nv); t2=np.concatenate([np.c_[t[:,0],a,c],np.c_[a,t[:,1],b],np.c_[c,b,t[:,2]],np.c_[a,b,c]]); return u,t2
def fine(k,wh,ease=.035,bend=.03,frames=14,q=5):
    import bpy
    a=pickle.load(open(f'sim/{k}.pkl','rb')); n=k.removeprefix('s_'); X=np.load(f'sim/{k}_{wh}.npy'); Dm=D.mats_of(n,wh); t=a['t']; body=D.skin(a['CV'],a['Cw'],Dm); X=D.clear(X,t,a,Dm,gap=.007) if k.startswith('s_') else D.dressfix(X,a,n,wh)
    u,t2=halves(t,len(X)); mid=lambda A:np.r_[A,(A[u[:,0]]+A[u[:,1]])/2]; X2=mid(X); S=M.smooth(X2,t2,2,.35); X2=X2+(S-X2)*.7; lg=a['w'][:,[M.J[b+'.'+x] for b in('upperleg01','upperleg02','lowerleg01','lowerleg02') for x in 'LR']].sum(1); a['pin']=np.where((lg>.5)&k.startswith('s_'),np.minimum(a['pin'],.45),a['pin']); pin=mid(a['pin']); R=mid(X)   # rest = the drape itself, a few per cent larger
    bpy.ops.wm.read_factory_settings(use_empty=True); sc=bpy.context.scene; sc.gravity=(0,-9.8,0); sc.render.fps=24
    def ob(nm,V,F): me=bpy.data.meshes.new(nm); me.from_pydata(V.tolist(),[],F.tolist()); o=bpy.data.objects.new(nm,me); sc.collection.objects.link(o); return o
    c=ob('body',body,a['Ct']); c.modifiers.new('c','COLLISION'); c.collision.thickness_outer=.004; c.collision.thickness_inner=.02; c.collision.cloth_friction=8
    g=ob('cloth',X2,t2); robe=not k.startswith('s_'); p=np.clip(pin,0,1); w=np.where(p>.97,1,np.clip(p,.12,1)*.5 if not robe else np.where(p>.97,1,.40+.3*p)); vg=g.vertex_groups.new(name='PIN')
    for v in np.unique(w.round(2)): vg.add(np.where(w.round(2)==v)[0].tolist(),float(v),'REPLACE')
    m=g.modifiers.new('cl','CLOTH'); s=m.settings; s.quality=q; s.mass=.12; s.tension_stiffness=s.compression_stiffness=25; s.shear_stiffness=8; s.bending_stiffness=bend; s.tension_damping=s.compression_damping=8; s.shear_damping=5; s.bending_damping=.5; s.air_damping=2; s.vertex_group_mass='PIN'; s.pin_stiffness=.5 if not robe else 1.2; s.shrink_min=-ease; k_=m.collision_settings; k_.collision_quality=2; k_.distance_min=.003
    m.point_cache.frame_start=1; m.point_cache.frame_end=frames; t0=time.time()
    for f in range(1,frames+1): sc.frame_set(f)
    dg=bpy.context.evaluated_depsgraph_get(); e=g.evaluated_get(dg).to_mesh(); o=np.empty(len(X2)*3); e.vertices.foreach_get('co',o); o=o.reshape(-1,3); d=np.linalg.norm(o-X2,axis=1); bad=d>.05; o[bad]=X2[bad]+(o[bad]-X2[bad])*(.05/d[bad])[:,None]
    np.savez_compressed(f'sim/fine/{k}_{wh}.npz',X=o.astype('f4'),t=t2.astype('i4'),u=u.astype('i4'),base=X2.astype('f4')); print(k,wh,len(X2),'verts moved p50 %.1f p95 %.1f mm, clipped %d, %.0fs'%(np.median(d)*1e3,np.percentile(d,95)*1e3,bad.sum(),time.time()-t0),flush=True)
if __name__=='__main__': fine(sys.argv[1],sys.argv[2],*map(float,sys.argv[3:5]))
