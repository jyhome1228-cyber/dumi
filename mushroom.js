// Cover and hazards share the field's foot coordinates and 1.32 depth ratio.
function mushroomCover(){
 return '<svg viewBox="0 0 160 130" aria-hidden="true"><ellipse cx="80" cy="116" rx="74" ry="12" fill="#203b30" opacity=".65"/>'+
 [[7,44,.63],[105,58,.5],[32,0,.98]].map(([x,y,k])=>`<g transform="translate(${x} ${y}) scale(${k})">
 <path fill="#71435f" d="M39 50Q38 84 26 104C13 129 91 129 79 103Q65 81 66 50Z"/>
 <path fill="#f7cdac" d="M43 55Q42 86 30 104Q25 116 52 116L65 114Q54 102 57 56Z"/>
 <path fill="#fff1cf" d="M46 73Q43 94 35 109L43 110Q51 95 52 74Z"/>
 <ellipse cx="51" cy="55" rx="49" ry="21" fill="#c68083"/>
 <ellipse cx="51" cy="53" rx="46" ry="18" fill="#ffdfae"/>
 <path stroke="#dd957e" stroke-width="3" d="M14 56L36 59M26 66L42 59M52 70V56M73 67L62 58M93 57L69 58"/>
 <path fill="#923149" d="M2 56C2 28 27 4 52 4S99 32 100 56Q100 67 84 61Q50 47 17 62Q1 69 2 56"/>
 <path fill="#ed5d55" d="M4 53C8 28 29 5 52 5Q84 8 96 53Q54 37 4 57Z"/>
 <path fill="#ff9473" d="M16 38Q33 1 61 10Q42 11 31 29Z"/>
 <g fill="#fff3d2"><ellipse cx="49" cy="20" rx="13" ry="8"/><ellipse cx="23" cy="40" rx="8" ry="5"/><ellipse cx="73" cy="36" rx="10" ry="7"/><circle cx="48" cy="40" r="4"/></g></g>`).join('')+'</svg>'
}
function createMycoPattern({zone,me,b,dist,hurt,shoot,say,land,canPull,slow}){
 const point=(origin,r,t)=>({u:origin.u+Math.cos(t)*r,v:origin.v+Math.sin(t)*r/1.32});
 // Choose free points around the player, keeping a walkable gap between blasts.
 function scatter(a,count,r,spacing){
  const ring=[{u:me.u,v:me.v}],base=Math.atan2((540-me.v)*1.32,800-me.u);
  for(let i=0;i<16&&ring.length<count;i++){
   const p=point(me,spacing,base+((i*7)%16)*Math.PI/8);
   if(land.free(p.u,p.v)&&ring.every(q=>dist(q,p)>r*1.94))ring.push(p)
  }
  for(const p of ring)zone(p,r,a);
  const decoys=[];
  for(let i=0;i<12&&decoys.length<2;i++){
   const p=point(me,spacing*1.13,base+Math.PI*(i+.5)/6);
   if(land.free(p.u,p.v)&&[...ring,...decoys].every(q=>dist(q,p)>r*1.88)){
    zone(p,r,{...a,echo:true});decoys.push(p)
   }
  }
 }
 function warn(a){
  const phase=b.engine.phase;
  switch(a.kind){
   case 'crown':
    say('포자 탄환  ·  큰 버섯 뒤로 숨으세요');zone(me,60,a);break;
   case 'slowZone':
    say('환각 구역  ·  붉은 원 안에서는 느려져요');
    scatter(a,phase===3?2:1,148,335);break;
   case 'groundWave':
    say('버섯 파동  ·  점프로 넘으세요');
    zone(b,95,a);if(phase===3)zone(b,95,a,.98);break;
   case 'movingZone':
    say('포자 회오리  ·  옆으로 빠져나오세요');
    zone(me,111,a);break;
   case 'burst':
    say('환각 폭발  ·  붉은 실선을 피하세요');
    scatter(a,a.zones,157,355);break
  }
 }
 function cast(z,t,dt){
  const {a,r,el}=z;
  if(a.echo)return t<.35;
  if(a.kind==='crown'){
   const count=a.count+(b.engine.phase-1)*2;
   for(let j=0;j<count;j++)shoot(b,z,true,a.damage,(j-(count-1)*.5)*a.spread);
   return false
  }
  if(a.kind==='groundWave'){
   const radius=r+t*(480+26*b.engine.phase);
   el.style.width=2*radius+'px';el.style.height=2*radius/1.32+'px';
   if(Math.abs(dist(me,z)-radius)<31)hurt(a.damage);
   return radius<1370
  }
  if(t>=(a.duration||.52))return false;
  if(a.kind==='movingZone'){
   const step=Math.min(1,(130+25*b.engine.phase)*dt/Math.max(1,dist(z,me)));
   z.u+=(me.u-z.u)*step;z.v+=(me.v-z.v)*step;
   el.style.left=z.u+'px';el.style.top=z.v+'px'
  }
  if(dist(me,z)<r){
   hurt(a.damage);
   if(a.kind==='slowZone'&&canPull())slow()
  }
  return true
 }
 return {warn,cast}
}
