// 主人公の動き。姿勢は「手足の先の位置」で書き、IKで骨にする
import {T,V,Q,Limb,Gait,Chain,basis,clamp,lerp,ss,wrap} from './ik.js?v=2026-12-29d';
const D=Math.PI/180,E=(x,y,z,o='YXZ')=>new T.Euler(x,y,z,o);
// 姿勢：hy 腰の高さ, h 腰の回転[前後,ひねり,横], s 背中の回転, hd 頭, L/R 手の位置(むねの前が+z), gL/gR 銃の向き[上下,左右,手首のひねり], fL/fR 足首, kL/kR つま先の下がり, eL/eR ひじの向き
const N={hx:0,hy:.965,hz:0,h:[0,0,0],s:[0,0,0],hd:[0,0,0],L:[.27,.86,.05],R:[-.27,.86,.05],gL:[-80,0,0],gR:[-80,0,0],eL:[.5,-.3,-1],eR:[-.5,-.3,-1],fL:[.11,.095,.02],fR:[-.11,.095,-.02],kL:0,kR:0,yL:12,yR:-12};
const mk=o=>{const r={};for(const k in N)r[k]=o[k]??N[k];return r};
const cp=(a,b)=>{for(const k in N)if(typeof N[k]==='number')a[k]=b[k];else for(let i=0;i<3;i++)a[k][i]=b[k][i];return a};
const mix=(o,a,b,t,keys)=>{for(const k of keys||KS)if(typeof N[k]==='number')o[k]=lerp(a[k],b[k],t);else for(let i=0;i<3;i++)o[k][i]=lerp(a[k][i],b[k][i],t);return o};
const KS=Object.keys(N),UP=['s','hd','L','R','gL','gR','eL','eR'],LO=['hx','hy','hz','h','fL','fR','kL','kR','yL','yR'];
const P={
  idle:mk({hy:.955,h:[0,8,0],s:[-2,-6,0],hd:[2,0,0],L:[.255,.885,.07],R:[-.265,.875,.03],gL:[-72,6,0],gR:[-78,-4,0]}),
  ready:mk({hy:.90,h:[4,-14,0],s:[5,8,0],hd:[-3,4,0],L:[.24,.98,.27],R:[-.27,.93,.16],gL:[-38,-6,0],gR:[-52,4,0],eL:[.8,-.5,-.8],eR:[-.8,-.5,-.8]}),
  // こうげき1：右の突き
  a0:mk({hy:.88,h:[5,-38,0],s:[6,-26,0],hd:[0,48,0],R:[-.24,1.28,-.12],L:[.15,1.36,.38],gR:[20,20,0],gL:[50,-30,0],eR:[-1,.1,-.6],eL:[.6,-1,0],fL:[.12,.095,.26],fR:[-.14,.12,-.30],kR:.4}),
  a1:mk({hy:.85,hz:.12,h:[12,34,0],s:[12,30,-4],hd:[-8,-50,0],R:[.03,1.38,.80],L:[.26,1.25,-.02],gR:[0,0,60],gL:[40,-20,0],eR:[-1,-.1,0],eL:[1,-.4,-.7],fL:[.13,.095,.44],fR:[-.13,.17,-.36],kR:.85}),
  // 2：左の横げり
  b0:mk({hy:.95,h:[-6,46,0],s:[6,22,0],hd:[0,-56,0],L:[.24,1.22,.20],R:[-.12,1.34,.32],gL:[30,-20,0],gR:[45,10,0],fL:[.13,.62,.30],kL:.9,fR:[-.08,.095,-.02],eL:[.9,-.6,-.3],eR:[-.7,-1,0]}),
  b1:mk({hy:.98,hz:.05,h:[-30,72,0],s:[4,14,0],hd:[12,-74,0],L:[.36,1.06,-.12],R:[-.16,1.42,.16],gL:[-40,20,0],gR:[60,10,0],fL:[.02,1.24,.90],kL:-.25,fR:[-.06,.115,-.05],kR:.25,eL:[1,-.4,-.4],eR:[-.8,-1,0]}),
  // 3：回転げり（体は1回転させる）
  c0:mk({hy:.84,h:[8,-10,0],s:[10,-24,0],hd:[0,20,0],L:[.10,1.24,.28],R:[-.08,1.18,.26],gL:[30,-60,0],gR:[30,60,0],fL:[.10,.095,.10],fR:[-.14,.16,-.18],kR:.5}),
  c1:mk({hy:1.0,h:[8,0,-34],s:[2,18,-6],hd:[0,24,8],L:[.52,1.30,.0],R:[-.50,1.20,-.10],gL:[-10,70,0],gR:[-30,-70,0],fL:[.03,.13,0],kL:.35,fR:[-.62,1.34,.62],kR:-.1,eL:[.3,-1,-.5],eR:[-.3,-1,-.5]}),
  c2:mk({hy:.80,h:[10,24,0],s:[8,14,0],hd:[-6,-30,0],L:[.44,1.10,.18],R:[-.42,.92,-.16],gL:[-10,30,0],gR:[-60,-20,0],fL:[.20,.095,.22],fR:[-.24,.13,-.30],kR:.6}),
  // よける
  d0:mk({hy:.62,h:[16,0,0],s:[14,0,0],hd:[-10,0,0],L:[.42,.92,-.16],R:[-.42,.92,-.16],gL:[-30,30,0],gR:[-30,-30,0],fL:[.22,.095,.20],fR:[-.20,.17,-.34],kR:.85,eL:[1,.2,-.6],eR:[-1,.2,-.6]}),
  dB:mk({hy:.80,h:[-20,-16,0],s:[-10,8,0],hd:[24,6,0],L:[.36,1.16,.30],R:[-.38,1.10,.22],gL:[10,-10,0],gR:[0,6,0],fL:[.13,.24,.36],kL:-.2,fR:[-.13,.12,-.16],kR:.3}),
  // 大きくのけぞる：腰を落として ひざから前へ。片手はねらい、片手は後ろへ流す
  dL:mk({hy:.60,hz:.17,h:[-42,-6,0],s:[-50,-6,0],hd:[44,8,0],L:[.10,1.17,.14],R:[-.56,.52,-.50],gL:[4,-6,0],gR:[-30,-50,0],fL:[.17,.095,.12],fR:[-.20,.135,-.20],kR:.6,yL:20,yR:-26,eL:[1,-.1,-.5],eR:[-.4,-.3,1]}),
  // ジャンプ
  j0:mk({hy:1.0,h:[6,-12,0],s:[4,8,0],hd:[-4,4,0],L:[.44,1.24,.02],R:[-.42,1.16,-.06],gL:[-30,40,0],gR:[-40,-40,0],fL:[.11,.42,.26],kL:.6,fR:[-.11,.20,-.26],kR:1.0}),
  j1:mk({hy:.98,h:[2,-8,0],s:[8,6,0],hd:[6,2,0],L:[.46,1.30,.06],R:[-.46,1.26,.0],gL:[-20,40,0],gR:[-20,-40,0],fL:[.12,.20,.16],kL:.5,fR:[-.12,.28,-.16],kR:.8}),
  js:mk({hy:.98,h:[-4,26,26],s:[4,-10,-8],hd:[0,-10,-10],fL:[.20,.40,-.22],kL:1.0,fR:[-.06,.50,.10],kR:.8}), // 空中うち：体をななめに
  tuck:mk({hy:1.0,h:[0,0,0],s:[30,0,0],hd:[20,0,0],L:[.20,.98,.32],R:[-.20,.98,.32],gL:[0,-20,0],gR:[0,20,0],fL:[.09,.70,.20],fR:[-.09,.62,.16],kL:1,kR:1}),
  land:mk({hy:.68,h:[14,-10,0],s:[12,6,0],hd:[-16,4,0],L:[.40,.90,.10],R:[-.36,.62,.18],gL:[-40,20,0],gR:[-70,0,0],fL:[.17,.095,.18],fR:[-.18,.16,-.22],kR:.7}),
  hit:mk({hy:.88,h:[-14,18,6],s:[-16,10,4],hd:[14,-10,0],L:[.40,1.18,.14],R:[-.40,1.05,.0],gL:[10,30,0],gR:[-20,-30,0],fL:[.13,.095,.20],fR:[-.16,.10,-.26]}),
  down:mk({hy:.50,h:[18,0,0],s:[20,0,0],hd:[24,0,0],L:[.20,.62,.30],R:[-.30,.42,.14],gL:[-60,0,0],gR:[-80,0,0],fL:[.13,.095,.26],fR:[-.13,.13,-.34],kR:1.1}),
  // ひっさつ：両うでを広げて回る → 交差して決め
  x0:mk({hy:.74,h:[14,0,0],s:[22,0,0],hd:[20,0,0],L:[-.12,1.26,.34],R:[.12,1.20,.38],gL:[60,-40,0],gR:[60,40,0],eL:[1,-.6,0],eR:[-1,-.6,0],fL:[.18,.095,.12],fR:[-.18,.10,-.14]}),
  x1:mk({hy:.90,h:[-4,0,0],s:[-8,0,0],hd:[-2,0,0],L:[.76,1.42,.06],R:[-.76,1.42,.06],gL:[2,88,0],gR:[2,-88,0],eL:[0,-1,-.3],eR:[0,-1,-.3],fL:[.14,.095,.10],fR:[-.15,.12,-.12],kR:.3}),
  x2:mk({hy:.72,h:[4,-24,0],s:[2,-6,0],hd:[6,28,0],L:[.60,1.36,.44],R:[-.62,1.30,-.34],gL:[0,56,0],gR:[-4,-122,0],eL:[.4,-1,0],eR:[-.4,-1,0],fL:[.24,.095,.38],fR:[-.24,.14,-.34],kR:.6}),
  // 時間がとまる中の決め：背をむけて銃をおろす
  rel:mk({hy:.92,h:[0,-20,0],s:[-4,-8,0],hd:[10,26,0],L:[.30,.88,.0],R:[-.17,1.42,.30],gL:[-84,0,0],gR:[82,20,0],eR:[-.9,-.7,0],fL:[.13,.095,.14],fR:[-.14,.10,-.14]}),
  // かち：ネクタイ → サングラス
  w0:mk({hy:.955,h:[0,10,0],s:[-3,-6,0],hd:[8,0,0],L:[.255,.885,.05],R:[-.055,1.385,.205],gL:[-80,4,0],gR:[74,50,0],eR:[-1,-.7,.1],fL:[.12,.095,.05],fR:[-.13,.095,-.05]}),
  w1:mk({hy:.955,h:[0,10,0],s:[-4,-10,0],hd:[2,-4,0],L:[.255,.885,.05],R:[-.075,1.405,.215],gL:[-80,4,0],gR:[80,30,0],eR:[-1,-.7,.1],fL:[.12,.095,.05],fR:[-.13,.095,-.05]}),
  w2:mk({hy:.955,h:[0,-6,0],s:[-3,4,0],hd:[7,2,0],L:[.255,.885,.05],R:[-.065,1.615,.205],gL:[-80,4,0],gR:[84,40,0],eR:[-1,-.5,.2],fL:[.12,.095,.05],fR:[-.13,.095,-.05]}),
  w3:mk({hy:.955,h:[0,-10,0],s:[-5,6,0],hd:[-4,4,0],L:[.255,.885,.05],R:[-.27,.885,.03],gL:[-80,4,0],gR:[-78,-4,0],fL:[.12,.095,.05],fR:[-.13,.095,-.05]}),
};
const eo=u=>1-Math.pow(1-clamp(u,0,1),3),ei=u=>{u=clamp(u,0,1);return u*u*u};
const seq=(o,t,K)=>{let i=0;while(i<K.length-2&&t>K[i+1][0])i++;const[a,b]=[K[i],K[i+1]];const u=clamp((t-a[0])/(b[0]-a[0]),0,1);return mix(o,a[1],b[1],(b[2]||eo)(u))};
export function makeHero(rig,guns){
  const J=rig.J,R=rig.rest,root=rig.root;
  const arm={L:new Limb(rig,'armL','foreL','handL',V(0,0,-1)),R:new Limb(rig,'armR','foreR','handR',V(0,0,-1))},leg={L:new Limb(rig,'thighL','shinL','footL',V(0,0,1)),R:new Limb(rig,'thighR','shinR','footR',V(0,0,1))};
  const dirL=R.fingL.clone().sub(R.handL).normalize(),dirR=R.fingR.clone().sub(R.handR).normalize(),toeYaw=Math.atan2(R.toeL.x-R.footL.x,R.toeL.z-R.footL.z),hi={L:basis(dirL,V(0,0,1),Q()).invert(),R:basis(dirR,V(0,0,1),Q()).invert()};
  // 銃を手につける（銃は +z が先、+y が上）
  for(const k of['L','R']){const g=guns[k];J['hand'+k].add(g);const d=k==='L'?dirL:dirR;g.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(V().crossVectors(V(0,0,1),d),V(0,0,1),d));g.position.copy(d).multiplyScalar(.074).add(V(0,0,.008)).addScaledVector(k==='L'?V(-.766,-.643,0):V(.766,-.643,0),.034)}
  // にぎった指
  for(const k of['L','R'])J['fing'+k].quaternion.setFromAxisAngle(V(0,0,1),(k==='L'?-1:1)*1.15);
  const gy=J.glass.position.y;
  const gait=new Gait({w:.105,fz:.05,bz:-.05,l0:1.5,l1:3.15,duty:.36,vmax:5.6,h0:.07,h1:.24,narrow:.45});
  const flaps=['fL','fR','sL','sR','bL','bR'].map(k=>{const b=R['v'+k],a=R['u'+k];return new Chain(rig,['u'+k,'v'+k],V(b.x*1.05,.79,b.z*1.06),{damp:5,g:8,stiff:k[0]==='f'?95:75,max:k[0]==='f'?.90:.80,max2:.93})});
  const NB=[[2],[3],[0,4],[1,5],[2,5],[3,4]].map(a=>a.map(i=>flaps[i]));
  const cur=cp({...mk({})},N),act=mk({}),tmp=mk({}),qR=Q(),qH=Q(),qC=Q(),qA=Q(),qT=Q(),q1=Q(),q2=Q(),v1=V(),v2=V(),v3=V(),pole=V(),pv=V(),wind=V(),lastV=V();
  for(const k of KS)for(const o of[cur,act,tmp])if(Array.isArray(o[k]))o[k]=[...o[k]];
  const H={root,rig,gait,rec:{L:0,R:0},kick:0,aimW:0,actW:0,loW:0,lean:V(),yaw:0,landT:9,relT:9,bob:0,spin:0,muzzle:{L:V(),R:V()},foot:[],idleT:0,readyW:0,pose:null};
  // すそは 太ももに 押される分だけ 先に持ち上げる（足が めりこまない）
  const lift=Q(),X_=V(1,0,0),Z_=V(0,0,1),td=V(),TA={L:[0,0],R:[0,0]};
  const lifts=()=>{for(const k of['L','R']){td.set(0,-1,0).applyQuaternion(J['thigh'+k].quaternion);const h=Math.hypot(td.y,td.x)||1e-3;TA[k][0]=Math.atan2(td.z,h*(td.y>0&&h>.3?1:1));TA[k][1]=Math.atan2(td.x,Math.max(.15,-td.y))}};
  const liftOf=i=>{const k=i%2?'R':'L',t=i>>1,[a,b]=TA[k];if(t===0)return lift.setFromAxisAngle(X_,-Math.max(0,a)*.97-.03);if(t===2)return lift.setFromAxisAngle(X_,Math.max(0,-a)*.9+.02);return lift.setFromAxisAngle(Z_,(k==='L'?Math.max(0,b):Math.min(0,b))*.9)};
  H.shot=(k,up)=>{H.rec[k]=1;H.kick=1};
  H.update=(p,S,dt,time)=>{
    // dt は主人公の時間
    const sp=Math.hypot(p.vx,p.vz),a=p.act;H.landT+=dt;H.relT+=dt;H.idleT+=dt;if(sp>.4||a||p.air||p.aim>0)H.idleT=0;
    const fight=S.E.length>0;H.readyW+=((fight?1:0)-H.readyW)*(1-Math.exp(-5*dt));
    let spin=0,flipA=0,tw=0,lw=0,aim=(p.aim>0||S.bt>0&&S.btN>0)&&!a||0;if(H.relT<.62)aim=0;
    // ---- わざの姿勢 ----
    if(a==='melee'){const t=p.t;tw=lw=1;
      if(p.n===0)seq(act,t,[[0,P.a0],[.045,P.a0],[.10,P.a1],[.2,P.a1],[.34,P.ready]]);
      if(p.n===1)seq(act,t,[[0,P.b0],[.07,P.b0],[.13,P.b1],[.22,P.b1],[.42,P.ready]]);
      if(p.n===2){seq(act,t,[[0,P.c0],[.1,P.c0],[.2,P.c1,ei],[.30,P.c1],[.42,P.c2],[.6,P.c2]]);spin=-lerp(0,360,ss(t,.03,.40))*D}
      const d=[.27,.33,.56][p.n];const o=1-ss(t,d*.82,d*1.05);tw=lw=o;H.quick=t<.09}
    else if(a==='dodge'){seq(act,p.t,[[0,P.ready],[.10,P.dL],[.6,P.dL]]);const u=ss(p.t,0,.12)*(1-ss(p.t,.38,.54)),c=Math.cos(p.yaw),s=Math.sin(p.yaw),sd=p.dx*c-p.dz*s;
      act.h[2]-=sd*20*u;act.s[1]+=sd*14*u;act.fL[0]+=sd*.05*u;act.fR[0]+=sd*.05*u;tw=lw=1-ss(p.t,.38,.54)}
    else if(a==='hit'){cp(act,P.hit);tw=lw=1-ss(p.t,.16,.34)}
    else if(a==='down'){seq(act,p.t,[[0,P.hit],[.5,P.down],[9,P.down]]);tw=lw=1}
    else if(a==='special'){const d=2.7;seq(act,p.t,[[0,P.ready],[.34,P.x0],[.46,P.x0],[.60,P.x1],[2.0,P.x1],[2.16,P.x2],[2.55,P.x2],[2.7,P.ready]]);tw=lw=1;const u=clamp((p.t-.5)/1.55,0,1);spin=(u*u*(3-2*u))*4*360*D;if(p.t>.55&&p.t<2.05){act.gL[0]+=Math.sin(p.t*17)*14;act.L[1]+=Math.sin(p.t*17)*.12;act.gR[0]-=Math.sin(p.t*17)*14;act.R[1]-=Math.sin(p.t*17)*.12;act.hy+=Math.sin(p.t*9)*.03}}
    else if(a==='win'){seq(act,p.t,[[0,P.w3],[.35,P.w3],[.85,P.w0],[1.05,P.w0],[1.25,P.w1],[1.4,P.w0],[1.55,P.w1],[1.75,P.w1],[2.25,P.w2],[2.5,P.w2],[2.75,P.w2],[3.4,P.w3],[60,P.w3]]);if(p.t>2.3&&p.t<2.75){const k=Math.sin((p.t-2.3)/.45*Math.PI);act.R[1]+=.012*k;J.glass.position.y=gy+.007*k;act.hd[0]-=7*k}tw=lw=ss(p.t,0,.4)}
    else if(p.air){const up=ss(p.vy,-2.5,2.5);mix(act,P.j1,P.j0,up);tw=1;lw=1;
      if(p.flip&&p.aim<=0){const u=clamp((p.airT-.10)/.56,0,1);flipA=ss(u,0,1)*360*D;const k=Math.sin(Math.PI*clamp(u*1.05,0,1));mix(act,act,P.tuck,k*k*.0+ss(k,.1,.7))}
      if(aim){mix(act,act,P.js,ss(p.airT,.05,.2),LO)}}
    else if(H.landT<.3){cp(act,P.land);tw=lw=(1-ss(H.landT,.06,.3))*(sp>2?.45:1)}
    if(H.relT<.95&&!a){cp(act,P.rel);tw=lw=ss(H.relT,0,.1)*(1-ss(H.relT,.7,.95));if(sp>1)lw=0}
    // ---- 歩き・走り ----
    const quick=a==='melee'||a==='dodge'||a==='hit';const rate=quick?34:a==='win'?9:16;
    H.actW+=(tw-H.actW)*(1-Math.exp(-rate*dt));H.loW+=(lw-H.loW)*(1-Math.exp(-rate*dt));H.aimW+=((aim?1:0)-H.aimW)*(1-Math.exp(-(aim?26:9)*dt));
    H.yaw=p.yaw;
    gait.update(dt,p.x,p.z,p.air||a&&a!=='win'?0:p.vx,p.air||a&&a!=='win'?0:p.vz,p.yaw);if(p.air||lw>.9&&a!=='win')gait.reset();
    const c=Math.cos(p.yaw),s=Math.sin(p.yaw),lvx=(p.vx*c-p.vz*s),lvz=(p.vx*s+p.vz*c),run=gait.run||0,w=gait.w,ph=gait.ph*6.2832,back=lvz<-.4?-1:1;
    const b=tmp;mix(b,P.idle,P.ready,H.readyW);
    // 立ち：呼吸と 重心のゆれ
    const br=Math.sin(time*1.9);b.hy+=br*.004;b.s[0]+=br*1.1;b.L[1]+=br*.006;b.R[1]+=br*.006;b.hx=Math.sin(time*.8)*.012;
    // 走り
    if(w>.01){const sw=Math.sin(ph+1.05),q=lerp(.55,1,run),k=w;
      const hy=lerp(.945,.915,run)+Math.cos(ph*2+lerp(.4,2.2,run))*lerp(.014,.038,run);b.hy=lerp(b.hy,hy,k);b.h[0]=lerp(b.h[0],lerp(3,13,run)*back,k);b.h[1]=lerp(b.h[1],-sw*lerp(5,11,run)*back,k);b.h[2]=lerp(b.h[2],Math.sin(ph)*lerp(2.5,4,run),k);
      b.s[0]=lerp(b.s[0],lerp(1,9,run),k);b.s[1]=lerp(b.s[1],sw*lerp(9,24,run)*back,k);b.s[2]=lerp(b.s[2],-Math.sin(ph)*3,k);b.hd[0]=lerp(b.hd[0],-lerp(2,15,run),k);b.hd[1]=lerp(b.hd[1],-sw*lerp(3,9,run)*back,k);
      // うで：左右ぎゃくに ふる。銃を持っているので ひじは曲げぎみ
      const aL=-sw,aR=sw,A=q*back;
      const arm_=(o,sd,u)=>{const f=u*A;o[0]=lerp(o[0],sd*lerp(.25,.245-.05*Math.max(0,f),run),k);o[1]=lerp(o[1],lerp(.90,1.02,run)+Math.abs(f)*lerp(.02,.05,run)+Math.max(0,f)*lerp(.05,.20,run),k);o[2]=lerp(o[2],lerp(.03,.06,run)+f*lerp(.20,.36,run),k)};
      arm_(b.L,1,aL);arm_(b.R,-1,aR);b.gL[0]=lerp(b.gL[0],lerp(-70,-22+aL*42*back,run),k);b.gR[0]=lerp(b.gR[0],lerp(-70,-22+aR*42*back,run),k);b.gL[1]=lerp(b.gL[1],-8,k);b.gR[1]=lerp(b.gR[1],8,k)}
    // 横へ動くとき 腰を すすむ向きへ
    const hipT=sp>.5?clamp(Math.atan2(lvx,Math.abs(lvz)+.001)*(lvz<-.3?-1:1),-1.05,1.05)*w:0;H.bob+=(hipT-H.bob)*(1-Math.exp(-12*dt));const hyaw=H.bob*(H.aimW*.75+.25)*(1-H.loW)/D;
    b.h[1]+=hyaw;b.s[1]-=hyaw*.85;
    // ねらう：両手で交互に うつ
    if(H.aimW>.01){const k=H.aimW,up=p.tgt&&p.tgt.boss?6:0;const rL=H.rec.L,rR=H.rec.R;
      const g=(o,sd,r)=>{o[0]=lerp(o[0],sd*.115,k);o[1]=lerp(o[1],1.405+up*.012+r*.05,k);o[2]=lerp(o[2],.60-r*.12,k)};g(b.L,1,rL);g(b.R,-1,rR);
      b.gL[0]=lerp(b.gL[0],up+rL*30,k);b.gR[0]=lerp(b.gR[0],up+rR*30,k);b.gL[1]=lerp(b.gL[1],-3.5,k);b.gR[1]=lerp(b.gR[1],3.5,k);b.gL[2]=lerp(b.gL[2],-14,k);b.gR[2]=lerp(b.gR[2],14,k);
      b.eL=[lerp(b.eL[0],.8,k),lerp(b.eL[1],-1,k),lerp(b.eL[2],-.2,k)];b.eR=[lerp(b.eR[0],-.8,k),lerp(b.eR[1],-1,k),lerp(b.eR[2],-.2,k)];
      b.s[0]=lerp(b.s[0],3-H.kick*4,k);b.s[1]=lerp(b.s[1],-b.h[1]*.9+(rR-rL)*-7,k);b.s[2]=lerp(b.s[2],0,k);b.hd[0]=lerp(b.hd[0],-2,k);b.hd[1]=lerp(b.hd[1],0,k);b.hy-=.035*k*(1-w)}
    H.arch=(H.arch||0)+(((a==='dodge'||S.bt>0&&Math.hypot(S.input.x,S.input.y)<.3&&!p.air&&!a&&H.arch>.05)?1:0)-(H.arch||0))*(1-Math.exp(-(a==='dodge'?20:S.bt>0?1.5:9)*dt));if((!a||a==='dodge')&&!p.air&&H.arch>.01){const k=H.arch*(1-w*Math.min(1,Math.hypot(S.input.x,S.input.y)*1.5));b.hy-=.16*k;b.hz+=.10*k;b.h[0]-=26*k;b.s[0]-=30*k;b.hd[0]+=34*k;for(const o of[b.L,b.R]){o[1]-=.16*k;o[2]-=.24*k}}
    H.rec.L*=Math.exp(-17*dt);H.rec.R*=Math.exp(-17*dt);H.kick*=Math.exp(-15*dt);
    // 足：歩きの足（世界）→ 自分の座標へ
    const F=[];gait.f.forEach((f,i)=>{const k=i?'R':'L',dx=f.p.x-p.x,dz=f.p.z-p.z,o=b['f'+k];const pit=f.pitch,al=Math.max(0,pit);o[0]=dx*c-dz*s;o[1]=.095+f.y+Math.sin(al)*.125;o[2]=dx*s+dz*c+(1-Math.cos(al))*.10-Math.sin(al)*.02;b['k'+k]=pit;b['y'+k]=wrap(f.yaw-p.yaw)/D+(i?-1:1)*lerp(12,3,w)});
    if(p.air||lw>.9&&a!=='win'){for(const k of LO)if(typeof N[k]==='number')b[k]=act[k];else b[k]=[...act[k]]}
    // 上半身だけ・下半身だけ まぜる
    const uw=H.actW*(p.air&&aim?1-H.aimW:1);mix(cur,b,act,uw,UP);mix(cur,b,act,H.loW,LO);
    if(p.air&&aim)cur.s[1]=lerp(cur.s[1],-cur.h[1],.9);
    apply(cur,p,spin,flipA,dt,S)};
  function apply(P_,p,spin,flipA,dt,S){
    root.position.set(p.x,p.y,p.z);root.quaternion.setFromEuler(E(0,p.yaw+spin,0));root.updateMatrixWorld(true);qR.copy(root.quaternion);
    // 走りはじめ・止まるときの 体のかたむき
    if(dt>0){v1.set(p.vx,0,p.vz).sub(lastV).multiplyScalar(1/Math.max(dt,.008));lastV.set(p.vx,0,p.vz);v1.clampLength(0,34);H.lean.lerp(v1,1-Math.exp(-9*dt))}
    v2.copy(H.lean).applyQuaternion(q1.copy(qR).invert());const lp=v2.z*.55*(1-H.loW),lr=-v2.x*.5*(1-H.loW);
    const hb=J.hips;hb.position.set(P_.hx,P_.hy-.965+R.hips.y,P_.hz);hb.quaternion.setFromEuler(E((P_.h[0]+lp)*D,P_.h[1]*D,(P_.h[2]+lr)*D));
    if(flipA){q1.setFromAxisAngle(v1.set(1,0,0),flipA);hb.quaternion.premultiply(q1)}
    J.spine.quaternion.setFromEuler(E(P_.s[0]*.45*D,P_.s[1]*.45*D,P_.s[2]*.5*D));J.chest.quaternion.setFromEuler(E(P_.s[0]*.55*D,P_.s[1]*.55*D,P_.s[2]*.5*D));
    J.neck.quaternion.setFromEuler(E(P_.hd[0]*.45*D,P_.hd[1]*.45*D,P_.hd[2]*.5*D));J.head.quaternion.setFromEuler(E(P_.hd[0]*.55*D,P_.hd[1]*.55*D,P_.hd[2]*.5*D));
    J.clavL.quaternion.identity();J.clavR.quaternion.identity();root.updateMatrixWorld(true);
    // フリップ中は 手足も 腰といっしょに回す
    const toW=(a,out)=>{out.set(a[0],a[1],a[2]);if(flipA){out.sub(v3.set(0,P_.hy,0)).applyQuaternion(q1.setFromAxisAngle(pv.set(1,0,0),flipA)).add(v3.set(0,P_.hy,0))}return out.applyMatrix4(root.matrixWorld)};
    const rot=flipA?q2.copy(qR).multiply(new T.Quaternion().setFromAxisAngle(pv.set(1,0,0),flipA)):q2.copy(qR);const qRt=rot.clone();
    for(const k of['L','R']){const sd=k==='L'?1:-1,t=toW(P_[k],V());
      // 肩を 手の高さに あわせて上げる
      const cb=J['clav'+k];const sh=v1.setFromMatrixPosition(J['arm'+k].matrixWorld);const up=clamp((t.y-sh.y)*.5+.05,-.08,.42),fw=clamp(P_[k][2]*.22,-.1,.16);cb.quaternion.setFromEuler(E(0,-sd*fw,sd*up*.55));cb.updateWorldMatrix(false,true);
      sh.setFromMatrixPosition(J['arm'+k].matrixWorld);cb.getWorldQuaternion(qA);const e=P_['e'+k];pole.set(e[0],e[1],e[2]).applyQuaternion(qRt);arm[k].solve(sh.clone(),t,pole,qA);
      const g=P_['g'+k];const dir=v1.set(0,0,1).applyEuler(E(-g[0]*D,g[1]*D,0)).applyQuaternion(qRt),u=v2.set(-Math.sin(g[2]*D),Math.cos(g[2]*D),0).applyEuler(E(-g[0]*D,g[1]*D,0)).applyQuaternion(qRt);
      arm[k].setEnd(basis(dir,u,qH).multiply(hi[k]))}
    J.hips.getWorldQuaternion(qH);
    for(const k of['L','R']){const sd=k==='L'?1:-1,t=toW(P_['f'+k],V()),h=v1.setFromMatrixPosition(J['thigh'+k].matrixWorld).clone();
      const yw=P_['y'+k]*D;pole.set(Math.sin(yw*.8+P_.h[1]*D*.35)+sd*.06,0,Math.cos(yw*.8+P_.h[1]*D*.35)).applyQuaternion(qRt);if(P_['f'+k][1]>.9)pole.set(sd*.25,.9,.5).applyQuaternion(qRt);
      leg[k].solve(h,t,pole,qH);
      const pt=P_['k'+k],toe=pt>0&&P_['f'+k][1]<.42?pt*.62:0;let fq=q1.setFromEuler(E(pt,yw,0)).premultiply(qRt);
      if(P_['f'+k][1]>.8&&!flipA){fq=q1.copy(leg[k].q2)} // けり：足首は すねに あわせる
      leg[k].setEnd(fq.clone().multiply(qT.setFromAxisAngle(pv.set(0,1,0),-sd*toeYaw)));J['toe'+k].quaternion.setFromEuler(E(-toe,0,0))}
    root.updateMatrixWorld(true);
    clip(dt);
    // ゆれもの
    wind.set(-p.vx*1.5+Math.sin(performance.now()*.0013)*.6,(p.air?-p.vy*1.6:0)+(H.windZ?1.2:0),-p.vz*1.5+(H.windZ||0)*(1+.35*Math.sin(performance.now()*.011)));const hd=Math.min(dt,.033);
    lifts();for(let i=0;i<6;i++)flaps[i].update(hd,wind,null,NB[i],liftOf(i));
    for(const k of['L','R'])H.muzzle[k].set(0,.034,.205).applyMatrix4(guns[k].matrixWorld)}
  // モデル置き場の動き（tools/motion.py でうつしたもの）を 上に重ねる
  let MO=null,mc=null,mt_=0,mw=0,mo_=null;H.motions=m=>MO=m;const qa=Q(),qb=Q();
  H.play=(n,t)=>{if(n&&n!==mo_&&(!mc||mc.nn!==n||mw<.05)){mc={nn:n,...MO[n]};mt_=0}mo_=n;if(n&&t!==undefined)mt_=t};
  H.playing=()=>mo_;
  const clip=dt=>{mw+=((mo_?1:0)-mw)*(1-Math.exp(-(mo_?7:10)*dt));if(!mc||mw<.004){if(!mo_)mc=null;return}mt_+=dt;const c=mc,NF=c.q.length/c.b.length/4;let f=mt_*20;f=c.nn==='Down'||c.nn==='Reload'?Math.min(f,NF-1.001):f%(NF-1);const i=f|0,u=f-i,B=c.b.length;
    c.b.forEach((b,k)=>{const o=(i*B+k)*4,p=o+B*4,q=c.q;qa.set(q[o],q[o+1],q[o+2],q[o+3]).normalize();qb.set(q[p],q[p+1],q[p+2],q[p+3]).normalize();J[b].quaternion.slerp(qa.slerp(qb,u),mw)});
    const h=c.h,o=i*3;J.hips.position.lerp(v1.set(lerp(h[o],h[o+3],u),lerp(h[o+1],h[o+4],u),lerp(h[o+2],h[o+5],u)),mw);root.updateMatrixWorld(true)};
  H.reset=()=>{mo_=null;mc=null;mw=0;flaps.forEach(f=>f.init=false);gait.reset()};
  H.P=P;H.apply=apply;H.cur=cur;return H}
