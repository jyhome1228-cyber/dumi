// The reef footprint matches the cover rectangles in openGrove.
function reefCover(){
 return '<svg viewBox="0 0 160 130"><path fill="#113151" d="M6 108L25 57 70 38 116 42 156 99 123 122 51 123Z"/><path fill="#1d6584" d="M6 108L26 54 88 52 65 110Z"/><path fill="#369fac" d="M26 54L58 33 115 35 132 64 85 77Z"/><path fill="#54d9cd" d="M26 54L57 30 115 35 83 59Z"/><path fill="#1b4d74" d="M65 110L85 77 132 64 116 94Z"/><path fill="#ff878e" d="M54 66Q54 46 35 35T28 8Q34 30 51 32Q43 2 58 4Q55 31 64 33Q85 21 77 6Q100 21 72 42L66 66Z"/><path fill="#ffc1a5" d="M52 34Q46 8 58 4Q54 24 60 39L58 54Z"/><path fill="#5ef3cf" d="M100 64L92 30 101 19 110 30 108 51 122 19 132 17 134 30 114 65Z"/><path fill="#168687" d="M19 119Q16 90 5 83Q24 82 27 97Q29 70 48 67L36 105 62 88 44 121ZM114 121Q115 98 101 93Q120 91 128 109Q146 74 157 78L142 113Z"/><g fill="#ffbf84"><circle cx="74" cy="99" r="10"/><circle cx="87" cy="93" r="8"/><circle cx="90" cy="106" r="6"/></g></svg>'
}
function createTide({zone,me,b,move,canPull,dist,hurt,shoot,say}){
 let direction=1;
 function warn(a){
  switch(a.kind){
   case 'crown':
    say('물의 구체  ·  산호 뒤로 숨으세요');zone(me,66,a);break;
   case 'columns':
    say('심해의 촉수  ·  발밑의 그림자를 피하세요');
    for(let j=-1;j<=1;j++)zone({u:me.u+j*166,v:me.v+j*52*direction},108,a,.13*Math.abs(j));
    break;
   case 'groundWave':
    direction*=-1;
    say(direction>0?'해일  ↓  위에서 밀려옵니다':'해일  ↑  아래에서 밀려옵니다');
    zone({u:800,v:direction>0?260:851},60,a);
    break;
   case 'pullZone':
    say('소용돌이  ·  바깥으로 돌격하세요');zone(me,240,a);break;
   case 'burst':
    say('심해 분출  ·  붉은 원을 벗어나세요');
    zone(me,147,a);
    for(let i=0;i<4;i++){
     const angle=i*Math.PI/2+.5;
     zone({u:me.u+292*Math.cos(angle),v:me.v+220*Math.sin(angle)},121,a,.33)
    }
  }
 }
 function cast(z,t,dt){
  const {el,a}=z;
  if(a.kind==='crown'){
   const n=b.engine.phase+2;
   for(let i=-n;i<=n;i++)shoot(b,z,true,a.damage,i*.18);
   return false
  }
  if(a.kind==='groundWave'){
   const v=z.v+direction*t*430;
   el.style.top=v+'px';
   if(Math.abs(me.v-v)<39)hurt(a.damage);
   return v>195&&v<915
  }
  const d=dist(me,z);
  if(a.kind==='pullZone'){
   if(t>=a.duration)return false;
   if(d<z.r&&canPull()){
    const step=Math.min(1,dt*180/Math.max(1,d));
    move(me,(z.u-me.u)*step,(z.v-me.v)*step);
    if(d<93)hurt(a.damage)
   }
   return true
  }
  if(t>.62)return false;
  if(d<z.r)hurt(a.damage);
  return true
 }
 return {warn,cast}
}
