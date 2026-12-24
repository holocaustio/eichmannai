# The joinery of the courtroom: every board, sheet and slab has rounded edges, its own piece of the scan and its own tone.
# My axes: x right, y up, z towards the public. Blender: (x,-z,y).
import bpy,bmesh,math,numpy as np
from mathutils import Vector as Vv, Matrix
S='/work/courtroom/real/'; MT=S+'mat/'
sc=None; mats={}; G={'stage':[], 'hall':[], 'props':[]}; D={'stage':[], 'hall':[]}; rng=np.random.default_rng(1961)
SIZE=dict(wood=1.5,dark=1.5,oak=1.2,beech=.9,carpet=.8,panel=1.3,white=1.6,hallfloor=2.2,plaster=2.4,brick=1.9,hide=.42,seatcloth=.40,paper=1)
GRAIN={'wood','dark','oak','beech'}; TONE=dict(wood=.10,dark=.16,oak=.05,beech=.06,panel=.0)
B=lambda x,y,z:(x,-z,y)
def mat(n,color=(1,1,1),tex=None,rough=.8,metal=0,emit=None,alpha=None,nstr=1.,ext='jpg'):
    m=bpy.data.materials.new(n); m.use_nodes=True; t=m.node_tree; p=next(x for x in t.nodes if x.type=='BSDF_PRINCIPLED')
    p.inputs['Base Color'].default_value=(*color,1); p.inputs['Roughness'].default_value=rough; p.inputs['Metallic'].default_value=metal
    def img(f,data=False):
        i=t.nodes.new('ShaderNodeTexImage'); i.image=bpy.data.images.load(f,check_existing=True)
        if data: i.image.colorspace_settings.name='Non-Color'
        return i
    if tex:
        i=img(MT+tex+'.'+ext); t.links.new(i.outputs[0],p.inputs['Base Color'])
        if alpha=='tex': t.links.new(i.outputs[1],p.inputs['Alpha'])
        import os
        if os.path.exists(MT+tex+'_n.jpg'): j=img(MT+tex+'_n.jpg',True); k=t.nodes.new('ShaderNodeNormalMap'); k.inputs[0].default_value=nstr; t.links.new(j.outputs[0],k.inputs['Color']); t.links.new(k.outputs[0],p.inputs['Normal'])
        if os.path.exists(MT+tex+'_r.jpg'): j=img(MT+tex+'_r.jpg',True); k=t.nodes.new('ShaderNodeSeparateColor'); t.links.new(j.outputs[0],k.inputs[0]); t.links.new(k.outputs[1],p.inputs['Roughness'])
    if emit: p.inputs['Emission Color'].default_value=(*emit[0],1); p.inputs['Emission Strength'].default_value=emit[1]
    if isinstance(alpha,float): p.inputs['Alpha'].default_value=alpha
    mats[n]=m; return n
def tone(m,t=None):
    if t is None: k=TONE.get(m,0); t=1+rng.uniform(-k,k)*.9
    return (t,t*(1-.02*(1-t)),t,1.) if not isinstance(t,tuple) else (*t,1.)
def raw(name,V,F,m,uv=None,col=None,smooth=False):
    """a mesh in my axes, with a UV per corner and a tone per corner"""
    me=bpy.data.meshes.new(name); me.from_pydata([B(*v) for v in V],[],[list(f) for f in F]); me.materials.append(mats[m]); me.update()
    ob=bpy.data.objects.new(name,me); sc.collection.objects.link(ob); n=len(me.loops)
    u=me.uv_layers.new(name='UVMap'); c=me.color_attributes.new('Col','FLOAT_COLOR','CORNER')
    if uv is not None: u.data.foreach_set('uv',np.asarray(uv,'f4').reshape(-1))
    col=(1,1,1,1) if col is None else col; c.data.foreach_set('color',np.tile(np.array(col,'f4'),(n,1)).reshape(-1) if np.ndim(col)==1 else np.asarray(col,'f4').reshape(-1))
    me.color_attributes.active_color=c; me.color_attributes.render_color_index=0
    if smooth: me.polygons.foreach_set('use_smooth',np.ones(len(me.polygons),bool))
    return ob
