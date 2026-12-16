const phoenixAltars=[[425,529,150],[1175,529,150]];
function phoenixAltarArt(){
 return `<svg viewBox="0 0 160 130">
 <path fill="#321827" d="M12 115L45 93 54 76 24 60 8 39 80 51 152 39 136 60 106 76 115 93 148 115 80 129Z"/>
 <path fill="#ad5933" d="M45 94L54 70 80 76 106 70 115 94 80 104Z"/>
 <path fill="#ffce76" d="M14 112L80 121 146 112 141 118 80 127 19 118ZM10 39L80 49 150 39 133 57 80 69 27 57ZM40 94L80 100 120 94 114 99 80 106 46 99Z"/>
 <path fill="#8d4336" d="M18 44L80 56 142 44 127 54 80 65 33 54Z"/>
 <path fill="#ffe290" d="M80 61L95 78 80 98 65 78Z"/><path fill="#ce2230" d="M80 68L89 78 80 91 71 78Z"/>
 <g class="altar-fire"><path fill="#ff5016" d="M40 45Q30 28 44 13Q47 32 63 25L80 0Q83 21 105 28L119 11Q115 28 122 45Q80 63 40 45Z"/>
 <path fill="#fff499" d="M51 45L55 30 67 39 80 15 94 38 108 29 107 46Q79 60 51 45Z"/></g></svg>`
}
function createPhoenixPattern({zone,me,b,dist,hurt,shoot,say}){
 const sanctuaries=phoenixAltars.map(([u,v])=>({u,v:v+121}));
 const radius=129;
 function revive(){
  b.reborn=true;
  b.hp=b.engine.hp=Math.ceil(b.maxHp*.22);
  b.engine.phase=3;b.el.dataset.phase=3;
  b.rebirthUntil=elapsed+1.3;
  b.engine.nextAt=elapsed+1.6;
  b.engine.nextUltimateAt=b.engine.nextAt;
  b.el.classList.add('rekindling');
  say('불사조 부활  ·  곧 불멸의 폭발!')
 }
 function recovering(){
  if(elapsed<b.rebirthUntil)return true;
  if(b.rebirthUntil){b.el.classList.remove('rekindling');b.rebirthUntil=0}
  return false
 }
 function warn(a){
  if(a.ultimate){
   say('불멸의 폭발  ·  화로 아래 푸른 문양으로!');
   sanctuaries.forEach((p,i)=>zone(p,radius,{...a,kind:'haven',primary:i===0}));
  }else if(a.kind==='regen'){
   say('불꽃의 재생  ·  피해 25로 회복 차단!');
   zone(b,162,{...a,initial:b.hp})
  }else if(a.kind==='crown'){
   say('화염구  ·  화로 뒤로 숨으세요');
   zone(me,64,a)
  }else if(a.kind==='burst'){
   say('화염 폭발  ·  붉은 원 밖으로!');
   const angle=Math.atan2((me.v-b.v)*1.32,me.u-b.u)+Math.PI/2;
   for(let j=-1;j<=1;j++)zone({u:me.u+j*222*Math.cos(angle),v:me.v+j*168*Math.sin(angle)},132,a,Math.abs(j)*.19)
  }else if(a.kind==='rain'){
   say('화염 깃털  ·  빈틈으로 이동하세요');
   zone(me,102,a);
   const count=a.count+b.engine.phase-2;
   for(let i=0;i<count;i++){
    const angle=elapsed+i*Math.PI*2/count;
    zone({u:me.u+235*Math.cos(angle),v:me.v+178*Math.sin(angle)},95,a,.13*i+.1)
   }
  }
 }
 function cast(z,t){
  const {a,r}=z;
  if(a.kind==='regen'){
   if(a.initial-b.hp>=25)say('재생 차단 성공!');
   else{
    const ceiling=DumiExpansion.phaseCaps(b.maxHp).slice(b.engine.phase-1).reduce((x,y)=>x+y,0);
    const gain=Math.min(a.heal,ceiling-b.hp);
    b.hp=b.engine.hp=b.hp+gain;
    if(gain>0)say('듀피닉스  ·  체력 +'+Math.round(gain))
   }
   return false
  }
  if(a.kind==='crown'){
   const n=(a.count-1)/2+b.engine.phase;
   for(let j=-n;j<=n;j++)shoot(b,z,true,a.damage,j*a.spread);
   return false
  }
  if(a.kind==='haven'){
   if(t>=.85)return false;
   if(a.primary&&!sanctuaries.some(p=>dist(me,p)<=radius))hurt(a.damage);
   return true
  }
  if(t>=(a.kind==='burst'?1.24:.76))return false;
  if(dist(me,z)<r)hurt(a.damage);
  return true
 }
 return {warn,cast,revive,recovering}
}
