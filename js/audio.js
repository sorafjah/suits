// 音はすべて その場で合成
let X=null,out,mus,mf,sfx,nb,on=true,intens=0,playing=false,slow=false,next=0,step=0,tm=null;
const mt=n=>440*Math.pow(2,(n-69)/12);
export function unlock(){if(!X){const C=window.AudioContext||window.webkitAudioContext;if(!C)return;X=new C();const c=X.createDynamicsCompressor();c.threshold.value=-15;c.ratio.value=5;c.attack.value=.003;c.release.value=.18;out=X.createGain();out.gain.value=on?.85:0;c.connect(out);out.connect(X.destination);
    mus=X.createGain();mus.gain.value=.5;mf=X.createBiquadFilter();mf.type='lowpass';mf.frequency.value=16000;mus.connect(mf);mf.connect(c);sfx=X.createGain();sfx.gain.value=.95;sfx.connect(c);
    nb=X.createBuffer(1,X.sampleRate*1.5,X.sampleRate);const d=nb.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
    // 響き
    const ir=X.createBuffer(2,X.sampleRate*1.3,X.sampleRate);for(let k=0;k<2;k++){const q=ir.getChannelData(k);for(let i=0;i<q.length;i++)q[i]=(Math.random()*2-1)*Math.pow(1-i/q.length,3.4)}
    rev=X.createConvolver();rev.buffer=ir;const rg=X.createGain();rg.gain.value=.34;rev.connect(rg);rg.connect(c);rain();tm=setInterval(sched,60)}
  if(X.state!=='running')X.resume()}