_cache={}
def chamfered(sx,sy,sz,r,seg):
    """a block with rounded edges, centred: vertices, faces, and which faces are the flat ones"""
    k=(round(sx,4),round(sy,4),round(sz,4),round(r,5),seg)
    if k not in _cache:
        bm=bmesh.new(); bmesh.ops.create_cube(bm,size=1); bmesh.ops.scale(bm,vec=(sx,sy,sz),verts=bm.verts)
        if r>0: bmesh.ops.bevel(bm,geom=list(bm.edges),offset=min(r,.45*min(sx,sy,sz)),segments=seg,profile=.5,affect='EDGES')
        bm.normal_update(); _cache[k]=([tuple(v.co) for v in bm.verts],[[v.index for v in f.verts] for f in bm.faces],[tuple(f.normal) for f in bm.faces]); bm.free()
    return _cache[k]
def slab(o,X,Y,Z,m,r=.003,seg=2,grain=0,t=None,group='props',size=None,page=False):
    """a block: corner o, edge vectors X,Y,Z (my axes); grain: which edge the wood runs along"""
    E=[np.array(e,float) for e in(X,Y,Z)]; l=[np.linalg.norm(e) for e in E]; U=[e/n for e,n in zip(E,l)]; c=np.array(o,float)+sum(E)/2
    V,F,N=chamfered(*l,r,seg); P=np.array(V); W=c+P@np.array(U)
    if np.dot(np.cross(U[0],U[1]),U[2])<0: F=[f[::-1] for f in F]
    s=size or SIZE.get(m,1); off=rng.uniform(0,1,2); g=grain; uv=[]
    for f,n in zip(F,N):
        k=int(np.argmax(np.abs(n))); ax=[a for a in range(3) if a!=k]
        a,b=(g,[q for q in ax if q!=g][0]) if g in ax else (ax[0],ax[1])
        for v in f:
            if page and page[0]<0: uv.append((.02+.02*P[v][0],.02+.02*P[v][2]))
            elif page: uv.append((.5*page[0]+.5*(P[v][0]/l[0]+.5),1-(P[v][2]/l[2]+.5)) if k==1 else (.02,.02+.01*P[v][1]))
            else: uv.append((P[v][a]/s+off[0],P[v][b]/s+off[1]))
    ob=raw('b',W,F,m,uv,tone(m,t),True); (D[group] if group in D else G['props']).append(ob); return ob
def poly(P,y,m,g,down=False,size=None):
    f=y if callable(y) else (lambda x,z:y); V=[(x,f(x,z),z) for x,z in P]; s=size or SIZE.get(m,1); a=sum(P[i][0]*P[(i+1)%len(P)][1]-P[(i+1)%len(P)][0]*P[i][1] for i in range(len(P)))
    idx=list(range(len(P))); idx=idx[::-1] if (a>0)!=down else idx; uv=[(P[i][0]/s,P[i][1]/s) for i in idx]
    o=raw('p',V,[idx],m,uv); o2=raw('p',V,[idx],m,uv); G[g].append(o); D[g].append(o2); return o
def proxy(name,V,F,m,g):
    """a plain stand-in on which the light is baked; the joinery then takes its light from it"""
    o=raw(name,V,F,m); me=o.data; s=SIZE.get(m,1); u=me.uv_layers[0]
    for p in me.polygons:
        a=[abs(q) for q in p.normal]; k=a.index(max(a))
        for li in p.loop_indices: c=me.vertices[me.loops[li].vertex_index].co; q=((c.y,c.z),(c.x,c.z),(c.x,c.y))[k]; u.data[li].uv=(q[0]/s,q[1]/s)
    G[g].append(o); return o
BF={'l':[0,1,3,2],'r':[4,6,7,5],'d':[0,4,5,1],'t':[2,3,7,6],'b':[0,2,6,4],'f':[1,5,7,3]}
EDGE=dict(wood=.0035,oak=.004,beech=.004,dark=.005,white=.0025,black=.002,carpet=.010,frame=.004,paper=.0006,door=.004,slats=.004,steel=.002,screen=.003)
def box(x0,x1,y0,y1,z0,z1,m,g='stage',skip='',grain=None,sheets=None,r=None,t=None,detail=True):
    if g!='props':
        V=[(x,y,z) for x in(x0,x1) for y in(y0,y1) for z in(z0,z1)]; proxy('b',V,[f for k,f in BF.items() if k not in skip],m,g)
    if not detail: return
    l=(x1-x0,y1-y0,z1-z0); gr=grain if grain is not None else int(np.argmax(l)); r=EDGE.get(m,.003) if r is None else r
    if sheets:                                                        # veneered sheets side by side with a fine joint; the grain stands
        k=0 if l[0]>l[2] else 2; n=max(1,round(l[k]/sheets)); a0,a1=((x0,x1),0,(z0,z1))[k]; e=np.linspace(a0,a1,n+1); j=.0009
        for i in range(n):
            a,b=e[i]+(j if i else 0),e[i+1]-(j if i<n-1 else 0); o,X,Z=((a,y0,z0),(b-a,0,0),(0,0,l[2])) if k==0 else ((x0,y0,a),(l[0],0,0),(0,0,b-a)); slab(o,X,(0,l[1],0),Z,m,.0016,1,gr,t,g)
        return
    slab((x0,y0,z0),(l[0],0,0),(0,l[1],0),(0,0,l[2]),m,r,2,gr,t,g)
