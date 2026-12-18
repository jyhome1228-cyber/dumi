// New roster starts empty, independent of legacy wins and saves.
const DumiGrowth=(()=>{
 const clamp=(x,max=999999)=>Math.max(0,Math.min(max,Math.floor(Number(x)||0)));
 function read(r,id,wins){
  const raw=r.guardianRosterV2?.[id];
  const owned=(wins>0||raw?.summoned===true||String(r.forestStarter)===String(id))&&raw?.wild===false,egg=owned&&raw?.egg===true,hatched=owned&&!egg;
  const pieces=clamp(raw?.pieces),attempts=clamp(raw?.attempts,wins);
  const xp=hatched?clamp(raw.xp,2800):0;
  const bond=hatched?clamp(raw?.bond,100):0;
  const awake=hatched&&xp===2800&&raw?.awake===true;
  const level=awake?30:hatched?1+Math.floor(xp/100):0;
  const form=level===30?'각성체':level>=20?'성체':level>=10?'성장기':level?'유년기':'알';
  return {owned,egg,pieces,attempts,outcome:raw?.outcome,hatched,xp,bond,awake,level,form,legend:!!r.legendStageTimes?.[id]}
 }
 function drop(r,id){
  const g=DumiGuardians.info(r,id);if(!g?.rank)return;
  const raw=r.guardianRosterV2?.[id];
  if(raw?.lastWin===g.wins)return;
  let entry;
  if(!g.owned){
   entry={wild:true,pieces:g.pieces,attempts:g.attempts+1};
  }else{
   r.soulPieces=clamp(clamp(r.soulPieces)+1);
   entry={...raw,xp:g.xp,bond:g.bond,awake:g.awake,attempts:g.attempts+1,outcome:'soul'};
  }
  r.guardianRosterV2={...r.guardianRosterV2,[id]:{...entry,lastWin:g.wins}}
 }
 function resolveCollect(r,id,roll,exchange){
  const g=DumiGuardians.info(r,id);
  if(!g||(exchange?g.pieces<20:(!g.attempts||g.pieces>=20||!(roll>=0&&roll<1))))return null;
  const win=exchange||roll<.05,fragment=!win&&roll<.5;
  const entry={...r.guardianRosterV2[id],lastWin:g.wins,
   pieces:g.pieces+(exchange?-20:Number(fragment)),attempts:g.attempts-Number(!exchange),
   outcome:win?(g.owned?'duplicate':exchange?'complete':'friend'):fragment?'piece':'miss'};
  const copy={...r,guardianRosterV2:{...r.guardianRosterV2,[id]:entry}};
  if(win){
   if(g.owned)copy.soulPieces=clamp(clamp(r.soulPieces)+1);
   else Object.assign(entry,{wild:false,xp:0,bond:0,awake:false})
  }
  return copy
 }
 function befriend(r,id,roll){return resolveCollect(r,id,roll,false)}
 function exchangeMaterials(r,id){return resolveCollect(r,id,null,true)}
 function settle(r,s,result){
  if(s.mapStage<0||s.mapStage>20||s.fieldSession||s.growthReport||!['cleared','dead'].includes(result))return;
  const won=result==='cleared',fruit=won&&s.mapStage>0&&s.difficulty!=='easy'?1:0;
  const xp=won?100:Math.min(50,clamp(s.kills)*2);
  const rows=[];
  r.growthFruit=clamp(clamp(r.growthFruit)+fruit);
  for(const id of s.guardianParty||[]){
   const g=DumiGuardians.info(r,id);if(!g?.hatched)continue;
   const after=Math.min(2800,g.xp+xp),bond=Math.min(100,g.bond+(won?5:xp?1:0));
   r.guardianRosterV2={...r.guardianRosterV2,[id]:{...r.guardianRosterV2?.[id],xp:after,bond,awake:g.awake}};
   const next=DumiGuardians.info(r,id);
   rows.push({id,name:g.name,evolved:g.form!==next.form,level:next.level,up:next.level>g.level,form:next.form,xp:after-g.xp,bond:bond-g.bond})
  }
  s.growthReport={fruit,rows}
 }
 function report(s){
  const data=s.growthReport;if(!data||(!data.fruit&&!data.rows.length))return '';
  return '<div class="growth-summary">'+(data.fruit?'<b><img class="fruit-mini" src="assets/rewards/26.webp" alt="">성장 열매 +1</b>':'')+data.rows.map(o=>'<span>'+o.name+' · '+o.form+(o.evolved?' 진화!':'')+' Lv.'+o.level+(o.up?' ↑':'')+'　'+(o.xp?'경험치 +'+o.xp:'')+(o.bond?' 친밀도 +'+o.bond:'')+'</span>').join('')+'</div>'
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
  const g=DumiGuardians.info(r,id);if(!g?.owned)return null;
  const entry={...r.guardianRosterV2?.[id],egg:false,xp:g.xp,bond:g.bond,awake:g.awake};
  const copy={...r,guardianRosterV2:{...r.guardianRosterV2,[id]:entry}};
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
  if(!DumiGuardians.info(records,id)?.owned||runOpen||document.querySelector('#guardianNursery[open]'))return;
  const d=document.createElement('dialog');d.id='guardianNursery';d.setAttribute('aria-label','수호자 키우기');document.body.append(d);
  let changed=false;
  function draw(message=''){
   const g=DumiGuardians.info(records,id),fruit=clamp(records.growthFruit),pieces=clamp(records.soulPieces);
   const action=!g.hatched?'hatch':g.level<29?'feed':'awaken';
   const title={hatch:'무료로 부화하기',feed:'열매 1개로 레벨 '+(g.level+1)+' 만들기',awaken:'영혼 조각 3개로 각성하기'}[action];
   const hint=!g.hatched?'알을 부화시키면 함께 싸울 수 있어요.'
    :g.awake?'전투 중 각성 버튼이나 G키로 궁극기를 쓰세요. 25초마다 사용할 수 있어요.'
    :g.level===29?'각성 준비 · 보스 격파 '+g.wins+'/2회 · 영혼 조각 '+pieces+'/3개'
    :g.level<10?'레벨 10이 되면 ‘'+g.skill+'’ 기술을 배워요.'
    :g.level<20?'레벨 20부터 2초마다 기본 공격을 해요.'
    :'레벨 29가 되면 각성에 도전할 수 있어요.';
   const stock=action==='feed'?(fruit?'성장 열매 '+fruit+'개 보유':'던전을 클리어하면 성장 열매를 1개 받아요.')
    :action==='awaken'&&!g.awake&&(pieces<3||g.wins<2)?'같은 보스를 다시 쓰러뜨리면 영혼 조각을 1개 받아요.':'';
   const expanded=!!d.querySelector('details[open]');
   d.innerHTML='<header><strong>수호자 키우기</strong><button aria-label="닫기" data-close>×</button></header>'+
    '<section>'+portrait(g)+'<div><small>'+DumiSquad.element(id)+' · '+g.form+(g.legend?' · 별빛 왕관':'')+'</small><h2>'+g.name+'</h2>'+
    (g.hatched?'<b>레벨 '+g.level+'</b>'+(g.level<29?'<label>경험치 '+g.xp%100+' / 100<progress max="100" value="'+g.xp%100+'"></progress></label>':''):'')+'</div></section>'+
    '<output role="status">'+message+'</output><div class="growth-tip">'+hint+'</div>'+
    (stock?'<p>'+stock+'</p>':'')+
    (g.awake?'':'<button class="grow-action" data-do="'+action+'" '+(upgrade(records,id,action)?'':'disabled')+'>'+title+'</button>')+
    '<details '+(expanded?'open':'')+'><summary>성장 단계와 각성 조건</summary>'+
    '<ol>'+[[1,'기본 공격'],[10,g.skill+' · '+g.desc],[20,'기본 공격 간격이 2.6초에서 2초로 줄어요.'],[30,'궁극기로 주변 적 최대 6마리에게 기술 피해의 2배를 줘요.']].map(([lv,skill])=>'<li class="'+(lv<=g.level?'achieved':'')+'"><b>레벨 '+lv+'</b><span>'+skill+'</span></li>').join('')+'</ol>'+
    '<p>함께 던전을 클리어하면 경험치 100과 친밀도 5를 얻어요.</p><p>친밀도 '+g.bond+'/100 · 추가 피해 +'+Math.floor(g.bond/20)+'</p>'+
    (g.awake?'':'<p>레벨 29에 같은 보스를 2번 이상 쓰러뜨린 기록과 영혼 조각 3개가 있으면 각성할 수 있어요.</p><p>격파 '+g.wins+'회 · 영혼 조각 '+pieces+'개 보유</p>')+'</details>';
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
   draw(kind==='feed'&&after.form!==before.form?after.form+' 진화! '+(after.level===10?after.skill+' 기술을 배웠어요.':'기본 공격 간격이 2초로 줄었어요.'):kind==='hatch'?'부화했어요! 이제 함께 싸울 수 있어요.':kind==='feed'?'레벨 '+before.level+' → '+after.level+' · 성장 열매 1개 사용':'각성 성공! 궁극기가 열렸어요.');
   d.scrollTop=0;
   const art=d.querySelector('.growth-art'),button=d.querySelector('.grow-action');
   const evolve=before.form!==after.form;
   const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
   const fx=document.createElement('span');
   fx.className='level-bloom'+(evolve?' milestone':'');
   fx.setAttribute('aria-hidden','true');
   const label=kind==='hatch'?'부화 성공':kind==='awaken'?'각성 성공':evolve?after.form+' 진화':'레벨 +1';
   fx.innerHTML=(kind==='feed'?'<i class="fruit-in"></i>':'')+'<i class="level-wave"></i><strong>'+label+'</strong>';
   art.append(fx);
   if(!reduced){
    const start=kind==='feed'?260:0;
    const avatar=art.querySelector('img');
    avatar?.animate?.([{transform:'none'},{transform:'translateY(4px) scale(1.08,.88)',offset:.2},{transform:'translateY(-10px) scale(1.08)',filter:'brightness(1.45)',offset:.5},{transform:'none'}],{delay:start,duration:evolve?620:450});
    d.querySelector('section b')?.animate?.([{color:'#fff',textShadow:'0 0 12px #ffe194'},{color:'#ffe292',textShadow:'none'}],{duration:640,delay:start});
   }
   const unlock=button&&!button.disabled;
   if(unlock)button.disabled=true;
   setTimeout(()=>{fx.remove();if(unlock&&button.isConnected)button.disabled=false},reduced?480:evolve?1150:900);
  };
  d.onclose=()=>{
   d.remove();if(!changed)return;
   const panel=$('dialog'),scroll=panel.scrollTop;
   if(mode==='records'){
    const lastEgg=bossBookFilter==='eggs'&&!Object.values(records.guardianRosterV2||{}).some(g=>g?.egg);
    if(lastEgg)bossBookFilter='known';
    renderBossBook();
    if(lastEgg){
     const card=Array.from(panel.querySelectorAll('[data-hunt]')).find(e=>e.dataset.hunt===String(id))?.closest('.boss-book-card');
     if(card){
      card.scrollIntoView({block:'center'});
      card.querySelector('.boss-tile')?.click();
      card.querySelector('[data-guardian]')?.focus({preventScroll:true});
      return
     }
    }
   }else if(mode==='cleared')show('cleared');
   panel.scrollTop=scroll
  };
  draw();d.showModal()
 }
 return {read,drop,befriend,exchangeMaterials,settle,report,button,portrait,open,upgrade,decorate}
})();
