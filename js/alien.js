// モンスターの動き（sim の内部データ st / t で動かす）
import {T,V,Q,Limb,Gait,basis,clamp,lerp,ss,wrap} from './ik.js?v=2026-12-29e';
const D=Math.PI/180,E=(x,y,z,o='YXZ')=>new T.Euler(x,y,z,o);
const M={hy:0,hz:0,bp:0,by:0,br:0,cy:0,cp:0,hp:0,hyw:0,hr:0,L:[.50,.92,.34],R:[-.50,.92,.34],cl:0};
const P={
  base:M,
  walk:{...M,hy:-.05,bp:10,L:[.52,.98,.30],R:[-.52,.98,.30]},
  cw:{...M,hy:-.16,hz:-.12,bp:-6,by:-24,cy:-30,hp:-4,hyw:44,L:[.42,1.12,.62],R:[-.52,1.98,-.34],cl:.4}, // つめをふりあげる
  cs:{...M,hy:-.22,hz:.34,bp:34,by:26,cy:34,hp:-22,hyw:-40,L:[.62,1.02,-.36],R:[.16,.92,1.10],cl:-.2},
  cr:{...M,hy:-.24,hz:.26,bp:30,by:26,cy:26,hp:-14,hyw:-34,L:[.60,.84,-.10],R:[.26,.46,.62]},
  lw:{...M,hy:-.36,hz:-.10,bp:34,hp:-34,L:[.62,.62,-.46],R:[-.62,.62,-.46],cl:.3},
  lf:{...M,hy:.10,bp:16,hp:-16,L:[.46,1.86,.62],R:[-.46,1.86,.62],cl:.5},
  lr:{...M,hy:-.40,hz:.1,bp:42,hp:-34,L:[.44,.42,.62],R:[-.44,.42,.62]},
  sw:{...M,hy:.02,hz:-.1,bp:-22,hp:8,L:[.40,2.16,-.12],R:[-.40,2.16,-.12],cl:.4},
  sl:{...M,hy:-.42,hz:.16,bp:52,hp:-40,L:[.26,.36,.98],R:[-.26,.36,.98]},
  gd:{...M,hy:-.12,hz:.04,bp:16,hp:-12,L:[.20,1.30,.52],R:[-.22,1.14,.60],cl:-.3}, // うでの たてで まもる
  aw:{...M,hy:.02,hz:-.10,bp:-20,hp:6,L:[.62,1.12,-.30],R:[-.62,1.12,-.30],cl:.5}, // むねに 光をためる
  as:{...M,hy:-.10,hz:.10,bp:26,hp:-20,L:[.60,.90,-.42],R:[-.60,.90,-.42]},
  op:{...M,hy:-.30,hz:.05,bp:34,hp:6,hr:14,L:[.42,.50,.46],R:[-.46,.44,.40]}, // すき
  fl:{...M,hy:-.06,hz:-.12,bp:-24,by:18,cy:22,hp:-26,hr:14,L:[.66,1.32,.10],R:[-.62,1.12,.26]},
  st:{...M,hy:-.10,bp:14,hp:26,hr:10,L:[.44,.72,.20],R:[-.44,.72,.20]},
  fy:{...M,hy:.0,bp:-46,cp:-20,hp:-34,L:[.84,1.72,.12],R:[-.84,1.60,.16],cl:.6},
};
const KS=Object.keys(M),mix=(o,a,b,t)=>{for(const k of KS)if(typeof M[k]==='number')o[k]=lerp(a[k],b[k],t);else o[k]=[0,1,2].map(i=>lerp(a[k][i],b[k][i],t));return o};
export function makeAlien(rig){
  const J=rig.J,R=rig.rest,root=rig.root;
  const arm={L:new Limb(rig,'armL','foreL','handL',V(.3,0,-1)),R:new Limb(rig,'armR','foreR','handR',V(-.3,0,-1))},leg={L:new Limb(rig,'thighL','shinL','metaL',V(0,0,1)),R:new Limb(rig,'thighR','shinR','metaR',V(0,0,1))};
  const mr={L:R.footL.clone().sub(R.metaL),R:R.footR.clone().sub(R.metaR)},ml=mr.L.length(),mi={L:basis(mr.L,V(0,0,1),Q()).invert(),R:basis(mr.R,V(0,0,1),Q()).invert()};
  const gait=new Gait({w:.20,fz:.14,bz:-.12,l0:1.1,l1:2.5,duty:.42,vmax:4.6,h0:.12,h1:.30,narrow:.8});
  const cur=mix({},M,M,0),tgt=mix({},M,M,0),qR=Q(),qH=Q(),q1=Q(),q2=Q(),v1=V(),v2=V(),pole=V(),t1=V();let e=null,roll=0,fy=0,seed=Math.random()*9;
  const X={root,rig,e:null,claw:V(),core:V(),head:V()};
  X.bind=x=>{e=X.e=x;gait.o.w=.2;gait.reset();mix(cur,P.lr,P.lr,0);roll=0;root.visible=!!x;if(x){rig.mat.userData.u.uDis.value=0;root.scale.setScalar(x.sc)}};
  X.update=(dt,p,time)=>{
    if(!e)return;const u=rig.mat.userData.u,s=e.st,t=e.t,c=e.c,sc=e.sc;const wk=c.guard?P.gd:P.walk;let a=wk,b=null,k=0,rate=14;
    const sp=Math.hypot(e.vxs||0,e.vzs||0)/sc;
    if(s==='spawn'){a=P.lr;b=P.sw;k=ss(t,.2,.55);if(t>.55){a=P.sw;b=wk;k=ss(t,.55,.75)}rate=30}
    else if(s==='wind'){const w=c[e.atk].wind;a={claw:P.cw,leap:P.lw,slam:P.sw,shot:P.aw,fan:P.sw,rush:P.lw}[e.atk];rate=t<.12?26:12}
    else if(s==='dash'&&e.atk==='rush'){a=P.lr;rate=30}
    else if(s==='dash'){a=P.cw;b=P.cs;k=ss(t/c.claw.dash,.35,.95);rate=70}
    else if(s==='leap'){const q=t/c.leap.fly;a=P.lf;b=P.lr;k=ss(q,.72,1);rate=24}
    else if(s==='rec'){a={claw:P.cr,leap:P.lr,slam:P.sl,shot:P.as,fan:P.sl,rush:P.lr}[e.atk];b=wk;if(c.guard&&t>.25)a=P.op;k=ss(t/c[e.atk].rec,.55,1);rate=t<.1?40:12}
    else if(s==='flinch'){a=P.fl;rate=40}else if(s==='stun'){a=c.guard?P.op:P.st;rate=16}
    else if(s==='fly'||s==='die'){a=P.fy;rate=26}
    mix(tgt,a,b||a,k);
    if(s==='flinch'&&e.side<0){tgt.by*=-1;tgt.cy*=-1;tgt.hr*=-1;const l=tgt.L;tgt.L=[-tgt.R[0],tgt.R[1],tgt.R[2]];tgt.R=[-l[0],l[1],l[2]]}
    mix(cur,cur,tgt,1-Math.exp(-rate*dt));
    const air=s==='leap'||s==='fly'||s==='die'&&e.y>.02,lay=(s==='fly'||s==='die')?ss(t,0,.25)*(s==='fly'?1-ss(t,.85,1.1):1):0;roll+=((lay?1:0)-roll)*(1-Math.exp(-14*dt));
    gait.update(dt/1,e.x,e.z,air||s==='spawn'?0:e.vxs||0,air||s==='spawn'?0:e.vzs||0,e.yaw);if(air||s==='spawn')gait.reset();
    const w=gait.w,ph=gait.ph*6.2832,run=gait.run||0,br=Math.sin(time*3+seed);
    root.position.set(e.x,(e.y||0)-(s==='spawn'?(1-ss(t,0,.6))*2.1*sc:0),e.z);root.quaternion.setFromEuler(E(0,e.yaw,0));root.scale.setScalar(sc);root.updateMatrixWorld(true);qR.copy(root.quaternion);
    const hb=J.hips;hb.position.set(0,.90+cur.hy+br*.012+Math.cos(ph*2)*.05*w-roll*.55,-.10+cur.hz);
    hb.quaternion.setFromEuler(E((cur.bp*.55+(e.kd==='s'?9:0)+run*w*14-roll*42)*D,cur.by*D+Math.sin(ph)*.16*w,cur.br*D+Math.sin(ph)*.05*w));
    J.spine.quaternion.setFromEuler(E((cur.bp*.25+cur.cp)*D,cur.cy*.5*D-Math.sin(ph)*.14*w,0));J.chest.quaternion.setFromEuler(E((cur.bp*.2+br*1.5)*D,cur.cy*.5*D-Math.sin(ph)*.14*w,0));
    // 頭は いつも 主人公を見る
    const la=s==='fly'||s==='die'||s==='stun'?0:1,ty=wrap(Math.atan2(p.x-e.x,p.z-e.z)-e.yaw),hy=la*clamp(ty,-1,1)*.5+cur.hyw*D*.5;
    J.neck.quaternion.setFromEuler(E((cur.hp-cur.bp*.35)*.5*D,hy*.6,cur.hr*D*.5));J.head.quaternion.setFromEuler(E((cur.hp-cur.bp*.35)*.5*D+Math.sin(time*2.3+seed)*.03,hy*.6,cur.hr*D*.5+Math.sin(time*1.3+seed)*.08));
    for(let i=0;i<3;i++)J['tail'+i].quaternion.setFromEuler(E(-.12-cur.bp*.006+Math.sin(time*2.2+seed-i)*.06,Math.sin(time*2.6+seed-i*.9)*(.22+.15*w),0));
    root.updateMatrixWorld(true);
    const wp=(a,o)=>o.set(a[0],a[1],a[2]).applyMatrix4(root.matrixWorld);const cy=Math.cos(e.yaw),sy=Math.sin(e.yaw);
    for(const k of['L','R']){const sd=k==='L'?1:-1,h=[...cur[k]];const sw=Math.sin(ph)*(sd)*.28*w;h[2]+=sw*(s==='move'?1:0);h[1]+=br*.015-roll*.5;
      const from=v1.setFromMatrixPosition(J['arm'+k].matrixWorld);J.chest.getWorldQuaternion(q1);pole.set(sd*.75,.25,-1).applyQuaternion(qR);const o=arm[k];const l1=o.l1,l2=o.l2;o.l1*=sc;o.l2*=sc;o.solve(from.clone(),wp(h,t1),pole,q1);o.l1=l1;o.l2=l2;
      J['hand'+k].quaternion.setFromEuler(E((-28-cur.cl*60)*D,0,0))}
    hb.getWorldQuaternion(qH);
    gait.f.forEach((f,i)=>{const k=i?'R':'L',sd=i?-1:1;let fx=f.p.x,fz=f.p.z,yy=f.y,pit=clamp(f.pitch,-.3,1.1);
      if(air||roll>.3||s==='spawn'){const o=s==='leap'?[sd*.2,.52,-.1]:[sd*.24,.46-roll*.18,.55];const m=wp(o,t1);fx=m.x;fz=m.z;yy=m.y/1-.055;pit=s==='leap'?1.0:.2;if(s==='spawn'){fx=e.x+sd*.2*cy;fz=e.z-sd*.2*sy;yy=root.position.y;pit=0}}
      const foot=v2.set(fx,yy+.055*sc,fz);
      const an=.62-pit*.75+(air?-.3:0);t1.set(0,Math.cos(an)*ml*sc,-Math.sin(an)*ml*sc).applyAxisAngle(v1.set(0,1,0),e.yaw).add(foot);
      const from=v1.setFromMatrixPosition(J['thigh'+k].matrixWorld).clone(),o=leg[k],l1=o.l1,l2=o.l2;pole.set(sd*.22,0,1).applyQuaternion(qR);o.l1*=sc;o.l2*=sc;o.solve(from,t1,pole,qH);
      const md=pole.subVectors(foot,o.end).normalize(),fw=v1.set(0,0,1).applyQuaternion(qR);o.setEnd(basis(md,fw,q1).multiply(mi[k]).clone());o.l1=l1;o.l2=l2;
      q2.copy(q1).multiply(Q());const fq=q1.setFromEuler(E(Math.max(0,pit)*.5,f.yaw,0));J['meta'+k].updateWorldMatrix(true,false);J['meta'+k].getWorldQuaternion(q2);J['foot'+k].quaternion.copy(q2.invert().multiply(fq))});
    root.updateMatrixWorld(true);
    X.claw.set(-.6,.5,.1).sub(R.handR).applyMatrix4(J.handR.matrixWorld);X.core.setFromMatrixPosition(J.chest.matrixWorld);X.head.setFromMatrixPosition(J.head.matrixWorld);
    // 光：こうげきの前に 強く光る
    let g=2.6+.5*br;if(s==='wind'){const q=t/c[e.atk].wind;g=3+q*q*7+(Math.sin(t*60)>0?2.5*q:0)}if(s==='dash'||s==='leap')g=8;if(s==='fly')g=.8;const open=c.guard&&(s==='stun'||s==='rec');if(s==='stun'||open)g=1+Math.sin(time*18)*.8;u.uRimK.value=.55+(open?.9+.5*Math.sin(time*14):0);if(e.hp<=0)g=5;
    u.uEmiK.value=g;u.uFlash.value=e.flash*e.flash*.26;u.uDis.value=s==='die'?ss(t,.18,1.2):0;};
  return X}