def seg(p,q,w,y0,y1,m,g='stage',ext=0,grain=0,r=None,t=None,sheets=None,detail=True):
    p=np.array(p,float);q=np.array(q,float);d=(q-p)/np.linalg.norm(q-p);p=p-d*ext;q=q+d*ext;n=np.array([-d[1],d[0]])*w/2; L=np.linalg.norm(q-p)
    if g!='props':
        V=[(c[0],y,c[1]) for c in(p-n,p+n,q-n,q+n) for y in(y0,y1)]; o=proxy('seg',V,[[0,1,3,2],[4,6,7,5],[0,4,5,1],[2,3,7,6],[1,5,7,3],[0,2,6,4]],m,g)
        c=sum((v.co for v in o.data.vertices),Vv())/8
        for f in o.data.polygons:
            if (f.center-c).dot(f.normal)<0: f.flip()
    if not detail: return
    k=max(1,round(L/sheets)) if sheets else 1; h=.0009 if k>1 else 0
    for i in range(k):
        a=p+d*(L*i/k+(h if i else 0)); b=p+d*(L*(i+1)/k-(h if i<k-1 else 0)); o=a-n; slab((o[0],y0,o[1]),(*(np.array([b[0]-a[0],0,b[1]-a[1]])),),(0,y1-y0,0),(2*n[0],0,2*n[1]),m,(EDGE.get(m,.003) if r is None else r) if k==1 else .0016,2 if k==1 else 1,grain,t,g)
def boards(p,q,y0,y1,g,flip=False,w=.47,h=1.0,base=.75,m='panel'):
    """a wall of upright fibre boards: rows a metre high, each board with its own tone and standing a hair in or out"""
    p=np.array(p,float);q=np.array(q,float);L=np.linalg.norm(q-p);d=(q-p)/L; nn=np.array([-d[1],d[0]])*(1 if flip else -1)
    V=[(p[0],y0,p[1]),(q[0],y0,q[1]),(q[0],y1,q[1]),(p[0],y1,p[1])]; N=proxy('w',V,[[0,1,2,3][::-1] if flip else [0,1,2,3]],m,g).data.polygons[0].normal.copy()
    nn=np.array([N.x,-N.y]); nn/=np.linalg.norm(nn)
    ys=[y0]+[base+h*k for k in range(-3,12) if y0+.05<base+h*k<y1-.05]+[y1]; W=[];F=[];uv=[];col=[]; s=SIZE[m]; n0=round(L/w)
    for r in range(len(ys)-1):
        e=np.linspace(0,L,n0+1); e[1:-1]+=rng.normal(0,.03,n0-1); 
        for i in range(n0):
            a,b=e[i]+.0006,e[i+1]-.0006; c,f=ys[r]+(.0011 if r else 0),ys[r+1]-.0011; dp=.0016+rng.uniform(0,.0014); ch=.0014; t=float(np.clip(1+rng.normal(-.04,.07),.80,1.08)); of=rng.uniform(0,1,2); k=len(W)
            for (u,v,z) in((a,c,0),(b,c,0),(b,f,0),(a,f,0),(a+ch,c+ch,dp),(b-ch,c+ch,dp),(b-ch,f-ch,dp),(a+ch,f-ch,dp)):
                P=p+d*u+nn*z; W.append((P[0],v,P[1]))
            fs=[[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]]
            for fc in fs:
                fc=fc if not flip else fc[::-1]; F.append([k+q_ for q_ in fc])
                for q_ in fc: P=W[k+q_]; uu=np.dot(np.array([P[0],P[2]])-p,d); uv.append((uu/s+of[0],P[1]/s+of[1])); col.append((t,t*.995,t*(.985+.02*(t-.84)),1))
    o=raw('boards',W,F,m,uv,col); me=o.data
    if me.polygons[0].normal.dot(N)<0: me.flip_normals()
    D[g].append(o); return o
