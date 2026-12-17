// Both phases of the native abyss raid. All distances are measured at seabed level.
function wreckBounds(u,v){
 const edge=Math.abs(u-800)/700;
 return edge<=1&&v>=350+edge**4*105&&v<=811-edge**4*110
}
function createWreck({raid,hero,me,node,entity,paint,shoot,hurt,dist,item,items,impact,move,notice,field,root}){
 const art=window.DumiAbyssArt,start=elapsed;
 const deep=raid.phase===2,hp=heroHP(deep?1500:300);
 root.classList.toggle('shallows',!deep);
 const king=entity('wreck-king',800,429,deep?338:234,deep?art.abyssFront:art.normalLeft);
 game.classList.add('boss-active');
 boss=Object.assign(king,{big:true,c:{name:deep?'심연의 듀라켄':'듀라켄',hex:'#6ff3ff'},hp,maxHp:hp,x:.5,z:0,introUntil:start+1.25});
 bossHP();immuneUntil=Math.max(immuneUntil,start+2);
 const zones=[],tau=2*Math.PI;
 let skill=0,next=start+2,spawn=start+3,drop=start+4,volley=start+4.5,collapse=start+15,shield=null,tipEnd=0,side=1;
 function tip(t,duration){setText(notice,t);notice.hidden=false;tipEnd=elapsed+duration}
 tip(!deep?'햇살의 난파선  ·  좌우로 먹물을 피하세요':'심연의 난파선   ·   붉은 원을 피하세요',2);
 const gauge=node('wreck-cast',root);
 function circle(cls,u,v,r){
  const el=node(cls);
  Object.assign(el.style,{left:u+'px',top:v+'px',width:2*r+'px',height:2*r/1.32+'px'});
  return el
 }
 function zone(type,u,v,r,delay,life,damage){
  const el=circle('wreck-zone '+type,u,v,r);
  el.dataset.cast=type;
  zones.push({el,u,v,r,type,fire:elapsed+delay,end:elapsed+delay+life,damage,delay})
 }
 function fan(q,n,spread,power){
  for(let j=0;j<n;j++)shoot(q,me,true,power,spread*(j-(n-1)/2))
 }
 function summon(){
  side*=-1;
  const c=entity('wreck-crab',800+side*575,560+Math.random()*95,104,art.crabLeft);
  Object.assign(c,{fire:elapsed+1.25,hp:24,maxHp:24,side});mobMeter(c.el,c.hp,c.maxHp);raid.crabs.push(c);impact(c,'#65cfff')
 }
 function pressure(){
  king.el.classList.remove('casting');
  // Clamp the shelter to a reachable spot even when the player hugs an edge.
  const u=me.u+(me.u>800?-315:315),v=me.v>570?459:698;
  shield={u,v,el:circle('wreck-safe',u,v,139),end:elapsed+(hero?1.74:2.12)};
  shield.el.innerHTML='<b>보호막</b>';root.classList.add('pressure');
  tip('심해 붕괴  ·  푸른 보호막 안으로!',shield.end-elapsed);
  next=shield.end+1;volley=shield.end+1.45;collapse=elapsed+(hero?13:16)
 }
 function pattern(rage){
  const u=me.u,v=me.v;
  switch(skill++%5){
   case 0:
    tip('촉수 강타  ·  위아래로 회피',1);
    for(let k=-2;k<=2;k++)zone('tentacles',u+k*229,v+Math.sin(k*1.6)*39,119,.88+Math.abs(k)*.14,.55,32);
    break;
   case 1:
    tip('심연의 소용돌이  ·  중심에서 탈출',1.3);
    zone('vortex',u,v,177,1.05,2.4,28);break;
   case 2:
    tip('쇄도하는 파도  ·  빈틈으로 이동',1.35);
    const gap=u>800?u-236:u+236;
    for(let k=gap-6*202;k<1540;k+=202)if(k>50&&Math.abs(k-gap)>100)zone('wave',k,v,115,1.04+Math.abs(k-gap)/2100,.7,34);
    break;
   case 3:
    tip('먹물 구름  ·  오염 지대 주의',1.2);
    zone('cloud',u,v,138,.8,3,24);zone('cloud',1600-u,1120-v,129,.92,2.5,24);break;
   case 4:
    tip('심연 낙하  ·  연속 강타',1.2);
    for(let k=0;k<(rage?4:3);k++)zone('slam',u+(u<800?1:-1)*k*175,v,136,.96+k*.28,.55,39);
  }
 }
 return function tick(dt){
  const t=elapsed-start,rage=king.hp<=king.maxHp*.5,speed=(hero?1.16:1)*(rage?1.28:1);
  king.u=800+352*Math.sin(.48*t);king.v=429+44*Math.sin(t*.83);
  king.du=352*.48*Math.cos(.48*t);king.dv=44*.83*Math.cos(t*.83);
  king.x=king.u/1600;king.z=ground-king.v/900;paint(king);
  king.el.classList.toggle('rage',rage);
  if(elapsed>=tipEnd)notice.hidden=true;
  if(!deep){
   king.img.style.scale=king.u>me.u?'1 1':'-1 1';
   king.el.classList.toggle('casting',volley-elapsed<.65);
   if(elapsed>=volley){
    fan(king,rage?5:3,.32,13);volley=elapsed+3.9/speed
   }
   if(elapsed>=next){
    zone('tentacles',me.u,me.v,114,1.3,.48,18);
    tip('촉수 강타  ·  붉은 그림자 밖으로!',1.3);next=elapsed+5.6/speed
   }
  }else if(elapsed>=collapse)pressure();
  if(shield){
   const safe=dist(me,shield)<=139;
   shield.el.classList.toggle('inside',safe);
   gauge.style.width=(100*Math.max(0,shield.end-elapsed)/(hero?1.74:2.12))+'%';
   if(elapsed>=shield.end){
    shield.el.remove();shield=null;root.classList.remove('pressure');
    impact(me,safe?'#78faff':'#ff436e');
    if(!safe)nativeAbyssHurt(76);
    if(mode!=='running')return;
    tip(safe?'보호 성공':'심해 붕괴',.8)
   }
  }else if(deep){
   if(elapsed>=next&&collapse-elapsed>2.45){pattern(rage);next=elapsed+3.05/speed}
   king.el.classList.toggle('casting',volley-elapsed<.55);
   if(elapsed>=volley){
    fan(king,rage?9:5,.207,22);
    if(rage)for(let i=0;i<12;i++)shoot(king,me,true,21,(i+.5)*tau/12);
    volley=elapsed+3.15/speed
   }
  }
  if(deep&&elapsed>=spawn&&raid.crabs.length<(hero?6:4)){summon();spawn=elapsed+4.3/speed}
  for(const c of raid.crabs){
   const d=dist(c,me),a=Math.atan2(me.v-c.v,me.u-c.u),pace=d>340?110:d<155?-68:0;
   move(c,dt*(pace*Math.cos(a)-c.side*65*Math.sin(a)),dt*(pace*Math.sin(a)+c.side*65*Math.cos(a)));
   c.x=c.u/1600;c.z=ground-c.v/900;c.img.style.scale=c.u>me.u?'1 1':'-1 1';paint(c);
   if(!shield&&elapsed>=c.fire){fan(c,rage?3:1,.27,16);c.fire=elapsed+3.8/speed}
  }
  if(!me.perched&&dist(king,me)<112*DumiRules.actorScale)hurt(deep?24:12);
  if(mode!=='running')return;
  for(let i=zones.length-1;i>=0;i--){
   const q=zones[i];
   if(elapsed>=q.end){q.el.remove();zones.splice(i,1);continue}
   const d=dist(q,me);
   DumiKinetic.paint(q.el,q.type,elapsed-q.fire,q.end-q.fire,q.type==='cloud'?'ink':'sea');
   if(elapsed<q.fire){
    q.el.style.setProperty('--charge',1-(q.fire-elapsed)/q.delay);
    if(q.type==='vortex'&&d<270)move(me,(q.u-me.u)*dt*.56,(q.v-me.v)*dt*.56)
   }else{
    q.el.classList.add('active');
    if(d<q.r){hurt(q.damage);if(mode!=='running')return}
   }
  }
  if(elapsed>=drop){if(items.length<3)item(nativeAbyssDropKind());drop=elapsed+(hero?8:6)}
  for(let i=items.length-1;i>=0;i--){
   const o=items[i],take=dist(o,me)<70&&state.hp<100;
   if(!take&&elapsed-o.born<16)continue;
   o.el.remove();items.splice(i,1);
   if(take){
    const gain=Math.min(100-state.hp,o.id==='forest'?20:o.id==='berry'?10:5);
    state.hp+=gain;state.count=(state.count||0)+1;popup('HP +'+gain,'#caffcf');window.DumiAudio?.play('pickup')
   }
  }
 }
}
