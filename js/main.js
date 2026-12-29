import * as T from './three.js';
import {CFG,VERSION} from './cfg.js?v=2026-12-29e';
import {makeSim} from './sim.js?v=2026-12-29e';
import {loadBin,loadMaps,bodyMat,makeRig} from './rig.js?v=2026-12-29e';
import {makeHero,makeGun} from './hero.js?v=2026-12-29e';
import {makeAlien} from './alien.js?v=2026-12-29e';
import {buildStage} from './stage.js?v=2026-12-29e';
import {makeProps} from './props.js?v=2026-12-29e';
import {makeDebris} from './debris.js?v=2026-12-29e';
import {makePost} from './post.js?v=2026-12-29e';
import {makeFx} from './fx.js?v=2026-12-29e';
import * as au from './audio.js?v=2026-12-29e';
const $=i=>document.getElementById(i),V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),cl=(v,a,b)=>v<a?a:v>b?b:v,qs=new URLSearchParams(location.search);
const RED=0xff2a12,WARM=0xffd9a0,ICE=0xbdf3ff,GRN=0x2bff6e;
// ---- 画質（重いときは 自動で下げる） ----
const TIER=[{px:2.1e6,dpr:2,msaa:4,refl:.5,rain:900},{px:1.15e6,dpr:1.6,msaa:4,refl:.36,rain:700},{px:.62e6,dpr:1.25,msaa:0,refl:.28,rain:450}];
let tier=qs.has('q')?+qs.get('q'):0;const Q=TIER[tier];
const cv=$('c'),R=new T.WebGLRenderer({canvas:cv,antialias:false,powerPreference:'high-performance',alpha:false,stencil:false});R.toneMapping=T.NoToneMapping;R.info.autoReset=false;
const scene=new T.Scene(),cam=new T.PerspectiveCamera(CFG.cam.fov,1,.1,120);
const post=makePost(R,Q);const st=buildStage(scene,Q);st.env(R);const fx=makeFx(scene);st.hide.push(fx.mesh);
const [hm,tx,mot,car,ab,as_,ag,ak]=await Promise.all([loadBin('model/ojisan.bin?v='+VERSION),loadMaps('model/ojisan',VERSION),fetch('model/motion.json?v='+VERSION).then(r=>r.json()),loadBin('model/car.bin?v='+VERSION),...['ooki','chibi','utsu','oya'].map(n=>loadBin(`model/${n}.bin?v=${VERSION}`))]);
const hMat=bodyMat({rim:.07,spec:.1,std:{side:T.DoubleSide,roughness:1.2,envMapIntensity:.7,...tx}}),gMat=bodyMat({rim:.5}),hero=makeHero(makeRig(hm,hMat),{L:makeGun(gMat),R:makeGun(gMat)});scene.add(hero.root);hero.motions(mot);
const pool=[];for(const[kd,m,n]of[['s',as_,8],['g',ag,4],['b',ab,3],['r',ab,1],['u',ag,1],['k',ak,1]])for(let i=0;i<n;i++){const mt=bodyMat({emi:GRN,rim:.55});mt.envMapIntensity=2.2;const a=makeAlien(makeRig(m,mt));a.kd=kd;a.root.visible=false;scene.add(a.root);pool.push(a)}
st.hide.push(fx.pmesh);const deb=makeDebris(scene),props=makeProps(scene,st.signs,car,deb);deb.onhit=b=>{if(time-(deb.lt||0)>.07){deb.lt=time;au.se.junk(b.k)}};
const dress=(s,o)=>{st.setStage(s,o);st.repair();deb.limits(s===2?4.1:4.5,s===2,s===2?7:0);deb.dress(s);hero.windZ=s===2?9:0;au.se.amb(s)};
const fell=(h,p)=>{deb.burst(p.x,.3,p.z,9,[0x1a2226,0x7fd8e8,0x39474d],3.4,{s:.8});fx.spark(p,16,5,0x9fe8ff,{d:.4});au.se.clang();au.se.thud(false)};
let propL=null;st.onTrain=()=>mode==='play'&&!paused&&au.se.train();
let S=makeSim(1),lv=1,mode='how',paused=false,time=0,frames=0,manual=false,wt=0;S.phase='idle';
// ---- カメラ：向きは 変えない（酔わないように）。場面の切りかえだけ パッと変える ----
const C={pos:V(),look:V(),fov:38,sh:0,push:0,cut:true,kind:'play'},tp=V(),tl=V(),bl=V();let W=1,H=1;
function camera(dt,real){
  const p=S.p,c=CFG.cam;let k='play',f=c.fov;
  if(mode==='how'||mode==='intro')k='front';else if(S.phase==='win')k='front';else if(S.phase==='finish'&&S.finT<1.5)k='fin';
  const asp=W/H,far=asp<1.5?1+(1.5-asp)*.5:1;
  if(k==='play'){let ex=0,ez=0,n=0;for(const e of S.E)if(e.hp>0){ex+=e.x-p.x;ez+=e.z-p.z;n++}if(n){ex=cl(ex/n*.22,-1.1,1.1);ez=cl(ez/n*.14,-.9,.9)}
    const z=S.bt>0?.80:p.act==='special'?.88:1;C.push+=((z)-C.push)*(1-Math.exp(-(z<C.push?7:4)*real));const b=c.back*C.push*far;
    tl.set(p.x*.86+ex,c.look+p.y*.32,p.z-c.ahead*C.push+ez);tp.set(tl.x,tl.y+(c.up-c.look)*C.push*far*1.05,tl.z+c.ahead+b)}
  else if(k==='front'){const s=mode==='how'?1:S.phase==='win'?1-.16*Math.min(1,p.t/3.2):1;const ox=mode==='end'?.80*Math.min(1.25,asp/1.7):mode==='how'?0:.42;tl.set(p.x+ox,1.12,p.z);tp.set(p.x+(mode==='end'?ox:.1),.92+.1*s,p.z+(mode==='how'?4.6:3.5)*s*far);f=30}
  else{const e=p.fin||p,ax=e.x-p.x,az=e.z-p.z,al=Math.hypot(ax,az)||1;let px=-az/al,pz=ax/al;const sg=pz>.25?1:pz<-.25?-1:(p.x+e.x>0?-1:1)*Math.sign(px||1);px*=sg;pz*=sg;pz=Math.abs(pz)+.75;const pn=Math.hypot(px,pz);px/=pn;pz/=pn;tl.set((p.x+e.x)/2,1.15,(p.z+e.z)/2);const w=Math.hypot(p.x-e.x,p.z-e.z);const dd=3.1+w*.6;tp.set(cl(tl.x+px*dd,-3.7,3.7),.75,tl.z+pz*dd);f=38}
  if(k!==C.kind){C.kind=k;C.cut=true}
  const a=C.cut?1:1-Math.exp(-(k==='play'?6.5:9)*real);C.pos.lerp(tp,a);C.look.lerp(tl,a);C.fov+=(f-C.fov)*(C.cut?1:1-Math.exp(-6*real));C.cut=false;C.sh*=Math.exp(-9*real);
  cam.position.copy(C.pos);const q=C.sh*.055;if(C.sh>.02){cam.position.x+=Math.sin(time*83)*q;cam.position.y+=Math.sin(time*97+1)*q}
  bl.copy(C.look);cam.fov=C.fov;cam.lookAt(bl);cam.updateProjectionMatrix();cam.updateMatrixWorld()}
