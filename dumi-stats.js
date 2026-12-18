const DumiStats=(()=>{
 const glyphs={
  atk:'M5 19 18 6M9 18l-3-3 10-12 5-1-1 5-12 10M4 12l8 8M3 21l3-3',
  def:'M12 2 3 6v5q0 7 9 11 9-4 9-11V6ZM12 6v11',
  hp:'M12 21 4 13C-2 6 7 0 12 7 17 0 26 6 20 13ZM5 12h4l2-3 2 6 2-3h4',
  mp:'M12 2Q4 12 5 16a7.3 7.3 0 0 0 14 0Q20 12 12 2ZM9 15q0 3 3 3',
  speed:'M2 19Q5 8 21 4q-1 12-14 14M3 21l12-10M11 14l1-6M10 15h6'
 };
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
 const choices=[['hp','체력',10],['mp','MP',10],['atk','공격력',1],['def','방어력',0.5]];
 function points(r){
  const j=DumiRecords.journey(r),used={};
  let left=j.level-1;
  for(const [key] of choices){
   const n=r.levelStats?.[key];
   used[key]=Number.isInteger(n)&&n>0?Math.min(n,left):0;
   left-=used[key]
  }
  return {j,left,used}
 }
 function allocate(r,key,storage){
  const {left,used}=points(r);
  if(!left||!choices.some(([k])=>k===key))return false;
  used[key]++;
  if(!DumiRecords.save(storage,{...r,levelStats:used}))return false;
  r.levelStats=used;
  return true
 }
 function combined(r){
  const stats=read(r),{used}=points(r);
  for(const [key] of choices)stats[key]+=used[key];
  return stats
 }
 function initial(r){
  const stats=combined(r),mp=100+10*stats.mp;
  return {stats,mp,maxMp:mp,hpBonus:stats.hp*10}
 }
 function render(message='',result=''){
  const panel=$('dialog'),s=read(records),gems=DumiCollection.pendingCrystals(records);
  const bonus=DumiGuardians.bonuses(records),owned=DumiGuardians.collectedPerks(records);
  panel.classList.remove('equipment-forge','equipment-v143','crystal-panel');
  const top=message?panel.scrollTop:0;
  panel.innerHTML=`<section class="stat-garden" data-result="${result}">
    <header><h1>듀미 강화</h1><b class="gem-count"><img src="assets/crystal.webp" alt="">수정체 ${gems.toLocaleString()}개</b><button id="closeEnhance" aria-label="닫기">×</button></header>
    <div class="stat-hero"><div class="stat-portrait"><img src="${src(DumiRecords.journey(records).form,1)}" alt=""></div><div class="stat-terms">
    <span>누적 강화 <b>+${list.reduce((sum,[k])=>sum+s[k],0)}</b></span>
    <strong>${s.free?'이전 강화 보상 · 무료 '+s.free+'회 남음':'성공 확률 50% · 수정체 1개'}</strong>
    <p>${s.free?'무료 성장은 확정 성공해요. 이후 수정체로 강화할 수 있어요.':'실패해도 강화 단계는 유지돼요.'}</p></div></div>
    <div role="status">${message||(gems||s.free?'올리고 싶은 능력치를 선택하세요.':'숲에서 듀미 수정체를 모아 오세요.')}</div>
    ${list.map(([k,name,unit,max,desc,icon])=>{
     const n=s[k],full=n>=max,suffix=k==='speed'?'%':'',extra=k==='atk'?bonus.attack:k==='def'?bonus.defense:0;
     const label=full?'최대':s.free?'무료 성장':gems?'강화하기':'강화';
     return `<div class="stat-line" data-stat="${k}"><i aria-hidden="true"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${glyphs[k]}"/></svg></i><div><div class="stat-title"><b>${name}</b><small><b>${n}</b> / ${max}</small></div>
     <div class="stat-track"><i style="width:${100*n/max}%"></i></div>
     <small>${desc} +${unit*n+extra}${suffix}${full?'':' <em>→ +'+(unit*(n+1)+extra)+suffix+'</em>'}</small></div>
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
 return {points,allocate,choices,combined,initial,read,render,tick,spend,mark}
})();
