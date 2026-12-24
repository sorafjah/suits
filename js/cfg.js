export const VERSION='2026-12-25b';
// 調整値はここ
export const CFG={
  arena:{x:5.4,z0:-13,z1:7},
  hero:{hp:100,run:5.6,aim:3.6,acc:38,turn:16,jump:6.3,g:15.5,hang:.42,airAcc:16},
  gun:{gap:.125,dmg:9,range:15,push:.5},
  melee:{range:2.0,step:[ {d:.27,hit:.085,dmg:24,kb:2.2,stop:.05},{d:.33,hit:.12,dmg:28,kb:3,stop:.06},{d:.56,hit:.24,dmg:48,kb:9,stop:.12} ]},
  dodge:{d:.52,len:3.5,inv0:0,inv1:.36,cool:.1},
  slow:{world:.055,hero:.85,time:2.3,shots:16,gap:.1,dmg:30,hold:.42},   // ギリギリよけ → 時間がとまる → 弾をためる → いっせいに当たる
  special:{hold:.4,d:2.7,world:.3,dmg:17,n:11,r:13},
  gauge:{dmg:.085,just:16,kill:2.5},
  style:{decay:5.5,th:[0,14,32,54,78,100],names:['D','C','B','A','S','SS']},
  alien:{hp:78,run:4.4,ring:3.3,r:.42,claw:{wind:.62,dash:.17,len:2.6,rec:.75,reach:1.35},leap:{wind:.72,fly:.52,rec:.95,reach:1.35}},
  boss:{hp:780,scale:1.6,run:2.9,ring:3.6,r:.7,claw:{wind:.72,dash:.2,len:3,rec:.8,reach:2.0},slam:{wind:.95,rec:1.15,v:7.5,r:8.5}},
  level:[ // かんたん・ふつう・ほんき
    {dmg:5,just:.7,tok:1,rest:1.5,hp:.85,buf:.2},
    {dmg:9,just:.46,tok:2,rest:1.0,hp:1,buf:.1},
    {dmg:16,just:.28,tok:3,rest:.55,hp:1.25,buf:.02}],
  waves:[[3,0],[5,0],[7,0],[8,0],[10,0],[6,1]],maxAlive:5,
  cam:{fov:38,back:7.2,up:3.05,look:1.15,ahead:2.2},
};
