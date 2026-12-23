import bpy,math,sys,json,numpy as np,os
T='/work/courtroom/tex/'; Q=os.environ.get('Q','draft')
bpy.ops.wm.read_factory_settings(use_empty=True); sc=bpy.context.scene
B=lambda x,y,z:(x,-z,y)                       # my axes (y up, z to the hall) -> blender
mats={}
def mat(n,color=(1,1,1),tex=None,nor=None,rough=.8,metal=0,emit=None,alpha=None,scale=1.6):
    m=bpy.data.materials.new(n); m.use_nodes=True; t=m.node_tree; p=next(x for x in t.nodes if x.type=='BSDF_PRINCIPLED')
    p.inputs['Base Color'].default_value=(*color,1); p.inputs['Roughness'].default_value=rough; p.inputs['Metallic'].default_value=metal
    if tex:
        i=t.nodes.new('ShaderNodeTexImage'); i.image=bpy.data.images.load(T+tex); t.links.new(i.outputs[0],p.inputs['Base Color'])
        if alpha=='tex': t.links.new(i.outputs[1],p.inputs['Alpha'])
    if nor:
        i=t.nodes.new('ShaderNodeTexImage'); i.image=bpy.data.images.load(T+nor); i.image.colorspace_settings.name='Non-Color'; k=t.nodes.new('ShaderNodeNormalMap'); t.links.new(i.outputs[0],k.inputs['Color']); t.links.new(k.outputs[0],p.inputs['Normal'])
    if emit: p.inputs['Emission Color'].default_value=(*emit[0],1); p.inputs['Emission Strength'].default_value=emit[1]
    if isinstance(alpha,float): p.inputs['Alpha'].default_value=alpha
    m['scale']=scale; mats[n]=m; return n
mat('wood',tex='wood.jpg',rough=.42); mat('slats',tex='slats.jpg',nor='slats_n.jpg',rough=.5); mat('panel',tex='panel.jpg',rough=.7,scale=2.4)
mat('brick',tex='brick.jpg',rough=.8,scale=1.4); mat('carpet',tex='carpet.jpg',rough=.95,scale=1.2); mat('hallfloor',tex='hallfloor.jpg',rough=.75,scale=2.0)
mat('plaster',tex='plaster.jpg',rough=.8,scale=3); mat('white',(.66,.64,.57),rough=.6); mat('oak',tex='oak.jpg',rough=.45,scale=1.4); mat('ceil_wood',tex='wood.jpg',rough=.6,scale=2.2)
mat('black',(.012,.012,.013),rough=.5); mat('lamp',(1,1,1),emit=((1,.93,.82),6)); mat('emblem',tex='emblem.png',rough=.5,alpha='tex'); mat('screen',(.82,.82,.80),rough=.7)
mat('frame',(.80,.79,.75),rough=.4); mat('door',(.33,.25,.18),rough=.6)
mat('beech',(.52,.27,.115),rough=.42); mat('hide',(.62,.58,.49),rough=.6); mat('steel',(.55,.55,.55),rough=.28,metal=1); mat('paper',(.85,.83,.77),rough=.9); mat('book1',(.09,.10,.14),rough=.7); mat('book2',(.24,.09,.07),rough=.7); mat('seatcloth',(.56,.51,.42),rough=.85); mat('glass',(.85,.93,.92),rough=.03,alpha=.10)
G={'stage':[], 'hall':[], 'props':[]}
def mesh(name,V,F,m,group,smooth=False,uvm=None):
    me=bpy.data.meshes.new(name); me.from_pydata([B(*v) for v in V],[],F); me.materials.append(mats[m]); me.validate(); me.update()
    ob=bpy.data.objects.new(name,me); sc.collection.objects.link(ob); s=mats[m]['scale']
    uv=me.uv_layers.new(name='UVMap')
    for p in me.polygons:
        n=p.normal; a=[abs(n.x),abs(n.y),abs(n.z)]; k=a.index(max(a)); p.use_smooth=smooth
        for li in p.loop_indices:
            if uvm: uv.data[li].uv=uvm[me.loops[li].vertex_index]; continue
            c=me.vertices[me.loops[li].vertex_index].co
            uv.data[li].uv=((c.y,c.z),(c.x,c.z),(c.x,c.y))[k]; uv.data[li].uv=[q/s for q in uv.data[li].uv]
    if group: G[group].append(ob)
    return ob
def box(x0,x1,y0,y1,z0,z1,m,g='stage',name='b',skip=''):
    V=[(x,y,z) for x in(x0,x1) for y in(y0,y1) for z in(z0,z1)]; F={'l':[0,1,3,2],'r':[4,6,7,5],'d':[0,4,5,1],'t':[2,3,7,6],'b':[0,2,6,4],'f':[1,5,7,3]}
    return mesh(name,V,[f for k,f in F.items() if k not in skip],m,g)
