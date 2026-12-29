# 車（黒ぬりのセダン）を式で彫る → ../model/car.bin。まどは べつの部品
from sdf import *
SIDE=[(-2.30,.42),(-2.33,.62),(-2.28,.86),(-2.10,.98),(-1.62,1.02),(-1.02,1.36),(-.62,1.435),(.0,1.445),(.42,1.39),(1.12,1.0),(1.75,.92),(2.18,.80),(2.34,.62),(2.34,.40),(2.20,.24),(-2.20,.24)]
CAB=[(-1.66,1.0),(-1.06,1.33),(-.62,1.395),(.0,1.405),(.38,1.35),(1.08,.985)]
WZ=(-1.42,1.42)
def hull(p,grow=0):
    x,y,z=np.abs(p[...,0]),p[...,1],p[...,2]
    dp=poly2(z,y,SIDE[::-1])
    w=.905-.27*ss(y,.92,1.46)-.05*ss(-y,-.5,-.2)-.24*ss(np.abs(z),1.55,2.45)**1.6-.02*np.exp(-((y-.70)/.05)**2)
    d=si(dp+.05,x-w+.05,.10)-.05
    for c in WZ: # はりだした フェンダー
        r=np.sqrt((z-c)**2+(y-.35)**2);d=su(d,np.maximum(np.maximum(np.abs(r-.43)-.05,x-.915),.7-x),.07)
    return d
def well(p):
    x,y,z=np.abs(p[...,0]),p[...,1],p[...,2];d=None
    for c in WZ:
        r=np.sqrt((z-c)**2+(y-.35)**2)-.405;e=np.maximum(r,.58-x);d=e if d is None else np.minimum(d,e)
    return d
def glassmask(p):
    x,y,z=np.abs(p[...,0]),p[...,1],p[...,2]
    side=np.maximum(poly2(z,y,[(-1.34,1.03),(-.98,1.27),(-.55,1.345),(.02,1.35),(.34,1.30),(.86,1.03)][::-1]),.42-x);side=np.maximum(side,-(np.abs(z+.28)-.035))
    fr=np.maximum(np.maximum(x-(.66-.25*(y-1.0)),np.abs(y-1.185)-.155),.40-z);rr=np.maximum(np.maximum(x-(.64-.25*(y-1.0)),np.abs(y-1.18)-.13),z+1.04)
    return np.minimum(np.minimum(side,fr),rr)
def lines(p): # ドアの すじ・ボンネットの すじ
    x,y,z=np.abs(p[...,0]),p[...,1],p[...,2];d=np.maximum(np.minimum(np.abs(z+.30),np.minimum(np.abs(z-.80),np.abs(z+1.18)))-.007,np.maximum(np.abs(y-.68)-.34,.6-x))
    d=np.minimum(d,np.maximum(np.maximum(np.abs(x-.66+.10*(z-1.2))-.007,np.abs(z-1.62)-.55),.7-y));return d
def nose(p): # グリルと 下のあな
    x,y,z=np.abs(p[...,0]),p[...,1],p[...,2];return np.minimum(box(p,(0,.60,2.34),(.36,.085,.12),.03),box(p,(0,.36,2.30),(.58,.055,.12),.03))
def lamp(p):return np.minimum(XB(p,(.63,.70,2.16),(.20,.042,.22),.02),XB(p,(.60,.78,-2.24),(.24,.035,.2),.02))
def XB(p,c,h,r):return box(np.stack([np.abs(p[...,0]),p[...,1],p[...,2]],-1),c,h,r)
def body(p):
    d=hull(p);d=sd(d,well(p),.02);d=sd(d,np.maximum(glassmask(p)-.012,-(d+.03)),.008);d=np.maximum(d,-np.maximum(lines(p),-(d+.012)));d=sd(d,nose(p),.015);d=sd(d,np.maximum(lamp(p)-.008,-(d+.03)),.006)
    m=ell(np.stack([np.abs(p[...,0]),p[...,1],p[...,2]],-1),(1.0,1.03,.72),(.095,.065,.05));return su(d,m,.02)
def glass(p):return np.maximum(hull(p)+.008,glassmask(p))
def lights(p):return np.maximum(hull(p)+.006,lamp(p))
def dark(p): # おくの 暗い部分（グリルの中・タイヤの上）
    d=np.maximum(hull(p)+.05,-well(p)-.0);return d
def tire(p):
    x,y,z=np.abs(p[...,0]),p[...,1],p[...,2];d=None
    for c in WZ:
        r=np.sqrt((z-c)**2+(y-.345)**2);e=np.maximum(r-.345,np.abs(x-.765)-.115);e=sd(e,np.maximum(r-.245,.84-x),.02);d=e if d is None else np.minimum(d,e)
    return d
def rim(p):
    x,y,z=np.abs(p[...,0]),p[...,1],p[...,2];d=None
    for c in WZ:
        a=np.arctan2(y-.345,z-c);r=np.sqrt((z-c)**2+(y-.345)**2);k=2*np.pi/5;aa=np.abs((a+k/2)%k-k/2);sp=np.maximum(r*np.sin(np.minimum(aa,1.5))-.034,np.maximum(r-.24,np.abs(x-.855+.05*(1-r/.24))-.016));ring=np.maximum(np.abs(r-.235)-.018,np.abs(x-.86)-.03);hub=np.maximum(r-.05,np.abs(x-.83)-.04)
        e=np.minimum(np.minimum(sp,ring),hub);d=e if d is None else np.minimum(d,e)
    return d
def trim(p): # まどの下の 銀のすじ と ナンバー
    x=np.abs(p[...,0]);y,z=p[...,1],p[...,2];return np.minimum(np.maximum(np.maximum(np.abs(hull(p))-.006,np.abs(y-1.005+.02*np.abs(z))-.009),np.maximum(np.abs(z+.2)-1.12,.5-x)),np.minimum(box(p,(0,.47,2.35),(.17,.045,.012),.004),box(p,(0,.62,-2.34),(.17,.05,.012),.004)))
O=Out();Z=lambda n:(np.zeros((n,4),int),np.tile([1,0,0,0],(n,1)).astype(F))
B0,B1=(-1.12,.1,-2.5),(1.12,1.55,2.5)
def put(k,fn,res,nt,c,r,m,e=0,lo=B0,hi=B1):
    v,f,n=mesh(fn,lo,hi,res,nt);O.add(k,v,f,n,c(v) if callable(c) else c,r,m,*Z(len(v)),ao(v,n,[body,tire],ds=(.03,.07,.14)),e)
put('paint',body,.0135,7000,(.5,.5,.5),.13,.55)
put('glass',glass,.0135,900,(.012,.016,.020),.04,.7)
put('dark',dark,.03,500,(.006,.007,.008),.7,0)
put('tire',tire,.014,1300,(.010,.011,.012),.75,0,0,(-1,-.03,-1.85),(1,.75,1.85))
put('rim',rim,.013,1500,(.42,.44,.46),.22,1,0,(-1,0,-1.75),(1,.72,1.75))
put('trim',trim,.011,700,(.55,.57,.58),.2,1)
put('lamp',lights,.011,500,lambda v:np.where(v[:,2:3]>0,A(.95,.97,1.),A(.75,.32,.05)),.2,0,1)
O.save('../model/car.bin',dict(q=1/12000,bones=['r'],rest=[[0,0,0]],par=[-1]))
