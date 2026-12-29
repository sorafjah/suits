// 撃つと こわれる物：車・消火栓・自動はんばいき・ドラム缶・売店・木箱
import * as T from './three.js';
import {fogify} from './stage.js?v=2026-12-29e';
import {bodyMat} from './rig.js?v=2026-12-29e';
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),rn=(a,b)=>a+Math.random()*(b-a);
const PAINT=[0x07090c,0x8f999e,0x0b1a30,0x23282b,0x10291f];
export function makeProps(scene,sg,car,D){
  const M=(c,r,m,o={})=>fogify(new T.MeshStandardMaterial({color:c,roughness:r,metalness:m,envMapIntensity:1.4,...o})),mk=(g,m,p,x=0,y=0,z=0)=>{const q=new T.Mesh(g,m);q.position.set(x,y,z);p.add(q);return q},box=(w,h,d)=>new T.BoxGeometry(w,h,d);
  const at=(g,x,y,z)=>g.clone().translate(x,y,z);
  const join=L=>{const p=[],n=[],c=[],q=new T.Color();for(const[g0,col,k=1]of L){const g=g0.index?g0.toNonIndexed():g0;p.push(...g.attributes.position.array);n.push(...g.attributes.normal.array);q.set(col).multiplyScalar(k);for(let i=0;i<g.attributes.position.count;i++)c.push(q.r,q.g,q.b)}const g=new T.BufferGeometry();for(const[k,a]of[['position',p],['normal',n],['color',c]])g.setAttribute(k,new T.Float32BufferAttribute(a,3));return g};
  // 車：色ちがい
  const base=car.geo.attributes.color,gc=PAINT.map(h=>{const g=car.geo.clone(),a=new Uint8Array(base.array),c=new T.Color(h);for(let i=0;i<a.length;i+=4)if(Math.abs(a[i]-180)<3&&Math.abs(a[i+1]-180)<3&&Math.abs(a[i+2]-180)<3){a[i]=Math.sqrt(c.r)*255;a[i+1]=Math.sqrt(c.g)*255;a[i+2]=Math.sqrt(c.b)*255}g.setAttribute('color',new T.BufferAttribute(a,4,true));return g});
  const carM=()=>{const m=fogify(bodyMat({emi:0xfff1dc,rim:.5}));m.envMapIntensity=2.1;m.userData.u.uEmiK.value=.85;return m};
  const shC=document.createElement('canvas');shC.width=shC.height=64;{const x=shC.getContext('2d'),g=x.createRadialGradient(32,32,8,32,32,32);g.addColorStop(0,'rgba(0,0,0,.95)');g.addColorStop(.6,'rgba(0,0,0,.6)');g.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=g;x.fillRect(0,0,64,64)}const shT=new T.CanvasTexture(shC),shM=new T.MeshBasicMaterial({map:shT,color:0,transparent:true,opacity:.95,depthWrite:false});
  const ringM=()=>new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:2,uniforms:{k:{value:0}},vertexShader:'varying vec2 v;void main(){v=uv-.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec2 v;uniform float k;void main(){float d=length(v)*2.,a=atan(v.y,v.x);float r=smoothstep(.022,.0,abs(d-.97))*step(.28,fract(a*2.546+k*.7));gl_FragColor=vec4(vec3(1.,.72,.22)*(r*1.8+smoothstep(.4,1.,d)*step(d,.97)*.10)*k,1.);}'});
  const hyd=(()=>{const y=0xd8a412,c=new T.CylinderGeometry(.075,.075,.42,12);return join([[new T.LatheGeometry([[0,0],[.19,0],[.19,.06],[.13,.08],[.13,.50],[.17,.52],[.17,.57],[.14,.60],[.11,.69],[.05,.74],[.04,.80],[0,.80]].map(a=>new T.Vector2(...a)),16),y],[at(c.clone().rotateZ(Math.PI/2),0,.40,0),y],[at(c.clone().rotateX(Math.PI/2),0,.40,.04),y],[at(new T.CylinderGeometry(.05,.05,.03,6).rotateX(Math.PI/2),0,.40,.26),0x9aa4a8]])})();
  const drum=(()=>{const y=0xb5521a,L=[[new T.CylinderGeometry(.29,.29,.88,20),y]];for(const h of[-.43,-.15,.15,.43])L.push([at(new T.TorusGeometry(.292,.016,6,20).rotateX(Math.PI/2),0,h,0),h*h>.1?0x8f9698:y]);L.push([at(new T.CylinderGeometry(.296,.296,.16,20,1,true),0,0,0),0xe8c21a]);for(let i=0;i<6;i++){const a=i/6*6.283;L.push([box(.07,.15,.01).rotateZ(.5).translate(0,0,.297).rotateY(a),0x0a0a0a])}return join(L.map(([g,c])=>[at(g,0,.45,0),c]))})();
  const crate=(()=>{const a=0x8a6236,b=0x5f4122,L=[[box(.92,.92,.92),b]];for(const s of[-1,1])for(const t of[-1,1]){L.push([at(box(1,.12,.12),0,s*.45,t*.45),a],[at(box(.12,1,.12),s*.45,0,t*.45),a],[at(box(.12,.12,1),s*.45,t*.45,0),a])}for(const s of[-1,1]){L.push([at(box(1.2,.1,.05).rotateZ(.785),0,0,s*.47),a],[box(1.2,.1,.05).rotateZ(.785).translate(0,0,s*.47).rotateY(1.571),a])}return join(L.map(([g,c])=>[at(g,0,.5,0),c]))})();
  const kio=(()=>{const L=[[at(box(2,.95,1.3),0,.475,0),0x2c4a52],[at(box(2.05,.06,1.4),0,.98,.05),0xb9a47c],[at(box(2.2,.12,1.7),0,2.35,.1),0x1c2c32],[at(box(1.9,1.3,.06),0,1.65,-.6),0x3a4a4e]];for(const s of[-1,1])L.push([at(box(.08,1.4,.08),s*.95,1.68,.55),0x55656a],[at(box(.06,1.35,1.15),s*.96,1.66,0),0x33454b]);const C=[0xc88a3a,0x3a7a8a,0xd8dcd8,0x4a6a3a,0xd8b84a];for(let r=0;r<3;r++)for(let i=0;i<9;i++)L.push([at(box(.15,.2,.12),-.78+i*.195,1.18+r*.38,-.45+r*-.03),C[(i*2+r*3)%5]]);for(let i=0;i<8;i++)L.push([at(box(.2,.04,.28),-.8+i*.23,1.03,.35),C[(i*3)%5]]);return join(L)})();
  const flat=o=>M(0xffffff,.42,.2,{vertexColors:true,...o});
  let L_=[];
  function make(q,i){
    const root=new T.Group(),b=new T.Group();root.add(b);const mats=[],o={q,root,b,mats};
    if(q.type==='car'){const m=carM();mats.push(m);o.col=i%PAINT.length;o.mesh=mk(gc[o.col],m,b);b.rotation.y=((i*7)%5-2)*.022+(i%3===1?Math.PI:0);o.h=1.4}
    else if(q.type==='vend'){const m=M(0xdfe8ea,.35,.2);mats.push(m);mk(box(1.02,1.95,.78),m,b,0,.98,0);const f=new T.PlaneGeometry(.94,1.8),u=f.attributes.uv,r=sg.R[13];for(let k=0;k<4;k++)u.setXY(k,r[0]+u.getX(k)*(r[2]-r[0]),r[1]+u.getY(k)*(r[3]-r[1]));const nm=fogify(new T.MeshBasicMaterial({map:sg.t,color:new T.Color(1.9,1.9,1.9)}));mats.push(nm);mk(f,nm,b,0,1.0,.395);b.rotation.y=-Math.sign(q.x)*.42}
    else{const m=flat();mats.push(m);mk({hyd,drum,crate,kiosk:kio}[q.type],m,b);b.rotation.y=q.type==='kiosk'?.32:q.type==='hyd'?0:(i*1.7)%1-.5;if(q.type==='kiosk'){const f=new T.PlaneGeometry(2.0,.42),u=f.attributes.uv,r=sg.R[10];for(let k=0;k<4;k++)u.setXY(k,r[0]+u.getX(k)*(r[2]-r[0]),r[1]+u.getY(k)*(r[3]-r[1]));const nm=fogify(new T.MeshBasicMaterial({map:sg.t,color:new T.Color(2,2,2)}));mats.push(nm);mk(f,nm,b,0,2.12,.96)}}
    o.sh=mk(new T.PlaneGeometry(1,1).rotateX(-Math.PI/2),shM,root,0,.03,0);o.sh.scale.set(q.hx*2.9+.3,1,q.hz*2.6+.3);o.sh.renderOrder=1;
    if(q.c.r){o.ring=mk(new T.PlaneGeometry(1,1).rotateX(-Math.PI/2),ringM(),root,0,.05,0);o.ring.scale.set((q.hx+q.c.r*.85)*2,1,(q.hz+q.c.r*.85)*2);o.ring.renderOrder=3;o.ring.visible=false}o.k=0;
    root.position.set(q.x,0,q.z);scene.add(root);return o}
  const W=V(),sc=[0x15181a,0x2a2f32,0x090b0c];
  // こわれた瞬間の 破片
  function shatter(o,fx,wz){const q=o.q;switch(q.type){
    case'car':{const c=PAINT[o.col];D.burst(q.x,.9,q.z,26,[c,c,0x2a2f32,0x8b9599,0x0a0c0d],7.5,{r:.8,rz:1.8});for(const s of[-1,1])for(const z of[-1.4,1.4])D.add(1,q.x+s*.9,.5,q.z+z,[.62,.22,.62],0x0b0c0d,{vx:s*rn(2,6),vz:rn(-5,5),vy:rn(4,8),w:V(rn(-9,9),rn(-9,9),rn(-9,9)),q:new T.Quaternion().setFromAxisAngle(V(0,0,1),1.57),sl:false,life:rn(7,11)});D.add(0,q.x,1.3,q.z+1.3,[1.4,.05,1.1],c,{vx:rn(-2,2),vz:rn(1,4),vy:rn(9,12),w:V(rn(5,9),rn(-2,2),rn(-4,4)),sl:false,life:8});fx.boom(q.x,.6,q.z+.9,1.15,wz);fx.boom(q.x,.7,q.z-.9,1.0,wz);break}
    case'vend':D.burst(q.x,1.0,q.z,14,[0xdfe8ea,0xb9c6ca,0x2a3438],5,{r:.4});for(let i=0;i<20;i++)D.add(1,q.x+rn(-.4,.4),rn(.4,1.6),q.z+rn(-.2,.5),[.075,.13,.075],[0xc0382a,0x3a8aa0,0xd0b040,0xd8e0e4][i%4]===0xc0382a?0x4aa070:[0x4aa070,0x3a8aa0,0xd0b040,0xd8e0e4][i%4],{vx:rn(-4,4)-Math.sign(q.x)*2,vz:rn(-2,5),vy:rn(2,6),w:V(rn(-12,12),0,rn(-12,12)),sl:false,life:rn(6,10)});fx.boom(q.x,.6,q.z,.7,wz);break;
    case'drum':D.burst(q.x,.5,q.z,9,[0xb5521a,0x7a3712,0x24282a],7,{r:.25,s:.8});fx.boom(q.x,.45,q.z,.95,wz);break;
    case'kiosk':D.burst(q.x,1.2,q.z,34,[0x2c4a52,0xb9a47c,0xc88a3a,0x3a7a8a,0xd8dcd8,0xd8b84a],6.5,{r:1.0});fx.boom(q.x,.8,q.z,1.1,wz);break;
    case'crate':D.burst(q.x,.5,q.z,16,[0x8a6236,0x5f4122,0xa07845],4.6,{r:.4});break;
    case'hyd':D.burst(q.x,.3,q.z,5,[0xd8a412,0x7f868a],4,{r:.1,s:.6})}}
  return{get list(){return L_},
    set(P){for(const o of L_)scene.remove(o.root);L_=P.map(make)},
    // 見えない側（カメラの手前・ずっと奥）は かかない
    update(dt,real,fx,cam,time,wz=0){for(const o of L_){const q=o.q,b=o.b;o.root.visible=q.z<cam.position.z+1.5&&q.z>cam.position.z-38;
      if(o.ring){o.k+=((q.near>=2&&q.st==='ok'?1:0)-o.k)*(1-Math.exp(-9*real));o.ring.visible=o.k>.03;if(o.ring.visible)o.ring.material.uniforms.k.value=o.k*(.75+.25*Math.sin(time*8))}
      if(q.st==='ok'){b.position.x=q.flash>.05?Math.sin(time*90)*.025*q.flash:0;continue}
      const t=q.t;if(!o.dead){o.dead=true;o.sd=q.x>0?1:-1;shatter(o,fx,wz);
        if(q.type==='car'){const m=o.mats[0];m.color.setRGB(.10,.09,.085);m.userData.u.uEmiK.value=0;m.envMapIntensity=.35;m.roughness=5;m.userData.u.uRimK.value=.25;o.rz=b.rotation.z}else if(q.type!=='hyd'){b.visible=false;o.sh.visible=false}}
      if(q.type==='car'){const u=Math.min(1,t/.95),f=q.id%2;b.position.y=Math.sin(u*Math.PI)*2.5+(f?1.40*u:0);b.rotation.z=f?o.sd*Math.PI*(1-Math.pow(1-u,1.6)):Math.sin(u*Math.PI)*o.sd*.5;b.rotation.x=Math.sin(u*Math.PI)*.28;b.scale.y=1-.14*u;if(u>=1&&!o.land){o.land=true;fx.boom(q.x,.3,q.z,.55,wz);o.onland&&o.onland(q)}
        if(t<16&&o.root.visible){o.ft=(o.ft||0)-dt;if(o.ft<=0&&dt>0){o.ft=.13;fx.puff(q.x+rn(-.4,.4),.9,q.z+rn(-1.1,1.1),rn(.45,.75),rn(1.1,1.7),{vy:rn(1.3,2.2),vz:wz,f:t<12?.95:.4})}}}
      else if(q.type==='hyd'){const u=Math.min(1,t/.8);b.position.set(o.sd*-1.2*u,Math.max(0,Math.sin(u*Math.PI)*2.2),.8*u);b.rotation.z=o.sd*u*7.9;
        if(q.jet>0){const n=Math.min(5,Math.round(dt*300));W.set(q.x,.1,q.z);for(let i=0;i<n;i++)fx.spark(W,1,1.1,0xbfeaff,{dir:V(0,6.5+Math.random()*1.5,0),k:1,g:10,d:1.25,w:.03,s:.06,dr:.35})}}
      else if(t<2.2&&q.type!=='crate'){o.ft=(o.ft||0)-dt;if(o.ft<=0&&dt>0){o.ft=.16;fx.puff(q.x+rn(-.3,.3),.25,q.z+rn(-.3,.3),rn(.3,.5),rn(.7,1.1),{vz:wz,f:.95})}}
    }}}}
