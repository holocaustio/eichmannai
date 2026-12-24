"""Builds rigged figures from the CC0 MakeHuman base -> people.glb"""
import json,struct,sys,os,numpy as np
from pack import load,A
from PIL import Image
BM,BA=load('base.pack'); TM,TA=load('targets.pack'); T=TM['targets']
CAT=json.load(open(A+'catalog.json')); 
BASE=BA['positions'].reshape(-1,3).astype(float); BV=BA['faceVerts'].reshape(-1,4); BU=BA['faceUVs'].reshape(-1,4); BUV=BA['uvs'].reshape(-1,2)
bones=BM['bones']; bidx={b['name']:i for i,b in enumerate(bones)}; par={b['name']:b['parent'] for b in bones}
KEEP=['root','spine05','spine04','spine03','spine02','spine01','neck01','neck02','neck03','head','jaw','eye.L','eye.R']
for s in 'LR': KEEP+=[f'{n}.{s}' for n in ('clavicle','shoulder01','upperarm01','upperarm02','lowerarm01','lowerarm02','wrist','pelvis','upperleg01','upperleg02','lowerleg01','lowerleg02','foot')]+[f'finger{i}-{j}.{s}' for i in range(1,6) for j in (1,2,3)]
def up(n):
    while n not in KEEP: n=par[n]
    return n
def kpar(n):
    p=par[n]; return up(p) if p else None
# parents first
order=[]; 
def visit(n):
    if n in order: return
    p=kpar(n); 
    if p: visit(p)
    order.append(n)
for k in KEEP: visit(k)
J={n:i for i,n in enumerate(order)}
W=np.zeros((len(BASE),len(order)))
for v in range(len(BASE)):
    for k in range(BA['wOff'][v],BA['wOff'][v+1]): W[v,J[up(bones[BA['wBone'][k]]['name'])]]+=BA['wVal'][k]
s=W.sum(1); W[s==0,J['root']]=1; W/=W.sum(1,keepdims=True)

def u16(lo,hi): return (lo.astype(np.uint32)|(hi.astype(np.uint32)<<8))
_enc=None
def target(name):
    """delta for a target. detect encoding once"""
    o,n,sc=T[name]; sl=slice(o,o+n)
    idx=DEC_IDX(sl); d=np.stack([DEC(TA[c+'lo'][sl],TA[c+'hi'][sl]) for c in 'xyz'],1)*sc
    return idx,d
def zig(lo,hi):
    v=u16(lo,hi); return ((v>>1).astype(int)^-(v&1).astype(int))
def two(lo,hi): return (np.cumsum(u16(lo,hi).astype(np.int64))&65535).astype(np.uint16).astype(np.int16).astype(int)
DEC=two
def DEC_IDX(sl):
    return np.cumsum(TA['idx'][sl].astype(int))
def morph(spec):
    P=BASE.copy()
    for name,w in spec.items():
        if abs(w)<1e-4: continue
        i,d=target(name); np.add.at(P,i,d*w)
    return P
def lerp3(v,lo,mid,hi):
    return {lo:max(0,1-2*v),mid:1-abs(2*v-1),hi:max(0,2*v-1)}
def macros(sex,old,weight=.5,muscle=.5,height=.5):
    t={}
    def add(n,w):
        if n in T and w>1e-4: t[n]=t.get(n,0)+w
    for age,aw in(('young',1-old),('old',old)):
        add(f'macrodetails/caucasian-{sex}-{age}',aw)
        for m,mw in lerp3(muscle,'minmuscle','averagemuscle','maxmuscle').items():
            for g,gw in lerp3(weight,'minweight','averageweight','maxweight').items():
                add(f'macrodetails/universal-{sex}-{age}-{m}-{g}',aw*mw*gw)
                h='maxheight' if height>.5 else 'minheight'
                add(f'macrodetails/height/{sex}-{age}-{m}-{g}-{h}',aw*mw*gw*abs(2*height-1))
    return t
def det(**k):
    out={}
    for n,v in k.items():
        cat,n2=n.split('__'); n2=n2.replace('_','-')
        for c in T:
            if c.startswith(cat+'/'):
                b=c.split('/')[1]; 
                for side in('','l-','r-'):
                    for lo,hi in(('decr','incr'),('down','up'),('in','out'),('concave','convex'),('backward','forward')):
                        if b==f'{side}{n2}-{lo}' and v<0: out[c]=-v
                        if b==f'{side}{n2}-{hi}' and v>0: out[c]=v
                    if b==f'{side}{n2}': out[c]=v
    if not out: print('no targets matched',k)
    return out
def fit(f,P):
    m,a=load(f); r=a['refs'].reshape(-1,3); w=a['weights'].reshape(-1,3); o=a['offsets'].reshape(-1,3).copy().astype(float)
    for ax,sc in enumerate(m['scale'] or []):
        if sc is None: o[:,ax]*=1; continue
        i,j,d=sc; o[:,ax]*=abs(P[i,ax]-P[j,ax])/d
    V=(P[r]*w[...,None]).sum(1)+o; WW=(W[r]*w[...,None]).sum(1); WW=np.clip(WW,0,None); WW/=WW.sum(1,keepdims=True)
    return m,V,WW,a
def quads(fv,fu,keep=None):
    if keep is not None: fv=fv[keep]; fu=fu[keep]
    t=np.concatenate([fv[:,[0,1,2]],fv[:,[0,2,3]]]); u=np.concatenate([fu[:,[0,1,2]],fu[:,[0,2,3]]])
    ok=(t[:,0]!=t[:,1])&(t[:,1]!=t[:,2])&(t[:,0]!=t[:,2]); return t[ok],u[ok]
def faces(a): 
    s=a['faceSizes']; assert set(np.unique(s))<={3,4},np.unique(s)
    if (s==4).all(): return a['faceVerts'].reshape(-1,4),a['faceUVs'].reshape(-1,4)
    if len(a['faceVerts'])==4*len(s): return a['faceVerts'].reshape(-1,4),a['faceUVs'].reshape(-1,4)
    o=np.concatenate([[0],np.cumsum(s)]); F=[];U=[]
    for i,k in enumerate(s):
        q=list(a['faceVerts'][o[i]:o[i+1]]);w=list(a['faceUVs'][o[i]:o[i+1]])
        if k==3:q.append(q[2]);w.append(w[2])
        F.append(q);U.append(w)
    return np.array(F),np.array(U)
def normals(V,tri):
    n=np.cross(V[tri[:,1]]-V[tri[:,0]],V[tri[:,2]]-V[tri[:,0]]); N=np.zeros_like(V)
    for k in range(3): np.add.at(N,tri[:,k],n)
    return N/np.maximum(np.linalg.norm(N,axis=1,keepdims=True),1e-9)
def subdiv(V,w,U,t,u):
    def mid(X,t,extra=None):
        e=np.sort(np.concatenate([t[:,[0,1]],t[:,[1,2]],t[:,[2,0]]]),1); q,inv=np.unique(e,axis=0,return_inverse=True); inv=inv.reshape(-1); n=len(t); o=len(X)
        a,b,c=[o+inv[i*n:(i+1)*n] for i in range(3)]
        T=np.concatenate([np.c_[t[:,0],a,c],np.c_[a,t[:,1],b],np.c_[c,b,t[:,2]],np.c_[a,b,c]]); return q,T
    q,T=mid(V,t); q2,T2=mid(U,u)
    return np.concatenate([V,V[q].mean(1)]),np.concatenate([w,w[q].mean(1)]),np.concatenate([U,U[q2].mean(1)]),T,T2
def round_(V,w,U,t,u,k=.7):
    """one level of phong tessellation: midpoints are lifted on to the curved surface, corners stay where they are"""
    N=normals(V,t); V2,w2,U2,t2,u2=subdiv(V,w,U,t,u); e=np.sort(np.concatenate([t[:,[0,1]],t[:,[1,2]],t[:,[2,0]]]),1); q=np.unique(e,axis=0); a,b=V[q[:,0]],V[q[:,1]]; na,nb=N[q[:,0]],N[q[:,1]]; m=(a+b)/2
    pa=m-((m-a)*na).sum(1)[:,None]*na; pb=m-((m-b)*nb).sum(1)[:,None]*nb; L=((a-b)**2).sum(1)**.5; ok=((na*nb).sum(1)>.35)[:,None]; V2[len(V):]=np.where(ok,m*(1-k)+k*(pa+pb)/2,m); return V2,w2,U2,t2,u2
