// Slots are validated against live ownership both at edit time and on dungeon entry.
const DumiSquad=(()=>{
 const elements={0:'바람',1:'대지',2:'얼음',3:'빛',4:'불',5:'달빛',6:'얼음',7:'물',8:'불',9:'바람',10:'빛',11:'독',12:'얼음',13:'빛',14:'어둠',15:'어둠',16:'불',17:'대지',18:'얼음',19:'바람',20:'번개',21:'물',22:'물',23:'물',24:'얼음',25:'어둠',26:'얼음',27:'얼음',28:'얼음',29:'얼음',30:'얼음',31:'대지',32:'불',33:'번개',34:'빛',35:'불',abyss:'물',machine:'번개',giant:'대지',liquid:'독'};
 const pairs=[
  ['불','얼음','열충격','빙결된 적을 공격하면 주변에 폭발 피해'],
  ['물','번개','감전','연쇄 공격 대상 2마리 추가'],
  ['바람','불','화염 폭풍','불 속성 기술이 주변에 3초간 화염 피해'],
  ['대지','빛','수호의 축복','12초마다 피격 1회 방어'],
  ['독','어둠','심연의 침식','고유 기술에 3초간 추가 독 피해']
 ];
 const element=id=>elements[id];
 const pair=ids=>pairs.find(([a,b])=>ids.some(i=>element(i)===a)&&ids.some(i=>element(i)===b));
 const slots=r=>{const g=DumiGuardians.info(r,r.summonBoss);return [g?.hatched?g.id:String(r.forestStarter)]};
 function current(r){
  const has=id=>r.fieldBag?.[id]>0?id:'';
  return {first:slots(r)[0],gem:has(r.squadGem),spirit:has(r.squadSpirit)}
 }
 function support(plan){
  const gem=DumiRecords.gems.find(g=>g.id===plan.gem);
  const spirit=DumiRecords.companions.find(o=>o.id===plan.spirit);
  const power=gem?.id.startsWith('atk')?Number(gem.id.slice(-1)):0;
  const heal=gem?.id.startsWith('def')?Number(gem.id.slice(-1)):0;
  const speed=spirit?.id==='cosmos'||spirit?.id==='shadow'||spirit?.id==='aurora';
  const regen=['sun','pearl','ocean'].includes(spirit?.id);
  return {power:power+(spirit&&!regen&&!speed?2:0),heal:heal+(regen?2:0),period:speed?4.5:5}
 }
 function save(changes){
  if(runOpen||window.DumiSave?.isBusy())return false;
  const copy={...records,...changes};
  if(!DumiRecords.save(gameStorage,copy))return false;
  Object.assign(records,copy);return true
 }
 function open(){
  if(document.querySelector('#squadEditor[open]')||runOpen||!['ready','records','cleared'].includes(mode))return;
  const dialog=document.createElement('dialog');dialog.id='squadEditor';dialog.setAttribute('aria-label','전투 편성');
  document.body.append(dialog);
  const bosses=DumiGuardians.available(records);
  const active=slots(records)[0];
  let chosen=bosses.find(g=>g.id===active)||bosses[0];
  dialog.innerHTML=`<header><b>전투 편성</b><button data-close aria-label="닫기">×</button></header>
   <p>${chosen?'함께 싸울 보스 한 마리를 선택하세요.':'보스를 수집하면 함께 전투에 나갈 수 있어요.'}</p>
   <section aria-label="보유 보스">${bosses.map(g=>`<button data-boss="${g.id}" aria-pressed="${g===chosen}">
    <img src="${g.art}" alt=""><b>${g.name}</b><small>${g.id===active?'편성 중 · ':''}Lv.${g.level}</small></button>`).join('')}</section>
   <output role="status"></output><footer><button data-act="apply"></button></footer>`;
  const apply=dialog.querySelector('[data-act]'),note=dialog.querySelector('output');
  function update(){
   for(const btn of dialog.querySelectorAll('[data-boss]'))btn.setAttribute('aria-pressed',String(btn.dataset.boss===chosen.id));
   note.textContent=chosen?'적이 가까워지면 자동 소환해요. MP 50 · 15초 전투 · 재사용 30초':'';
   apply.textContent=!chosen||chosen.id===active?'확인':chosen.name+' 데려가기'
  }
  dialog.querySelector('[data-close]').onclick=()=>dialog.close();
  dialog.querySelector('section').onclick=e=>{
   const btn=e.target.closest('[data-boss]');if(!btn)return;
   chosen=bosses.find(g=>g.id===btn.dataset.boss);update()
  };
  apply.onclick=()=>{
   if(!chosen||chosen.id===active)return dialog.close();
   if(!DumiGuardians.info(records,chosen.id)?.hatched){note.textContent='현재 데려갈 수 없는 보스예요.';return}
   if(!save({summonBoss:chosen.id})){note.textContent='저장할 수 없어요. 잠시 후 다시 시도하세요.';return}
   window.DumiAudio?.play('gift-pick');dialog.close();
   if(mode==='records')renderBossBook();else show(mode)
  };
  dialog.onkeydown=e=>e.stopPropagation();dialog.onclose=()=>dialog.remove();update();dialog.showModal();
  dialog.querySelector('[aria-pressed=true]')?.scrollIntoView({block:'nearest'})
 }
 return {open,pair,element,slots,current,support}
})();
