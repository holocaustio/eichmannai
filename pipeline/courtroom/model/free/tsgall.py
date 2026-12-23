import sys,types,time,gc,numpy as np,torch
sys.modules['diso']=types.SimpleNamespace(DiffDMC=None); sys.path.insert(0,'TripoSG')
from PIL import Image
from triposg.pipelines.pipeline_triposg import TripoSGPipeline
from triposg.models.transformers import TripoSGDiTModel
torch.set_num_threads(4); import os; names=sys.argv[1].split(','); steps,seed=int(sys.argv[2]),int(sys.argv[3]); D=torch.bfloat16
t0=time.time(); pipe=TripoSGPipeline.from_pretrained('tsg',torch_dtype=D); pipe.set_progress_bar_config(disable=True); print('loaded',round(time.time()-t0),flush=True)
def cb(p,i,t,k): print('step',i,round(time.time()-t0),flush=True); return k
lat={}
def grab(p,i,t,k): lat['l']=k['latents']; return cb(p,i,t,k)
class Stop(Exception): pass
pipe.vae.set_flash_decoder=lambda:(_ for _ in ()).throw(Stop())
for n in names:
    if os.path.exists(n+'_lat.npy'): continue
    with torch.no_grad():
        try: pipe(image=Image.open(n+'_in.png').convert('RGB'),generator=torch.Generator().manual_seed(seed),num_inference_steps=steps,guidance_scale=7.0,callback_on_step_end=grab)
        except Stop: pass
    np.save(n+'_lat.npy',lat['l'].float().numpy()); print('DONE',n,round(time.time()-t0),flush=True)
