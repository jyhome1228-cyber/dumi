// Foot positions use the same elliptical distance as the field attacks.
function giantBounds(u,v){
 const edge=Math.abs(u-800)/700;
 return edge<=1&&v>=390+edge**4*85&&v<=816-edge**4*90
}
function giantHit(a,b,power){
 if(b!==boss||a.clearPending||elapsed<b.introUntil||power<=0)return;
 b.hp=Math.max(0,b.hp-power);
 a.bossDamage=a.score=1000*(b.maxHp-b.hp)/b.maxHp;
 b.flash=elapsed+.14;window.DumiAudio?.play('hit');
 if(b.hp)return;
 game.classList.remove('boss-active');boss=null;
 b.el.classList.add('fallen');
 finishNativeAbyss(true,'듀골리앗을 격파했습니다!')
}
function createGiant({fx,raid:a,me,item,items,entity,paint,move,dist,hurt,node,notice,hero}){
 const hp=heroHP(1000),b=entity('gorge-titan',980,531,386,raidArt('giant'));
 boss=Object.assign(b,{big:true,id:'giant',c:{name:'듀골리앗'},hp,maxHp:hp,introUntil:1.3,du:0,dv:0,cast:0});
 game.classList.add('boss-active');window.DumiAudio?.setChallenge('giant-boss');
 immuneUntil=1.8;a.nextSkill=2.5;a.nextUltimateAt=24;a.rootUntil=0;
 let message='듀골리앗 등장 · 붉은 범위를 피하세요',until=2;
 function say(s,t){message=s;until=elapsed+t}
 function resize(q,r){
  q.r=r;q.el.style.width=2*r+'px';q.el.style.height=2*r/1.32+'px'
 }
 function mark(index,u,v,r,delay,life,type='spot'){
  const p=raidPatterns.giant[index],el=node('gorge-mark '+type);
  const q={index,u,v,el,type,start:elapsed,fire:elapsed+delay,life,damage:p[4]*(type==='haven'?2:1)};
  resize(q,r);el.style.left=u+'px';el.style.top=v+'px';
  if(type==='haven')node('b',el).textContent='안전지대';
  else if(type==='spot')el.dataset.cast=p[5];
  a.hazards.push(q)
 }
 function cast(index){
  const stage=a.phase,delay=(hero?.97:1.13)-.07*(stage-1);
  const angle=Math.atan2((me.v-b.v)*1.32,me.u-b.u);
  b.cast=elapsed+delay;
  say(raidPatterns.giant[index][0]+[' · 붉은 원 밖으로',' · 낙석 주의',' · 뿌리를 피하세요',' · 충격파를 뛰어넘으세요',' · 균열 옆으로 이동',' · 초록 원 안으로!'][index],delay+.7);
  switch(index){
   case 0:
    mark(0,me.u,me.v,157+stage*11,delay,.4);
    if(stage===3)mark(0,me.u+Math.cos(angle)*244,me.v+Math.sin(angle)*184,145,delay+.33,.4);
    break;
   case 1:
    for(let i=0;i<stage+2;i++){
     const offset=Math.ceil(i/2)*(i%2?1:-1);
     mark(1,me.u+offset*161,me.v+Math.sin(i*2)*73,97,delay+i*.21,.42)
    }
    break;
   case 2:
    for(let i=0;i<stage+2;i++){
     const t=angle+2*Math.PI*i/(stage+2);
     mark(2,me.u+155*Math.cos(t),me.v+117*Math.sin(t),88,delay,1.9)
    }
    mark(2,me.u,me.v,82,delay+.32,1.4);
    break;
   case 3:
    mark(3,b.u,b.v,109,delay,2.8,'wave');
    if(stage>1)mark(3,b.u,b.v,109,delay+.94,2.8,'wave');
    break;
   case 4:
    for(const t of stage===3?[angle-.31,angle,angle+.31]:[angle]){
     for(let i=1;i<=9;i++){
      const u=b.u+125*i*Math.cos(t),v=b.v+125*i*Math.sin(t)/1.32;
      if(!giantBounds(u,v))break;
      mark(4,u,v,83,delay+i*.085,.55)
     }
    }
    break;
   case 5:{
    // Pick a reachable refuge even when the player is near an edge.
    const u=me.u+(me.u<800?312:-312),v=me.v+(me.v<600?102:-102);
    mark(5,u,v,157,2.65,.54,'haven');b.cast=elapsed+3.2;
    say('협곡 붕괴 · 초록 원 안으로!',3.2);
    break
   }
  }
 }
 function hazards(){
  for(let i=a.hazards.length-1;i>=0;i--){
   const q=a.hazards[i],t=elapsed-q.fire;
   if(t>=q.life){q.el.remove();a.hazards.splice(i,1);continue}
   const d=dist(me,q);
   if(q.type==='spot')DumiKinetic.paint(q.el,q.el.dataset.cast,t,q.life,q.index===2?'leaf':'stone');
   if(q.type==='haven'){
    q.el.classList.toggle('inside',d<=q.r);
    q.el.firstChild.textContent=t<0?(d<=q.r?'안전 ':'이곳으로 ')+Math.ceil(-t):'안전지대'
   }
   if(t<0){q.el.style.setProperty('--fill',1+t/(q.fire-q.start));continue}
   if(!q.live){
    q.live=true;q.el.classList.add('live');
    if(q.type!=='spot'||q.index===0)window.DumiAudio?.play('slam')
   }
   if(q.type==='wave'){resize(q,109+440*t);fx.ring(q.u,q.v,q.r)}
   const danger=q.type==='wave'?Math.abs(d-q.r)<34:q.type==='haven'?d>q.r:d<q.r;
   if(!danger||q.hit||(me.perched&&q.type==='wave'))continue;
   const old=state.hp;
   hurt(q.damage);
   if(mode!=='running')return;
   if(state.hp!==old){
    q.hit=true;
    if(q.index===2)a.rootUntil=elapsed+1.4
   }
  }
 }
 function recover(){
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
   state.hp+=gain;state.count=(state.count||0)+1;
   popup('HP +'+gain,'#caffcf');window.DumiAudio?.play('pickup')
  }
 }
 return dt=>{
  const phase=b.hp>b.maxHp*.7?1:b.hp>b.maxHp*.3?2:3;
  if(a.phase!==phase){
   a.phase=phase;b.el.dataset.phase=phase;
   if(!a.hazards.some(q=>q.type==='haven'))say(phase===2?'2단계 · 연속 충격파':'3단계 · 듀골리앗 분노',1.4)
  }
  const d=dist(b,me),stopped=elapsed<Math.max(b.introUntil,b.companionStunUntil||0);
  const speed=stopped||elapsed<b.cast||d<134*DumiRules.actorScale?0:(56+phase*13)/d;
  const [du,dv]=move(b,(me.u-b.u)*speed*dt,(me.v-b.v)*speed*dt);
  b.du=du/(dt||1);b.dv=dv/(dt||1);
  b.img.style.scale=b.u<me.u?'-1 1':'1 1';
  b.el.classList.toggle('winding',elapsed<b.cast&&!stopped);
  b.el.classList.toggle('struck',elapsed<b.flash);paint(b);
  if(d>=113*DumiRules.actorScale)b.contactStunRolled=false;
  else if(!stopped){
   const before=state.hp;if(!me.perched)hurt(16);
   if(mode!=='running')return;
   if(state.hp<before)tryBossContactStun(b)
  }
  if(!stopped&&elapsed>=a.nextSkill){
   const ultimate=elapsed>=a.nextUltimateAt;
   cast(ultimate?5:a.skill++%5);
   if(ultimate)a.nextUltimateAt=elapsed+27;
   a.nextSkill=elapsed+(ultimate?5.5:4.3-(phase-1)*.38)*(hero?.91:1)
  }
  hazards();if(mode!=='running')return;
  recover();
  const tip=playerStunned()?'기절 · '+Math.ceil(state.stunUntil-elapsed)+'초':elapsed<until?message:elapsed<a.rootUntil?'뿌리 속박 · 이동 속도 감소':'';
  notice.hidden=!tip;setText(notice,tip)
 }
}
