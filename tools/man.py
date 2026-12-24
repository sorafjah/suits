from sdf import *
import sys
C40,S40=np.cos(np.radians(40)),np.sin(np.radians(40))
SH=A(.160,1.428,-.014);D=A(S40,-C40,0);U=A(0,0,1);PN=A(-C40,-S40,0)
EL=SH+D*.29;WR=EL+D*.262
HP=A(.088,.965,0);KN=A(.098,.53,.012);AN=A(.102,.095,-.018);TO=A(.108,.03,.115)
B={'hips':(0,.985,0),'spine':(0,1.12,-.008),'chest':(0,1.29,-.012),'neck':(0,1.53,-.024),'head':(0,1.60,-.006)}
PAR={'spine':'hips','chest':'spine','neck':'chest','head':'neck'}
for s,k in((1,'L'),(-1,'R')):
    m=lambda v:(float(v[0]*s),float(v[1]),float(v[2]))
    for n,v,pa in(('clav',A(.03,1.445,.0),'chest'),('arm',SH,'clav'+k),('fore',EL,'arm'+k),('hand',WR,'fore'+k),('thigh',HP,'hips'),('shin',KN,'thigh'+k),('foot',AN,'shin'+k),('toe',TO,'foot'+k)):B[n+k]=m(v);PAR[n+k]=pa
# ネクタイと上着のすそ
TY=[1.475,1.375,1.27,1.165]
FL={'fA':(.105,.098),'sA':(.163,.0),'bA':(.075,-.112)}
WY,MY=1.09,.95
XR=lambda p:np.stack([np.abs(p[...,0]),p[...,1],p[...,2]],-1)
JT=[[.795,.172,.125,.128,0,2.3],[.88,.166,.121,.126,-.002,2.3],[.97,.159,.114,.12,-.004,2.3],[1.09,.137,.098,.102,-.004,2.2],[1.17,.139,.105,.107,-.006,2.3],[1.3,.163,.116,.116,-.01,2.35],[1.37,.163,.112,.116,-.013,2.35],[1.42,.150,.099,.108,-.015,2.3],[1.46,.122,.083,.094,-.018,2.2],[1.5,.090,.070,.080,-.021,2.1],[1.535,.066,.062,.068,-.024,2]]
def torso(q):return loft(q,JT)
def sleeve(q,off=0):
    s=((q-SH)@D);u=q[...,2]
    r=.0024*np.sin(s*92+u*30)*np.exp(-((s-.285)/.07)**2)+.0028*np.sin(s*130-u*40)*np.exp(-((s-.5)/.06)**2)
    d=su(cap(q,SH,EL,.0545,.047),cap(q,EL,WR+D*-.004,.047,.0415),.02);return d-r-off
def jout(p):
    q=XR(p);d=torso(q)
    d=su(d,cap(q,(.055,1.497,-.022),(.146,1.436,-.015),.030,.044),.035)
    d=su(d,np.maximum(sleeve(q),((q-WR)@D)),.028)
    return d
OPY=[.79,.9,1.0,1.09,1.2,1.3,1.4,1.5,1.56];OPX=[.105,.082,.062,.05,.05,.058,.062,.05,.04]
opn=lambda y:np.interp(y,OPY,OPX).astype(F)
def jacket(p):
    q=XR(p);d=jout(p);y=p[...,1]
    r=.0025*np.sin(y*95+q[...,0]*70)*np.exp(-((y-1.1)/.05)**2)*ss(p[...,2],.02,-.06);d=d-r
    inner=np.maximum(torso(q)+.011,y-1.2);d=np.maximum(d,-inner)
    o=np.maximum(q[...,0]-opn(y),-p[...,2]+.03);d=np.maximum(d,-o)
    vent=np.maximum(np.abs(q[...,0]-.078+(.0)*y)-.0035-.02*ss(y,.95,.79),np.maximum(p[...,2]+.03,y-.985));d=np.maximum(d,-vent)
    return d
