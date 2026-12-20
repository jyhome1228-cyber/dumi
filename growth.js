// New roster starts empty, independent of legacy wins and saves.
const DumiGrowth=(()=>{
 const clamp=(x,max=999999)=>Math.max(0,Math.min(max,Math.floor(Number(x)||0)));
 function need(id){return Number.isInteger(+id)?Math.min(10,5+Math.floor(+id/5)):10}
 function read(r,id,wins){
  const raw=r.guardianRosterV2?.[id];
  const owned=(wins>0||raw?.summoned===true||String(r.forestStarter)===String(id))&&raw?.wild===false,egg=false,hatched=owned;
  const pieces=clamp(raw?.pieces),attempts=clamp(raw?.attempts,wins);
  const xp=hatched?clamp(raw.xp,2800):0;
  const bond=hatched?clamp(raw?.bond,100):0;
  const awake=hatched&&xp===2800&&raw?.awake===true;
  const level=awake?30:hatched?1+Math.floor(xp/100):0;
  const form=level===30?'각성체':level>=20?'성체':level>=10?'성장기':level?'유년기':'알';
  return {need:need(id),owned,egg,pieces,attempts,duplicateBP:raw?.duplicateBP,outcome:raw?.outcome,hatched,xp,bond,awake,level,form,legend:!!r.legendStageTimes?.[id]}
 }
 function drop(r,id,roll=Math.random()){
  const g=DumiGuardians.info(r,id);
  if(!g?.wins||r.guardianRosterV2?.[id]?.lastWin===g.wins)return;
  const next=resolveCollect(r,id,roll,false,true);
  if(next)Object.assign(r,next)
 }
 function duplicateBP(r){
  const before=clamp(r.bp,100000000);
  r.bp=Math.min(100000000,before+50000);
  return r.bp-before
 }
 function duplicateText(amount){
  return amount?'중복 보스 · +'+amount.toLocaleString('ko-KR')+' BP':'중복 보스 · BP 보유 한도 도달'
 }
 function resolveCollect(r,id,roll,exchange,automatic=false){
  const g=DumiGuardians.info(r,id);
  if(!g||(exchange?g.pieces<g.need:((!automatic&&!g.attempts)||!(roll>=0&&roll<1))))return null;
  const win=exchange||roll<.03,fragment=!automatic&&!win&&roll<.05;
  const entry={...r.guardianRosterV2?.[id],lastWin:g.wins,
   pieces:g.pieces+(exchange?-g.need:Number(fragment)),attempts:g.attempts-Number(!exchange&&!automatic),
   outcome:win?(g.owned?'duplicate':exchange?'complete':'friend'):fragment?'piece':'miss'};
  const copy={...r,guardianRosterV2:{...r.guardianRosterV2,[id]:entry}};
  if(win){
   if(g.owned)entry.duplicateBP=duplicateBP(copy);
   else Object.assign(entry,{wild:false,summoned:true,egg:false,xp:0,bond:0,awake:false})
  }
  return copy
 }
 function befriend(r,id,roll){return resolveCollect(r,id,roll,false)}
 function exchangeMaterials(r,id){return resolveCollect(r,id,null,true)}

 function multiplier(level){
  const lv=Math.max(1,Math.min(10,Number(level)||1));
  return Math.round((lv<=5?1+(lv-1)*.25:2+(lv-5)*.4)*100)/100
 }
 // Keep the existing save format and legacy levels. One matching trophy buys one level.
 function upgrade(r,id){
  const g=DumiGuardians.info(r,id)
  if(!g?.owned||g.level>=10||g.pieces<1)return null
  const entry={...r.guardianRosterV2[id],pieces:g.pieces-1,xp:g.xp+100,egg:false}
  return {...r,guardianRosterV2:{...r.guardianRosterV2,[id]:entry}}
 }
 function open(){openRecords('bosses')}
 const marks={
  얼음:'M0 -7V7M-6 -4L6 4M6 -4L-6 4',물:'M0 -7Q-10 5 0 6Q10 5 0 -7Z',
  불:'M0 -7Q7 0 4 4Q0 8 -4 4Q-7 1 -4 -3L-2 0Z',바람:'M-6 -2H1A2 2 0 1 0 -1 -4M-5 2H4A2 2 0 1 1 2 4',
  빛:'M0 -7L2 -2L7 0L2 2L0 7L-2 2L-7 0L-2 -2Z',독:'M-5 0L-2 -5H3L6 0L3 5H-2ZM0 -1V1',
  어둠:'M3 -6A6 6 0 1 0 5 4Q-3 4 3 -6Z',대지:'M-7 4L0 -6L7 4ZM-4 0H4',번개:'M2 -7L-5 1H0L-2 7L5 -1H0Z'
 };
 function crest(g){
  if(!g.hatched)return '';
  const adult=g.level>=20;
  return `<svg class="pet-crest" aria-hidden="true" viewBox="-60 -60 120 120" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round">
  ${adult?'<circle r="48" opacity=".6" stroke-dasharray="18 7.13"/><path d="M-47 -27A54 54 0 0 0 -47 27M47 -27A54 54 0 0 1 47 27"/>':''}
  ${g.awake?'<path fill="#ffc969" stroke="#fff3ab" d="M-46 -10L-59 -23L-56 -4L-46 5L-57 2L-51 16L-42 20M46 -10L59 -23L56 -4L46 5L57 2L51 16L42 20M-14 -44L-20 -56L-6 -49H6L20 -56L14 -44Z"/>':''}
  ${g.legend?'<g fill="#ffe28b" stroke="#fff4bc" stroke-width="1.5"><path d="M-28 -52L-15 -46L0 -59L15 -46L28 -52L21 -36Q0 -42 -21 -36Z"/><path fill="#803bea" d="M0 -54L6 -48L0 -42L-6 -48Z"/><path d="M-38 -46L-36 -40L-31 -38L-36 -36L-38 -30L-40 -36L-45 -38L-40 -40Z M38 -46L40 -40L45 -38L40 -36L38 -30L36 -36L31 -38L36 -40Z"/></g>':''}
  ${g.legend?'':g.level>=10?'<g transform="translate(0 -48)"><circle r="10" fill="#102c28"/><path d="'+marks[DumiSquad.element(g.id)]+'"/></g>':'<path d="M-9 -41Q-9 -51 0 -45Q9 -51 9 -41Q9 -37 0 -32Q-9 -37 -9 -41" fill="currentColor"/>'}
  </svg>`
 }
 function decorate(el,g){
  el.querySelector('.pet-crest')?.remove();
  if(!g){delete el.dataset.form;return}
  el.dataset.form=g.form;el.style.setProperty('--aura',g.color);
  el.insertAdjacentHTML('afterbegin',crest(g))
 }
 function portrait(g){
  return '<span class="growth-art" data-form="'+g.form+'" style="--aura:'+g.color+'">'+crest(g)+(g.hatched?'<img src="'+(g.art||'assets/crystal.webp')+'" alt="'+g.name+'">':'<i class="guardian-egg"></i>')+'</span>'
 }

 return {duplicateBP,duplicateText,need,read,drop,befriend,exchangeMaterials,multiplier,portrait,open,upgrade,decorate}
})();