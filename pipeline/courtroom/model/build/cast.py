import os
HEADS=1
from people import *
import cv2
def recol(suit,shirt=(.9,.89,.86),tie=(.10,.09,.12)):
    """double-breasted suit atlas: blue cloth -> suit, green shirt -> white, tie -> dark"""
    def e(im):
        a=np.asarray(im).astype(float)/255; l=a.mean(-1,keepdims=True); green=(a[...,1]>a[...,2]*1.02)&(a[...,1]>.6); H=a.shape[0]
        out=np.array(suit)*(.35+.65*l/ .22)
        out=np.where(green[...,None],np.array(shirt)*np.clip(l/.84,0,1.1),out)
        y0,y1,x0,x1=[int(v*H/512) for v in(92,156,246,284)]; t=l[y0:y1,x0:x1]; out[y0:y1,x0:x1]=np.array(tie)*(.7+.9*t)
        return Image.fromarray((np.clip(out,0,1)*255).astype('u1'))
    return e
def mono(col,ref=.27):
    def e(im):
        a=np.asarray(im).astype(float)/255; l=a.mean(-1,keepdims=True); return Image.fromarray((np.clip(np.array(col)*(l/ref)**.75,0,1)*255).astype('u1'))
    return e
def khaki(im):
    a=np.asarray(im).astype(float)/255; l=a.mean(-1,keepdims=True); n=l/(.32); out=np.array([.60,.52,.38])*np.clip(n,.2,1.5)**.55
    br=(a[...,0]>a[...,2]*1.12); out=np.where(br[...,None],a*.4,out); return Image.fromarray((np.clip(out,0,1)*255).astype('u1'))
def femsuit(col):
    def e(im):
        a=np.asarray(im).astype(float)/255; l=a.mean(-1,keepdims=True); return Image.fromarray((np.clip(np.where(l>.6,a,np.array(col)*l/.19),0,1)*255).astype('u1'))
    return e
def blacktie(im):
    a=np.asarray(im).astype(float); H=a.shape[0]; r=a[int(.0*H):int(.18*H),int(.35*H):int(.5*H)]; b=(r[...,2]>r[...,0]*1.10); b=cv2.dilate(cv2.morphologyEx(b.astype('u1'),cv2.MORPH_CLOSE,np.ones((13,13),'u1')),np.ones((3,3),'u1'))>0; r[b]=r[b].mean(-1,keepdims=True)*.12+14; return Image.fromarray(a.astype('u1'))
def cutsuit(col,tie=None):
    """single-breasted suit atlas in another cloth"""
    def e(im):
        a=np.asarray(blacktie(im)).astype(float)/255; l=a.mean(-1,keepdims=True); d=1-np.clip((l-.30)/.15,0,1); m=np.median(l[l<.30]); s=np.array(col)*np.clip((l/max(m,.02))**1.5,.42,2.1)
        return Image.fromarray((np.clip(a*(1-d)+s*d,0,1)*255).astype('u1'))
    return e
DB='toigo_male_double-breasted_suit'; EL='male_elegantsuit01'
CLOTH.update({'cut_black':cl(EL,edit=cutsuit((.20,.198,.215))),'cut_navy':cl(EL,edit=cutsuit((.128,.133,.172))),'cut_char':cl(EL,edit=cutsuit((.24,.24,.255))),'cut_grey':cl(EL,edit=cutsuit((.36,.35,.335))),'cut_tan':cl(EL,edit=cutsuit((.50,.45,.37))),'suit_char':cl(DB,edit=recol((.23,.23,.245))),'suit_navy':cl(DB,512,edit=recol((.088,.098,.135),(.62,.68,.76),(.03,.03,.04))),'suit_dark':cl(EL,edit=blacktie),'suit_grey':cl(DB,512,edit=recol((.36,.35,.33),tie=(.25,.08,.08))),'suit_tan':cl(DB,512,edit=recol((.52,.47,.38),tie=(.13,.15,.22))),
 'khaki':cl('male_casualsuit01',edit=khaki),'fem_dark':cl('toigo_female_suit',edit=femsuit((.13,.13,.15)),normal=False),'fem_blue':cl('toigo_female_suit',512,edit=femsuit((.25,.29,.36)),normal=False),
 'shirt_w':cl('male_casualsuit01',512,edit=lambda im:Image.fromarray((np.clip((lambda a:np.where((np.indices(a.shape[:2])[1]<a.shape[1]*.36)[...,None],0,0)+ (lambda l,bl:np.where(bl,np.array([.86,.85,.82])*np.clip(l/.33,.3,1.2)**.5,np.array([.24,.22,.2])*np.clip(l/.3,.2,1.5)))(a.mean(-1,keepdims=True),(a[...,2:]>a[...,:1]*1.42)))(np.asarray(im).astype(float)/255),0,1)*255).astype('u1')))})
