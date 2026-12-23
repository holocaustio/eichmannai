"""spectacles and headphones as solid objects, traced from the photograph and put back in space"""
import sys; sys.path.insert(0,'/work/courtroom/build/ph')
from align import *
GL=dict(  # near lens: centre line of the rim (photo pixels) with its width; centre of the far lens
 eichmann=dict(ring=[(672,760,14),(700,728,14),(760,697,14),(820,682,14),(852,692,16),(851,730,14),(846,765,13),(836,802,12),(802,842,12),(762,857,12),(720,838,12),(692,802,12),(676,776,13)],far=(1003,658),arm=.072,end=(372,769),mat='tortoise',deep=.055),
 halevi=dict(ring=[(430,608,20),(455,590,22),(500,580,23),(545,577,25),(578,592,23),(577,622,15),(570,655,11),(548,692,11),(508,701,11),(465,688,11),(438,655,13)],far=(326,672),arm=.10,end=(765,517),mat='plastic_dark',deep=.05),
 servatius=dict(ring=[(541,500,13),(562,492,22),(590,502,23),(612,530,23),(618,560,22),(606,592,13),(590,612,8),(566,628,8),(545,630,8),(528,605,8),(522,570,8),(530,530,10)],far=(684,592),arm=.085,end=(388,443),mat='plastic_dark',deep=.05,clear=True),
 hausner=dict(ring=[(262,326,20),(290,311,20),(330,301,20),(362,297,18),(367,318,13),(359,345,11),(335,361,11),(305,364,11),(275,351,12)],far=(203,362),arm=.075,end=(552,264),mat='plastic_dark',deep=.05))
def sweep(C,Nrm,w,dp,closed,seg=10,q=3.):
    """rounded-rectangle section along a line: w across (in the plane), dp deep (along Nrm)"""
    C=np.asarray(C,float); n=len(C); V=[]; w=np.broadcast_to(w,(n,)); dp=np.broadcast_to(dp,(n,)); Nrm=np.broadcast_to(Nrm,(n,3))
    for i in range(n):
        t=C[(i+1)%n]-C[i-1] if closed else C[min(i+1,n-1)]-C[max(i-1,0)]; t/=np.linalg.norm(t)+1e-9; a=np.cross(t,Nrm[i]); a/=np.linalg.norm(a)+1e-9; b=np.cross(a,t)
        for k in range(seg): h=2*np.pi*k/seg; c_,s_=np.cos(h),np.sin(h); V.append(C[i]+a*w[i]/2*np.sign(c_)*abs(c_)**(2/q)+b*dp[i]/2*np.sign(s_)*abs(s_)**(2/q))
    F=[]
    for i in range(n if closed else n-1):
        for k in range(seg): a=i*seg+k;b=i*seg+(k+1)%seg;j=(i+1)%n;c=j*seg+k;d=j*seg+(k+1)%seg; F+=[[a,c,b],[b,c,d]]
    if not closed:
        for i,fl in((0,0),(n-1,1)):
            V.append(C[i]); m=len(V)-1
            for k in range(seg): f=[i*seg+k,i*seg+(k+1)%seg,m]; F.append(f[::-1] if fl else f)
    return np.array(V),np.array(F)
def spline(p,n,closed=True):
    from scipy.interpolate import CubicSpline
    p=np.asarray(p,float); 
    if closed: p=np.r_[p,p[:1]]
    t=np.r_[0,np.cumsum(np.linalg.norm(np.diff(p[:,:3],axis=0),axis=1))]; c=CubicSpline(t,p,bc_type='periodic' if closed else 'natural'); u=np.linspace(0,t[-1],n+closed)[:n]; return c(u)
def orient(V,F,c):
    N=normals(V,F); return F if (N*(V-c)).sum()>=0 else F[:,::-1]