def wall(p,q,y0,y1,m,g,flip=False,sub=1):       # vertical quad between plan points
    V=[(p[0],y0,p[1]),(q[0],y0,q[1]),(q[0],y1,q[1]),(p[0],y1,p[1])]; return mesh('w',V,[[0,1,2,3][::-1] if flip else [0,1,2,3]],m,g)
def poly(P,y,m,g,down=False):
    V=[(x,y(x,z) if callable(y) else y,z) for x,z in P]; o=mesh('p',V,[list(range(len(V)))],m,g)
    if (o.data.polygons[0].normal.z<0)!=down: o.data.flip_normals()
    return o
def tube(path,r,m,g='props',seg=8):
    from mathutils import Vector as Vv
    V=[];F=[];n=len(path); P=[Vv(p) for p in path]
    for i,p in enumerate(P):
        d=(P[min(i+1,n-1)]-P[max(i-1,0)]).normalized(); a=d.cross(Vv((0,1,.01))); a=a if a.length>.2 else d.cross(Vv((1,0,0))); a.normalize(); b=d.cross(a)
        for k in range(seg): t=2*math.pi*k/seg; V.append(tuple(p+r*(math.cos(t)*a+math.sin(t)*b)))
    for i in range(n-1):
        for k in range(seg): F.append([i*seg+k,i*seg+(k+1)%seg,(i+1)*seg+(k+1)%seg,(i+1)*seg+k])
    F+= [list(range(seg))[::-1],[(n-1)*seg+k for k in range(seg)]]; o=mesh('t',V,F,m,g,True); return o
# ------------------------------------------------------------- stage shell, measured from two 1961 photographs (survey.py)
BZ=-5.4; CY=5.9; BW=4.9; HY=-.78
def arc(x,zc,ze,hw): r=((zc-ze)**2+hw**2)/(2*(zc-ze)); return zc-r+math.sqrt(r*r-x*x)
IN=lambda x:arc(x,3.62,1.9,7.5); OUT=lambda x:arc(x,4.75,2.95,8.6)
WX=lambda z:BW+(z-BZ)*(8.8-BW)/(3.2-BZ)
XE=8.04
def seg(p,q,w,y0,y1,m,g='stage',ext=0):                             # a board of width w standing on the line p-q
    p=np.array(p,float);q=np.array(q,float);d=(q-p)/np.linalg.norm(q-p);p=p-d*ext;q=q+d*ext;n=np.array([-d[1],d[0]])*w/2
    V=[(c[0],y,c[1]) for c in(p-n,p+n,q-n,q+n) for y in(y0,y1)]; o=mesh('seg',V,[[0,1,3,2],[4,6,7,5],[0,4,5,1],[2,3,7,6],[1,5,7,3],[0,2,6,4]],m,g)
    c=sum((v.co for v in o.data.vertices),o.data.vertices[0].co*0)/8
    for f in o.data.polygons:
        if (f.center-c).dot(f.normal)<0: f.flip()
    return o
poly([(-BW,BZ),(BW,BZ)]+[(x,IN(x)) for x in np.linspace(XE,-XE,40)],0,'carpet','stage')
wall((-BW,BZ),(BW,BZ),0,CY+.6,'panel','stage'); wall((-8.8,3.2),(-BW,BZ),HY-.2,CY+.9,'panel','stage'); wall((BW,BZ),(8.8,3.2),HY-.2,CY+.9,'panel','stage')
mesh('c',[(-BW-.1,CY-.1,BZ-.05),(BW+.1,CY-.1,BZ-.05),(8.9,CY+.9,3.2),(-8.9,CY+.9,3.2)],[[3,2,1,0]],'plaster','stage')
# ------------------------------------------------------------- middle tier, parapet, steps
M=.50; PZ=-1.05
poly([(-BW,BZ),(BW,BZ),(WX(PZ),PZ),(-WX(PZ),PZ)],M,'carpet','stage')
def parapet(x0,x1): box(x0,x1,.07,.545,PZ-.03,PZ+.05,'white'); box(x0,x1,0,.07,PZ-.03,PZ+.035,'black'); box(x0-.01,x1+.01,.545,.585,PZ-.05,PZ+.07,'wood')
parapet(-6.88,-.62); parapet(.62,6.88)
for i in range(3): box(-.6,.6,M/3*i,M/3*(i+1),PZ,PZ+1.0-.33*i,'carpet')
box(-.64,-.60,0,.545,PZ,PZ+.36,'white'); box(.60,.64,0,.545,PZ,PZ+.36,'white')
# ------------------------------------------------------------- the bench
D=1.08; JZ=-2.87; DS=.74
box(-2.84,2.84,M,D,BZ,JZ-.02,'carpet',skip='db')
for s in(-1,1): c,d=sorted((s*2.84,s*4.83)); box(c,d,M,DS,BZ,-3.96,'carpet',skip='db')
box(-2.84,2.84,M,.56,JZ-.02,JZ+.03,'black'); box(-2.84,2.84,.56,.80,JZ-.02,JZ+.05,'white'); box(-2.84,2.84,.80,1.80,JZ-.06,JZ+.06,'wood'); box(-2.80,2.80,1.80,1.87,JZ-.06,JZ,'black'); box(-2.88,2.88,1.87,1.98,JZ-.74,JZ+.10,'wood')
box(-2.84,-2.76,D,1.87,JZ-.70,JZ-.06,'wood'); box(2.76,2.84,D,1.87,JZ-.70,JZ-.06,'wood')
for s in(-1,1):                                                     # the lower desks at either end, whose clerks sat turned to the bench
    a,b=sorted((s*2.88,s*4.83)); box(a,b,M,DS+.02,-3.98,-3.90,'white'); box(a,b,DS+.02,1.50,-4.01,-3.92,'wood'); box(a,b,1.50,1.56,-4.05,-3.88,'wood')
    c,d=sorted((s*2.88,s*3.78)); box(c,d,1.48,1.53,-5.02,-4.01,'oak'); c,d=sorted((s*3.70,s*3.74)); box(c,d,DS,1.48,-5.0,-4.05,'wood')
