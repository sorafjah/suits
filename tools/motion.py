"""モデル置き場の ojisan-game.glb の動きを、このゲームの骨（休みの姿勢＝回転ゼロ）に うつす。
python3 motion.py 元.glb → ../model/motion.json  {名前:{fps,n,b:[骨],h:[腰の位置],q:[回転 -999〜999]}}"""
import sys,json,struct,numpy as np
from scipy.spatial.transform import Rotation as Ro
d=open(sys.argv[1],'rb').read();n=struct.unpack('<I',d[12:16])[0];j=json.loads(d[20:20+n]);B=d[28+n:]
TY={5120:np.int8,5122:np.int16,5121:np.uint8,5123:np.uint16,5125:np.uint32,5126:np.float32};CN={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}
def acc(i):
    a=j['accessors'][i];v=j['bufferViews'][a['bufferView']];t=np.dtype(TY[a['componentType']]);c=CN[a['type']];o=v.get('byteOffset',0)+a.get('byteOffset',0);s=v.get('byteStride') or t.itemsize*c
    r=np.stack([np.frombuffer(B,t,c,o+k*s) for k in range(a['count'])]).astype(float)
    return r/32767 if a.get('normalized') and t==np.int16 else r
N=j['nodes'];par={c:i for i,x in enumerate(N) for c in x.get('children',[])};ix={x.get('name'):i for i,x in enumerate(N)};sk=j['skins'][0]
IB=acc(sk['inverseBindMatrices']).reshape(-1,4,4).transpose(0,2,1);bind={k:Ro.from_matrix(np.linalg.inv(m)[:3,:3]) for k,m in zip(sk['joints'],IB)}
BN=['hips','spine','chest','neck','head']+[k+s for s in'LR' for k in('clav','arm','fore','hand','leg','shin','foot','toe')]
P0={'spine':'hips','chest':'spine','neck':'chest','head':'neck'}
for s in'LR':P0.update({'clav'+s:'chest','arm'+s:'clav'+s,'fore'+s:'arm'+s,'hand'+s:'fore'+s,'leg'+s:'hips','shin'+s:'leg'+s,'foot'+s:'shin'+s,'toe'+s:'foot'+s})
out={}
for an in j['animations']:
    if an['name'] not in sys.argv[2:]:continue
    ch={};T=0
    for c in an['channels']:
        s=an['samplers'][c['sampler']];t=acc(s['input'])[:,0];ch[c['target']['node'],c['target']['path']]=(t,acc(s['output']));T=max(T,t[-1])
    m=int(round(T*20))+1;ts=np.linspace(0,T,m);W={}
    def world(i):
        if i in W:return W[i]
        if (i,'rotation') in ch:
            t,v=ch[i,'rotation'];v=v.copy()
            for a in range(1,len(v)):
                if v[a]@v[a-1]<0:v[a]*=-1
            q=np.stack([np.interp(ts,t,v[:,k]) for k in range(4)],1);r=Ro.from_quat(q)
        else:r=Ro.from_quat(np.tile(N[i].get('rotation',[0,0,0,1]),(m,1)))
        W[i]=world(par[i])*r if i in par else r;return W[i]
    D={k:world(ix[k])*bind[ix[k]].inv() for k in BN};Q=[]
    for k in BN:
        q=(D[P0[k]].inv()*D[k] if k in P0 else D[k]).as_quat()
        for a in range(1,m):
            if q[a]@q[a-1]<0:q[a]*=-1
        Q.append(q)
    t,v=ch[ix['hips'],'translation'];h=np.stack([np.interp(ts,t,v[:,k]) for k in range(3)],1)
    out[an['name']]=dict(fps=20,n=m,b=[k.replace('leg','thigh') for k in BN],h=[round(float(x),4) for x in h.ravel()],q=[int(x) for x in np.round(np.stack(Q,1)*999).ravel()]);print(an['name'],m,h[0],h[-1])
open('../model/motion.json','w').write(json.dumps(out,separators=(',',':')))
