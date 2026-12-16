function starCrystal(){
 return `<svg viewBox="0 0 160 130">
 <ellipse cx="80" cy="110" rx="73" ry="16" fill="#352259"/>
 <ellipse cx="80" cy="105" rx="72" ry="15" fill="#ebc584"/>
 <ellipse cx="80" cy="103" rx="64" ry="12" fill="#49347e"/>
 ${[[-11,47,.55,-22],[78,46,.56,22],[0,0,1,0]].map(([x,y,k,r])=>`<g transform="translate(${x} ${y}) scale(${k}) rotate(${r} 80 100)">
 <path fill="#6241c0" d="M80 0L116 42 100 102 80 112 56 102 44 42Z"/>
 <path fill="#bb9bff" d="M80 0L44 42 66 54Z"/><path fill="#eee7ff" d="M80 0L66 54 98 43Z"/>
 <path fill="#8a66ef" d="M66 54L98 43 80 112Z"/><path fill="#3b268a" d="M98 43L116 42 100 102 80 112Z"/>
 <path fill="#d3faff" d="M44 42L66 54 80 112 60 84Z"/>
 <path fill="#fff5bd" d="M80 39L84 61 100 65 84 69 80 92 76 69 60 65 76 61Z"/></g>`).join('')}</svg>`
}
function createStarPattern({zone,me,b,dist,hurt,shoot,say,land}){
 let direction=1;
 function warn(a){
  switch(a.kind){
   case 'crown':
    say('별빛 탄환  ·  수정 뒤로 숨으세요');zone(me,64,a);break;
   case 'rain':
    say('무지개 폭격  ·  별 그림자를 피하세요');
    zone(me,98,a);
    for(let i=0;i<a.count-1;i++){
     const angle=elapsed+i*Math.PI*2/(a.count-1);
     zone({u:me.u+205*Math.cos(angle),v:me.v+155*Math.sin(angle)},94,a,.115*(i+1))
    }
    break;
   case 'groundWave':
    say(b.engine.phase===3?'태초의 파동  ·  두 번 점프하세요':'태초의 파동  ·  점프로 넘으세요');
    zone(b,90,a);
    if(b.engine.phase===3)zone(b,90,a,1.15);
    break;
   case 'sweep':
    direction*=-1;
    say('심판의 광선  ·  '+(direction>0?'왼쪽':'오른쪽')+'에서 오는 빛을 넘으세요');
    zone({u:direction>0?60:1540,v:552},66,{...a,direction});break;
   case 'burst':{
    const {p,end}=safeFieldRoute(me,b,land,dist);
    say('창세의 폭발  ·  첫 번째 푸른 별로 이동하세요');
    zone(p,132,a);zone(end,132,{...a,second:true},1.8);break
   }
  }
 }
 function cast(z,t,dt){
  const {a,el,r}=z;
  switch(a.kind){
   case 'crown':{
    const n=(a.count-1)/2+b.engine.phase-1;
    for(let j=-n;j<=n;j++)shoot(b,z,true,a.damage,j*a.spread);
    return false
   }
   case 'rain':
    if(t>=.44)return false;
    if(dist(me,z)<r)hurt(a.damage);
    return true;
   case 'groundWave':{
    const radius=r+t*555;
    el.style.width=2*radius+'px';el.style.height=2*radius/1.32+'px';
    if(Math.abs(dist(me,z)-radius)<32)hurt(a.damage);
    return radius<1200
   }
   case 'sweep':
    z.u+=a.direction*dt*735;el.style.left=z.u+'px';
    if(Math.abs(me.u-z.u)<r)hurt(a.damage);
    return z.u>0&&z.u<1600;
   case 'burst':
    if(t>=.42)return false;
    if(dist(me,z)>r)hurt(a.damage);
    return true
  }
 }
 return {warn,cast}
}