def slab(p,off,th): return np.abs(jout(p)-off)-th
LP=[(.05,1.512),(.066,1.30),(.05,1.14),(.045,1.10),(.062,1.16),(.099,1.30),(.118,1.425),(.082,1.418),(.088,1.45),(.078,1.5),(.062,1.535)]
def lapel(p):
    q=XR(p);d=np.maximum(poly2(q[...,0]-.0,q[...,1],LP),slab(p,.0055,.0046));return np.maximum(d,-p[...,2]-.0)
def colj(p): # 上着のえり（首のうしろ）
    q=XR(p);n=cap(q,(0,1.44,-.036),(0,1.66,-.012),.0655);y=p[...,1]
    d=np.abs(n-.006)-.0045;return np.maximum(np.maximum(d,p[...,2]-.034),np.maximum(y-1.556+.5*np.maximum(p[...,2]+.035,0),1.49-y))
def neckc(q):return cap(q,(0,1.44,-.036),(0,1.66,-.012),.0565)
def collar(p):
    q=XR(p);y=p[...,1];n=neckc(q);top=1.570-.24*(p[...,2]+.06)
    d=np.maximum(np.maximum(np.abs(n-.004)-.003,y-top),1.49-y)
    w=np.maximum(np.maximum(poly2(q[...,0],y,[(.004,1.545),(.05,1.565),(.052,1.485),(.034,1.478)]),np.abs(n-.0095)-.003),-p[...,2])
    return np.minimum(d,w)
def shirt(p):
    q=XR(p);d=torso(q)+.0125;return np.maximum(np.maximum(d,q[...,0]-opn(p[...,1])-.03),np.maximum(-p[...,2]+.015,np.maximum(1.0-p[...,1],p[...,1]-1.53)))
def pants(p):
    q=XR(p);y=p[...,1]
    h=loft(q,[[.86,.150,.095,.105,0,2.2],[.95,.15,.095,.108,0,2.2],[1.04,.126,.086,.09,-.003,2.2]])
    k=.0035*np.sin(y*105+q[...,2]*38)*np.exp(-((y-.53)/.06)**2)+.004*np.sin(y*120-q[...,2]*30)*np.exp(-((y-.14)/.045)**2)
    HP2=(.08,.9,-.004)
    l=su(cap(q,HP2,KN,.083,.0585),cap(q,KN,AN+A(0,-.02,.004),.0585,.054),.03)-k
    l=np.maximum(l,.062+.25*np.maximum(q[...,2],0)*0-y);l=np.maximum(l,.004-q[...,0])
    cr=cap(q,(.092,.86,.07),(.1,.09,.034),.012,.006);l=su(l,cr,.03)
    d=su(h,l,.05);return np.maximum(d,.006*(y<.84)-q[...,0]*(y<.84)-1*(y>=.84))
def shoe(p):
    q=XR(p);q=q-A(.104,0,0);c,s=np.cos(.1),np.sin(.1);q=np.stack([q[...,0]*c-q[...,2]*s,q[...,1],q[...,0]*s+q[...,2]*c],-1)
    d=su(ell(q,(0,.048,-.035),(.037,.06,.052)),ell(q,(0,.03,.075),(.043,.044,.105)),.035)
    d=su(d,ell(q,(0,.024,.15),(.029,.028,.055)),.03)
    sole=np.maximum(np.abs(q[...,1]-.009)-.009,ell(np.stack([q[...,0],q[...,1]*0,q[...,2]],-1),(0,0,.052),(.0465,.1,.152)))
    sole=np.maximum(sole,-np.maximum(np.abs(q[...,2]-.03)-.025,q[...,1]-.01))
    d=np.maximum(d,.012-q[...,1]);return np.minimum(d,sole)
def hloc(q):
    r=q-WR;return np.stack([r@D,r@U,r@PN],-1)
