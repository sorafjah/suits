"""黒スーツのおじさん（モデル置き場の ojisan-game.glb。上着のずれを直した版）を このゲームの骨組みに つなぎなおす。
python3 ojisan.py 元.glb → ../model/ojisan.bin, ../model/ojisan-{color,normal,orm}.jpg
・骨は向きなし（休みの姿勢＝回転ゼロ）にし、上着のすそは 6まいの ゆれものに分ける"""
import sys,json,struct,numpy as np
d=open(sys.argv[1],'rb').read();n=struct.unpack('<I',d[12:16])[0];j=json.loads(d[20:20+n]);B=d[28+n:]
TY={5121:np.uint8,5123:np.uint16,5125:np.uint32,5126:np.float32};CN={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}
def acc(i):
    a=j['accessors'][i];v=j['bufferViews'][a['bufferView']];t=np.dtype(TY[a['componentType']]);c=CN[a['type']];o=v.get('byteOffset',0)+a.get('byteOffset',0)
    return np.frombuffer(B,t,a['count']*c,o).reshape(a['count'],c)
ss=lambda x,a,b:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
P=j['meshes'][0]['primitives'][0];A=P['attributes'];p=acc(A['POSITION']).astype(float);nr=acc(A['NORMAL']);uv=acc(A['TEXCOORD_0']);J=acc(A['JOINTS_0']).astype(int);w=acc(A['WEIGHTS_0']).astype(float);ix=acc(P['indices']).ravel()
sk=j['skins'][0];src=[j['nodes'][k]['name'] for k in sk['joints']];IB=acc(sk['inverseBindMatrices']).reshape(-1,4,4).transpose(0,2,1);pos={k:np.linalg.inv(m)[:3,3] for k,m in zip(src,IB)}
RN=lambda k:k.replace('leg','thigh') if k.startswith('leg') else k
W0={k:np.zeros(len(p)) for k in src}
for a in range(4):
    for i,k in enumerate(src):W0[k]+=np.where(J[:,a]==i,w[:,a],0)
# つながっている部品ごとに見て、ズボンのすそは すねに ついていくようにする（足首を曲げても さけない）
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
_,inv=np.unique(np.round(p,5),axis=0,return_inverse=True);inv=inv.ravel();t=inv[ix.reshape(-1,3)];e=np.concatenate([t[:,:2],t[:,1:]]);L=connected_components(coo_matrix((np.ones(len(e)),(e[:,0],e[:,1])),shape=(inv.max()+1,)*2))[1][inv]
for c in np.unique(L):
    k=L==c
    if p[k,1].min()<.3 and p[k,1].max()>.6:
        print('pants',k.sum(),p[k].min(0).round(2),p[k].max(0).round(2))
        for q in'LR':
            for f in('foot','toe'):W0['shin'+q][k]+=W0[f+q][k];W0[f+q][k]=0
    elif len(sys.argv)>3:print(k.sum(),p[k].min(0).round(2),p[k].max(0).round(2),[(b,round(W0[b][k].mean(),2)) for b in src if W0[b][k].mean()>.05])
coat=sum(W0[k] for k in src if k.startswith('coat'))
D={RN(k):W0[k] for k in src if not k.startswith('coat')}
c=coat>.05;print('coat y',p[c,1].min(),p[c,1].max(),'x',np.abs(p[c,0]).max(),'z',p[c,2].min(),p[c,2].max())
PAR={'spine':'hips','chest':'spine','neck':'chest','head':'neck','glass':'head','tie':'chest'}
R={RN(k):v for k,v in pos.items() if not k.startswith('coat')}
for s in'LR':PAR.update({'clav'+s:'chest','arm'+s:'clav'+s,'fore'+s:'arm'+s,'hand'+s:'fore'+s,'fing'+s:'hand'+s,'thigh'+s:'hips','shin'+s:'thigh'+s,'foot'+s:'shin'+s,'toe'+s:'foot'+s})
# すそ
WY,MY=float(sys.argv[2]) if len(sys.argv)>2 else 1.02,.90
FL={'f':(.10,.115),'s':(.19,.0),'b':(.08,-.125)};ang=np.arctan2(p[:,0],p[:,2]);tot=[];FB=[]
for k,(x,z) in FL.items():
    for s,o in((1,'L'),(-1,'R')):
        a,b='u'+k+o,'v'+k+o;R[a]=np.array([x*s*.86,WY,z*.9]);PAR[a]='hips';R[b]=np.array([x*s,MY,z]);PAR[b]=a;FB.append((a,b))
        da=np.abs((ang-np.arctan2(x*s,z)+np.pi)%(2*np.pi)-np.pi);tot.append(np.exp(-(da/.42)**2)+1e-6)