// 銃：細長い自動拳銃（オリジナル）
export function makeGun(mat){
  const pos=[],sh=(pts,w,c,r,m,bev=.0015)=>{const s=new T.Shape(pts.map(p=>new T.Vector2(p[0],p[1])));const g=new T.ExtrudeGeometry(s,{depth:w-bev*2,bevelEnabled:true,bevelSize:bev,bevelThickness:bev,bevelSegments:1});g.translate(0,0,-w/2+bev);g.rotateY(-Math.PI/2);pos.push([g,c,r,m])};
  sh([[-.036,.024],[.205,.024],[.21,.030],[.206,.052],[-.030,.053],[-.040,.044]],.024,[.62,.64,.68],.22,1);          // スライド
  sh([[-.030,.010],[.10,.010],[.105,.004],[.196,.008],[.198,.024],[-.034,.024]],.022,[.03,.03,.035],.35,.6);  // フレーム
  sh([[-.022,.014],[.022,.014],[.012,-.03],[.000,-.082],[-.040,-.080],[-.034,-.03]],.026,[.02,.02,.022],.5,.2);   // にぎり
  sh([[.022,.012],[.072,.012],[.070,-.018],[.060,-.024],[.028,-.022],[.026,-.016],[.056,-.017],[.063,-.012],[.064,.004],[.022,.004]],.008,[.03,.03,.035],.35,.6);
  sh([[-.028,.053],[-.018,.053],[-.018,.059],[-.028,.058]],.010,[.03,.03,.03],.4,.5,.0005);sh([[.190,.052],[.199,.052],[.199,.057]],.004,[.03,.03,.03],.4,.5,.0003);
  const P=[],N_=[],C=[],M=[];for(const[g,c,r,m]of pos){const q=g.index?g.toNonIndexed():g;P.push(...q.attributes.position.array);N_.push(...q.attributes.normal.array);for(let i=0;i<q.attributes.position.count;i++){C.push(Math.sqrt(c[0]),Math.sqrt(c[1]),Math.sqrt(c[2]),1);M.push(r,m,1,0)}}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('normal',new T.Float32BufferAttribute(N_,3));g.setAttribute('color',new T.Float32BufferAttribute(C,4));g.setAttribute('rm',new T.Float32BufferAttribute(M,4));return new T.Mesh(g,mat)}
