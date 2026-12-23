"""photo + solved head for each man. fitted(name) -> dict"""
import sys,os; sys.path.insert(0,'/work/courtroom/build'); os.chdir('/work/courtroom/build')
import numpy as np,cv2,pickle
from PIL import Image
J_='Eichman_Trial_judges.jpg'; GH='Gideon_Hausner_and_Robert_Servatius_at_the_Eichmann_trial_USHMM_No_65284.jpg'
CF=dict(
 eichmann=dict(photo='Adolf_Eichmann_at_Trial1961.jpg',up=1,m=dict(old=.58,weight=.33,muscle=.4),color=True),
 halevi=dict(photo=J_,box=(430,740,810,1120),up=3,m=dict(old=.42,weight=.46)),
 landau=dict(photo=J_,box=(1550,800,1930,1180),up=3,m=dict(old=.55,weight=.6,muscle=.62)),
 raveh=dict(photo=J_,box=(2370,950,2750,1330),up=3,m=dict(old=.6,weight=.38,muscle=.4)),
 servatius=dict(photo='Robert_Servatius_1961.jpg',box=(700,200,1600,1250),up=1,flip=True,m=dict(old=.66,weight=.95,muscle=.45)),
 baror=dict(photo='500-Yaakov_Bar-Or_at_Eichmann_trial1961.jpg',box=(95,145,285,375),up=4,m=dict(old=.34,weight=.33,muscle=.5),yaw=88,pitch=24,ear=[(181,221),(166,241),(172,266)],
  pts={9:(246,257),168:(234,273),1:(235,303),2:(221,308),0:(214,314),17:(207,323),199:(203,335),152:(190,346),33:(224,268),61:(202,313),98:(224,303),10:(251,232)}),
 bach=dict(photo='500-Gavriel_Bach_at_Eichman_trial.jpg',box=(160,10,245,110),up=10,m=dict(old=.14,weight=.38,muscle=.5),yaw=-84,pitch=2,ear=[(205,51),(211,58),(201,70)],
  outline=[(181,31),(178,37),(175,46),(176.5,51),(171,57),(168.3,62),(169,65),(175,66),(174.5,70),(175.8,72.5),(175,74),(176,76.5),(175,80),(177,83.5),(182,84),(188,86),(192,91),(196,95),(230,95),(228,74),(231,64),(234.5,50),(233,35),(225,23),(210,18.5),(198,19),(188,22.5)],
  pts={9:(176,47),168:(176.5,51),1:(168.6,62),2:(175,66),0:(174.5,70),17:(175.2,75),199:(175.5,80.5),152:(181,84),263:(182,54),291:(179,72.5),327:(177,65),10:(180,35),300:(186,51)}),
 hausner=dict(photo=GH,box=(60,0,200,140),up=6,m=dict(old=.5,weight=.4,muscle=.42)),
)
def photo(n):
    from lmk import R
    c=CF[n]; im=Image.open(R+c['photo']).convert('RGB')
    if c.get('box'): im=im.crop(c['box'])
    if c.get('flip'): im=im.transpose(0)
    if c['up']!=1: im=im.resize((int(im.width*c['up']),int(im.height*c['up'])),Image.LANCZOS)
    return im
