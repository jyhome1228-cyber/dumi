const skyPillars=[[415,526,148],[1190,632,150]];
function skyPillarArt(){
 return '<svg viewBox="0 0 160 130"><path fill="#48538b" d="M8 94L80 71 152 94V110L80 129 8 110Z"/><path fill="#b5c7ec" d="M8 94L80 71 152 94 80 114Z"/><path fill="#eeb75b" d="M18 86H142V96L80 112 18 96Z"/><path fill="#6877b2" d="M31 23H129V91L80 103 31 91Z"/><path fill="#f4f4ff" d="M31 23L80 34V103L31 91Z"/><path fill="#b5c4e8" d="M42 33L53 36V91L42 88ZM60 38L71 41V95L60 92Z"/><path fill="#c59241" d="M14 17L80 4 146 17V32L80 47 14 32Z"/><path fill="#fff5cd" d="M14 17L80 1 146 17 80 33Z"/><path fill="#99a9df" d="M29 17L80 6 131 17 80 28Z"/><path fill="#ffda84" d="M80 35L103 60 80 87 57 60Z"/><path fill="#3774cc" d="M80 43L95 60 80 78 65 60Z"/><path fill="#94f9ff" d="M80 43L80 61 65 60Z"/></svg>'
}
function createSkyWind({node,field,me,move,root}){
 const {gustEvery,gustDuration,gust}=DumiExpansion.byStage(9).field;
 const tag=node('sky-wind',root),flow=node('sky-flow',field);
 tag.hidden=flow.hidden=true;
 for(let i=0;i<12;i++){
  const w=node('sky-stream',flow);
  w.style.top=(330+i*41)+'px';w.style.animationDelay=-i*.37+'s'
 }
 return (dt,immune)=>{
  const cycle=Math.floor((elapsed+1.5)/gustEvery),t=elapsed-cycle*gustEvery;
  const dir=cycle%2?1:-1;
  const idle=!cycle||t>=gustDuration||!!field.querySelector('.sky-zone.burst');
  tag.hidden=idle;flow.hidden=idle||t<0;
  if(idle)return;
  const sheltered=skyPillars.some(([x,y])=>(me.u-x)*dir>0&&(me.u-x)*dir<350&&me.v>y-78&&me.v<y+19);
  const text=t<0?'돌풍 예고':sheltered?'기둥 뒤 · 안전':'돌풍';
  const label=dir>0?text+'  →': '←  '+text;
  if(tag.textContent!==label)tag.textContent=label;
  flow.style.transform='scaleX('+dir+')';
  if(!immune&&!sheltered&&t>=0)move(me,dir*gust*1600*dt,0)
 }
}
 // The eye follows a clear segment on the floor, even beside a pillar.
 function safeFieldRoute(me,b,land,dist){
  const a=Math.atan2((550-me.v)*1.32,800-me.u);
  for(const length of [420,310,210]){
   for(let i=0;i<24;i++){
    const angle=a+Math.ceil(i/2)*(i%2?1:-1)*Math.PI/12;
    const du=length*Math.cos(angle),dv=length*Math.sin(angle)/1.32;
    if(!land.clear(me.u,me.v,me.u+du,me.v+dv))continue;
    const p={u:me.u+du*.44,v:me.v+dv*.44},end={u:me.u+du,v:me.v+dv};
    if(dist(p,b)>155&&dist(end,b)>155&&dist({u:p.u+du*.28,v:p.v+dv*.28},b)>155)return {p,end}
   }
  }
  return {p:{u:me.u,v:me.v},end:{u:me.u,v:me.v}}
 }
function createSkyPattern({zone,me,b,dist,hurt,shoot,say,land}){
 function warn(a){
  switch(a.kind){
   case 'crown':
    say('초승달 칼날  ·  기둥 뒤로 숨으세요');zone(me,60,a);break;
   case 'fan':
    say('바람 가르기  ·  칼날 사이로 피하세요');zone(b,110,a);break;
   case 'movingZone':
    say('회오리바람  ·  멈추지 말고 이동하세요');zone(me,121,a);break;
   case 'rain':
    say('깃털 폭격  ·  보랏빛 그림자를 피하세요');
    zone(me,91,a);
    for(let i=0;i<5;i++){
     const angle=i*Math.PI*2/5+elapsed;
     zone({u:me.u+212*Math.cos(angle),v:me.v+161*Math.sin(angle)},90,a,.12*(i+1))
    }
    break;
   case 'burst':{
    const {p,end}=safeFieldRoute(me,b,land,dist);
    say('천공의 폭풍  ·  푸른 원을 따라가세요');
    zone(p,137,{...a,p,end});break
   }
  }
 }
 function cast(z,t,dt){
  const {el,a,r}=z;
  switch(a.kind){
   case 'crown':
    for(let j=-1-b.engine.phase;j<=1+b.engine.phase;j++)shoot(b,z,true,a.damage,j*.16);
    return false;
   case 'fan':
    if(!z.fired){
     z.fired=true;
     z.angle=Math.atan2(me.v-b.v,me.u-b.u);
     for(let j=-2;j<=2;j++)shoot(b,{u:z.u+Math.cos(z.angle),v:z.v+Math.sin(z.angle)},true,a.damage,j*.42)
    }
    if(t<.43)return true;
    for(let j=-2;j<2;j++)shoot(b,{u:z.u+Math.cos(z.angle),v:z.v+Math.sin(z.angle)},true,a.damage,(j+.5)*.42);
    return false;
   case 'movingZone':{
    if(t>=a.duration)return false;
    const f=Math.min(1,dt*(122+22*b.engine.phase)/Math.max(1,dist(me,z)));
    z.u+=(me.u-z.u)*f;z.v+=(me.v-z.v)*f;break
   }
   case 'burst':{
    if(t>=2.2)return false;
    const k=(1-Math.cos(Math.PI*t/2.2))/2;
    z.u=a.p.u+(a.end.u-a.p.u)*k;z.v=a.p.v+(a.end.v-a.p.v)*k;break
   }
   default:if(t>=.48)return false
  }
  el.style.left=z.u+'px';el.style.top=z.v+'px';
  if(a.kind==='burst'){
   if(!z.hit&&dist(me,z)>r){const before=state.hp;hurt(a.damage);z.hit=state.hp<before}
  }else if(dist(me,z)<r)hurt(a.damage);
  return true
 }
 return {warn,cast}
}
