import numpy as np, cv2, os
S='/work/courtroom/real/'; T=S+'tex/'; O=S+'mat/'; os.makedirs(O,exist_ok=True)
def L(n,s=1024,g=False):
    a=cv2.imread(T+n,cv2.IMREAD_COLOR)[...,::-1]; a=cv2.resize(a,(s,s),interpolation=cv2.INTER_AREA).astype('f4')/255; return a.mean(-1) if g else a
def W(n,a,q=92): cv2.imwrite(O+n,(np.clip(a if a.ndim==2 else a[...,::-1],0,1)*255+.5).astype('u1'),[cv2.IMWRITE_JPEG_QUALITY,q])
def wrapblur(x,s): k=int(s*3); return cv2.GaussianBlur(np.pad(x,((k,k),(k,k)),'wrap'),(0,0),s)[k:-k,k:-k]
def flat(l,s): return l/np.maximum(wrapblur(l,s),1e-3)*l.mean()        # takes out the broad light and dark patches that give a repeat away
def tone(l,col,k=1.): return np.clip(np.array(col,'f4')*((l/l.mean())**k)[...,None],0,1)
def nrm(n,s=1024,k=1.):
    a=L(n,s)*2-1; a[...,:2]*=k; a/=np.linalg.norm(a,axis=-1,keepdims=True); return a*.5+.5
def orm(r,lo,hi):                                                  # the scan's own pattern of dull and shiny, brought into the range the finish had
    a,b=np.percentile(r,[2,98]); r=np.clip((r-a)/(b-a+1e-6),0,1)*(hi-lo)+lo; return np.dstack([np.ones_like(r),r,np.zeros_like(r)])
