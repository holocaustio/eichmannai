"""police tunics: collar, lapels, front edge, pockets, shoulder straps and buttons, cut as thin pieces of cloth that lie on the simulated jacket and move with it"""
import numpy as np
from scipy.spatial import Delaunay,cKDTree
from matplotlib.path import Path
def nrm(P,T):
    n=np.cross(P[T[:,1]]-P[T[:,0]],P[T[:,2]]-P[T[:,0]]); N=np.zeros_like(P); [np.add.at(N,T[:,k],n) for k in range(3)]; return N/np.maximum(np.linalg.norm(N,axis=1),1e-12)[:,None]
def curve(P,step=.006):
    P=np.array(P,float); o=[]
    for a,b in zip(P,np.roll(P,-1,0)): k=max(1,int(np.linalg.norm(b-a)/step)); o+=[a+(b-a)*i/k for i in range(k)]
    return np.array(o)
def bend(a,b,s,n=6):                                                  # points between a and b, bowed sideways by s
    a,b=np.array(a,float),np.array(b,float); d=b-a; q=np.array([-d[1],d[0]]); return [tuple(a+d*t+q*s*4*t*(1-t)) for t in np.linspace(0,1,n)[1:-1]]
class Cloth:
    def __init__(s,f,q):
        s.f=f; s.P=np.asarray(q['p'],float); s.T=np.asarray(q['i']).reshape(-1,3); s.N=np.asarray(q['n'],float); s.q=q; s.out={}
    def hit(s,X,view):
        """first surface met from the front (z) or from above (y): triangle, weights"""
        a,b=(0,1) if view=='f' else (0,2); d=2 if view=='f' else 1; A=s.P[s.T]; ok=s.N[s.T].mean(1)[:,d]>.05; I=np.where(ok)[0]; A=A[I]; c=A.mean(1); tr=cKDTree(c[:,[a,b]]); R=np.abs(A[:,:,[a,b]]-c[:,None][:,:,[a,b]]).max()*1.5; tri=np.zeros(len(X),int); W=np.zeros((len(X),3))
        for k,(x,cand) in enumerate(zip(X,tr.query_ball_point(X,min(R,.035)))):
            best=-9
            if cand:
                t=A[cand]; p,q_,r=t[:,0],t[:,1],t[:,2]; D=(q_[:,b]-r[:,b])*(p[:,a]-r[:,a])+(r[:,a]-q_[:,a])*(p[:,b]-r[:,b]); D=np.where(abs(D)<1e-12,1e-12,D); u=((q_[:,b]-r[:,b])*(x[0]-r[:,a])+(r[:,a]-q_[:,a])*(x[1]-r[:,b]))/D; v=((r[:,b]-p[:,b])*(x[0]-r[:,a])+(p[:,a]-r[:,a])*(x[1]-r[:,b]))/D; w=1-u-v; m=(u>=-.02)&(v>=-.02)&(w>=-.02); z=u*p[:,d]+v*q_[:,d]+w*r[:,d]; z=np.where(m,z,-9)
                j=z.argmax(); best=z[j]
                if best>-9: tri[k]=I[cand[j]]; W[k]=u[j],v[j],w[j]
            if best<=-9: tri[k]=I[tr.query(x)[1]]; W[k]=1/3
        W=np.clip(W,0,1); return tri,W/W.sum(1,keepdims=True)
    def piece(s,poly,mat,h=.0024,lift=.0008,view='f',soft=0,step=.0065,edge=.0022,puff=None,shade=1.,crease=None):
        """a flat piece with the outline poly, laid on the cloth: rounded edge, thickness h"""
        B=curve(poly,step); ar=.5*np.sum(B[:,0]*np.roll(B[:,1],-1)-np.roll(B[:,0],-1)*B[:,1]); B=B if ar>0 else B[::-1]; t=np.roll(B,-1,0)-np.roll(B,1,0); t/=np.maximum(np.linalg.norm(t,axis=1),1e-9)[:,None]; n=np.c_[-t[:,1],t[:,0]]; B1=B+n*edge*.45; B2=B+n*edge*1.3; pa=Path(B); lo,hi=B.min(0),B.max(0); g=np.stack(np.meshgrid(np.arange(lo[0],hi[0],step),np.arange(lo[1],hi[1],step)),-1).reshape(-1,2); g[:,0]+=(np.arange(len(g))//max(1,len(np.arange(lo[0],hi[0],step)))%2)*step*.5
        d=cKDTree(B2).query(g)[0]; g=g[pa.contains_points(g)&(d>step*.6)]; g=g[cKDTree(B).query(g)[0]>edge*1.3+step*.5] if len(g) else g; X=np.r_[B,B1,B2,g]; k=len(B); H=np.r_[np.zeros(k)-.0012,np.full(k,h*.75),np.full(k,h),np.full(len(g),h)]
        if puff: H+=puff*np.clip(cKDTree(B).query(X)[0]/.02,0,1)**.6
        if crease is not None: H+=crease(X)*(np.arange(len(X))>=2*k)
        T=Delaunay(X).simplices; c=X[T].mean(1); T=T[pa.contains_points(c)]; A=X[T]; cr=(A[:,1,0]-A[:,0,0])*(A[:,2,1]-A[:,0,1])-(A[:,1,1]-A[:,0,1])*(A[:,2,0]-A[:,0,0]); T=T[abs(cr)>1e-10]; cr=cr[abs(cr)>1e-10]; T=np.where((cr>0)[:,None],T,T[:,::-1]); T=T if view=='f' else T[:,::-1]
        tri,W=s.hit(X,view); V=s.T[tri]; mix=lambda a:(a[V]*W.reshape(W.shape+(1,)*(a.ndim-1))).sum(1); p0=mix(s.P); p1=p0+mix(np.asarray(s.q['dp'],float)); w=mix(np.asarray(s.q['w'],float)); n0=mix(s.N); n1=n0+mix(np.asarray(s.q['dn'],float)); cc=mix(np.asarray(s.q['c'],float))
        E=np.unique(np.sort(np.r_[T[:,[0,1]],T[:,[1,2]],T[:,[2,0]]],1),axis=0); from scipy.sparse import coo_matrix; M=coo_matrix((np.ones(2*len(E)),(np.r_[E[:,0],E[:,1]],np.r_[E[:,1],E[:,0]])),shape=(len(X),)*2).tocsr(); dg=np.maximum(np.asarray(M.sum(1)).ravel(),1)[:,None]
        sm=lambda a,k:a if k==0 else sm(a*.4+.6*(M@a)/dg,k-1); u_=lambda a:a/np.maximum(np.linalg.norm(a,axis=1),1e-9)[:,None]; o=[]
        for p,nn in((p0,n0),(p1,n1)):
            nn=u_(sm(nn,3+soft)); q=sm(p,soft) if soft else p; k_=((p-q)*nn).sum(1); q=q+nn*np.maximum(k_,0)[:,None]*1.0; q=sm(q,2) if soft else q; y=q+nn*(H+lift)[:,None]; o.append((y,nrm(y,T)))
        w=sm(w,2); s.out.setdefault(mat,[]).append(dict(p=o[0][0],n=o[0][1],dp=o[1][0]-o[0][0],dn=o[1][1]-o[0][1],w=w,uv=X*3,c=np.clip(sm(cc[:,None],4)[:,0],.72,1.08)*shade,i=T)); return s
    def button(s,x,y,r,mat='metal_badge',lift=.0045,dome=.0035,view='f'):
        a=np.linspace(0,2*np.pi,14,endpoint=False); X=np.r_[[[x,y]],*[np.c_[x+k*np.cos(a),y+k*np.sin(a)] for k in(r*.5,r*.82,r,r)]]; H=np.r_[dome,np.full(14,dome*.85),np.full(14,dome*.5),np.zeros(14),np.full(14,-.004)]; T=[[0,1+i,1+(i+1)%14] for i in range(14)]
        for q in range(3):
            for i in range(14): j=(i+1)%14; b=1+14*q; T+=[[b+i,b+14+i,b+14+j],[b+i,b+14+j,b+j]]
        T=np.array(T); T=T if view=='f' else T[:,::-1]; tri,W=s.hit(np.array([[x,y]]),view); V=s.T[tri[0]]; m=lambda k:(np.asarray(s.q[k],float)[V]*W[0].reshape(3,*[1]*(np.asarray(s.q[k]).ndim-1))).sum(0); c0=m('p'); c1=c0+m('dp'); n0=m('n'); n1=n0+m('dn'); o=[]
        for c,n in((c0,n0),(c1,n1)): n=n/np.linalg.norm(n); u=np.cross([0,1,0] if view=='f' else [0,0,-1],n); u/=np.linalg.norm(u); v=np.cross(n,u); P=c+u*(X[:,:1]-x)+v*(X[:,1:]-y)+n*(H[:,None]+lift); o.append((P,nrm(P,T)))
        s.out.setdefault(mat,[]).append(dict(p=o[0][0],n=o[0][1],dp=o[1][0]-o[0][0],dn=o[1][1]-o[0][1],w=np.repeat(m('w')[None],len(X),0),uv=X*3,c=np.ones(len(X)),i=T)); return s
    def done(s):
        for mat,L in s.out.items():
            o=0; I=[]; 
            for q in L: I.append(q['i']+o); o+=len(q['p'])
            s.f.parts.append(dict(mat=mat,i=np.concatenate(I).reshape(-1),**{k:np.concatenate([q[k] for q in L]) for k in('p','n','uv','w','dp','dn','c')}))
def flap(x,y,w,h,pt=.012): return [(x-w/2,y),(x-w/2,y-h+pt*.3),(x-w*.28,y-h+pt*.45),(x,y-h-pt*.45),(x+w*.28,y-h+pt*.45),(x+w/2,y-h+pt*.3),(x+w/2,y)]
def pocket(x,y,w,h,c=.012): return [(x-w/2,y),(x-w/2,y-h+c),(x-w/2+c,y-h),(x+w/2-c,y-h),(x+w/2,y-h+c),(x+w/2,y)]
def police(f):
    q=f.parts[0]; C=Cloth(f,q); m='tunic_navy'; top=1.0
    # the two halves of the front, the wearer's left closing over the right
    edge=lambda s:[(s*.080,1.603),(s*.062,1.565),(s*.040,1.515),(s*.018,1.465)]
    C.piece([(.012,.962),(.010,1.44),(-.018,1.465),(-.055,1.535),(-.085,1.555),(-.125,1.50),(-.135,1.42),(-.138,1.33),(-.125,1.24),(-.128,1.12),(-.142,1.02),(-.150,.962)],m,.0016,.0006,soft=26)
    C.piece([(-.024,.958),(-.024,1.425),(.018,1.465),(.055,1.535),(.085,1.555),(.125,1.50),(.135,1.42),(.138,1.33),(.125,1.24),(.128,1.12),(.142,1.02),(.150,.958)],m,.0026,.0022,soft=26)
    for s in(-1,1):
        x=.082*s; C.piece(pocket(x,1.392,.104,.122),m,.0022,.0046,soft=16,puff=.003,crease=lambda X,x=x:.0016*(abs(X[:,0]-x)<.016)); C.piece(flap(x,1.400,.110,.040),m,.0026,.0092,soft=16); C.button(x,1.362,.0072,lift=.0128)
        C.piece(flap(.092*s,1.115,.125,.052,.004),m,.0026,.0046,soft=16); 
        # lapel, then the collar over it
        a=(s*.004,1.418); C.piece([a]+bend(a,(s*.076,1.603),-.035*s,9)+[(s*.076,1.603),(s*.097,1.586),(s*.128,1.545),(s*.121,1.524)]+bend((s*.121,1.524),a,-.055*s,9),m,.0030,.0058,soft=16)
        C.piece([(s*.064,1.590),(s*.066,1.632),(s*.098,1.622),(s*.133,1.598),(s*.139,1.562),(s*.128,1.550),(s*.100,1.578)],m,.0032,.0092,soft=14,crease=lambda X:-.010*np.clip((X[:,1]-1.592)/.03,0,1))
        C.button(s*.121,1.578,.0052,lift=.0135,dome=.0022)
        C.piece([(s*.098,.018),(s*.200,.004),(s*.203,.022),(s*.200,.042),(s*.098,.040)] if False else [(s*.112,-.012),(s*.196,-.022),(s*.200,-.002),(s*.196,.020),(s*.112,.020),(s*.103,.004)],m,.0026,.0024,view='t',soft=8); C.button(s*.116,.004,.0060,lift=.0062,view='t')
        C.piece([(s*.172,-.0205),(s*.1925,-.0225),(s*.196,-.002),(s*.1925,.0205),(s*.172,.0205)],'tunic_red',.0012,.0052,view='t',soft=6)
    for y in(1.392,1.296,1.200,1.104): C.button(-.004,y,.0098,lift=.0060,dome=.0042)
    C.done()
def khaki(f):
    q=f.parts[0]; C=Cloth(f,q); m='tunic_khaki'; C.piece([(-.016,1.085),(-.016,1.495),(.018,1.495),(.018,1.085)],m,.0018,.0012,soft=14)
    for s in(-1,1):
        x=.085*s; C.piece(pocket(x,1.418,.112,.125),m,.0018,.0012,soft=14,puff=.003,crease=lambda X,x=x:.0014*(abs(X[:,0]-x)<.017)); C.piece(flap(x,1.426,.117,.042),m,.0022,.0056,soft=14); C.button(x,1.386,.0058,'button_dark',lift=.0088,dome=.0016)
        C.piece([(s*.115,-.012),(s*.198,-.022),(s*.202,-.002),(s*.198,.020),(s*.115,.020),(s*.106,.004)],m,.0022,.0020,view='t',soft=8); C.button(s*.119,.004,.0052,'button_dark',lift=.0056,dome=.0016,view='t')
    for y in(1.455,1.37,1.285,1.20,1.12): C.button(.001,y,.0056,'button_dark',lift=.0036,dome=.0016)
    C.done()
def lounge(f):
    """a civilian jacket: collar, notched lapels, breast pocket, one button"""
    q=f.parts[0]; k=q['mat'].split('@')[0]; C=Cloth(f,q); m='lapel_'+k; o=np.asarray(q['p'])[:,1].max()-1.527; P=lambda *L:[(x,y+o) for x,y in L]
    for s,b in((-1,-.018),(1,-.004)):
        a=(b,1.128); e=(s*.117,1.386)
        C.piece(P(a,*[(x+0,y) for x,y in((s*.008+b*.5,1.21),(s*.026,1.30),(s*.046,1.395))],(s*.059,1.441),(s*.094,1.413),(s*.108,1.404),e,*bend(e,a,-.050*s,9)),m,.0026,.0024,soft=14,edge=.0024)
        C.piece(P((s*.0665,1.500),(s*.0560,1.4415),(s*.094,1.4135),(s*.110,1.436),(s*.106,1.470),(s*.090,1.502)),m,.0028,.0046,soft=12,edge=.0024,crease=lambda X:-.0072*np.clip((X[:,1]-o-1.462)/.032,0,1))
    C.piece(P((.060,1.318),(.062,1.342),(.128,1.350),(.128,1.326)),m,.0016,.0008,soft=8); C.button(0,1.095+o,.0095,'button_dark',lift=.0020,dome=.0022); C.done()
def dress(n,f): police(f) if n.startswith('guard') else khaki(f) if n=='officer' else lounge(f) if f.parts[0]['mat'].startswith('cut_') else None
if __name__=='__main__':
    import sys,pickle,cv2; sys.path.insert(0,'../real'); from tpose import draw
    O=[]
    for n in sys.argv[1].split(','):
        f,l,fo=pickle.load(open(f'sim/fig_{n}.pkl','rb')); f.parts=[p for p in f.parts if not p['mat'].startswith(('tunic','metal_badge','button_dark','lapel'))]; k0=len(f.parts); dress(n,f); print(n,{p['mat']:(len(p['p']),len(p['i'])//3) for p in f.parts[k0:]})
        for mo in(0,1):
            P=[];T=[];N=[];K=[];o=0
            for p in f.parts[:1]+f.parts[k0:]:
                i=np.asarray(p['i']).reshape(-1,3); P.append(np.asarray(p['p'])); N.append(np.asarray(p['n'])); T.append(i+o); o+=len(P[-1]); K.append(np.tile({'metal_badge':(.9,.9,.9),'tunic_red':(.2,.2,.9),'button_dark':(.2,.25,.3)}.get(p['mat'],(.75,.62,.55) if p['mat'].startswith(('tunic','lapel')) else (.62,.52,.46)),(len(i),1)))
            P,T,N,K=map(np.concatenate,(P,T,N,K)); c=(.2+.9*np.clip(N[T].mean(1)@np.array([-.55,.55,.62]),0,1))[:,None]*K
            if mo==0: O.append(draw(P,T,c,'f',850,(-.26,.26,.93,1.68) if n.startswith('guard') else (-.2,.2,.98,1.6)))
            else: O.append(draw(np.c_[P[:,0],-P[:,2],P[:,1]],T,c,'f',850,(-.26,.26,-.25,.15)))
    h=max(o.shape[0] for o in O); cv2.imwrite('../real/tunic.jpg',(np.hstack([np.pad(o,((0,h-o.shape[0]),(0,0),(0,0))) for o in O[::1]])*255).clip(0,255).astype('u1'))
