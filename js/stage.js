// 雨の夜の街（すべてコードで作る）
import * as T from './three.js';
const V=(x,y,z)=>new T.Vector3(x,y,z);
export const PAL={fog:0x1c3038,sky:0x24424c,neon:0x7fe9ff,warm:0xffc98a};
let seed=11;const rnd=()=>{seed=(seed*16807)%2147483647;return seed/2147483647};
const cv=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return[c,c.getContext('2d')]};
const tex=(c,srgb=true,rep=false)=>{const t=new T.CanvasTexture(c);if(srgb)t.colorSpace=T.SRGBColorSpace;if(rep)t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4;return t};
export const fogU={uFogC:{value:new T.Color(PAL.fog)},uSun:{value:V(0,5,-44)}};
// 霧：街のおくの光のほうを見るほど 明るい
const FOG_V='varying vec3 vWp;',FOG_F=`varying vec3 vWp;uniform vec3 uFogC;uniform vec3 uSun;vec3 fogMix(vec3 c){vec3 d=vWp-cameraPosition;float L=length(d);d/=L;vec3 s=normalize(uSun-cameraPosition);float k=pow(max(dot(d,s),0.),9.);float f=1.-exp(-L*.030-max(0.,L-16.)*.018);vec3 fc=uFogC*(.55+k*2.2)*(1.-.35*smoothstep(4.,18.,vWp.y));return mix(c,fc,clamp(f,0.,1.));}`;
export function fogify(m){const o=m.onBeforeCompile;m.onBeforeCompile=(s,r)=>{o&&o.call(m,s,r);Object.assign(s.uniforms,fogU);
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\n'+FOG_V).replace('#include <project_vertex>','#include <project_vertex>\n#ifdef USE_INSTANCING\nvWp=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;\n#else\nvWp=(modelMatrix*vec4(transformed,1.)).xyz;\n#endif');
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\n'+FOG_F).replace('#include <tonemapping_fragment>','gl_FragColor.rgb=fogMix(gl_FragColor.rgb);\n#include <tonemapping_fragment>')};return m}
function merge(L){ // [geo, uv矩形?, 色]
  const p=[],n=[],u=[],c=[];for(const[g,r,col=[1,1,1]]of L){const q=g.index?g.toNonIndexed():g,P=q.attributes.position,N=q.attributes.normal,U=q.attributes.uv;for(let i=0;i<P.count;i++){p.push(P.getX(i),P.getY(i),P.getZ(i));n.push(N.getX(i),N.getY(i),N.getZ(i));let a=U.getX(i),b=U.getY(i);if(r){a=r[0]+a*(r[2]-r[0]);b=r[1]+b*(r[3]-r[1])}u.push(a,b);c.push(...col)}}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('normal',new T.Float32BufferAttribute(n,3));g.setAttribute('uv',new T.Float32BufferAttribute(u,2));g.setAttribute('color',new T.Float32BufferAttribute(c,3));return g}
const box=(w,h,d,x,y,z,ry=0)=>{const g=new T.BoxGeometry(w,h,d);if(ry)g.rotateY(ry);g.translate(x,y,z);return g},plane=(w,h,x,y,z,ry=0)=>{const g=new T.PlaneGeometry(w,h);g.rotateY(ry);g.translate(x,y,z);return g};
function signs(){
  const[c,x]=cv(1024,1024);x.fillStyle='#000';x.fillRect(0,0,1024,1024);x.textAlign='center';x.textBaseline='middle';const R=[];
  const draw=(X,Y,W,H,txt,col,o={})=>{x.save();x.translate(X,Y);x.beginPath();x.rect(0,0,W,H);x.clip();x.fillStyle=o.bg||'#04090b';x.fillRect(0,0,W,H);x.strokeStyle=col;x.fillStyle=col;x.shadowColor=col;x.lineWidth=5;
    const t=[...txt],vert=H>W;const s=Math.min(vert?W*.62:H*.6,(vert?H*.86:W*.9)/t.length);x.font=`700 ${s}px "BIZ UDPGothic",sans-serif`;
    for(const b of[26,10,0]){x.shadowBlur=b;if(o.fr!==0)x.strokeRect(11,11,W-22,H-22);t.forEach((k,i)=>{const px=vert?W/2:W/2+(i-(t.length-1)/2)*s*1.02,py=vert?H/2+(i-(t.length-1)/2)*s*1.08:H/2+4;x.fillText(k,px,py)})}
    x.globalAlpha=.75;x.fillStyle='#fff';x.shadowBlur=0;t.forEach((k,i)=>{const px=vert?W/2:W/2+(i-(t.length-1)/2)*s*1.02,py=vert?H/2+(i-(t.length-1)/2)*s*1.08:H/2+4;x.font=`700 ${s*.98}px "BIZ UDPGothic",sans-serif`;x.globalAlpha=.55;x.fillText(k,px,py)});x.restore();R.push([X/1024,1-(Y+H)/1024,(X+W)/1024,1-Y/1024])};
  const N='#6fe4ff',W='#cfeef5',A='#ffb866';
  draw(0,0,128,512,'喫茶夜',N);draw(128,0,128,512,'月光ビル',W);draw(256,0,128,512,'麺処雨音',A);draw(384,0,128,512,'映画館',N);draw(512,0,128,512,'ホテル星',N);draw(640,0,128,512,'歯科',W);draw(768,0,128,512,'酒場三番',A);draw(896,0,128,512,'駐車場',N);
  draw(0,512,512,128,'BAR MOONLIGHT',N);draw(512,512,512,128,'シネマ銀河',W);draw(0,640,512,128,'24H OPEN',A);draw(512,640,512,128,'RECORDS',N);draw(0,768,512,256,'NIGHT CITY',N,{fr:0});
  // 自動はんばいき
  x.save();x.translate(512,768);const g=x.createLinearGradient(0,0,0,256);g.addColorStop(0,'#e9fbff');g.addColorStop(1,'#a8d4e0');x.fillStyle='#10181c';x.fillRect(0,0,160,256);x.fillStyle=g;x.fillRect(12,14,136,150);for(let r=0;r<3;r++)for(let i=0;i<7;i++){x.fillStyle=['#27515e','#c98c4a','#3a6a78','#d9e6ea','#1d3138'][(r*3+i*2)%5];x.fillRect(19+i*18,24+r*48,12,30);x.fillStyle='#fff';x.fillRect(19+i*18,58+r*48,12,4)}x.fillStyle='#5a7f8a';x.fillRect(20,182,120,22);x.fillStyle='#05080a';x.fillRect(20,214,120,28);x.restore();R.push([512/1024,0,672/1024,.25]);
  R[13]=R[13]||0;draw(672,768,352,128,'地下鉄 夜町駅','#ffb866');draw(672,896,352,128,'出口 1',W);
  return{t:tex(c),R}}
function facade(){
  const[c,x]=cv(512,512),[e,y]=cv(512,512);x.fillStyle='#3c4a50';x.fillRect(0,0,512,512);y.fillStyle='#000';y.fillRect(0,0,512,512);
  for(let i=0;i<4000;i++){x.fillStyle=`rgba(${rnd()<.5?0:120},${rnd()<.5?10:140},${rnd()<.5?14:150},.05)`;x.fillRect(rnd()*512,rnd()*512,2+rnd()*3,8+rnd()*40)}
  for(let r=0;r<4;r++)for(let i=0;i<4;i++){const X=i*128+20,Y=r*128+18;x.fillStyle='#1b2428';x.fillRect(X-5,Y-5,98,90);x.fillStyle='#0a1013';x.fillRect(X,Y,88,80);x.fillStyle='#56666c';x.fillRect(X-7,Y+85,102,6);x.fillStyle='#2a353a';x.fillRect(X+42,Y,4,80);x.fillRect(0,r*128+122,512,3);
    const k=rnd();if(k<.36){const w=k<.12,g=y.createLinearGradient(0,Y,0,Y+80);g.addColorStop(0,w?'#ffcf94':'#a9e6f4');g.addColorStop(1,w?'#7a5530':'#2f5c69');y.fillStyle=g;y.fillRect(X,Y,42,80);if(rnd()<.6)y.fillRect(X+46,Y,42,80);if(rnd()<.5){y.fillStyle='rgba(0,0,0,.72)';y.fillRect(X,Y,88,20+rnd()*40)}if(rnd()<.4){y.fillStyle='rgba(0,0,0,.9)';y.beginPath();y.arc(X+24,Y+44,8,0,7);y.fill();y.fillRect(X+12,Y+52,24,30)}}}
  return[tex(c,true,true),tex(e,true,true)]}
function shops(){const[c,x]=cv(1024,256),[e,y]=cv(1024,256);x.fillStyle='#29343a';x.fillRect(0,0,1024,256);y.fillStyle='#000';y.fillRect(0,0,1024,256);
  for(let i=0;i<1800;i++){x.fillStyle=`rgba(${rnd()<.5?0:120},${rnd()<.5?10:140},${rnd()<.5?14:150},.06)`;x.fillRect(rnd()*1024,rnd()*256,2+rnd()*3,6+rnd()*40)}
  for(let i=0;i<8;i++){const X=i*128,k=[0,1,2,1,0,3,1,2][i];x.fillStyle='#11181b';x.fillRect(X,0,128,26);x.fillRect(X,0,7,256);x.fillRect(X,236,128,20);
    if(k===0){for(let n=0;n<22;n++){x.fillStyle=n%2?'#202a2f':'#3b474d';x.fillRect(X+10,30+n*9.4,114,9.4)}x.fillStyle='#8fa1a6';for(let n=0;n<3;n++){x.save();x.translate(X+30+n*34,120+rnd()*40);x.rotate((rnd()-.5)*.2);x.globalAlpha=.55;x.fillRect(-12,-16,24,32);x.restore()}}
    if(k===1){const w=i===3,g=y.createLinearGradient(0,40,0,230);g.addColorStop(0,w?'#e8a964':'#9fdfee');g.addColorStop(1,w?'#5a3517':'#1f4550');y.fillStyle=g;y.fillRect(X+12,40,108,168);x.fillStyle='#0c1417';x.fillRect(X+10,38,112,172);y.fillStyle='#000';y.fillRect(X+64,40,4,168);y.fillRect(X+12,96,108,4);y.globalAlpha=.8;for(let n=0;n<5;n++){const a=X+18+n*20;y.fillRect(a,150-rnd()*26,13,58)}y.beginPath();y.arc(X+40,132,11,0,7);y.arc(X+92,138,11,0,7);y.fill();y.globalAlpha=1;x.fillStyle=w?'#4b3a2c':'#2c464e';x.beginPath();x.moveTo(X+4,30);x.lineTo(X+126,30);x.lineTo(X+126,48);for(let n=6;n>=0;n--)x.lineTo(X+4+n*20.3,n%2?46:58);x.fill()}
    if(k===2){x.fillStyle='#161e22';x.fillRect(X+28,46,72,192);x.fillStyle='#0b1012';x.fillRect(X+36,58,56,80);y.fillStyle='#35626d';y.fillRect(X+38,60,52,30);x.fillStyle='#7c8b90';x.fillRect(X+88,150,5,20);y.fillStyle='#bfefff';y.fillRect(X+48,30,32,9)}
    if(k===3){for(let n=0;n<13;n++)for(let m=0;m<5;m++){x.fillStyle=`rgb(${46+rnd()*14},${56+rnd()*14},${61+rnd()*14})`;x.fillRect(X+8+m*24+(n%2?-10:0),30+n*16,22,14)}x.fillStyle='#0f1518';x.fillRect(X+30,60,30,90);x.fillRect(X+72,70,30,24)}}
  return[tex(c,true,true),tex(e,true,true)]}
export function buildStage(scene,Q){
  const S={};const sg=S.signs=signs(),[fa,fe]=facade(),[sa,se_]=shops();
  const wall=fogify(new T.MeshStandardMaterial({map:fa,emissiveMap:fe,emissive:0xffffff,emissiveIntensity:1.5,roughness:.55,metalness:.0,vertexColors:true})),low=fogify(new T.MeshStandardMaterial({map:sa,emissiveMap:se_,emissive:0xffffff,emissiveIntensity:1.7,roughness:.42,vertexColors:true})),dark=fogify(new T.MeshStandardMaterial({color:0x1a2226,roughness:.45,metalness:.3,vertexColors:true}));
  const neon=new T.MeshBasicMaterial({map:sg.t,color:new T.Color(3.0,3.0,3.0)});fogify(neon);
  const HANG=S.hang=[],B=[],LO=[],DK=[],NE=[];const street=S.street=new T.Group(),station=S.station=new T.Group(),far=new T.Group();scene.add(street,station,far);station.visible=false;
  for(const s of[-1,1]){let z=16;while(z>-29){const w=6+rnd()*5,h=11+rnd()*13,dep=rnd()*.9,x=s*(5.35+dep*.6+4),fl=3.4;
      const g=new T.BoxGeometry(8,h,w);const u=g.attributes.uv,n=g.attributes.normal;for(let i=0;i<u.count;i++){const len=Math.abs(n.getX(i))>.5?w:8;u.setXY(i,u.getX(i)*Math.round(len/2.6)/4+Math.floor(z)*.25,u.getY(i)*Math.round(h/2.8)/4+.25)}g.translate(x,h/2+fl,z-w/2);const k=.75+rnd()*.4;B.push([g,null,[k,k,k]]);
      const lg=new T.PlaneGeometry(w,fl),o8=Math.floor(rnd()*8);const lu=lg.attributes.uv;for(let i=0;i<4;i++)lu.setX(i,lu.getX(i)*Math.round(w/2.6)/8+o8/8);lg.rotateY(-s*Math.PI/2);lg.translate(x-s*4.0,fl/2,z-w/2);LO.push([lg]);
      DK.push([box(1.0,.12,w-.3,x-s*4.35,fl-.1,z-w/2)]);DK.push([box(.35,.35,w,x-s*4.05,fl+h,z-w/2)]);
      if(rnd()<.92){const i=Math.floor(rnd()*8),H=3.4+rnd()*1.2,y=4.2+H/2+rnd()*1.6,X=x-s*4.7;HANG.push({st:0,x:X,y,z:z-w*.3,w:1.05,h:H+.12,g:[[plane(.95,H,0,0,.07,0),sg.R[i]]],d:[[box(1.05,H+.12,.1,0,0,0)],[box(.5,.07,.07,s*.6,H*.3,0)]]})}
      if(rnd()<.6){const i=8+(S.k=(S.k||0)+1)%4;HANG.push({st:0,x:x-s*4.12,y:fl-.62,z:z-w*.6,w:3.3,h:.9,g:[[plane(3.2,.8,-s*.05,0,0,-s*Math.PI/2),sg.R[i]]],d:[[box(.06,.9,3.3,0,0,0)]]})}
      if(rnd()<.55){const zz=z-w*.75;NE.push([plane(1.0,1.75,x-s*4.68,.98,zz,-s*Math.PI/2),sg.R[13]]);DK.push([box(.62,1.9,1.1,x-s*4.36,.95,zz)])}
      for(let i=0;i<3;i++)if(rnd()<.7)DK.push([box(.5,.55,.8,x-s*4.25,5+rnd()*8,z-rnd()*w)]);
      if(rnd()<.7)DK.push([box(.09,h,.09,x-s*4.1,fl+h/2,z-.4)]);z-=w}
    for(let z=9;z>-28;z-=11){const X=s*4.82;DK.push([new T.CylinderGeometry(.09,.13,8.4,8).translate(X,4.2,z)],[box(1.3,.09,.09,X,7.4,z)],[box(1.1,.08,.08,X,6.7,z)],[box(.42,.6,.42,X+s*.3,6.2,z)])}
    DK.push([box(1.1,.16,49,s*5.05,.08,-5),null,[.2,.2,.2]])}
  for(const[X,Z,r]of[[-4.95,-3.5,.1],[4.95,-11.0,-.2],[-4.95,-12.2,0],[4.95,3.2,.15]])DK.push([box(.7,.85,.5,X,.55,Z,r)],[box(.75,.1,.55,X,1.02,Z,r)],[box(.36,.36,.36,X+.05,.34,Z+.65,r+.5)]);
  // 地下鉄の入口：路地の おくの 明るい かいだん
  {const z=-28.6,D=[1,1.1,1.15];for(const s of[-1,1])DK.push([box(5,7.4,1.2,s*5.0,3.7,z),null,D],[box(.3,4.2,.5,s*2.5,2.1,z+.7)]);DK.push([box(5.4,3.0,1.2,0,5.9,z),null,D],[box(6.4,.22,1.9,0,4.35,z+.9)]);
    NE.push([plane(4.4,1.6,0,5.6,z+.66),sg.R[14]]);const[c,x]=cv(512,460);x.fillStyle='#1a140d';x.fillRect(0,0,512,460); // 下へ おりていく 明るい かいだん（奥ゆき つき）
    const P=(t,s)=>[256+s*(250-150*t),460-250*t],top=t=>150*t;for(const s of[-1,1]){const g=x.createLinearGradient(256+s*250,0,256+s*100,0);g.addColorStop(0,'#6b5334');g.addColorStop(1,'#ffe2ac');x.fillStyle=g;x.beginPath();x.moveTo(256+s*256,0);x.lineTo(...[256+s*100,top(1)]);x.lineTo(...P(1,s));x.lineTo(256+s*256,460);x.fill();x.strokeStyle='#2a1f12';x.lineWidth=7;x.beginPath();x.moveTo(256+s*248,300);x.lineTo(256+s*104,196);x.stroke()}
    {const g=x.createLinearGradient(0,0,0,150);g.addColorStop(0,'#4a3a24');g.addColorStop(1,'#ffdca0');x.fillStyle=g;x.beginPath();x.moveTo(0,0);x.lineTo(512,0);x.lineTo(356,150);x.lineTo(156,150);x.fill();for(let i=0;i<4;i++){const t=.2+i*.22;x.fillStyle='#fffbe8';x.fillRect(256-60*(1-t*.55),150*t-3,120*(1-t*.55),7-t*3)}}
    x.fillStyle='#fff3d6';x.fillRect(156,150,200,62);x.fillStyle='#c98a3c';x.fillRect(206,160,100,20);
    for(let i=0;i<12;i++){const a=1-Math.pow(1-i/12,1.0),b=(i+1)/12,A=Math.pow(a,.8),B=Math.pow(b,.8);const[x0,y0]=P(A,-1),[x1]=P(A,1),[x2,y2]=P(B,-1),[x3]=P(B,1),k=70+150*B;x.fillStyle=`rgb(${k*1.05},${k*.84},${k*.56})`;x.beginPath();x.moveTo(x0,y0);x.lineTo(x1,y0);x.lineTo(x3,y2);x.lineTo(x2,y2);x.fill();x.fillStyle='rgba(18,12,6,.6)';x.fillRect(x2,y2,x3-x2,Math.max(2,(y0-y2)*.32))}
    const m=new T.Mesh(new T.PlaneGeometry(4.8,4.3),fogify(new T.MeshBasicMaterial({map:tex(c),color:new T.Color(1.7,1.7,1.7)})));m.position.set(0,2.15,z+.2);street.add(m);S.gate=m}
  // 電線
  const wire=[];for(const s of[-1,1])for(let z=9;z>-22;z-=11)for(let k=0;k<3;k++){const x=s*4.82+(k-1)*.6,P=[];for(let i=0;i<=8;i++){const t=i/8;P.push(V(x,7.4-Math.sin(t*Math.PI)*.5,z-t*11))}wire.push([new T.TubeGeometry(new T.CatmullRomCurve3(P),8,.012,3)])}
  for(let z=-2;z>-25;z-=11){const P=[];for(let i=0;i<=8;i++){const t=i/8;P.push(V(-4.82+t*9.64,7.3-Math.sin(t*Math.PI)*.7,z+t*3))}wire.push([new T.TubeGeometry(new T.CatmullRomCurve3(P),8,.014,3)])}
  const add=(L,m,G)=>{const q=new T.Mesh(merge(L),m);q.matrixAutoUpdate=false;(G||street).add(q);return q};
  add(B,wall);add(LO,low);add(DK,dark);add(wire,dark);S.neon=add(NE,neon);
  // 街のおくの 大きな光（主人公を 影絵のように 浮かせる）
  const[gc,gx]=cv(256,256);const gg=gx.createRadialGradient(128,128,0,128,128,128);gg.addColorStop(0,'rgba(235,250,255,.85)');gg.addColorStop(.1,'rgba(200,240,250,.55)');gg.addColorStop(.25,'rgba(150,210,225,.28)');gg.addColorStop(.55,'rgba(90,170,190,.09)');gg.addColorStop(1,'rgba(0,0,0,0)');gx.fillStyle=gg;gx.fillRect(0,0,256,256);S.glow=tex(gc);
  const sun=new T.Mesh(new T.PlaneGeometry(46,40),new T.MeshBasicMaterial({map:S.glow,transparent:true,blending:T.AdditiveBlending,depthWrite:false,color:new T.Color(.62,.98,1.1)}));sun.position.set(0,6.5,-41);far.add(sun);S.sun=sun;
  const scr=new T.Mesh(new T.PlaneGeometry(9.6,4.8),neon.clone());scr.material.color.set(1.7,1.7,1.7);{const u=scr.geometry.attributes.uv,r=sg.R[12];for(let i=0;i<4;i++)u.setXY(i,r[0]+u.getX(i)*(r[2]-r[0]),r[1]+u.getY(i)*(r[3]-r[1]))}scr.position.set(0,10,-43);far.add(scr);
  const back=new T.Mesh(new T.PlaneGeometry(60,40),new T.MeshBasicMaterial({color:new T.Color(PAL.fog).multiplyScalar(1.5)}));back.position.set(0,18,-46);far.add(back);
  // 光
  // 地下鉄の ホーム
  {const D=[],N=[],TL=[],GL=[],tile=[2.6,2.7,2.7];const white=fogify(new T.MeshBasicMaterial({color:new T.Color(2.6,2.75,2.7)})),winM=(()=>{const[c,x]=cv(128,96);const g=x.createLinearGradient(0,0,0,96);g.addColorStop(0,'#fff6dd');g.addColorStop(.55,'#c9b288');g.addColorStop(1,'#5b4a32');x.fillStyle=g;x.fillRect(0,0,128,96);x.fillStyle='#3d6a5c';x.fillRect(0,70,128,26);x.fillStyle='#2b4c42';for(let i=0;i<5;i++)x.fillRect(i*26,66,2,30);x.strokeStyle='#5a5348';x.lineWidth=2;x.strokeRect(1,1,126,94);x.fillStyle='#70665a';x.fillRect(0,14,128,3);for(let i=0;i<6;i++){x.fillRect(10+i*21,16,1.5,12);x.beginPath();x.arc(11+i*21,32,4.5,0,7);x.stroke()}x.fillRect(62,0,3,96);return fogify(new T.MeshBasicMaterial({map:tex(c),color:new T.Color(1.15,1.12,1.0)}))})();
    D.push([box(17,.4,66,0,4.75,-14),null,[.55,.6,.62]]);for(let z=16;z>-46;z-=5){D.push([box(17,.3,.35,0,4.45,z),null,[.9,.95,1]]);for(const s of[-1,1]){D.push([box(.42,4.6,.42,s*4.12,2.3,z-2.5),null,tile],[box(.48,.9,.48,s*4.12,.45,z-2.5),null,[.5,.55,.6]]);TL.push([box(.16,.07,3.4,s*1.75,4.36,z-2.5)]);NE.length;HANG.push({st:1,x:s*4.12,y:2.35,z:z-2.26,w:.4,h:.95,g:[[plane(.36,.9,0,0,.04),sg.R[15]]],d:[[box(.42,.96,.05,0,0,0)]]})}}
    for(const s of[-1,1]){D.push([box(.3,1.15,66,s*4.52,-.6,-14),null,[.8,.8,.8]],[box(3.6,.1,66,s*6.2,-1.15,-14),null,[.35,.35,.35]],[box(.2,6,66,s*8.1,1.8,-14),null,[1.6,1.7,1.7]]);for(const q of[-.72,.72])D.push([box(.09,.12,66,s*6.2+q,-1.03,-14),null,[3,3,3]])}
    for(let z=8;z>-40;z-=11)N.push([plane(3.0,1.1,7.98,1.9,z,-Math.PI/2),sg.R[[8,10,11,9][((8-z)/11|0)%4]]]);for(const z of[-3.2,-12.4])HANG.push({st:1,x:0,y:3.72,z,w:2.7,h:1.05,g:[[plane(2.6,.95,0,0,.06),sg.R[14]]],d:[[box(2.7,1.05,.1,0,0,0)]]});
    const train=()=>{const g=new T.Group(),B=[],W=[];for(let k=0;k<3;k++){const z=-k*17;B.push([box(2.7,2.9,16.5,0,1.35,z),null,[3.4,3.6,3.7]],[box(2.74,.34,16.5,0,.75,z),null,[6,3.6,.8]],[box(2.4,.4,16,0,3.0,z),null,[1.5,1.6,1.7]]);for(let i=0;i<8;i++)for(const s of[-1,1])W.push([box(.04,.95,i%2?1.45:1.0,s*1.365,1.75,z-7.2+i*2.05)])}const fr=[];for(const s of[-1,1])fr.push([box(.34,.22,.05,s*.85,.65,8.28)]);add(B,dark,g);add(W,winM,g);add([[box(2.0,1.0,.05,0,1.85,8.27)],...fr],winM,g);for(const c of g.children)c.matrixAutoUpdate=true;station.add(g);return g};
    const t0=train();t0.position.set(-6.2,-.75,2);const t1=S.train=train();t1.position.set(6.2,-.75,90);
    add(D,dark,station);add(TL,white,station);add(N,neon,station)}
  // 走る貨物電車の上（トンネル → 夜の街）
  const ride=S.ride=new T.Group(),tun=S.tun=new T.Group(),out=S.out=new T.Group();ride.visible=tun.visible=out.visible=false;scene.add(ride,tun,out);
  {const D=[],L=[],W=[],lite=fogify(new T.MeshBasicMaterial({color:new T.Color(3.2,2.5,1.5)}));
    for(const s of[-1,1]){D.push([box(.14,.42,34,s*3.95,.21,-6),null,[2.0,2.1,2.2]],[box(.2,.07,34,s*3.95,.45,-6),null,[4.6,3.3,.7]],[box(.3,1.2,34,s*3.7,-.75,-6),null,[.8,.8,.8]]);for(let z=9;z>-22;z-=3.4)D.push([box(.24,.62,.2,s*4.0,.26,z),null,[1.4,1.5,1.6]])}
    // 前の機関車と 後ろのコンテナ
    D.push([box(5.6,3.3,8,0,1.3,-20),null,[1.7,1.9,2.1]],[box(5.7,.5,8.1,0,1.0,-20),null,[6,3.8,.8]],[box(4.6,.5,7.4,0,3.1,-20),null,[1.2,1.3,1.4]]);for(const s of[-1,1]){L.push([box(.5,.3,.06,s*2.0,2.55,-15.96)],[box(1.5,.9,.06,s*1.0,1.95,-15.97)])}D.push([box(6.6,.9,.3,0,.45,-15.6),null,[4.6,3.3,.7]]);
    add(D,dark,ride);add(L,lite,ride);
    // トンネル：10m ごとに くりかえす
    const E=[],G2=[];for(let k=0;k<8;k++){const z=22-k*10;E.push([box(.5,8,.7,-7.3,2.4,z),null,[1.6,1.7,1.8]],[box(.5,8,.7,7.3,2.4,z),null,[1.6,1.7,1.8]],[box(15,.6,.7,0,6.6,z),null,[1.6,1.7,1.8]]);for(const s of[-1,1]){G2.push([box(.12,.22,1.5,s*6.95,3.5,z-5)]);G2.push([box(.9,.10,.22,s*2.6,6.2,z-5)]);E.push([box(.16,.16,10,s*7.2,1.6,z-5),null,[2.4,2.4,2.4]],[box(.12,.12,10,s*7.2,1.2,z-5),null,[3.6,2.2,.6]])}}
    for(const s of[-1,1])E.push([box(.4,9,80,s*7.7,2.4,-13),null,[.9,.95,1]]);E.push([box(16,.4,80,0,7.0,-13),null,[.7,.75,.8]]);for(let k=0;k<54;k++)E.push([box(16,.14,.42,0,-1.5,22-k*1.4815),null,[1.1,1.0,.9]]);
    add(E,dark,tun);add(G2,lite,tun);
    // 外：高架の上、両がわを 夜のビルが ながれる（40m ごとに くりかえす）
    const Bq=[],P2=[];for(let c=0;c<3;c++){let rs=5;const rr=()=>{rs=(rs*16807)%2147483647;return rs/2147483647};for(const s of[-1,1]){let z=0;while(z<39){const w=Math.min(40-z,5+rr()*6),h=8+rr()*19,x=s*(14+rr()*9),g=new T.BoxGeometry(9,h,w-.8),u=g.attributes.uv,n=g.attributes.normal;for(let i=0;i<u.count;i++){const l=Math.abs(n.getX(i))>.5?w:9;u.setXY(i,u.getX(i)*Math.round(l/2.6)/4+Math.floor(rr()*4)*0+.25*((z|0)%4),u.getY(i)*Math.round(h/2.8)/4)}g.translate(x,h/2-7,28-c*40-z-w/2);const k=.8+rr()*.5;Bq.push([g,null,[k,k,k]]);if(rr()<.55){const i=8+(rr()*4|0);P2.push([plane(4.4,1.15,x-s*4.6,2.0+rr()*5,28-c*40-z-w/2,-s*Math.PI/2),sg.R[i]])}z+=w}
      const E2=[];for(let k=0;k<4;k++){E2.push([box(.14,6.4,.14,s*5.4,1.7,24-c*40-k*10),null,[1.5,1.6,1.7]])}Bq.push(...E2.map(([g,,c])=>[g,null,c]))}
      }const rail=[];for(let c=0;c<12;c++)rail.push([box(10.9,.12,.12,0,4.85,24-c*10),null,[1.4,1.5,1.6]]);for(const s of[-1,1])rail.push([box(.5,1.3,120,s*5.9,-1.3,-30),null,[1.0,1.1,1.2]]);for(let k=0;k<81;k++)rail.push([box(11.4,.14,.42,0,-1.6,26-k*1.4815),null,[1.1,1.0,.9]]);
    add(Bq,wall,out);add(rail,dark,out);add(P2,neon,out)}
  // 看板を ひとつずつ 置く
  for(const h of HANG){const g=new T.Group();add(h.d,dark,g);add(h.g,neon,g);for(const c of g.children)c.matrixAutoUpdate=true;g.position.set(h.x,h.y,h.z);(h.st?station:street).add(g);h.o=g;h.ok=true;delete h.g;delete h.d}
  S.repair=()=>{for(const h of HANG){h.ok=true;h.t=0;h.o.visible=true;h.o.position.set(h.x,h.y,h.z);h.o.rotation.set(0,0,0)}};
  // 爆風で 看板が おちる
  S.shake=(x,z,r,cb)=>{let n=0;for(const h of HANG)if(h.ok&&h.st===S.st&&Math.hypot(h.x-x,h.z-z)<r+(h.y>4?-.6:.8)){h.ok=false;h.t=-Math.random()*.25;h.vy=0;h.rv=(Math.random()-.5)*5;h.cb=cb;n++}return n};
  S.fallT=(dt,floor=.1)=>{for(const h of HANG)if(!h.ok&&h.o.visible){h.t+=dt;if(h.t<0){h.o.rotation.z=Math.sin(h.t*60)*.05;continue}h.vy-=11*dt;h.o.position.y+=h.vy*dt;h.o.position.x-=Math.sign(h.x)*dt*1.1;h.o.rotation.z+=h.rv*dt*.35;h.o.rotation.x+=h.rv*dt*.3;if(h.o.position.y<h.h*.35){h.o.visible=false;h.cb&&h.cb(h,h.o.position)}}};
  const hemi=new T.HemisphereLight(0x9fd0de,0x16242a,.85);scene.add(hemi);
  const rim=new T.DirectionalLight(0xbdf0ff,5.2);rim.position.set(-3,6,-9);scene.add(rim,rim.target);const key=new T.DirectionalLight(0xd9ecf2,1.35);key.position.set(5,5,7);scene.add(key,key.target);
  S.flash=new T.PointLight(0xffe2b8,0,9,1.6);scene.add(S.flash);S.red=new T.PointLight(0xff2a12,0,9,1.7);scene.add(S.red);
  // 映りこみ（環境）
  S.env=r=>{const es=new T.Scene();es.background=new T.Color(0x0b1418);const q=(x,y,z,w,h,c,k)=>{const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({color:new T.Color(c).multiplyScalar(k),side:2}));m.position.set(x,y,z);m.lookAt(0,0,0);es.add(m)};
    q(0,3,-8,9,5,0xc8f2ff,5);q(-6,3,1,.9,5,PAL.neon,7);q(6,3.5,-2,.9,5,PAL.neon,6);q(6,1,3,1.4,2.4,0xe9fbff,4);q(-6,2,-5,2,1,PAL.warm,4);q(0,8,0,12,12,0x35525c,1.0);q(2,2.5,8,5,1.2,0x9cc6d2,1.6);
    const p=new T.PMREMGenerator(r),t=p.fromScene(es,.015).texture;p.dispose();scene.environment=t;scene.environmentIntensity=.9};
  // ---- ぬれた地面 ----
  const[nc,nx]=cv(256,256);{const id=nx.createImageData(256,256);const N=(f,s)=>{const g=[];let r=s;for(let i=0;i<f*f;i++){r=(r*16807)%2147483647;g.push(r/2147483647)}return(x,y)=>{x=x/256*f;y=y/256*f;const i=Math.floor(x),j=Math.floor(y);let a=x-i,b=y-j;a=a*a*(3-2*a);b=b*b*(3-2*b);const q=(m,n)=>g[(m%f)+(n%f)*f];return (q(i,j)*(1-a)+q(i+1,j)*a)*(1-b)+(q(i,j+1)*(1-a)+q(i+1,j+1)*a)*b}};const a=N(5,7),b=N(11,9),c=N(27,3),d=N(128,5),e=N(64,77);
    for(let y=0;y<256;y++)for(let x=0;x<256;x++){const k=(y*256+x)*4;id.data[k]=255*(a(x,y)*.55+b(x,y)*.3+c(x,y)*.15);id.data[k+1]=255*(d(x,y)*.6+e(x,y)*.4);id.data[k+2]=255*c(x,y);id.data[k+3]=255}nx.putImageData(id,0,0)}
  const nt=tex(nc,false,true);nt.minFilter=T.LinearMipmapLinearFilter;
  const rt=new T.WebGLRenderTarget(16,16,{type:T.HalfFloatType,samples:0});
  const G=S.ground=new T.Mesh(new T.PlaneGeometry(40,72,1,1).rotateX(-Math.PI/2),new T.ShaderMaterial({uniforms:{...fogU,tN:{value:nt},tR:{value:rt.texture},uM:{value:new T.Matrix4()},uT:{value:0},uRef:{value:1},uMd:{value:0},uFl:{value:V(0,0,0)},uFlC:{value:new T.Color(0)},uRd:{value:V(0,0,0)},uRdC:{value:new T.Color(0)},uSh:{value:Array.from({length:8},()=>new T.Vector3(0,99,0))}},
    vertexShader:FOG_V+'uniform mat4 uM;varying vec4 vR;void main(){vec4 w=modelMatrix*vec4(position,1.);vWp=w.xyz;vR=uM*w;gl_Position=projectionMatrix*viewMatrix*w;}',
    fragmentShader:FOG_F+`uniform sampler2D tN,tR;varying vec4 vR;uniform float uT,uRef,uMd;uniform vec3 uFl,uFlC,uRd,uRdC,uSh[8];
    vec2 rip(vec2 p,float s){vec2 g=floor(p*s),f=fract(p*s)-.5;float h=fract(sin(dot(g,vec2(127.1,311.7)))*43758.5),h2=fract(h*57.3);float t=fract(uT*1.1+h);vec2 o=f-(vec2(h2,fract(h*91.7))-.5)*.5;float d=length(o),r=t*.42;float w=sin((d-r)*52.)*smoothstep(.07,.0,abs(d-r))*(1.-t)*smoothstep(.0,.06,t);return o/(d+.001)*w;}
    void main(){vec2 p=vWp.xz;vec3 n0=texture2D(tN,p*.055).rgb,n1=texture2D(tN,p*.31+.3).rgb,n2=texture2D(tN,p*1.7).rgb;if(uMd>.5&&(abs(p.x)>4.4||uMd>1.5&&(abs(p.x)>4.02||p.y<-16.||p.y>11.)))discard;float road=1.-smoothstep(4.45,4.55,abs(p.x));
      float pud=smoothstep(.44,.60,n0.r+n1.r*.18-.04);float wet=mix(.42,1.,pud);
      vec2 rr=(rip(p,1.7)+rip(p+3.7,2.6)*.7)*exp(-length(vWp-cameraPosition)*.06)*max(0.,1.-uMd);
      vec2 nn=(n2.gb-.5)*(1.-pud)*.075+(n1.rg-.5)*.012+rr*.022;
      vec3 V_=normalize(cameraPosition-vWp);float fr=.09+.91*pow(1.-V_.y,3.2);
      vec2 uv=vR.xy/vR.w;vec3 R=vec3(0.);float sp=mix(.055,.010,pud);
      R+=texture2D(tR,uv+nn).rgb*.28;R+=texture2D(tR,uv+nn+vec2(0.,sp*.5)).rgb*.22;R+=texture2D(tR,uv+nn-vec2(0.,sp*.5)).rgb*.22;R+=texture2D(tR,uv+nn*1.3+vec2(0.,sp*1.2)).rgb*.14;R+=texture2D(tR,uv+nn*1.3-vec2(0.,sp*1.2)).rgb*.14;
      vec3 base=vec3(.020,.028,.032)*(.55+n2.g*.9)*mix(1.,.45,pud);
      float ln=0.;ln=max(ln,smoothstep(.09,.07,abs(abs(p.x)-4.1)));float cz=smoothstep(.02,.0,abs(p.y-1.2)-1.7)*step(.5,fract(p.x/1.35+.25))*step(abs(p.x),3.75);ln=max(ln,cz);ln*=smoothstep(.22,.55,n1.r*.6+n2.g*.5)*road;
      base+=vec3(.16,.19,.20)*ln*.55;
      if(uMd>1.5){vec2 q=vec2(p.x+p.y,p.x-p.y)*2.6;vec2 c=fract(q)-.5;float ch=mod(floor(q.x)+floor(q.y),2.);float a=ch>.5?length(c*vec2(1.,3.2)):length(c*vec2(3.2,1.));float dm=smoothstep(.42,.30,a);vec2 s=abs(fract(p/vec2(2.01,3.4))-.5);float se=smoothstep(.485,.497,max(s.x,s.y));base=vec3(.050,.058,.064)*(.6+.8*n2.g)*(1.+dm*1.3)*(1.-se*.7);float hz=smoothstep(3.42,3.46,abs(p.x))*step(abs(p.x),3.9);base=mix(base,mix(vec3(.02),vec3(.42,.27,.03),step(.5,fract((p.y+p.x)*1.1))),hz*.9);nn+=(c)*dm*.02;wet=.55;}
      else if(uMd>.5){vec2 t=abs(fract(p/.62)-.5);float g=smoothstep(.488,.497,max(t.x,t.y));base=vec3(.085,.092,.095)*(.8+.3*n2.g)*(1.-g*.6);float y=smoothstep(.17,.15,abs(abs(p.x)-3.72));vec2 b=fract(p/.085)-.5;base=mix(base,vec3(.50,.31,.03)*(.55+.6*smoothstep(.3,.2,length(b))),y);wet=.62;}
      float sh=1.;for(int i=0;i<8;i++){vec2 d=p-uSh[i].xz;sh*=1.-.72*exp(-dot(d,d)*mix(4.2,1.6,clamp(uSh[i].y,0.,1.)))*step(uSh[i].y,9.);}
      vec3 col=base*sh*(1.4+2.2*exp(-abs(p.x)*.22));
      col+=uFlC*(base*22.+.03)/(1.+dot(uFl-vWp,uFl-vWp)*1.1);col+=uRdC*(base*22.+.03)/(1.+dot(uRd-vWp,uRd-vWp)*1.2);
      col=mix(col,R*mix(sh,1.,.45),clamp(fr*wet*uRef,0.,1.));col+=vec3(.5,.8,.9)*max(0.,dot(rr,vec2(.3,-.9)))*.10;
      gl_FragColor=vec4(fogMix(col),1.);}`}));G.position.z=-16;scene.add(G);S.rt=rt;
  const vc=new T.PerspectiveCamera(),tm=V(0,0,0);
  S.reflect=(r,cam,look)=>{const vis=(S.hide||[]).map(o=>o.visible);vc.position.set(cam.position.x,-cam.position.y,cam.position.z);vc.up.set(0,1,0);vc.lookAt(tm.set(look.x,-look.y,look.z));vc.projectionMatrix.copy(cam.projectionMatrix);vc.projectionMatrixInverse.copy(cam.projectionMatrixInverse);vc.updateMatrixWorld();vc.matrixWorldInverse.copy(vc.matrixWorld).invert();
    G.material.uniforms.uM.value.set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1).multiply(vc.projectionMatrix).multiply(vc.matrixWorldInverse);G.visible=false;const h=S.hide||[];h.forEach(o=>o.visible=false);r.setRenderTarget(rt);r.clear();r.render(scene,vc);G.visible=true;h.forEach((o,i)=>o.visible=vis[i])};
  // ---- 雨：ゆっくりのときは つぶになって 宙にうく ----
  const n=Q.rain,ig=new T.InstancedBufferGeometry();ig.setAttribute('position',new T.Float32BufferAttribute([-1,0,0,1,0,0,1,1,0,-1,1,0],3));ig.setIndex([0,1,2,0,2,3]);const sd=new Float32Array(n*3);for(let i=0;i<n*3;i++)sd[i]=rnd();ig.setAttribute('s',new T.InstancedBufferAttribute(sd,3));ig.instanceCount=n;
  S.rain=new T.Mesh(ig,new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{uP:{value:0},uL:{value:1},uC:{value:V(0,0,0)}},
    vertexShader:'attribute vec3 s;uniform float uP,uL;uniform vec3 uC;varying float vA;varying vec2 vU;void main(){vec3 B=vec3(15.,8.,17.);vec3 q=vec3(s.x*B.x,mod(s.y*B.y-uP*(1.+s.z*.35),B.y),s.z*B.z);q.xz=mod(q.xz-uC.xz,B.xz)-B.xz*.5+uC.xz;q.z-=5.5;vec4 v=viewMatrix*vec4(q,1.);float L=mix(.022,.62,uL);float w=mix(.0085,.0042,uL)*(1.+max(0.,-v.z-5.)*.10);v.y+=position.y*L;v.x+=position.x*w+position.y*L*.05;vU=vec2(position.x,position.y);vA=smoothstep(1.2,3.5,-v.z)*mix(1.,.34,uL)*(.5+s.x*.5);gl_Position=projectionMatrix*v;}',
    fragmentShader:'varying float vA;varying vec2 vU;void main(){float e=(1.-vU.x*vU.x)*smoothstep(0.,.25,vU.y)*smoothstep(1.,.6,vU.y);gl_FragColor=vec4(vec3(.62,.86,.95)*max(e,0.)*max(vA,0.)*.62,1.);}'}));S.rain.frustumCulled=false;scene.add(S.rain);
  // 湯気
  const st=[];for(let i=0;i<7;i++){const m=new T.Sprite(new T.SpriteMaterial({map:S.glow,color:0x2f4c55,transparent:true,opacity:.16,depthWrite:false,blending:T.AdditiveBlending}));m.userData={x:[-4.4,4.5,-4.5,4.4,-2,3,0][i],z:[-4,-9,-16,-1,-24,-20,-27][i],o:rnd()*9};scene.add(m);st.push(m)}
  S.hide=[S.rain,...st];let tt=0;
  // 場所の切りかえ：st 0=路地 1=ホーム 2=電車の上（out=トンネルを出たあと）
  S.st=0;S.tr=9;S.wind=0;let sp=0,off=0,shift=1;
  S.setStage=(n,o=false)=>{S.st=n;S.isOut=o;street.visible=n===0;station.visible=n===1;ride.visible=n===2;tun.visible=n===2&&!o;out.visible=n===2&&o;scr.visible=n===0;const rainy=n===0||o;S.rain.visible=rainy;for(const m of st)m.visible=n===0;S.wind=n===2?7:0;sp=n===2?26:0;G.material.uniforms.uMd.value=n;
    fogU.uFogC.value.set([PAL.fog,0x2a3638,0x1a2224][n]);if(o)fogU.uFogC.value.set(0x1b2e3a);sun.material.color.setRGB(...(n===1?[.75,.80,.72]:n===2&&!o?[.95,.80,.55]:[.62,.98,1.1]));sun.scale.setScalar(n===2&&!o?.55:1);hemi.intensity=[.85,1.5,1.25][n];hemi.color.set([0x9fd0de,0xdce8e4,0xc9d3d6][n]);rim.color.set([0xbdf0ff,0xe6f4f2,o?0xbdf0ff:0xffdcae][n]);rim.intensity=[5.2,4.2,4.6][n];S.tr=4;S.train.position.z=90};
  S.update=(dt,wdt,world,cam,time)=>{far.position.z=Math.min(0,cam.position.z-10.6);fogU.uSun.value.z=far.position.z-44;
    if(sp){off+=wdt*sp;tun.position.z=off%10;out.position.z=off%40}
    if(S.st===1){S.tr-=wdt;const p=S.train.position;if(S.tr<=0){S.tr=15;p.z=-95;S.onTrain&&S.onTrain()}if(p.z<89)p.z+=wdt*34}G.material.uniforms.uT.value+=wdt;const u=S.rain.material.uniforms;u.uP.value=(u.uP.value+wdt*10.5)%8000;u.uL.value+=((world<.4?Math.max(0,(world-.05)*1.5):1)-u.uL.value)*(1-Math.exp(-9*dt));u.uC.value.set(cam.position.x,0,cam.position.z);tt+=wdt;
    for(const m of st){const q=(tt*.13+m.userData.o)%1;m.position.set(m.userData.x+q*.6,.3+q*3.4,m.userData.z);m.scale.setScalar(1.6+q*3.6);m.material.opacity=.42*Math.sin(q*Math.PI)}
    neon.color.setScalar(3+(Math.sin(time*31)*Math.sin(time*7.3)>.86?-1.1:0))};
  return S}