def fitted(n,reg=.55,wa=.8):
    f=f'ph/{n}_fit.pkl'
    if os.path.exists(f): return pickle.load(open(f,'rb'))
    from facefit import macros,solve,morph,warp,SB,NB,detect,LP
    c=CF[n]; im=photo(n)
    if 'pts' in c:
        from scipy.optimize import least_squares; import likes
        from people import det
        F=lambda **k:{a:b for d in [det(**{q:v}) for q,v in k.items()] for a,b in d.items()}; fc=F(head__head_rectangular=.35,nose__nose_scale_vert=.35,nose__nose_hump=.25,chin__chin_height=.2,cheek__cheek_volume=-.3) if n=='bach' else F(head__head_rectangular=.3,nose__nose_hump=.45,nose__nose_scale_vert=.4,cheek__cheek_volume=-.5,chin__chin_height=.2)
        P=morph({**macros('male',**c['m']),**fc}); X=LP(P); ii=np.array(list(c['pts'])); y=(np.array(list(c['pts'].values()),float)-c['box'][:2])*c['up']; S0=np.ptp(y[:,1]); k0=S0/np.ptp(X[ii,1]); from align0 import EV0; near=1 if c['yaw']<0 else -1
        e=P[EV0]*[near,1,1]; ey_=(np.array(c['ear'],float)-c['box'][:2])*c['up']; A=np.r_[X[ii],e]; B=np.r_[y,ey_]
        R0=cv2.Rodrigues(np.array([0,0,np.radians(-c['pitch']*np.sign(c['yaw']))]))[0]@cv2.Rodrigues(np.array([0,np.radians(c['yaw']),0.]))[0]
        def pj(q,V): R_=cv2.Rodrigues(q[:3])[0]@R0; v=V@R_.T*k0*np.exp(q[3]); return np.c_[v[:,0]+q[4]*S0,-(v[:,1]+q[5]*S0)],R_
        c0=pj(np.zeros(6),A)[0].mean(0)-B.mean(0); q=least_squares(lambda q:np.r_[((pj(q,A)[0]-B)/S0).ravel(),q[:2]*(4. if n=='baror' else .35)],np.r_[0,0,0,0,-c0[0]/S0,c0[1]/S0],loss='soft_l1',f_scale=.03).x; _,R_=pj(q,A)
        pose=(R_,k0*np.exp(q[3]),q[4:6]*S0); L=np.c_[pj(q,X)[0],np.zeros(468)]; L[ii,:2]=y; lw=np.zeros(468); lw[ii]=3.; r=np.linalg.norm(pj(q,A)[0]-B,axis=1)/S0
        d=dict(P0=P,P=P,pose=pose,L=L,lw=lw,im=np.asarray(im),yaw=np.degrees(np.arctan2(R_[0,2],R_[2,2])),err=r.mean(),err0=r.max()); pickle.dump(d,open(f,'wb')); print(n,'profile yaw %.0f, points off by %.3f'%(d['yaw'],r.mean())); return d
    L=sorted(detect(im),key=lambda q:-np.ptp(q[:,1]))[0]; mac=macros('male',**c['m']); w,pose,e,Y=solve(L,mac,reg); P=morph({**mac,**{t:v for a,v in zip(NB,w) for t in SB[a]}}); Q=warp(P,pose,Y,wa)
    X=LP(Q); q=X@pose[0].T*pose[1]; r=np.c_[q[:,0]+pose[2][0],-(q[:,1]+pose[2][1])]-L[:468,:2]; S0=np.ptp(L[:,1])
    d=dict(P0=P,P=Q,pose=pose,L=L,im=np.asarray(im),yaw=np.degrees(np.arctan2(pose[0][0,2],pose[0][2,2])),err=np.linalg.norm(r,axis=1).mean()/S0,err0=e); pickle.dump(d,open(f,'wb')); return d
if __name__=='__main__':
    from facefit import raster,HT,BV,BU,quads,normals
    for n in sys.argv[1:]:
        d=fitted(n); P=d['P']; Rq,k,t=d['pose']; im=d['im'][...,::-1].copy(); f=900/im.shape[0]; im=cv2.resize(im,None,fx=f,fy=f); q=P@Rq.T*k; xy=np.c_[q[:,0]+t[0],-(q[:,1]+t[1])]*f; tid,bc,zb=raster(xy,q[:,2],HT,*im.shape[:2]); N=normals(P,quads(BV,BU)[0])@Rq.T; m=tid>=0; nz=(N[HT[tid[m]]]*bc[m][...,None]).sum(1); sh=np.zeros(im.shape); s=np.clip(nz@np.array([.3,.5,.8]),0,1)*230; sh[m]=s[:,None]
        ov=im.copy(); cs,_=cv2.findContours(m.astype('u1'),cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE); cv2.drawContours(ov,cs,-1,(0,255,255),2)
        for p in d['L'][:468,:2]*f: cv2.circle(ov,(int(p[0]),int(p[1])),1,(0,255,0),-1)
        cv2.imwrite(f'ph/{n}_ov.png',np.hstack([im,ov,sh.astype('u1')])); print(n,'yaw %.0f err %.4f (basis %.4f)'%(d['yaw'],d['err'],d['err0']),im.shape,'px/head',np.ptp(d['L'][:,1]))