# ------------------------------------------------------------- interpreters' and stenographers' desks: closed to the hall and to the middle of the floor
for s in(-1,1):
    x0,x1=sorted((s*1.53,s*3.04)); box(x0,x1,M,1.39,-1.46,-1.38,'wood'); box(x0,x1,1.39,1.43,-1.49,-1.35,'wood')
    c,d=sorted((s*1.53,s*1.61)); box(c,d,M,1.39,-2.80,-1.46,'wood'); c,d=sorted((s*1.50,s*1.64)); box(c,d,1.39,1.43,-2.80,-1.35,'wood')
    a,b=sorted((s*1.61,s*2.06)); box(a,b,1.25,1.30,-2.78,-1.46,'oak')
# ------------------------------------------------------------- counsel tables: the defence against the booth, the prosecution turned towards the witness
TZ0,TZ1=.68,1.36
def table(o,ang,L,W):
    c,s=math.cos(ang),math.sin(ang); f=lambda u,v:(o[0]+u*c-v*s,o[1]+u*s+v*c)
    seg(f(0,W/2),f(L,W/2),W,.72,.765,'oak'); seg(f(.06,W/2),f(L-.06,W/2),W-.14,.60,.72,'oak')
    for u in(.10,L-.10):
        for v in(.10,W-.10): seg(f(u-.025,v),f(u+.025,v),.05,0,.63,'oak')
    return f
T1=table((-3.60,TZ0),0,1.83,TZ1-TZ0); T2=table((-1.75,TZ0),0,1.72,TZ1-TZ0); PA=.145; T3=table((.80,.36),PA,2.62,.70)
box(.10,.52,.74,.78,.72,1.16,'oak','props')                          # the prosecutor's lectern on its own small table
for x in(.12,.46):
    for z in(.74,1.10): box(x,x+.04,0,.74,z,z+.04,'oak','props')
box(.13,.49,.78,1.08,.78,1.10,'wood','props'); mesh('lt',[(.10,1.13,.74),(.52,1.13,.74),(.52,1.06,1.16),(.10,1.06,1.16),(.10,1.08,.74),(.52,1.08,.74),(.52,1.03,1.16),(.10,1.03,1.16)],[[0,3,2,1],[4,5,6,7],[0,1,5,4],[2,3,7,6],[1,2,6,5],[3,0,4,7]],'wood','props')
# ------------------------------------------------------------- the booth: not square. Long side to the hall, tapering towards the court
F0=.42; R=1.03; TOP=2.70
FR,FL,RL,RR=(-3.62,.95),(-6.08,1.12),(-6.28,-.75),(-3.84,-.35); BQ=[FL,FR,RR,RL]
bx1=-3.62; bz0,bz1=-.55,1.03
def inset(P,d):
    c=np.mean(P,0); return [tuple(np.array(p)+(c-np.array(p))/np.linalg.norm(c-np.array(p))*d) for p in P]