function fit(){const q=TIER[tier];W=innerWidth;H=cv.clientHeight||innerHeight;const d=Math.min(devicePixelRatio||1,q.dpr,Math.sqrt(q.px/(W*H)));R.setPixelRatio(1);const w=Math.max(2,W*d|0),h=Math.max(2,H*d|0);R.setSize(w,h,false);if(post.A.samples!==q.msaa){post.A.samples=q.msaa;post.A.dispose()}post.size(w,h);st.rt.setSize(w*q.refl|0,h*q.refl|0);st.rain.geometry.instanceCount=q.rain;cam.aspect=W/H;C.cut=true;
  const b=H>W*1.02&&(matchMedia('(pointer:coarse)').matches||W<700);rot=b;$('rot').hidden=!b}
let rot=false;
// ---- 操作 ----
const I={x:0,y:0},keys={};let sid=null,ox=0,oy=0;const pad=$('pad'),nub=$('nub');
const home=()=>{pad.style.left=pad.style.top=pad.style.bottom='';nub.style.transform='';I.x=I.y=0};
cv.addEventListener('pointerdown',e=>{if(mode!=='play'||sid!==null||e.clientX>innerWidth*.52)return;sid=e.pointerId;try{cv.setPointerCapture(sid)}catch{}const s=pad.offsetWidth;ox=cl(e.clientX,s/2+4,innerWidth);oy=cl(e.clientY,s/2,innerHeight-s/2-6);pad.style.left=ox-s/2+'px';pad.style.top=oy-s/2+'px';pad.style.bottom='auto';mv(e)});
function mv(e){let x=e.clientX-ox,y=e.clientY-oy;const r=pad.offsetWidth*.36,m=Math.hypot(x,y);if(m>r){x*=r/m;y*=r/m}nub.style.transform=`translate(${x}px,${y}px)`;const k=Math.min(1,m/r);if(k<.18){I.x=I.y=0;return}const g=Math.min(1,k*1.12);I.x=x/Math.hypot(x,y)*g;I.y=y/Math.hypot(x,y)*g}
cv.addEventListener('pointermove',e=>{if(e.pointerId===sid)mv(e)});for(const k of['pointerup','pointercancel','lostpointercapture'])cv.addEventListener(k,e=>{if(e.pointerId===sid){sid=null;home()}});
const held={F:0};
function press(k){au.unlock();if(mode!=='play'||paused)return;const i=S.input;if(k==='F'){i.fireP=true;held.F=1}if(k==='J')i.jumpP=true;if(k==='D')i.dodgeP=true;$('b'+k).classList.add('dn')}
function release(k){if(k==='F')held.F=0;$('b'+k).classList.remove('dn')}
for(const k of['F','J','D']){const b=$('b'+k);b.addEventListener('pointerdown',e=>{e.preventDefault();try{b.setPointerCapture(e.pointerId)}catch{}press(k)});for(const u of['pointerup','pointercancel','lostpointercapture'])b.addEventListener(u,()=>release(k))}
const KM={KeyZ:'F',KeyJ:'F',Enter:'F',Space:'J',KeyC:'J',KeyL:'J',KeyX:'D',KeyK:'D',ShiftLeft:'D',ShiftRight:'D'};
addEventListener('keydown',e=>{if(e.code==='Space'||e.code.startsWith('Arrow'))e.preventDefault();if(e.repeat)return;keys[e.code]=true;if(mode==='play'&&KM[e.code]){e.preventDefault();press(KM[e.code])}if(e.code==='Escape'&&mode==='play')openHow(true)});
addEventListener('keyup',e=>{keys[e.code]=false;if(KM[e.code])release(KM[e.code])});addEventListener('blur',()=>{for(const k in keys)keys[k]=false;held.F=0});
let tst=null;
function feed(){let x=I.x,y=I.y;const kx=(keys.ArrowRight||keys.KeyD?1:0)-(keys.ArrowLeft||keys.KeyA?1:0),ky=(keys.ArrowDown||keys.KeyS?1:0)-(keys.ArrowUp||keys.KeyW?1:0);if(kx||ky){const m=Math.hypot(kx,ky);x=kx/m;y=ky/m}const i=S.input;i.x=x;i.y=y;i.fire=!!held.F;if(tst){i.x=tst.x||0;i.y=tst.y||0;i.fire=!!tst.fire}}
document.addEventListener('gesturestart',e=>e.preventDefault());
document.addEventListener('touchmove',e=>{if(!(e.target.closest&&e.target.closest('.ov'))||e.touches.length>1)e.preventDefault()},{passive:false});
let lt=0;document.addEventListener('touchend',e=>{const n=Date.now();if(n-lt<300&&!e.target.closest('button,a'))e.preventDefault();lt=n},{passive:false});document.addEventListener('contextmenu',e=>e.preventDefault());
// ---- 演出 ----
const BN={r:'とっしんボス',u:'うちまくりボス',k:'おやだま'},SN=['<ruby>雨<rt>あめ</rt></ruby>の <ruby>路地<rt>ろじ</rt></ruby>','<ruby>地下鉄<rt>ちかてつ</rt></ruby>の ホーム','<ruby>走<rt>はし</rt></ruby>る <ruby>電車<rt>でんしゃ</rt></ruby>の <ruby>上<rt>うえ</rt></ruby>'],MEN='<ruby>面<rt>めん</rt></ruby>',AN=['<ruby>路地<rt>ろじ</rt></ruby>','<ruby>地下鉄<rt>ちかてつ</rt></ruby>の <ruby>入口<rt>いりぐち</rt></ruby>','ホーム'];const pop=(t,c='')=>{const p=$('pop');p.className='';void p.offsetWidth;p.innerHTML=t;p.className='pp '+c};let tipT=0,tips={};
const tip=(k,h,d=4)=>{if(tips[k])return;tips[k]=1;$('tip').innerHTML=h;$('tip').classList.add('on');tipT=d};
const v0=V(),v1=V(),v2=V();let flash=0,redL=0,hurtF=0,whiteF=0,bw=0,wob=0,lastTick=0;const fp=V(),rp=V();
const foeOf=e=>pool.find(a=>a.e===e);
const bpos=(b,o)=>o.lerpVectors(b.p0,v2.set(b.x,b.y,b.z),b.k);
function events(){
  for(const e of S.ev){const p=S.p;switch(e.k){
    case'spawn':{const a=pool.find(a=>!a.e&&a.kd===e.e.kd);if(a)a.bind(e.e);fx.dust(v0.set(e.e.x,0,e.e.z),14,GRN,1.2,.7);rp.set(e.e.x,.4,e.e.z);redL=4;redG=1;if(e.e.kd==='b')tip('big','<b>おおきい てき</b>は たまを はじく。<b class="kd">よけて</b> すきを つくろう',5);if(e.e.kd==='g')tip('gun','とおくから <b class="rd">うってくる てき</b>に ちゅうい！',4);if(e.e.boss){au.se.scream(true);C.sh=2}break}
    case'wave':au.se.rank(1);pop(e.boss?'<small>'+(S.stage+1)+MEN+'の ボス</small>'+BN[S.bossK]:'WAVE '+(e.n+1)+'<i>/'+e.of+'</i>','wave');if(e.boss){$('boss').firstElementChild.textContent=BN[S.bossK];if(S.stage===2){st.setStage(2,true);whiteF=1;C.sh=2;au.se.train()}if(S.bossK==='r')tip('rush','<b class="rd">とっしん</b>は <b class="kd">よこに よける</b>！',5)}break;
    case'shot':{const k=e.b.hand>0?'R':'L',m=hero.muzzle[k];hero.shot(k);fp.copy(m);flash=1;const b=e.b;
      if(e.slow){b.p0=V().copy(m);fx.star(m,.16,.14,WARM,{rt:true});au.se.hold(S.btN);bpos(b,v0);fx.ring(v0.x,v0.y,v0.z,.05,.32,.5,ICE,{cam,real:true,k:1.2})}
      else{v0.set(b.x,b.y,b.z);if(!b.e){v0.y=1.3}fx.beam(m,v0,.10,WARM,.021,{fly:true,k:3.6});fx.star(m,.2,.085,WARM);v1.set(Math.sin(p.yaw),0,Math.cos(p.yaw));fx.spark(m,3,3.2,WARM,{dir:v1,k:1.4,d:.12,w:.011});au.se.shot(e.air);
        v1.set(Math.cos(p.yaw)*(k==='L'?1:-1)*.8,1.1,-Math.sin(p.yaw)*(k==='L'?1:-1)*.8);fx.spark(m,1,2.2,0xffb050,{dir:v1,d:1.1,w:.012,s:.018,dr:.6,k:1})}break}
    case'hit':{if(!e.e)break;const q=e.e,h=1.15*q.sc**.8,kd=e.kind;v0.set(q.x,h*(q.boss?1:1)+(q.y||0)+(Math.random()-.5)*.35,q.z);v1.set(Math.sin(e.a),.25,Math.cos(e.a));const f=q.boss?.65:.38;v0.x-=v1.x*f;v0.z-=v1.z*f;
      if(kd==='gun'||kd==='air'||kd==='sp'){fx.spark(v0,kd==='sp'?7:5,4.5,GRN,{dir:v1,k:-.7,d:.3});fx.star(v0,.13,.09,0xffffff);au.se.hit(1)}
      else if(kd==='time'){fx.beam(v0.clone().addScaledVector(v1,-2.2),v0,.12,0xffffff,.03);fx.spark(v0,12,8,GRN,{dir:v1,k:.8,d:.55});fx.star(v0,.34,.15,0xffffff);au.se.tburst();C.sh=Math.max(C.sh,1.1);flash=.7;fp.copy(v0)}
      else if(kd==='blast'||kd==='bowl'){fx.spark(v0,8,6,GRN,{dir:v1,k:.8,d:.4});if(kd==='bowl'){fx.star(v0,.3,.14,0xffffff);au.se.melee(1)}}
      else{const n=+kd[1];fx.spark(v0,10+n*10,6+n*2,GRN,{dir:v1,k:.8,d:.45});fx.star(v0,.3+n*.16,.15,0xffffff,{rt:true});fx.ring(v0.x,v0.y,v0.z,.1,.8+n*.5,.26,0xffffff,{cam,real:true});au.se.melee(n);C.sh=1+n*.9;flash=.8;fp.copy(v0)}break}
    case'kill':{const q=e.e;v0.set(q.x,q.y+.2,q.z);deb.blast(q.x,q.z,q.boss?6:1.6,q.boss?9:3);fx.dust(v0,q.boss?90:34,GRN,1.8*q.sc,.45*q.sc);fx.ring(q.x,1,q.z,.3,1.7*q.sc,.3,0xffffff,{cam,k:1.2});rp.set(q.x,1,q.z);redL=6;redG=1;au.se.die(q.boss);if(e.last){whiteF=.55;C.sh=2.4;au.music.slow(true)}break}
    case'clang':{const q=e.e;v0.set(q.x-Math.sin(e.a)*.55*q.sc,1.25*q.sc**.8+(Math.random()-.5)*.4,q.z-Math.cos(e.a)*.55*q.sc);v1.set(-Math.sin(e.a),.6,-Math.cos(e.a));fx.spark(v0,6,5,0xffffff,{dir:v1,k:.9,d:.28,w:.013});fx.star(v0,.2,.1,ICE);fx.ring(v0.x,v0.y,v0.z,.05,.34,.16,ICE,{cam,k:1.4});au.se.clang();if(q.nG===5)tip('clang','かたい！　<b class="kd">よける</b>か <b>ばくはつ</b>で すきを つくろう',4);break}
    case'phit':{const q=e.q,o=q.type==='hyd'?.5:.8;v0.set(q.x+(Math.random()-.5)*q.hx,o,q.z+q.hz*.9);fx.spark(v0,6,5,WARM,{d:.3,g:7});fx.star(v0,.16,.09,0xffffff);au.se.hit(1.1);break}
    case'boom':{const q=e.q,w=q.type==='hyd';if(tipT>0&&$('tip').textContent.includes('ドカン'))tipT=.01;C.sh=Math.max(C.sh,1.4);v0.set(q.x,.7,q.z);if(w){au.se.water();fx.ring(q.x,.06,q.z,.3,q.c.r,.4,ICE,{k:1.6,w:.3});fx.spark(v0,50,7,ICE,{d:.7,dir:v1.set(0,1,0),k:.8})}
      else if(q.type==='crate'){au.se.junk(0);au.se.melee(1);C.sh=1}
      else{const big=q.type==='car';au.se.boom(big);flash=big?5:3.6;fp.set(q.x,1.5,q.z);whiteF=Math.max(whiteF,big?.4:.2);wob=Math.max(wob,big?.7:.4);C.sh=big?4.2:2.8;fx.ring(q.x,.08,q.z,.4,q.c.r+1.6,.5,WARM,{k:2.6,w:.5});fx.ring(q.x,1.1,q.z,.3,q.c.r,.3,0xffffff,{cam,k:1.8,w:.5});fx.spark(v0,big?70:36,13,0xffa040,{d:.9,w:.026});if(st.st===0&&q.type!=='hyd'){au.se.glass2();v0.x=Math.sign(q.x)*4.7;v0.y=1.7;fx.spark(v0,34,6,ICE,{d:.8,w:.014,g:12,dir:v1.set(-Math.sign(q.x),.3,.2),k:.6})}}
      deb.blast(q.x,q.z,w?3.4:6.5,w?5:11);if(!w&&q.c.r)st.shake(q.x,q.z,q.type==='car'?5.2:4.4,fell);break}
    case'crash':{const q=e.e;au.se.thud(true);C.sh=e.wall?3.2:1.2;if(e.wall){v0.set(q.x,1,q.z);fx.spark(v0,40,8,0xffffff,{d:.5});deb.blast(q.x,q.z,5,8);st.shake(q.x,q.z,4,fell)}break}
    case'multi':pop('<small>まとめて</small>'+e.n+'たい','just');break;
    case'eshot':{const q=e.e;if(time-(au.se.lt||0)>.04){au.se.lt=time;au.se.eshot()}fx.star(v0.set(e.o.x,1.05,e.o.z),.5,.16,RED);break}
    case'fizz':fx.spark(v0.set(e.o.x,1,e.o.z),14,5,RED,{d:.35});au.se.hit(1);break;
    case'go':goOn=true;au.se.rank(3);break;
    case'area':goOn=false;if(CFG.areas[e.n].id==='iriguchi')pop(AN[1],'wave');else{pop('<small>'+(S.stage+1)+MEN+'</small>'+SN[S.stage],'wave');C.cut=true}$('fade').classList.remove('on');break;
    case'warp':goOn=false;$('fade').classList.add('on');au.se.dodge();break;
    case'swing':{const y=p.yaw;au.se.swing(e.n);if(e.n===2)setTimeout(()=>fx.arc(p.x,1.2,p.z,p.yaw,.12,1.75,.26,ICE,1),110);else if(e.n===1)setTimeout(()=>fx.arc(p.x,1.1,p.z,p.yaw-.2,1.25,1.35,.2,ICE,1,.3),70);break}
    case'dodge':au.se.dodge();fx.ring(p.x,.04,p.z,.3,1.3,.35,ICE,{k:.7,w:.2});for(let i=0;i<8;i++)fx.spark(v0.set(p.x,.06,p.z),1,2.6,ICE,{d:.4,w:.012});break;
    case'just':{au.se.just();au.music.slow(true);whiteF=.35;wob=1;pop('ギリギリ！','just');$('hud').classList.add('slow');fx.ring(p.x,1,p.z,.3,7,.7,0xffffff,{cam,real:true,k:1.5,w:.15});tip('slow','いまだ！　<b class="kf">うつ</b>を れんだ！',2.6);lastTick=0;break}
    case'release':{au.se.release(e.n);if(e.n){hero.relT=0;$('hud').classList.remove('slow')}au.music.slow(false);wob=.7;break}
    case'wind':{const q=e.e,a=foeOf(q),d=q.atk==='shot'?2:q.c[q.atk].wind+(q.atk==='claw'?q.c.claw.dash:q.atk==='leap'?q.c.leap.fly:.35)-q.t;au.se.warn(q.boss);if(a)fx.star(a.claw,.5*q.sc,.3,RED,{rt:false});
      const g=fx.ring(p.x,.05,p.z,2.1,.5,d,RED,{k:3,w:.05});g.userData.fo=p;g.userData.src=q;tip('dodge',q.atk==='slam'?'':'<b class="rd">あかい わ</b>が ちぢんだら <b class="kd">よける</b>！',5);if(q.atk==='slam')tip('slam','<b class="rd">じめんの なみ</b>は <b class="kj">ジャンプ</b>！',4);break}
    case'lunge':{const q=e.e;au.se.lunge();if(q.atk==='claw')fx.arc(q.x,1.15*q.sc,q.z,q.yaw,.55,1.75*q.sc,.26,RED,-1,.5);break}
    case'slam':{const q=e.e;au.se.thud(true);C.sh=2.6;v0.set(q.x+Math.sin(q.yaw)*1.4,.1,q.z+Math.cos(q.yaw)*1.4);fx.spark(v0,40,8,RED,{d:.7});rp.copy(v0);rp.y=.6;redL=10;redG=0;deb.blast(q.x,q.z,7,6);break}
    case'thud':au.se.thud(false);fx.spark(v0.set(e.e.x,.05,e.e.z),6,3,ICE,{d:.35,w:.012});break;
    case'hurt':au.se.hurt();hurtF=1;C.sh=2.2;fx.spark(v0.set(p.x,1.2,p.z),16,5,0xffffff,{d:.35});navigator.vibrate&&navigator.vibrate(40);break;
    case'jump':au.se.jump();fx.ring(p.x,.04,p.z,.15,.8,.35,ICE,{k:.6});break;
    case'land':au.se.land();hero.landT=0;fx.ring(p.x,.04,p.z,.2,1,.4,ICE,{k:.8});for(let i=0;i<7;i++)fx.spark(v0.set(p.x,.06,p.z),1,2.4,ICE,{d:.35,w:.011});break;
    case'special':tipT=.01;au.se.special();pop('<small>ひっさつ</small>みだれうち','just');whiteF=.25;break;
    case'burst':{const N=9,o=e.n*.7;flash=1.3;fp.set(p.x,1.6,p.z);for(let i=0;i<N;i++){const a=o+i/N*6.283,r=9;v0.set(p.x+Math.sin(a)*.8,1.42,p.z+Math.cos(a)*.8);v1.set(p.x+Math.sin(a)*r,1.2+Math.sin(i*2)*.5,p.z+Math.cos(a)*r);fx.beam(v0,v1,.13,WARM,.02,{fly:true,k:3.2,rt:true})}for(const k of['L','R'])fx.star(hero.muzzle[k],.3,.08,WARM,{rt:true});au.se.shot();C.sh=1;fx.ring(p.x,1.35,p.z,.6,5,.35,WARM,{k:.5,real:true});break}
    case'combo':{const c=$('kc');$('kcN').textContent='×'+e.n;$('kcP').textContent='+'+e.pts.toLocaleString();c.classList.toggle('same',e.same);c.classList.remove('bump');void c.offsetWidth;c.classList.add('bump');au.se.combo(e.n,e.same);break}
    case'rank':{const r=$('rank');r.className='r'+e.r;void r.offsetWidth;r.classList.add('bump');if(e.r>1)au.se.rank(e.r);break}
    case'down':au.music.slow(true);contT=10;$('cont').hidden=false;break;
    case'win':au.music.slow(false);au.music.level(.1);p.face=0;p.yaw=0;setTimeout(()=>mode==='play'&&S.phase==='win'&&au.se.glass(),2500);endT=4.1;$('hud').classList.add('off');break;
  }}S.ev.length=0}
