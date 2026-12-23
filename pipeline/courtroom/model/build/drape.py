"""Cloth simulation of garments on the posed figures. Works in metres, y up (bpy scene is y up too: gravity is set on y)."""
import numpy as np,json,time,os
from scipy.spatial import cKDTree
import people as M
POSES=json.load(open(os.path.dirname(os.path.abspath(__file__))+'/sim/poses.json'))
order,J,kpar=M.order,M.J,M.kpar
def mats_of(name,which): 
    d=POSES[name][which]; return np.array([np.array(d[n]).reshape(4,4) for n in order])
def top4(w):
    t=np.argsort(-w,1)[:,:4]; v=np.take_along_axis(w,t,1); v=v/v.sum(1,keepdims=True); o=np.zeros_like(w); np.put_along_axis(o,t,v,1); return o
def boxm(x0,x1,y0,y1,z0,z1):
    V=np.array([(x,y,z) for x in(x0,x1) for y in(y0,y1) for z in(z0,z1)]); F=[[0,1,3,2],[4,6,7,5],[0,4,5,1],[2,3,7,6],[0,2,6,4],[1,5,7,3]]
    return V,F
def simulate(fig,which,V,tri,w,pin,grow,CV,Ct,Cw,j,mass=.25,bend=.35,stiff=12,steps=(30,38),selfc=False,shrink=-.3,log=True,goal=1.0,q=6,obst=True,wide=1.5,damp=5,air=1.,fr=5,cdist=.005):
    """V: rest garment (bind pose), CV: body to collide with. returns simulated vertices in the pose"""
    import bpy
    from mathutils import Matrix,Quaternion
    bpy.ops.wm.read_factory_settings(use_empty=True); sc=bpy.context.scene; sc.gravity=(0,-9.8,0); sc.render.fps=24
    name=fig.removeprefix('s_'); D=mats_of(name,which); T0,T1=steps
    arm=bpy.data.armatures.new('a'); ao=bpy.data.objects.new('a',arm); sc.collection.objects.link(ao); bpy.context.view_layer.objects.active=ao; bpy.ops.object.mode_set(mode='EDIT')
    for n in order: b=arm.edit_bones.new(n); b.head=j[n]; b.tail=j[n]+np.array([0,.05,0]); p=kpar(n); b.parent=arm.edit_bones[p] if p else None
    bpy.ops.object.mode_set(mode='POSE'); rest={n:arm.bones[n].matrix_local.copy() for n in order}
    loc={}
    for i,n in enumerate(order):
        Mp=Matrix(D[i].tolist())@rest[n]; p=kpar(n)
        loc[n]=rest[n].inverted()@Mp if not p else (rest[p].inverted()@rest[n]).inverted()@((Matrix(D[J[p]].tolist())@rest[p]).inverted()@Mp)
    ease=lambda t:t*t*(3-2*t)
    for f in range(0,T0+1,3):
        t=ease(f/T0)
        for n in order:
            pb=ao.pose.bones[n]; pb.rotation_mode='QUATERNION'; l,qr,_=loc[n].decompose(); pb.rotation_quaternion=Quaternion().slerp(qr,t); pb.location=l*t; pb.keyframe_insert('rotation_quaternion',frame=f+1)
            if n=='root': pb.keyframe_insert('location',frame=f+1)
    bpy.ops.object.mode_set(mode='OBJECT')
    def ob(nm,V,F,w=None):
        me=bpy.data.meshes.new(nm); me.from_pydata(V.tolist(),[],[list(map(int,f)) for f in F]); o=bpy.data.objects.new(nm,me); sc.collection.objects.link(o)
        if w is not None:
            for k,n in enumerate(order):
                idx=np.where(w[:,k]>1e-3)[0]
                if len(idx): g=o.vertex_groups.new(name=n); [g.add([int(i)],float(w[i,k]),'REPLACE') for i in idx]
            m=o.modifiers.new('arm','ARMATURE'); m.object=ao
        return o
    c=ob('body',CV,Ct,Cw); m=c.modifiers.new('c','COLLISION'); c.collision.thickness_outer=.006; c.collision.thickness_inner=.02; c.collision.cloth_friction=fr; c.collision.damping=.3
    P=POSES[name]; hip=P['hip'] if which=='sit' else 0
    if which=='sit' and obst:
        root=0
        obs=[boxm(-.24,.24,hip-.16,hip-.105,-.22,.27),boxm(-.23,.23,hip+.1,hip+.36,-.275,-.25)]
        for k,(v,f) in enumerate(obs):
            o=ob(f'o{k}',v,f); o.modifiers.new('c','COLLISION'); o.collision.thickness_outer=.004; o.collision.cloth_friction=20
            # the chair arrives from below and behind as the figure sits down
            o.location=(0,-.5,-.5) if k else (0,-.6,0); o.keyframe_insert('location',frame=1); o.keyframe_insert('location',frame=int(T0*.6)); o.location=(0,0,0); o.keyframe_insert('location',frame=T0+2)
    v,f=boxm(-2,2,-.05,.0,-2,2); fl=ob('floor',v,f); fl.modifiers.new('c','COLLISION')
    g=ob('cloth',V,tri,w); vg=g.vertex_groups.new(name='PIN'); [vg.add([int(i)],float(pin[i]),'REPLACE') for i in np.where(pin>1e-3)[0]]
    vs=g.vertex_groups.new(name='GROW'); [vs.add([int(i)],float(grow[i]),'REPLACE') for i in range(len(V))]
    m=g.modifiers.new('cl','CLOTH'); s=m.settings; s.quality=q; s.mass=mass; s.tension_stiffness=s.compression_stiffness=stiff; s.shear_stiffness=stiff*.4; s.bending_stiffness=bend; s.tension_damping=s.compression_damping=damp; s.shear_damping=damp*.6; s.bending_damping=.5; s.air_damping=air
    s.vertex_group_mass='PIN'; s.pin_stiffness=goal; 
    # the pattern is wider than the body: across the back and round the sleeves, not longer
    rest=V.copy(); jw=(w[:,[J[f'{b}.{x}'] for b in('upperarm01','upperarm02','lowerarm01','lowerarm02','wrist') for x in 'LR']].sum(1)>.5); cz=np.median(V[:,2]); k_=1+(wide-1)*grow; T=~jw
    rest[T,0]*=k_[T]; rest[T,2]=cz+(V[T,2]-cz)*k_[T]
    for x in 'LR':
        A,Bb=j['upperarm01.'+x],j['wrist.'+x]; d=(Bb-A)/np.linalg.norm(Bb-A); mm=jw&(np.sign(V[:,0])==np.sign(A[0])); r=V[mm]-A; al=(r@d)[:,None]*d; rest[mm]=A+al+(r-al)*k_[mm][:,None]
    g.shape_key_add(name='Basis'); sk=g.shape_key_add(name='rest'); sk.data.foreach_set('co',rest.ravel()); sk.value=0; s.rest_shape_key=sk
    k=m.collision_settings; k.collision_quality=3; k.distance_min=cdist; k.use_self_collision=selfc; k.self_distance_min=.004
    m.point_cache.frame_start=1; m.point_cache.frame_end=T0+T1
    t=time.time()
    for fr in range(1,T0+T1+1): sc.frame_set(fr)
    dg=bpy.context.evaluated_depsgraph_get(); e=g.evaluated_get(dg).to_mesh(); out=np.empty(len(V)*3); e.vertices.foreach_get('co',out); out=out.reshape(-1,3)
    e_=np.unique(np.sort(np.r_[tri[:,[0,1]],tri[:,[1,2]]],1),axis=0); st=np.linalg.norm(out[e_[:,0]]-out[e_[:,1]],axis=1)/np.linalg.norm(rest[e_[:,0]]-rest[e_[:,1]],axis=1)
    if log: print(name,which,'stretch p50 %.2f p95 %.2f max %.1f'%(np.median(st),np.percentile(st,95),st.max()),len(V),'verts %.0fs'%(time.time()-t),'bbox',out.min(0).round(2),out.max(0).round(2),flush=True)
    return out,D