def cavity(X,tri,k=60.,it=10):
    """shade kept in folds, under lapels and along seams: how far a point lies below the smoothed surface (metres)"""
    h=((X-smooth(X,tri,it,.5))*normals(X,tri)).sum(1); h=smooth(np.repeat(h[:,None],3,1),tri,1,.4)[:,0]; return np.clip(1+k*h,.35,1.25)
def smooth(V,tri,it=2,lam=.5):
    e=np.concatenate([tri[:,[0,1]],tri[:,[1,2]],tri[:,[2,0]]]); e=np.concatenate([e,e[:,::-1]])
    for _ in range(it):
        S=np.zeros_like(V); c=np.zeros(len(V)); np.add.at(S,e[:,0],V[e[:,1]]); np.add.at(c,e[:,0],1); m=c>0
        V=V.copy(); V[m]=V[m]*(1-lam)+lam*S[m]/c[m][:,None]
    return V
def tile(tex,dy=None): return tex

# ---- small rigid props, in head space ----
def tube(path,r,seg=8,closed=False):
    path=np.array(path,float); n=len(path); V=[];F=[]
    for i,p in enumerate(path):
        d=(path[(i+1)%n]-path[i-1]) if closed or 0<i<n-1 else (path[1]-path[0] if i==0 else path[-1]-path[-2])
        d/=np.linalg.norm(d)+1e-9; a=np.cross(d,[0,1,0.01]); 
        if np.linalg.norm(a)<.2:a=np.cross(d,[1,0,0])
        a/=np.linalg.norm(a); b=np.cross(d,a)
        for k in range(seg): t=2*np.pi*k/seg; V.append(p+r*(np.cos(t)*a+np.sin(t)*b))
    for i in range(n if closed else n-1):
        for k in range(seg):
            a=i*seg+k;b=i*seg+(k+1)%seg;c=((i+1)%n)*seg+k;d=((i+1)%n)*seg+(k+1)%seg; F+=[[a,c,b],[b,c,d]]
    return np.array(V),np.array(F)
def merge(parts):
    V=[];F=[];o=0
    for v,f in parts: V.append(v);F.append(f+o);o+=len(v)
    return np.concatenate(V),np.concatenate(F)
def loft(rings,cap0=False,cap1=False):
    n=len(rings[0]);V=np.concatenate(rings);F=[]
    for i in range(len(rings)-1):
        for k in range(n):
            a=i*n+k;b=i*n+(k+1)%n;c=a+n;d=b+n;F+=[[a,b,c],[b,d,c]]
    for cap,i in((cap0,0),(cap1,len(rings)-1)):
        if cap:
            V=np.concatenate([V,rings[i].mean(0)[None]]);c=len(V)-1
            for k in range(n): f=[i*n+k,i*n+(k+1)%n,c]; F.append(f[::-1] if i==0 else f)
    return V,np.array(F)

LIKE={}
class Fig:
    def __init__(s,name): s.name=name; s.parts=[]
    def add(s,mat,V,tri,uv=None,uvt=None,w=None,bone=None,N=None,uv2=None,uv2t=None):
        if N is None:N=normals(V,tri)
        if w is None: w=np.zeros((len(V),len(order))); w[:,J[bone]]=1
        if uv is None: uv=np.c_[V[:,0]+V[:,2]*.6,V[:,1]]*.9; uvt=tri
        key=(tri.reshape(-1).astype(np.int64)*(len(uv)+1)+uvt.reshape(-1))*(1 if uv2 is None else len(uv2)+1)+(0 if uv2 is None else uv2t.reshape(-1)); k,first,inv=np.unique(key,return_index=True,return_inverse=True)
        vi=tri.reshape(-1)[first]; ui=uvt.reshape(-1)[first]
        s.last=vi; s.parts.append(dict(mat=mat,p=V[vi],n=N[vi],uv=np.c_[uv[ui,0],1-uv[ui,1]],w=w[vi],i=inv.reshape(-1)))
        if uv2 is not None: u2=uv2t.reshape(-1)[first]; s.parts[-1]['uv2']=np.c_[uv2[u2,0],1-uv2[u2,1]]

