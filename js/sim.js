// 遊びの中身（絵も音も知らない。node だけで動く）
import {CFG} from './cfg.js?v=2026-12-29e';
const cl=(v,a,b)=>v<a?a:v>b?b:v,hyp=Math.hypot,PI=Math.PI,wrap=a=>{a%=2*PI;return a>PI?a-2*PI:a<-PI?a+2*PI:a};
export function makeSim(lv=1,seed=1,stage=0){
  let rs=seed*7919+13;const rnd=()=>{rs=(rs*16807)%2147483647;return rs/2147483647};
  const L=CFG.level[lv],A0=CFG.areas.findIndex(a=>a.s===stage),A={...CFG.areas[A0]};let id=0;
  const mkProps=s=>CFG.areas.filter(a=>a.s===s).flatMap(a=>a.props.map(([type,x,z])=>{const c=CFG.props[type];return{id:++id,prop:true,type,x,z,hx:c.hx,hz:c.hz,hp:c.hp,max:c.hp,st:'ok',t:0,c,near:0}}));
  const S={lv,ev:[],t:0,real:0,world:1,bt:0,phase:'play',wave:-1,waveT:.9,queue:[],E:[],B:[],W:[],O:[],P:mkProps(stage),A,stage,area:A0,wi:0,go:false,  // P=物 O=敵の弾 A=今 動ける広さ
    input:{x:0,y:0,fire:false,fireP:false,jumpP:false,dodgeP:false},
    stats:{just:0,kill:0,max:0,melee:0,hits:0,taken:0,time:0,cont:0,boom:0,broke:0,chain:0},style:0,rank:0,score:0,stop:0,kc:0,kcT:0,kcType:'',
    p:{x:0,y:0,z:A.start,vx:0,vy:0,vz:0,yaw:PI,hp:CFG.hero.hp,air:false,act:null,t:0,n:0,inv:0,cool:0,gauge:0,combo:0,comboT:0,fireT:0,hand:1,aim:0,tgt:null,hold:0,holdOk:false,dx:0,dz:1,shots:0,buf:{},airT:0,flip:0,face:PI}};
  const p=S.p,ev=(k,o={})=>S.ev.push({k,...o});
  const solid=o=>o.st==='ok'&&o.type!=='hyd'||o.type==='car';
  // 物に めりこまない
  const push=(o,r)=>{for(const q of S.P){if(!solid(q)&&!(q.type==='hyd'&&q.st==='ok'))continue;const ex=o.x-q.x,ez=o.z-q.z,px=q.hx+r-Math.abs(ex),pz=q.hz+r-Math.abs(ez);if(px>0&&pz>0){if(px<pz)o.x=q.x+(Math.abs(q.x)+q.hx>A.x-.6?-Math.sign(q.x):Math.sign(ex)||1)*(q.hx+r);else o.z+=(Math.sign(ez)||1)*pz}}};
  const guarded=e=>!!e.c.guard&&!['rec','stun','fly','die'].includes(e.st);
  const alive=()=>S.E.filter(e=>e.hp>0&&e.st!=='spawn');
  const dist=e=>hyp(e.x-p.x,e.z-p.z);
  function addStyle(v,kind){const m=S.lastKind===kind?.75:1.35;S.lastKind=kind;S.style=cl(S.style+v*m,0,115);S.score+=Math.round(v*12*m*(1+S.rank*.25))}
  function hurt(e,dmg,o={}){
    if(e.hp<=0)return;const kd=o.kind||'gun';
    if(guarded(e)&&(kd==='gun'||kd==='air'||kd[0]==='m')){dmg*=kd[0]==='m'?e.c.mguard:e.c.guard;o={...o,kb:0,st:.05};if((e.clT||0)<S.real){e.clT=S.real+.09;ev('clang',{e,a:o.a??Math.atan2(e.x-p.x,e.z-p.z)})}e.nG=(e.nG||0)+1}
    e.hp-=dmg;S.stats.hits++;e.flash=1;p.gauge=Math.min(100,p.gauge+dmg*CFG.gauge.dmg);
    const a=o.a??Math.atan2(e.x-p.x,e.z-p.z);addStyle(o.st??dmg*.055,o.kind||'gun');
    ev('hit',{e,dmg,a,kind:o.kind||'gun',big:!!o.kb&&o.kb>5});
    if(e.hp<=0){e.hp=0;kill(e,a,o.kb||3);return}
    if(e.boss||e.c.guard){e.push=(e.push||0)+(o.kb||.25)*.25;e.pa=a;if(e.c.guard&&kd==='blast'){free(e);e.st='stun';e.t=0;e.y=0}return}
    if(o.kb>5){e.st='fly';e.y=Math.max(e.y,.05);e.bowl=0;e.t=0;e.vy=3.6;e.vx=Math.sin(a)*o.kb;e.vz=Math.cos(a)*o.kb;free(e)}
    else{e.push=o.kb||CFG.gun.push;e.pa=a;if(e.st==='move'||e.st==='flinch'||o.kb){if(e.st!=='dash'&&e.st!=='leap'&&(e.st!=='wind'||o.kb)){free(e);e.st='flinch';e.t=0;e.side=-(e.side||1)}}}
  }
  function kill(e,a,kb){free(e);e.st='die';e.t=0;e.vx=Math.sin(a)*kb*1.0;e.vz=Math.cos(a)*kb;e.vy=e.boss?1:2.2+rnd();S.stats.kill++;p.gauge=Math.min(100,p.gauge+CFG.gauge.kill);
    if(e.boss){S.queue=[];S.O=[];for(const q of S.E)if(q!==e&&q.hp>0){q.hp=0;q.st='die';q.t=0;q.vx=q.vz=0;q.vy=2;ev('kill',{e:q})}}
    const last=!S.queue.length&&!S.E.some(q=>q.hp>0)&&A.end&&S.wi===A.waves.length;ev('kill',{e,last});
    if(last){S.phase='finish';S.finT=0;S.bt=0;p.fin=e}}
  const free=e=>{e.tok=false};
  // 物を こわす → まわりの敵を まとめて ふきとばす
  function hitProp(q,dmg){if(q.st!=='ok')return;q.hp-=dmg;q.flash=1;ev('phit',{q});if(q.hp>0)return;
    q.st='gone';q.t=0;q.jet=q.c.jet||0;let n=0;S.stats.broke++;p.gauge=Math.min(100,p.gauge+5);addStyle(5,'broke');ev('boom',{q});
    const K=CFG.combo,same=S.kcT>0&&S.kcType===q.type;S.kc=S.kcT>0?S.kc+1:1;S.kcT=K.t;S.kcType=q.type;S.stats.chain=Math.max(S.stats.chain,S.kc);
    if(S.kc>1){const pts=K.pts*S.kc*(same?K.same:1);S.score+=pts;ev('combo',{n:S.kc,same,pts})}
    for(const e of S.E){if(e.hp<=0||e.st==='spawn')continue;const ex=e.x-q.x,ez=e.z-q.z,d=gap(q,e);if(d<q.c.r){n++;hurt(e,q.c.dmg,{kb:q.c.kb*(1-.35*d/q.c.r),a:Math.atan2(ex,ez),kind:'blast',st:6})}}
    for(const o of S.P)if(o!==q&&o.st==='ok'&&gap(q,o)<q.c.r*.8&&q.type!=='hyd'&&q.c.r>0)o.fuse=.16+rnd()*.12;
    S.stats.boom+=n;q.n=n;if(n>1)ev('multi',{n})}
  const gap=(q,e)=>hyp(Math.max(0,Math.abs(e.x-q.x)-q.hx),Math.max(0,Math.abs(e.z-q.z)-q.hz));
  // 撃ちどき：物のそばに 敵が 2体いじょう（大型なら 1体でも）
  const bait=q=>{if(q.st!=='ok'||!q.c.r)return 0;let n=0;for(const e of alive())if(e.st!=='fly'&&gap(q,e)<q.c.r*.8)n+=guarded(e)?2:e.boss?1.5:1;return n};
  function spawn(kd){
    const b=CFG.foes[kd],boss=!!b.boss;
    const a=boss?0:(rnd()-.5)*2.4,r=boss?7.5:kd==='g'?7+rnd()*2:5.2+rnd()*2.4;
    const o={x:cl(p.x+Math.sin(a)*r*.9,-A.x+.5,A.x-.5),z:cl(p.z-Math.cos(a)*r,A.z0+1,A.z1-1)};if(hyp(o.x-p.x,o.z-p.z)<3)o.z=Math.min(A.z1-.5,p.z+3.6);push(o,b.r);const{x,z}=o;
    const e={id:++id,boss,kd,x,z,y:0,vx:0,vy:0,vz:0,yaw:Math.atan2(p.x-x,p.z-z),hp:b.hp*L.hp,max:b.hp*L.hp,st:'spawn',t:0,cd:boss?1:.5+rnd()*1.6,flash:0,orb:rnd()<.5?-1:1,ph:rnd()*9,spd:.88+rnd()*.24,sc:b.scale*(boss?1:.97+rnd()*.07),c:b,push:0,pa:0,side:1};
    S.E.push(e);ev('spawn',{e})}
  // ねらい：近さ＋スティックの向き＋今の相手
  function pick(range=CFG.gun.range){
    let b=null,bs=1e9;const i=S.input,m=hyp(i.x,i.y);
    for(const e of alive()){const d=dist(e);if(d>range)continue;const a=Math.atan2(e.x-p.x,e.z-p.z),ref=m>.3?Math.atan2(i.x,i.y):p.face;
      let s=d+Math.abs(wrap(a-ref))*(m>.3?.9:1.1);if(e===p.tgt)s-=1.3;if(e.st==='wind'||e.st==='dash')s-=.6;if(s<bs){bs=s;b=e}}
    if(range>5)for(const q of S.P){if(q.st!=='ok')continue;const d=hyp(q.x-p.x,q.z-p.z),a=Math.atan2(q.x-p.x,q.z-p.z),da=Math.abs(wrap(a-(m>.3?Math.atan2(i.x,i.y):p.face)));
      if(q.near<2){ // 敵がいないとき・スティックを向けたときは なんでも こわせる
        if(d<11&&d>.9&&(!b&&da<1.3&&(S.go||!q.c.r)||m>.3&&da<.2&&d<6.5&&bs>2.2)){const s=d*.8+da*2+2;if(!b||s<bs+3){if(!b||b.prop?s<bs:true){bs=Math.min(bs,s);b=q}}}continue}
      if(d>11||d<1.2)continue;const s=d*.7+Math.abs(wrap(a-(m>.3?Math.atan2(i.x,i.y):p.face)))*.7-q.near*1.2-(q===p.tgt?1.5:0);if(s<bs){bs=s;b=q}}
    return b}
  const shotTime=e=>e.atk==='shot'||e.atk==='fan'?9:e.atk==='rush'?(e.st==='wind'?e.c.rush.wind-e.t+Math.max(0,dist(e)-1.8)/e.c.rush.v:e.st==='dash'?Math.max(0,dist(e)-1.8)/e.c.rush.v:9):e.st==='wind'?e.c[e.atk].wind-e.t+(e.atk==='claw'?e.c.claw.dash:e.atk==='leap'?e.c.leap.fly:0):e.st==='dash'?e.c.claw.dash-e.t:e.st==='leap'?e.c.leap.fly-e.t:9;
  function threatened(w){ // もうすぐ当たる攻撃があるか
    for(const e of S.E){if(e.hp<=0)continue;const T=shotTime(e);if(T<w&&T>-.05){const d=dist(e);if(e.atk==='rush'){if(d<e.c.rush.len&&(e.st==='wind'||!e.done&&Math.abs(wrap(Math.atan2(p.x-e.x,p.z-e.z)-e.da))<.9))return e;continue}if(e.atk==='slam'){if(d<4.2)return e}else if(d<(e.st==='leap'||e.atk==='leap'?hyp(e.tx-p.x,e.tz-p.z)+2.2:e.c.claw.len+e.c.claw.reach+.5))return e}}
    for(const o of S.O){const dx=p.x-o.x,dz=p.z-o.z,q=(dx*o.vx+dz*o.vz)/(o.v*o.v);if(q>-.03&&q<w&&hyp(dx-o.vx*q,dz-o.vz*q)<o.r+.35)return o.e}
    for(const w2 of S.W){const d=Math.abs(hyp(w2.x-p.x,w2.z-p.z)-w2.r);if(d<w*CFG.foes.k.slam.v&&hyp(w2.x-p.x,w2.z-p.z)>w2.r-.4)return w2.e}
    return null}
  function just(e){
    if(S.bt>0||S.phase!=='play')return;S.bt=CFG.slow.time;S.btN=0;S.btHold=0;S.stats.just++;p.gauge=Math.min(100,p.gauge+CFG.gauge.just);p.fireT=.12;p.inv=Math.max(p.inv,.5);addStyle(14,'just');ev('just',{e})}
  function endSlow(){ // ためた弾が いっせいに当たる
    S.bt=0;S.btHold=0;let n=0;for(const b of S.B)if(b.held){b.held=false;b.go=.02+n*.034;n++}
    S.O=[];for(const e of S.E)if(e.hp>0&&(!e.boss||e.c.guard)&&(e.st==='wind'||e.st==='rec'&&e.c.guard||e.st==='dash'||e.st==='move'||e.st==='leap')){free(e);if(e.st==='leap'){e.y=0}e.st='stun';e.t=0;e.y=0}
    p.inv=Math.max(p.inv,.9);S.after=n?.9:0;ev('release',{n})}
  function shoot(e,slow){
    p.hand*=-1;p.shots++;p.fireT=slow?CFG.slow.gap:CFG.gun.gap;p.aim=.45;p.tgt=e;const a=e?Math.atan2(e.x-p.x,e.z-p.z):p.face;p.face=a;
    const h=e?.prop?(e.type==='hyd'?.5:.75):e?1.15*e.sc**.8+(e.y||0)+(rnd()-.5)*.5:1.3,d=e?dist(e):14,jx=e?.prop?0:(rnd()-.5)*.3;
    const b={e,hand:p.hand,a,x:e?e.x+jx:p.x+Math.sin(a)*d,y:h,z:e?e.z+(rnd()-.5)*.2:p.z+Math.cos(a)*d,held:!!slow,go:0,f:0};
    if(slow){S.B.push(b);S.btN++;b.k=.28+rnd()*.34;e.mark=(e.mark||0)+1}
    else if(e?.prop)hitProp(e,CFG.gun.dmg);
    else if(e){hurt(e,CFG.gun.dmg*(p.air?1.25:1),{kind:p.air?'air':'gun'})}
    ev('shot',{b,slow,air:p.air})}
  function damage(src,k=1){
    if(p.inv>0||p.act==='special'||S.phase!=='play'||S.bt>0)return false;
    if(p.act==='dodge'&&p.t<CFG.dodge.inv1){just(src.e||src);return false}
    p.hp=Math.max(0,p.hp-L.dmg*k*(src.c?.k||src.e?.c.k||1));p.act='hit';p.t=0;p.inv=1.15;S.stats.taken++;S.style*=.45;p.combo=0;const a=Math.atan2(p.x-src.x,p.z-src.z);p.vx=Math.sin(a)*5;p.vz=Math.cos(a)*5;p.face=a+PI;ev('hurt',{a});
    if(p.hp<=0){S.phase='down';S.downT=0;p.act='down';ev('down')}return true}
  S.cont=()=>{p.hp=CFG.hero.hp;S.phase='play';p.act=null;p.inv=2.5;S.stats.cont++;p.gauge=Math.max(p.gauge,60);for(const e of S.E)if(e.hp>0&&e.st!=='spawn'){free(e);const a=Math.atan2(e.x-p.x,e.z-p.z);e.push=7;e.pa=a;e.y=0;e.st=e.boss?'move':'flinch';e.t=0;e.cd=1.5}S.O=[];ev('cont')};
  // ---- 主人公 ----
  function hero(dt,real){
    const i=S.input,m=Math.min(1,hyp(i.x,i.y)),C=CFG.hero;
    p.t+=dt;p.inv-=dt;p.cool-=dt;p.fireT-=dt;p.aim-=dt;p.comboT-=dt;if(p.comboT<0&&p.act!=='melee')p.combo=0;
    for(const k of['fire','jump','dodge']){if(i[k+'P'])p.buf[k]=.18;else if(p.buf[k])p.buf[k]-=real;i[k+'P']=false}
    if(!i.fire)p.hold=0,p.holdOk=false;else{if(p.buf.fire===.18&&p.gauge>=100)p.holdOk=true;if(p.holdOk)p.hold+=real}
    const free_=!p.act||p.act==='melee'&&p.t>CFG.melee.step[p.n].hit+.05||p.act==='hit'&&p.t>.22;
    const near=pick(CFG.melee.range+.0);
    // よける
    if(p.buf.dodge>0&&free_&&p.cool<=0&&p.act!=='hit'||p.buf.dodge>0&&p.act==='hit'&&p.t>.2){
      p.buf.dodge=0;const th=threatened(L.just);const a=m>.25?Math.atan2(i.x,i.y):p.face+PI;p.dx=Math.sin(a);p.dz=Math.cos(a);p.back=m<=.25;p.act='dodge';p.t=0;{const n=alive().filter(e=>dist(e)<9).sort((a,b)=>dist(a)-dist(b))[0];p.face=n?Math.atan2(n.x-p.x,n.z-p.z):p.back?p.face:a}p.combo=0;p.spin=rnd()<.5?-1:1;if(p.air){p.vy=Math.min(p.vy,0)}ev('dodge');if(S.bt>0){if(S.btN)endSlow()}else if(th)just(th)}
    // ジャンプ
    else if(p.buf.jump>0&&free_&&!p.air&&!(S.bt>0&&S.bt<0)){p.buf.jump=0;p.act=null;p.air=true;p.vy=C.jump;p.airT=0;p.flip=m>.4&&p.aim<=0?1:0;ev('jump')}
    // ひっさつ
    else if(p.holdOk&&p.hold>CFG.special.hold&&p.gauge>=100&&free_&&!p.air&&S.bt<=0){p.act='special';p.t=0;p.n=0;p.gauge=0;p.holdOk=false;p.hold=0;p.inv=CFG.special.d+.5;ev('special')}
    // うつ・なぐる
    else if((p.buf.fire>0||i.fire)&&!(p.holdOk&&p.hold<CFG.special.hold&&p.hold>.12)){
      if(S.bt>0){const T=alive();if(T.length&&p.fireT<=0&&S.btN<CFG.slow.shots&&(!p.act||p.act==='dodge'&&p.t>.2)){p.buf.fire=0;p.act=null;let b=null,bs=1e9;for(const e of T){const s=(e.mark||0)*30*(e.boss?.28:1)+dist(e)-(e===S.btE?6:0);if((e.mark||0)*CFG.slow.dmg>=e.hp+20)continue;if(s<bs){bs=s;b=e}}b=b||T[S.btN%T.length];shoot(b,true)}}
      else if(free_||p.act==='melee'){
        if(near&&!p.air&&!(near.boss&&dist(near)>1.9)){const st=CFG.melee.step;
          if(p.act!=='melee'||p.t>st[p.n].d*.78){p.n=p.act==='melee'||p.comboT>0?p.combo%3:0;p.combo=p.n+1;p.comboT=.55;p.act='melee';p.t=0;p.hitDone=false;p.tgt=near;p.face=Math.atan2(near.x-p.x,near.z-p.z);p.buf.fire=0;p.aim=0;ev('swing',{n:p.n})}}
        else if(p.fireT<=0&&p.act!=='melee'||p.act==='melee'&&p.t>CFG.melee.step[p.n].d*.8){p.buf.fire=0;if(p.act)p.act=null;shoot(pick(),false)}}}
    // 動き
    let tx=0,tz=0;const aiming=p.aim>0||S.bt>0&&S.btN>0;
    if(!p.act){const v=(aiming?C.aim:C.run)*(S.bt>0?.55:1);tx=i.x*v;tz=i.y*v}
    if(p.act==='dodge'){const D=CFG.dodge,u=p.t/D.d,v=D.len/D.d*(u<1?1.75*(1-u)**.75:0)*(p.back?.8:1);p.vx=p.dx*v;p.vz=p.dz*v;if(p.t>=D.d){p.act=null;p.cool=D.cool;p.vx=tx=i.x*C.run;p.vz=tz=i.y*C.run}}
    else if(p.act==='melee'){const s=CFG.melee.step[p.n],e=p.tgt;p.vx*=.8;p.vz*=.8;
      if(e&&p.t<s.hit){const d=dist(e),g=e.boss?1.35:1.05;const a=Math.atan2(e.x-p.x,e.z-p.z);p.face=a;const v=cl((d-g)/Math.max(.03,s.hit-p.t),-2,14);p.vx=Math.sin(a)*v;p.vz=Math.cos(a)*v}
      if(!p.hitDone&&p.t>=s.hit){p.hitDone=true;let n=0;for(const q of alive()){const d=dist(q),da=Math.abs(wrap(Math.atan2(q.x-p.x,q.z-p.z)-p.face));if(d<(p.n===2?2.3:1.9)+(q.boss?.4:0)&&(da<(p.n===2?2:.8))){hurt(q,s.dmg,{kb:s.kb,kind:'m'+p.n,st:4+p.n*2});n++}}if(n){S.stop=s.stop;S.stats.melee++}}
      if(p.t>=s.d){p.act=null;p.fireT=0}}
    else if(p.act==='special'){const X=CFG.special;p.vx=p.vz=0;const k=Math.floor((p.t-.5)/((X.d-1.0)/X.n));
      if(p.t>.5&&k<X.n&&k>=p.n){p.n=k+1;ev('burst',{n:k});for(const q of S.P)if(q.st==='ok'&&hyp(q.x-p.x,q.z-p.z)<8.5&&rnd()<.5)hitProp(q,16);for(const e of alive())if(dist(e)<X.r)hurt(e,k===X.n-1?X.dmg*3:X.dmg,{kind:'sp',st:3,kb:k===X.n-1?8:.3})}
      if(p.t>=X.d)p.act=null}
    else if(p.act==='hit'){p.vx*=Math.exp(-6*dt);p.vz*=Math.exp(-6*dt);if(p.t>.34)p.act=null}
    else if(p.act==='down'){p.vx*=.9;p.vz*=.9}
    else{const ac=(p.air?C.airAcc:C.acc)*dt,ex=tx-p.vx,ez=tz-p.vz,n=hyp(ex,ez);if(n<=ac){p.vx=tx;p.vz=tz}else{p.vx+=ex/n*ac;p.vz+=ez/n*ac}}
    p.x+=p.vx*dt;p.z+=p.vz*dt;
    if(p.air){p.airT+=dt;const hang=p.aim>0&&p.vy<1.5?C.hang:1;p.vy-=C.g*hang*dt;p.y+=p.vy*dt;if(p.y<=0){p.y=0;p.air=false;p.vy=0;ev('land')}}
    if(p.y<1.1)push(p,.3);p.x=cl(p.x,-A.x,A.x);p.z=cl(p.z,A.z0,A.z1);
    // 向き
    if(!p.act){const T=aiming&&p.tgt&&p.tgt.hp>0&&S.E.concat(S.P).includes(p.tgt)?p.tgt:null;if(T)p.face=Math.atan2(T.x-p.x,T.z-p.z);else if(m>.15&&!aiming)p.face=Math.atan2(i.x,i.y)}
    p.yaw=wrap(p.yaw+wrap(p.face-p.yaw)*(1-Math.exp(-(p.act==='melee'||aiming?26:C.turn)*dt)));
    p.speed=hyp(p.vx,p.vz)}
  // ---- 敵 ----
  function foe(e,dt){
    const c=e.c;e.t+=dt;e.flash=Math.max(0,e.flash-dt*9);const dx=p.x-e.x,dz=p.z-e.z,d=hyp(dx,dz)||1,a=Math.atan2(dx,dz);let vx=0,vz=0;
    const face=(r,t=a)=>{e.yaw=wrap(e.yaw+wrap(t-e.yaw)*(1-Math.exp(-r*dt)))};
    switch(e.st){
      case'spawn':face(8);if(e.t>.75){e.st='move';e.t=0}break;
      case'move':{face(9);e.cd-=dt;const want=e.tok&&!c.shot&&!['fan','rush'].includes(e.atk)?0:c.ring+(e.id%3)*.7,r=d-want,s=c.run*e.spd;
        let fx=dx/d,fz=dz/d,tang=e.orb*(e.tok?0:.55);
        // 主人公の うしろ（カメラがわ）に 回りこまない
        const off=e.z-p.z;if(off>1&&!e.tok){fz-=1.1;tang=Math.sign(e.x-p.x)*0}
        const k=cl(r*1.4,-1,1);vx=fx*k*s-fz*tang*s*.5;vz=fz*k*s+fx*tang*s*.5;if(Math.abs(e.x)>A.x-.6)e.orb*=-1,vx-=Math.sign(e.x)*1.5;
        if(e.cd<=0&&S.phase==='play'&&S.bt<=0&&!(S.after>0)){const far=!!c.shot,n=S.E.filter(q=>q.tok&&q.hp>0&&!!q.c.shot===far).length;if(!e.tok&&n<(far?Math.max(1,L.tok-1):L.tok)&&!S.E.some(q=>q!==e&&q.st==='wind'&&q.t<.3)){e.tok=true;e.atk=far?'shot':e.boss?(q=>c.at.find(a=>q<a[1])[0])(rnd()):c.leap&&rnd()<c.leapP?'leap':'claw'}
          if(e.tok&&(e.atk==='shot'||e.atk==='fan'?d<13:e.atk==='rush'?d<8.5:e.atk==='leap'?d<6.5:d<c.claw.len+c.claw.reach-.5)){e.st='wind';e.t=0;e.tx=p.x;e.tz=p.z;ev('wind',{e})}}
        else if(e.tok&&e.cd>0)e.tok=false;break}
      case'wind':{const w=c[e.atk];if(e.t<w.wind-.14)face(12);if(e.atk==='leap'){e.tx=p.x+p.vx*.25;e.tz=p.z+p.vz*.25}
        if(e.t>=w.wind){e.t=0;e.x0=e.x;e.z0=e.z;e.done=false;
          if(e.atk==='claw'||e.atk==='rush'){e.st='dash';e.da=e.yaw;ev('lunge',{e})}
          else if(e.atk==='leap'){e.st='leap';const q=hyp(e.tx-e.x,e.tz-e.z);if(q>7){e.tx=e.x+(e.tx-e.x)/q*7;e.tz=e.z+(e.tz-e.z)/q*7}ev('lunge',{e})}
          else if(e.atk==='shot'||e.atk==='fan'){e.st='rec';const n=w.n||1;for(let k=0;k<n;k++){const o={x:e.x+Math.sin(e.yaw)*.6*e.sc,z:e.z+Math.cos(e.yaw)*.6*e.sc,e,r:w.r,v:w.v,t:0},aa=Math.atan2(p.x+p.vx*.18-o.x,p.z+p.vz*.18-o.z)+(k-(n-1)/2)*(w.sp||0);o.vx=Math.sin(aa)*w.v;o.vz=Math.cos(aa)*w.v;S.O.push(o);ev('eshot',{e,o})}}
          else{e.st='rec';S.W.push({x:e.x+Math.sin(e.yaw)*1.2,z:e.z+Math.cos(e.yaw)*1.2,r:.6,e,hit:false});ev('slam',{e})}}break}
      case'dash':{if(e.atk==='rush'){const w=c.rush;vx=Math.sin(e.da)*w.v;vz=Math.cos(e.da)*w.v; // 突進：物を こわしながら まっすぐ
          if(!e.done&&d<w.reach+.35&&p.y<1.5){if(damage(e))e.done=true;else if(p.act==='dodge')e.done=true}
          for(const q of S.P)if(q.st==='ok'&&gap(q,e)<c.r+.35){hitProp(q,999);if(q.c.r)e.t=9}
          const wall=e.x<-A.x+.2&&vx<0||e.x>A.x-.2&&vx>0||e.z<A.z0&&vz<0||e.z>A.z1&&vz>0;if(e.st==='dash'&&(e.t>w.len/w.v||wall)){e.st=wall?'stun':'rec';e.t=wall?1.2:0;if(wall)free(e);ev('crash',{e,wall})}break}
        const w=c.claw;if(e.t<=w.dash){const near=Math.max(0,d-(e.boss?1.4:.95));const v=Math.min(w.len/w.dash,near/Math.max(dt,.016));vx=Math.sin(e.da)*v;vz=Math.cos(e.da)*v}
        if(e.t>=w.dash){if(d<w.reach&&p.y<(e.boss?1.3:.95)&&Math.abs(wrap(a-e.da))<1.25)damage(e);e.st='rec';e.t=0;if(e.boss&&!e.second&&rnd()<.6){e.second=true;e.st='wind';e.t=c.claw.wind-.42;ev('wind',{e})}else e.second=false}break}
      case'leap':{const u=Math.min(1,e.t/c.leap.fly);e.x=e.x0+(e.tx-e.x0)*u;e.z=e.z0+(e.tz-e.z0)*u;e.y=Math.sin(u*PI)*1.9;if(u>=1){e.y=0;if(hyp(e.x-p.x,e.z-p.z)<c.leap.reach&&p.y<.9)damage(e);e.st='rec';e.t=0;e.atk='leap';ev('thud',{e})}break}
      case'rec':if(e.t>c[e.atk].rec){e.st='move';e.t=0;free(e);e.cd=L.rest*(.7+rnd()*1.1)}break;
      case'flinch':if(e.t>.2){e.st='move';e.t=0;e.cd=Math.min(e.cd,.6+rnd()*.5)}break;
      case'stun':if(e.t>(c.stun||1)){e.st='move';e.t=0;e.cd=.8+rnd()}break;
      case'fly':case'die':e.vy-=13*dt;e.y=Math.max(0,e.y+e.vy*dt);if(e.y<=0){if(e.vy<-2)ev('thud',{e});e.vy=0;e.vx*=Math.exp(-5*dt);e.vz*=Math.exp(-5*dt)}vx=e.vx;vz=e.vz;if(e.st==='fly'&&!e.bowl&&hyp(vx,vz)>3.5)for(const q of S.E)if(q!==e&&q.hp>0&&q.st!=='fly'&&q.st!=='spawn'&&hyp(q.x-e.x,q.z-e.z)<c.r+q.c.r+.35){e.bowl=1;hurt(q,16,{kb:4,a:Math.atan2(vx,vz),kind:'bowl',st:3});break}if(e.st==='fly'&&e.t>1.15){e.st='move';e.t=0;e.cd=.6}if(e.st==='die'&&e.t>1.25)e.gone=true;break}
    if(e.push>0){vx+=Math.sin(e.pa)*e.push*4;vz+=Math.cos(e.pa)*e.push*4;e.push*=Math.exp(-11*dt);if(e.push<.02)e.push=0}
    if(e.hp>0&&e.st!=='leap')for(const q of S.E)if(q!==e&&q.hp>0){const ex=e.x-q.x,ez=e.z-q.z,m=hyp(ex,ez)||1,R=c.r+q.c.r+.35;if(m<R){vx+=ex/m*(R-m)*7;vz+=ez/m*(R-m)*7}}
    if(e.hp>0&&d<c.r+.42&&p.act!=='dodge'&&e.st!=='leap'&&p.y<1.2){vx-=dx/d*3;vz-=dz/d*3}
    e.x=cl(e.x+vx*dt,-A.x-.2,A.x+.2);e.z=cl(e.z+vz*dt,A.z0-.5,A.z1+.5);if(e.st!=='leap'&&e.st!=='spawn'&&e.y<1)push(e,c.r);e.vxs=vx;e.vzs=vz}
  // ---- 1こま ----
  S.tick=real=>{
    S.real+=real;
    if(S.stop>0){S.stop-=real;return}
    let w=1,h=1;
    if(S.bt>0){S.bt-=real;w=CFG.slow.world;h=CFG.slow.hero;
      const T=alive();if(!T.length||S.btN>=CFG.slow.shots||S.bt<=0||S.btN&&T.every(e=>(e.mark||0)*CFG.slow.dmg>=e.hp+20)){if(S.btN){S.btHold+=real;S.bt=Math.max(S.bt,.001);w=.03;if(S.btHold>=CFG.slow.hold){for(const e of S.E)e.mark=0;endSlow()}}else endSlow()}}
    else if(p.act==='special')w=CFG.special.world;
    if(S.phase==='finish'){S.finT+=real;w=h=S.finT<1.5?.13:1;if(S.finT>2.3&&S.phase!=='win'){S.phase='win';p.act='win';p.t=0;ev('win')}}
    if(S.phase==='down'){S.downT+=real;w=.35}
    if(S.phase==='warp'){S.warpT+=real;if(!S.warped&&S.warpT>.6){S.warped=true;S.P=mkProps(S.stage);S.E=[];S.O=[];S.W=[];S.B=[];p.x=0;p.z=A.start;p.vx=p.vz=p.y=0;p.air=false;p.yaw=p.face=PI;ev('area',{n:S.area})}if(S.warpT>1.2){S.phase='play';S.waveT=1.1}}
    S.world=w;const dt=real*w;S.t+=dt;if(S.phase==='play')S.stats.time+=real;S.after=Math.max(0,(S.after||0)-real);
    if(S.phase==='play'||S.phase==='down')hero(real*h,real);else{p.t+=real*h;p.vx*=Math.exp(-7*real*h);p.vz*=Math.exp(-7*real*h);p.x+=p.vx*real*h;p.z+=p.vz*real*h;if(p.air){p.vy-=CFG.hero.g*real*h;p.y+=p.vy*real*h;if(p.y<=0){p.y=0;p.air=false}}p.speed=hyp(p.vx,p.vz);if(p.act!=='win')p.act=null}
    for(const e of S.E)foe(e,dt);
    for(const b of S.B)if(!b.held){b.go-=dt;if(b.go<=0&&!b.done){b.done=true;if(b.e&&b.e.hp>0)hurt(b.e,CFG.slow.dmg,{kind:'time',kb:b.e.hp<=CFG.slow.dmg*1.5?8:1.2,st:2.2});else ev('hit',{e:b.e,dmg:0,a:b.a,kind:'time',dead:true})}}
    S.B=S.B.filter(b=>!b.done);
    for(const o of S.O){o.t+=dt;o.x+=o.vx*dt;o.z+=o.vz*dt;if(!o.done&&hyp(o.x-p.x,o.z-p.z)<o.r&&p.y<1.0){o.done=true;if(!damage(o)&&S.bt<=0)o.done=p.act!=='dodge'&&p.inv<=0}
      if(S.P.some(q=>solid(q)&&Math.abs(o.x-q.x)<q.hx&&Math.abs(o.z-q.z)<q.hz)){o.done=true;ev('fizz',{o})}if(Math.abs(o.x)>A.x+1.2||o.t>2.2)o.done=true}
    S.O=S.O.filter(o=>!o.done);
    for(const q of S.P){q.t+=dt;q.flash=Math.max(0,(q.flash||0)-dt*8);q.near=bait(q);if(q.fuse>0&&(q.fuse-=dt)<=0)hitProp(q,999);
      if(q.jet>0){q.jet-=dt;for(const e of S.E)if(e.hp>0&&!['fly','spawn','stun'].includes(e.st)&&hyp(e.x-q.x,e.z-q.z)<1.0)hurt(e,8,{kb:7,a:Math.atan2(e.x-q.x,e.z-q.z),kind:'blast',st:2})}}
    for(const q of S.W){for(const o of S.P)if(o.st==='ok'&&Math.abs(hyp(o.x-q.x,o.z-q.z)-q.r)<.5)hitProp(o,999);q.r+=CFG.foes.k.slam.v*dt;const d=hyp(q.x-p.x,q.z-p.z);if(!q.hit&&Math.abs(d-q.r)<.45&&p.y<.35){q.hit=true;damage(q.e,1)}}
    S.W=S.W.filter(q=>q.r<CFG.foes.k.slam.r);
    S.E=S.E.filter(e=>!e.gone);
    if(S.kcT>0&&(S.kcT-=dt)<=0)S.kc=0;
    S.style=Math.max(0,S.style-CFG.style.decay*dt*(S.phase==='play'?1:0));let r=0;CFG.style.th.forEach((t,i)=>{if(S.style>=t)r=i});if(r!==S.rank){if(r>S.rank)ev('rank',{r});S.rank=r}S.stats.max=Math.max(S.stats.max,r);
    // なみ
    if(S.phase==='play'){const n=S.E.filter(e=>e.hp>0).length;
      const nx=CFG.areas[S.area+1];
      if(!S.queue.length&&!n&&!S.go){S.waveT-=dt;if(S.waveT<=0){
        if(S.wi<A.waves.length){const w=A.waves[S.wi++];S.wave++;S.queue=[...w];S.sp=0;S.waveT=1.3;S.bossW=!!CFG.foes[w[0]].boss;S.bossK=w[0];ev('wave',{n:S.wave,boss:S.bossW,of:CFG.areas.reduce((a,q)=>a+(q.s===S.stage?q.waves.length:0),0)})}
        else if(nx&&!A.end){S.go=true;A.z0=nx.enter-1;ev('go',{n:S.area+1})}}}
      if(S.go&&p.z<nx.enter+.6){S.go=false;S.area++;S.wi=0;Object.assign(A,nx);S.waveT=.7;p.hp=Math.min(CFG.hero.hp,p.hp+CFG.heal);if(nx.warp){S.phase='warp';S.warpT=0;S.warped=false;p.act=null;ev('warp')}else{A.z1=Math.max(nx.z1,p.z);ev('area',{n:S.area})}}
      if(S.queue.length&&n<(S.bossW?4:CFG.maxAlive)){S.sp-=dt;if(S.sp<=0){spawn(S.queue.shift());S.sp=S.bossW?3.2:.35}}}
  };
  // つぎの面へ
  S.next=()=>{S.stage++;S.area=CFG.areas.findIndex(a=>a.s===S.stage);Object.assign(A,{end:false},CFG.areas[S.area]);Object.assign(S,{wave:-1,wi:0,waveT:1.3,queue:[],E:[],B:[],W:[],O:[],P:mkProps(S.stage),go:false,phase:'play',bt:0,after:0,stop:0,bossW:false,style:0,rank:0,kc:0,kcT:0,kcType:'',
    stats:{just:0,kill:0,max:0,melee:0,hits:0,taken:0,time:0,cont:0,boom:0,broke:0,chain:0}});Object.assign(p,{x:0,z:A.start,y:0,vx:0,vy:0,vz:0,air:false,act:null,t:0,hp:CFG.hero.hp,inv:1,yaw:PI,face:PI,tgt:null,fin:null,combo:0,aim:0});ev('area',{n:S.area})};
  S.debug={hitProp,guarded,gap,bait,spawn,just,threatened,pick,hurt,shotTime};
  return S}