let rev,rainG,rideG,under=0;
export const setOn=v=>{on=v;if(out)out.gain.setTargetAtTime(v?.85:0,X.currentTime,.02)},isOn=()=>on,suspend=h=>{if(X)h?X.suspend():X.resume()};
function rain(){const s=X.createBufferSource();s.buffer=nb;s.loop=true;const f=X.createBiquadFilter();f.type='highpass';f.frequency.value=2600;const g=rainG=X.createGain();g.gain.value=.028;s.connect(f);f.connect(g);g.connect(sfx);s.start();const s2=X.createBufferSource();s2.buffer=nb;s2.loop=true;s2.playbackRate.value=.3;const f2=X.createBiquadFilter();f2.type='bandpass';f2.frequency.value=420;const g2=X.createGain();g2.gain.value=.035;s2.connect(f2);f2.connect(g2);g2.connect(sfx);s2.start()}
const env=(g,t,a,v,d,s=0)=>{g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(v,t+a);g.gain.exponentialRampToValueAtTime(Math.max(.0001,s),t+a+d)};
function osc(ty,f0,f1,t,d,v,o={}){if(!X)return;const q=X.createOscillator(),g=X.createGain();q.type=ty;q.frequency.setValueAtTime(f0,t);if(f1!==f0)q.frequency.exponentialRampToValueAtTime(Math.max(10,f1),t+(o.sw||d));env(g,t,o.a||.002,v,d);let n=q;if(o.lp){const f=X.createBiquadFilter();f.type=o.ft||'lowpass';f.frequency.setValueAtTime(o.lp,t);if(o.lp2)f.frequency.exponentialRampToValueAtTime(o.lp2,t+d);f.Q.value=o.q||.7;q.connect(f);n=f}n.connect(g);g.connect(o.to||sfx);if(o.rv){const r=X.createGain();r.gain.value=o.rv;g.connect(r);r.connect(rev)}q.start(t);q.stop(t+d+.08);return q}
function noi(t,d,v,ty,f0,f1,o={}){if(!X)return;const s=X.createBufferSource(),f=X.createBiquadFilter(),g=X.createGain();s.buffer=nb;s.playbackRate.value=o.r||1;f.type=ty;f.frequency.setValueAtTime(f0,t);if(f1!==f0)f.frequency.exponentialRampToValueAtTime(f1,t+d);f.Q.value=o.q||.8;env(g,t,o.a||.001,v,d);s.connect(f);f.connect(g);g.connect(o.to||sfx);if(o.rv){const r=X.createGain();r.gain.value=o.rv;g.connect(r);r.connect(rev)}s.start(t,Math.random()*.8);s.stop(t+d+.05)}
const T=()=>X?X.currentTime:0,R=(a,b)=>a+Math.random()*(b-a);
export const se={
  shot(air){if(!X)return;const t=T(),p=R(.93,1.08);noi(t,.05,.62,'highpass',1500*p,900);noi(t,.17,.55,'lowpass',3400*p,320,{rv:.7});osc('sine',210*p,48,t,.13,.75);osc('square',1300*p,200,t,.018,.14);if(air)osc('sine',900,1700,t,.07,.05)},
  hold(n){if(!X)return;const t=T();noi(t,.03,.4,'highpass',3000,2000);osc('sine',130,60,t,.10,.45);osc('sine',mt(74+[0,3,7,10,12,15,19,22,24,27,31,34,36,39,43,46][n%16]),mt(74+[0,3,7,10,12,15,19,22,24,27,31,34,36,39,43,46][n%16]),t,.7,.085,{rv:1.2});noi(t,.35,.10,'bandpass',5200,1800,{q:3,rv:.8})},
  hit(k){if(!X)return;const t=T();noi(t,.06,.22*k,'bandpass',R(1500,2600),700,{q:1.5});osc('triangle',R(300,380),90,t,.07,.26*k)},
  melee(n){if(!X)return;const t=T();noi(t,.09,.75,'lowpass',2600,300,{rv:.35});osc('sine',150-n*18,38,t,.24+.07*n,.95);osc('square',95,40,t,.07,.24);if(n===2){noi(t+.01,.4,.45,'lowpass',1300,90,{rv:1});osc('sine',70,28,t,.5,.8)}},
  swing(n){if(!X)return;noi(T(),.16+.05*n,.26,'bandpass',600,2600-n*400,{q:1.4,a:.05})},
  dodge(){if(!X)return;noi(T(),.24,.34,'bandpass',500,2800,{q:1.1,a:.06});noi(T()+.05,.2,.10,'highpass',3000,5000)},
  just(){if(!X)return;const t=T();osc('sine',1500,34,t,.75,.75,{sw:.5});noi(t,.7,.4,'lowpass',7000,90,{rv:1});osc('sine',mt(86),mt(86),t,1.7,.12,{rv:1.5});osc('sine',mt(93),mt(93),t+.03,1.4,.07,{rv:1.5});osc('triangle',52,38,t,1.1,.7)},
  tick(){if(!X)return;const t=T();osc('sine',58,42,t,.16,.55);osc('sine',54,40,t+.17,.16,.35)},
  release(n){if(!X)return;const t=T();noi(t,.30,.55,'bandpass',300,6000,{q:.8,a:.12,rv:.6});osc('sine',45,190,t,.26,.45,{a:.1})},
  tburst(){if(!X)return;const t=T();noi(t,.12,.5,'lowpass',R(3000,5200),300,{rv:.6});osc('sine',R(170,220),42,t,.15,.6);osc('triangle',R(700,1200),200,t,.05,.15)},
  warn(b){if(!X)return;const t=T();osc('sawtooth',b?300:620,b?560:1480,t,.30,.13,{lp:3200,rv:.8,a:.02});osc('sine',b?900:2093,b?900:2093,t+.02,.32,.13,{rv:1});osc('square',b?70:180,b?110:320,t,.28,.10,{lp:900})},
  lunge(){if(!X)return;const t=T();noi(t,.2,.36,'bandpass',900,3200,{q:1,a:.03});osc('sawtooth',R(330,430),110,t,.28,.13,{lp:1500,lp2:400,rv:.5})},
  scream(b){if(!X)return;const t=T(),f=b?R(95,130):R(300,480);for(const k of[1,1.507,2.02])osc('sawtooth',f*k*1.6,f*k*.5,t,b?1.1:.42,.075,{lp:2200,lp2:500,q:5,rv:1})},
  die(b){if(!X)return;const t=T();se.scream(b);for(let i=0;i<7;i++)osc('sine',mt(86+[0,3,7,10,14,17,21][i]),mt(86+[0,3,7,10,14,17,21][i]),t+.08+i*.035,.5,.035,{rv:1.2});noi(t+.05,.7,.13,'highpass',4200,9000,{a:.1,rv:.7})},
  thud(b){if(!X)return;const t=T();osc('sine',b?80:120,30,t,b?.5:.18,b?1:.42);noi(t,b?.5:.14,b?.6:.2,'lowpass',b?900:700,80,{rv:b?1:.3})},
  hurt(){if(!X)return;const t=T();osc('sawtooth',210,60,t,.24,.34,{lp:900});noi(t,.18,.55,'lowpass',1800,200);osc('sine',90,34,t,.3,.8)},
  clang(){if(!X)return;const t=T(),f=R(1700,2300);osc('square',f,f*.97,t,.10,.07,{lp:5200});osc('sine',f*1.51,f*1.5,t,.22,.09,{rv:.5});noi(t,.03,.18,'highpass',5000,4000)},
  boom(k){if(!X)return;const t=T();osc('sine',k?120:95,24,t,.9,1.1);noi(t,.8,.95,'lowpass',k?4200:2600,70,{rv:1.1});noi(t,.08,.6,'highpass',1800,900);for(let i=0;i<5;i++)noi(t+.2+i*.09,.06,.10,'bandpass',R(1800,4200),900,{q:4,rv:.4})},
  water(){if(!X)return;const t=T();noi(t,4.2,.22,'bandpass',1800,900,{q:.5,a:.05});osc('sine',300,90,t,.25,.5);noi(t,.15,.5,'highpass',2500,1500)},
  eshot(){if(!X)return;const t=T();osc('sawtooth',900,160,t,.26,.17,{lp:2600,lp2:500,rv:.6});osc('sine',1400,300,t,.2,.16)},
  train(){if(!X)return;const t=T();noi(t,3.2,.30,'lowpass',900,300,{a:1.2});for(let i=0;i<9;i++)osc('sine',90,50,t+.5+i*.24+(i%2?.07:0),.09,.28)},
  amb(st){under=st;if(!X)return;rainG.gain.setTargetAtTime(st?.004:.028,X.currentTime,.2);if(!rideG){const s=X.createBufferSource(),f=X.createBiquadFilter();s.buffer=nb;s.loop=true;s.playbackRate.value=.35;f.type='lowpass';f.frequency.value=520;rideG=X.createGain();rideG.gain.value=0;s.connect(f);f.connect(rideG);rideG.connect(sfx);s.start()}rideG.gain.setTargetAtTime(st===2?.17:0,X.currentTime,.3)},
  junk(k){if(!X)return;const t=T();if(k===1){osc('triangle',R(900,1500),R(500,700),t,.09,.09);noi(t,.05,.08,'bandpass',3200,2000,{q:3})}else{noi(t,.09,.26,'bandpass',R(500,900),260,{q:1.3});osc('triangle',R(170,240),90,t,.08,.18)}},
  glass2(){if(!X)return;const t=T();noi(t+.03,.5,.30,'highpass',4200,7000,{rv:.6});for(let i=0;i<9;i++)osc('sine',R(2600,6200),R(2400,5000),t+.04+Math.random()*.4,.13,.035,{rv:.6})},
  jump(){if(!X)return;noi(T(),.16,.2,'bandpass',500,1500,{q:1,a:.03})},land(){if(!X)return;noi(T(),.12,.28,'lowpass',1500,200);noi(T()+.01,.22,.10,'highpass',2500,4500)},
  foot(r){if(!X)return;const t=T();noi(t,.045,.07+.06*r,'bandpass',R(700,1000),380,{q:1.2});noi(t+.01,.10,.035+.03*r,'highpass',3500,5500)},
  special(){if(!X)return;const t=T();osc('sine',40,320,t,.5,.5,{a:.2});noi(t,.5,.4,'bandpass',200,5000,{q:.8,a:.3,rv:1});osc('sawtooth',mt(38),mt(38),t+.5,1.2,.16,{lp:1800,lp2:200,rv:.6})},
  combo(n,same){if(!X)return;const t=T(),k=mt(69+Math.min(n,12)*2);osc('square',k,k,t,.12,.06,{rv:.4});if(same)osc('square',k*1.5,k*1.5,t+.07,.16,.06,{rv:.5})},
  rank(r){if(!X)return;const t=T();[0,7,12].forEach((k,i)=>osc('triangle',mt(62+r*2+k),mt(62+r*2+k),t+i*.045,.34,.10,{rv:.8}))},
  ui(){if(!X)return;osc('sine',880,1320,T(),.08,.14)},glass(){if(!X)return;osc('sine',3400,3300,T(),.5,.05,{rv:1.4});noi(T(),.05,.08,'highpass',4000,3000)},
  gauge(){if(!X)return;const t=T();osc('sine',mt(81),mt(81),t,.4,.1,{rv:1});osc('sine',mt(88),mt(88),t+.09,.6,.1,{rv:1})},
};
// ---- 曲：ベースのきいたジャズ＋電子音（戦いで 厚くなる） ----
export const music={start(){if(!X)return;playing=true;next=X.currentTime+.08;step=0},stop(){playing=false},level(v){intens=v},slow(v){if(!X||slow===v)return;slow=v;mf.frequency.cancelScheduledValues(X.currentTime);mf.frequency.setTargetAtTime(v?210:16000,X.currentTime,v?.05:.10);mus.gain.setTargetAtTime(v?.62:.5,X.currentTime,.1);if(rainG)rainG.gain.setTargetAtTime(v||under?.004:.028,X.currentTime,.05)}};
const CH=[[50,[60,65,69,76]],[46,[62,65,69,72]],[43,[58,62,65,69]],[45,[61,67,70,72]]],WK=[[0,0,7,10,12,10,7,5],[0,4,7,9,12,9,7,2],[0,3,7,10,14,10,7,3],[0,4,7,10,13,10,6,1]];
function sched(){if(!X||!playing||X.state!=='running')return;if(next<X.currentTime-.3)next=X.currentTime+.05;const bpm=124,s=60/bpm/4;
  while(next<X.currentTime+.17){const i=step%16,bar=Math.floor(step/16),c=bar%4,t=next+(i%2?s*.26:0),[r,ch]=CH[c],L=intens;
    if(i%2===0){const n=r-12+WK[c][i/2]-(WK[c][i/2]>10&&bar%2?12:0);osc('triangle',mt(n),mt(n)*.995,t,s*1.8,.50,{to:mus,lp:900,lp2:260});osc('sine',mt(n),mt(n),t,s*1.7,.34,{to:mus});if(L>.4)osc('sawtooth',mt(n),mt(n),t,s*1.1,.085,{to:mus,lp:700+L*900,lp2:180,q:5})}
    if(i%4===0||i%4===3&&i%8===7)noi(t,.10,.085,'highpass',7000,9000,{to:mus});if(i%8===4)noi(t,.05,.12,'highpass',6000,8000,{to:mus});
    if(L>.25){if(i===0||i===10||(L>.6&&i===6)){osc('sine',130,42,t,.20,.72,{to:mus});noi(t,.015,.2,'highpass',2000,2000,{to:mus})}if(i===4||i===12){noi(t,.15,.32,'bandpass',1900,1500,{to:mus,q:.6,rv:.3});osc('triangle',210,150,t,.09,.25,{to:mus})}if(L>.5&&i%2)noi(t,.03,.07,'highpass',8500,9000,{to:mus})}
    if(i===(bar%2?6:0)||(L>.55&&i===11)){for(const n of ch)osc('sine',mt(n),mt(n),t,.7,.05,{to:mus,rv:.6}),osc('triangle',mt(n)*2.003,mt(n)*2,t,.22,.014,{to:mus})}
    if(L>.62&&(bar%4===3?[0,3,6,10,12].includes(i):[3,10].includes(i)))for(const n of ch.slice(1))osc('sawtooth',mt(n),mt(n)*1.005,t,.15,.05,{to:mus,lp:900,lp2:3200,q:1.5,rv:.5,a:.015});
    if(L>.8){const a=ch[(i*3)%4]+12+(i%3?0:12);osc('square',mt(a),mt(a),t,.08,.020,{to:mus,lp:2600,rv:.6})}
    if(bar%8>=4&&L<.95&&[2,5,8].includes(i)&&bar%2===0){const n=ch[(i+bar)%4]+12;osc('triangle',mt(n),mt(n)*.997,t,.34,.05,{to:mus,lp:1800,rv:1,a:.02})}
    next+=s;step++}}