def eye_y(P): return P[BM['joints']['eye.L____head']].mean(0)[1]
def build(name,sex='male',old=.4,weight=.5,muscle=.5,height=.5,face={},skin=None,eyes='brown',hair=None,haircol='dark',fringe=False,outfit='toigo_male_double-breasted_suit',cloth='suit',shoes='shoes03',brow='eyebrow010',browcol='dark',robe=False,glasses=None,phones=False,cap=None,full=True,like=None,kippah=False,head=None):
    P=morph({**macros(sex,old,weight,muscle,height),**face})
    if like:
        P,LIKE[name]=like(macros(sex,old,weight,muscle,height)); skin='@'+name
        if face: P=P+morph({**macros(sex,old,weight,muscle,height),**face})-morph(macros(sex,old,weight,muscle,height))
    if like:
        import shape as SH
        P=SH.warp(P,name,bool(hair) and name not in SH.HC)
        if name=='halevi': LIKE[name]=SH.clean(P,LIKE[name])
        if name in SH.HC: LIKE[name]=SH.crop(P,LIKE[name],name); P=SH.lift(P,name)
    import phys; P=phys.physique(P,name)
    f=Fig(name); dele=np.zeros(len(P),bool)
    joints={n:P[BM['joints'][n+'____head']].mean(0) for n in order}
    tails={n:P[BM['joints'][n+'____tail']].mean(0) for n in order}
    Nbody=normals(P,quads(BV,BU)[0])
    oc=[(outfit,f'proxies/outfit_{outfit}.pack',cloth),(shoes,f'proxies/shoes_{shoes}.pack','shoes')]
    for _,pf,mat in oc:
        m,V,w,a=fit(pf,P); 
        if len(a['deleteVerts']): dele[a['deleteVerts']]=True
        fv,fu=faces(a); tri,ut=quads(fv,fu); uv=a['uvs'].reshape(-1,2)
        if mat!='shoes' and robe: suit=(V,w,tri,ut,uv)
        if mat!='shoes' and not robe: SUIT(f,P,joints,V,w,tri,ut,uv,mat); continue
        f.add(mat,V,tri,uv,ut,w)
    if robe: addrobe(f,P,joints,*suit)
    if robe:   # the jacket keeps clear of the gown that covers it
        q=next(p for p in f.parts if p['mat']==cloth); aw=q['w'][:,[J[f'{b}.{z}'] for b in('upperarm01','upperarm02','lowerarm01','lowerarm02','wrist') for z in 'LR']].sum(1); y_=joints['neck01'][1]-q['p'][:,1]; q['p']=q['p']-q['n']*(.085*np.clip((y_-2.2)/.8,0,1)*np.clip(1-aw*3,0,1))[:,None]
    keep=~dele[BV].all(1); tri,ut=quads(BV,BU,keep)
    if like:
        us=np.unique(tri); rm=-np.ones(len(P),int); rm[us]=np.arange(len(us)); X_,w_,U_,t_,u_=round_(P[us],W[us],BUV,rm[tri],ut)
        if head=='ph':
            r_=BA['regions']; hs_=np.zeros(len(P)); hs_[np.where(HX)[0]]=1; hs_=inner(hs_); hv_=round_(P[us],hs_[us][:,None],BUV,rm[tri],ut)[1][:,0]; kk=hv_[t_].min(1)<.999; t_,u_=t_[kk],u_[kk]
        elif head:   # the sculpted head replaces everything above the throat
            c_=X_[t_].mean(1); kk=~((c_[:,1]>5.9)&(abs(c_[:,0])<.95)); t_,u_=t_[kk],u_[kk]
        if hair and not fringe: X_=X_.copy(); v_=X_-[0,7.9,.35]; q_=np.clip((X_[:,1]-(eye_y(P)+.62+.25*np.clip((.9-X_[:,2])/.5,-1,1)*0))/.25,0,1)*(np.abs(X_[:,0])<1.2); X_-=v_*(.075*q_)[:,None]
        f.add('skin_'+skin,X_,t_,U_,u_,w_)
    else:
        if head=='ph': r_=BA['regions']; hs_=np.zeros(len(P)); hs_[np.where(HX)[0]]=1; hs_=inner(hs_)>.5; kk=~hs_[tri].all(1); tri,ut=tri[kk],ut[kk]
        elif head: c_=P[tri].mean(1); kk=~((c_[:,1]>5.9)&(abs(c_[:,0])<.95)); tri,ut=tri[kk],ut[kk]
        f.add('skin_'+skin,P,tri,BUV,ut,W,N=Nbody)
    m,V,w,a=fit('proxies/eyes_high-poly.pack',P); fv,fu=faces(a); eu=a['uvs'].reshape(-1,2)[fu].mean(1); tri,ut=quads(fv,fu,~((eu[:,0]>.86)&(eu[:,1]<.16))); f.add('eyes_'+eyes,V,tri,a['uvs'].reshape(-1,2),ut,w)
    m,V,w,a=fit(f'proxies/eyebrows_{brow}.pack',P); fv,fu=faces(a); tri,ut=quads(fv,fu)
    if not like or getattr(like,'brow',False): f.add('brow_'+brow+'_'+browcol,V,tri,a['uvs'].reshape(-1,2),ut,w)
    top=P[:13380][BA['regions'][:13380]==0].max(0)
    eL=joints['eye.L'];eR=joints['eye.R']; ey=(eL[1]+eR[1])/2
    if hair:
        m,V,w,a=fit(f'proxies/hair_{hair}.pack',P); fv,fu=faces(a)
        if name=='halevi':   # thick hair swept up and back from the brow
            d_=V-[0,7.9,.3]; r_=np.linalg.norm(d_,axis=1)[:,None]; u_=np.clip((V[:,1]-8.55)/.5,0,1); V=V+d_/r_*(u_*(.10+.045*np.sin(V[:,2]*8+V[:,0]*3)+.10*np.exp(-((V[:,2]-1.0)/.3)**2-((V[:,0]-.25)/.45)**2)))[:,None]
        k=None
        if fringe:
            tri,ut=quads(fv,fu); UVh=a['uvs'].reshape(-1,2)
            for _ in range(2): V,w,UVh,tri,ut=subdiv(V,w,UVh,tri,ut)
            c=V[tri].mean(1); wob=.07*np.sin(c[:,2]*23+c[:,1]*9)*np.sin(c[:,2]*61+c[:,0]*17)
            y_,z_,x_=V[:,1],V[:,2],V[:,0]; wob=.05*np.sin(z_*23+y_*9)*np.sin(z_*61+x_*17); lim=ey+.50+.26*np.clip((eL[2]-.7-z_)/1.2,0,1)+wob; fz=eL[2]-.36+wob
            if fringe=='high': lim=np.full(len(V),1e3); fz=eL[2]-.36+wob-.42*np.clip((y_-ey-.30)/.85,0,1)**1.3   # receding: the sides and crown stay
            al=np.clip((lim-y_)/.30,0,1)*np.clip((fz-z_)/.24,0,1); kk=al[tri].max(1)>.01
            f.add('hair_'+hair+'_'+haircol,V,tri[kk],UVh,ut[kk],w); f.parts[-1]['a']=al[f.last]
        if cap: c=V[fv].mean(1); k=c[:,1]<ey+.55
        if not fringe: tri,ut=quads(fv,fu,k); f.add('hair_'+hair+'_'+haircol,V,tri,a['uvs'].reshape(-1,2),ut,w)
    hd=P[np.where(BA['regions']==0)[0]]
    def halfw(y,z0,z1): 
        q=hd[(abs(hd[:,1]-y)<.12)&(hd[:,2]>z0)&(hd[:,2]<z1)]; return q[:,0].max()
    if glasses:
        ps=[]; r={'wire':.012,'tortoise':.034}.get(glasses,.024)
        for e,sx in((eL,1),(eR,-1)):
            c=np.array([e[0],e[1]+.035,e[2]+.315]); 
            ring=[]
            for t in np.linspace(0,2*np.pi,28,endpoint=False):
                ct,st=np.cos(t),np.sin(t); q=3.4
                x=np.sign(ct)*abs(ct)**(2/q)*.235;y=np.sign(st)*abs(st)**(2/q)*.155*(1.06 if st>0 else .94)
                if glasses=='tortoise': q=2.35; x=np.sign(ct)*abs(ct)**(2/q)*(.222 if st>0 else .205); y=np.sign(st)*abs(st)**(2/q)*(.168 if st>0 else .205)   # rounded frame, deeper below
                ring.append(c+[x,y,-.10*(abs(x*sx+.1)/.235)**2*(x*sx>0)])
            ps.append(tube(ring,r*.62,6,True)); ps.append(tube(ring[1:14],r*1.15,6))
            o=c+[sx*.240,.08,-.10]; zs=np.linspace(o[2],e[2]-.80,7); hw=np.array([halfw(o[1],z-.12,z+.12) for z in zs]); hw[0]=.0
            xe=min(max(hw[1:]),.80)+.03; xl=abs(o[0])+(xe-abs(o[0]))*np.linspace(0,1,7)**.8; xs=np.maximum(xl,np.minimum(hw+.02,xe)); xs[0]=abs(o[0])
            ps.append(tube([[sx*x,o[1]+.0,z] for x,z in zip(xs,zs)]+[[sx*(xe-.01),o[1]-.13,e[2]-.98]],r*.9,6))
        ps.append(tube([eL+[-.225,.10,.315],[0,ey+.125,eL[2]+.345],eR+[.225,.10,.315]],r,6))
        V,t=merge(ps); f.add({'wire':'metal','tortoise':'tortoise'}.get(glasses,'plastic_dark'),V,t,bone='head')
        L=[]
        for e in(eL,eR):
            c=np.array([e[0],e[1]+.035,e[2]+.31]);rg=[c+[np.sign(np.cos(t))*abs(np.cos(t))**.6*.23,np.sign(np.sin(t))*abs(np.sin(t))**.6*.15,0] for t in np.linspace(0,2*np.pi,28,endpoint=False)]
            L.append((np.array(rg+[c]),np.array([[i,(i+1)%28,28] for i in range(28)])))
        V,t=merge(L); f.add('lens',V,t,bone='head')
    earz=eL[2]-.95; eary=ey-.05
    if phones:
        hw=halfw(eary,earz-.3,earz+.3); ps=[]
        ty=top[1]+.06; band=[[np.cos(t)*(hw+.10),eary+np.sin(t)*(ty-eary),earz] for t in np.linspace(0,np.pi,24)]
        ps.append(tube(band,.032,8))
        for sx in(1,-1):
            rings=[]
            for d,r in((.0,.20),(.03,.25),(.10,.26),(.15,.22),(.17,.12)):
                rings.append(np.array([[sx*(hw-.04+d),eary+r*1.1*np.cos(t),earz+r*np.sin(t)*sx] for t in np.linspace(0,2*np.pi,20,endpoint=False)]))
            ps.append(loft(rings,True,True))
        V,t=merge(ps); f.add('plastic_dark',V,t,bone='head')
    if kippah:
        q=f.parts[-1]['p'] if hair and not glasses else hd; q=np.r_[q,hd]; q=q[q[:,1]>ey-.2]; c=np.array([0,ey+.35,eL[2]-.95]); d=q-c; r=np.linalg.norm(d,axis=1); d/=r[:,None]
        ax=np.array([0,1,-.42]);ax/=np.linalg.norm(ax); bx=np.array([1.,0,0]); bz=np.cross(bx,ax); rg=[]
        for a in np.linspace(.86,.02,10):
            ring=[]
            for t in np.linspace(0,2*np.pi,40,endpoint=False):
                v=ax*np.cos(a)+np.sin(a)*(bx*np.cos(t)+bz*np.sin(t)); k=d@v; w=np.exp((k-1)*60)*(k>.9); ring.append(c+v*((r*w).sum()/w.sum()+.075))
            rg.append(np.array(ring))
        rg=[c+(rg[0]-c)*.96]+rg; V,t=loft(rg,cap1=True); f.add('kippah',V,t,bone='head'); n=normals(V,t); 
        if (n*(V-c)).sum()<0: f.parts[-1]['i']=f.parts[-1]['i'].reshape(-1,3)[:,::-1].reshape(-1); f.parts[-1]['n']=-f.parts[-1]['n']
    if cap:
        hy=ey+.42; q=hd[(abs(hd[:,1]-hy)<.15)]; cx=0; cz=(q[:,2].max()+q[:,2].min())/2; rx=q[:,0].max()+.07; rz=(q[:,2].max()-q[:,2].min())/2+.07
        n=36; th=np.linspace(0,2*np.pi,n,endpoint=False)
        def ring(y,k,tilt=0,kz=None): return np.array([[rx*k*np.sin(t),y+tilt*np.cos(t),cz+rz*(kz or k)*np.cos(t)] for t in th])
        V,t=loft([ring(hy-.03,.97),ring(hy,1.0),ring(hy+.28,1.03)]); f.add('cap_band',V,t[:,::-1] if False else t,bone='head')
        V,t=loft([ring(hy+.28,1.03),ring(hy+.42,1.2,.03),ring(hy+.56,1.36,.08),ring(hy+.62,1.34,.09),ring(max(hy+.68,top[1]-.02),1.15,.09),ring(max(hy+.72,top[1]+.09),.6,.05)],cap1=True); f.add('cap_'+cap,V,t,bone='head')
        V=[];F=[]; m=20
        for i in range(m):
            a=np.linspace(-1.05,1.05,m)[i]; l=.42*np.cos(a*1.35)**.6 if abs(a*1.35)<1.57 else 0
            for k in range(5):
                u=k/4; V.append([(rx+l*u)*np.sin(a),hy+.02-.20*u**1.3*np.cos(a),cz+(rz+l*u)*np.cos(a)])
        for i in range(m-1):
            for k in range(4): a=i*5+k; F+=[[a,a+1,a+5],[a+1,a+6,a+5]]
        V=np.array(V);F=np.array(F); f.add('cap_peak',V,np.concatenate([F,F[:,::-1]]) if False else F,bone='head')
        c=np.array([0,hy+.33,cz+rz*1.07]); rg=[np.array([[.085*k*np.cos(t),.085*k*np.sin(t),d] for t in np.linspace(0,2*np.pi,12,endpoint=False)])+c for k,d in((1,0),(1,.02),(.5,.035))]
        V,t=loft(rg,cap1=True); f.add('metal',V,t,bone='head')
    if head=='ph': PHHEAD(f,P,name)
    elif head:
        f.parts=[p for p in f.parts if not(p['mat'].startswith(('eyes','brow','hair')) or p['mat'] in('tortoise','metal','plastic_dark','lens','kippah'))]
        D=np.load(f'head_{name}.npz'); 
        if name not in LIKE:
            old_=next(p['mat'] for p in f.parts if p['mat'].startswith('skin')); LIKE[name]=mats(old_)['map'].convert('RGB')
            for p in f.parts:
                if p['mat']==old_: p['mat']='skin_@'+name
        im_=np.asarray(LIKE[name]).astype(float); lo_=im_[(im_.mean(-1)>70)]; LIKE[name]=Image.fromarray(np.clip(im_*np.clip(D['sk']*1.16/np.median(lo_,0),.6,1.3),0,255).astype('u1'))   # hands match the face
        LIKE['head_'+name]=Image.open(f'head_{name}.png').convert('RGB'); w=np.zeros((len(D['p']),len(order))); q_=D['p'][:,1]-(6.72+(1.2-D['p'][:,2])*.28); k=np.clip((q_+.05)/.40,0,1); k2=np.clip((q_+.45)/.40,0,1); w[:,J['head']]=k; w[:,J['neck02']]=(1-k)*k2; w[:,J['neck01']]=(1-k)*(1-k2)
        f.parts.append(dict(mat='skin_@head_'+name,p=D['p'].astype(float),n=D['n'],uv=D['uv'],w=w,i=D['i'].reshape(-1)))
    # metres, feet at y=0
    y0=P[:13380,1].min()
    for p in f.parts: p['p']=(p['p']-[0,y0,0])*.1
    f.j={n:(joints[n]-[0,y0,0])*.1 for n in order}; f.t={n:(tails[n]-[0,y0,0])*.1 for n in order}; f.top=(top[1]-y0)*.1
    return f

