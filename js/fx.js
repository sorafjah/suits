// 光のすじ・火花・輪。すべて「光る線」1種類で かく
import * as T from './three.js';
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),rn=(a,b)=>a+Math.random()*(b-a);
export function makeFx(scene,max=520){
  const g=new T.InstancedBufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));g.setIndex([0,1,2,0,2,3]);
  const a=new Float32Array(max*3),b=new Float32Array(max*3),c=new Float32Array(max*4),A=[['a',a,3],['b',b,3],['c',c,4]].map(([n,r,k])=>{const t=new T.InstancedBufferAttribute(r,k);t.setUsage(T.DynamicDrawUsage);g.setAttribute(n,t);return t});
  const m=new T.Mesh(g,new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,
    vertexShader:'attribute vec3 a,b;attribute vec4 c;varying vec2 vU;varying float vL;varying vec3 vC;void main(){vec4 p=viewMatrix*vec4(a,1.),q=viewMatrix*vec4(b,1.);float w=c.w;vec2 d=q.xy/max(.1,-q.z)-p.xy/max(.1,-p.z);float l=length(d);d=l>1e-5?d/l:vec2(0.,1.);vec2 n=vec2(-d.y,d.x);vec4 o=position.y>0.?q:p;o.xy+=(d*position.y+n*position.x)*w;vL=length(q.xyz-p.xyz)/w;vU=position.xy;vC=c.rgb;gl_Position=projectionMatrix*o;}',
    fragmentShader:'varying vec2 vU;varying float vL;varying vec3 vC;void main(){float y=(vU.y*.5+.5)*(vL+2.)-1.;vec2 p=vec2(vU.x,y<0.?y:max(0.,y-vL));float d=dot(p,p);if(d>1.)discard;float k=1.-d;float t=clamp(y/(vL+.001),0.,1.);k*=mix(1.,.25+.75*t,min(1.,vL*.2));gl_FragColor=vec4(vC*k*k+vec3(dot(vC,vec3(.33)))*pow(k,9.)*.9,1.);}'}));
  m.frustumCulled=false;m.renderOrder=5;scene.add(m);
  let L=[];const F={mesh:m,rings:[],n:0};const add=o=>{if(L.length<max-40)L.push({t:0,...o});return o};
  // 炎 → けむり（もくもく）
  const PN=70,pg=new T.InstancedBufferGeometry();pg.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));pg.setIndex([0,1,2,0,2,3]);const pa=new Float32Array(PN*4),pb=new Float32Array(PN*4),PA=[['a',pa],['b',pb]].map(([n,r])=>{const t=new T.InstancedBufferAttribute(r,4);t.setUsage(T.DynamicDrawUsage);pg.setAttribute(n,t);return t});
  const pm=new T.Mesh(pg,new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,
    vertexShader:'attribute vec4 a,b;varying vec2 v;varying vec4 q;void main(){vec4 p=viewMatrix*vec4(a.xyz,1.);float c=cos(b.y),s=sin(b.y);p.xy+=mat2(c,s,-s,c)*position.xy*a.w;p.z+=a.w*.35;v=position.xy;q=b;gl_Position=projectionMatrix*p;}',
    fragmentShader:`varying vec2 v;varying vec4 q;float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
    void main(){float u=q.x,d=length(v);vec2 p=v*1.9+q.z*17.;float m=n(p)*.5+n(p*2.1+u*1.5)*.3+n(p*4.3)*.2;float e=1.-d-.0+(m-.5)*.85-u*.32;float al=smoothstep(.0,.38,e)*smoothstep(1.,.72,d);if(al<.004)discard;
      float heat=clamp((1.-u*2.3)*1.15+(m-.5)*1.1+e*.35,0.,1.)*q.w;vec3 fire=mix(vec3(.55,.05,.0),vec3(1.7,.62,.10),smoothstep(.15,.6,heat));fire=mix(fire,vec3(3.,2.3,1.2),smoothstep(.62,1.,heat));
      vec3 sm=mix(vec3(.030,.036,.040),vec3(.10,.125,.135),smoothstep(.2,.8,m+v.y*.3));float k=smoothstep(.02,.35,heat);float a=al*(1.-smoothstep(.55,1.,u))*mix(.72,.92,k);gl_FragColor=vec4(mix(sm,fire,k)*a,a);}`}));pm.frustumCulled=false;pm.renderOrder=4;scene.add(pm);F.pmesh=pm;
  let PL=[];F.puff=(x,y,z,s,d,o={})=>{if(PL.length<PN)PL.push({x,y,z,s,d,t:-(o.dl||0),vx:o.vx||0,vy:o.vy??1.1,vz:o.vz||0,f:o.f??1,a:rn(0,6.28),w:rn(-.7,.7),r:Math.random()})};
  // 大爆発
  F.boom=(x,y,z,s=1,wz=0)=>{for(let i=0;i<9;i++){const a=i*2.4,q=rn(.2,1)*s;F.puff(x+Math.sin(a)*q*.8,y+rn(0,.8)*s,z+Math.cos(a)*q*.9,rn(.75,1.25)*s,rn(.75,1.35),{vx:Math.sin(a)*rn(.6,2.4)*s,vz:Math.cos(a)*rn(.6,2.4)*s+wz*.4,vy:rn(.8,2.6),dl:i*.018})}for(let i=0;i<4;i++)F.puff(x+rn(-.4,.4)*s,y+.8*s,z+rn(-.4,.4)*s,rn(1.1,1.6)*s,rn(1.8,2.6),{vy:rn(1.2,2.1),vz:wz,f:.55,dl:.12+i*.1})};
  // 輪
  const rm=()=>new T.ShaderMaterial({transparent:true,depthWrite:false,side:2,blending:T.AdditiveBlending,uniforms:{c:{value:new T.Color()},u:{value:0},k:{value:0}},vertexShader:'varying vec2 v;void main(){v=uv-.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec2 v;uniform vec3 c;uniform float u,k;void main(){float d=length(v)*2.;float w=mix(.03,.28,k)*(1.-u*.7);float r=smoothstep(w,0.,abs(d-.92+w*.5))*smoothstep(1.,.97,d);gl_FragColor=vec4(c*r*(1.-u)*(1.-u),1.);}'});
  for(let i=0;i<14;i++){const r=new T.Mesh(new T.PlaneGeometry(1,1),rm());r.visible=false;r.renderOrder=4;scene.add(r);F.rings.push(r)}
  F.ring=(x,y,z,s0,s1,d,col,o={})=>{const r=F.rings.find(r=>!r.visible)||F.rings[0];r.visible=true;r.position.set(x,y,z);r.rotation.set(o.up?0:-Math.PI/2,o.up?o.ry||0:0,0);if(o.cam)r.quaternion.copy(o.cam.quaternion);r.userData={t:0,d,s0,s1,rt:o.real};r.material.uniforms.c.value.set(col).multiplyScalar(o.k||1.6);r.material.uniforms.k.value=o.w||0;return r};
  // 床からの赤い光（敵の出現）
  F.spark=(p,n,sp,col,o={})=>{for(let i=0;i<n;i++){const u=rn(-1,1),h=rn(0,6.28),s=Math.sqrt(1-u*u),v=V(Math.cos(h)*s,u,Math.sin(h)*s).multiplyScalar(sp*rn(.3,1));if(o.dir)v.addScaledVector(o.dir,sp*(o.k??1));add({p:V().copy(p),v,g:o.g??9,d:rn(.5,1)*(o.d||.4),c:col,w:(o.w||.018)*rn(.6,1.3),s:o.s||.035,dr:o.dr??2.2,rt:o.rt})}};
  F.beam=(p,q,d,col,w,o={})=>add({p:V().copy(p),q:V().copy(q),d,c:col,w,beam:true,...o});
  F.glow=(p,d,col,w,o={})=>add({p:V().copy(p),v:V(),g:0,d,c:col,w,s:0,dr:0,...o});
  F.dust=(p,n,col,h=1.6,r=.5)=>{for(let i=0;i<n;i++){const a=rn(0,6.28),q=Math.sqrt(Math.random())*r;add({p:V(p.x+Math.cos(a)*q,p.y+rn(0,h),p.z+Math.sin(a)*q),v:V(rn(-.7,.7),rn(.4,2.4),rn(-.7,.7)),g:-1.2,d:rn(.5,1.5),c:col,w:rn(.012,.036),s:.02,dr:1.4,dl:rn(0,.35)})}};
  F.star=(p,s,d,col,o={})=>{const R=s;for(const[x,y]of[[1,0],[0,1]])add({star:true,p:V().copy(p),x:x*R*1.7,y:y*R,d,c:col,w:.022*(o.w||1),...o});F.glow(p,d*.8,col,s*.28,o)};
  F.frame=[]; // 毎こま つける線：[a,b,色,太さ]
  const col=new T.Color(),t1=V(),t2=V(),right=V(),up=V();
  F.update=(dt,real,cam)=>{let n=0;right.setFromMatrixColumn(cam.matrixWorld,0);up.setFromMatrixColumn(cam.matrixWorld,1);
    const put=(p,q,c0,k,w)=>{if(n>=max)return;a[n*3]=p.x;a[n*3+1]=p.y;a[n*3+2]=p.z;b[n*3]=q.x;b[n*3+1]=q.y;b[n*3+2]=q.z;col.set(c0);c[n*4]=col.r*k;c[n*4+1]=col.g*k;c[n*4+2]=col.b*k;c[n*4+3]=w;n++};
    L=L.filter(o=>{const h=o.rt?real:dt;if(o.dl>0){o.dl-=h;return true}o.t+=h;if(o.t>=o.d)return false;const u=o.t/o.d,k=(1-u)*(o.k||2.6);
      if(o.star){t1.copy(o.p).addScaledVector(right,o.x*(1-u*.5)).addScaledVector(up,o.y*(1-u*.5));t2.copy(o.p).addScaledVector(right,-o.x*(1-u*.5)).addScaledVector(up,-o.y*(1-u*.5));put(o.p,t1,o.c,k*1.3,o.w*(1-u));put(o.p,t2,o.c,k*1.3,o.w*(1-u))}
      else if(o.beam){if(o.fly){t1.lerpVectors(o.p,o.q,Math.max(0,u*1.5-.5));t2.lerpVectors(o.p,o.q,Math.min(1,u*1.5));put(t1,t2,o.c,o.k||3,o.w)}else put(o.p,o.q,o.c,k,o.w*(1-u*.6))}
      else{o.v.y-=o.g*h;o.v.multiplyScalar(Math.exp(-o.dr*h));o.p.addScaledVector(o.v,h);if(o.p.y<.02&&o.g>0){o.p.y=.02;o.v.y*=-.35}t1.copy(o.p).addScaledVector(o.v,-o.s);put(t1,o.p,o.c,k,o.w*(1-u*.5))}return true});
    for(const f of F.frame)put(f[0],f[1],f[2],f[4]||2.4,f[3]);F.frame.length=0;
    g.instanceCount=n;F.n=n;for(const t of A){t.clearUpdateRanges();t.addUpdateRange(0,n*t.itemSize);t.needsUpdate=true}
    {let m=0;PL=PL.filter(o=>{o.t+=dt;if(o.t>=o.d)return false;if(o.t<0)return true;const u=o.t/o.d,g=Math.exp(-2.2*dt);o.vx*=g;o.vz*=g;o.x+=o.vx*dt;o.y+=o.vy*dt;o.z+=o.vz*dt;const i=m*4;pa[i]=o.x;pa[i+1]=o.y;pa[i+2]=o.z;pa[i+3]=o.s*(.45+1.0*(1-Math.pow(1-u,2.6)));pb[i]=u;pb[i+1]=o.a+o.w*o.t;pb[i+2]=o.r;pb[i+3]=o.f;m++;return true});pg.instanceCount=m;pm.visible=m>0;for(const t of PA)t.needsUpdate=true}
    for(const r of F.rings)if(r.visible){const q=r.userData;q.t+=q.rt?real:dt;const u=q.t/q.d;if(u>=1){r.visible=false;continue}const e=q.src?u:1-Math.pow(1-u,2.4),s=q.s0+(q.s1-q.s0)*e;r.scale.setScalar(s*2);r.material.uniforms.u.value=q.src?.22-.2*u:u}};
  F.clear=()=>{L=[];PL=[];F.rings.forEach(r=>r.visible=false)};
  // けり・つめの 軌跡
  const arcs=[];const am=()=>new T.ShaderMaterial({transparent:true,depthWrite:false,side:2,blending:T.AdditiveBlending,uniforms:{c:{value:new T.Color()},u:{value:0}},vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec2 v;uniform vec3 c;uniform float u;void main(){float h=u*1.9;float a=smoothstep(h-1.,h-.05,v.x)*step(v.x,h);float e=(pow(v.y,7.)+.10*v.y)*smoothstep(1.,.93,v.y)*smoothstep(0.,.25,v.x);gl_FragColor=vec4(c*a*e*(1.-u),1.);}'});
  const arcGeo=(r0,r1,a0,a1)=>{const N=28,p=[],u=[],ix=[];for(let i=0;i<=N;i++){const t=i/N,a=a0+(a1-a0)*t,q=Math.sin(Math.PI*t)*.5+.5;for(const[j,r]of[[0,r1-(r1-r0)*q],[1,r1]]){p.push(Math.sin(a)*r,0,Math.cos(a)*r);u.push(t,j)}if(i<N)ix.push(i*2,i*2+1,i*2+2,i*2+1,i*2+3,i*2+2)}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(u,2));g.setIndex(ix);return g};
  const AG=arcGeo(.45,1.0,-1.6,1.6);for(let i=0;i<5;i++){const q=new T.Mesh(AG,am());q.visible=false;q.frustumCulled=false;scene.add(q);arcs.push(q)}
  F.arc=(x,y,z,yaw,tilt,s,d,col,dir=1,roll=0)=>{const q=arcs.find(q=>!q.visible)||arcs[0];q.visible=true;q.position.set(x,y,z);q.rotation.set(tilt,yaw,roll,'YXZ');q.scale.set(s*dir,1,s);q.material.uniforms.c.value.set(col).multiplyScalar(2.2);q.userData={t:0,d}};
  const u0=F.update;F.update=(dt,real,cam)=>{u0(dt,real,cam);for(const q of arcs)if(q.visible){q.userData.t+=dt;const u=q.userData.t/q.userData.d;if(u>=1)q.visible=false;q.material.uniforms.u.value=u}};
  return F}