def load_(n): return pickle.load(open(f'ph/{n}_al.pkl','rb'))
def glasses(n):
    g=GL[n]; d=load_(n); P=d['P']; Rq,k,t=d['pose']; near=d['near']; L=LP(P); ey=L[[33,263],1].mean(); nose=L[6]; mir=np.array([-1,1,1.])
    r=np.array(g['ring'],float); u=np.c_[(r[:,0]-t[0])/k,-(r[:,1])/k-t[1]/k,np.zeros(len(r))]
    def ring(z0,tilt=.10,wrap=.10):
        nn=np.array([near*wrap,-tilt,1.]); nn/=np.linalg.norm(nn); c=np.array([0,ey,z0]); D=Rq.T@np.array([0,0,1.]); A=u@Rq; s=((c-A)@nn)/(D@nn); return A+s[:,None]*D,nn
    best=None
    for z0 in np.linspace(nose[2]-.22,nose[2]+.42,64):
        R_,_=ring(z0); m,_=proj(R_*mir,d['pose']); e=np.linalg.norm(m.mean(0)-np.array(g['far'])); gap=abs(R_[:,0]).min()
        if gap<.05: continue
        if best is None or e<best[0]: best=(e,z0,gap)
    e,z0,gap=best; R_,nn=ring(z0); print(n,'glasses z %.2f from nose, far lens off by %.0f px, half bridge %.2f'%(z0-nose[2],e,gap),'lens %.2f x %.2f'%tuple(np.ptp(R_,axis=0)[:2]))
    out=[]; fw=r[:,2]/k*(.80); q=spline(np.c_[R_,fw],64); C,w=q[:,:3],q[:,3].clip(.03); cen=C.mean(0)
    # a made lens: ease the traced line towards a rounded oblong of the same size
    e1=np.cross([0,1.,0],nn); e1/=np.linalg.norm(e1); e2=np.cross(nn,e1); a_=(C-cen)@e1; b_=(C-cen)@e2; ca,cb=(a_.max()+a_.min())/2,(b_.max()+b_.min())/2; ra,rb=np.ptp(a_)/2,np.ptp(b_)/2; an=np.arctan2((b_-cb)/rb,(a_-ca)/ra); se=lambda v:np.sign(v)*abs(v)**(2/2.7); C=C*.45+.55*(cen+np.outer(ca+ra*se(np.cos(an)),e1)+np.outer(cb+rb*se(np.sin(an)),e2)); cen=C.mean(0)
    top=C[:,1]>cen[1]+(.0 if not g.get('clear') else -.02); parts={'dark':[],'clear':[]}
    for m_ in(1,-1):
        M=np.array([m_,1,1.]); c=C*M; nm=nn*M
        if g.get('clear'):
            i=np.where(top)[0]; br=np.where(np.diff(i)>1)[0]; i=np.r_[i[br[0]+1:],i[:br[0]+1]] if len(br) else i
            v,f=sweep(c[i],nm,w[i],g['deep'],False); parts['dark'].append((v,orient(v,f,c[i].mean(0)))) ; v,f=sweep(c,nm,np.minimum(w,.055),g['deep']*.8,True); parts['clear'].append((v,f if m_>0 else f[:,::-1]))
        else: v,f=sweep(c,nm,w,g['deep'],True); parts['dark'].append((v,f if m_>0 else f[:,::-1]))
        # a lens
        v=np.r_[c,[c.mean(0)]]; parts.setdefault('lens',[]).append((v,np.array([[i,(i+1)%64,64] for i in range(64)])))
    inn=C[np.argmin(abs(C[:,0])+.6*np.maximum(0,cen[1]+.10-C[:,1]))]; a=inn*[1,1,1]; b=inn*mir; mid=(a+b)/2+[0,.035,.05]; v,f=sweep(spline([a*[1.0,1,1],mid,b],14,False),np.array([0,-.1,1.]),.085,.06,False); parts['dark'].append((v,f))
    et=P[EV['top']]*[1,1,1]; et=np.array([abs(et[0]),et[1],et[2]]); hin=C[np.argmax(abs(C[:,0])+.55*(C[:,1]-cen[1]))]; hin=np.array([abs(hin[0]),hin[1],hin[2]])
    # follow the arm in the photograph where it can be seen
    hw=lambda y,z: (lambda q:abs(q[:,0]).max() if len(q) else 0)(P[:13380][(abs(P[:13380,1]-y)<.10)&(abs(P[:13380,2]-z)<.10)&(abs(P[:13380,0])<1.0)])
    xe=hw(et[1]+.03,et[2]+.12)+.03; D=Rq.T@np.array([0,0,1.]); A=np.array([(g['end'][0]-t[0])/k,(-g['end'][1]-t[1])/k,0])@Rq; s=(near*xe-A[0])/D[0]; pe=A+s*D; end=np.array([abs(pe[0]),pe[1],pe[2]]); print(n,'arm ends',end.round(2),'ear top',et.round(2)); end=end if np.linalg.norm(end[1:]-et[1:])<.45 else np.array([xe,et[1]-.02,et[2]+.06]); pts=[]
    for s_ in np.linspace(0,1,9):
        p=hin*(1-s_)+end*s_; p[2]=hin[2]*(1-s_)+end[2]*s_; p[0]=max(hin[0]+(end[0]-hin[0])*s_**.7,(hw(p[1],p[2])+.025) if s_>.25 else 0); pts.append(p)
    pts=np.array(pts); pts[1:-1,0]=(pts[:-2,0]+pts[1:-1,0]*2+pts[2:,0])/4; pts=np.r_[pts,[end+[-.02,-.16,-.16]],[end+[-.05,-.38,-.26]]]; c=spline(pts,26,False)
    for m_ in(1,-1):
        v,f=sweep(c*[m_,1,1],np.array([1.,0,0]),np.r_[np.full(6,g['arm']*1.05),np.linspace(g['arm']*1.05,g['arm']*.62,20)],.045,False); parts['clear' if g.get('clear') else 'dark'].append((v,orient(v,f,c.mean(0)*[m_,1,1])))
    o=[]
    for k_,mt in(('dark',g['mat']),('clear','plastic_clear'),('lens','lens')):
        if parts.get(k_): o.append((mt,)+merge(parts[k_]))
    return o
