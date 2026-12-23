import numpy as np,json,sys,cv2
src=sys.argv[1] if len(sys.argv)>1 else '.'; info={}
for n in('stage','hall'):
    d=np.load(f'{src}/lm_{n}.npz'); a=np.clip(d['full'].astype('f4')-d['key'].astype('f4'),0,None); m=a.max(-1)
    K=float(np.percentile(m[m>0],99.7)); v=np.clip(a/K,0,1); s=np.where(v<=.0031308,v*12.92,1.055*v**(1/2.4)-.055)
    cov=(d['full'].max(-1)>0).astype('f4'); s=s.astype('f4'); s=np.where(cov[...,None]>0,s,0)
    def nb(x,w,sg): return cv2.GaussianBlur(x*w[...,None],(0,0),sg)/np.maximum(cv2.GaussianBlur(w,(0,0),sg),1e-4)[...,None]
    med=np.dstack([cv2.medianBlur(s[...,i],5) for i in range(3)]); med=np.where((cv2.blur(cov,(5,5))>.99)[...,None],med,s)
    med=nb(med,cov,1.6); g=nb(med,cov,6.0); R=12; num=np.zeros_like(s); den=np.zeros(cov.shape,'f4')   # joint bilateral, guided by the smoothed light
    for dy in range(-R,R+1,2):
        for dx in range(-R,R+1,2):
            q=np.roll(med,(dy,dx),(0,1)); qg=np.roll(g,(dy,dx),(0,1)); w=np.roll(cov,(dy,dx),(0,1))*np.exp(-(dx*dx+dy*dy)/(2*6.**2)-((qg-g)**2).sum(-1)/(2*.05**2)); num+=q*w[...,None]; den+=w
    f=np.where((cov>0)[...,None],num/np.maximum(den,1e-5)[...,None],0)
    from scipy.ndimage import distance_transform_edt as edt; ix=edt(cov==0,return_distances=False,return_indices=True); fill=f[ix[0],ix[1]]   # every empty texel takes its nearest lit neighbour
    s=fill+(np.random.default_rng(0).random(s.shape)-.5)/255
    cv2.imwrite(f'out/lm_{n}.webp',(np.clip(s,0,1)*255+.5).astype('u1')[...,::-1],[cv2.IMWRITE_WEBP_QUALITY,90]); info[n]=round(K,4)
print(info); json.dump(info,open('out/lm.json','w'))