HX=np.isin(BA['regions'],[0,1]); HX=np.r_[HX,np.zeros(max(0,len(BASE)-len(HX)),bool)][:len(BASE)]; HX[:13380]|=(BASE[:13380,1]>5.15)&(abs(BASE[:13380,0])<.95)&(BA['regions'][:13380]!=0)
def inner(h):
    q=h[BV]; lo=q.min(1); o=h.copy(); np.minimum.at(o,BV.reshape(-1),np.repeat(lo,4)); return o
def PHHEAD(f,P,name):
    """the photographed head, on this body's own neck"""
    import pickle; sys.path.insert(0,'ph'); import props
    drop=('eyes','brow','hair','face_'); f.parts=[p for p in f.parts if not(p['mat'].startswith(drop) or p['mat'] in('tortoise','metal','plastic_dark','lens','kippah'))]
    D=np.load(f'ph/{name}_head.npz'); al=pickle.load(open(f'ph/{name}_al.pkl','rb')); PH=al['P']; r=BA['regions']; nk=lambda A:A[BM['joints']['neck03____head']].mean(0); dl=nk(P)-nk(PH)
    # the same skin points on this body: the neck runs into it without a step
    F=HX[BV].all(1); uvc=BUV[BU].mean(1); mouth=(uvc[:,1]<.14)&(uvc[:,0]>.75); sock=(uvc[:,0]<.16)&(uvc[:,1]>.54)&(uvc[:,1]<.64); tri,ut=quads(BV,BU,F&~sock&~mouth); us=np.unique(tri); rm=-np.ones(len(P),int); rm[us]=np.arange(len(us))
    x=round_(P[us],W[us],BUV,rm[tri],ut); x=round_(*x); ns=int(D['ns']); vi=D['vi']; q=D['p']+dl; sk=vi<ns; t=np.clip((D['p'][:,1]-6.22-.35*np.clip(.6-D['p'][:,2],0,1))/.6,0,1); t=t*t*(3-2*t); t=np.where(sk,t,1); T_=q.copy(); T_[sk]=x[0][vi[sk]]; q=T_*(1-t[:,None])+q*t[:,None]
    n=D['n']; f.parts.append(dict(mat='face_@'+name,p=q,n=n,uv=np.c_[D['uv'][:,0],1-D['uv'][:,1]],w=D['w'],i=D['i'].reshape(-1))); hx=np.clip((D['uv'][:,0]*1024).astype(int),0,1023); hy=np.clip(((1-D['uv'][:,1])*1024).astype(int),0,1023); f.parts[-1]['a']=D['H'][hy,hx].astype(float)   # how much of this point is hair
    def solid(mt,V,t):
        w=np.zeros((len(V),len(order))); w[:,J['head']]=1
        if mt=='lead': k=np.clip((V[:,1]-5.7)/.9,0,1); w[:,J['head']]=k; w[:,J['spine01']]=1-k; mt='plastic_dark'
        f.add(mt,V+dl,t,w=w)
    if name in props.GL: [solid(*o) for o in props.glasses(name)]
    if name in props.PH: [solid(*o) for o in props.phones(name)]
    if name in('bach','baror'):   # their one photograph is a profile: brows as real hairs, not a smear
        br='eyebrow004' if name=='bach' else 'eyebrow012'; _,V,_w,a_=fit(f'proxies/eyebrows_{br}.pack',PH); fv,fu=faces(a_); t_,ut_=quads(fv,fu); w=np.zeros((len(V),len(order))); w[:,J['head']]=1; f.add(f'brow_{br}_black',V+dl+[0,0,.012],t_,a_['uvs'].reshape(-1,2),ut_,w)
    if name not in LIKE:
        old_=next(p['mat'] for p in f.parts if p['mat'].startswith('skin')); LIKE[name]=mats(old_)['map'].convert('RGB')
        for p in f.parts:
            if p['mat']==old_: p['mat']='skin_@'+name
    im_=np.asarray(LIKE[name]).astype(float); lo_=im_[(im_.mean(-1)>70)]; LIKE[name]=Image.fromarray(np.clip(im_*np.clip(D['sk']*1.04/np.median(lo_,0),.55,1.4),0,255).astype('u1'))   # hands match the face
    LIKE['face_'+name]=Image.open(f'ph/{name}_tex.png').convert('RGB')