BI=inset(BQ,.05)
for k in range(4): seg(BI[k],BI[(k+1)%4],.06,0,R,'wood',ext=.035)
poly(BI,F0,'carpet','stage')
for k in range(4): seg(BI[k],BI[(k+1)%4],.085,R,R+.05,'frame',ext=.045); seg(BI[k],BI[(k+1)%4],.06,TOP,TOP+.055,'frame',ext=.03)
lerp2=lambda p,q,t:(p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t)
for p in BI+[lerp2(BI[0],BI[1],t) for t in(1/3,2/3)]+[lerp2(BI[3],BI[2],.5)]: seg((p[0]-.026,p[1]),(p[0]+.026,p[1]),.052,R+.05,TOP,'frame')
seg(lerp2(BI[0],BI[1],.5),lerp2(BI[3],BI[2],.5),.04,TOP+.005,TOP+.045,'frame')
SH=[lerp2(BI[1],BI[0],.03),lerp2(BI[1],BI[0],.21),lerp2(BI[2],BI[3],.21),lerp2(BI[2],BI[3],.03)]
seg(lerp2(SH[0],SH[1],.5),lerp2(SH[3],SH[2],.5),.44,R-.02,R+.03,'wood',ext=-.03)   # shelf in front of the accused
# ------------------------------------------------------------- witness stand, at the end of the prosecution's table
WQ=[(3.42,-.15),(3.42,.72),(4.72,1.06),(4.72,-.15)]; WI=inset(WQ,.05); WF=.2; WH=1.0
poly(WI,WF,'carpet','stage')
for k in(0,1,3): seg(WI[k],WI[(k+1)%4],.07,0,WH,'wood',ext=.03); seg(WI[k],WI[(k+1)%4],.11,WH,WH+.04,'wood',ext=.05)
box(3.42,3.80,WH+.04,WH+.13,-.10,.66,'oak')
wx0=3.42
# ------------------------------------------------------------- the two curved balustrades and the ramp between
def curve(fn,x0,x1,y0,y1,th,m,g='stage',n=40):
    xs=np.linspace(x0,x1,n); V=[];uv=[];F=[]; L=0
    for i,x in enumerate(xs):
        z=fn(x); 
        if i: L+=math.hypot(x-xs[i-1],z-fn(xs[i-1]))
        for (dz,y,vv) in((0,y0,0),(0,y1,y1-y0),(-th,y1,y1-y0+th),(-th,y0,2*(y1-y0)+th)): V.append((x,y,z+dz)); uv.append((L/1.6,vv/1.6))
    for i in range(n-1):
        for k in range(3): a=i*4+k; F.append([a,a+4,a+5,a+1])
    F+= [[0,1,2,3],[(n-1)*4+k for k in(3,2,1,0)]]; return mesh('curve',V,F,m,g,False,uv)
curve(IN,-XE,XE,HY-.1,.88,.07,'slats'); curve(IN,-XE,XE,.88,.94,.13,'wood')
curve(OUT,-7.2,8.66,HY,.30,.07,'slats'); curve(OUT,-7.2,8.66,.30,.36,.13,'wood')
xs=np.linspace(-8.8,8.8,30)
def strip(f0,f1,y,m,g):
    V=[];F=[]
    for x in xs: V+=[(x,y,f0(x)),(x,y,f1(x))]
    for i in range(len(xs)-1): F.append([2*i,2*i+1,2*i+3,2*i+2])
    o=mesh('s',V,F,m,g); return o
xs=np.linspace(-XE,XE,30)
strip(lambda x:IN(x)-.02,lambda x:OUT(x)+.0,HY+.22,'hallfloor','hall')
# ------------------------------------------------------------- hall
HX=11.2; HB=25.0; fl=lambda z:HY+max(0,z-7.2)*.125
mesh('hf',[(-HX,HY,.8),(HX,HY,.8),(HX,HY,7.2),(-HX,HY,7.2)],[[3,2,1,0]],'hallfloor','hall')
mesh('hf2',[(-HX,HY,7.2),(HX,HY,7.2),(HX,fl(HB),HB),(-HX,fl(HB),HB)],[[3,2,1,0]],'hallfloor','hall')
for s in(-1,1):
    f=s>0
    wall((s*HX,6.6),(s*8.8,3.2),HY-.2,7.6,'panel','hall',f); wall((s*(HX-.5),8.6),(s*(HX-.5),6.6),HY-.2,8,'brick','hall',f); wall((s*(HX-.5),6.6),(s*HX,6.6),HY-.2,8,'brick','hall',f); wall((s*HX,8.6),(s*(HX-.5),8.6),HY-.2,8,'brick','hall',f); wall((s*HX,HB),(s*HX,8.6),HY-.2,8.4,'brick' if s<0 else 'plaster','hall',f)
    # camera slots in the side walls and brick pier
    dx,dz=(HX-8.8),3.4; 
    def slot(t0,t1,y0,y1,s=s):
        P=[(8.8+dx*t,3.2+dz*t) for t in(t0,t1)]; n=(-dz/math.hypot(dx,dz)*.02,dx/math.hypot(dx,dz)*.02*-1)
        wall((s*(P[1][0]-.03),P[1][1]-.02),(s*(P[0][0]-.03),P[0][1]-.02),y0,y1,'black','hall',s>0)
    for y in(1.0,2.6): a,b=sorted((s*(HX-.5),s*(HX-.53))); box(a,b,y,y+.42,7.3,7.75,'black','hall')
    a,b=sorted((s*HX,s*(HX-.06))); box(a,b,HY+.2,HY+2.5,9.0,10.5,'door','hall')
    a,b=sorted((s*HX,s*(HX-1.7))); box(a,b,3.5,4.45,8.7,15.5,'slats','hall')   # side gallery
