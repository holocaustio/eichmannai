"""cast.py on four cores: every figure is built by a worker, then written once"""
import sys,os,pickle,time,multiprocessing as mp
names='servatius landau eichmann halevi hausner raveh bach baror robinson wechtenbruch interpreter1 interpreter2 steno1 steno2 clerk1 clerk2 guard1 guard2 officer witness_m witness_f'.split()
def work(n):
    import people as M,cast as C
    ob=M.build; got={}
    def b(q,*a,**k):
        if q!=n: return None
        got['f']=ob(q,*a,**k); return got['f']
    C.build=b; M.LIKE.clear(); M.FOLDS.clear(); C.cast(); f=got['f']; fn=f'sim/fig_{n}.pkl'; pickle.dump((f,dict(M.LIKE),dict(M.FOLDS)),open(fn,'wb')); return n
if __name__=='__main__':
    t=time.time(); os.environ['OMP_NUM_THREADS']='1'; only=sys.argv[1].split(',') if len(sys.argv)>1 and sys.argv[1] else names
    with mp.get_context('spawn').Pool(4) as p:
        for n in p.imap_unordered(work,only): print(n,'%.0fs'%(time.time()-t),flush=True)
    import people as M,cast as C,tunic
    def b(q,*a,**k):
        f,l,fo=pickle.load(open(f'sim/fig_{q}.pkl','rb')); 
        if q=='eichmann': [p.__setitem__('mat',p['mat'].replace('cut_black','cut_navy')) for p in f.parts]; fo={k.replace('cut_black','cut_navy'):v for k,v in fo.items()}
        tunic.dress(q,f); 
        for p in f.parts:
            if q.startswith('guard') and p['mat']=='metal': p['mat']='metal_badge_cap'; c=p['p'].mean(0); p['p']=c+(p['p']-c)*[1.75,2.1,1.15]
        M.LIKE.update(l); M.FOLDS.update(fo); return f
    C.build=b; c=C.cast(); M.write(c,"people_raw.glb",M.mats); print("written %.0fs"%(time.time()-t))