def tube(path,r,m,g='props',seg=8,caps=True,t=None):
    n=len(path); P=[Vv(p) for p in path]; R=r if hasattr(r,'__len__') else [r]*n; V=[];F=[];uv=[]; a=None; L=0; s=SIZE.get(m,1); off=rng.uniform(0,1,2)
    for i,p in enumerate(P):
        d=(P[min(i+1,n-1)]-P[max(i-1,0)]).normalized()
        if a is None: a=d.cross(Vv((0,1,.01))); a=a if a.length>.2 else d.cross(Vv((1,0,0)))
        a=(a-d*a.dot(d)).normalized(); b=d.cross(a)
        for k in range(seg): th=2*math.pi*k/seg; V.append(tuple(p+R[i]*(math.cos(th)*a+math.sin(th)*b)))
    ls=[0]
    for i in range(1,n): ls.append(ls[-1]+(P[i]-P[i-1]).length)
    for i in range(n-1):
        for k in range(seg):
            F.append([i*seg+k,i*seg+(k+1)%seg,(i+1)*seg+(k+1)%seg,(i+1)*seg+k]); c=2*math.pi*R[i]/seg
            uv+=[(ls[i]/s+off[0],k*c/s+off[1]),(ls[i]/s+off[0],(k+1)*c/s+off[1]),(ls[i+1]/s+off[0],(k+1)*c/s+off[1]),(ls[i+1]/s+off[0],k*c/s+off[1])]
    if caps: F+=[list(range(seg))[::-1],[(n-1)*seg+k for k in range(seg)]]; uv+=[(off[0],off[1])]*(2*seg)
    o=raw('t',V,F,m,uv,tone(m,t),True)
    if caps:
        for f in list(o.data.polygons)[-2:]: f.use_smooth=False
    (D[g] if g in D else G[g]).append(o); return o
