"""skeletons only, for the pose export"""
import json,struct,sys,numpy as np,people as M,cast as C
M.addrobe=lambda *a:None; M.SUIT=lambda *a:None; ob=M.build; L=[]
def B(n,*a,**k):
    k.pop('head',None); f=ob(n,*a,**{**k,'glasses':None,'phones':False}); L.append((n,f.j)); return f
C.build=B; C.cast(); nodes=[]
for n,j in L:
    b=len(nodes)
    for o in M.order: p=M.kpar(o); t=np.array(j[o])-(np.array(j[p]) if p else 0); nodes.append(dict(name=o,translation=[float(x) for x in t],children=[]))
    for o in M.order:
        p=M.kpar(o)
        if p: nodes[b+M.J[p]]['children'].append(b+M.J[o])
    nodes.append(dict(name=n,children=[b]))
s=json.dumps(dict(nodes=nodes)).encode(); s+=b' '*(-len(s)%4); open('jn.glb','wb').write(struct.pack('<4sIIII',b'glTF',2,20+len(s),len(s),0x4E4F534A)+s); print(len(L),'skeletons', {n:round(float(np.ptp([v[1] for v in j.values()])),2) for n,j in L[:3]})