PH=dict(eichmann=dict(tilt=-.62,r=.34,thick=.18,band=.13,bmat='metal_grey',disc='metal_grey',bow=True),servatius=dict(tilt=.10,r=.315,thick=.17,band=.15,bmat='plastic_dark',disc='plastic_mid',bow=False))
def phones(n):
    """ear cups on the ears, band over the head"""
    g=PH[n]; d=load_(n); P=d['P']; near=d['near']; H=P[:13380][(BASE[:13380,1]>6.9)&(abs(P[:13380,0])<1.25)]; e=P[EL]; ec=np.array([np.percentile(abs(e[:,0]),70),e[:,1].mean(),e[:,2].mean()+.04]); out=[]
    # the cup sits where the lens saw it
    Rq,k,t=d['pose']; c2=np.array(dict(eichmann=(430,905),servatius=(300,510))[n],float); D=Rq.T@np.array([0,0,1.]); A=np.array([(c2[0]-t[0])/k,(-c2[1]-t[1])/k,0])@Rq; s=(near*(ec[0]+.10)-A[0])/D[0]; cup=A+s*D; print(n,'cup',cup.round(2),'ear',ec.round(2)); ec[1]=.5*cup[1]+.5*ec[1]; ec[2]=.5*cup[2]+.5*ec[2]
    dark=[];pad=[];disc=[];band=[]; th=np.linspace(0,2*np.pi,40,endpoint=False)
    ax=np.array([1,-.10,-.10]); ax/=np.linalg.norm(ax); v1=np.cross(ax,[0,0,1.]); v1/=np.linalg.norm(v1); v2=np.cross(ax,v1)
    for m_ in(1,-1):
        M=np.array([m_,1,1.]); rg=lambda d_,r_:(ec+ax*d_+np.outer(np.cos(th),v1)*r_+np.outer(np.sin(th),v2)*r_)*M; T_=g['thick']; r=g['r']
        v,f=loft([rg(-.05,r*.62),rg(-.04,r*.9),rg(.03,r*1.0),rg(T_*.42,r*.98),rg(T_*.5,r*.86)],True); pad.append((v,orient(v,f,ec*M)))
        v,f=loft([rg(T_*.42,r*.86),rg(T_*.5,r*.95),rg(T_*.86,r*.95),rg(T_,r*.86),rg(T_*1.0,r*.64)],False); dark.append((v,orient(v,f,(ec+ax*T_*.5)*M)))
        v,f=loft([rg(T_*.98,r*.66),rg(T_*1.05,r*.60),rg(T_*1.05,r*.30),rg(T_*1.02,r*.04)],False,True); disc.append((v,orient(v,f,(ec)*M)))
    # band: hugs the crown in a plane through both ears, leaning back or forward
    y_=np.array([0,np.cos(g['tilt']),np.sin(g['tilt'])]); o=np.array([0,ec[1],ec[2]]); nrm=np.cross([1.,0,0],y_); ph=np.linspace(0,np.pi,49); rr=[]
    for a in ph:
        dr=np.array([np.cos(a),0,0])+np.sin(a)*y_; q=H-o; al=q@dr; off=abs(q@nrm); w=(off<.22)&(al>0); rr.append(np.percentile(al[w],99.5) if w.any() else 1.)
    rr=np.array(rr); rr=(rr+rr[::-1])/2; rr[[0,-1]]=np.maximum(rr[[0,-1]],ec[0]+g['thick']*.55); rr=np.r_[rr[:1]]*0+rr; k_=np.exp(-np.arange(-4,5)**2/3.); rr=np.convolve(np.pad(rr,4,mode='edge'),k_/k_.sum(),'valid')+.035
    p=o+np.c_[np.cos(ph)*rr,np.zeros(49),np.zeros(49)]+np.outer(np.sin(ph)*rr,y_); rad=(p-o)/np.linalg.norm(p-o,axis=1)[:,None]; v,f=sweep(p,rad,g['band'],.035,False,10,4.); band.append((v,orient(v,f,o)))
    if g['bow']:   # the bright yoke across Eichmann's ear cups
        for m_ in(1,-1):
            M=np.array([m_,1,1.]); a=np.linspace(-1,1,13); c=(ec+ax*(g['thick']*1.12)+np.outer(a,v1*.78-v2*.62*-1)*g['r']*1.0+ax*(-(a**4)*.12)[:,None])*M; v,f=sweep(c,ax*M,.10,.03,False,10,4.); band.append((v,orient(v,f,ec*M)))
    # lead: from the near cup down the chest
    ch=d['P'][:13380]; q=ec*[near,1,1]+np.array([near*(g['thick']*.7),-g['r']*.95,.06]); fr=lambda y,x:(lambda z:z.max() if len(z) else .9)(ch[(abs(ch[:,1]-y)<.15)&(abs(ch[:,0]-x)<.2),2]); 
    pts=[q,q+[-near*.05,-.45,.18]]+[np.array([near*(.62-.10*i),5.75-.55*i,fr(5.75-.55*i,near*(.62-.10*i))+.22]) for i in range(5)]; v,f=sweep(spline(pts,46,False),np.array([0,0,1.]),.055,.055,False,8,2.); lead=(v,f)
    return [('plastic_dark',)+merge(pad+dark+([band[0]] if g['bmat']=='plastic_dark' else [])),(g['disc'],)+merge(disc+(band if g['bmat']!='plastic_dark' else [])),('lead',)+lead]