def unskin(X,N,w,D):
    """posed positions and normals -> what the skinning needs as input"""
    S=np.einsum('vb,bij->vij',top4(w),D); I=np.linalg.inv(S[:,:3,:3]); p=np.einsum('vij,vj->vi',I,X-S[:,:3,3]); n=np.einsum('vij,vj->vi',I,N); return p,n/np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-9)
def skin(V,w,D): S=np.einsum('vb,bij->vij',top4(w),D); return np.einsum('vij,vj->vi',S[:,:3,:3],V)+S[:,:3,3]
def sub(V,w,t,extra=()):
    e=np.sort(np.concatenate([t[:,[0,1]],t[:,[1,2]],t[:,[2,0]]]),1); q,inv=np.unique(e,axis=0,return_inverse=True); inv=inv.reshape(-1); n=len(t); o=len(V); a,b,c=[o+inv[i*n:(i+1)*n] for i in range(3)]
    T=np.concatenate([np.c_[t[:,0],a,c],np.c_[a,t[:,1],b],np.c_[c,b,t[:,2]],np.c_[a,b,c]]); return np.concatenate([V,V[q].mean(1)]),np.concatenate([w,w[q].mean(1)]),T
def gown(P,joints,suitV,suitT):
    """the pattern: one piece from the shoulders to the calf, open in front, wide sleeves (dm units, bind pose)"""
    W=M.W; tri,_=M.quads(M.BV,M.BU); body=np.arange(len(P))<13380; tri=tri[body[tri].all(1)]
    a=lambda *b:W[:,[J[f'{x}.{s}'] for x in b for s in 'LR']].sum(1); arms=a('upperarm01','upperarm02','lowerarm01','lowerarm02'); hand=a('wrist',*[f'finger{i}-{k}' for i in range(1,6) for k in(1,2,3)]); legs=a('upperleg01','upperleg02','lowerleg01','lowerleg02','foot'); head=W[:,[J[n] for n in('neck02','neck03','head','jaw','eye.L','eye.R')]].sum(1)
    neck=joints['neck01'][1]; hipy=joints['pelvis.L'][1]+.55; y=P[:,1]; z=P[:,2]; x=P[:,0]; zc=(joints['spine02'][2]+joints['neck01'][2])/2
    ok=(hand<.75)&(head<.5)&(y>hipy)&(legs<.4)&(y<neck+.30); c=P[tri].mean(1); isarm=arms[tri].mean(1)>.35
    t_=np.clip((c[:,1]-hipy)/(neck-hipy),0,1); gap=.16+.40*t_**2.5; k=ok[tri].all(1)&~((c[:,2]>zc)&(abs(c[:,0])<gap)&~isarm); t=tri[k]
    # largest connected piece only
    u=np.unique(t); rm=-np.ones(len(P),int); rm[u]=np.arange(len(u)); t=rm[t]; X=P[u].copy(); w=W[u].copy(); ar=arms[u]
    from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components
    e=np.concatenate([t[:,[0,1]],t[:,[1,2]]]); lab=connected_components(coo_matrix((np.ones(len(e)),(e[:,0],e[:,1])),shape=(len(X),)*2),False)[1]; big=np.bincount(lab).argmax(); kp=lab==big; r2=-np.ones(len(X),int); r2[kp]=np.arange(kp.sum()); t=r2[t[kp[t].all(1)]]; X=X[kp];w=w[kp];ar=ar[kp]
    X=M.smooth(X,t,6,.5); wrist=joints['wrist.L']; off=np.full(len(X),.22)
    for s in 'LR':
        A,B=joints['upperarm01.'+s],joints['wrist.'+s]; d=(B-A)/np.linalg.norm(B-A); q=np.clip(((X-A)@d)/np.linalg.norm(B-A),0,1); m=(ar>.4)&(np.sign(X[:,0])==np.sign(A[0])); off[m]=.26+.75*q[m]**1.2
    base=X.copy(); X=X+M.normals(M.smooth(X,t,4),t)*off[:,None]
    sn=M.normals(suitV,suitT); tr=cKDTree(suitV)
    for _ in range(5):
        dd,i=tr.query(X); h=((X-suitV[i])*sn[i]).sum(1); push=np.clip(.10-h,0,.3)*(dd<.8); X+=sn[i]*push[:,None]; X=M.smooth(X,t,1,.3)
    # skirt: carry the lower edge down to the calf
    ed=np.concatenate([t[:,[0,1]],t[:,[1,2]],t[:,[2,0]]]); key=np.sort(ed,1); uq,cn=np.unique(key,axis=0,return_counts=True); bd=np.unique(uq[cn==1]); lo=bd[(X[bd,1]<hipy+.55)&(ar[bd]<.3)]
    ctr=X[lo].mean(0); ang=np.arctan2(X[lo,0],X[lo,2]-ctr[2])%(2*np.pi); lo=lo[np.argsort(ang)]; L=X[lo]; n=len(lo); rows=22; ybot=joints['foot.L'][1]+1.1; R=[];RW=[]
    sm=L.copy()
    for i in range(1,rows+1):
        u=i/rows; ring=sm.copy(); yy=L[:,1].mean()+(ybot-L[:,1].mean())*u; ring[:,1]=L[:,1]*(1-min(1,u*3))+yy*min(1,u*3); ring[:,1]=np.where(u*3<1,L[:,1]+(yy-L[:,1])*u*3 if False else L[:,1]+(ybot-L[:,1])*u,yy); f=1+.16*u; ring[:,0]=ctr[0]+(L[:,0]-ctr[0])*f; ring[:,2]=ctr[2]+(L[:,2]-ctr[2])*(f+.10*u); R.append(ring)
        wv=np.zeros((n,len(order))); th=np.clip((joints['pelvis.L'][1]+.35-ring[:,1])/1.3,0,1); kn=np.clip((joints['lowerleg01.L'][1]+.4-ring[:,1])/.9,0,1); l=np.clip(.5+ring[:,0]/2.2,0,1); wv[:,J['root']]=1-th
        for sd,q in(('L',l),('R',1-l)): wv[:,J['upperleg01.'+sd]]+=th*(1-kn)*q; wv[:,J['lowerleg01.'+sd]]+=th*kn*q
        RW.append(wv)
    F=[]; idx=[lo]+[len(X)+n*i+np.arange(n) for i in range(rows)]
    for i in range(rows):
        for k_ in range(n-1): a_,b_,c_,d_=idx[i][k_],idx[i][k_+1],idx[i+1][k_],idx[i+1][k_+1]; F+=[[a_,c_,b_],[b_,c_,d_]]
    X=np.concatenate([X]+R); w=np.concatenate([w]+RW); t=np.concatenate([t,np.array(F)])
    X,w,t=sub(X,w,t); X=M.smooth(X,t,2,.4)
    # orientation
    nn=M.normals(X,t); cc=np.array([0,0,ctr[2]]); torso=(w[:,J['spine01']]+w[:,J['spine02']])>.5
    if ((X-cc)*nn)[torso][:,[0,2]].sum()<0: t=t[:,::-1]
    # yoke: a hand's breadth over the shoulders holds, everything below hangs from it
    sh=joints['upperarm01.L']; back=X[:,2]<ctr[2]; line=neck-.55+.0*X[:,0]; pin=np.clip((X[:,1]-line)/.12,0,1)*(abs(X[:,0])<abs(sh[0])+.15); grow=np.clip((line+.10-X[:,1])/.16,0,1); far=np.clip((abs(X[:,0])-abs(sh[0])+.05)/.2,0,1); grow=np.maximum(grow,far); pin=pin*(1-far)
    return X,w,t,pin,grow
