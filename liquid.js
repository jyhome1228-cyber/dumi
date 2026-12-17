// Use foot coordinates for the swarm, the chain targets and all six casts.
function createLiquid({raid:a,me,bolts,impact,item,items,entity,paint,move,shoot,dist,hurt,node,notice,hero}){
 const cfg=RAID.liquid,art=raidArt('liquid'),tau=2*Math.PI;
 const pads=[[345,490],[635,443],[1050,445],[1260,666],[475,720],[830,754],[216,631],[1380,550]];
 let tip='',until=0,emerge=0;
 function say(s,t){tip=s;until=elapsed+t}
 function spawn(){
  if(a.crabs.length>=6||a.kills+a.crabs.length>=cfg.killGoal)return;
  const mutant=raidChooseLiquidMutant(a),hp=heroHP(mutant?10:5);
  const slot=pads.map(([u,v],i)=>({u,v,i})).filter(p=>dist(p,me)>235)
   .sort((p,q)=>Math.min(...a.crabs.map(c=>dist(q,c)),600)-Math.min(...a.crabs.map(c=>dist(p,c)),600))[0];
  const e=entity('ooze-unit'+(mutant?' liquid-mutant':''),slot.u,slot.v,mutant?132:108,art);
  Object.assign(e,{mutant,hp,maxHp:hp,hpEl:node('raid-minion-hp',e.el),fire:elapsed+2.7+a.crabs.length*.73,seed:a.liquidSpawnCount*2.4});
  raidMinionHealth(e);a.crabs.push(e);
  if(mutant)say('푸른 변종 등장 · U로 우선 조준',2.4)
 }
 function burst(p,target){
  const el=node('ooze-link'),dx=target.u-p.u,dy=target.v-p.v;
  Object.assign(el.style,{left:p.u+'px',top:(p.v-34)+'px',width:Math.hypot(dx,dy)+'px',transform:'rotate('+Math.atan2(dy,dx)+'rad)'});
  impact(target,'#79faff');setTimeout(()=>el.remove(),460)
 }
 function defeat(e){
  const i=a.crabs.indexOf(e);if(i<0)return;
  a.crabs.splice(i,1);e.el.classList.add('dissolve');setTimeout(()=>e.el.remove(),370);
  a.kills++;state.kills++;a.score=Math.floor(a.kills*cfg.minionScore/cfg.killGoal);
  if(e.mutant){
   const group=a.crabs.filter(c=>!c.mutant).sort((p,q)=>dist(p,e)-dist(q,e)).slice(0,2);
   for(const c of group){burst(e,c);defeat(c)}
   say(group.length?'연쇄 폭발 · 추가 '+group.length+'마리 처치':'푸른 변종 격파',1.65)
  }
 }
 a.liquidHit=(e,power,kind)=>{
  if(a.clearPending||power<=0||elapsed<(e.introUntil||0))return;
  if(e!==boss&&!a.crabs.includes(e))return;
  e.flash=elapsed+.13;window.DumiAudio?.play('hit');
  if(e!==boss){
   e.hp=Math.max(0,e.hp-(kind==='blast'?1:power));raidMinionHealth(e);
   if(!e.hp)defeat(e);
   return
  }
  e.hp=Math.max(0,e.hp-power);
  a.bossDamage=(cfg.max-cfg.minionScore)*(e.maxHp-e.hp)/e.maxHp;
  a.score=cfg.minionScore+a.bossDamage;
  if(e.hp)return;
  game.classList.remove('boss-active');boss=null;e.el.classList.add('dissolve');
  finishNativeAbyss(true,'변종 액체 듀미를 격파했습니다!')
 };
 function enter(){
  const hp=heroHP(cfg.max-cfg.minionScore);
  boss=entity('ooze-unit ooze-queen',me.u<800?1040:560,533,274,art);
  Object.assign(boss,{big:true,id:'liquid',c:{name:'변종 액체 듀미'},hp,maxHp:hp,du:0,dv:0,cast:elapsed+1.2,introUntil:elapsed+1.2});
  a.nextSkill=elapsed+1.75;a.nextUltimateAt=elapsed+17;immuneUntil=elapsed+1.8;
  game.classList.add('boss-active');window.DumiAudio?.setChallenge('liquid-boss');
  say('변종 액체 듀미 등장!',1.6)
 }
 function track(e,dt){
  const d=Math.max(1,dist(e,me)),b=e.big,stop=(b?136:48)*DumiRules.actorScale;
  const speed=b?112+a.phase*24:e.mutant?116:85+Math.min(a.kills,24);
  const k=d>stop&&!(elapsed<e.cast)?speed/d:0;
  let du=(me.u-e.u)*k,dv=(me.v-e.v)*k;
  if(!b){
   const drift=Math.sin(elapsed*1.75+e.seed)*.4;
   du-=(me.v-e.v)*k*drift;dv+=(me.u-e.u)*k*drift*.74;
   for(const c of a.crabs)if(c!==e){
    const gap=Math.max(1,dist(e,c)),force=Math.max(0,125-gap)*2.6/gap;
    du+=(e.u-c.u)*force;dv+=(e.v-c.v)*force
   }
  }
  const delta=move(e,du*dt,dv*dt);
  e.du=delta[0]/(dt||1);e.dv=delta[1]/(dt||1);
  e.img.style.scale=e.u<me.u?'-1 1':'1 1';paint(e);
  e.el.classList.toggle('struck',elapsed<e.flash);
  if(d<(b?96:58)*DumiRules.actorScale){
   const before=state.hp;if(!me.perched)hurt(b?12:7);
   if(b&&mode==='running'&&state.hp<before)tryBossContactStun(e)
  }else e.contactStunRolled=false
 }
 function zone(i,u,v,r,delay,life,dx=0,dy=0){
  const p=raidPatterns.liquid[i],el=node('ooze-zone ooze-z'+i);
  el.dataset.cast=p[5];
  Object.assign(el.style,{left:u+'px',top:v+'px',width:r*2+'px',height:r*2/1.32+'px'});
  a.hazards.push({el,i,u,v,r,dx,dy,start:elapsed,fire:elapsed+delay,life,damage:p[4]*(i===5?2:1)})
 }
 function cast(b){
  const i=elapsed>=a.nextUltimateAt||(!a.vortexUsed&&a.phase===3)?5:a.skill++%5;
  const t=Math.atan2((me.v-b.v)*1.32,me.u-b.u),delay=(hero?.93:1.1)-.075*(a.phase-1);
  const label=['파동 사이로 이동','솟구치는 원을 피하세요','낙하 지점 주의','회전 반경 밖으로','웅덩이를 피하세요','돌격으로 탈출!'][i];
  say(raidPatterns.liquid[i][0]+' · '+label,i===5?2.6:delay+1);
  b.cast=elapsed+delay;
  switch(i){
   case 0:
    for(let n=-a.phase;n<=a.phase;n++){
     const angle=t+n*.51;
     zone(i,b.u+Math.cos(angle)*114,b.v+Math.sin(angle)*86,74,delay,2.4,Math.cos(angle)*385,Math.sin(angle)*292)
    }
    break;
   case 1:
    zone(i,me.u,me.v,145,delay,.54);
    for(let n=0;n<a.phase;n++){
     const angle=t+n*2.1;
     zone(i,me.u+Math.cos(angle)*208,me.v+Math.sin(angle)*158,108,delay+.3+n*.12,.5)
    }
    break;
   case 2:
    for(let n=-2;n<=2;n++)zone(i,me.u+n*158,me.v+Math.sin(n*2)*91,91,delay+.15*(n+2),.55);
    break;
   case 3:
    zone(i,b.u,b.v,246,delay,1.45);b.cast+=1.45;
    for(let n=0;n<8;n++)shoot(b,me,true,9,n*tau/8);
    break;
   case 4:
    for(let n=0;n<=a.phase;n++)zone(i,me.u+n*171*Math.cos(t),me.v+n*130*Math.sin(t),136,delay+n*.14,3.7);
    break;
   case 5:
    zone(i,me.u,me.v,275,2.15,.65);b.cast=elapsed+2.8;a.nextUltimateAt=elapsed+22;a.vortexUsed=true;
    break
  }
  a.nextSkill=elapsed+(i===5?4.2:3.18-a.phase*.31)*(hero?.9:1)
 }
 function hazards(dt){
  for(let j=a.hazards.length-1;j>=0;j--){
   const q=a.hazards[j],t=elapsed-q.fire;
   if(t>=q.life){q.el.remove();a.hazards.splice(j,1);continue}
   DumiKinetic.paint(q.el,q.el.dataset.cast,t,q.life,'slime');
   if(t<0){
    q.el.style.setProperty('--fill',1+t/(q.fire-q.start));
    if(q.i===5&&dist(me,q)<390&&grounded&&elapsed>=immuneUntil&&!me.el.classList.contains('charging-dash')){
     move(me,(q.u-me.u)*dt*.68,(q.v-me.v)*dt*.68)
    }
    continue
   }
   if(!q.live){q.live=true;q.el.classList.add('live')}
   if(q.i===0){
    // Curl the advancing wave across the arena, moving the damage centre with it.
    const bend=.29*Math.sin(t*4.2+q.i);
    q.u+=(q.dx-q.dy*1.32*bend)*dt;q.v+=(q.dy+q.dx*bend/1.32)*dt;q.el.style.left=q.u+'px';q.el.style.top=q.v+'px'
   }
   if(dist(q,me)<q.r&&!q.spent){
    const hp=state.hp;hurt(q.damage);
    if(mode!=='running')return;
    if(hp!==state.hp&&q.i!==4)q.spent=true
   }
  }
 }
 function drops(){
  if(elapsed>=a.nextDrop){
   if(items.length<4)item(nativeAbyssDropKind());
   a.nextDrop=elapsed+2.6+Math.random()*.8
  }
  for(let i=items.length-1;i>=0;i--){
   const o=items[i],take=dist(o,me)<70&&state.hp<100;
   if(!take&&elapsed-o.born<16)continue;
   o.el.remove();items.splice(i,1);
   if(!take)continue;
   const gain=Math.min(100-state.hp,o.id==='forest'?20:o.id==='berry'?10:5);
   state.hp+=gain;state.count=(state.count||0)+1;popup('HP +'+gain,'#caffcf');window.DumiAudio?.play('pickup')
  }
 }
 for(let i=0;i<5;i++)spawn();
 return dt=>{
  if(!boss&&a.kills>=cfg.killGoal){
   if(!emerge){
    emerge=elapsed+1.45;immuneUntil=emerge+.3;
    for(const q of bolts)q.el.remove();bolts.length=0;
    say('30마리 처치 · 동굴이 흔들립니다',1.45)
   }
   if(elapsed>=emerge)enter()
  }else if(!boss&&elapsed>=a.crabAt){spawn();spawn();a.crabAt=elapsed+5}
  for(const e of a.crabs){
   track(e,dt);if(mode!=='running')return;
   if(elapsed>=e.fire){
    if(bolts.filter(q=>q.hostile).length<8)shoot(e,me,true,7);
    e.fire=elapsed+5+Math.random()*3
   }
  }
  if(boss){
   const b=boss;
   a.phase=b.hp>b.maxHp*.7?1:b.hp>b.maxHp*.3?2:3;
   b.el.classList.toggle('rage',a.phase===3);
   if(elapsed>=Math.max(b.introUntil,b.companionStunUntil||0)){
    track(b,dt);if(mode!=='running')return;
    if(elapsed>=a.nextSkill)cast(b)
   }
   hazards(dt);if(mode!=='running')return
  }
  drops();
  const remaining=cfg.killGoal-a.kills-a.crabs.length;
  const next=remaining===0?' · 마지막 무리':a.crabs.length>=6?'':' · 다음 무리 '+Math.ceil(a.crabAt-elapsed)+'초';
  const msg=playerStunned()?'기절 · '+Math.ceil(state.stunUntil-elapsed)+'초':elapsed<until?tip:boss?'':'액체 듀미 '+a.kills+' / '+cfg.killGoal+next;
  setText(notice,msg);notice.hidden=!msg
 }
}