wall((HX,HB),(-HX,HB),0,8.6,'plaster','hall')
box(-HX,HX,4.0,4.95,19.6,19.75,'slats','hall'); mesh('balc',[(-HX,4.0,19.7),(HX,4.0,19.7),(HX,5.0,HB),(-HX,5.0,HB)],[[0,1,2,3]],'plaster','hall'); mesh('balct',[(-HX,4.1,19.7),(HX,4.1,19.7),(HX,5.6,HB),(-HX,5.6,HB)],[[3,2,1,0]],'hallfloor','hall')
# hall ceiling: dark boarded wood, bowed; proscenium edge
V=[];F=[];n=18
for i in range(n):
    z=2.9+(HB-2.9)*i/(n-1); y=6.75+1.5*math.sin(min(1,(z-2.9)/12)*math.pi/2)
    V+=[(-HX-.1,y,z),(HX+.1,y,z)]
mesh('hc',V,[[2*i,2*i+1,2*i+3,2*i+2] for i in range(n-1)],'ceil_wood','hall',True)
mesh('pro',[(-HX,CY+.75,2.9),(HX,CY+.75,2.9),(HX,7.0,2.9),(-HX,7.0,2.9)],[[0,1,2,3]],'ceil_wood','hall')
lights=[]
for z,xsn in((5.2,(-7,-3.5,0,3.5,7)),(9.5,(-7.5,-2.5,2.5,7.5)),(14,(-7.5,-2.5,2.5,7.5)),(18,(-7.5,-2.5,2.5,7.5))):
    y=6.75+1.5*math.sin(min(1,(z-2.9)/12)*math.pi/2)-.10
    for x in xsn:
        V=[(x,y,z)]+[(x+.2*math.cos(t),y,z+.2*math.sin(t)) for t in np.linspace(0,2*math.pi,20,endpoint=False)]
        o=mesh('dl',V,[[0,1+(k+1)%20,1+k] for k in range(20)],'lamp','props'); 
        if o.data.polygons[0].normal.z>0:o.data.flip_normals()
        lights.append((x,y-.05,z))
# ------------------------------------------------------------- hanging light bars
for z,y in((-4.4,4.55),(-3.3,4.75),(-2.0,4.95),(-.4,5.15)):
    for k in range(4):
        x0=-5.2+k*2.65; box(x0,x0+2.58,y,y+.09,z,z+.15,'black','props'); box(x0+.03,x0+2.55,y+.092,y+.10,z+.03,z+.12,'lamp','props',skip='dlrfb')
        for x in(x0+.2,x0+2.38): tube([(x,y+.09,z+.075),(x,CY+.5,z+.075)],.008,'steel',seg=5)
# emblem, screen, microphones, papers, lamps
mesh('emblem',[(-.44,2.80,BZ+.045),(.44,2.80,BZ+.045),(.44,3.90,BZ+.045),(-.44,3.90,BZ+.045)],[[0,1,2,3]],'emblem','props',False,[(0,0),(1,0),(1,1),(0,1)])
box(-.40,.40,2.98,3.86,BZ,BZ+.04,'black','props')
def mic(x,y,z,dx,dz,h=.36,double=False):
    L=math.hypot(dx,dz) or 1; dx/=L;dz/=L
    V=[(x,y,z)]; tube([(x,y,z),(x,y+.02,z)],.065,'black',seg=16)
    p=[(x+dx*.16*t**2.4,y+h*t,z+dz*.16*t**2.4) for t in np.linspace(0,1,8)]; tube(p,.006,'steel',seg=6)
    e=p[-1]; 
    for o in((-.03,.03) if double else(0,)): tube([(e[0]-dz*o,e[1]-.005,e[2]+dx*o),(e[0]+dx*.12-dz*o*1.6,e[1]+.03,e[2]+dz*.12+dx*o*1.6)],.017,'steel',seg=10)