M_='middleage_caucasian_male';O_='old_caucasian_male';Y_='young_caucasian_male';Y2='young_caucasian_male2'
F=lambda **k:{a:b for d in [det(**{n:v}) for n,v in k.items()] for a,b in d.items()}
def cast():
    from likes import LK
    import os.path as op
    b=lambda n,*a,**k: build(n,*a,**{**k,**({'head':'ph'} if os.path.exists(f'ph/{n}_head.npz') else {})}); K=dict(robe=True,cloth='suit_dark',outfit=EL)
    B=lambda w=0,d=0,neck=0,nd=0,sh=0,belly=0,**k: F(**{a:v for a,v in dict(torso__torso_scale_horiz=w,torso__torso_scale_depth=d,neck__neck_scale_horiz=neck,neck__neck_scale_depth=nd,armslegs__upperarm_shoulder_muscle=sh,stomach__stomach_pregnant=belly,**k).items() if v})
    BAROR=b('baror',old=.34,weight=.33,face=B(w=-.15),hair='short04',haircol='black',browcol='black',kippah=True,like=LK['baror'],**K)
    return [
    b('halevi',old=.42,weight=.46,face=B(w=.1),hair='short04',haircol='dark',glasses='dark',like=LK['halevi'],**K),
    b('landau',old=.55,weight=.6,muscle=.62,face=B(w=.75,d=.35,neck=.6,nd=.4,sh=.7),like=LK['landau'],**K),
    b('raveh',old=.6,weight=.38,muscle=.4,face=B(w=-.35,sh=-.4,neck=-.2),like=LK['raveh'],**K),
    b('eichmann',old=.58,weight=.33,muscle=.4,face=B(w=-.2,sh=-.3),hair='short04',haircol='dark',fringe='high',glasses='tortoise',phones=True,outfit=EL,cloth='cut_black',eyes='grey',like=LK['eichmann']),
    b('hausner',old=.5,weight=.4,muscle=.42,face=B(w=-.3,sh=-.3,belly=.15),glasses='dark',hair='short04',haircol='dark',fringe=True,like=LK['hausner'],**K),
    b('bach',old=.14,weight=.38,skin=Y_,hair='short04',haircol='black',browcol='black',face=F(head__head_rectangular=.35,nose__nose_scale_vert=.35,nose__nose_hump=.25,chin__chin_height=.2,cheek__cheek_volume=-.3,torso__torso_scale_horiz=.2),**K),
    BAROR,
    b('robinson',old=.75,weight=.66,skin=O_,hair='short04',haircol='white',fringe=True,glasses='dark',outfit=EL,cloth='cut_char',eyes='brown',face=F(head__head_round=.4,neck__neck_double=.5,stomach__stomach_pregnant=.4,torso__torso_scale_depth=.4)),
    # defence
    b('servatius',old=.66,weight=.95,muscle=.45,glasses='dark',phones=True,eyes='grey',like=LK['servatius'],face=F(neck__neck_double=.8,neck__neck_scale_horiz=1.0,neck__neck_scale_depth=.9,torso__torso_scale_horiz=.7,torso__torso_scale_depth=.7,stomach__stomach_pregnant=.6,armslegs__upperarm_shoulder_muscle=.4,cheek__cheek_volume=.45,head__head_fat=.5),**K),
    b('wechtenbruch',old=.2,weight=.45,skin=Y2,hair='short04',haircol='sandy',robe=True,phones=True,cloth='suit_dark',outfit=EL,eyes='blue',face=F(head__head_oval=.4)),
    # court staff
    b('interpreter1',old=.35,weight=.45,skin=M_,hair='short04',haircol='black',phones=True,outfit=EL,cloth='cut_char'),
    b('interpreter2',sex='female',old=.25,skin='young_caucasian_female',hair='toigo_curled_under_bob',haircol='dark',outfit='toigo_female_suit',cloth='fem_dark',brow='eyebrow001'),
    b('steno1',sex='female',old=.3,skin='middleage_caucasian_female',hair='toigo_blunt_bob',haircol='dark',outfit='toigo_female_suit',cloth='fem_blue',brow='eyebrow001'),
    b('steno2',old=.6,weight=.55,skin=O_,hair='short04',haircol='grey',fringe=True,outfit=EL,cloth='cut_grey'),
    b('clerk1',old=.4,weight=.55,skin=M_,hair='short01',haircol='black',glasses='dark',outfit=EL,cloth='cut_grey'),
    b('clerk2',old=.2,weight=.45,skin=Y_,hair='short02',haircol='dark',outfit=EL,cloth='cut_char'),
    # police
    b('guard1',old=.32,weight=.5,muscle=.6,height=.6,skin=M_,face=F(head__head_oval=.5,nose__nose_hump=.35,nose__nose_scale_horiz=.4,chin__chin_height=.3,cheek__cheek_volume=-.3),hair='short04',haircol='brown',browcol='brown',cap='navy',cloth='suit_navy'),
    b('guard2',old=.18,weight=.58,muscle=.6,height=.55,skin=Y2,face=F(head__head_round=.6,nose__nose_scale_vert=-.3,chin__chin_height=-.2,cheek__cheek_volume=.35),hair='short04',haircol='dark',cap='navy',cloth='suit_navy'),
    b('officer',old=.3,weight=.5,muscle=.6,height=.6,skin=M_,hair='short04',haircol='dark',cap='khaki',outfit='male_casualsuit01',cloth='khaki'),
    # witnesses (generic figures)
    b('witness_m',old=.55,weight=.45,skin=O_,hair='short02',haircol='grey',outfit=EL,cloth='cut_tan',eyes='brown'),
    b('witness_f',sex='female',old=.5,weight=.55,skin='middleage_caucasian_female',hair='toigo_curled_under_bob',haircol='dark',outfit='toigo_female_suit',cloth='fem_blue',brow='eyebrow001',eyes='brown'),
    ]
