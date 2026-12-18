// Existing recruits keep their signature skill. New drops have an explicit egg record.
const DumiGrowth=(()=>{
 const clamp=(x,max=999999)=>Math.max(0,Math.min(max,Math.floor(Number(x)||0)));
 function read(r,id,wins){
  const raw=r.guardianGrowth?.[id];
  const hatched=!!wins&&raw?.egg!==true;
  const xp=hatched?clamp(raw?raw.xp:900,2800):0;
  const bond=hatched?clamp(raw?.bond,100):0;
  const awake=hatched&&xp===2800&&raw?.awake===true;
  const level=awake?30:hatched?1+Math.floor(xp/100):0;
  const form=level===30?'각성체':level>=20?'성체':level>=10?'성장기':level?'유년기':'알';
  return {hatched,xp,bond,awake,level,form,legend:!!r.legendStageTimes?.[id]}
 }
 function drop(r,id){
  const g=DumiGuardians.info(r,id);if(!g?.rank)return;
  if(g.wins===1)r.guardianGrowth={...r.guardianGrowth,[id]:{egg:true,xp:0,bond:0}};
  else r.soulPieces=clamp(clamp(r.soulPieces)+1)
 }
 function settle(r,s,result){
  if(s.mapStage<1||s.mapStage>20||s.fieldSession||s.growthReport||!['cleared','dead'].includes(result))return;
  const won=result==='cleared',fruit=won?1:0;
  const xp=won?100:Math.min(50,clamp(s.kills)*2);
  const rows=[];
  r.growthFruit=clamp(clamp(r.growthFruit)+fruit);
  for(const id of s.guardianParty||[]){
   const g=DumiGuardians.info(r,id);if(!g?.hatched)continue;
   const after=Math.min(2800,g.xp+xp),bond=Math.min(100,g.bond+(won?5:xp?1:0));
   r.guardianGrowth={...r.guardianGrowth,[id]:{xp:after,bond,awake:g.awake}};
   const next=DumiGuardians.info(r,id);
   rows.push({id,name:g.name,evolved:g.form!==next.form,level:next.level,up:next.level>g.level,form:next.form,xp:after-g.xp,bond:bond-g.bond})
  }
  s.growthReport={fruit,rows}
 }
 function report(s){
  const data=s.growthReport;if(!data||(!data.fruit&&!data.rows.length))return '';
  return '<div class="growth-summary">'+(data.fruit?'<b>성장 열매 +1</b>':'')+data.rows.map(o=>'<span>'+o.name+' · '+o.form+(o.evolved?' 진화!':'')+' Lv.'+o.level+(o.up?' ↑':'')+'　'+(o.xp?'경험치 +'+o.xp:'')+(o.bond?' 친밀도 +'+o.bond:'')+'</span>').join('')+'</div>'
 }
 function next(g){
  if(!g.hatched)return '무료 부화';
  if(g.awake)return '각성 완료';
  if(g.level===29)return '각성 준비';
  return 'Lv.'+g.level+' · '+g.form+' · 육성'
 }
 function button(g){return '<button class="secondary raise-pet" data-raise="'+g.id+'">'+next(g)+'</button>'}
 // One crest per element, shared by the nursery, village and combat.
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
 function upgrade(r,id,kind){
  const g=DumiGuardians.info(r,id);if(!g?.rank)return null;
  const entry={xp:g.xp,bond:g.bond,awake:g.awake};
  const copy={...r,guardianGrowth:{...r.guardianGrowth,[id]:entry}};
  if(kind==='hatch'&&!g.hatched)return copy;
  if(!g.hatched)return null;
  if(kind==='feed'&&g.level<29&&clamp(r.growthFruit)){
   copy.growthFruit=clamp(r.growthFruit)-1;entry.xp=Math.min(2800,g.xp+100);return copy
  }
  if(kind==='awaken'&&g.level===29&&g.wins>=2&&clamp(r.soulPieces)>=3){
   copy.soulPieces=clamp(r.soulPieces)-3;entry.awake=true;return copy
  }
  return null
 }
 function open(id){
  if(runOpen||document.querySelector('#guardianNursery[open]'))return;
  const d=document.createElement('dialog');d.id='guardianNursery';d.setAttribute('aria-label','수호자 육성');document.body.append(d);
  let changed=false;
  function draw(message=''){
   const g=DumiGuardians.info(records,id),fruit=clamp(records.growthFruit),pieces=clamp(records.soulPieces);
   const action=!g.hatched?'hatch':g.level<29?'feed':'awaken';
   const title={hatch:'무료 부화하기',feed:'성장 열매 1개 사용 · 경험치 +100',awaken:'영혼 조각 3개로 각성'}[action];
   d.innerHTML='<header><strong>수호자 육성</strong><button aria-label="닫기" data-close>×</button></header>'+
    '<section>'+portrait(g)+'<div><small>'+DumiSquad.element(id)+' · '+g.form+(g.legend?' · 레전드 별빛 왕관':'')+'</small><h2>'+g.name+'</h2><b>Lv.'+g.level+' / 30</b><p>친밀도 '+g.bond+' / 100 · 피해 +'+Math.floor(g.bond/20)+'</p></div></section>'+
    (g.hatched&&g.level<29?'<label>다음 레벨　'+g.xp%100+' / 100 XP<progress max="100" value="'+g.xp%100+'"></progress></label>':'')+
    '<ol>'+[[1,'유년기','기본 공격'],[10,'성장기',g.skill+' · '+g.desc],[20,'성체','기본 공격 간격 2.6초 → 2초'],[30,'각성체','궁극기 · 주변 최대 6마리에게 고유 피해 2배']].map(([lv,name,skill])=>'<li class="'+(lv<=g.level?'achieved':'')+'"><b>Lv.'+lv+' '+name+'</b><span>'+skill+'</span></li>').join('')+'</ol>'+
    '<p>던전 클리어 시 동행 경험치 +100 · 친밀도 +5 · 성장 열매 1개</p><p>성장 열매 '+fruit+'개　영혼 조각 '+pieces+'개　격파 '+g.wins+'회</p>'+
    (g.awake?'<p>전투 중 각성 버튼 또는 G키로 발동 · 재사용 25초</p>':'<p>각성 조건은 Lv.29, 같은 보스 2회 이상 격파, 영혼 조각 3개예요. 이미 보유한 보스를 격파하면 조각 1개를 얻어요.</p>')+
    '<output role="status">'+message+'</output>'+
    (g.awake?'':'<button class="grow-action" data-do="'+action+'" '+(upgrade(records,id,action)?'':'disabled')+'>'+title+'</button>')
  }
  d.onkeydown=e=>e.stopPropagation();
  d.onclick=e=>{
   if(e.target.hasAttribute('data-close'))return d.close();
   const kind=e.target.dataset.do;if(!kind||runOpen)return;
   const copy=upgrade(records,id,kind);
   if(!copy||window.DumiSave?.isBusy()||!DumiRecords.save(gameStorage,copy))return draw('저장하지 못했어요. 잠시 후 다시 시도하세요.');
   const before=DumiGuardians.info(records,id),after=DumiGuardians.info(copy,id);
   Object.assign(records,copy);changed=true;
   window.DumiAudio?.play(kind==='feed'?'gift-pick':'forge-win');
   draw(kind==='feed'&&after.form!==before.form?after.form+' 진화! '+(after.level===10?after.skill+' 해금':'기본 공격 간격이 2초로 줄었어요.'):kind==='hatch'?'부화 성공! 동행할 수 있어요.':kind==='feed'?'성장 열매를 먹었어요.':'각성 성공! 궁극기가 열렸어요.');
   if(after.form!==before.form){
    d.scrollTop=0;
    if(!matchMedia('(prefers-reduced-motion: reduce)').matches)d.querySelector('.growth-art').animate([{scale:.6,filter:'brightness(2)'},{scale:1.12},{scale:1}],{duration:530})
   }
  };
  d.onclose=()=>{
   d.remove();if(!changed)return;
   const panel=$('dialog'),scroll=panel.scrollTop;
   if(mode==='records')renderBossBook();else if(mode==='cleared')show('cleared');
   panel.scrollTop=scroll
  };
  draw();d.showModal()
 }
 return {read,drop,settle,report,button,portrait,open,upgrade,decorate}
})();
