function eclipseAltar(){
 return `<svg viewBox="0 0 160 130" aria-hidden="true">
 <ellipse cx="80" cy="113" rx="78" ry="17" fill="#200e28" opacity=".7"/>
 <path d="M7 94L80 75 153 94V106L80 126 7 106Z" fill="#24142e" stroke="#bc7547" stroke-width="4"/>
 <path d="M7 94L80 72 153 94 80 113Z" fill="#82405a"/>
 <path d="M21 95L12 27 48 71 80 81 112 71 148 27 139 95 80 110Z" fill="#341a39" stroke="#f7ad64" stroke-width="5"/>
 <circle cx="80" cy="46" r="44" fill="#ff3975"/><circle cx="80" cy="46" r="37" fill="#250f2f" stroke="#ffdf91" stroke-width="5"/>
 <path d="M80 10L90 37 118 46 90 55 80 82 70 55 42 46 70 37Z" fill="#ff4f87"/><path d="M80 24L88 46 80 68 72 46Z" fill="#fff7bd"/></svg>`
}
function createChaosPattern({zone,me,b,dist,hurt,shoot,say,land}){
 const depth=1.32;
 function warn(a){
  const phase=b.engine.phase;
  switch(a.kind){
   case 'crown':
    say('암흑 탄환 · 제단 뒤로 숨으세요');zone(me,66,a);break;
   case 'columns':{
    say('그림자 기둥 · 붉은 원을 벗어나세요');
    const points=[{u:me.u,v:me.v}],start=Math.atan2((575-me.v)*depth,800-me.u);
    for(const radius of [215,390,570]){
     for(let i=0;i<16&&points.length<a.count+phase-1;i++){
      const angle=start+i*Math.PI*7/8;
      const p={u:me.u+radius*Math.cos(angle),v:me.v+radius*Math.sin(angle)/depth};
      if(land.free(p.u,p.v)&&points.every(q=>dist(p,q)>186))points.push(p)
     }
    }
    points.forEach((p,i)=>zone(p,100,a,i*.16));break
   }
   case 'groundWave':
    say(phase===3?'태초의 파동 · 두 번 점프하세요':'태초의 파동 · 점프로 넘으세요');
    zone(b,95,a);if(phase===3)zone(b,95,a,1.06);break;
   case 'sweep':{
    say(phase===3?'심연 광선 · 십자 경로를 피하세요':'심연 광선 · 선 밖으로 피하세요');
    const angle=Math.atan2((me.v-b.v)*depth,me.u-b.u);
    zone(b,48,{...a,angle});
    if(phase===3)zone(b,48,{...a,angle:angle+Math.PI/2});
    break
   }
   case 'burst':
    say('혼돈 폭발 · 금빛 띠 위에 서세요');
    zone(me,392-phase*16,{...a,inner:145+phase*12});break
  }
 }
 function decorate(el,a){
  if(a.kind==='sweep'){
   el.style.width='2800px';el.style.height='96px';
   el.style.transformOrigin='center';
   el.style.transform='translate(-50%,-50%) scaleY('+(1/depth)+') rotate('+a.angle+'rad)'
  }else if(a.kind==='burst'){
   el.style.setProperty('--core',200*a.inner/parseFloat(el.style.width)+'%')
  }
 }
 function cast(z,t){
  const {a,el,r}=z,d=dist(me,z);
  switch(a.kind){
   case 'crown':{
    const n=a.count+2*b.engine.phase-1;
    for(let j=0;j<n;j++)shoot(b,z,true,a.damage,(j-(n-1)/2)*.235);
    return false
   }
   case 'columns':
    if(d<r)hurt(a.damage);return t<.58;
   case 'groundWave':{
    const radius=r+t*605;
    el.style.width=2*radius+'px';el.style.height=2*radius/depth+'px';
    if(Math.abs(d-radius)<30)hurt(a.damage);
    return radius<1480
   }
   case 'sweep':
    if(Math.abs((me.v-z.v)*depth*Math.cos(a.angle)-(me.u-z.u)*Math.sin(a.angle))<r)hurt(a.damage);
    return t<.68;
   case 'burst':
    if(d<a.inner||d>r)hurt(a.damage);
    return t<.77
  }
  return false
 }
 return {warn,cast,decorate}
}
