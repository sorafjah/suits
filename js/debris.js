// ちらかる物と破片：箱・缶・三角コーンが けられて、爆発で とびちる（見た目だけ。遊びの当たりは sim）
import * as T from './three.js';
import {fogify} from './stage.js?v=2026-12-29e';
const rn=(a,b)=>a+Math.random()*(b-a);
export function makeDebris(scene){
  const mat=fogify(new T.MeshStandardMaterial({color:0xffffff,roughness:.45,metalness:.25})),N=[190,90,24];
  const cone=new T.ConeGeometry(.5,1,10,1,true),GE=[new T.BoxGeometry(1,1,1),new T.CylinderGeometry(.5,.5,1,12),cone];
  const M=GE.map((g,i)=>{const m=new T.InstancedMesh(g,mat,N[i]);m.frustumCulled=false;m.instanceMatrix.setUsage(T.DynamicDrawUsage);m.setColorAt(0,new T.Color(1,1,1));m.count=0;scene.add(m);return m});
  let L=[[],[],[]];const mt=new T.Matrix4(),q=new T.Quaternion(),q1=new T.Quaternion(),p=new T.Vector3(),s=new T.Vector3(),ax=new T.Vector3(),co=new T.Color();
  let xl=4.4,fall=false,wind=0,onhit=null;
  const D={mesh:M,set onhit(f){onhit=f},
    clear(){L=[[],[],[]]},
    limits(x,f,w){xl=x;fall=f;wind=w||0},
    // k 形 0箱 1筒 2コーン, sz 大きさ, life 0=ずっと
    add(k,x,y,z,sz,c,o={}){const a=L[k];if(a.length>=N[k]){const i=a.findIndex(b=>b.life);if(i<0)return null;a.splice(i,1)}const h=k===0?Math.min(...sz)*.5:sz[1]*.5;const b={k,x,y,z,sz,c,vx:0,vy:0,vz:0,w:new T.Vector3(),q:new T.Quaternion(),h,r:Math.max(...sz)*.5,sl:true,life:0,t:0,...o};if(o.ry)b.q.setFromAxisAngle(ax.set(0,1,0),o.ry);a.push(b);return b},
    burst(x,y,z,n,cols,sp,o={}){for(let i=0;i<n;i++){const a=rn(0,6.28),u=rn(.25,1),k=o.k??(i%5===4?1:0),e=rn(.5,1.4)*(o.s||1);D.add(k,x+Math.sin(a)*rn(0,o.r||.6),y+rn(0,.8),z+Math.cos(a)*rn(0,o.rz||o.r||.6),k?[.10*e,.16*e,.10*e]:[rn(.10,.42)*e,rn(.02,.07)*e,rn(.12,.5)*e],cols[i%cols.length],{vx:Math.sin(a)*sp*u,vz:Math.cos(a)*sp*u,vy:rn(.5,1.25)*sp*.75,w:new T.Vector3(rn(-14,14),rn(-14,14),rn(-14,14)),sl:false,life:rn(3.5,6.5)})}},
    // 爆風
    blast(x,z,r,pw){let n=0;for(const a of L)for(const b of a){const dx=b.x-x,dz=b.z-z,d=Math.hypot(dx,dz);if(d<r&&!b.life){const k=(1-d/r)*pw;b.vx+=dx/(d+.2)*k;b.vz+=dz/(d+.2)*k;b.vy+=k*rn(.5,1.0);b.w.set(rn(-1,1),rn(-1,1),rn(-1,1)).multiplyScalar(k*2.2);b.sl=false;n++}}return n},
    push(x,z,vx,vz,r){const sp=Math.hypot(vx,vz);if(sp<.8)return;for(const a of L)for(const b of a){if(b.y>1.6)continue;const dx=b.x-x,dz=b.z-z,d=Math.hypot(dx,dz);if(d<r+b.r*.7){const k=Math.min(7,sp)*rn(.6,1.05);b.vx=vx/sp*k+dx/(d+.1)*1.6;b.vz=vz/sp*k+dz/(d+.1)*1.6;b.vy=Math.max(b.vy,rn(.8,2.4));b.w.set(rn(-9,9),rn(-6,6),rn(-9,9));if(b.sl&&onhit&&!b.life)onhit(b);b.sl=false}}},
    update(dt){for(let k=0;k<3;k++){const a=L[k],m=M[k];for(let i=a.length-1;i>=0;i--){const b=a[i];if(!b.sl){b.t+=dt;
        b.vy-=13*dt;b.x+=b.vx*dt;b.y+=b.vy*dt;b.z+=b.vz*dt;if(wind)b.vz+=wind*dt*(b.y>b.h+.1?1:.35);const over=fall&&Math.abs(b.x)>xl;
        if(!over&&b.y<b.h&&b.vy<0){b.y=b.h;if(b.vy<-2.2){b.vy*=-.38;b.w.multiplyScalar(.6)}else{b.vy=0;b.w.multiplyScalar(Math.exp(-11*dt))}const f=Math.exp(-4.5*dt);b.vx*=f;b.vz*=f}
        if(!fall&&Math.abs(b.x)>xl&&Math.sign(b.x)===Math.sign(b.vx)){b.vx*=-.45;b.x=Math.sign(b.x)*xl}
        const w=b.w.length();if(w>.01){q1.setFromAxisAngle(ax.copy(b.w).divideScalar(w),w*dt);b.q.premultiply(q1)}
        if(!wind&&b.y<=b.h+.001&&Math.hypot(b.vx,b.vz)<.06&&w<.2)b.sl=!b.life;if(b.y<-3||b.life&&b.t>b.life||wind&&b.z>14){a.splice(i,1);continue}}}
      m.count=a.length;a.forEach((b,i)=>{const g=b.life?Math.min(1,(b.life-b.t)*2.5):1;m.setMatrixAt(i,mt.compose(p.set(b.x,b.y,b.z),b.q,s.set(b.sz[0]*g,b.sz[1]*g,b.sz[2]*g)));m.setColorAt(i,co.setHex(b.c))});m.instanceMatrix.needsUpdate=true;if(m.instanceColor)m.instanceColor.needsUpdate=true}},
    // 面ごとの ちらかり
    dress(st){D.clear();let r=st*77+5;const R=(a,b)=>{r=(r*16807)%2147483647;return a+r/2147483647*(b-a)};
      const box=(x,z,n,c=0x8a6a44)=>{for(let i=0;i<n;i++){const w=R(.34,.5);D.add(0,x+R(-.06,.06),.19+i*.37,z+R(-.06,.06),[w,.36,w*.9],i%2?c:0x74583a,{ry:R(-.4,.4)})}},cn=(x,z)=>{D.add(2,x,.31,z,[.3,.58,.3],0xf06a1c);D.add(0,x,.02,z,[.36,.04,.36],0xc85210)},can=(x,z)=>D.add(1,x,.055,z,[.066,.11,.066],[0xb8c4c8,0x3a7a8a,0xc0a050][R(0,3)|0]),bag=(x,z)=>{for(let i=0;i<2;i++)D.add(1,x+i*.05,.11+i*.22,z,[.62,.21,.62],0x0d0f10)},beer=(x,z,n)=>{for(let i=0;i<n;i++)D.add(0,x,.16+i*.31,z,[.44,.30,.34],0xb48a1e,{ry:R(-.15,.15)})};
      if(st===0){for(const[x,z]of[[-3.6,2.8],[3.5,1.2],[-3.5,-9.6],[3.6,-8.6],[-3.6,-18.4],[3.5,-23]])box(x,z,1+(R(0,3)|0)),bag(x+Math.sign(-x)*.5,z+.5);for(const[x,z]of[[1.6,.9],[-1.5,-4.2],[1.7,-10.6],[-1.6,-12.8],[1.6,-17],[-1.5,-18],[2.2,3.2]])cn(x,z);for(const[x,z]of[[-3.6,-1.0],[3.6,-5],[3.5,-16.6]])beer(x,z,3),beer(x-Math.sign(x)*.46,z+.05,2);for(let i=0;i<22;i++)can(R(-3.4,3.4),R(-24,5))}
      if(st===1){for(const[x,z]of[[-3.2,3.6],[3.3,-1.8],[-3.3,-6.4],[3.3,-8.4],[-3.2,-12]])box(x,z,2+(R(0,2)|0),0x9a8a68);for(const[x,z]of[[1.4,-2.4],[1.9,-2.4],[2.4,-2.4],[-1.2,-10.6],[-.7,-10.6]])cn(x,z);for(const[x,z]of[[3.3,3.2],[-3.3,-1.0]])bag(x,z),bag(x-.3*Math.sign(x),z+.4);for(let i=0;i<26;i++)can(R(-3.4,3.4),R(-13,5))}
      if(st===2){for(const[x,z]of[[-2.9,3.3],[2.9,-1.4],[-2.9,-5.2],[2.9,-9.8],[1.2,-11.6],[-1.4,-9.6]])box(x,z,2+(R(0,3)|0),0x7d6040);for(const[x,z]of[[-2.9,-.6],[3.0,2.8]])beer(x,z,3)}}};
  return D}