def hand(p):
    h=hloc(XR(p))
    d=su(cap(h,(-.03,0,0),(.02,0,0),.026,.026),box(h,(.052,.002,.004),(.037,.039,.0155),.013),.03)
    d=su(d,ell(h,(.036,.03,.016),(.03,.017,.016)),.014)
    for i,(u,l) in enumerate(((.031,1),(.0105,1.06),(-.0095,1),(-.028,.88))):
        r=.0101 if i<3 else .0088
        d=su(d,poly(h,[(.08*l+.004,u,-.002),(.112*l,u*.97,.013),(.108*l,u*.95,.04),(.08*l,u*.93,.046)],[r*1.08,r,r*.95,r*.85],.004),.0045)
    d=su(d,poly(h,[(.022,.03,.012),(.05,.05,.03),(.082,.047,.041),(.1,.038,.045)],[.0135,.012,.0105,.009],.008),.006)
    return d
def cuff(p):
    q=XR(p);s=(q-WR)@D;r=ln(q-WR-s[...,None]*D);return np.maximum(np.abs(r-.0335)-.0035,np.abs(s-.0)-.017)
# ---- 頭 ----
HD=-.026
def headf(p):
    return headr(p)
def headr(p):
    p0=p;p=p-A(0,HD,0);q=XR(p);x,y,z=q[...,0],q[...,1],q[...,2]
    d=ell(q,(0,1.752,-.018),(.0735,.086,.095))
    d=su(d,ell(q,(0,1.70,.03),(.0585,.088,.056)),.04)
    d=su(d,poly(q,[(.0535,1.675,-.010),(.0465,1.648,.010),(.021,1.624,.056),(0,1.619,.068)],[.0115,.0125,.0145,.0155],.012),.034)
    d=su(d,ell(q,(0,1.6165,.075),(.021,.0135,.0135)),.016)
    d=su(d,ell(q,(.047,1.700,.052),(.02,.010,.027)),.02)
    d=su(d,cap(q,(.006,1.737,.082),(.046,1.739,.062),.0095,.008),.018)
    d=sd(d,ell(q,(.0735,1.660,.056),(.0155,.026,.028)),.032)
    d=sd(d,ell(q,(.031,1.718,.097),(.019,.0105,.014)),.014)
    d=su(d,cap(q,(0,1.732,.086),(0,1.690,.1075),.0062,.0082),.012)
    d=su(d,ell(q,(0,1.6875,.1045),(.0095,.0085,.0105)),.006)
    d=su(d,ell(q,(.0105,1.685,.0945),(.0065,.0068,.0095)),.005)
    d=su(d,ell(q,(0,1.6555,.0775),(.026,.02,.0135)),.018)
    d=su(d,ell(q,(.005,1.6600,.0895),(.0155,.0036,.0052)),.005)
    d=su(d,ell(q,(0,1.6505,.0880),(.0155,.0046,.0058)),.005)
    d=sd(d,cap(q,(0,1.6555,.096),(.021,1.6546,.084),.0010,.0008),.0025)
    d=sd(d,ell(q,(0,1.6385,.094),(.022,.0055,.008)),.010)
    e=ell(q,(.0775,1.707,-.014),(.0065,.031,.0185),rot=[[1,0,.0],[0,.97,-.2],[0,.2,.97]]);e=sd(e,ell(q,(.085,1.71,-.010),(.006,.02,.0105)),.004)
    d=su(d,e,.006)
    d=su(d,cap(q,(0,1.44,-.036),(0,1.66,-.016),.0505,.0475),.02)
    d=su(d,cap(q,(.012,1.50,.012),(.046,1.65,-.03),.007,.008),.02)
    return np.maximum(d,1.44-p0[...,1])
def skull(q):
    d=ell(q,(0,1.752,-.018),(.0735,.086,.095));return su(d,ell(q,(0,1.70,.03),(.0585,.088,.056)),.04)
