"""each man's build: how broad, how sloping, how heavy the arms, how rounded the back. bind pose, dm."""
import numpy as np
import people as M
# width across the shoulders (cm, bare), drop of the shoulder points (cm), arm girth, rounding of the upper back (cm), fullness at the nape (cm), waist (cm added at the front)
D_=(48.0,1.6,.92,.8,.0,.0)
PH=dict(
 eichmann=(46.0,2.2,.86,1.2,.0,-.4), landau=(49.0,1.8,.90,1.4,.5,.3), raveh=(46.5,2.6,.86,1.8,.3,.0), halevi=(47.5,2.0,.88,.8,.2,.0),
 hausner=(46.0,2.8,.86,1.6,.2,.8), servatius=(51.5,2.4,.93,2.2,2.0,2.6), bach=(48.0,1.2,.88,.3,.0,-.3), baror=(47.0,2.0,.86,1.2,.2,.0),
 robinson=(48.5,2.8,.92,2.0,.8,1.2), wechtenbruch=(48.0,1.2,.90,.3,.0,.0), guard1=(50.0,1.0,.92,.2,.0,.0), guard2=(50.0,1.0,.93,.2,.0,.0), officer=(50.0,1.0,.93,.2,.0,.0),
 steno2=(47.0,2.4,.90,1.4,.2,.4), clerk1=(48.0,1.8,.90,.8,.0,.0), clerk2=(47.0,1.4,.88,.3,.0,-.2), interpreter1=(47.5,1.8,.90,.7,.0,.0),
 interpreter2=(41.0,1.6,.90,.4,.0,.0), steno1=(40.5,1.6,.88,.4,.0,.0), witness_f=(42.0,2.2,.92,1.0,.3,.4), witness_m=(46.5,2.6,.86,1.8,.2,.4))
ss=lambda t:(lambda u:u*u*(3-2*u))(np.clip(t,0,1))
ARM=[f'{b}.{s}' for b in('upperarm01','upperarm02','lowerarm01','lowerarm02') for s in 'LR']
def physique(P,name):
    c=PH.get(name)
    if c is None: return P
    w_,drop,arm,back,nape,front=c; Q=P.copy(); jt=lambda n,A=P:A[M.BM['joints'][n+'____head']].mean(0); b=P[:13380]; S=jt('upperarm01.L'); x0,y0=S[0],S[1]; nk=jt('neck01')
    cur=np.ptp(b[abs(b[:,1]-y0)<.25][:,0]); dx=(w_/10-cur)/2; ax=abs(P[:,0])
    f=np.maximum(np.clip((P[:,1]-(y0-3.4))/2.4,0,1),np.clip((ax-2.35)/.4,0,1)); s=ss((ax-.45)/(x0-.45))*f
    Q[:,0]+=np.sign(P[:,0])*dx*s; Q[:,1]-=drop/10*s*np.clip((ax-.3)/(x0-.3),0,1)
    # arms: slimmer about their own axis
    aw=M.W[:,[M.J[n] for n in ARM]].sum(1); aw[13380:]=0
    for sd in 'LR':
        pts=[jt(n+'.'+sd,Q) for n in('upperarm01','lowerarm01','wrist')]; m=np.where((aw>.05)&(np.sign(P[:,0])==np.sign(pts[0][0])))[0]; X=Q[m]; best=None
        for a,e in zip(pts[:-1],pts[1:]): u=e-a; k=np.clip(((X-a)@u)/(u@u),0,1)[:,None]; q=a+k*u; d=np.linalg.norm(X-q,axis=1); best=(q,d) if best is None else (np.where((d<best[1])[:,None],q,best[0]),np.minimum(d,best[1]))
        wr=np.clip(np.linalg.norm(X-pts[2],axis=1)/.8,0,1); Q[m]=X+(best[0]-X)*((1-arm)*aw[m]*wr)[:,None]
    # the upper back is rounded and the head carried a little forward of it
    y=P[:,1]; zc=nk[2]; h=np.exp(-((y-(nk[1]-1.35))/1.15)**2)*np.clip((zc+.25-P[:,2])/.9,0,1)*np.clip(1-ax/2.2,0,1)**.5; Q[:,2]-=back/10*h
    # the nape: fuller, running straight from the back of the skull
    if nape: g=np.exp(-((y-(nk[1]+.02))/.62)**2)*np.clip((zc+.35-P[:,2])/.5,0,1)*np.clip(1.25-ax,0,1)*(ax<1.25); Q[:,2]-=nape/10*g; Q[:,0]*=1+.045*nape*g
    if front: j5=jt('spine04')[1]; g=np.exp(-((y-j5)/1.25)**2)*np.clip((P[:,2]-zc-.1)/.8,0,1)*np.clip(1-ax/2.,0,1); Q[:,2]+=front/10*g
    return Q
