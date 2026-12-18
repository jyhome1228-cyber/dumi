// Lobby shortcuts delegate to the original actions, including account and stage gates.
const DumiHub=(()=>{
 const groups=[
  ['모험',['chooseStage','freeField','dialogRecords','lobbyTutorial','dialogHelp']],
  ['동료와 성장',['hubBoss','squadOpen','dialogCollection','enhanceOpen','dialogWhale','lobbyManage']],
  ['장비와 재화',['openGear','openItems','openMarket','lobbyGift','townOpen','hubLife','hubWallet']]
 ];
 const labels={openStoredCrystals:'수정체 개봉',chooseStage:'던전 탐험',townOpen:'마을 지도',hubLife:'생활 · 탐험',hubWallet:'재화함',hubBoss:'보스 도감'};
 // Keep the selected hunt local to the current play session, outside the save economy.
 let hunt=null;
 document.addEventListener('dumi-auth-state',()=>{if(hunt&&hunt.owner!==records)hunt=null});
 function target(){
  if(!hunt||hunt.owner!==records)return null;
  const g=DumiGuardians.info(records,hunt.id);
  if(!g||g.wins>=hunt.goal){hunt=null;return null}
  return {...g,goal:hunt.goal}
 }
 function route(id){
  if(runOpen||window.DumiSave?.isBusy()||window.DumiSave?.isRestoring?.())return;
  if(mode!=='ready')returnMain(false);
  if(mode!=='ready'||window.DumiSave?.guestTrialUsed())return;
  if(Number(id))return openStageBrief(+id,'ready',records.selectedDifficulty);
  show('stages');
  $('dialog').querySelector('[data-zone="4"]').click();
  const b=$('dialog').querySelector('[data-hc-start="'+id+'"]');
  if(b){b.scrollIntoView({block:'center'});if(!b.disabled)b.click()}
 }
 function bindBook(panel){
  battleDepth.portraits(panel);
  if(runOpen||recordReturn!=='ready')return;
  const pinned=target();
  panel.querySelectorAll('[data-hunt]').forEach(box=>{
   const id=box.dataset.hunt,g=DumiGuardians.info(records,id);
   const goal=g.owned?[1,3,7].find(n=>g.wins<n):g.wins+1;
   const active=pinned?.id===id;
   box.innerHTML='<button class="secondary" data-go>도전 정보</button>'+
    (goal?'<button class="secondary" data-pin aria-pressed="'+active+'">'+(active?'✓ 목표 해제':'목표 설정')+'</button>':'');
   box.querySelector('[data-go]').onclick=()=>route(id);
   const pin=box.querySelector('[data-pin]');
   if(pin)pin.onclick=()=>{
    hunt=active?null:{owner:records,id,goal};
    bindBook(panel);
    box.querySelector('[data-pin]').focus({preventScroll:true});
    (box.parentElement.querySelector('.pin-note')||panel.querySelector('[data-hunt-note]')).textContent=active?'목표를 해제했어요.':g.name+' · '+goal+'회 격파를 마을 목표로 설정했어요.'
   }
  })
 }
 function result(panel,won){
  if(runOpen||state.fieldSession||window.DumiSave?.guestTrialUsed())return;
  const n=state.mapStage,g=n>=6?DumiGuardians.info(records,n):null;
  const pinned=target();
  let title,detail,label,action;
  if(!won){
   const levels=['easy','normal','hero','legend'],lower=levels[levels.indexOf(state.difficulty)-1];
   title='다시 도전하기 전에';
   detail=n>=16?stageStories[n][2]:n>=6?'보스의 공격 예고를 보고 이동하세요. 도감에서 동행 수호자를 바꿀 수 있어요.':'위험할 땐 점프한 뒤 내려찍기로 주변 적을 정리하세요.';
   label=lower?difficultyName(lower)+'로 준비':'듀미 강화소';
   action=()=>{if(lower)openStageBrief(n,'ready',lower);else{returnMain();$('enhanceOpen')?.click()}};
  }else if(panel.querySelector(".guardian-reward")&&(!g?.hatched||!DumiSquad.slots(records).length)){
   return;
  }else if(g?.egg){
   title=g.name+'의 알';detail='무료로 부화한 뒤 전투에 편성할 수 있어요.';label='부화하기';action=()=>DumiGrowth.open(g.id);
  }else if(g?.hatched&&!DumiSquad.slots(records).length){
   title='함께 출발 · '+g.name;detail='수호자를 편성하면 전투 경험치를 함께 얻어요.';label='전투 편성';action=()=>DumiSquad.open();
  }else if(pinned){
   title=pinned.name+' 격파 · '+pinned.wins+' / '+pinned.goal;detail='목표 달성까지 '+(pinned.goal-pinned.wins)+'회 남았어요.';label='도전 정보';action=()=>route(pinned.id);
  }else if(n<20&&DumiRecords.stageAvailable(records,n+1)){
   title='다음 모험 · '+mapConfig(n+1).name;
   detail=n+1>=6?DumiGuardians.info(records,n+1).name+' · '+(DumiGuardians.info(records,n+1).owned?'다시 격파하면 영혼 조각 획득':'격파 후 수호자 수집하기'):'숲을 클리어하고 수정체를 모아 듀미를 구출하세요.';
   label='다음 던전';action=()=>route(n+1);
  }else{
   title='수호자 수집';detail='도감에서 다음에 도전할 보스를 선택하세요.';label='보스 도감';action=()=>{returnMain();openRecords('bosses')};
  }
  const card=document.createElement('div');card.className='hunt-next';
  card.innerHTML='<div><b></b><span></span></div><button class="secondary"></button>';
  card.querySelector('b').textContent=title;card.querySelector('span').textContent=detail;
  const b=card.querySelector('button');b.textContent=label;b.onclick=action;
  panel.querySelector('.result-rewards').before(card)
 }
 function goals(){
  const n=DumiCollection.pendingCrystals(records),team=DumiSquad.slots(records);
  const pets=[...Array.from({length:15},(_,i)=>6+i),'abyss','machine','giant','liquid'].map(id=>DumiGuardians.info(records,id));
  const egg=pets.find(g=>g.egg),found=pets.filter(g=>g.owned).length;
  const entries=[];
  const ready=pets.find(g=>g.attempts);
  if(ready)entries.push([ready.name+' · 수호자 수집하기','조각 '+ready.pieces+' / 20',()=>{bossBookFilter='bond';openRecords('bosses')}]);
  const chosen=target();
  if(chosen)entries.push([chosen.name+' · '+chosen.wins+'/'+chosen.goal+'회',!chosen.owned?'수호자 수집하기':'격파 보너스 상승',()=>route(chosen.id)]);
  if(n)entries.push(['수정체 '+n+'개 개봉','듀미 구출',()=>openCrystal('ready')]);
  if(egg)entries.push([egg.name+' 부화','수호자 편성',()=>DumiGrowth.open(egg.id)]);
  if(!team.length&&pets.some(g=>g.hatched))entries.push(['첫 수호자 편성','함께 던전 도전',()=>DumiSquad.open()]);
  if(!records.tutorialSeen&&!records.totalRuns)entries.push(['첫걸음의 숲','수정체 1개 획득',()=>openTutorial(true)]);
  if(records.lifeDust>=5)entries.push(['가루로 확정 구출','마을 재화함',openTownWallet]);
  const stage=pets.find(g=>!g.owned&&Number(g.id));
  const forest=[0,1,2,3,4,5].find(i=>(i!==0||!records.clearedStages)&&!DumiRecords.stageCleared(records,i)&&DumiRecords.stageAvailable(records,i));
  if(!found&&forest!=null)entries.push([mapConfig(forest).name+' 클리어',forest===5?'첫 수호자 도전':mapConfig(forest+1).name+' 도전',()=>openStageBrief(forest,'ready',records.selectedDifficulty)]);
  if(stage)entries.push([stage.name+' 격파','수호자 수집하기',()=>openStageBrief(+stage.id,'ready',records.selectedDifficulty)]);
  if(found<19)entries.push(['히든 보스 도전','보스 도감 완성',()=>{$('chooseStage').click();$('dialog').querySelector('[data-zone="4"]').click()}]);
  entries.push(['수호자 육성','각성 도전',()=>openRecords('bosses')]);
  return {entries,found}
 }
 function menu(world){
  if($('hubMenu'))return;
  const d=document.createElement('dialog');d.id='hubMenu';d.setAttribute('aria-label','전체 메뉴');
  const p=DumiTown.progress(records);
  d.innerHTML='<header><b>전체 메뉴</b><span>듀미 '+p.owned.length+'/46 · 수호자 '+goals().found+'/19</span><button aria-label="닫기">×</button></header>'+
   groups.map(([name,ids])=>'<section><h2>'+name+'</h2><div>'+(name==='모험'&&$('openStoredCrystals')?[...ids,'openStoredCrystals']:ids).map(id=>{
    const el=$(id),icon=el.querySelector('.lobby-destination-art')?.innerHTML||'✦';
    return '<button data-link="'+id+'"><i aria-hidden="true">'+icon+'</i><b>'+(labels[id]||el.querySelector('b').textContent)+'</b>'+(el.classList.contains('member-locked')?'<small>로그인</small>':'')+'</button>'
   }).join('')+'</div></section>').join('');
  document.body.append(d);d.onclose=()=>d.remove();
  d.onclick=e=>{
   const b=e.target.closest('button');if(!b)return;
   d.close();if(b.dataset.link&&world.isConnected&&mode==='ready')$(b.dataset.link)?.click()
  };d.showModal()
 }
 function mount(world){
  const left=world.querySelector('.lobby-left'),right=world.querySelector('.lobby-right');
  const stash=document.createElement('div');stash.hidden=true;stash.className='hub-stash';world.append(stash);
  stash.append(...left.children,...right.children);
  const add=(parent,id,title,icon,action)=>{
   const b=document.createElement('button');b.id=id;b.className='lobby-destination';b.type='button';
   b.innerHTML='<span class="lobby-destination-art" aria-hidden="true">'+icon+'</span><b>'+title+'</b>';
   parent.append(b);b.onclick=action;return b
  };
  function bosses(){bossBookFilter=Object.values(records.guardianGrowth||{}).some(g=>g?.attempts)?'bond':Object.values(records.guardianGrowth||{}).some(g=>g?.egg)?'eggs':'all';openRecords('bosses')}
  add(left,'hubBoss','보스 도감','<img alt="" src="assets/crystal.webp">',bosses);
  left.append($('squadOpen'),$('enhanceOpen'));
  $('squadOpen').querySelector('img').src='assets/vector/dumi-0-1.svg';
  $('enhanceOpen').querySelector('img').src='assets/vector/xp.svg';
  const life=add(right,'hubLife','생활 · 탐험','<img alt="" src="assets/house.png">',()=>DumiLife.open(false));
  right.append($('lobbyGift'));
  add(right,'hubAll','전체 메뉴','<svg viewBox="0 0 24 24" fill="currentColor"><path d="M2 2h8v8H2zm12 0h8v8h-8zM2 14h8v8H2zm12 0h8v8h-8z"/></svg>',()=>menu(world));
  add(stash,'hubWallet','재화함','<img src="assets/vector/life.svg" alt="">',openTownWallet);
  const slot=world.querySelector('.lobby-crystal-slot');
  if($('openStoredCrystals')){
   stash.append($('openStoredCrystals'));

  }
  const goal=document.createElement('button');goal.id='hubGoal';slot.append(goal);
  const refresh=()=>{
   const {entries,found}=goals(),[current]=entries;
   goal.innerHTML='<small>현재 목표 <em>수호자 '+found+'/19</em></small><b>'+current[0]+'</b><span>다음 · '+(current[1])+'</span>';
   goal.onclick=current[2];
   const status=DumiLife.status(records,Date.now());
   life.classList.toggle('hub-ready',!!status.ready);
   life.querySelector('b').textContent=status.ready?'보상 받기':'생활 · 탐험';
   $('hubBoss').classList.toggle('hub-ready',Object.values(records.guardianGrowth||{}).some(g=>g?.egg||g?.attempts));
  };
  refresh();
  const timer=setInterval(()=>{if(!world.isConnected)return clearInterval(timer);if(!!DumiLife.status(records,Date.now()).ready!==life.classList.contains('hub-ready'))refresh()},5000);
  const onclose=e=>{if(world.isConnected&&['lifePanel','squadEditor','guardianNursery','townMap','townWallet'].includes(e.target.id))refresh()};
  document.addEventListener('close',onclose,true);
  const observer=new MutationObserver(()=>{if(!world.isConnected){clearInterval(timer);document.removeEventListener('close',onclose,true);observer.disconnect()}});
  observer.observe($('dialog'),{childList:true})
 }
 return {mount,bindBook,result}
})();