rng=np.random.default_rng(5)
def strands():
    L=[]
    def proj(v):
        v=np.array(v,float)
        for _ in range(6):
            e=1e-3;g=np.array([(skull(A(*(v+e*a))[None])-skull(A(*(v-e*a))[None]))[0] for a in np.eye(3)]);g/=np.linalg.norm(g)+1e-9;v=v-g*float(skull(A(*v)[None])[0])
        return v,g
    # 生えぎわから うしろへ。左がわで分け目
    part=.026
    for r in range(5):
        for i in range(17):
            a=(i-8)/8;x0=a*.069+rng.uniform(-.002,.002);y0=1.803-.05*abs(a)**2.6-(.004 if abs(a)<.3 else 0);z0=.075-.05*abs(a)**2.2
            back=r*.030;side=1 if x0>part else -1
            pts=[];R=[]
            for t in np.linspace(0,1,8):
                th=t*(1.25-r*.05)+back/.095
                X=x0*(1-.25*t)+side*.020*np.sin(t*2.2)*(1-r*.12);Z=z0-.0
                ang=th
                y=1.752+np.cos(ang)*(y0-1.752)+np.sin(ang)*0.0-(1-np.cos(ang))*.0-(.05*max(0,ang-1.1))
                z=-.018+np.cos(ang)*(z0+.018)-np.sin(ang)*.105
                y=y+np.sin(min(ang*1.7,np.pi))*.03
                v,g=proj((X,y,z));lift=.0065+.0125*np.sin(np.pi*min(1,t*1.15+.12))*(1-abs(a)**2*.75)*(1-r*.12)+rng.uniform(-.0012,.0015)
                pts.append(v+g*lift);R.append((.0095*(1-.72*t**2)+.0008)*(.62+.5*min(1,t*5)))
            L.append((pts,R))
    for s in(-1,1): # もみあげ・横・えり足
        for i in range(9):
            z0=.040-i*.0125;pts=[];R=[]
            for t in np.linspace(0,1,6):
                v,g=proj((s*.08,1.775-t*(.045+.014*min(i,5)+(.03 if i>5 else 0)),z0-t*(.028+.002*i)));pts.append(v+g*(.0055-.003*t));R.append(.0085*(1-.6*t**2))
            L.append((pts,R))
    for i in range(11):
        a=(i-5)/5;pts=[];R=[]
        for t in np.linspace(0,1,6):
            v,g=proj((a*.066*(1-.2*t),1.775-t*.115,-.11));pts.append(v+g*(.007-.0045*t));R.append(.0105*(1-.65*t**2))
        L.append((pts,R))
    # 前に落ちた毛ひとすじ
    for (x,dx,l) in((-.012,-.022,.052),(-.004,-.02,.036),(.030,.016,.03)):
        pts=[(x+dx*t,1.806+.014*np.sin(t*2.6)-l*t**1.6,.076+.017*np.sin(t*1.7)) for t in np.linspace(0,1,7)];L.append((pts,[.0046*(1-.85*t)+.0006 for t in np.linspace(0,1,7)]))
    return L
SL=strands()
def hair(p):
    p=p-A(0,HD,0)
    d=np.full(p.shape[:-1],1.,F);q=XR(p)
    for pts,R in SL:
        P=np.array(pts);lo=P.min(0)-.03;hi=P.max(0)+.03
        m=((p>=lo)&(p<=hi)).all(-1)
        if m.any():
            e=poly(p[m],pts,R,.004);d[m]=su(d[m],e,.0032)
    base=skull(q)-.0055;hl=np.maximum(base,-(p[...,2]*-.62+(p[...,1]-1.748)))  # 生えぎわの面
    fh=np.maximum(hl,p[...,2]-.052);return su(d,fh,.004)