T=np.sum(tot,0);g=ss(p[:,1],.95,.85)
for(a,b),t in zip(FB,tot):D[a]=coat*t/T*(1-g);D[b]=coat*t/T*g
O=['hips','spine','chest','neck','head','glass','tie']+[k+s for s in'LR' for k in('clav','arm','fore','hand','fing','thigh','shin','foot','toe')]+[x for f in FB for x in f]
M=np.stack([D[k] for k in O],1);
# 腰まわりは となりどうしで重みを ならし、足を高く上げても さけないようにする（同じ場所の点は 同じ重み）
N=inv.max()+1;G=coo_matrix((np.ones(len(e)*2),(np.r_[e[:,0],e[:,1]],np.r_[e[:,1],e[:,0]])),shape=(N,N)).tocsr();G.data[:]=1;cnt=np.bincount(inv,minlength=N)[:,None]
U=np.stack([np.bincount(inv,M[:,i],N) for i in range(M.shape[1])],1)/cnt;yy=np.bincount(inv,p[:,1],N)/cnt[:,0];hi=np.zeros(N)
for c in np.unique(L):
    k=L==c
    if k.sum()>1500 and p[k,1].min()<.85:hi[inv[k]]=1
deg=np.maximum(np.asarray(G.sum(1)),1);mk=(hi*ss(yy,.70,.80)*(1-ss(yy,1.02,1.12)))[:,None]
for _ in range(14):U=U*(1-mk*.7)+(G@U)/deg*mk*.7
M=np.where(hi[inv][:,None]>0,U[inv],M)
o=np.argsort(-M,1)[:,:4];v=np.take_along_axis(M,o,1);v/=v.sum(1,keepdims=True);bw=np.round(v*255).astype(int);bw[np.arange(len(bw)),bw.argmax(1)]+=255-bw.sum(1)
one=np.full((len(p),4),255,'u1');rm=one.copy();rm[:,3]=0
nq=np.round(np.c_[nr/np.linalg.norm(nr,axis=1,keepdims=True),0*nr[:,0]]*32767).astype('<i2')
arr={'p':(np.round(p*16000).astype('<i2'),3),'n':(nq,4),'c':(one,4),'m':(rm,4),'uv':(uv.astype('<f4'),2),'bi':(o.astype('u1'),4),'bw':(bw.astype('u1'),4),'i':(ix.astype('<u2'),1)}
b=b'';h={}
for k,(a,c) in arr.items():a=np.ascontiguousarray(a);b+=b'\0'*(-len(b)%4);h[k]=[len(b),a.size,a.dtype.str[1:],c];b+=a.tobytes()
js=json.dumps(dict(q=1/16000,bones=O,rest=[[round(float(c),4) for c in R[k]] for k in O],par=[O.index(PAR[k]) if k in PAR else -1 for k in O],a=h),separators=(',',':')).encode();js+=b' '*(-len(js)%4)
open('../model/ojisan.bin','wb').write(struct.pack('<I',len(js))+js+b);print(len(js)+len(b)>>10,'KB',{k:np.round(R[k],3).tolist() for k in O if not k.endswith('R')})
for im in j['images']:
    q=j['bufferViews'][im['bufferView']];e=q.get('byteOffset',0);open('../model/ojisan-'+im['name'][2:]+'.jpg','wb').write(B[e:e+q['byteLength']])