let goOn=false,redG=0;let contT=0,endT=0,gFull=false;const sh=st.ground.material.uniforms.uSh.value;
function hud(real){
  const p=S.p;$('hpF').style.transform=`scaleX(${p.hp/CFG.hero.hp})`;$('hpG').style.transform=`scaleX(${(parseFloat($('hpG').dataset.v||1)>p.hp/100?($('hpG').dataset.v=Math.max(p.hp/100,(+$('hpG').dataset.v||1)-real*.35)):($('hpG').dataset.v=p.hp/100))})`;$('gaF').style.transform=`scaleX(${p.gauge/100})`;
  const f=p.gauge>=100;if(f!==gFull){gFull=f;$('bF').classList.toggle('full',f);$('ga').classList.toggle('full',f);if(f){au.se.gauge();tip('sp','ゲージ まんたん！　<b class="kf">うつ</b>を <b>ながおし</b>',4)}}
  $('bF').style.setProperty('--h',f&&p.holdOk?Math.min(1,p.hold/CFG.special.hold):0);
  $('rank').firstElementChild.textContent=CFG.style.names[S.rank];$('rank').style.opacity=S.style>2?1:0;const th=CFG.style.th,a=th[S.rank],b=th[S.rank+1]??116;$('rkF').style.transform=`scaleX(${cl((S.style-a)/(b-a),0,1)})`;
  $('go').classList.toggle('on',goOn&&S.phase==='play');const bs=S.E.find(e=>e.boss);$('boss').classList.toggle('on',!!bs&&bs.hp>0);if(bs)$('boF').style.transform=`scaleX(${bs.hp/bs.max})`;
  $('kc').classList.toggle('on',S.kc>1&&S.phase==='play');$('kcF').style.transform=`scaleX(${cl(S.kcT/CFG.combo.t,0,1)})`;
  $('stock').textContent=S.bt>0?'●'.repeat(S.btN):'';if(tipT>0&&(tipT-=real)<=0)$('tip').classList.remove('on')}