def frame(p):
    p=p-A(0,HD,0)
    q=XR(p);x,y=q[...,0],q[...,1];z=p[...,2]
    zc=.1015-.0*x-2.6*np.maximum(x-.012,0)**2*3.2
    o=poly2(x,y,[(.0085,1.7345),(.0655,1.739),(.0665,1.728),(.059,1.7035),(.018,1.7035),(.0095,1.72)])-.002
    d=np.maximum(o,np.abs(z-zc)-.0032)
    br=np.maximum(np.maximum(x-.012,np.abs(y-1.7295)-.0032),np.abs(z-zc)-.0028);d=np.minimum(d,br)
    t=box(q,(.0705,1.732,.032),(.0018,.0042,.05),.0015);t2=box(q,(.0735,1.7325,-.015),(.0016,.0032,.022),.0015)
    return np.minimum(np.minimum(d,t),t2)
def tieknot(p):
    q=XR(p);y=p[...,1];w=.0115+.0075*ss(y,1.488,1.522);d=np.maximum(np.maximum(q[...,0]-w,np.abs(y-1.506)-.018),np.abs(p[...,2]-kz(y))-.0085);return d-.003
if __name__=='__main__':
    BL=list(B);
    zf=lambda x,y:next_z(x,y)
    def surf(fn,x,y):
        z=np.linspace(.25,-.02,700).astype(F);d=fn(np.stack([np.full(700,x),np.full(700,y),z],-1).astype(F));i=np.argmax(d<0);return float(z[i])
    ys=np.linspace(1.0,1.52,40);sz=[surf(shirt,0.,y) for y in ys]
    kz0=surf(collar,0.012,1.53);global_k=kz0;print('kz',kz0)
    kz=lambda y:(kz0+.004+(1.522-y)*.32).astype(F)
    PY=[surf(shirt,0,1.44)]
    # ボーン追加
    tz=lambda y:float(np.interp(y,ys,sz))+.008
    TB=[]
    for i,y in enumerate(TY):
        n=f'tie{i}';B[n]=(0,y,max(tz(y),0));PAR[n]=f'tie{i-1}' if i else 'chest';TB.append(n)
    FB=[]
    for k,(x,z) in FL.items():
        for s,c in((1,'L'),(-1,'R')):
            a,b='u'+k[0]+c,'v'+k[0]+c;B[a]=(x*s*.86,WY,z*.9);PAR[a]='hips';B[b]=(x*s,MY,z);PAR[b]=a;FB.append((a,b,x*s,z))
    BL=list(B);O=Out()
    allf=[jacket,pants,headf,hand,shoe]
    def torsoW(v):
        y=v[:,1];h=1-ss(y,1.03,1.16);c=ss(y,1.16,1.32);return {'hips':h,'spine':np.clip(1-h-c,0,1),'chest':c}
    def scale(d,k):return {a:b*k for a,b in d.items()}
    def armW(v,extra=None):
        out={};r=np.zeros(len(v),F)
        for s,c in((1,'L'),(-1,'R')):
            q=v*A(s,1,1);t=(q-SH)@D;rad=ln(q-SH-t[:,None]*D);on=ss(t,-.055,.05)*ss(q[:,0],.098,.168)*(1-ss(rad,.09,.14))
            f=ss(t,.29-.035,.29+.035);h=ss(t,.552-.012,.552+.02)
            out['arm'+c]=on*(1-f);out['fore'+c]=on*f*(1-h);out['hand'+c]=on*h;r+=on
            cl=ss(q[:,0],.05,.15)*ss(q[:,1],1.33,1.43)*(1-on)*.75;out['clav'+c]=cl;r+=cl
        return out,np.clip(1-r,0,1)
    def jw(v):
        a,r=armW(v);t=torsoW(v);y=v[:,1];d=dict(a)
        low=(1-ss(y,1.0,1.12))*1.0;d.update({k:w*r*(1-low) for k,w in t.items()})
        ang=np.arctan2(v[:,0],v[:,2]);tot=[]
        for (a_,b_,x,z) in FB:
            da=np.abs((ang-np.arctan2(x,z)+np.pi)%(2*np.pi)-np.pi);tot.append(np.exp(-(da/.42)**2)+1e-6)
        T=np.sum(tot,0)
        for (a_,b_,x,z),w in zip(FB,tot):
            g=ss(y,1.0,.89);d[a_]=w/T*low*r*(1-g);d[b_]=w/T*low*r*g
        return W(BL,len(v),d)
    J_=lambda v,a:np.where((v[:,1]<1.19)&(torso(XR(v))<-.0065),.12,a)
    BK=(.0125,.013,.0165);aof=lambda v,n,f=allf,k=1.:ao(v,n,f,k=k)
    v,f,n=mesh(jacket,(-.6,.77,-.17),(.6,1.56,.17),.0034,5200);O.add('jacket',v,f,n,BK,.55,0,*jw(v),J_(v,aof(v,n)))
    v,f,n=mesh(lapel,(-.14,1.08,.0),(.14,1.56,.14),.0022,1700);g_=grad(jout,v,.004);k_=((g_*n).sum(-1)>.35)[:,None];n=np.where(k_,g_,n);O.add('lapel',v,f,n,(.032,.034,.042),.28,0,*jw(v),aof(v,n))
    v,f,n=mesh(colj,(-.09,1.48,-.13),(.09,1.57,.05),.0022,900);O.add('colj',v,f,n,(.016,.017,.021),.45,0,*W(BL,len(v),{'chest':1-ss(v[:,1],1.5,1.56)*.35,'neck':ss(v[:,1],1.5,1.56)*.35}),aof(v,n))
    v,f,n=mesh(shirt,(-.15,.98,0),(.15,1.54,.14),.004,700);O.add('shirt',v,f,n,(.8,.82,.86),.8,0,*W(BL,len(v),torsoW(v)),aof(v,n,[jacket,collar],.9))
    v,f,n=mesh(collar,(-.09,1.46,-.12),(.09,1.6,.08),.0022,900);O.add('collar',v,f,n,(.84,.86,.9),.75,0,*W(BL,len(v),{'chest':1-ss(v[:,1],1.49,1.57)*.55,'neck':ss(v[:,1],1.49,1.57)*.55}),aof(v,n,[jacket,headf],.7))
    v,f,n=mesh(pants,(-.2,.05,-.13),(.2,1.05,.13),.0038,3000)
    d={};y=v[:,1];hp=ss(y,.86,.98);kn=ss(y,.565,.49);x=v[:,0];lr=ss(x,-.012,.012)
    for s,c in((lr,'L'),(1-lr,'R')):d['thigh'+c]=(1-hp)*(1-kn)*s;d['shin'+c]=kn*s
    d['hips']=hp;O.add('pants',v,f,n,(.0115,.012,.0155),.62,0,*W(BL,len(v),d),aof(v,n))
    v,f,n=mesh(shoe,(-.18,-.005,-.12),(.18,.13,.24),.0024,1300);z=v[:,2];d={}
    for s,c in((v[:,0]>0,'L'),(v[:,0]<=0,'R')):t=ss(z,.085,.13);d['foot'+c]=s*(1-t);d['toe'+c]=s*t
    O.add('shoe',v,f,n,(.012,.011,.012),.18,0,*W(BL,len(v),d),aof(v,n,[shoe,pants]))
    v,f,n=mesh(hand,(-.68,.86,-.06),(.68,1.12,.08),.0021,2600)
    SK=A(.62,.37,.25)
    d={}
    for s,c in((v[:,0]>0,'L'),(v[:,0]<=0,'R')):d['hand'+c]=s*1.
    O.add('hand',v,f,n,SK,.5,0,*W(BL,len(v),d),aof(v,n,[hand])*(.35+.65*ss(ln(v*A(0,1,1)+A(1,0,0)*np.abs(v[:,:1])-WR),.02,.05)))
    v,f,n=mesh(cuff,(-.6,.94,-.05),(.6,1.1,.05),.0022,420);O.add('cuff',v,f,n,(.84,.86,.9),.7,0,*W(BL,len(v),{'foreL':(v[:,0]>0)*1.,'foreR':(v[:,0]<=0)*1.}),aof(v,n,[jacket,hand],.7))
    # 頭
    hd=lambda v:W(BL,len(v),{'neck':1-ss(v[:,1],1.55,1.61),'head':ss(v[:,1],1.55,1.61)})
    v,f,n=mesh(headf,(-.1,1.46,-.13),(.1,1.85,.13),.0017,4600)
    x,y,z=np.abs(v[:,0]),v[:,1]-HD,v[:,2];c=np.tile(SK,(len(v),1))
    lip=np.exp(-((y-1.6550)/.0068)**4)*np.exp(-(x/.0195)**6)*(z>.075);c=c*(1-lip[:,None]*.45)+A(.45,.20,.16)*lip[:,None]*.45
    ck=np.exp(-ln(((v-A(0,HD,0))*A(0,1,1)+np.stack([x,0*x,0*x],-1)-A(.045,1.68,.07))/.028)**2);c=c*(1-ck[:,None]*A(.0,.05,.05))
    brd=ss(y,1.672,1.65)*ss(z,-.02,.03)*(1-lip)*ss(y,1.575,1.61);c=c*(1-brd[:,None]*A(.20,.16,.12))
    brow=np.exp(-((y-1.7475+.10*np.maximum(x-.034,0))/.0042)**4)*ss(x,.010,.016)*ss(x,.056,.050)*(z>.05);c=c*(1-brow[:,None])+A(.03,.022,.02)*brow[:,None]
    O.add('head',v,f,n,c,.48,0,*hd(v),aof(v,n,[headf,hair],.28))
    v,f,n=mesh(hair,(-.115,1.62,-.15),(.115,1.89,.13),.0019,5200);O.add('hair',v,f,n,(.022,.017,.016),.36,0,*hd(v),aof(v,n,[hair,headf],.9))
    GV,GF=[],[]
    def grid(P):  # P[i][j] の点の網
        a=len(GV);h,w=len(P),len(P[0])
        for row in P:GV.extend(row)
        for i in range(h-1):
            for j in range(w-1):k=a+i*w+j;GF.extend([(k,k+1,k+w),(k+1,k+w+1,k+w)])
    zc=lambda x:.1025-8.6*max(abs(x)-.012,0)**2
    ol=trimesh.path.polygons if 0 else None
    pts=np.array([(.0088,1.7365),(.030,1.7385),(.056,1.7395),(.0668,1.7390),(.0670,1.7290),(.0625,1.7115),(.0560,1.7040),(.036,1.7015),(.0190,1.7030),(.0125,1.7095),(.0088,1.7250)])
    from scipy.interpolate import splprep,splev
    tck,_=splprep(np.r_[pts,pts[:1]].T,s=0,per=1,k=3);ox,oy=splev(np.linspace(0,1,41),tck);cx,cy=.037,1.7215
    for sd_ in(1,-1):
        rows=[]
        for k,dz in((0,.0009),(.5,.0009),(.93,.0006),(1,-.0002),(1.045,-.0002),(1.05,.0014),(1.075,.0008),(1.075,-.0022),(1,-.0026),(0,-.002)):
            rows.append([(sd_*(cx+(x-cx)*k),HD+cy+(y-cy)*k,zc(cx+(x-cx)*k)+dz) for x,y in zip(ox,oy)][::sd_])
        grid(rows)
        P=[]
        for z in np.linspace(.078,-.030,9):
            xx=.0690+.0055*float(ss(z,.075,.02));yy=1.7345-(.012*max(0,(-.008-z)/.022)**1.5);h=.0032;P.append([(sd_*(xx+a*.0011),HD+yy+b*h,z) for a,b in((1,1),(1,-1),(-1,-1),(-1,1),(1,1))][::sd_])
        grid(P[::-1])
    P=[]
    for t in np.linspace(-1,1,9):
        x=t*.0105;y=1.7325+.0022*(1-t*t);P.append([(x,HD+y+.0014*a,.1035+.0012*b) for a,b in((1,1),(-1,1),(-1,-1),(1,-1),(1,1))])
    grid(P)
    V=np.array(GV,F);Fc=np.array(GF);m=trimesh.Trimesh(V,Fc,process=False)
    v=V[Fc].reshape(-1,3);fn_=np.asarray(m.face_normals,F);c=v.reshape(-1,3,3).mean(1)
    n=np.asarray(m.vertex_normals,F)
    front=n[np.r_[0:41*2]] if 0 else n
    if n[0,2]<0:Fc=Fc[:,::-1];n=-n
    O.add('glass',V,Fc,n,(.006,.006,.008),.05,.35,*hd(V),np.ones(len(V)))
    # ネクタイ
    kzf=kz;v,f,n=mesh(tieknot,(-.03,1.475,.0),(.03,1.54,.11),.0014,260);O.add('knot',v,f,n,(.02,.02,.026),.3,0,*W(BL,len(v),{'chest':np.ones(len(v))}),aof(v,n,[collar,tieknot],.6))
    N=26;V=[];Fc=[];yy=np.linspace(1.497,1.06,N)
    for i,y in enumerate(yy):
        t=i/(N-1);w=.0095+.0175*t;z=max(tz(min(y,1.47)),0)+.004*np.sin(t*3)
        if y>1.47:z=float(np.interp(y,[1.47,1.5],[z,kz0+.006]))
        for u in(-1,-.5,0,.5,1):V.append((u*w,y,z+.0035*(1-u*u)))
    V.append((0,1.06-.03,z+.002));V=np.array(V,F)
    for i in range(N-1):
        for j in range(4):a=i*5+j;Fc+=[(a,a+5,a+1),(a+1,a+5,a+6)]
    k=(N-1)*5
    for j in range(4):Fc.append((k+j,N*5,k+j+1))
    Fc=np.array(Fc);m=trimesh.Trimesh(V,Fc,process=False);nn=np.asarray(m.vertex_normals,F)
    if nn[:,2].mean()<0:Fc=Fc[:,::-1];nn=-nn
    V2=np.r_[V,V-A(0,0,.003)];F2=np.r_[Fc,Fc[:,::-1]+len(V)];N2=np.r_[nn,-nn];y=V2[:,1];d={};e=[1.51]+[ (TY[i]) for i in range(1,4)]+[.9]
    for i in range(4):
        lo=ss(y,TY[i]+.03,TY[i]-.03) if i else np.ones(len(y));hi=1-ss(y,TY[i+1]+.03,TY[i+1]-.03) if i<3 else 1;d[f'tie{i}']=lo*hi
    O.add('tie',V2,F2,N2,(.02,.02,.026),.3,0,*W(BL,len(V2),d),np.ones(len(V2)))
    # ベルトのバックル
    b=trimesh.creation.box((.036,.026,.006));b=trimesh.Trimesh(b.vertices[b.faces.reshape(-1)]+[0,1.018,surf(pants,0,1.018)+.006],np.arange(36).reshape(-1,3),process=False)
    O.add('buckle',np.asarray(b.vertices,F),b.faces,np.repeat(np.asarray(b.face_normals,F),3,0),(.7,.7,.74),.25,1,*W(BL,36,{'hips':np.ones(36)}),np.ones(36))
    O.save('../model/man.bin',dict(q=1/16000,bones=BL,rest=[[round(float(c),4) for c in B[b]] for b in BL],par=[BL.index(PAR[b]) if b in PAR else -1 for b in BL]))
