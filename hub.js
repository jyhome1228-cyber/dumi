// Lobby shortcuts delegate to the original actions, including account and stage gates.
const DumiHub=(()=>{
 const groups=[
  ['모험',['chooseStage','freeField','dialogRecords','lobbyTutorial','dialogHelp']],
  ['동료와 성장',['hubBoss','squadOpen','dialogCollection','enhanceOpen','dialogWhale','lobbyManage']],
  ['장비와 재화',['openGear','openItems','openMarket','lobbyGift','townOpen','hubLife','hubWallet']]
 ];
 const labels={chooseStage:'던전 탐험',townOpen:'마을 지도',hubLife:'생활 · 탐험',hubWallet:'재화함',hubBoss:'보스 도감'};
 function goals(){
  const n=DumiCollection.pendingCrystals(records),team=DumiSquad.slots(records);
  const pets=[...Array.from({length:15},(_,i)=>6+i),'abyss','machine','giant','liquid'].map(id=>DumiGuardians.info(records,id));
  const egg=pets.find(g=>g.wins&&!g.hatched),found=pets.filter(g=>g.wins).length;
  const entries=[];
  if(n)entries.push(['수정체 '+n+'개 개봉','듀미 구출',()=>openCrystal('ready')]);
  if(egg)entries.push([egg.name+' 부화','수호자 편성',()=>DumiGrowth.open(egg.id)]);
  if(!team.length&&pets.some(g=>g.hatched))entries.push(['첫 수호자 편성','함께 던전 도전',()=>DumiSquad.open()]);
  if(!records.tutorialSeen&&!records.totalRuns)entries.push(['첫걸음의 숲','수정체 1개 획득',()=>openTutorial(true)]);
  if(records.lifeDust>=5)entries.push(['가루로 확정 구출','마을 재화함',openTownWallet]);
  const stage=pets.find(g=>!g.wins&&Number(g.id));
  const forest=[0,1,2,3,4,5].find(i=>(i!==0||!records.clearedStages)&&!DumiRecords.stageCleared(records,i)&&DumiRecords.stageAvailable(records,i));
  if(!found&&forest!=null)entries.push([mapConfig(forest).name+' 클리어',forest===5?'첫 수호자 도전':mapConfig(forest+1).name+' 도전',()=>openStageBrief(forest,'ready',records.selectedDifficulty)]);
  if(stage)entries.push([stage.name+' 격파','수호자의 알 획득',()=>openStageBrief(+stage.id,'ready',records.selectedDifficulty)]);
  if(found<19)entries.push(['히든 보스 도전','보스 도감 완성',()=>$('chooseStage').click()]);
  entries.push(['수호자 육성','각성 도전',()=>openRecords('bosses')]);
  return {entries,found}
 }
 function menu(world){
  if($('hubMenu'))return;
  const d=document.createElement('dialog');d.id='hubMenu';d.setAttribute('aria-label','전체 메뉴');
  const p=DumiTown.progress(records);
  d.innerHTML='<header><b>전체 메뉴</b><span>듀미 '+p.owned.length+'/46 · 수호자 '+goals().found+'/19</span><button aria-label="닫기">×</button></header>'+
   groups.map(([name,ids])=>'<section><h2>'+name+'</h2><div>'+ids.map(id=>{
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
  function bosses(){openRecords('bosses')}
  add(left,'hubBoss','보스 도감','<img alt="" src="assets/crystal.webp">',bosses);
  left.append($('squadOpen'),$('enhanceOpen'));
  $('squadOpen').querySelector('img').src='assets/vector/dumi-0-1.svg';
  $('enhanceOpen').querySelector('img').src='assets/vector/xp.svg';
  const life=add(right,'hubLife','생활 · 탐험','<img alt="" src="assets/house.png">',()=>DumiLife.open(false));
  right.append($('lobbyGift'));
  add(right,'hubAll','전체 메뉴','<svg viewBox="0 0 24 24" fill="currentColor"><path d="M2 2h8v8H2zm12 0h8v8h-8zM2 14h8v8H2zm12 0h8v8h-8z"/></svg>',()=>menu(world));
  add(stash,'hubWallet','재화함','<img src="assets/vector/life.svg" alt="">',openTownWallet);
  const slot=world.querySelector('.lobby-crystal-slot');
  if($('openStoredCrystals'))stash.append($('openStoredCrystals'));
  const goal=document.createElement('button');goal.id='hubGoal';slot.append(goal);
  const refresh=()=>{
   const {entries,found}=goals(),[current]=entries;
   goal.innerHTML='<small>현재 목표 <em>수호자 '+found+'/19</em></small><b>'+current[0]+'</b><span>다음 · '+(current[1])+'</span>';
   goal.onclick=current[2];
   const status=DumiLife.status(records,Date.now());
   life.classList.toggle('hub-ready',!!status.ready);
   life.querySelector('b').textContent=status.ready?'보상 받기':'생활 · 탐험';
   $('hubBoss').classList.toggle('hub-ready',Object.values(records.guardianGrowth||{}).some(g=>g.egg));
  };
  refresh();
  const timer=setInterval(()=>{if(!world.isConnected)return clearInterval(timer);if(!!DumiLife.status(records,Date.now()).ready!==life.classList.contains('hub-ready'))refresh()},5000);
  const onclose=e=>{if(world.isConnected&&['lifePanel','squadEditor','guardianNursery','townMap','townWallet'].includes(e.target.id))refresh()};
  document.addEventListener('close',onclose,true);
  const observer=new MutationObserver(()=>{if(!world.isConnected){clearInterval(timer);document.removeEventListener('close',onclose,true);observer.disconnect()}});
  observer.observe($('dialog'),{childList:true})
 }
 return {mount}
})();
