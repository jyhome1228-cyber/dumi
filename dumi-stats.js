const DumiStats=(()=>{
 const list=[
  ['atk','공격력',1,30,'기본 공격 피해','✦'],
  ['def','방어력',.5,30,'받는 피해 감소','⬡'],
  ['hp','체력',10,30,'최대 HP','♥'],
  ['mp','마술력',10,20,'최대 MP','✧'],
  ['speed','이동 속도',1,10,'기본 이동 속도','»']
 ];
 function read(r){
  const legacy=DumiRecords.enhancement(r,'starter'),raw=r.dumiStats;
  const out={};
  for(const [id,,unit,max] of list)out[id]=Math.max(0,Math.min(max,Math.floor(+raw?.[id]||0)));
  if(!raw)out.hp=Math.ceil(legacy/2);
  out.free=Math.max(0,Math.min(Math.floor(legacy/2),raw?Math.floor(+raw.free||0):legacy));
  return out
 }
 function initial(r){
  const stats=read(r),mp=100+10*stats.mp;
  return {stats,mp,maxMp:mp,hpBonus:stats.hp*10}
 }
 function render(message='',result=''){
  const panel=$('dialog'),s=read(records),gems=DumiCollection.pendingCrystals(records);
  const bonus=DumiGuardians.bonuses(records),owned=DumiGuardians.collectedPerks(records);
  panel.classList.remove('equipment-forge','equipment-v143','crystal-panel');
  const top=message?panel.scrollTop:0;
  panel.innerHTML=`<section class="stat-garden" data-result="${result}">
    <header><h1>듀미 강화</h1><b class="gem-count"><img src="assets/crystal.webp" alt="">수정체 ${gems.toLocaleString()}개</b><button id="closeEnhance" aria-label="닫기">×</button></header>
    <div class="stat-hero"><img src="${src(DumiCollection.starter.stage,1)}" alt=""><div>
    <strong>${s.free?'이전 강화 보상 · 무료 '+s.free+'회 남음':'수정체 1개 · 성공 확률 50%'}</strong>
    <p>${s.free?'무료 성장은 확정 성공해요. 이후 수정체로 강화할 수 있어요.':'실패하면 수정체만 사라지고 능력치는 그대로예요.'}</p></div></div>
    <div role="status">${message||(gems||s.free?'올리고 싶은 능력치를 선택하세요.':'숲에서 듀미 수정체를 모아 오세요.')}</div>
    ${list.map(([k,name,unit,max,desc,icon])=>{
     const n=s[k],full=n>=max,suffix=k==='speed'?'%':'',extra=k==='atk'?bonus.attack:k==='def'?bonus.defense:0;
     const label=full?'최대':s.free?'무료 성장':gems?'강화하기':'수정체 부족';
     return `<div class="stat-line" data-stat="${k}"><i aria-hidden="true">${icon}</i><div><b>${name}</b> <small>${n} / ${max}</small>
     <div class="stat-track"><i style="width:${100*n/max}%"></i></div>
     <small>${desc} +${unit*n+extra}${suffix}${full?'':' → +'+(unit*(n+1)+extra)+suffix}</small></div>
     <button data-buy="${k}" aria-label="${name} ${label}" ${full||(!s.free&&!gems)?'disabled':''}>${label}</button></div>`
    }).join('')}
    <details class="guardian-stats"><summary>보스 수집 ${owned.length}종 · 공격력 +${bonus.attack} · 방어력 +${bonus.defense}</summary>
    ${owned.length?'위 수치에 포함돼요. 같은 보스는 한 번만 적용돼요.':'보스를 수집하면 동행하지 않아도 능력치가 올라요.'}
    ${owned.map(([name,perk])=>`<div><b>${name}</b><span>${perk}</span></div>`).join('')}</details>
    <details><summary>MP 사용법</summary>초당 4 회복 · 피버 중 8 회복 · 푸른 결정 +30<br>내려찍기 5 · 돌격 10 · 땅울림 15 · 회복 20 · 무적 30 · 필살기 40 · 수호자 소환 50<br>자동 회복과 자동 땅울림은 MP 30을 남겨요. 체력 4단계부터 땅울림으로 적을 처치할 때마다 HP 1을 회복해요.</details>
    ${gems?'<details><summary>수정체를 BP로 교환</summary>모두 교환하면 강화에 쓸 수정체가 남지 않아요. <button id="gemExchange">교환 화면</button></details>':''}
    <button id="enhanceBack">마을로</button></section>`;
  panel.scrollTop=top;
  $('closeEnhance').onclick=$('enhanceBack').onclick=()=>show('ready');
  if($('gemExchange'))$('gemExchange').onclick=()=>openCrystal('enhance');
  for(const btn of panel.querySelectorAll('[data-buy]'))btn.onclick=()=>{
   if(!btn.isConnected||mode!=='enhance'||runOpen||window.DumiSave?.isBusy())return;
   const [k,name,unit,max]=list.find(row=>row[0]===btn.dataset.buy),now=read(records);
   const available=DumiCollection.pendingCrystals(records),free=now.free>0;
   if(now[k]!==s[k]||now.free!==s.free||now[k]>=max||available!==gems||(!free&&!available))return render('수정체와 강화 단계를 다시 확인하세요.');
   const success=free||Math.random()<.5;
   if(success)now[k]++;
   if(free)now.free--;
   const copy={...records,pendingCrystals:available-Number(!free),dumiStats:now};
   if(!DumiRecords.save(gameStorage,copy))return render('저장하지 못했어요. 다시 시도해 주세요.');
   Object.assign(records,copy);
   render(success?'강화 성공! '+name+' +'+unit+(k==='speed'?'%':'')+' · '+now[k]+'단계':'강화 실패 · '+name+' '+now[k]+'단계 유지',success?'success':'miss');
   if(success)window.DumiAudio?.play('gift-pick')
  }
 }
 function spend(amount,automatic=false){
  if(!Number.isFinite(state.mp)||state.mp<amount+(automatic?30:0)){
   if(!automatic&&!(state.mpNotice>elapsed)){popup('MP 부족 · '+amount+' 필요','#95dbff');state.mpNotice=elapsed+.8}
   return false
  }
  state.mp-=amount;return true
 }
 function tick(dt){
  state.mp=Math.min(state.maxMp,Math.round((state.mp+dt*(feverSeconds()?8:4))*1e6)/1e6);
  if(elapsed<(state.nextManaUI||0))return;
  state.nextManaUI=elapsed+.1;
  const n=Math.floor(state.mp);
  setText($('manaValue'),n+'/'+state.maxMp);
  $('manaFill').style.width=n/state.maxMp*100+'%';
  for(const [id,cost,end,duration] of [['ultimateSkill',40,ultimateAt,ULTIMATE_COOLDOWN],['spirit',30,spiritCooldown,24],['healSkill',20,healAt,20],['mobileRush',10,rushReadyAt,RUSH_COOLDOWN]]){
   const el=$(id);if(el)mark(el,cost,end,duration)
  }
 }
 function mark(el,cost,end,duration){
  const label='MP '+cost;
  if(el.dataset.mana!==label)el.dataset.mana=label;
  el.classList.toggle('no-mana',state.mp<cost);
  const angle=Math.min(360,Math.max(0,Math.ceil(360*(end-elapsed)/duration)));
  if(el.dataset.wait!==String(angle)){el.dataset.wait=angle;el.style.setProperty('--wait',angle+'deg')}
 }
 return {initial,read,render,tick,spend,mark}
})();
