import cv2,numpy as np
from concurrent.futures import ThreadPoolExecutor
J='../ref/Eichman_Trial_judges.jpg'; k=590/495
D=dict(
 halevi=(J,(330,640),k,(85,112,310),[(225,130),(300,150),(318,200),(318,285),(395,318),(395,422),(85,422),(110,360),(160,340),(205,345),(180,315),(145,265),(150,180),(180,140)]),
 landau=(J,(1450,700),k,(75,118,310),[(225,137),(280,165),(303,210),(303,265),(370,300),(385,428),(75,428),(95,370),(165,345),(175,350),(150,310),(138,260),(140,200),(170,155)]),
 raveh=(J,(2270,850),k,(70,100,310),[(200,118),(270,140),(300,190),(297,280),(380,325),(380,410),(70,410),(100,362),(150,342),(140,300),(132,260),(122,225),(130,180),(155,138)]),
 hausner=('../ref/Gideon_Hausner_and_Robert_Servatius_at_the_Eichmann_trial_USHMM_No_65284.jpg',(0,0),1,(65,4,150),[(140,18),(163,30),(165,60),(190,72),(225,100),(235,155),(135,155),(135,110),(112,102),(98,85),(95,62),(85,60),(88,47),(100,40),(115,20)]),
 bach=('../ref/500-Gavriel_Bach_at_Eichman_trial.jpg',(0,0),1,(160,8,110),[(190,20),(215,18),(232,35),(233,55),(232,72),(265,95),(275,118),(185,118),(195,100),(200,84),(180,82),(173,70),(175,60),(172,50),(178,35)]),
 baror=('../ref/500-Yaakov_Bar-Or_at_Eichmann_trial1961.jpg',(0,0),1,(40,145,220),[((a-1002)/.66,(b-500)/.66) for a,b in [(1083,632),(1095,612),(1125,604),(1150,612),(1169,636),(1171,665),(1163,690),(1148,712),(1128,728),(1112,722),(1108,705),(1118,740),(1030,740),(1045,705),(1065,682),(1080,665)]]),
 servatius=('../ref/Robert_Servatius_1961.jpg',(0,0),3044/495,(108,38,192),[(200,50),(240,65),(250,110),(258,138),(290,165),(300,230),(130,230),(150,210),(172,182),(165,152),(145,130),(143,90),(145,75),(160,60)]))
def go(n):
    f,o,k,(x,y,w),P=D[n]; im=cv2.imread(f); S=1024; q=S/w
    x0,y0,s=int(o[0]+x*k),int(o[1]+y*k),int(w*k); a=im[max(y0,0):y0+s,x0:x0+s]; a=cv2.fastNlMeansDenoisingColored(a,None,5,3,5,15); a=cv2.resize(a,(S,S),interpolation=cv2.INTER_CUBIC if s<S else cv2.INTER_AREA)
    p=((np.array(P,float)-[x,y])*q).astype(int); m=np.full((S,S),cv2.GC_BGD,'u1'); t=np.zeros((S,S),'u1'); cv2.fillPoly(t,[p],1); K=lambda r:np.ones((r,r),'u1'); m[cv2.dilate(t,K(60))>0]=cv2.GC_PR_BGD; m[t>0]=cv2.GC_PR_FGD; m[cv2.erode(t,K(60))>0]=cv2.GC_FGD
    cv2.grabCut(a,m,None,np.zeros((1,65)),np.zeros((1,65)),5,cv2.GC_INIT_WITH_MASK); u=((m==1)|(m==3)).astype('u1'); u=cv2.morphologyEx(cv2.morphologyEx(u,cv2.MORPH_OPEN,K(19)),cv2.MORPH_CLOSE,K(15))
    if n in('landau','raveh','hausner'):
        h=u.copy(); h[dict(landau=320,raveh=430,hausner=290)[n]:]=0; c_=cv2.findContours(h,0,2)[0]; c_=max(c_,key=cv2.contourArea); cv2.fillPoly(u,[cv2.convexHull(c_)],1)
    if n=='hausner': u[655:770,330:455]=0
    if n=='servatius': u[750:,:480]=0
    _,l,st,_=cv2.connectedComponentsWithStats(u); u=(l==1+st[1:,4].argmax()).astype('f4')
    al=cv2.GaussianBlur(u,(0,0),2)[...,None]; r=(a*al+255*(1-al)).astype('u1'); T=1147; c=np.full((T,T,3),255,'u1'); c[61:61+S,61:61+S]=r; c=cv2.resize(c,(1024,1024),interpolation=cv2.INTER_AREA); cv2.imwrite(n+'_in.png',c); return c
with ThreadPoolExecutor(4) as e: R=list(e.map(go,D))
cv2.imwrite('ins.png',np.hstack([cv2.resize(r,(285,285),interpolation=cv2.INTER_AREA) for r in R]))
