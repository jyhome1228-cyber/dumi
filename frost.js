// Field bosses share the existing phase scheduler. All positions here are ground contacts.
function createFieldFight({fx,thunder,altar,wolf,titan,dark,zero,mirror,desert,mushroom,phoenix,stars,sky,canyon,land,sea,move,canPull,node,entity,paint,me,shoot,hurt:takeHit,dist,impact,say,bolts}){
 const c=DumiExpansion.byStage(state.mapStage),hp=dungeonBossHP(c.hp,state.difficulty),start=elapsed;
 const b=Object.assign(entity(thunder?'thunder-lord':altar?'altar-lord':wolf?'storm-lord':titan?'earth-lord':dark?'chaos-lord':zero?'rift-lord':mirror?'mirror-lord':desert?'chrono-lord':mushroom?'myco-lord':phoenix?'phoenix-lord':stars?'star-lord':sky?'sky-lord':canyon?'lava-lord':sea?'sea-lord':'frost-lord',800,thunder?523:altar?527:wolf?505:titan?504:dark?512:zero?504:mirror?502:desert?518:mushroom?504:phoenix?490:stars?508:sky?542:canyon?548:sea?558:488,thunder?302:altar?300:wolf?288:titan?301:dark?280:zero?274:mirror?265:desert?263:mushroom?254:phoenix?296:stars?277:sky?270:canyon?269:sea?275:252,bossArt(c.id)),{
  big:true,hp,maxHp:hp,stageConfig:c,engine:{...DumiExpansion.createBoss(c.id,start),hp,maxHP:hp}
 });
 const engine=b.engine;
 engine.hero=rewardScale()===2;
 const legend=state.difficulty==='legend';
 engine.tempo=legend?.61:engine.hero?.74:state.difficulty==='easy'?1.1:.94;
 engine.nextAt=start+(engine.hero?1.55:2);
 engine.nextUltimateAt=start+(engine.hero?5:9)+Math.random()*2;
 let lowWave=false;
 function hurt(amount){if(!lowWave||!me.perched)return takeHit(amount)}
 let zones=[],slowEnd=0,clock=0;
 say((engine.hero?'최대 체력의 25% 회복':'체력 전부 회복')+' · 10초마다 적 10마리 합류');
 function clear(){
  if(titan)pattern.dropGuard();
  for(const z of zones)z.el.remove();
  zones=[];slowEnd=0;engine.active=null;b.aiming=null;b.jointCharge=0;
  b.img.style.translate=b.img.style.rotate='';
  b.el.classList.remove('depth-wind');
  // A phase can end inside the projectile loop. Expire shots without changing its indices.
  for(const shot of bolts)if(shot.hostile||!b.hp){shot.end=-1;shot.el.remove()}
 }
 function damage(power,kind){
  if(engine.defeated||elapsed<b.rebirthUntil)return;
  if(titan)power=pattern.defend(power,kind);
  // Keep speedy clears possible. Ease the tail of long fights without skipping phases.
  if(!engine.hero)power*=(c.id>=19?1:1.35)+Math.min(.8,Math.max(0,elapsed-start-12)*.05);
  const assistAt=legend?120:engine.hero?90:64;
  if(elapsed>assistAt)power*=1+Math.min(.85,(elapsed-assistAt)/35);
  if(elapsed<b.weakUntil)power*=1.3;
  b.hp=engine.hp=Math.max(0,Math.round((b.hp-power)*10)/10);
  DumiTalents.stagger(b,say);
  impact(b,canyon?'#ffda7b':'#ceffff');
  const phase=DumiExpansion.phaseFor(b.hp,hp);
  if(phoenix&&!b.hp&&!b.reborn){
   clear();pattern.revive();return
  }
  if(!b.hp){
   engine.defeated=true;clear();awardStageBoss(b,kind);
   battleDepth.fall(b);
   say(c.boss+' 격파'+(lastRelicReward?'  ·  '+lastRelicReward.name+' ×'+lastRelicReward.quantity:''));
   finishAdventure();
  }else if(phase!==engine.phase){
   clear();engine.phase=phase;engine.nextAt=elapsed+(engine.hero?1:1.35);
   b.el.dataset.phase=phase;
   say(c.boss+'  ·  '+phase+'단계  ·  '+(phase===2?(thunder?'번개 순서를 확인하세요':altar?'흡입하는 회오리를 조심하세요':wolf?'폭풍의 발톱을 바위 뒤에서 피하세요':titan?'지각 붕괴를 피하세요':dark?'심연 광선의 경로를 피하세요':zero?'돌진 경로를 피하세요':mirror?'꺾이는 광선을 피하세요':desert?'시계 광선을 점프로 넘으세요':mushroom?'포자 회오리를 따돌리세요':phoenix?'화염 깃털을 피하세요':stars?'심판의 광선을 점프로 넘으세요':sky?'깃털 폭격에 주의하세요':canyon?'불기둥에 주의하세요':sea?'소용돌이에 주의하세요':'눈보라에 주의하세요'):'최종 폭주'))
  }
 }
 function zone(q,r,a,delay=0){
  const el=node((thunder?'high-zone ':altar?'altar-zone ':wolf?'storm-zone ':titan?'earth-zone ':dark?'chaos-zone ':zero?'rift-zone ':mirror?'mirror-zone ':desert?'chrono-zone ':mushroom?'myco-zone ':phoenix?'ember-zone ':stars?'star-zone ':sky?'sky-zone ':canyon?'lava-zone ':sea?'sea-zone ':'ice-zone ')+a.kind);
  Object.assign(el.style,{left:q.u+'px',top:q.v+'px',width:r*2+'px',height:r*2/1.32+'px'});
  el.classList.add('depth-zone');
  if(mushroom&&a.echo)el.classList.add('echo');
  if(thunder||wolf||dark||zero||mirror||desert)pattern.decorate(el,a);
  zones.push({el,u:q.u,v:q.v,r,a,at:elapsed+a.warning+delay})
 }
 const shock=seconds=>{slowEnd=Math.max(slowEnd,elapsed+seconds);say('감전  ·  이동 속도 감소')};
 const pattern=thunder?createThunderPattern({zone,b,me,dist,move,paint,hurt,shoot,say,land,slow:shock,bolts}):altar?createAltarPattern({zone,me,b,dist,hurt,say,land,paint,move,canPull}):wolf?createStormPattern({zone,me,b,dist,hurt,shoot,say,land,paint,move,canPull,slow:()=>{slowEnd=elapsed+.24}}):titan?createTitanPattern({zone,me,b,dist,hurt,say,land}):dark?createChaosPattern({zone,me,b,dist,hurt,shoot,say,land}):zero?createRiftPattern({zone,me,b,dist,hurt,shoot,say,land,move,canPull,paint}):mirror?createMirrorPattern({zone,me,b,dist,hurt,shoot,say,land,bolts}):desert?createChronoPattern({zone,me,b,dist,hurt,shoot,say,land,canPull,slow:()=>{slowEnd=elapsed+.2}}):mushroom?createMycoPattern({zone,me,b,dist,hurt,shoot,say,land,canPull,slow:()=>{slowEnd=elapsed+.28}}):phoenix?createPhoenixPattern({zone,me,b,dist,hurt,shoot,say}):stars?createStarPattern({zone,me,b,dist,hurt,shoot,say,land}):sky?createSkyPattern({zone,me,b,dist,hurt,shoot,say,land}):canyon?createCaldera({zone,me,b,dist,hurt,shoot,say,land}):sea?createTide({zone,me,b,move,canPull,dist,hurt,shoot,say}):null;
 function warn(a){
  if(pattern)return pattern.warn(a);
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
  if(phoenix&&pattern.recovering())return;
  const stunned=b.companionStunUntil>elapsed;
  if(!stunned&&!engine.active&&!((thunder||altar||wolf||titan)&&zones.length)&&!(zero&&zones.some(z=>z.a.kind==="dash"))&&!((dark||mirror||desert)&&zones.some(z=>z.a.kind==="sweep"))&&!((sky||stars||mushroom||mirror||dark)&&zones.some(z=>z.a.kind==="burst"))){
   clock+=dt*(.8+.18*engine.phase);
   if(altar)pattern.glide(dt,clock);
   else if(thunder||wolf)pattern.stalk(dt,clock);
   else if(titan){b.u=800+201*Math.sin(clock*.7);b.v=564-60*Math.cos(clock*1.4)}
   else if(dark){b.u=800+210*Math.sin(clock);b.v=560-48*Math.cos(clock*2)}
   else if(zero){b.u=800+220*Math.sin(clock*.91);b.v=544-40*Math.cos(clock*1.82)}
   else if(mirror){b.u=800+214*Math.sin(clock*.95);b.v=525-60*Math.cos(clock*1.9)}
   else if(desert){b.u=800+197*Math.cos(clock*.84);b.v=527+78*Math.sin(clock*.84)}
   else if(mushroom){b.u=800+200*Math.sin(clock*.85);b.v=541-48*Math.cos(clock*1.7)}
   else if(phoenix){b.u=800+208*Math.sin(clock*.94);b.v=551-61*Math.cos(clock*1.88)}
   else if(stars){b.u=800+210*Math.sin(clock*.8);b.v=558-50*Math.cos(clock*1.6)}
   else if(sky){b.u=800+211*Math.sin(clock*.77);b.v=553+53*Math.sin(clock*1.54)}
   else if(canyon){b.u=800+207*Math.sin(clock*.74);b.v=548+43*Math.sin(clock*1.22)}
   else if(sea){b.u=800+204*Math.sin(clock*.7);b.v=558+46*Math.sin(clock*1.4)}
   else {b.u=800+202*Math.sin(clock*.59);b.v=488+32*Math.sin(clock*.93)}
   paint(b)
  }
  if(stunned){
   engine.nextAt+=dt;
   if(engine.active){engine.active.at+=dt;for(const z of zones)if(z.at>elapsed-dt)z.at+=dt}
  }else for(const e of DumiExpansion.step(engine,elapsed,me.u/1600)){
   if(e.type==='telegraph')warn(e.attack);
   if(e.type==='cast'){b.releaseTime=elapsed;battleDepth.release(b,e.attack.ultimate)}
  }
  const charge=engine.active?1-(engine.active.at-elapsed)/engine.active.attack.warning:0;

  fx.guardian(b,charge,stunned);
  battleDepth.face(b,me,engine,charge,stunned);
  if(altar)pattern.pose(charge);
  else if(thunder||wolf)pattern.pose(clock,charge);
  else if(titan)pattern.pose(clock,charge);
  else if(dark||zero||mirror||desert)b.img.style.transform='translateY('+(-11-10*Math.sin(clock*3)-charge*14)+'px) rotate('+Math.sin(clock*1.6)*5+'deg) scale('+(1+.06*charge)+')';
  else if(mushroom){
   const hop=Math.abs(Math.sin(clock*3));
   b.img.style.transform='translateY('+(-hop*21)+'px) scale('+(1+.12*charge-.045*hop)+','+(1-.12*charge+.07*hop)+')'
  }else if(phoenix)b.img.style.transform='translateY('+(-24-15*Math.sin(elapsed*4)-charge*35)+'px) rotate('+Math.cos(clock*.94)*7+'deg) scale('+(1+.085*charge)+')';
  else if(sky||stars)b.img.style.transform='translateY('+(-20-14*Math.sin(clock*3)-charge*13)+'px) rotate('+Math.cos(clock*.77)*5+'deg) scale('+(1+.055*charge)+')';
  else if(canyon)b.img.style.transform='translateY('+(-Math.abs(Math.sin(clock*3.4))*11)+'px) scale('+(1+.09*charge)+','+(1-.1*charge)+')';
  else b.img.style.transform='translateY('+(-9-8*Math.sin(clock*3)-charge*(sea?9:22))+'px) rotate('+Math.sin(clock*1.9)*3+'deg) scale('+(1+(sea ? .045 : .1)*charge)+')';
  if(!me.perched&&!stunned&&!(altar&&elapsed<b.contactAfter)&&!((thunder||altar||wolf)&&zones.length)&&dist(me,b)<99*DumiRules.actorScale)hurt(thunder?30:altar?29:wolf?28:titan?27:dark?26.5:zero?26:mirror?25:desert?24:mushroom?23:phoenix?26:stars?22:sky?21:canyon?20:sea?19:18);
  for(let i=zones.length-1;i>=0&&mode==='running';i--){
   const z=zones[i],{a,el}=z,t=elapsed-z.at;
   if(stars&&a.second){
    el.hidden=t< -1.25;
    if(!el.hidden&&!z.prompted){say('두 번째 푸른 별로 이동하세요');z.prompted=true}
   }
   if(!fx.elementReady?.()&&sea&&['columns','burst'].includes(a.kind))DumiKinetic.paint(el,a.kind==='columns'?'tentacles':'wave',t,.62,'sea');
   else if(!fx.elementReady?.()&&c.id<16&&!el.hidden&&!(titan&&a.kind==='columns')&&['rain','zones','columns'].includes(a.kind)&&!a.safe&&!el.classList.contains('refuge'))
    DumiKinetic.paint(el,a.kind,t,Math.min(.65,a.duration||.48),DumiKinetic.region(c.id));
   if((altar||wolf||desert)&&t<0)pattern.preview(z,t);
   if(t<0){fx.zone(z,b);el.style.setProperty('--fill',Math.max(0,1+t/a.warning));if((zero||phoenix||canyon||sky||stars)&&a.kind==='rain')el.style.setProperty('--fall',Math.min(0,t*450)+'px');continue}
   el.classList.add('active');
   if(pattern){
    lowWave=a.kind==='groundWave';
    const retain=pattern.cast(z,t,dt);
    lowWave=false;
    fx.zone(z,b);
    if(retain)continue
   }
   else if(a.kind==='crown'){
    const n=engine.phase+1;
    for(let j=-n;j<=n;j++)shoot(b,z,true,a.damage,j*.19)
   }else if(a.kind==='groundWave'){
    const radius=105+t*505;
    el.style.setProperty('--wave',radius/105);fx.zone(z,b);
    if(!me.perched&&Math.abs(dist(me,z)-radius)<33)hurt(a.damage);
    if(radius<1280)continue
   }else if(t<(a.duration||.48)){
    fx.zone(z,b);
    if(dist(me,z)<z.r){hurt(a.damage);if(a.kind==='slowZone')slowEnd=elapsed+.25}
    continue
   }
   el.remove();zones.splice(i,1)
  }
 }
 return {boss:b,tick,damage,shock,slowed:()=>elapsed<slowEnd,label:()=> c.boss+(elapsed<b.weakUntil?' · 약점 '+Math.ceil(b.weakUntil-elapsed)+'초':'')+(titan&&b.guardUntil>elapsed?' · 절대 방어':'')+(phoenix?(b.reborn?' · 부활 완료':' · 부활 1회'):'')+'  ·  '+engine.phase+'/3 단계  ·  '+Math.ceil(b.hp)+' / '+hp}
}
