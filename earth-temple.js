function earthCover(){
 return `<svg viewBox="0 0 160 130">
 <path fill="#333827" d="M3 111L30 91 38 20 78 1 122 18 133 89 157 112 88 128Z"/>
 <path fill="#596148" d="M34 94L41 22 88 32 93 109 63 120 7 111Z"/>
 <path fill="#959165" d="M38 20L76 4 120 19 88 32Z"/>
 <path fill="#a7b74f" d="M31 23L50 9 71 12 87 4 120 17 99 21 93 45 86 29 58 28 47 42 43 23Z"/>
 <path fill="#283f35" d="M46 86L49 34 80 40 83 92Z"/>
 <path fill="#8bffcf" d="M52 59L65 40 78 65 64 88Z"/>
 <path fill="#0e9672" d="M65 48L74 65 64 78 58 60Z"/>
 <path fill="#c3a261" d="M27 88L93 101 134 83 137 91 93 110 22 96Z"/>
 <path fill="#738636" d="M10 115L1 92 22 106 26 83 36 105 59 104 39 121ZM108 122L101 99 120 111 142 87 137 106 159 102 151 117Z"/></svg>`
}

function createTitanPattern({zone,me,b,dist,hurt,say,land}){
 function dropGuard(){
  b.guardUntil=0;b.el.classList.remove('earth-shield')
 }
 function defend(power,kind){
  if(!(elapsed<b.guardUntil))return power;
  if(kind!=='quake')return power*.25;
  dropGuard();say('절대 방어 파괴!  ·  지금 공격하세요');
  return power
 }
 function pose(clock,charge){
  if(b.guardUntil&&elapsed>=b.guardUntil)dropGuard();
  const step=Math.sin(clock*5);
  b.img.style.transform='translateY('+(-Math.abs(step)*6)+'px) rotate('+step*3+'deg) scale('+(1+.09*charge)+','+(1-.13*charge)+')'
 }
 // Find a reachable strip on the same side of any intervening pillar.
 function refuge(){
  for(const offset of [292,212,154,100,0]){
   for(const sign of (me.u<800?[1,-1]:[-1,1])){
    const u=me.u+sign*offset;
    if(land.clear(me.u,me.v,u,me.v)&&dist({u,v:me.v},b)>142)return u
   }
  }
  return me.u
 }
 function warn(a){
  const phase=b.engine.phase;
  switch(a.kind){
   case 'groundWave':
    say(phase===3?'연속 지진  ·  두 번 점프하세요':'대지의 지진  ·  파동을 점프로 넘으세요');
    zone(b,74,a);
    if(phase===3)zone(b,74,a,1.18);
    break;
   case 'columns':
    say('암석 충격파  ·  기둥 사이로 피하세요');
    for(let j=-1;j<=1;j++)zone({u:me.u+j*286,v:582},80+phase*4,a,Math.abs(j)*.24);
    break;
   case 'guard':
    say('절대 방어 준비  ·  가까이 다가가세요');zone(b,158,a);break;
   case 'zones':
    say('지각 붕괴  ·  갈라지는 땅을 벗어나세요');
    zone(me,134,a);
    for(let j=0;j<a.zones;j++){
     const angle=elapsed+j*2*Math.PI/a.zones;
     zone({u:me.u+227*Math.cos(angle),v:me.v+172*Math.sin(angle)},119,a,.22*(j+1))
    }
    break;
   case 'burst':
    say('대지의 분노  ·  초록 길 안에 머무르세요');
    zone({u:refuge(),v:582},148-phase*12,a);break
  }
 }
 function cast(z,t){
  const {el,a,r}=z;
  switch(a.kind){
   case 'guard':
    b.guardUntil=elapsed+a.duration;
    b.el.classList.add('earth-shield');
    say('피해 75% 감소  ·  근접 ↓↓ 땅울림으로 파괴');return false;
   case 'groundWave':{
    const radius=r+t*(487+b.engine.phase*38);
    el.style.width=2*radius+'px';el.style.height=2*radius/1.32+'px';
    if(Math.abs(dist(me,z)-radius)<34)hurt(a.damage);
    return radius<1150
   }
   case 'burst':
    if(t>=.98)return false;
    if(Math.abs(me.u-z.u)>r)hurt(a.damage);
    return true;
   case 'columns':
    if(t>=.68)return false;
    if(Math.abs(me.u-z.u)<r)hurt(a.damage);
    return true;
   case 'zones':
    if(t>=1.05)return false;
    if(dist(me,z)<r)hurt(a.damage);
    return true
  }
 }
 return {warn,cast,dropGuard,defend,pose}
}
