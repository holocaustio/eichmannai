import gzip,json,struct,numpy as np
A='/work/courtroom/dl/npm/ara3d-data/package/assets/'
def load(f):
    b=gzip.open(A+f).read(); n=struct.unpack('<I',b[4:8])[0]; h=json.loads(b[8:8+n]); o=8+n
    out={}
    for a in h['arrays']:
        dt=np.dtype({'Uint32Array':'<u4','Uint16Array':'<u2','Int16Array':'<i2','Uint8Array':'u1','Float32Array':'<f4','Int8Array':'i1'}[a['type']])
        out[a['name']]=np.frombuffer(b,dt,a['length'],o+a['offset']).copy()
    return h['meta'],out
