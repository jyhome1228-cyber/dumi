// Count confirmed defeats on the combat clock, including a single area hit.
function createKillChain(host){
 let lastRun,previous=0,lastAt=-Infinity,total=0,banner,timer;
 return (run,kills,now)=>{
  if(run!==lastRun||kills<previous){
   lastRun=run;previous=kills;lastAt=-Infinity;total=0;clearTimeout(timer);banner?.remove();banner=null;return
  }
  if(!run||kills===previous)return;
  total=(now-lastAt<=1.25?total:0)+kills-previous;lastAt=now;previous=kills;
  if(total<2)return;
  if(!banner){banner=document.createElement('div');banner.className='killChain';host.append(banner)}
  banner.classList.toggle('many',total>=5);
  const tier=DumiTalents.active?(total>=10?3:total>=5?2:total>=3?1:0):0;
  if(tier&&banner.dataset.tier!=tier)window.DumiAudio?.play('gift-chain');
  banner.dataset.tier=tier;
  banner.innerHTML='<b>'+total+'</b> '+['연속 처치','연속 격파','대격파','폭풍 격파'][tier]+Array.from({length:Math.min(14,total+5)},(_,i)=>'<i style="--ray:'+i*137+'deg"></i>').join('');
  clearTimeout(timer);timer=setTimeout(()=>{banner.remove();banner=null},1200)
 }
}
// Continuous field. Keep dungeon state, tickets and rankings untouched.
function openFreeField(){
 if(mode==='ready'&&hasMemberAccess()&&!window.DumiSave?.isBusy())reset('free')
}
function freeFieldState(){
 const c=DumiCollection.byId(records.selected),s=initial();
 Object.assign(s,{mapStage:1,difficulty:'normal',level:c.level,maxLevel:c.level,hp:maxHP(c.level)+s.hpBonus,
  fieldSession:{bp:0,crystals:0,auto:false,revive:0,heal:0,respawns:[],zone:'햇살 초원'}});
 return s
}
function freeReward(e){
 const f=state.fieldSession,reward=e.dropBP=50+Math.floor(Math.random()*51);
 const loot=e.golden?DumiMarket.items[6*Math.floor(Math.random()*5)+3]:Math.random()<.25?DumiMarket.roll():null;
 const next={...records,fieldBag:{...records.fieldBag},fieldSeen:{...records.fieldSeen},bp:records.bp+reward};
 if(loot)DumiRecords.addItem(next,loot.id);
 if(e.golden)DumiCollection.queueCrystals(next);
 if(!DumiRecords.save(gameStorage,next)){
  e.hp=1;popup('저장 실패 · 다시 공격해 주세요','#ffc693');return false
 }
 Object.assign(records,next);f.bp+=reward;state.kills++;
 if(e.golden)f.crystals++;
 if(loot){state.bagLoot[loot.id]=(state.bagLoot[loot.id]||0)+1;state.count++}
 if(loot||e.golden)popup((e.golden?'수정체 +1 · ':'')+(loot?loot.name+' +1':''),'#ffedac');
 f.respawns.push({at:elapsed+32+Math.random()*16,gold:!e.golden&&!enemies.some(m=>m.golden)&&!f.respawns.some(m=>m.gold)&&Math.random()<.005});
 f.pending=(f.pending||0)+reward;
 return true
}
function freePause(){
 const f=state.fieldSession;
 const items=DumiMarket.items.filter(o=>state.bagLoot[o.id]).map(o=>'<span>'+DumiMarket.art(o)+o.name+' ×'+state.bagLoot[o.id]+'</span>').join('');
 return '<header class="pause-heading"><img src="'+src(stage(state.level),1,false,state.color)+'" alt=""><div><h1>자유 필드 · '+f.zone+'</h1><span>처치 '+state.kills+'마리 · '+Math.floor(elapsed/60)+'분 '+Math.floor(elapsed%60)+'초</span></div></header>'+
 '<div class="field-summary"><b>+'+f.bp.toLocaleString()+' BP</b><span>수정체 '+f.crystals+'개</span><span>아이템 '+bagSummary()+'개</span>'+items+'</div>'+
 '<p class="pause-reward-note">획득한 보상은 이미 저장됐어요.</p><button class="primary" id="resume">계속하기</button><button class="secondary" id="dialogSettings">게임 설정</button><button class="secondary" id="mainMenu">마을로 돌아가기</button>'
}
function freeRadar(root,width,height){
 const canvas=document.createElement('canvas');canvas.className='field-radar';canvas.width=240;canvas.height=100;
 canvas.setAttribute('aria-label','자유 필드 미니맵');root.append(canvas);
 const ctx=canvas.getContext('2d');
 return me=>{
  ctx.clearRect(0,0,240,100);
  for(const p of [...enemies,me]){
   ctx.beginPath();ctx.fillStyle=p===me?'#98fff4':p.golden?'#ffdb53':'#ffa288';
   ctx.arc(6+p.u/width*228,6+(p.v-290)/(height-290)*88,p===me?6:p.golden?5:2.7,0,Math.PI*2);ctx.fill()
  }
 }
}