FOLDS={}
def shade(X,t,B,Bt,n=72):
    """how much of the room each point sees: arm against body, under lapels, down in the folds (rays, up to 45 cm)"""
    import bpy; from mathutils.bvhtree import BVHTree; from mathutils import Vector
    N=smooth(normals(X,t),t,1,.4); N/=np.linalg.norm(N,axis=1)[:,None]+1e-9; A=np.r_[X,B]; T=np.r_[t,Bt+len(X)]; T=T[(A[T][:,:,1]>X[:,1].min()-.05).all(1)]; tr=BVHTree.FromPolygons([tuple(map(float,v)) for v in A],[tuple(map(int,f)) for f in T]); cast=tr.ray_cast
    i=np.arange(n)+.5; ph=np.arccos(1-2*i/n); th=np.pi*(1+5**.5)*i; D=np.c_[np.cos(th)*np.sin(ph),np.cos(ph),np.sin(th)*np.sin(ph)]; o=np.zeros(len(X)); W_=np.zeros(len(X)); dv=[Vector(d) for d in D.tolist()]; O=[Vector(p) for p in (X+N*.006).tolist()]; up=np.where(D[:,1]>.2,1.3,.8); C=N@D.T
    for v in range(len(X)):
        for q in np.where(C[v]>.12)[0]:
            w=C[v,q]*up[q]; W_[v]+=w; h=cast(O[v],dv[q],.45)[3]; o[v]+=w if h is None else w*(h/.45)**.7*.8
    o=o/np.maximum(W_,1e-6); return smooth(np.repeat(o[:,None],3,1),t,1,.4)[:,0]
def folds(mat,k,wh,Xl,tri,S=1024):
    """fine simulation -> normal picture on a layout of its own (glTF: green up)"""
    import sys,xatlas; sys.path.insert(0,'ph'); from facefit import raster
    d=np.load(f'sim/fine/{k}_{wh}.npz'); H=d['X'].astype(float); t2=d['t']; T=len(tri); _,ix,uv=xatlas.parametrize(Xl.astype('f4'),tri.astype('u4')); ix=ix.astype(int); c=uv[ix]; m=lambda C:(lambda a,b,c_:np.concatenate([np.stack([C[:,0],a,c_],1),np.stack([a,C[:,1],b],1),np.stack([c_,b,C[:,2]],1),np.stack([a,b,c_],1)]))((C[:,0]+C[:,1])/2,(C[:,1]+C[:,2])/2,(C[:,2]+C[:,0])/2)
    U=m(np.stack([c[...,0],1-c[...,1]],-1))*S; Nh=normals(H,t2)[t2]; Nl=m(normals(Xl,tri)[tri]); tid,bc,_=raster(U.reshape(-1,2),np.zeros(len(U)*3),np.arange(len(U)*3).reshape(-1,3),S,S); hit=tid>=0; i=tid[hit]; b=bc[hit][...,None]; nh=(Nh[i]*b).sum(1); nl=(Nl[i]*b).sum(1); nh/=np.linalg.norm(nh,axis=1)[:,None]+1e-9; nl/=np.linalg.norm(nl,axis=1)[:,None]+1e-9
    q=Xl[tri]; e1,e2=q[:,1]-q[:,0],q[:,2]-q[:,0]; ue=np.stack([c[...,0],1-c[...,1]],-1); d1,d2=ue[:,1]-ue[:,0],ue[:,2]-ue[:,0]; det=d1[:,0]*d2[:,1]-d1[:,1]*d2[:,0]; det=np.where(abs(det)<1e-12,1e-12,det); tu=(e1*d2[:,1:]-e2*d1[:,1:])/det[:,None]; tv=(e2*d1[:,:1]-e1*d2[:,:1])/det[:,None]; j=i%T
    tu=tu[j]; tv=tv[j]; tu-=nl*(tu*nl).sum(1)[:,None]; tv-=nl*(tv*nl).sum(1)[:,None]; tu/=np.linalg.norm(tu,axis=1)[:,None]+1e-9; tv/=np.linalg.norm(tv,axis=1)[:,None]+1e-9; g=(tu*tv).sum(1); a=(nh*tu).sum(1); b_=(nh*tv).sum(1); k_=1-g*g+1e-6; x=(a-g*b_)/k_; y=(b_-g*a)/k_; z=np.clip((nh*nl).sum(1),.15,1); x,y=x*1.55,y*1.55; n=np.c_[x,-y,z]; n/=np.linalg.norm(n,axis=1)[:,None]
    im=np.zeros((S,S,3),'f4'); im[...,2]=1; im[hit]=n
    from scipy.ndimage import distance_transform_edt; ii=distance_transform_edt(~hit,return_indices=True)[1]; im=im[ii[0],ii[1]]; FOLDS[mat]=Image.fromarray(np.clip(im*127.5+127.5,0,255).astype('u1')); return uv,ix
STANDS=('hausner','officer','guard1','guard2')
def layered(X,tri):
    """a uniform whose shirt and jacket are separate layers: the shirt collar stays inside the jacket's"""
    from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components as cc; import bpy; from mathutils.bvhtree import BVHTree
    e=np.r_[tri[:,:2],tri[:,1:]]; k,l=cc(coo_matrix((np.ones(len(e)),(e[:,0],e[:,1])),(len(X),len(X))),directed=False)
    if k<8: return X
    c=np.bincount(l); jk=[i for i in range(k) if c[i]>3000 and X[l==i][:,1].max()>1.0][0]; sh=[i for i in range(k) if 400<c[i]<3000 and X[l==i][:,1].min()>.9 and np.ptp(X[l==i][:,0])>.12]; T=BVHTree.FromPolygons(X.tolist(),tri[l[tri[:,0]]==jk].tolist()); Y=X.copy(); col=max(sh,key=lambda i:X[l==i][:,1].max()); ax=X[l==col]; ax=(ax.min(0)+ax.max(0))/2; m=0
    for v in np.where(np.isin(l,sh))[0]:
        d=X[v]-[ax[0],X[v,1],ax[2]]; r=np.linalg.norm(d); h=T.ray_cast((ax[0],X[v,1],ax[2]),tuple(d/r),r+.02)
        if h[0] is not None and r>h[3]-.004: Y[v]-=d/r*min(r-h[3]+.004,.016); m+=1
    D_=Y-X; q=np.isin(l,sh); s_=smooth(D_,tri,2,.5); Y=np.where(q[:,None],X+np.where(np.linalg.norm(s_,axis=1)[:,None]>np.linalg.norm(D_,axis=1)[:,None],s_,D_),X); print('collar points tucked in',m,flush=True); return Y
