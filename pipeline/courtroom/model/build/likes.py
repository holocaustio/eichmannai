from facefit import *
def like(photo,box=None,pick=0,skin='old_caucasian_male',glasses=0,deno=0,up=1,reg=.55,color=False,scalp=False,haircol=None,strength=1.,lowkeep=.35,occl=None,mouthclose=None,wa=.8,flip=False):
    def go(macro):
        im=Image.open(R+photo).convert('RGB')
        if box: im=im.crop(box)
        if flip: im=im.transpose(0)
        if up!=1: im=im.resize((int(im.width*up),int(im.height*up)),Image.LANCZOS)
        F=sorted(detect(im),key=lambda q:-np.ptp(q[:,1])); assert F,('no face',photo,box); L=F[pick]
        w,pose,e,Y=solve(L,macro,reg); P=morph({**macro,**{t:v for n,v in zip(NB,w) for t in SB[n]}}); Q=warp(P,pose,Y,wa)
        ph=clean_photo(im,L,glasses,deno); sk=img('skin_'+skin+'.jpg',2048)
        oc=None
        if occl: b=[v*np.ptp(L[:,1])/100 for v in occl[1:]]; c=L[occl[0],:2]; oc=lambda x,y:1-((x>c[0]+b[0])&(x<c[0]+b[1])&(y>c[1]+b[2])&(y<c[1]+b[3])).astype(float)
        t=project(Q,pose,ph,L,sk,strength=strength,color=color,scalp=scalp,haircol=haircol,lowkeep=lowkeep,occl=oc)
        print(photo,'fit %.4f yaw %.0f'%(e,np.degrees(np.arctan2(pose[0][0,2],pose[0][2,2])))); return Q,t
    return go
J_='Eichman_Trial_judges.jpg'
GH='Gideon_Hausner_and_Robert_Servatius_at_the_Eichmann_trial_USHMM_No_65284.jpg'
LK=dict(
 hausner=like(GH,(60,0,200,140),up=6,deno=6,glasses=.62,scalp=True,haircol=((50,42,36),.52)),
 servatius=like('Robert_Servatius_1961.jpg',(700,200,1600,1250),up=1,flip=True,glasses=.6,occl=(454,-60,30,-75,60)),
 eichmann=like('Adolf_Eichmann_at_Trial1961.jpg',glasses=.72,color=True,scalp=True,haircol=((58,48,40),.70),occl=(234,-60,14,-70,80)),
 halevi=like(J_,(430,740,810,1120),up=3,deno=7,glasses=.62,skin='middleage_caucasian_male'),
 landau=like(J_,(1550,800,1930,1180),up=3,deno=7,scalp=True,haircol=((92,84,76),.50)),
 raveh=like(J_,(2370,950,2750,1330),up=3,deno=7,scalp=True,haircol=((58,50,44),.72)),
)

def goatee(face,skin='middleage_caucasian_male',col=(38,30,25)):
    """by eye from a profile photograph: moustache and chin beard painted on the skin atlas"""
    def go(macro):
        import facefit as Q
        P=morph({**macro,**face}); L_=LP(P); sk=np.asarray(img('skin_'+skin+'.jpg',2048)).astype(float); uv=np.c_[BUV[:,0],1-BUV[:,1]]*1024; tid,bc,_=raster(uv,np.zeros(len(uv)),HU,1024,1024); m=tid>=0; X=(P[HT[tid[m]]]*bc[m][...,None]).sum(1)
        mouth=L_[[61,291]].mean(0); lip=L_[[13,14]].mean(0); chin=L_[152]; hw=abs(L_[61,0]); nose=L_[2]; x=abs(X[:,0]); y=X[:,1]; s=lambda v:np.clip(v,0,1)
        up=L_[0,1]; lo=L_[17,1]; mo=s((hw*1.25-x)/.05)*s((nose[1]-.02-y-(x*.10))/.03)*s((y-up+x*.12)/.03)
        side=s((x-hw*.98)/.05)*s((hw*1.42-x)/.06)*s((up+.02-y)/.05)*s((y-chin[1]+.05)/.08); ch=s((hw*1.42-x)/.07)*s((lo-.05-y)/.05)*s((y-chin[1]+.22)/.08)
        a=np.maximum(np.maximum(mo,side),ch)*(X[:,2]>mouth[2]-.55); A=np.zeros((1024,1024)); A[m]=a; A=gaussian_filter(A,1.6); r=np.random.default_rng(3); n=gaussian_filter(r.normal(size=(1024,1024)),(2.0,.7)); n/=n.std(); A=np.clip(A*(1.0+.22*n),0,.95)
        A=cv2.resize(A,(2048,2048))[...,None]; N2=cv2.resize(n,(2048,2048))[...,None]; return P,Image.fromarray(np.clip(sk*(1-A)+np.array(col)*(1+.25*N2)*A,0,255).astype('u1'))
    go.brow=True; return go
from people import det
_F=lambda **k:{a:b for d in [det(**{n:v}) for n,v in k.items()] for a,b in d.items()}
LK['baror']=goatee(_F(head__head_rectangular=.3,nose__nose_hump=.45,nose__nose_scale_vert=.4,cheek__cheek_volume=-.5,chin__chin_height=.2))
