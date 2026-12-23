import sys,pickle,numpy as np,torch,cv2
sys.path.insert(0,'../relief/biref'); from PIL import Image; from transformers import AutoModelForImageSegmentation
torch.set_num_threads(4); net=AutoModelForImageSegmentation.from_pretrained('../relief/biref',trust_remote_code=True).float().eval(); o=[]
for n in sys.argv[1:]:
    im=pickle.load(open(f'ph/{n}_fit.pkl','rb'))['im']; x=np.asarray(Image.fromarray(im).resize((1024,1024))).astype('f4')/255; x=torch.tensor(((x-[.485,.456,.406])/[.229,.224,.225]).transpose(2,0,1)[None]).float()
    with torch.no_grad(): m=net(x)[-1].sigmoid()[0,0].numpy()
    m=cv2.resize(m,(im.shape[1],im.shape[0]),interpolation=cv2.INTER_CUBIC).clip(0,1); np.save(f'ph/{n}_m.npy',m.astype('f4')); v=(im[...,::-1]*m[...,None]+np.array([60,60,200])*(1-m[...,None])).astype('u1'); o.append(cv2.resize(v,(int(v.shape[1]*420/v.shape[0]),420)))
cv2.imwrite('ph/mt.png',np.hstack(o))