def under(f,P,rt):
    """what the gown hides, seated and standing alike, is not there: the suit cannot come through it"""
    import drape as D,bpy; from mathutils.bvhtree import BVHTree; from mathutils import Vector; y0=P[:13380,1].min(); robe=f.parts[-1]
    for q in f.parts[:-1]:
        if q['mat'].startswith(('skin','face','eyes','brow','hair','shoes')) or len(q['p'])<2500: continue
        t=q['i'].reshape(-1,3); cov=np.ones(len(q['p']),bool)
        for wh in('sit','stand'):
            Dm=D.mats_of(f.name,wh); X=D.skin((q['p']+(q['dp']*10 if wh=='sit' and 'dp' in q else 0)-[0,y0,0])*.1,q['w'],Dm); N=normals(X,t); G=ROBE_[wh]; T=BVHTree.FromPolygons(G.tolist(),rt.tolist()); c=np.zeros(len(X),bool)
            for v in range(len(X)):
                n=Vector(N[v]); c[v]=T.ray_cast(Vector(X[v])-n*.03,n,.085)[0] is not None
            cov&=c
        k=np.unique(np.round(q['p'],4),axis=0,return_inverse=True)[1].reshape(-1); u=(~cov).astype(float)   # seams of the picture are not edges of the cloth
        for i in range(3): m=np.zeros(k.max()+1); np.maximum.at(m,k,u); u=m[k]; m=u[t].max(1); np.maximum.at(u,t.reshape(-1),np.repeat(m,3))
        gone=(u[t]==0).all(1); q['i']=t[~gone].reshape(-1); print(f.name,q['mat'],'hidden faces removed %.0f%%'%(gone.mean()*100),flush=True)
def hemmed(X,tri,it=30):
    """the cut edge of a garment follows a sewn line, not the triangles it was cut from"""
    e=np.r_[tri[:,[0,1]],tri[:,[1,2]],tri[:,[2,0]]]; es=np.sort(e,1); _,ix,c=np.unique(es[:,0].astype(np.int64)*len(X)+es[:,1],return_index=True,return_counts=True); b=es[ix[c==1]]
    if not len(b): return X
    dg=np.bincount(b.reshape(-1),minlength=len(X)); B=dg==2; Y=X.copy()
    for i in range(it):   # there and back, so the line is smoothed but does not shrink
        for l in(.55,-.57):
            s=np.zeros_like(Y); np.add.at(s,b[:,0],Y[b[:,1]]); np.add.at(s,b[:,1],Y[b[:,0]]); Y[B]+=l*(s[B]/2-Y[B])
    d=np.zeros_like(X); d[B]=Y[B]-X[B]; b0=dg>0; eu=np.unique(es,axis=0); n=np.bincount(eu.reshape(-1),minlength=len(X))[:,None]; u=d.copy()
    for i in range(8):
        s=np.zeros_like(u); np.add.at(s,eu[:,0],u[eu[:,1]]); np.add.at(s,eu[:,1],u[eu[:,0]]); u=np.where(b0[:,None],d,s/np.maximum(n,1)*.96)
    return X+u
ROBE_={}
def finished(f,P,w,tri,ut,uv,mat,k):
    """a garment as the fine simulation left it: seated and standing shapes, folds as a picture, shade as colour"""
    import pickle,drape as D; a=pickle.load(open(f'sim/{k}.pkl','rb')); y0=P[:13380,1].min(); nv=len(a['X']); o={}; wh0='stand' if f.name in STANDS else 'sit'; mt=f'{mat}@{f.name}'; ao=[]
    for wh in('sit','stand'):
        H=np.load(f'sim/fine/{k}_{wh}.npz'); X=smooth(H['X'].astype(float),H['t'],1,.4)[:nv]; X=hemmed(X,tri) if mat=='robe' else layered(X,tri) if f.name.startswith('guard') else X; Dm=D.mats_of(f.name,wh); o[wh]=D.unskin(X,normals(X,tri),w,Dm); ao.append(np.load(f'sim/fine/{k}_{wh}_ao.npy'))
        if wh==wh0: X0=X
        if mat=='robe': ROBE_[wh]=X
    u2,i2=folds(mt,k,wh0,X0,tri); (p1,n1),(p0,n0)=o['sit'],o['stand']; f.add(mt,p0*10+[0,y0,0],tri,uv,ut,w,N=n0,uv2=u2,uv2t=i2); q=f.parts[-1]; vi=f.last; q['dp']=(p1-p0)[vi]; q['dn']=(n1-n0)[vi]; s_=ao[0]*.7+ao[1]*.3 if wh0=='sit' else ao[1]*.7+ao[0]*.3; q['c']=np.clip(.40+.68*s_,.4,1.08)[vi]
def SUIT(f,P,joints,V,w,tri,ut,uv,mat):
    """suits: creases at the elbows, waist and knees come from the same simulation"""
    k='sim/s_'+f.name
    if len(V)<6000: V,w,uv,tri,ut=subdiv(V,w,uv,tri,ut); V=smooth(V,tri,1,.35)
    if os.path.exists(f'sim/fine/s_{f.name}_sit.npz') and os.path.exists(f'sim/fine/s_{f.name}_stand.npz'): finished(f,P,w,tri,ut,uv,mat,'s_'+f.name); return
    if os.path.exists(k+'_sit.npy') and os.path.exists(k+'_stand.npy'):
        import pickle,drape as D; sa=pickle.load(open(k+'.pkl','rb')); y0=P[:13380,1].min(); o={}
        for wh in('sit','stand'):
            X=np.load(k+f'_{wh}.npy'); Dm=D.mats_of(f.name,wh); X0=D.skin(sa['X'],sa['w'],Dm); g=np.clip((1-sa['pin'])/.72*2.2,0,1)[:,None]; d_=X-X0; l_=np.linalg.norm(d_,axis=1)[:,None]; d_=smooth(d_*np.minimum(1,.075/np.maximum(l_,1e-6)),sa['t'],1,.35); X=D.clear(X0+d_*g,sa['t'],sa,Dm,gap=.004)*g+X0*(1-g); Y_=smooth(X,sa['t'],1,.30); X=X+(Y_-X)*g   # only sleeves and trouser legs move; the tailored front keeps its cut
            Y_=smooth(X,tri,9,.5); o[wh]=D.unskin(X,normals(Y_+(X-Y_)*2.0,tri),w,D.mats_of(f.name,wh))   # creases and lapels read at a distance
        (p1,n1),(p0,n0)=o['sit'],o['stand']; T_=tri; f.add(mat,p0*10+[0,y0,0],tri,uv,ut,w,N=n0); q=f.parts[-1]; vi=f.last; q['dp']=(p1-p0)[vi]; q['dn']=(n1-n0)[vi]; q['c']=cavity((p0+p1)/2,T_)[vi]
    else: f.add(mat,V,tri,uv,ut,w)

