export const VERSION='2026-12-29b';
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
    k:{hp:900,scale:1.72,run:2.9,ring:3.7,r:.75,k:1.2,boss:true,claw:claw(.74,.2,3,.85,2.05),slam:{wind:.95,rec:1.2,v:7.5,r:8.5}}},
  // 撃つと 敵をふきとばす物：r=とどく広さ
  props:{car:{hx:.9,hz:2.1,hp:54,r:3.7,dmg:80,kb:11},hyd:{hx:.2,hz:.2,hp:16,r:2.7,dmg:20,kb:9,jet:4.5},vend:{hx:.52,hz:.42,hp:36,r:3.1,dmg:60,kb:10}},
  level:[ // かんたん・ふつう・ほんき
    {dmg:5,just:.7,tok:1,rest:1.5,hp:.85,buf:.2},
    {dmg:8,just:.46,tok:2,rest:1.0,hp:1,buf:.1},
    {dmg:14,just:.28,tok:3,rest:.55,hp:1.25,buf:.02}],
  // 場所：路地 → 地下鉄の入口 → ホーム。x,z0,z1=動ける広さ、start=入る位置、waves=出てくる敵
  areas:[
    {id:'roji',x:3.9,z0:-9,z1:7,waves:['sss','sgss','gsssg'],props:[['car',2.95,-1.6],['hyd',-3.3,.6],['car',-2.95,-6.4]]},
    {id:'iriguchi',x:3.9,z0:-24.5,z1:-9.5,enter:-11,waves:['bss','gsgsss','bgssg'],props:[['hyd',3.3,-12.6],['car',-2.95,-15.4],['car',2.95,-20.4],['vend',-3.4,-21.6]]},
    {id:'homu',x:3.7,z0:-13,z1:6,enter:-24.2,warp:true,start:4.6,waves:['ssssgg','bsgbs','kssss'],props:[['vend',3.2,-.6],['vend',-3.2,-5.2],['vend',3.2,-9.8]]}],
  heal:25,maxAlive:6,
  cam:{fov:38,back:7.2,up:3.05,look:1.15,ahead:2.2},
};
