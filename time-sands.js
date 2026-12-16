function desertCover(){
 return `<svg viewBox="0 0 160 130" aria-hidden="true">
 <path fill="#743e27" d="M7 96L80 77 153 96V109L80 129 7 109Z"/>
 <path fill="#ffd583" d="M7 96L80 77 153 96 80 116Z"/>
 <path fill="#a25b2c" d="M24 83L80 65 136 83V98L80 111 24 98Z"/>
 <path fill="#edaa55" d="M24 83L80 65 136 83 80 99Z"/>
 <path fill="#ac5d30" d="M42 30L80 4 118 30 124 84 80 97 36 84Z"/>
 <path fill="#fbc36a" d="M42 30L80 4V97L36 84Z"/>
 <path fill="#714526" d="M40 36L80 44 120 36 120 45 80 55 40 45Z"/>
 <path fill="#ffe7a1" d="M32 28L80 1 128 28 80 42Z"/>
 <path fill="#df8c35" d="M80 1L128 28 80 42Z"/>
 <path fill="#17596b" stroke="#ffe0a0" stroke-width="4" d="M80 26L103 56 80 86 57 56Z"/>
 <path fill="#4ee3de" d="M80 35L95 56 80 75 65 56Z"/>
 <path fill="#e4fff4" d="M80 35V56H65Z"/>
 <path fill="#145a73" d="M40 70L55 74V84L39 80ZM120 70L105 74V84L121 80Z"/></svg>`
}
function createChronoPattern({zone,me,b,dist,hurt,shoot,say,land,canPull,slow}){
 let dir=1;
 function warn(a){
  const phase=b.engine.phase;
  switch(a.kind){
   case 'crown':
    say('시간의 화살 · 석탑 뒤로 숨으세요');zone(me,62,a);break;
   case 'rain':{
    say('모래 낙하 · 붉은 원을 피하세요');
    zone(me,86,a);
    const n=a.count+phase-2;
    for(let i=0;i<n;i++){
     const angle=i*2*Math.PI/n+elapsed;
     const p={u:me.u+Math.cos(angle)*213,v:me.v+Math.sin(angle)*161};
     if(land.free(p.u,p.v))zone(p,86,a,.115*(i+1))
    }
    break
   }
   case 'slowZone':
    say('시간 정지 지대 · 돌격으로 탈출하세요');zone(me,184,a);
    if(phase===3)zone(b,139,a,.25);
    break;
   case 'sweep':{
    dir*=-1;
    const angle=Math.atan2((me.v-b.v)*1.32,me.u-b.u)-dir*Math.PI*.47;
    say('시계 광선 · '+(dir>0?'시계 방향':'반시계 방향')+' · 점프로 피하세요');
    zone(b,90,{...a,angle,dir});break
   }
   case 'burst':
    say('시간 붕괴 · 발밑의 시계 세 개를 피하세요');
    for(let i=0;i<a.zones;i++)zone(me,152,{...a,order:i+1},i*.64);
    break
  }
 }
 function decorate(el,a){
  if(a.kind==='sweep'){
   el.innerHTML='<i class="chrono-arm"></i>';
   el.style.setProperty('--angle',a.angle+'rad')
  }else if(a.kind==='burst'){
   el.hidden=a.order>1;el.innerHTML='<b>'+a.order+'</b>'
  }
 }
 function preview(z,t){
  const {a,el}=z;
  if(a.kind==='rain')el.style.setProperty('--drop',Math.min(0,t*360)+'px');
  // Each delayed mark locks the player's feet once, using the paused game clock.
  if(a.kind==='burst'&&el.hidden&&t>=-a.warning){
   z.u=me.u;z.v=me.v;el.style.left=z.u+'px';el.style.top=z.v+'px';el.hidden=false
  }
 }
 function cast(z,t){
  const {a,r,el}=z;
  if(a.kind==='crown'){
   const n=a.count+2*(b.engine.phase-1);
   for(let i=0;i<n;i++)shoot(b,z,true,a.damage,(i-(n-1)*.5)*a.spread);
   return false
  }
  if(a.kind==='sweep'){
   const life=b.engine.phase===3?2.1:2.5;
   const angle=a.angle+a.dir*Math.PI*1.52*t/life;
   el.style.setProperty('--angle',angle+'rad');
   // Undo the ground projection before measuring perpendicular distance to the hand.
   const x=me.u-z.u,y=(me.v-z.v)*1.32,c=Math.cos(angle),s=Math.sin(angle);
   if(x*c+y*s>=0&&Math.abs(y*c-x*s)<32)hurt(a.damage);
   return t<life
  }
  if(t>=(a.duration||.43))return false;
  if(dist(me,z)<r){
   hurt(a.damage);
   if(a.kind==='slowZone'&&canPull())slow()
  }
  return true
 }
 return {warn,decorate,preview,cast}
}