JX=(-1.38,0,1.38)
for x in JX: mic(x-.28,1.98,JZ-.12,0,-1,.30,True)
for z in(-1.78,-2.4): mic(-1.72,1.30,z+.16,-1,0); mic(1.72,1.30,z+.16,1,0)
mic(-1.95,.765,.82,0,1,.42,True); mic(.31,1.12,.80,0,1,.34,True); mic(*(lambda p:(p[0],.765,p[1]))(T3(1.7,.14)),0,1,.42,True)
mic(-3.95,R+.03,.52,-1,0,.42,True); mic(3.60,WH+.13,.30,1,0,.36,True)
rng=np.random.default_rng(11)
def sheet(x,y,z,w=.21,d=.297,h=.004,m='paper'):
    a=rng.uniform(-.25,.25); c,s=math.cos(a),math.sin(a); V=[(x+c*i-s*j,y+k,z+s*i+c*j) for i in(-w/2,w/2) for k in(0,h) for j in(-d/2,d/2)]
    mesh('ps',V,[[0,1,3,2],[4,6,7,5],[2,3,7,6],[0,2,6,4],[1,5,7,3]],m,'props')
for x in JX:
    for k in range(3): sheet(x+rng.uniform(-.3,.35),1.98,JZ-.36+rng.uniform(-.08,.08),h=rng.uniform(.003,.03))
def books(x,y,z,n):                                                 # law reports stacked flat
    for k in range(n): w=.17+.02*(k%2); box(x-w,x+w*.9,y+.045*k,y+.045*(k+1)-.004,z-.12+.01*(k%3),z+.12,['book2','paper','book1','paper'][k%4],'props')
books(.72,1.98,JZ-.30,5); books(2.15,1.98,JZ-.32,3); books(2.52,1.98,JZ-.30,4)
for x in(-3.2,-2.75,-2.35,-1.6,-1.3,-.7): sheet(x,.765,1.02+rng.uniform(-.1,.12),h=rng.choice([.004,.012,.035]))
for u in(.3,.62,.95,1.25,1.6,1.9,2.25): p=T3(u,.38+rng.uniform(-.08,.1)); sheet(p[0],.765,p[1],h=rng.choice([.004,.012,.035]))
for z in(-1.72,-1.95,-2.35,-2.6): sheet(-1.83,1.30,z,.297,.21); sheet(1.83,1.30,z,.297,.21)
for s in(-1,1): sheet(s*3.45,1.53,-4.5,.297,.21); sheet(s*3.3,1.53,-4.25,.297,.21,.02)
sheet(3.62,WH+.13,.08); sheet(-3.98,R+.03,.05,h=.03); sheet(.31,1.10,.96)
u=.1
for k in range(8):                                                 # the prosecution's row of binders
    w=rng.uniform(.045,.08); seg(T3(u,.13),T3(u+w-.004,.13),.24,.765,.765+rng.uniform(.27,.32),['book1','book2','paper','book1'][k%4],'props'); u+=w
# glass of the booth and prototypes for chairs
mat('frost',(.86,.90,.87),rough=.7,alpha=.55)
glass=[]; frost=[mesh('fr',[(p[0],TOP+.057,p[1]) for p in BI],[[0,1,2,3]],'frost',None)]
for k in range(4):
    p,q=BI[k],BI[(k+1)%4]; glass.append(mesh('g',[(p[0],R+.05,p[1]),(q[0],R+.05,q[1]),(q[0],TOP,q[1]),(p[0],TOP,p[1])],[[0,1,2,3]],'glass',None))
def join(obs,name):
    bpy.ops.object.select_all(action='DESELECT')
    for o in obs:o.select_set(True)
    bpy.context.view_layer.objects.active=obs[0]; bpy.ops.object.join(); o=bpy.context.object; o.name=name; o.data.name=name; return o
def proto(name,fn):
    k=len(G['props']); fn(); obs=G['props'][k:]; del G['props'][k:]; return join(obs,name)
def cushion(x0,x1,y0,y1,z0,z1,m,r=.03):
    o=box(x0,x1,y0,y1,z0,z1,m,'props'); b=o.modifiers.new('b','BEVEL'); b.width=r; b.segments=3; bpy.context.view_layer.objects.active=o; o.select_set(True); bpy.ops.object.modifier_apply(modifier='b')
    for p in o.data.polygons:p.use_smooth=True
    bpy.ops.object.select_all(action='DESELECT'); return o
def slant(o,y0,k):                                                  # lean the back rest
    for v in o.data.vertices:
        if v.co.z>y0: v.co.y+=(v.co.z-y0)*k
def c_counsel():
    cushion(-.24,.24,.43,.46,-.22,.24,'beech',.012); slant(cushion(-.23,.23,.64,.86,-.27,-.245,'beech',.01),.5,.22)
    for x in(-.25,.25): tube([(x,0,.22),(x,.44,.20),(x,.64,.20)],.016,'beech'); tube([(x,0,-.30),(x,.44,-.22),(x,.87,-.32)],.016,'beech'); tube([(x,.645,.24),(x,.66,.0),(x,.67,-.27)],.02,'beech'); tube([(x,.41,.2),(x,.41,-.22)],.013,'beech')
