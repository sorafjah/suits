# 形を式(SDF)で彫って、メッシュにする道具
import numpy as np, json, struct
from skimage.measure import marching_cubes
import fast_simplification as fs, trimesh
F=np.float32
A=lambda *a:np.array(a,F)
ln=lambda v:np.sqrt((v*v).sum(-1))
ss=lambda x,a,b:(lambda t:t*t*(3-2*t))(np.clip((np.asarray(x,F)-a)/(b-a),0,1))
def sph(p,c,r): return ln(p-A(*c))-r
def ell(p,c,r,rot=None):
    q=p-A(*c)
    if rot is not None:q=q@np.asarray(rot,F)
    r=A(*r);k0=ln(q/r);k1=ln(q/(r*r))+1e-9
    return k0*(k0-1)/k1
def cap(p,a,b,ra,rb=None):
    rb=ra if rb is None else rb;a=A(*a);b=A(*b);d=b-a;t=np.clip(((p-a)@d)/(d@d),0,1)
    return ln(p-a-t[...,None]*d)-(ra+(rb-ra)*t)
def poly(p,pts,rs,k=.006):
    d=None
    for i in range(len(pts)-1):
        e=cap(p,pts[i],pts[i+1],rs[i],rs[i+1]);d=e if d is None else su(d,e,k)
    return d
def box(p,c,h,r=0,rot=None):
    q=p-A(*c)
    if rot is not None:q=q@np.asarray(rot,F)
    q=np.abs(q)-(A(*h)-r);return ln(np.maximum(q,0))+np.minimum(q.max(-1),0)-r
def su(a,b,k): # なめらかに足す
    h=np.maximum(k-np.abs(a-b),0)/k;return np.minimum(a,b)-h*h*k*.25
def sd(a,b,k): return -su(-a,b,k) # a から b を引く
def si(a,b,k): return -su(-a,-b,k)
def loft(p,T,axis=1):
    # T: [y, rx, rzFront, rzBack, cz, (power)]
    T=np.asarray(T,F);o=np.argsort(T[:,0]);T=T[o];y=p[...,1]
    from scipy.interpolate import PchipInterpolator as P
    f=[P(T[:,0],T[:,i])(np.clip(y,T[0,0],T[-1,0])).astype(F) for i in range(1,T.shape[1])]
    z=p[...,2]-f[3];rz=np.where(z>0,f[1],f[2]);n=f[4] if len(f)>4 else 2.
    m=(np.abs(p[...,0]/f[0])**n+np.abs(z/rz)**n+1e-9)**(1/n)
    d=(m-1)*np.minimum(f[0],rz)*1.0
    e=np.maximum(T[0,0]-y,y-T[-1,0]);return np.maximum(d,e)
def poly2(x,y,V):
    V=np.asarray(V,F);d=np.full(x.shape,1e9,F);s=np.ones(x.shape,F);n=len(V);j=n-1
    for i in range(n):
        e=V[j]-V[i];wx=x-V[i,0];wy=y-V[i,1];t=np.clip((wx*e[0]+wy*e[1])/(e@e),0,1)
        d=np.minimum(d,(wx-e[0]*t)**2+(wy-e[1]*t)**2)
        c=np.stack([y>=V[i,1],y<V[j,1],e[0]*wy>e[1]*wx]);s=np.where(c.all(0)|(~c).all(0),-s,s);j=i
    return s*np.sqrt(d)