def addrobe(f,P,joints,V,w,tri,ut,uv):
    fn=f'sim/{f.name}.pkl'
    if os.path.exists(f'sim/fine/{f.name}_sit.npz') and os.path.exists(f'sim/fine/{f.name}_stand.npz'):
        import pickle; a=pickle.load(open(fn,'rb')); finished(f,P,a['w'],a['t'],None,None,'robe',f.name); under(f,P,a['t']); return
    if os.path.exists(f'sim/{f.name}_sit.npy') and os.path.exists(f'sim/{f.name}_stand.npy'):
        import pickle,drape as D; a=pickle.load(open(fn,'rb')); y0=P[:13380,1].min(); o={}
        for wh in('sit','stand'):
            X=np.load(f'sim/{f.name}_{wh}.npy'); X=D.clear(X,a['t'],a,D.mats_of(f.name,wh))
            if wh=='sit':   # what hangs beneath the seat falls as a plain curtain, not a bundle
                hp=D.POSES[f.name]['hip']; ss=lambda v:(lambda u:u*u*(3-2*u))(np.clip(v,0,1)); k_=ss((hp-.085-X[:,1])/.05)*ss((.34-X[:,2])/.10); Q=smooth(X,a['t'],70,.5); X=X+(Q-X)*k_[:,None]
            if 'sleeve' in a:   # a cuff that knotted itself in the simulation is shaken out
                Q=smooth(X,a['t'],14,.5); r_=np.linalg.norm(X-Q,axis=1); r_=smooth(np.repeat(r_[:,None],3,1),a['t'],3,.5)[:,0]; k_=np.clip((r_-.011)/.008,0,1)*a['sleeve']; X=X+(Q-X)*(k_*.9)[:,None]
            X=smooth(X,a['t'],2,.33)
            if 'uv' in a:   # the neck edge of the yoke lies on the jacket
                from scipy.spatial import cKDTree
                B_=D.skin(a['CV'],a['Cw'],D.mats_of(f.name,wh)); nB=normals(B_,a['Ct']); us=np.unique(a['Ct']); yk=np.where((a['pin']>.99)&(a['uv'][:,1]<7)&~a['sleeve'])[0]
                for _ in range(2): d_,i_=cKDTree(B_[us]).query(X[yk],k=4); nn=nB[us][i_].mean(1); nn/=np.linalg.norm(nn,axis=1)[:,None]; h_=((X[yk][:,None]-B_[us][i_])*nn[:,None]).sum(-1).mean(1); v_=a['uv'][yk,1]/7; k_=(1-v_*v_*(3-2*v_)); X[yk]-=nn*((h_-.0045)*k_)[:,None]
                Z=smooth(X,a['t'],2,.4); X[yk]=Z[yk]*.6+X[yk]*.4
            N=normals(X,a['t']); o[wh]=D.unskin(X,N,a['w'],D.mats_of(f.name,wh))
        (p1,n1),(p0,n0)=o['sit'],o['stand']; T_=a['t']; f.add('robe',p0*10+[0,y0,0],a['t'],None,None,a['w'],N=n0); q=f.parts[-1]; vi=f.last; q['dp']=(p1-p0)[vi]; q['dn']=(n1-n0)[vi]; q['c']=cavity((p0+p1)/2,T_)[vi]; return
    """advocate's / judge's gown: offset, smoothed jacket with wide sleeves + skirt, open at the front"""
    ishir=lambda n:J[n]
    c=V[tri].mean(1); wris=joints['wrist.L']; hipy=joints['pelvis.L'][1]-.1
    armw=w[:,[J[f'{b}.{s}'] for b in('upperarm01','upperarm02','lowerarm01','lowerarm02','wrist') for s in 'LR']].sum(1)
    legw=w[:,[J[f'{b}.{s}'] for b in('upperleg01','upperleg02','lowerleg01','lowerleg02','foot') for s in 'LR']].sum(1)
    up_=V[:,1]>hipy-.6
    front=(c[:,2]>V[:,2].mean()+.15)
    neck=joints['neck01'][1]
    t_=np.clip((c[:,1]-(hipy))/(neck-hipy),0,1); gap=.12+.42*t_**1.6
    isarm=armw[tri].mean(1)>.5
    keep=(up_[tri].all(1))&~(front&(abs(c[:,0])<gap)&~isarm)&(c[:,1]<neck+.28)
    t=tri[keep]; used=np.unique(t); rm=-np.ones(len(V),int); rm[used]=np.arange(len(used)); t=rm[t]; X=V[used]; ww=w[used]; aw=armw[used]
    X=smooth(X,t,5,.5); N=smooth(normals(X,t),t,3)
    # flare of the sleeves towards the wrist, ease of the body towards the hip
    out=np.full(len(X),.10)
    for s in 'LR':
        a=joints['upperarm01.'+s];b=joints['wrist.'+s]; d=(b-a)/np.linalg.norm(b-a); u=np.clip(((X-a)@d)/np.linalg.norm(b-a),0,1); sel=(aw>.5)&(np.sign(X[:,0])==np.sign(a[0])); out[sel]=.08+.44*u[sel]**1.5
    b=aw<=.5; out[b]+=.20*np.clip((neck-X[b,1])/(neck-hipy),0,1)
    X=X+N*out[:,None]; 
    f.add('robe',X,t,None,None,ww)
    # skirt
    n=44;m=16; ytop=hipy+.55; ybot=joints['foot.L'][1]+.9; q=X[(aw<.4)&(abs(X[:,1]-ytop)<.35)]
    rx=abs(q[:,0]).max()+.02; z1=q[:,2].max()+.02;z0=q[:,2].min()-.02; cz=(z0+z1)/2;rz=(z1-z0)/2
    R=[];WW=[]
    for i in range(m):
        u=i/(m-1); y=ytop+(ybot-ytop)*u; fl=1+.34*u
        for k in range(n):
            a=.12+(2*np.pi-.24)*k/(n-1); fold=1+.035*u*np.sin(a*11)
            x=np.sin(a)*rx*fl*fold; z=cz+np.cos(a)*rz*(1+.45*u)*fold; R.append([x,y,z])
            l=np.clip(.5+x/(rx*1.1),0,1); wv=np.zeros(len(order)); th=np.clip((joints['pelvis.L'][1]+.25-y)/1.1,0,1); kn=np.clip((joints['lowerleg01.L'][1]+.35-y)/.9,0,1)
            wv[J['root']]=1-th
            for sd,q_ in(('L',l),('R',1-l)): wv[J['upperleg01.'+sd]]+=th*(1-kn)*q_; wv[J['lowerleg01.'+sd]]+=th*kn*q_
            WW.append(wv)
    F=[]
    for i in range(m-1):
        for k in range(n-1): a=i*n+k; F+=[[a,a+n,a+1],[a+1,a+n,a+n+1]]
    f.add('robe',np.array(R),np.array(F),None,None,np.array(WW))