def noise(s,f,seed=0): r=np.random.default_rng(seed).normal(size=(s,s)).astype('f4'); x=wrapblur(r,f); return x/x.std()
def save(n,d,nor,rough,s=1024,ns=1024,rs=512): W(n+'.jpg',d); W(n+'_n.jpg',cv2.resize(nor,(ns,ns),interpolation=cv2.INTER_AREA)); W(n+'_r.jpg',cv2.resize(rough,(rs,rs),interpolation=cv2.INTER_AREA))
smudge=np.clip(noise(1024,24,1)*.5+noise(1024,60,2)*.5,-2,2)
# all woods lie with the grain along u
a=L('american_walnut_veneer_Diffuse.jpg',g=True); s=L('sapele_veneer_02_Diffuse.jpg'); sl=s.mean(-1)
w=flat(a,90)/a.mean()*.65+flat(sl,90)/sl.mean()*.35
save('wood',tone(w,(.40,.285,.19),1.9)*np.array([1,1,1]),nrm('american_walnut_veneer_nor_gl.jpg',k=1.0),orm(L('american_walnut_veneer_Rough.jpg',g=True)+.02*smudge,.30,.50))
save('dark',tone(w,(.235,.185,.15),2.2),nrm('american_walnut_veneer_nor_gl.jpg',k=1.5),orm(L('american_walnut_veneer_Rough.jpg',g=True)+.02*smudge,.42,.66))
c=L('oak_veneer_05_Diffuse.jpg',g=True); save('oak',tone(flat(c,90),(.53,.385,.255),1.45),nrm('oak_veneer_05_nor_gl.jpg',k=1.0),orm(L('oak_veneer_05_Rough.jpg',g=True)+.03*smudge,.34,.56))
c=L('okoume_veneer_Diffuse.jpg',g=True); save('beech',tone(flat(c,90),(.62,.44,.30),1.6),nrm('okoume_veneer_nor_gl.jpg',512,1.),orm(L('okoume_veneer_Rough.jpg',g=True),.32,.48),ns=512)
# carpet: close wool pile, wine red, trodden a little unevenly
p=L('caban_Diffuse.jpg',g=True); pile=flat(p,20)/p.mean(); m=1+.022*noise(1024,40,5)+.02*noise(1024,12,6)+.05*noise(1024,1.2,7)
save('carpet',np.array([.30,.100,.112],'f4')*((pile**2.2)*m)[...,None],nrm('caban_nor_gl.jpg',k=2.2),orm(p,.88,1.),rs=256)
# wall boards: a pale fibre board, streaked upwards
st=L('american_walnut_veneer_Diffuse.jpg',g=True).T; st=flat(st,60)/st.mean(); mo=L('linoleum_brown_Diffuse.jpg',g=True); mo=flat(mo,30)/mo.mean()
save('panel',np.array([.70,.705,.655],'f4')*(1+.40*(st-1)+.30*(mo-1)+.012*noise(1024,50,9))[...,None],nrm('linoleum_brown_nor_gl.jpg',k=.16),orm(mo,.62,.82),ns=512,rs=256)
save('white',np.array([.73,.715,.66],'f4')*(1+.5*(mo-1)+.015*noise(1024,40,3))[...,None],nrm('linoleum_brown_nor_gl.jpg',k=.08),orm(mo,.5,.68),ns=512,rs=256)
save('hallfloor',np.array([.60,.565,.49],'f4')*(1+.9*(mo-1)+.03*noise(1024,60,4))[...,None],nrm('linoleum_brown_nor_gl.jpg',k=.5),orm(mo+.05*smudge,.34,.62),ns=512,rs=512)
save('plaster',np.array([.82,.80,.75],'f4')*(1+.02*noise(1024,50,12)+.3*(mo-1))[...,None],nrm('white_plaster_02_nor_gl.jpg',k=.5),orm(mo,.75,.92),ns=512,rs=256)
b=L('painted_brick_Diffuse.jpg'); bl=b.max(-1); save('brick',np.array([.74,.715,.655],'f4')*np.clip((flat(bl,120)/bl.mean()),.25,1.25)[...,None]**.8,nrm('painted_brick_nor_gl.jpg',k=1.),orm(L('painted_brick_Rough.jpg',g=True),.6,.9),rs=256)
h=L('leather_white_Diffuse.jpg',g=True); save('hide',tone(flat(h,60),(.80,.765,.655),1.3)*(1+.015*noise(1024,50,2))[...,None],nrm('leather_white_nor_gl.jpg',k=1.3),orm(L('leather_white_Rough.jpg',g=True),.38,.60),rs=256)
h=L('hessian_380_Diffuse.jpg',g=True); save('seatcloth',tone(flat(h,60),(.60,.555,.455),1.1),nrm('hessian_380_nor_gl.jpg',512,1.),orm(h,.8,.95),ns=512,rs=256)
# a typed page, too small to read: grey lines of uneven length; the lower strip is the plain edge of a stack
H=768; pg=np.full((H,H,3),(.90,.885,.83),'f4'); rng=np.random.default_rng(4); pg*=(1+.012*cv2.resize(noise(256,14,8),(H,H)))[...,None]
for k in range(2):                                                                     # two pages side by side
    x0=int(H*.5*k); y=70
    while y<H-60:
        if rng.random()<.14: y+=17; continue
        x=x0+34; end=x0+H//2-26-int(rng.random()*rng.choice([8,40,150]))
        while x<end: n=int(rng.integers(5,22)); pg[y:y+5,x:min(x+n,end)]*=rng.uniform(.62,.78); x+=n+4
        y+=12
pg=cv2.GaussianBlur(pg,(0,0),.7); W('paper.jpg',pg)
# the emblem as relief

T2='/work/courtroom/tex/'                                   # the emblem: silver relief on blue enamel, no pale rim (there is none in the photographs)
e=cv2.imread(T2+'emblem_official.png',-1); e=cv2.resize(e,None,fx=2,fy=2,interpolation=cv2.INTER_CUBIC); al=(e[...,3]>128).astype('u1'); l=(e[...,:3].astype('f4')/255).mean(-1); core=cv2.erode(np.pad(al,40),np.ones((3,3),'u1'),iterations=26)[40:-40,40:-40]; m=np.clip((l-.35)/.3,0,1)*cv2.GaussianBlur(core.astype('f4'),(0,0),1)
h=cv2.GaussianBlur(m,(0,0),1.6)*.6+cv2.GaussianBlur(m,(0,0),5)*.8; n=np.dstack([-cv2.Sobel(h,cv2.CV_32F,1,0)*1.6,cv2.Sobel(h,cv2.CV_32F,0,1)*1.6,np.ones_like(h)]); n/=np.linalg.norm(n,axis=-1,keepdims=True); W('emblem_n.jpg',n*.5+.5)
W('emblem_r.jpg',np.dstack([0*m,.50-.22*m,0*m])); W('emblem.jpg',np.array([.115,.155,.27],'f4')*(1-m[...,None])+np.array([.80,.79,.73],'f4')*(.80+.2*np.clip(h,0,1)[...,None])*m[...,None]); cv2.imwrite(O+'emblem_a.png',al*255)