def mesh(fn,lo,hi,res,tris,smooth_n=True):
    lo=np.array(lo,F);hi=np.array(hi,F);n=np.ceil((hi-lo)/res).astype(int)+1
    ax=[lo[i]+np.arange(n[i])*res for i in range(3)]
    D=np.empty(n,F)
    for i in range(0,n[0],24):
        g=np.stack(np.meshgrid(ax[0][i:i+24],ax[1],ax[2],indexing='ij'),-1).astype(F);D[i:i+24]=fn(g)
    D=np.pad(D,1,constant_values=.05)
    v,f,_,_=marching_cubes(D,0,spacing=(res,)*3);v=v+lo-res
    f=f[:,::-1]
    if tris and len(f)>tris:v,f=fs.simplify(v.astype(F),f.astype(np.int32),target_count=tris,agg=4)
    v=np.asarray(v,F);f=np.asarray(f)
    m=trimesh.Trimesh(v,f,process=True);v=np.asarray(m.vertices,F);f=np.asarray(m.faces)
    c=v[f].mean(1);fl=(np.asarray(m.face_normals)*grad(fn,c.astype(F),res)).sum(1)<0
    if fl.mean()>.5:f=f[:,::-1];fl=~fl
    f=np.where((fl&(np.asarray(m.area_faces)>res*res))[:,None],f[:,::-1],f);m=trimesh.Trimesh(v,f,process=False)
    nn=grad(fn,v,res*1.0)
    g=np.asarray(m.vertex_normals,F);bad=(nn*g).sum(-1)<.2;nn[bad]=g[bad]
    return v,f,nn
def grad(fn,v,e):
    n=np.stack([fn(v+e*A(*a))-fn(v-e*A(*a)) for a in np.eye(3)],-1);return n/(ln(n)[...,None]+1e-9)
def ao(v,n,fns,ds=(.012,.03,.065,.12),k=1.):
    o=np.zeros(len(v),F)
    for i,d in enumerate(ds):
        q=v+n*d;m=np.min([f(q) for f in fns],0);o+=np.clip(d-m,0,d)/d*(.55**i)
    return np.clip(1-o*k*.55,0.12,1)
class Out:
    def __init__(s):s.P=[]
    def add(s,name,v,f,n,col,rough,metal,bi,bw,a,emi=0):
        c=np.broadcast_to(A(*col) if np.ndim(col)==1 else col,(len(v),3)).astype(F)
        full=lambda x:np.broadcast_to(np.asarray(x,F),(len(v),)).astype(F)
        s.P.append(dict(v=v,f=f,n=n,c=c,m=np.stack([full(rough),full(metal),full(a),full(emi)],-1),bi=bi,bw=bw));print(name,len(v),len(f))
    def save(s,fn,meta):
        o=0;fs_=[]
        for p in s.P:fs_.append(p['f']+o);o+=len(p['v'])
        cat=lambda k:np.concatenate([p[k] for p in s.P])
        v=cat('v');u8=lambda x:np.round(np.clip(x,0,1)*255).astype('u1')
        arr={'p':(np.round(v/meta['q']).astype('<i2'),3),'n':(np.round(np.c_[cat('n'),0*v[:,0]]*127).astype('i1'),4),'c':(u8(np.c_[np.sqrt(np.clip(cat('c'),0,1)),v[:,0]*0]),4),'m':(u8(cat('m')),4),'bi':(cat('bi').astype('u1'),4),'bw':(u8(cat('bw')),4),'i':(np.concatenate(fs_).astype('<u2' if o<65536 else '<u4'),1)}
        # 重みの合計を 255 に
        w=arr['bw'][0].astype(int);w[np.arange(len(w)),w.argmax(1)]+=255-w.sum(1);arr['bw']=(w.astype('u1'),4)
        b=b'';h={}
        for k,(a,c) in arr.items():
            a=np.ascontiguousarray(a);b+=b'\0'*(-len(b)%4);h[k]=[len(b),a.size,a.dtype.str[1:],c];b+=a.tobytes()
        j=json.dumps({**meta,'a':h},separators=(',',':')).encode();j+=b' '*(-len(j)%4)
        open(fn,'wb').write(struct.pack('<I',len(j))+j+b);print(fn,o,'verts',sum(len(p['f']) for p in s.P),'tris',(len(b)+len(j))//1024,'KB')
def W(bones,n,d):
    # d: {ボーン名: 重み配列} → 上位4つ
    M=np.zeros((n,len(bones)),F)
    for k,w in d.items():M[:,bones.index(k)]+=w
    i=np.argsort(-M,1)[:,:4];w=np.take_along_axis(M,i,1);return i,w/(w.sum(1,keepdims=True)+1e-9)
