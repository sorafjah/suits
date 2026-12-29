// 撃つと 敵をふきとばす物：車・消火栓・自動はんばいき（すべて式で作る）
import * as T from './three.js';
import {fogify} from './stage.js?v=2026-12-29b';
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
function loft(st,ring){const p=[],ix=[],n=ring.length;for(const[z,h,w]of st)for(const[a,b]of ring)p.push(a*w,.2+b*(h-.2),z);for(let i=0;i<st.length-1;i++)for(let j=0;j<n-1;j++){const a=i*n+j,b=a+1,c=a+n,d=c+1;ix.push(a,b,c,b,d,c)}for(const e of[0,st.length-1]){const o=e*n;for(let j=1;j<n-1;j++)e?ix.push(o,o+j,o+j+1):ix.push(o,o+j+1,o+j)}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(ix);g.computeVertexNormals();return g}
const RB=[[1,0],[1.0,.35],[.99,.62],[.93,.86],[.78,.97],[.4,1],[0,1.01],[-.4,1],[-.78,.97],[-.93,.86],[-.99,.62],[-1.0,.35],[-1,0]];
const BODY=[[-2.12,.52,.70],[-2.06,.64,.80],[-1.9,.72,.86],[-1.5,.80,.89],[-.9,.90,.90],[0,.93,.9],[1.0,.94,.9],[1.6,.93,.89],[1.92,.88,.86],[2.06,.78,.80],[2.12,.56,.70]];
const taper=(w0,w1,y0,y1,a0,a1,b0,b1)=>{const g=new T.BoxGeometry(1,1,1,1,1,1).toNonIndexed(),p=g.attributes.position;for(let i=0;i<p.count;i++){const u=p.getY(i)>0,x=Math.sign(p.getX(i)),z=p.getZ(i)>0;p.setXYZ(i,x*(u?w1:w0),u?y1:y0,u?(z?b1:a1):(z?b0:a0))}g.computeVertexNormals();return g};
export function makeProps(scene,glow,sg){
  const M=(c,r,m,o={})=>fogify(new T.MeshStandardMaterial({color:c,roughness:r,metalness:m,envMapIntensity:1.4,...o})),L=(c,k)=>fogify(new T.MeshBasicMaterial({color:new T.Color(c).multiplyScalar(k)}));
  const glass=M(0x06090b,.06,.6),tire=M(0x08090a,.8,0),rimM=M(0x9aa4a8,.3,.9),lamp=L(0xfff0d0,3),amb=L(0xffa040,1.3),wBody=()=>M(0x59656b,.24,.6),tBody=()=>M(0xd99a18,.24,.25),yel=()=>M(0xd8a412,.35,.2),vb=()=>M(0xdfe8ea,.35,.2);
  const G={body:loft(BODY,RB),cab:taper(.80,.60,.90,1.36,-.95,-.25,1.62,1.12),roof:taper(.61,.55,1.36,1.42,-.27,-.18,1.14,1.05),tire:new T.CylinderGeometry(.33,.33,.22,18).rotateZ(Math.PI/2),rim:new T.CylinderGeometry(.19,.19,.235,10).rotateZ(Math.PI/2)};
  const mk=(g,m,p,x=0,y=0,z=0)=>{const q=new T.Mesh(g,m);q.position.set(x,y,z);p.add(q);return q};
  const box=(w,h,d)=>new T.BoxGeometry(w,h,d),at=(g,x,y,z,rz=0)=>{g=g.clone();if(rz)g.rotateZ(rz);return g.translate(x,y,z)};
  // 色つきで 1つに まとめる（かく回数を へらす）
  const join=L=>{const p=[],n=[],c=[],q=new T.Color();for(const[g0,col,k=1]of L){const g=g0.index?g0.toNonIndexed():g0;p.push(...g.attributes.position.array);n.push(...g.attributes.normal.array);q.set(col).multiplyScalar(k);for(let i=0;i<g.attributes.position.count;i++)c.push(q.r,q.g,q.b)}const g=new T.BufferGeometry();for(const[k,a]of[['position',p],['normal',n],['color',c]])g.setAttribute(k,new T.Float32BufferAttribute(a,3));return g};
  const SD=[-1,1],carP=join([[G.body,0xffffff],[G.roof,0xffffff],...SD.map(s=>[at(box(.05,.52,.07),s*.70,1.12,.45,s*.38),0xffffff])]);
  const carW=join([...SD.flatMap(s=>[-1.32,1.32].flatMap(z=>[[at(G.tire,s*.80,.33,z),0x08090a],[at(G.rim,s*.81,.33,z),0x9aa4a8]])),[at(box(.8,.12,.04),0,.42,2.12),0x08090a],[at(box(.42,.13,.03),0,.40,2.15),0xdfe8ea]]);
  const carL=t=>join([...SD.flatMap(s=>[[at(box(.34,.13,.06),s*.55,.60,2.07),0xfff0d0,3],[at(box(.30,.11,.06),s*.58,.60,-2.07),0xffa040,1.3]]),...(t?[[at(box(.46,.17,.2),0,1.52,.45),0xffd98a,2.4]]:[])]),LT=[carL(0),carL(1)],whM=M(0xffffff,.5,.35,{vertexColors:true}),ltM=fogify(new T.MeshBasicMaterial({vertexColors:true}));
  const shM=new T.MeshBasicMaterial({map:glow,color:0,transparent:true,opacity:.95,depthWrite:false});shM.map=null;shM.alphaMap=null;
  const shC=document.createElement('canvas');shC.width=shC.height=64;{const x=shC.getContext('2d'),g=x.createRadialGradient(32,32,8,32,32,32);g.addColorStop(0,'rgba(0,0,0,.95)');g.addColorStop(.6,'rgba(0,0,0,.6)');g.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=g;x.fillRect(0,0,64,64)}shM.map=new T.CanvasTexture(shC);
  const ringM=()=>new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:2,uniforms:{k:{value:0}},vertexShader:'varying vec2 v;void main(){v=uv-.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec2 v;uniform float k;void main(){float d=length(v)*2.,a=atan(v.y,v.x);float r=smoothstep(.022,.0,abs(d-.97))*step(.28,fract(a*2.546+k*.7));gl_FragColor=vec4(vec3(1.,.72,.22)*(r*1.8+smoothstep(.4,1.,d)*step(d,.97)*.10)*k,1.);}'});
  let L_=[];
  function make(q,i){
    const root=new T.Group(),b=new T.Group();root.add(b);let mats=[];const o={q,root,b,mats};
    if(q.type==='car'){const taxi=q.id%4===1||q.z<-18,m=taxi?tBody():wBody();mats.push(m);b.rotation.y=(i%3-1)*.035;mk(carP,m,b);mk(G.cab,glass,b);mk(carW,whM,b);o.lt=mk(LT[+taxi],ltM,b);o.h=1.4}
    else if(q.type==='hyd'){const m=yel();mats.push(m);mk(new T.LatheGeometry([[0,0],[.19,0],[.19,.06],[.13,.08],[.13,.50],[.17,.52],[.17,.57],[.14,.60],[.11,.69],[.05,.74],[.04,.80],[0,.80]].map(a=>new T.Vector2(...a)),16),m,b);const c=new T.CylinderGeometry(.075,.075,.42,12);mk(c.clone().rotateZ(Math.PI/2),m,b,0,.40,0);mk(c.clone().rotateX(Math.PI/2).scale(1.1,1.1,.7),m,b,0,.40,.04);mk(new T.CylinderGeometry(.05,.05,.03,6).rotateX(Math.PI/2),rimM,b,0,.40,.2);o.h=.8}
    else{const m=vb();mats.push(m);mk(box(1.02,1.95,.78),m,b,0,.98,0);const f=new T.PlaneGeometry(.94,1.8),u=f.attributes.uv,r=sg.R[13];for(let k=0;k<4;k++)u.setXY(k,r[0]+u.getX(k)*(r[2]-r[0]),r[1]+u.getY(k)*(r[3]-r[1]));const nm=fogify(new T.MeshBasicMaterial({map:sg.t,color:new T.Color(1.9,1.9,1.9)}));mats.push(nm);mk(f,nm,b,0,1.0,.395);b.rotation.y=-Math.sign(q.x)*.42;o.h=1.95}
    o.sh=mk(new T.PlaneGeometry(1,1).rotateX(-Math.PI/2),shM,root,0,.03,0);o.sh.scale.set(q.hx*2.9+.3,1,q.hz*2.6+.3);o.sh.renderOrder=1;
    o.ring=mk(new T.PlaneGeometry(1,1).rotateX(-Math.PI/2),ringM(),root,0,.05,0);o.ring.scale.set((q.hx+q.c.r*.85)*2,1,(q.hz+q.c.r*.85)*2);o.ring.renderOrder=3;o.ring.visible=false;o.k=0;
    root.position.set(q.x,0,q.z);scene.add(root);o.base=mats.map(m=>m.color.clone());return o}
  const W=V();
  return{get list(){return L_},
    set(P){for(const o of L_)scene.remove(o.root);L_=P.map(make)},
    // 見えない側（カメラの手前・ずっと奥）は かかない
    update(dt,real,fx,cam,time){for(const o of L_){const q=o.q,b=o.b;o.root.visible=q.z<cam.position.z+1&&q.z>cam.position.z-38;
      o.k+=((q.near>=2&&q.st==='ok'?1:0)-o.k)*(1-Math.exp(-9*real));o.ring.visible=o.k>.03;if(o.ring.visible)o.ring.material.uniforms.k.value=o.k*(.75+.25*Math.sin(time*8));
      if(q.st==='ok'){b.position.x=q.flash>.05?Math.sin(time*90)*.02*q.flash:0;continue}
      const t=q.t;if(!o.dead){o.dead=true;const k=q.type==='hyd'?.5:.09;o.mats.forEach((m,i)=>{m.color.copy(o.base[i]).multiplyScalar(k);if(m.roughness)m.roughness=.75});o.sd=q.x>0?1:-1;if(o.lt)o.lt.visible=false}
      if(q.type==='car'){const D=.95,u=Math.min(1,t/D);b.position.y=Math.sin(u*Math.PI)*2.3+(u>=1?1.40:1.40*u);b.position.x=0;b.rotation.z=o.sd*Math.PI*(1-Math.pow(1-u,1.6));b.rotation.x=Math.sin(u*Math.PI)*.25;if(u>=1&&!o.land){o.land=true;o.onland&&o.onland(q)}if(t<9&&Math.random()<dt*26)fx.spark(W.set(q.x+(Math.random()-.5)*1.2,.9,q.z+(Math.random()-.5)*2.6),1,1.6,0xff9a3a,{g:-3,d:.9,w:.03,k:0})}
      else if(q.type==='hyd'){const u=Math.min(1,t/.8);b.position.set(o.sd*-1.2*u,Math.max(0,Math.sin(u*Math.PI)*2.2),.8*u);b.rotation.z=o.sd*u*7.9;
        if(q.jet>0){const n=Math.min(5,Math.round(dt*300));W.set(q.x,.1,q.z);for(let i=0;i<n;i++)fx.spark(W,1,1.1,0xbfeaff,{dir:V(0,6.5+Math.random()*1.5,0),k:1,g:10,d:1.25,w:.03,s:.06,dr:.35})}}
      else{const u=Math.min(1,t/.45);b.rotation.x=-u*u*Math.PI/2;b.position.y=u*.40;b.position.z=-u*.5;if(u>=1&&!o.land){o.land=true;o.onland&&o.onland(q)}if(t<3&&Math.random()<dt*14)fx.spark(W.set(q.x,.8,q.z),4,3,0x9fe8ff,{d:.3,w:.014})}
    }}}}