def clear(X,t,a,Dm,gap=.007,it=4):
    """whatever the solver let through is brought back outside the body"""
    B=skin(a['CV'],a['Cw'],Dm); b,u=B,np.unique(a['Ct']); n=M.normals(B,a['Ct'])
    # finer body samples: face centres as well
    c=B[a['Ct']].mean(1); cn=n[a['Ct']].mean(1); P=np.r_[B[u],c]; N=np.r_[n[u],cn]; N/=np.maximum(np.linalg.norm(N,axis=1,keepdims=True),1e-9); tr=cKDTree(P); X=X.copy()
    for k in range(it):
        d,i=tr.query(X,k=3); h=((X[:,None]-P[i])*N[i]).sum(-1).mean(1); m=(d[:,0]<.10)&(h<gap); X[m]+=(N[i].mean(1)*(gap-h)[:,None])[m]
        if k<it-1: Y=M.smooth(X,t,1,.4); f=np.clip(M.smooth(m.astype(float)[:,None]*np.ones((1,3)),t,3,.5)[:,:1]*2,0,1); X=X*(1-f)+Y*f
    return X

def dressfix(X,a,name,wh):
    """tidies a simulated gown: hem falls as a curtain, knotted cuffs are shaken out, the yoke lies on the jacket"""
    smooth,normals=M.smooth,M.normals; X=clear(X,a['t'],a,mats_of(name,wh)); ss=lambda v:(lambda u:u*u*(3-2*u))(np.clip(v,0,1))
    if wh=='sit': hp=POSES[name]['hip']; k_=ss((hp-.085-X[:,1])/.05)*ss((.34-X[:,2])/.10); Q=smooth(X,a['t'],70,.5); X=X+(Q-X)*k_[:,None]
    if 'sleeve' in a: Q=smooth(X,a['t'],14,.5); r_=np.linalg.norm(X-Q,axis=1); r_=smooth(np.repeat(r_[:,None],3,1),a['t'],3,.5)[:,0]; k_=np.clip((r_-.011)/.008,0,1)*a['sleeve']; X=X+(Q-X)*(k_*.9)[:,None]
    X=smooth(X,a['t'],2,.33)
    if 'uv' in a:
        B_=skin(a['CV'],a['Cw'],mats_of(name,wh)); nB=normals(B_,a['Ct']); us=np.unique(a['Ct']); yk=np.where((a['pin']>.99)&(a['uv'][:,1]<7)&~a['sleeve'])[0]
        for _ in range(2): d_,i_=cKDTree(B_[us]).query(X[yk],k=4); nn=nB[us][i_].mean(1); nn/=np.linalg.norm(nn,axis=1)[:,None]; h_=((X[yk][:,None]-B_[us][i_])*nn[:,None]).sum(-1).mean(1); v_=a['uv'][yk,1]/7; k_=(1-v_*v_*(3-2*v_)); X[yk]-=nn*((h_-.0045)*k_)[:,None]
        Z=smooth(X,a['t'],2,.4); X[yk]=Z[yk]*.6+X[yk]*.4
    return X
