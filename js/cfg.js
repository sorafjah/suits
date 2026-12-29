export const VERSION='2026-12-29d';
// 調整値はここ
const claw=(wind,dash,len,rec,reach)=>({wind,dash,len,rec,reach});
export const CFG={
  hero:{hp:100,run:5.6,aim:3.6,acc:38,turn:16,jump:6.3,g:15.5,hang:.42,airAcc:16},
  gun:{gap:.125,dmg:9,range:15,push:.5},
  melee:{range:2.0,step:[ {d:.27,hit:.085,dmg:24,kb:2.2,stop:.05},{d:.33,hit:.12,dmg:28,kb:3,stop:.06},{d:.56,hit:.24,dmg:48,kb:9,stop:.12} ]},
  dodge:{d:.52,len:3.5,inv0:0,inv1:.36,cool:.1},
  slow:{world:.055,hero:.85,time:2.3,shots:16,gap:.1,dmg:30,hold:.42},   // ギリギリよけ → 時間がとまる → 弾をためる → いっせいに当たる
  special:{hold:.4,d:2.7,world:.3,dmg:17,n:11,r:13},
  gauge:{dmg:.085,just:16,kill:2.5},
  style:{decay:5.5,th:[0,14,32,54,78,100],names:['D','C','B','A','S','SS']},
  // 敵：s=すばやい小型 g=遠くから撃つ b=弾をはじく大型 k=おやだま
  foes:{
    s:{hp:40,scale:.76,run:6.0,ring:2.9,r:.32,k:.6,leapP:.5,claw:claw(.55,.16,2.4,.65,1.15),leap:{wind:.62,fly:.46,rec:.85,reach:1.15}},
    g:{hp:62,scale:1.04,run:3.7,ring:7.2,r:.42,k:.9,shot:{wind:.95,rec:1.2,v:11,r:.55}},
    b:{hp:190,scale:1.36,run:2.7,ring:3.1,r:.62,k:1.5,guard:.12,mguard:.45,stun:2.5,claw:claw(.85,.2,2.9,1.55,1.75)},
    // ボス：r=1面 弾をはじいて突進 u=2面 おうぎ形に撃つ k=3面 おやだま
    r:{hp:560,scale:1.9,run:2.8,ring:4.2,r:.85,k:1.3,boss:true,guard:.12,mguard:.5,stun:3.2,at:[['rush',.62],['claw',1]],rush:{wind:1.05,len:9,v:13,rec:2.0,reach:1.45},claw:claw(.85,.2,3,1.4,2.1)},
    u:{hp:900,scale:1.7,run:3.3,ring:6.2,r:.7,k:1.0,boss:true,at:[['fan',.6],['leap',1]],fan:{wind:1.0,rec:1.3,v:9.5,r:.5,n:5,sp:.34},leap:{wind:.75,fly:.55,rec:1.1,reach:1.9}},
    k:{hp:1250,scale:1.8,run:3.0,ring:3.9,r:.75,k:1.1,boss:true,at:[['slam',.34],['fan',.56],['claw',1]],fan:{wind:.9,rec:1.0,v:10,r:.5,n:3,sp:.42},claw:claw(.72,.2,3,.85,2.1),slam:{wind:.95,rec:1.2,v:7.5,r:8.5}}},
  // 撃つと 敵をふきとばす物：r=とどく広さ
  props:{car:{hx:.92,hz:2.2,hp:36,r:3.9,dmg:85,kb:12},hyd:{hx:.2,hz:.2,hp:16,r:2.7,dmg:20,kb:9,jet:4.5},vend:{hx:.52,hz:.42,hp:30,r:3.1,dmg:60,kb:10},drum:{hx:.31,hz:.31,hp:14,r:3.0,dmg:55,kb:11},kiosk:{hx:1.0,hz:.7,hp:45,r:3.3,dmg:60,kb:10},crate:{hx:.5,hz:.5,hp:18,r:0,dmg:0,kb:0}},
  level:[ // かんたん・ふつう・ほんき
    {dmg:5,just:.7,tok:1,rest:1.5,hp:.85,buf:.2},
    {dmg:8,just:.46,tok:2,rest:1.0,hp:1,buf:.1},
    {dmg:14,just:.28,tok:3,rest:.55,hp:1.25,buf:.02}],
  // 面：0=路地 1=地下鉄のホーム 2=走る電車の上。x,z0,z1=動ける広さ、start=入る位置、waves=出てくる敵、end=面のおわり（ボス）
  areas:[
    {id:'roji',s:0,x:3.9,z0:-9,z1:7,start:3.4,waves:['sss','sgss'],props:[['car',2.9,-1.6],['hyd',-3.3,.6],['crate',-3.3,-2.6],['car',-2.9,-6.6]]},
    {id:'iriguchi',s:0,end:true,x:3.9,z0:-24.5,z1:-9.5,enter:-11,waves:['bss','gsgsss','rssss'],props:[['hyd',3.3,-12.6],['car',-2.9,-15.2],['car',2.9,-19.6],['vend',-3.4,-21.6]]},
    {id:'homu',s:1,end:true,x:3.7,z0:-14,z1:6,start:4.6,waves:['ssgs','bsgs','ssssgg','ussss'],props:[['vend',3.2,1.2],['crate',-3.1,1.4],['kiosk',-2.5,-3.4],['vend',3.2,-5.6],['drum',-3.2,-8.2],['drum',-2.5,-8.7],['vend',3.2,-11.6]]},
    {id:'densha',s:2,end:true,x:3.5,z0:-13,z1:6,start:4.2,waves:['sssss','gsgss','bsbgs','kssssss'],props:[['drum',3.0,1.0],['crate',-2.9,1.6],['drum',-3.0,-2.6],['drum',-2.3,-3.0],['crate',2.9,-3.8],['drum',3.0,-6.8],['drum',2.4,-7.4],['crate',-2.8,-8.0],['drum',-3.0,-11.2]]}],
  combo:{t:3.5,pts:60,same:2},   // こわしコンボ：t秒いないに つぎを こわすと つづく。pts×コンボ数、同じ物が続くと same倍
  heal:25,maxAlive:6,
  cam:{fov:38,back:7.2,up:3.05,look:1.15,ahead:2.2},
};