// ---- 1こま ----
function frame(real){
  time+=real;const play=mode==='play'&&!paused&&!rot;let hd=0,wd=0;
  if(mode==='how'||mode==='intro'){hd=wd=real;const p=S.p;if(mode==='intro'){introT+=real;const w=introT<1.5?.97:0;p.vz=w;p.vx=0;p.z+=w*real;p.yaw=p.face=0;p.speed=w;if(introT>=1.5&&p.act!=='win'){p.act='win';p.t=1.75}if(p.act)p.t+=real;if(introT>2.75)begin()}}
  else if(play){feed();const s0=S.stop>0;S.tick(real);hd=s0?real*.06:real*(S.bt>0?CFG.slow.hero:S.phase==='finish'&&S.finT<1.5?.13:1);wd=s0?real*.04:real*S.world;events();
    if(S.bt>0&&(lastTick-=real)<=0){lastTick=.62;au.se.tick()}if(S.bt<=0)$('hud').classList.remove('slow');
    au.music.level(S.phase!=='play'?.1:S.E.length?.35+S.rank*.13+(S.E.some(e=>e.boss)?.25:0):.22);
    if(S.phase==='win'&&(endT-=real)<=0)finish();
    if(S.phase==='down'){contT-=real;$('cN').textContent=Math.max(0,Math.ceil(contT));if(contT<=0)toTitle()}
    if(S.after<=0&&S.bt<=0&&S.phase==='play')au.music.slow(false)}
  else if(mode==='end'){hd=wd=real}
  wt+=wd;
  const p=S.p;{const sp=Math.hypot(p.vx,p.vz),calm=play&&S.phase==='play'&&!S.E.length&&sp<.3&&!p.act&&!p.air&&p.aim<=0;if(!calm)rlT=0;else rlT+=real;
    hero.play(mode==='intro'&&introT<1.5?'Formal':p.act==='down'?'Down':mode==='end'&&S.stage===2?'Dance':calm&&rlT>.25&&rlT<1.9&&S.wave>=0?'Reload':null)}
  hero.update(p,S,hd,time);for(const f of hero.gait.f)if(f.td&&play&&p.speed>1&&!p.air&&!p.act)au.se.foot(hero.gait.run||0);
  for(const a of pool)if(a.e){if(!S.E.includes(a.e)){a.bind(null);continue}a.update(wd,p,time)}
  // とまった弾
  for(const b of S.B)if(b.p0){if(b.held){b.k=Math.min(.86,b.k+real*.035);bpos(b,v0);v1.set(b.x,b.y,b.z).sub(b.p0).normalize();fx.frame.push([v0.clone().addScaledVector(v1,-.85),v0.clone(),0xffffff,.034,3.2]);if(b.e&&b.e.hp>0)fx.frame.push([v2.set(b.x,b.y,b.z).clone(),v2.clone().add(v1.set(0,.001,0)),RED,.05,2.6])}
    else if(!b.done){b.k=Math.min(1,b.k+real*9);bpos(b,v0);v1.set(b.x,b.y,b.z).sub(b.p0).normalize();fx.frame.push([v0.clone().addScaledVector(v1,-1.4),v0.clone(),0xffffff,.028,3])}}
  for(const w of S.W){const n=26;for(let i=0;i<n;i++){const a=i/n*6.283,b=(i+1)/n*6.283;fx.frame.push([V(w.x+Math.sin(a)*w.r,.12,w.z+Math.cos(a)*w.r),V(w.x+Math.sin(b)*w.r,.12,w.z+Math.cos(b)*w.r),RED,.07,1.8])}}
  // 敵の弾と ねらいの線
  for(const e of S.E)if(e.st==='wind'&&e.atk==='shot'){const a=foeOf(e),q=e.t/e.c.shot.wind;if(a){v0.copy(a.core);v1.set(p.x,1.05,p.z);fx.frame.push([v0.clone(),v0.clone().lerp(v1,Math.min(1,q*1.6)),RED,.012+.012*q,.35+q*1.1]);fx.frame.push([v0.clone(),v0.clone().add(v2.set(0,.01,0)),q>.6?RED:GRN,.10+q*.16,1.2+q])}}
  for(const o of S.O){v0.set(o.x,1.05,o.z);v1.set(o.vx,0,o.vz).normalize();fx.frame.push([v0.clone().addScaledVector(v1,-1.3),v0.clone(),RED,.10,1.5]);fx.frame.push([v0.clone(),v0.clone().add(v2.set(0,.01,0)),RED,.24,2.6]);rp.copy(v0);redL=Math.max(redL,4);redG=0}
  for(const r of fx.rings)if(r.visible&&r.userData.fo){const q=r.userData.src,ob=q.atk==='shot'?S.O.find(o=>o.e===q):null;if(q.atk==='shot'&&q.hp>0){const o=r.userData,D=Math.hypot(q.x-p.x,q.z-p.z)-.6;const left=ob?Math.max(0,(Math.hypot(ob.x-p.x,ob.z-p.z)-.5)/ob.v):q.st==='wind'?q.c.shot.wind-q.t+D/q.c.shot.v:0;if(left<=.01||S.bt>0){r.visible=false;continue}o.d=q.c.shot.wind+1;o.t=o.d-left;}
    else if(S.bt>0||q.hp<=0||!['wind','dash','leap'].includes(q.st)&&!(q.st==='rec'&&q.atk==='slam')||S.phase!=='play'){r.visible=false;continue}{const o=r.userData,left=o.d-o.t,hot=left<CFG.level[lv].just;r.material.uniforms.c.value.set(hot?0xffffff:RED).multiplyScalar(hot?3.2:2.6);r.material.uniforms.k.value=hot?.35:.05}r.position.x=r.userData.fo.x;r.position.z=r.userData.fo.z;}
  if(S.P!==propL){propL=S.P;props.set(S.P);for(const o of props.list)o.onland=()=>{au.se.thud(true);C.sh=1.2}}props.update(wd,real,fx,cam,time,st.wind);if(play){if(p.speed>1&&!p.air)deb.push(p.x,p.z,p.vx,p.vz,.42);if(p.act==='melee'&&p.t>.08&&p.t<.3)deb.push(p.x+Math.sin(p.yaw)*.8,p.z+Math.cos(p.yaw)*.8,Math.sin(p.yaw)*7,Math.cos(p.yaw)*7,.7);for(const e of S.E)if(e.y<.6)deb.push(e.x,e.z,e.vxs||0,e.vzs||0,e.c.r+.1)}deb.update(wd);st.fallT(wd);
  if(S.stage===2)C.sh=Math.max(C.sh,.16);const bq=S.P.find(q=>q.near>=2);if(bq&&bq.type!=='hyd')tip('prop'+S.stage,'いま <b>'+({car:'くるま',vend:'じはんき',drum:'ドラムかん',kiosk:'おみせ'}[bq.type])+'</b>を うつと ドカン！',3.5);
  camera(hd,real);fx.update(wd,real,cam);st.update(real,wd,play?S.world:1,cam,time);
  // 光
  flash*=Math.exp(-(S.bt>0?14:22)*real);redL*=Math.exp(-4*wd-.5*real);st.flash.position.copy(fp);st.flash.intensity=flash*11;let ra=redL;const wn=S.E.find(e=>e.st==='wind'||e.st==='dash'||e.st==='leap');if(wn&&wn.atk!=='shot'){redG=0;const a=foeOf(wn);if(a){rp.lerp(a.claw,.5);ra=Math.max(ra,4)}}st.red.position.copy(rp);st.red.intensity=ra;st.red.color.set(redG?GRN:RED);
  const g=st.ground.material.uniforms;g.uFl.value.copy(fp);g.uFlC.value.set(WARM).multiplyScalar(flash*.16);g.uRd.value.copy(rp);g.uRdC.value.set(redG?GRN:RED).multiplyScalar(ra*.03);
  sh[0].set(p.x,p.y*.7,p.z);let n=1;for(const a of pool)if(a.e&&n<8&&a.e.st!=='die')sh[n++].set(a.e.x,(a.e.y||0)*.6,a.e.z);for(;n<8;n++)sh[n].y=99;
  bw+=((S.bt>0||S.after>.55?1:S.phase==='finish'&&S.finT<1.5?.85:0)-bw)*(1-Math.exp(-(S.bt>0?20:5)*real));wob*=Math.exp(-4.5*real);hurtF*=Math.exp(-3.4*real);whiteF*=Math.exp(-9*real);
  const u=post.U;u.uS.value=bw;u.uW.value=wob;u.uH.value=Math.max(hurtF,p.hp<30&&mode==='play'&&S.phase==='play'?.35+.15*Math.sin(time*5):0);u.uF.value=whiteF*.5;u.uT.value=time%10;
  if(mode==='play')hud(real)}