def crowd():
    b=build
    return [
    b('c1',old=.4,skin=M_,hair='short02',haircol='dark',outfit='male_casualsuit01',cloth='shirt_w'),
    b('c2',old=.2,skin=Y_,hair='short01',haircol='dark',outfit='male_casualsuit01',cloth='shirt_w'),
    b('c3',old=.65,weight=.65,skin=O_,hair='short04',haircol='grey',fringe=True,cloth='suit_grey'),
    b('c4',old=.5,weight=.55,skin=O_,hair='short01',haircol='black',cloth='suit_char',glasses='dark'),
    b('c5',sex='female',old=.3,skin='middleage_caucasian_female',hair='toigo_blunt_bob',haircol='dark',outfit='toigo_female_suit',cloth='fem_blue',brow='eyebrow001'),
    b('c6',sex='female',old=.6,weight=.65,skin='middleage_caucasian_female',hair='toigo_curled_under_bob',haircol='grey',outfit='toigo_female_suit',cloth='fem_dark',brow='eyebrow001'),
    ]
if __name__=='__main__':
    c=cast(); write(c,'people_raw.glb',mats); print([(f.name,round(f.top,2),sum(len(p['i'])//3 for p in f.parts)) for f in c])
    os.environ['TS']='512'; write(crowd(),'crowd_raw.glb',mats)