def c_judge():
    cushion(-.27,.27,.42,.52,-.25,.27,'hide',.04); slant(cushion(-.26,.26,.50,1.38,-.31,-.23,'hide',.035),.5,.13)
    for x in(-.29,.29): tube([(x,.0,.2),(x,.68,.2),(x,.70,-.26)],.02,'beech'); tube([(x,0,-.25),(x,.7,-.27)],.02,'beech')
def c_seat():
    cushion(-.245,.245,.40,.47,-.20,.26,'seatcloth',.03); slant(cushion(-.245,.245,.46,.90,-.27,-.21,'seatcloth',.025),.45,.2)
    for x in(-.268,.268): box(x-.012,x+.012,0,.62,-.16,.10,'black','props'); box(x-.022,x+.022,.62,.65,-.24,.22,'beech','props')
P={'chair_counsel':proto('chair_counsel',c_counsel),'chair_judge':proto('chair_judge',c_judge),'seat':proto('seat',c_seat)}
def put(kind,x,y,z,ry,name):
    o=bpy.data.objects.new(name,P[kind].data); sc.collection.objects.link(o); o.location=B(x,y,z); o.rotation_euler=(0,0,ry); return o
CH=[]; H=math.pi/2
CH+=[put('chair_judge',x,D,-4.02,0,f'cj{i}') for i,x in enumerate(JX)]
CH+=[put('chair_counsel',x,0,1.80,math.pi,f'cc{i}') for i,x in enumerate((-3.15,-2.4,-1.55,-.75))]
CH+=[put('chair_counsel',T3(u,1.14)[0],0,T3(u,1.14)[1],math.pi-PA,f'cc{i+4}') for i,u in enumerate((.42,1.05,1.68,2.31))]
CH+=[put('chair_counsel',s*2.48,M,z,-s*H,f'cd{i}') for i,(s,z) in enumerate(((-1,-1.80),(-1,-2.42),(1,-1.80),(1,-2.42)))]
CH+=[put('chair_counsel',s*4.2,DS,-4.5,-s*H,f'cw{i}') for i,s in enumerate((-1,1))]
CH+=[put('chair_counsel',x,y,z,r,f'cg{i}') for i,(x,y,z,r) in enumerate(((-5.55,F0,-.22,H),(-5.5,F0,.62,H),(-4.55,F0,.25,H),(-3.35,0,-.62,.3),(4.25,WF,.30,-H),(5.75,0,-.2,-.75)))]
# seats of the hall: plain boxes stand in for them while the light is baked
occ=[]
for r in range(16):
    z=7.6+r*.98
    for a,b in((-9.6,-4.7),(-3.6,3.6),(4.7,9.6)):
        occ.append(box(a,b,fl(z)+.36,fl(z)+.47,z-.25,z+.2,'seatcloth',None)); occ.append(box(a,b,fl(z)+.4,fl(z)+.9,z+.2,z+.28,'seatcloth',None))
stage=join(G['stage'],'stage'); hall=join(G['hall'],'hall'); props=join(G['props'],'props'); gl=join(glass,'booth_glass')
for k in P: P[k].hide_render=True; P[k].location=(0,60,0)
# ------------------------------------------------------------- light
def area(x,y,z,sx,sy,pw,rot,col=(1,.94,.85)):
    l=bpy.data.lights.new('a','AREA'); l.shape='RECTANGLE'; l.size=sx; l.size_y=sy; l.energy=pw; l.color=col; o=bpy.data.objects.new('a',l); sc.collection.objects.link(o); o.location=B(x,y,z); o.rotation_euler=rot; return o
for z,y in((-4.4,4.55),(-3.3,4.75),(-2.0,4.95),(-.4,5.15)):
    area(0,y+.13,z+.075,10.4,.1,95,(math.pi,0,0)); area(0,y-.02,z+.075,10.4,.1,70,(0,0,0))
def spot(x,y,z,tx,ty,tz,pw,ang,blend=.6,rad=.12,col=(1,.92,.80)):
    from mathutils import Vector as Vv
    l=bpy.data.lights.new('s','SPOT'); l.energy=pw; l.spot_size=ang; l.spot_blend=blend; l.shadow_soft_size=rad; l.color=col; o=bpy.data.objects.new('s',l); sc.collection.objects.link(o); o.location=B(x,y,z); o.rotation_euler=(Vv(B(tx,ty,tz))-Vv(B(x,y,z))).to_track_quat('-Z','Y').to_euler(); return o
