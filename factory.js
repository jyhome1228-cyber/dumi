// The factory shares the wreck's ground coordinates, with its own three encounters.
function factoryHit(a,e,power,kind,bolts){
 if(a.machineTransitionUntil||a.clearPending)return;
 if(!e.big){
  const i=a.crabs.indexOf(e);if(i<0)return;
  e.hp-=kind==='blast'?1:power;mobMeter(e.el,e.hp,e.maxHp);
  if(e.hp<=0){a.crabs.splice(i,1);e.el.remove();a.kills++;state.kills++;a.score+=10;raidXP(42)}
  return
 }
 if(e!==boss||elapsed<e.introUntil)return;
 const damage=Math.min(e.hp,power);e.hp-=damage;
 const points=damage/(a.difficulty==='hero'?1.5:1);
 a.score+=points;a.bossDamage+=points;
 window.DumiAudio?.play('hit');e.flashUntil=elapsed+.13;
 if(e.hp>0)return;
 for(const q of [...bolts,...a.hazards])q.el.remove();
 bolts.length=0;a.hazards=[];a.reverseWarnUntil=a.reverseUntil=0;a.nextMalfunctionAt=Infinity;
 boss=null;e.el.remove();game.classList.remove('boss-active');
 if(++a.completed===3){finishNativeAbyss(true,'듀메카를 격파했습니다!');return}
 raidXP(60);a.machineTransitionUntil=elapsed+2;immuneUntil=a.machineTransitionUntil+.3;
 window.DumiAudio?.setChallenge('machine')
}
function createFactory({raid:a,me,item,items,entity,paint,move,shoot,dist,hurt,node,notice,hero}){
 const names=['듀기어','듀아머','듀메카'],ids=['gear','armor','machine'],levels=[5,8,10];
 let serial=0,tip='',until=0;
 function announce(s,t){tip=s;until=elapsed+t}
 function cannon(){
  if(a.crabs.length>=8)return;
  const k=serial++,u=k%2?1320:280,v=445+(k*83)%265,hp=heroHP(2);
  const e=entity('factory-unit',u,v,96,raidArt('cannon'));
  Object.assign(e,{hp,maxHp:hp,fire:elapsed+2+k%4*.6,side:k%2?1:-1});
  mobMeter(e.el,hp,hp);a.crabs.push(e)
 }
 for(let i=0;i<4;i++)cannon();
 a.crabAt=3;
 function enter(i){
  const id=ids[i],hp=heroHP(i===2?800:200);
  boss=entity('factory-unit factory-chief',me.u<800?1080:520,490,[198,221,264][i],raidArt(id));
  Object.assign(boss,{id,c:{name:names[i]},hp,maxHp:hp,big:true,introUntil:elapsed+1.25});
  game.classList.add('boss-active');a.phase=i+1;a.skill=0;a.nextSkill=elapsed+2;
  a.nextMalfunctionAt=elapsed+8;immuneUntil=elapsed+1.6;
  announce(names[i]+' 등장 · 주황색 범위를 피하세요',2);
  window.DumiAudio?.setChallenge(i===2?'machine-final':'machine-boss')
 }
 function zone(p,u,v,r,delay,du=0,dv=0){
  const el=node('wreck-zone factory-zone');el.dataset.cast=p[5];
  Object.assign(el.style,{width:2*r+'px',height:2*r/1.32+'px',left:u+'px',top:v+'px'});
  a.hazards.push({el,u,v,r,du,dv,start:elapsed,fire:elapsed+delay,damage:p[4],life:du||dv?1.6:.48})
 }
 function cast(b,rage){
  const set=raidPatterns[b.id],p=set[a.skill++%set.length],key=p[5],delay=hero?.86:1.06;
  announce(b.c.name+' · '+p[0],delay+.4);
  b.castUntil=elapsed+delay;
  const angle=Math.atan2((me.v-b.v)*1.32,me.u-b.u);
  if(key.endsWith('saw')||key==='gear-wave'){
   for(const offset of key==='gear-wave'?[-.23,.23]:[0])
    zone(p,b.u,b.v,80,delay,460*Math.cos(angle+offset),460*Math.sin(angle+offset)/1.32)
  }else if(key==='gear-dash'){
   for(let i=-2;i<=2;i++)shoot(b,me,true,p[4],i*.25)
  }else if(key==='machine-beam'){
   for(let i=1;i<=10;i++)zone(p,b.u+i*105*Math.cos(angle),b.v+i*105*Math.sin(angle)/1.32,75,delay+i*.065)
  }else if(key==='machine-shield'||key==='machine-core'){
   zone(p,b.u,b.v,key==='machine-core'?345:239,delay+.32)
  }else{
   const n=key==='machine-rockets'?5:key==='cannon-pillar'?3:1;
   for(let i=0;i<n;i++)zone(p,me.u+(i%2?1:-1)*Math.ceil(i/2)*145,me.v+Math.sin(i*2)*65,n===1?157:104,delay+i*.12)
  }
  a.nextSkill=elapsed+(rage?2.25:3.1)*(hero?.87:1)
 }
 function track(e,dt,speed,stop){
  const d=Math.max(1,dist(e,me)),step=d>stop?speed/d:0;
  e.du=(me.u-e.u)*step;e.dv=(me.v-e.v)*step;
  if(!e.big){
   for(const other of a.crabs)if(other!==e){
    const gap=Math.max(1,dist(e,other)),push=Math.max(0,104-gap)*2/gap;
    e.du+=(e.u-other.u)*push;e.dv+=(e.v-other.v)*push
   }
  }
  move(e,e.du*dt,e.dv*dt);paint(e);
  e.img.style.scale=e.u<me.u?'-1 1':'1 1';
  if(!me.perched&&d<(e.big?96:54)*DumiRules.actorScale)hurt(e.big?14:7)
 }
 return dt=>{
  if(a.machineTransitionUntil>elapsed){setText(notice,names[a.completed-1]+' 격파 · 동력핵 붕괴');notice.hidden=false;return}
  a.machineTransitionUntil=0;
  if(!boss&&state.level>=levels[a.completed])enter(a.completed);
  if(elapsed>=a.crabAt){cannon();if(!boss)cannon();a.crabAt=elapsed+3.5}
  if(elapsed>=a.nextDrop){if(items.length<3)item(nativeAbyssDropKind());a.nextDrop=elapsed+2.6+Math.random()*.8}
  for(let i=items.length-1;i>=0;i--){
   const o=items[i],take=dist(o,me)<70&&state.hp<100;
   if(!take&&elapsed-o.born<16)continue;
   o.el.remove();items.splice(i,1);
   if(take){
    const gain=Math.min(100-state.hp,o.id==='forest'?20:o.id==='berry'?10:5);
    state.hp+=gain;state.count=(state.count||0)+1;popup('HP +'+gain,'#caffcf');window.DumiAudio?.play('pickup')
   }
  }
  raidTickMalfunction(a,boss);
  for(const e of a.crabs){
   track(e,dt,88+12*a.completed,214);
   if(mode!=='running')return;
   if(elapsed>=e.fire&&dist(e,me)<700){shoot(e,me,true,8);e.fire=elapsed+4.8+Math.random()}
  }
  if(boss){
   const b=boss,rage=b.hp<=b.maxHp*.5;
   b.el.classList.toggle('hot',rage);b.el.classList.toggle('flash',elapsed<b.flashUntil);
   if(elapsed>=b.introUntil&&elapsed>=(b.companionStunUntil||0)){
    track(b,dt,elapsed<b.castUntil?0:rage?138:96,153);
    if(mode!=='running')return;
    if(elapsed>=a.nextSkill)cast(b,rage)
   }
  }
  for(let i=a.hazards.length-1;i>=0;i--){
   const q=a.hazards[i],t=elapsed-q.fire;
   if(t>q.life){q.el.remove();a.hazards.splice(i,1);continue}
   DumiKinetic.paint(q.el,q.el.dataset.cast,t,q.life,'iron');
   if(t<0){q.el.style.setProperty('--charge',1+t/(q.fire-q.start));continue}
   q.el.classList.add('active');
   if(q.du||q.dv){q.u+=dt*q.du;q.v+=dt*q.dv;q.el.style.left=q.u+'px';q.el.style.top=q.v+'px'}
   if(dist(q,me)<q.r){hurt(q.damage);if(mode!=='running')return}
  }
  const s=a.reverseWarnUntil>elapsed?'오작동 예고 · 곧 좌우 반전':a.reverseUntil>elapsed?'좌우 반전 '+Math.ceil(a.reverseUntil-elapsed)+'초':elapsed<until?tip:boss?'':'듀캐논 처치 · Lv.'+state.level+' / '+levels[a.completed];
  notice.hidden=!s;setText(notice,s)
 }
}