let rf=0;function render(){R.info.reset();rf++;if(tier<2||rf%2||manual)st.reflect(R,cam,bl);R.setRenderTarget(post.A);R.clear();R.render(scene,cam);post.run()}
// ---- 進行 ----
let introT=0,rlT=0,stage0=0,total=[];
function clear(){goOn=false;rlT=0;dress(S.stage);$('fade').classList.remove('on');for(const a of pool)a.bind(null);fx.clear();hero.reset()}
function pose(){S=makeSim(lv,1,mode==='how'?stage0:S.stage);S.phase='idle';const p=S.p;p.x=0;p.z=1.5;p.yaw=p.face=0;clear();link()}
function start(){au.unlock();au.se.ui();total=[];S=makeSim(lv,1,stage0);mode='intro';pose();introT=0;S.p.z=-.4;C.cut=true;$('how').hidden=$('end').hidden=$('cont').hidden=true;au.music.slow(false);au.music.start();au.music.level(.1)}
function begin(){$('how').hidden=$('end').hidden=true;S=makeSim(lv,(Date.now()%9973)+1,stage0);clear();link();mode='play';paused=false;C.cut=true;C.push=1;tips=lv===2?{dodge:1,slow:1}:{};held.F=0;home();$('hpG').dataset.v=1;$('hud').classList.remove('off','slow');pop('<small>'+(S.stage+1)+MEN+'</small>'+SN[S.stage],'wave')}
function toTitle(){mode='how';$('cont').hidden=true;$('end').hidden=true;$('how').hidden=false;$('start').textContent='はじめる';$('lvR').hidden=false;fromHelp=false;$('hud').classList.add('off');au.music.slow(false);au.music.stop();pose()}
// 1面ごとの まとめ。3面のあとは ぜんぶの合計
const rankOf=s=>cl(Math.round(s.max-(s.taken>8?1:0)-s.cont*1.5+(s.taken===0?.5:0)),0,5);
function finish(){mode='end';au.music.level(.05);const c={...S.stats,score:S.score-total.reduce((a,q)=>a+q.score,0)};total.push(c);const last=S.stage===2,sum=k=>total.reduce((a,q)=>k==='chain'?Math.max(a,q[k]):a+q[k],0),all=last&&total.length>1,g=k=>all?sum(k):c[k],t=Math.round(g('time')),r=all?Math.round(total.reduce((a,q)=>a+rankOf(q),0)/total.length):rankOf(c);
  $('eT').innerHTML=last?'ぜんぶ クリア！':(S.stage+1)+MEN+' クリア！';$('eR').textContent=CFG.style.names[r];
  $('eL').innerHTML=`<li>こわした<b>${g('broke')}</b></li><li>さいだい コンボ<b>×${g('chain')}</b></li><li>まとめて ふきとばし<b>${g('boom')}</b></li><li>ギリギリよけ<b>${g('just')}</b></li><li>くらった<b>${g('taken')}</b></li><li>タイム<b>${Math.floor(t/60)}:${String(t%60).padStart(2,'0')}</b></li><li>スコア<b>${(all?S.score:c.score).toLocaleString()}</b></li>`;
  $('again').innerHTML=last?'もう1かい':'つぎは '+(S.stage+2)+MEN;$('end').hidden=false}
