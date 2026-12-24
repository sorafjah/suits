// 骨を動かす道具：2本骨のIK、足の運び（すべらない歩き）、ゆれもの
import * as T from './three.js';
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),Q=()=>new T.Quaternion();
export const clamp=(v,a,b)=>v<a?a:v>b?b:v,lerp=(a,b,t)=>a+(b-a)*t,ss=(x,a,b)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)},wrap=a=>{a%=6.2831853;return a>Math.PI?a-6.2831853:a<-Math.PI?a+6.2831853:a};
const _x=V(),_y=V(),_z=V(),_m=new T.Matrix4(),_a=V(),_b=V(),_c=V(),_q=Q(),_q2=Q();
// 向き a と「ひじの向き」p から姿勢をつくる
export function basis(a,p,out){_y.copy(a).normalize();_z.copy(p).addScaledVector(_y,-p.dot(_y));if(_z.lengthSq()<1e-6)_z.set(_y.z,_y.x,_y.y).addScaledVector(_y,-(_y.z*_y.x+_y.x*_y.y+_y.y*_y.z));_z.normalize();_x.crossVectors(_y,_z);return out.setFromRotationMatrix(_m.makeBasis(_x,_y,_z))}
// 骨の世界での向きを決める（休みの姿勢は回転なし）
export class Limb{
  constructor(rig,a,b,c,pole){this.A=rig.J[a];this.B=rig.J[b];this.C=rig.J[c];const R=rig.rest;this.l1=R[a].distanceTo(R[b]);this.l2=R[b].distanceTo(R[c]);
    this.i1=basis(_a.subVectors(R[b],R[a]),pole,Q()).invert();this.i2=basis(_a.subVectors(R[c],R[b]),pole,Q()).invert();this.q1=Q();this.q2=Q();this.end=V();this.mid=V()}
  // from: つけ根の世界位置, to: 先の世界位置, pole: ひざ・ひじの向き, pq: 親の世界の向き
  solve(from,to,pole,pq){
    const d=_a.subVectors(to,from);let L=d.length();const mx=(this.l1+this.l2)*.9985,mn=Math.abs(this.l1-this.l2)+.02;if(L<1e-5){d.set(0,-1,0);L=1}d.multiplyScalar(1/L);L=clamp(L,mn,mx);
    const ca=clamp((this.l1*this.l1+L*L-this.l2*this.l2)/(2*this.l1*L),-1,1),sa=Math.sqrt(1-ca*ca);
    const n=_b.copy(pole).addScaledVector(d,-pole.dot(d));if(n.lengthSq()<1e-6)n.set(0,0,1);n.normalize();
    this.mid.copy(from).addScaledVector(d,ca*this.l1).addScaledVector(n,sa*this.l1);this.end.copy(from).addScaledVector(d,L);
    basis(_c.subVectors(this.mid,from),n,this.q1).multiply(this.i1);basis(_c.subVectors(this.end,this.mid),n,this.q2).multiply(this.i2);
    this.A.quaternion.copy(_q.copy(pq).invert().multiply(this.q1));this.B.quaternion.copy(_q.copy(this.q1).invert().multiply(this.q2))}
  setEnd(q){this.C.quaternion.copy(_q.copy(this.q2).invert().multiply(q))}
}
// 足の運び。地面についている足は 世界の1点に とめる
export class Gait{
  constructor(o){this.o=o;this.ph=0;this.f=[1,-1].map(s=>({s,p:V(),y:0,lift:V(),st:true,pitch:0,yaw:0,sw:0,stepT:-1,from:V(),fy:0}));this.w=0;this.init=false}
  home(f,x,z,yaw,out){const o=this.o,sx=f.s*o.w,sz=(f.s>0?o.fz:o.bz);const c=Math.cos(yaw),s=Math.sin(yaw);return out.set(x+sx*c+sz*s,0,z-sx*s+sz*c)}
  reset(){this.init=false}
  update(dt,x,z,vx,vz,yaw){
    const o=this.o,sp=Math.hypot(vx,vz);if(!this.init){this.init=true;for(const f of this.f){this.home(f,x,z,yaw,f.p);f.yaw=yaw;f.y=0;f.stepT=-1;f.st=true}}
    const mv=sp>.45;this.w+=((mv?1:0)-this.w)*(1-Math.exp(-14*dt));
    const run=clamp((sp-1.6)/(o.vmax-1.6),0,1),len=lerp(o.l0,o.l1,run)*(sp<1.6?lerp(.6,1,sp/1.6):1),duty=lerp(.6,o.duty,run),cad=mv?Math.max(sp,.9)/len:0;this.run=run;this.duty=duty;this.cad=cad;
    this.ph=(this.ph+cad*dt)%1;
    for(const f of this.f){
      if(mv){f.stepT=-1;const p=(this.ph+(f.s>0?0:.5))%1;
        if(p<duty){if(!f.st){f.st=true;f.td=true}else f.td=false;f.y=0;const u=p/duty;f.u=u;f.pitch=ss(u,.55,1)*lerp(.55,1.0,run)-(1-ss(u,0,.18))*.28*(1-run*.6);f.yaw+=wrap(yaw-f.yaw)*(1-Math.exp(-6*dt))}
        else{if(f.st){f.st=false;f.lift.copy(f.p);f.fy=f.yaw}f.td=false;const u=(p-duty)/(1-duty);f.u=u;const rem=(1-u)*(1-duty)/cad,half=duty/cad*.5*lerp(.95,.8,run);
          this.home(f,x+vx*(rem+half),z+vz*(rem+half),yaw,_a);const nr=lerp(1,o.narrow,Math.max(run,.4));_b.set(x+vx*(rem+half),0,z+vz*(rem+half));_a.sub(_b).multiplyScalar(nr);if(o.fz!==o.bz){}_a.add(_b);
          const e=u*u*(3-2*u);f.p.lerpVectors(f.lift,_a,e);f.y=Math.sin(Math.PI*Math.pow(u,.8))*lerp(o.h0,o.h1,run);f.pitch=lerp(lerp(.55,1.25,run),-.32,ss(u,0,.8));f.yaw=f.fy+wrap(yaw-f.fy)*e}}
      else{ // 止まっているとき：ずれたら 1歩ふみかえる
        this.home(f,x,z,yaw,_a);f.td=false;const other=this.f[f.s>0?1:0];
        if(f.stepT<0){f.y*=Math.exp(-18*dt);f.pitch*=Math.exp(-14*dt);const off=Math.hypot(_a.x-f.p.x,_a.z-f.p.z),da=Math.abs(wrap(yaw-f.yaw));
          if((off>.13||da>.45||!f.st)&&other.stepT<0||off>.4){f.stepT=0;f.from.copy(f.p);f.y0=f.y;f.fy=f.yaw;f.st=true}}
        else{f.stepT+=dt/.17;const u=Math.min(1,f.stepT),e=u*u*(3-2*u);f.p.lerpVectors(f.from,_a,e);f.y=f.y0*(1-e)+Math.sin(Math.PI*u)*.07;f.pitch=Math.sin(Math.PI*u)*.3;f.yaw=f.fy+wrap(yaw-f.fy)*e;if(u>=1){f.stepT=-1;f.td=true}}}
    }}
}
// ひも・布のゆれ
export class Chain{
  constructor(rig,names,tip,o={}){this.o={damp:3.2,g:9,stiff:26,max:.62,max2:.8,...o};this.b=names.map(n=>rig.J[n]);const P=[...names.map(n=>rig.rest[n]),tip];this.r=[];for(let i=0;i<names.length;i++){const d=P[i+1].clone().sub(P[i]);this.r.push({d:d.clone().normalize(),l:d.length(),p:V(),v:V()})}this.init=false}
  update(dt,wind,push,near,lift){
    const o=this.o;let par=this.b[0].parent;par.updateWorldMatrix(true,false);
    for(let i=0;i<this.b.length;i++){const b=this.b[i],r=this.r[i];par=b.parent;b.quaternion.identity();b.updateWorldMatrix(false,false);
      const o0=_a.setFromMatrixPosition(b.matrixWorld);par.matrixWorld.decompose(_x,_q,_y);const want=_b.copy(r.d);if(lift&&!i)want.applyQuaternion(lift);want.applyQuaternion(_q);
      if(!this.init){r.p.copy(o0).addScaledVector(want,r.l);r.v.set(0,0,0)}
      const n=Math.max(1,Math.ceil(dt/.009)),h=dt/n;
      for(let k=0;k<n;k++){r.v.y-=o.g*h;r.v.addScaledVector(wind,h);_c.copy(o0).addScaledVector(want,r.l).sub(r.p);r.v.addScaledVector(_c,o.stiff*h/r.l*.3);if(near)for(const q of near){const m=q.r[i];if(m.off)r.v.addScaledVector(_x.copy(m.off).sub(_z.copy(r.p).sub(o0).multiplyScalar(1/r.l).sub(want)),30*h)}r.v.multiplyScalar(Math.exp(-o.damp*h));
        _z.copy(r.p);r.p.addScaledVector(r.v,h);_c.subVectors(r.p,o0).normalize();{const mx=i?o.max2:o.max,cs=_c.dot(want);if(cs<mx){_x.copy(_c).addScaledVector(want,-cs);const m=_x.length();if(m>1e-4)_c.copy(want).multiplyScalar(mx).addScaledVector(_x,Math.sqrt(1-mx*mx)/m)}}r.p.copy(o0).addScaledVector(_c,r.l);if(push)push(r.p,_c,o0,r.l,i,_q,want);r.p.copy(o0).addScaledVector(_c,r.l);if(h>1e-5){r.v.lerp(_c.subVectors(r.p,_z).multiplyScalar(1/h),1).clampLength(0,16)}}
      _c.subVectors(r.p,o0).normalize();(r.off||(r.off=V())).copy(_c).sub(want);_q2.setFromUnitVectors(_x.copy(r.d).applyQuaternion(_q),_c);b.quaternion.copy(_q.clone().invert().multiply(_q2).multiply(_q));b.updateWorldMatrix(false,false)}
    this.init=true}
}
export{V,Q,T};