def shell(fn,nu,nv,th,m,edge=.003,mask=None,group='props',t=None,grain='u'):
    """bent plywood or stuffed leather: a surface fn(u,v) in my axes given a thickness and rounded rims"""
    us=np.linspace(-1,1,nu); vs=np.linspace(-1,1,nv); P=np.array([[fn(u,v) for u in us] for v in vs],float); V=[tuple(p) for r in P for p in r]; F=[[j*nu+i,j*nu+i+1,(j+1)*nu+i+1,(j+1)*nu+i] for j in range(nv-1) for i in range(nu-1)]
    lu=np.concatenate([[0],np.cumsum(np.linalg.norm(np.diff(P[nv//2],axis=0),axis=1))]); lv=np.concatenate([[0],np.cumsum(np.linalg.norm(np.diff(P[:,nu//2],axis=0),axis=1))]); s=SIZE.get(m,1); of=rng.uniform(0,1,2)
    uv=[]
    for f in F:
        for v in f: j,i=divmod(v,nu); uv.append((lu[i]/s+of[0],lv[j]/s+of[1]) if grain=='u' else (lv[j]/s+of[0],lu[i]/s+of[1]))
    o=raw('shell',V,F,m,uv,tone(m,t),True); bpy.context.view_layer.objects.active=o; bpy.ops.object.select_all(action='DESELECT'); o.select_set(True)
    a=o.modifiers.new('s','SOLIDIFY'); a.thickness=th; a.offset=0; a.use_even_offset=True; b=o.modifiers.new('b','BEVEL'); b.width=edge; b.segments=2; b.limit_method='ANGLE'; b.angle_limit=math.radians(50)
    for md in('s','b'): bpy.ops.object.modifier_apply(modifier=md)
    (D[group] if group in D else G[group]).append(o); return o
def lathe(c,prof,m,seg=20,axis=(0,1,0),t=None):
    """turned parts: prof = [(radius, height)]"""
    A=Vv(axis).normalized(); a=A.cross(Vv((1,0,.01))); a=a if a.length>.2 else A.cross(Vv((0,0,1))); a.normalize(); b=A.cross(a); V=[];F=[]
    for r,h in prof:
        for k in range(seg): th=2*math.pi*k/seg; V.append(tuple(Vv(c)+A*h+r*(math.cos(th)*a+math.sin(th)*b)))
    for i in range(len(prof)-1):
        for k in range(seg): F.append([i*seg+k,(i+1)*seg+k,(i+1)*seg+(k+1)%seg,i*seg+(k+1)%seg])
    F+=[list(range(seg)),[(len(prof)-1)*seg+k for k in range(seg)][::-1]]; o=raw('l',V,F,m,[(0,0)]*sum(map(len,F)),tone(m,t),True); o.data.polygons[-1].use_smooth=False; o.data.polygons[-2].use_smooth=False
    bm=bmesh.new(); bm.from_mesh(o.data); bmesh.ops.recalc_face_normals(bm,faces=bm.faces); bm.to_mesh(o.data); bm.free(); G['props'].append(o); return o
def join(obs,name,weighted=True):
    bpy.ops.object.select_all(action='DESELECT')
    for o in obs:o.select_set(True)
    bpy.context.view_layer.objects.active=obs[0]
    if len(obs)>1: bpy.ops.object.join()
    o=bpy.context.object; o.name=name; o.data.name=name
    if weighted: k=o.modifiers.new('w','WEIGHTED_NORMAL'); k.mode='FACE_AREA'; k.weight=100; k.keep_sharp=True; bpy.ops.object.modifier_apply(modifier='w')
    o.data.color_attributes.active_color=o.data.color_attributes['Col']; return o
def take_light(det,prox):
    """gives every corner of the joinery the place on the baked light map that belongs to the plain surface behind it"""
    from mathutils.bvhtree import BVHTree
    from mathutils.geometry import closest_point_on_tri, barycentric_transform
    pm=prox.data; pm.calc_loop_triangles(); lt=pm.loop_triangles; pv=[v.co.copy() for v in pm.vertices]; lm=pm.uv_layers['LM'].data; T=[tuple(t.vertices) for t in lt]; bvh=BVHTree.FromPolygons(pv,T)
    TU=[[Vv((*lm[l].uv,0)) for l in t.loops] for t in lt]; TN=[t.normal.copy() for t in lt]; TP=[t.polygon_index for t in lt]; by={}
    for i,p in enumerate(TP): by.setdefault(p,[]).append(i)
    dm=det.data; out=dm.uv_layers.new(name='LM'); buf=np.zeros(len(dm.loops)*2,'f4'); far=0
    key=lambda m,p:tuple(sorted(tuple(round(x,4) for x in m.vertices[v].co) for v in p.vertices)); same={}      # plain surfaces shown as they were baked: same corners, same place
    for q in pm.polygons: same.setdefault(key(pm,q),[]).append(q)
    for p in dm.polygons:
        c=p.center; n=p.normal; best=None
        tw=[q for q in same.get(key(dm,p),()) if q.normal.dot(n)>.5]
        if tw:
            at={tuple(round(x,4) for x in pm.vertices[pm.loops[l].vertex_index].co):lm[l].uv for l in tw[0].loop_indices}
            for li in p.loop_indices: buf[li*2],buf[li*2+1]=at[tuple(round(x,4) for x in dm.vertices[dm.loops[li].vertex_index].co)]
            continue
        for rad in(.03,.12,.5):
            for loc,nn,i,dist in bvh.find_nearest_range(c,rad):
                k=n.dot(TN[i])-dist*6
                if n.dot(TN[i])>.2 and (best is None or k>best[0]): best=(k,i)
            if best: break
        if not best: loc,nn,i,dist=bvh.find_nearest(c); best=(0,i); far+=1
        tr=by[TP[best[1]]]
        for li in p.loop_indices:
            v=dm.vertices[dm.loops[li].vertex_index].co; q=min(((closest_point_on_tri(v,*[pv[a] for a in T[i]]),i) for i in tr),key=lambda x:(x[0]-v).length_squared)
            u=barycentric_transform(q[0],*[pv[a] for a in T[q[1]]],*TU[q[1]]); buf[li*2]=u.x; buf[li*2+1]=u.y
    out.data.foreach_set('uv',buf); U=buf.reshape(-1,2); bad=0; dens=[]
    for p in dm.polygons:
        u=U[list(p.loop_indices)]; e=np.linalg.norm(u-np.roll(u,-1,0),axis=1).max(); q=np.array([dm.vertices[v].co for v in p.vertices]); l=np.linalg.norm(q-np.roll(q,-1,0),axis=1).max(); dens.append(e/max(l,1e-6))
    dens=np.array(dens); md=np.median(dens[dens>0]); bad=int((dens>md*3).sum()); print('map scale',round(float(md),4),'stretched faces',bad,[tuple(round(x,2) for x in dm.polygons[int(i)].center) for i in np.where(dens>md*3)[0][:6]]); print('light taken over',det.name,len(dm.polygons),'faces; no surface behind',far)
