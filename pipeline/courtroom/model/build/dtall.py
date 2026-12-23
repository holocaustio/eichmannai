import sys,numpy as np,pickle
import people as M, cast as C, drape as D, gown as G
G_=dict(landau=dict(close=13.,front=22.),halevi=dict(close=9.,front=25.),raveh=dict(close=7.,front=28.),servatius=dict(close=10.,front=26.),hausner=dict(close=6.,front=28.))
ONLY=sys.argv[1].split(',') if len(sys.argv)>1 else None
cur={}
def robe(f,P,joints,V,w,tri,ut,uv):
    y0=P[:13380,1].min(); J=lambda X:(X-[0,y0,0])*.1; X,w2,t,pin,uvc,isl=G.pattern(P,joints,V,tri,w,seed=sum(map(ord,f.name)),**G_.get(f.name,{})); grow=pin*0
    hands=M.quads(M.BV,M.BU,(M.W[:,[i for i,n in enumerate(M.order) if n.startswith(('finger','wrist','neck','lowerleg','foot'))]].sum(1)>.5)[M.BV].all(1))[0]
    pickle.dump(dict(uv=uvc,sleeve=isl,X=J(X),w=w2,t=t,pin=pin,grow=grow,CV=np.r_[J(V),J(P)],Ct=np.r_[tri,hands+len(V)],Cw=np.r_[w,M.W],j={n:J(joints[n]) for n in M.order}),open(f'sim/{f.name}.pkl','wb')); print('gown',f.name,len(X),flush=True)
M.addrobe=robe; ob=M.build; R='halevi landau raveh hausner bach baror servatius wechtenbruch'.split()
C.build=lambda n,*a,**k: ob(n,*a,**k) if n in (ONLY or R) else None
C.cast()