# ---------------- glb ----------------
def write(figs,path,mats):
    buf=bytearray();bv=[];ac=[]
    def acc(a,ct,ty,target=None,mm=False):
        nonlocal buf
        while len(buf)%4: buf+=b'\0'
        b=a.tobytes(); v={'buffer':0,'byteOffset':len(buf),'byteLength':len(b)}
        if target: v['target']=target
        bv.append(v); buf+=b; d={'bufferView':len(bv)-1,'componentType':ct,'count':len(a),'type':ty}
        if mm: d['min']=a.min(0).tolist();d['max']=a.max(0).tolist()
        ac.append(d); return len(ac)-1
    matn=[];nodes=[];meshes=[];skins=[];roots=[]
    for f in figs:
        base=len(nodes); 
        for n in order:
            p=kpar(n); t=f.j[n]-(f.j[p] if p else 0); nodes.append({'name':n,'translation':[float(x) for x in t],'children':[]})
        for n in order:
            p=kpar(n)
            if p: nodes[base+J[p]]['children'].append(base+J[n])
        for n in order:
            if not nodes[base+J[n]]['children']: del nodes[base+J[n]]['children']
        ib=np.tile(np.eye(4,dtype='<f4'),(len(order),1,1)); 
        for n in order: ib[J[n],3,:3]=-f.j[n]
        skins.append({'inverseBindMatrices':acc(ib.reshape(-1,16),5126,'MAT4'),'joints':[base+i for i in range(len(order))],'skeleton':base})
        by={}
        for p in f.parts: by.setdefault(p['mat'],[]).append(p)
        prims=[]
        for mat,ps in by.items():
            if mat not in matn: matn.append(mat)
            o=0;I=[]
            for p in ps: I.append(p['i']+o);o+=len(p['p'])
            C=lambda k:np.concatenate([p[k] for p in ps]); w=C('w'); top=np.argsort(-w,1)[:,:4]; wt=np.take_along_axis(w,top,1); wt/=wt.sum(1,keepdims=True); top=np.where(wt>0,top,0)
            prims.append({'attributes':{'POSITION':acc(C('p').astype('<f4'),5126,'VEC3',34962,True),'NORMAL':acc(C('n').astype('<f4'),5126,'VEC3',34962),'TEXCOORD_0':acc(C('uv').astype('<f4'),5126,'VEC2',34962),'JOINTS_0':acc(top.astype('u1'),5121,'VEC4',34962),'WEIGHTS_0':acc(wt.astype('<f4'),5126,'VEC4',34962)},'indices':acc(np.concatenate(I).astype('<u4'),5125,'SCALAR',34963),'material':matn.index(mat)})
            if 'uv2' in ps[0]: prims[-1]['attributes']['TEXCOORD_1']=acc(ps[0]['uv2'].astype('<f4'),5126,'VEC2',34962)
            if any('a' in p or 'c' in p for p in ps):
                a=np.concatenate([p.get('a',np.ones(len(p['p']))) for p in ps]); c_=np.concatenate([p.get('c',np.ones(len(p['p']))) for p in ps]); prims[-1]['attributes']['COLOR_0']=acc(np.c_[c_,c_,c_,a].astype('<f4'),5126,'VEC4',34962)
            if 'dp' in ps[0]: prims[-1]['targets']=[{'POSITION':acc(ps[0]['dp'].astype('<f4'),5126,'VEC3',34962,True),'NORMAL':acc(ps[0]['dn'].astype('<f4'),5126,'VEC3',34962)}]
        cloth=[p for p in prims if 'targets' in p]; prims=[p for p in prims if 'targets' not in p]; ex=[]
        for c_ in cloth: meshes.append({'primitives':[c_],'weights':[0],'name':f.name+'_cloth'}); nodes.append({'mesh':len(meshes)-1,'skin':len(skins)-1,'name':f.name+'_cloth'}); ex.append(len(nodes)-1)
        meshes.append({'primitives':prims,'name':f.name})
        nodes.append({'mesh':len(meshes)-1,'skin':len(skins)-1,'name':f.name+'_mesh'})
        nodes.append({'name':f.name,'children':[base,len(nodes)-1]+ex,'extras':{'top':float(f.top),'tails':{n:[round(float(x),4) for x in f.t[n]] for n in order if n.split('.')[0] in('wrist','head','foot','lowerleg02','lowerarm02','finger2-3','finger3-3')}}}); roots.append(len(nodes)-1)
    imgs=[];tex=[];M=[]
    for m in matn:
        d=mats(m); g={'name':m,'pbrMetallicRoughness':{'metallicFactor':d.get('metal',0),'roughnessFactor':d.get('rough',.8),'baseColorFactor':d.get('color',[1,1,1,1])}}
        def t(im,q=88):
            import io
            while len(buf)%4: buf.extend(b'\0')
            b=io.BytesIO(); im.save(b,'PNG' if im.mode=='RGBA' else 'JPEG',**({} if im.mode=='RGBA' else {'quality':94})); b=b.getvalue()
            bv.append({'buffer':0,'byteOffset':len(buf),'byteLength':len(b)}); buf.extend(b); imgs.append({'bufferView':len(bv)-1,'mimeType':'image/png' if im.mode=='RGBA' else 'image/jpeg'}); tex.append({'source':len(imgs)-1,'sampler':0}); return {'index':len(tex)-1}
        if 'map' in d: g['pbrMetallicRoughness']['baseColorTexture']=t(d['map'])
        if 'normal' in d: g['normalTexture']={**t(d['normal']),**({'texCoord':1} if '@' in m else {})}
        if d.get('alpha'): g['alphaMode']=d['alpha']; 
        if d.get('alpha')=='MASK': g['alphaCutoff']=d.get('cut',.4)
        if d.get('double'): g['doubleSided']=True
        M.append(g)
    while len(buf)%4: buf+=b'\0'
    js={'asset':{'version':'2.0'},'scene':0,'scenes':[{'nodes':roots}],'nodes':nodes,'meshes':meshes,'skins':skins,'materials':M,'accessors':ac,'bufferViews':bv,'buffers':[{'byteLength':len(buf)}],'samplers':[{'wrapS':10497,'wrapT':10497}]}
    if imgs: js['images']=imgs;js['textures']=tex
    j=json.dumps(js,separators=(',',':')).encode(); j+=b' '*(-len(j)%4)
    open(path,'wb').write(struct.pack('<4sII',b'glTF',2,28+len(j)+len(buf))+struct.pack('<I4s',len(j),b'JSON')+j+struct.pack('<I4s',len(buf),b'BIN\0')+bytes(buf))
TX=A+'textures/'
def img(n,size,mode='RGB'): return Image.open(TX+n).convert(mode).resize((size,size),Image.LANCZOS)
HC={'dark':(.16,.12,.09),'black':(.06,.05,.05),'brown':(.30,.20,.13),'grey':(.52,.50,.48),'white':(.82,.80,.77),'sandy':(.45,.34,.22)}
def lum_tint(im,col,gain=1.):
    a=np.asarray(im).astype(float); l=a[...,:3].mean(-1); m=l[a[...,3]>120].mean(); k=np.clip(l/m,.25,2.2)[...,None]; a[...,:3]=np.clip(255*(np.array(col)*k*gain),0,255); return Image.fromarray(a.astype('u1'))
def mats(m):
    S=int(os.environ.get('TS','1024'))
    if m.startswith('face_@'): return dict(map=LIKE['face_'+m[6:]],rough=.6)
    if m in FOLDS: return {**mats(m.split('@')[0]),'normal':FOLDS[m]}
    if m=='plastic_clear': return dict(color=[.36,.34,.30,1],rough=.16)
    if m=='plastic_mid': return dict(color=[.10,.10,.10,1],rough=.4)
    if m=='metal_grey': return dict(color=[.42,.43,.44,1],rough=.36,metal=.6)
    if m.startswith('skin_@'): return dict(map=LIKE[m[6:]],rough=.52)
    if m.startswith('skin_'): return dict(map=img(m+'.jpg',S*2),rough=.52)
    if m.startswith('eyes_'): return dict(map=img(m+'.png',256),rough=.08)
    if m.startswith('hair_'):
        h,c=m[5:].rsplit('_',1); return dict(map=lum_tint(img('hair_'+h+'.png',S,'RGBA'),HC[c]),rough=.6,alpha='MASK',cut=.35,double=True)
    if m.startswith('brow_'):
        _,b,c=m.split('_'); return dict(map=lum_tint(img('eyebrows_'+b+'.png',256,'RGBA'),HC[c]),rough=.8,alpha='BLEND',double=True)
    if m=='shoes': return dict(map=img('outfit_shoes03.jpg',256),rough=.45)
    if m=='robe': return dict(color=[.027,.026,.029,1],rough=.8,double=True)
    if m=='lens': return dict(color=[.55,.6,.6,.05],rough=.05,alpha='BLEND')
    if m=='plastic_dark': return dict(color=[.015,.013,.012,1],rough=.35)
    if m=='tortoise': return dict(color=[.062,.026,.010,1],rough=.22)
    if m.startswith('lapel_'):
        a=np.asarray(mats(m[6:])['map'].convert('RGB')).reshape(-1,3)/255.; l=np.where(a<=.04045,a/12.92,((a+.055)/1.055)**2.4); t=l.sum(1); k=(t>np.percentile(t,30))&(t<np.percentile(t,70)); return dict(color=[*map(float,l[k].mean(0)),1],rough=.85,double=True)
    if m=='tunic_navy': return dict(color=[.0098,.0118,.0205,1],rough=.85,double=True)
    if m=='tunic_red': return dict(color=[.36,.018,.022,1],rough=.8,double=True)
    if m=='tunic_khaki': return dict(color=[.296,.2195,.112,1],rough=.85,double=True)
    if m.startswith('metal_badge'): return dict(color=[.72,.72,.70,1],rough=.28,metal=1)
    if m=='button_dark': return dict(color=[.05,.032,.018,1],rough=.35)
    if m=='metal': return dict(color=[.75,.68,.5,1],rough=.3,metal=1)
    if m=='cap_navy': return dict(color=[.0098,.0118,.0205,1],rough=.85,double=True)
    if m=='kippah': return dict(color=[.012,.012,.014,1],rough=.95,double=True)
    if m=='cap_khaki': return dict(color=[.36,.29,.18,1],rough=.85,double=True)
    if m=='cap_band': return dict(color=[.02,.02,.03,1],rough=.8,double=True)
    if m=='cap_peak': return dict(color=[.01,.01,.01,1],rough=.18,double=True)
    if m in CLOTH: return CLOTH[m]()
    raise KeyError(m)
def cl(o,S=1024,col=None,normal=True,edit=None):
    def g():
        n=[x for x in CAT['outfits'] if x['id']==o][0]['material']; im=img(n['diffuse'],S)
        if edit: im=edit(im)
        d=dict(map=im,rough=.85,color=(col or [1,1,1])+[1],double=True)
        if normal and 'normal' in n: d['normal']=img(n['normal'],S//2)
        return d
    return g
CLOTH={}
