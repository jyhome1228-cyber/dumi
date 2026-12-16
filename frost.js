// Dumiel and Duraken share the existing phase scheduler. All positions here are ground contacts.
function createFieldFight({sea,move,canPull,node,entity,paint,me,shoot,hurt,dist,impact,say,bolts}){
 const c=DumiExpansion.byStage(state.mapStage),hp=heroHP(c.hp),start=elapsed;
 const b=Object.assign(entity(sea?'sea-lord':'frost-lord',800,sea?558:488,sea?275:252,bossArt(c.id)),{
  big:true,hp,maxHp:hp,stageConfig:c,engine:{...DumiExpansion.createBoss(c.id,start),hp,maxHP:hp}
 });
 const engine=b.engine;
 let zones=[],slowEnd=0,clock=0;
 say(c.boss+' 등장  ·  체력 회복!');
 function clear(){
  for(const z of zones)z.el.remove();
  zones=[];slowEnd=0;engine.active=null;
  // A phase can end inside the projectile loop. Expire shots without changing its indices.
  for(const shot of bolts)if(shot.hostile||!b.hp){shot.end=-1;shot.el.remove()}
 }
 function damage(power,kind){
  if(engine.defeated)return;
  b.hp=engine.hp=Math.max(0,Math.round((b.hp-power)*10)/10);
  impact(b,'#ceffff');
  const phase=DumiExpansion.phaseFor(b.hp,hp);
  if(!b.hp){
   engine.defeated=true;clear();awardStageBoss(b,kind);
   window.DumiAudio?.setBoss(false);b.el.classList.add('shattered');
   say(c.boss+' 격파  ·  '+lastRelicReward.name+' ×'+rewardScale());
   mode='encounter-clear';clearInput();
   setTimeout(()=>{if(b.el.isConnected&&mode==='encounter-clear'&&stageBossWon)show('cleared')},1450);
  }else if(phase!==engine.phase){
   clear();engine.phase=phase;engine.nextAt=elapsed+1.6;
   b.el.dataset.phase=phase;
   say(c.boss+'  ·  '+phase+'단계  ·  '+(phase===2?(sea?'소용돌이에 주의하세요':'눈보라에 주의하세요'):'최종 폭주'))
  }
 }
 function zone(q,r,a,delay=0){
  const el=node((sea?'sea-zone ':'ice-zone ')+a.kind);
  Object.assign(el.style,{left:q.u+'px',top:q.v+'px',width:r*2+'px',height:r*2/1.32+'px'});
  zones.push({el,u:q.u,v:q.v,r,a,at:elapsed+a.warning+delay})
 }
 const tide=sea?createTide({zone,me,b,move,canPull,dist,hurt,shoot,say}):null;
 function warn(a){
  if(tide)return tide.warn(a);
  if(a.kind==='crown'){
   say('얼음 화살  ·  바위 뒤로 숨으세요');
   zone(me,64,a)
  }else if(a.kind==='groundWave'){
   say('서리 충격파  ·  점프로 넘으세요');zone(b,105,a)
  }else if(a.kind==='slowZone'){
   say('눈보라  ·  빙판을 벗어나세요');zone(me,208,a)
  }else{
   say(a.name+'  ·  빛나는 곳을 피하세요');
   const burst=a.kind==='burst',count=burst?2:1,r=burst?191:105;
   const angle=clock*1.7;
   for(let k=-count;k<=count;k++)zone({u:me.u+k*r*1.64*Math.cos(angle),v:me.v+k*r*1.24*Math.sin(angle)},r,a,Math.abs(k)*.16)
  }
 }
 function tick(dt){
  const stunned=b.companionStunUntil>elapsed;
  if(!stunned&&!engine.active){
   clock+=dt*(b.companionSlowUntil>elapsed ? .5 : 1)*(.8+.18*engine.phase);
   if(sea){b.u=800+204*Math.sin(clock*.7);b.v=558+46*Math.sin(clock*1.4)}
   else {b.u=800+202*Math.sin(clock*.59);b.v=488+32*Math.sin(clock*.93)}
   paint(b)
  }
  if(stunned){
   engine.nextAt+=dt;
   if(engine.active){engine.active.at+=dt;for(const z of zones)if(z.at>elapsed-dt)z.at+=dt}
  }else for(const e of DumiExpansion.step(engine,elapsed,me.u/1600))if(e.type==='telegraph')warn(e.attack);
  const charge=engine.active?1-(engine.active.at-elapsed)/engine.active.attack.warning:0;
  b.img.style.transform='translateY('+(-9-8*Math.sin(clock*3)-charge*(sea?9:22))+'px) rotate('+Math.sin(clock*1.9)*3+'deg) scale('+(1+(sea ? .045 : .1)*charge)+')';
  if(!stunned&&dist(me,b)<99)hurt(sea?19:18);
  for(let i=zones.length-1;i>=0&&mode==='running';i--){
   const z=zones[i],{a,el}=z,t=elapsed-z.at;
   if(t<0){el.style.setProperty('--fill',Math.max(0,1+t/a.warning));continue}
   el.classList.add('active');
   if(tide){if(tide.cast(z,t,dt))continue}
   else if(a.kind==='crown'){
    const n=engine.phase+1;
    for(let j=-n;j<=n;j++)shoot(b,z,true,a.damage,j*.19)
   }else if(a.kind==='groundWave'){
    const radius=105+t*505;
    el.style.setProperty('--wave',radius/105);
    if(Math.abs(dist(me,z)-radius)<33)hurt(a.damage);
    if(radius<1280)continue
   }else if(t<(a.duration||.48)){
    if(dist(me,z)<z.r){hurt(a.damage);if(a.kind==='slowZone')slowEnd=elapsed+.25}
    continue
   }
   el.remove();zones.splice(i,1)
  }
 }
 return {boss:b,tick,damage,slowed:()=>elapsed<slowEnd,label:()=> c.boss+'  ·  '+engine.phase+'/3 단계  ·  '+Math.ceil(b.hp)+' / '+hp}
}