function next(){au.unlock();au.se.ui();if(S.stage===2)return start();$('end').hidden=true;$('fade').classList.add('on');setTimeout(()=>{S.next();clear();mode='play';C.cut=true;C.push=1;$('hpG').dataset.v=1;held.F=0;home();$('hud').classList.remove('off','slow');au.music.slow(false);events()},520)}
let fromHelp=false;function openHow(p){fromHelp=p;paused=!!p;$('how').hidden=false;$('start').textContent=p?'つづける':'はじめる';$('lvR').hidden=!!p}
$('start').onclick=()=>{if(fromHelp){au.unlock();au.se.ui();$('how').hidden=true;paused=false;fromHelp=false;last=0}else start()};
$('help').onclick=()=>{if(mode==='play'&&S.phase!=='win')openHow(true)};$('snd').onclick=()=>{au.unlock();au.setOn(!au.isOn());$('snd').classList.toggle('mute',!au.isOn())};
$('again').onclick=next;$('back').onclick=toTitle;$('cY').onclick=()=>{au.unlock();$('cont').hidden=true;au.music.slow(false);S.cont();hurtF=0;fx.ring(S.p.x,.05,S.p.z,.3,8,.7,ICE,{w:.4})};
{const b=[...$('lv').children],r=()=>b.forEach((x,i)=>x.classList.toggle('on',i===lv));b.forEach((x,i)=>x.onclick=()=>{au.unlock();au.se.ui();lv=i;r()});r()}
{const b=[...$('sg').children],r=()=>b.forEach((x,i)=>x.classList.toggle('on',i===stage0));b.forEach((x,i)=>x.onclick=()=>{au.unlock();au.se.ui();if(stage0!==i){stage0=i;pose();C.cut=true}r()});r()}
addEventListener('resize',fit);addEventListener('orientationchange',()=>setTimeout(fit,250));if(window.visualViewport)visualViewport.addEventListener('resize',fit);
document.addEventListener('visibilitychange',()=>{au.suspend(document.hidden);last=0;if(document.hidden&&mode==='play'&&!paused&&S.phase==='play')openHow(true)});
let last=0,ms=0,mc=0;
function loop(t){requestAnimationFrame(loop);if(manual)return;const raw=last?(t-last)/1000:1/60,dt=Math.min(1/30,raw);last=t;frame(dt);render();frames++;window.__game.frames=frames;
  if(!qs.has('q')&&raw<.2&&!document.hidden){ms+=raw;mc++;if(mc>=70){const a=ms/mc;ms=mc=0;if(a>1/44&&tier<2){tier++;fit()}}}}
// ---- テスト用（エンティティは sim の内部データ x,z,st,t で動く）----
function link(){window.__game={get state(){return S},get entities(){return S.E},get props(){return S.P},deb,stage:st,camera:cam,frames,VERSION,hero,fx,api:{manual(v=true){manual=v},start,begin,setLv(v){lv=v},setStage(v){stage0=v},next,tick(n=1,dt=1/60){for(let i=0;i<n;i++)frame(dt)},render(){render()},input(o){tst=o},press,sim:()=>S,cut(){C.cut=true},state(){return{mode,stage:S.stage,phase:S.phase,wave:S.wave,hp:S.p.hp,act:S.p.act,bt:S.bt,E:S.E.map(e=>[e.st,+e.x.toFixed(1),+e.z.toFixed(1),e.hp|0]),stats:S.stats,tier,fx:fx.n,calls:R.info.render.calls,tris:R.info.render.triangles}}}}}
fit();pose();$('load').hidden=true;$('how').hidden=false;
R.compile(scene,cam);requestAnimationFrame(loop);