for k in range(5): x=-4+2*k; spot(x,5.6,BZ+.65,x,0,BZ+.05,130,1.5,.7,.05)       # the scalloped wash on the back wall
for x,y,z in lights: spot(x,y,z,x,0,z,120 if z<6 else 85,2.2,1,.18)
KEY=[spot(x,6.5,6.2,tx,.8,-1.2,900,1.15,.8,.1) for x,tx in((-5.2,-1.5),(5.2,1.5))]
w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[1].default_value=0
sc.render.engine='CYCLES'; sc.cycles.device='CPU'; sc.cycles.max_bounces=7; sc.cycles.diffuse_bounces=6
gl.hide_render=True; frost[0].hide_render=True; frost[0].name='booth_roof'
if Q=='look':
    sc.cycles.samples=24; sc.cycles.use_denoising=True; sc.render.resolution_x=1100; sc.render.resolution_y=640; cam=bpy.data.cameras.new('c'); co=bpy.data.objects.new('c',cam); sc.collection.objects.link(co); sc.camera=co; cam.lens=26
    from mathutils import Vector as Vv
    sc.view_settings.view_transform='AgX'
    for i,(p,t) in enumerate((((-7.2,4.45,14.0),(-.6,1.0,-.6)),((7.6,5.0,6.2),(-1.6,.9,-1.3)))):
        co.location=B(*p); co.rotation_euler=(Vv(B(*t))-Vv(B(*p))).to_track_quat('-Z','Y').to_euler(); sc.render.filepath=f'/work/courtroom/look{i}.png'; bpy.ops.render.render(write_still=True)
    sys.exit()
# ------------------------------------------------------------- bake
RES=int(os.environ.get('RES','2048')); SP=int(os.environ.get('SP','96'))
only=os.environ.get('ONLY','stage,hall').split(',')
for o in(stage,hall):
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active=o
    lm=o.data.uv_layers.new(name='LM'); o.data.uv_layers.active=lm
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=math.radians(50),island_margin=.0025,area_weight=0); bpy.ops.uv.pack_islands(margin=.003,rotate=True); bpy.ops.object.mode_set(mode='OBJECT')
def bake(o,tag,filt,only_key=False):
    im=bpy.data.images.new(tag,RES,RES,float_buffer=True); 
    for s in o.material_slots:
        t=s.material.node_tree; n=t.nodes.new('ShaderNodeTexImage'); n.image=im; n.name='BAKE'; t.nodes.active=n
        u=t.nodes.new('ShaderNodeUVMap'); u.uv_map='LM'; t.links.new(u.outputs[0],n.inputs[0])
        for q in t.nodes:                                  # colour textures keep using the first UV set
            if q.type=='TEX_IMAGE' and q.name!='BAKE' and not q.inputs[0].is_linked: v=t.nodes.new('ShaderNodeUVMap'); v.uv_map='UVMap'; t.links.new(v.outputs[0],q.inputs[0])
    for l in bpy.data.objects:
        if l.type=='LIGHT': l.hide_render=only_key and l not in KEY
    mats['lamp'].node_tree.nodes
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active=o
    sc.cycles.samples=SP if not only_key else 32; sc.render.bake.margin=6; sc.render.bake.use_pass_color=False
    bpy.ops.object.bake(type='DIFFUSE',pass_filter=filt,margin=6)
    a=np.empty(RES*RES*4,'f4'); im.pixels.foreach_get(a); a=a.reshape(RES,RES,4)[::-1,:,:3].copy()
    for s in o.material_slots:
        t=s.material.node_tree; [t.nodes.remove(n) for n in list(t.nodes) if n.name.startswith('BAKE')]
    return a
if os.environ.get('BAKE','1')=='1':
    for o in(stage,hall):
        if o.name not in only: continue
        full=bake(o,'f',{'DIRECT','INDIRECT'}); key=bake(o,'k',{'DIRECT'},True); np.savez_compressed(f'/work/courtroom/build/lm_{o.name}.npz',full=full.astype('f2'),key=key.astype('f2')); print('baked',o.name,full.mean(),key.mean(),np.percentile(full,99.5))
if os.environ.get('EXPORT'):
    for o in occ: bpy.data.objects.remove(o)
    for o in list(bpy.data.objects):
        if o.type=='LIGHT': bpy.data.objects.remove(o)
    for o in(stage,hall): o.data.uv_layers.active=o.data.uv_layers['UVMap']; o.data.uv_layers['UVMap'].active_render=True
    for k in P: P[k].hide_render=False; P[k].location=(0,0,0)
    bpy.ops.export_scene.gltf(filepath='/work/courtroom/build/room_raw.glb',export_format='GLB',export_yup=True,export_apply=False,export_image_format='AUTO')
