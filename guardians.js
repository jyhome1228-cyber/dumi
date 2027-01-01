// Combat rank follows victories. Recruitment is tracked independently.
const DumiGuardians=(()=>{
 const materials={0:'새싹 잎',1:'고목의 씨앗',2:'맑은 이슬',3:'황금 잎',4:'노을 꽃잎',5:'달빛 조각',6:'서리 결정',7:'산호 가지',8:'용암석',9:'구름 깃털',10:'별빛 파편',11:'환각 포자',12:'모래시계',13:'거울 파편',14:'중력핵',15:'어둠의 파편',16:'불사조 깃털',17:'신전 갑각',18:'서리 송곳니',19:'그리폰 깃털',20:'뇌명의 뿔',abyss:'심연 진주',machine:'동력 기어',giant:'거인의 심장석',liquid:'변종 액체핵'};
 const catalog=new Map([
  ['0',['새싹의 온기','heal','새싹 듀미','#96efac']],['1',['뿌리 울림','burst','고목 듀미','#bdd778']],
  ['2',['이슬 서리','ice','이슬 듀미','#89deff']],['3',['황금 연쇄','chain','황금빛 듀미','#ffd367']],
  ['4',['노을 불꽃','strike','노을 듀미','#ff9686']],['5',['달빛 축복','heal','달빛 듀미','#d5baff']],
  ['6',['서리 숨결','ice']],['7',['파도 고리','burst']],['8',['용암탄','strike']],
  ['9',['구름의 축복','heal']],['10',['별빛 사슬','chain']],['11',['포자 구름','burst']],
  ['12',['시간 정지','ice']],['13',['거울 섬광','chain']],['14',['중력장','burst']],
  ['15',['어둠의 쐐기','strike']],['16',['불사조의 온기','heal']],['17',['대지의 파동','burst']],
  ['18',['서리 송곳니','ice']],['19',['천공의 축복','heal']],['20',['뇌명 연쇄','chain']],
  ['abyss',['심해의 소용돌이','burst','심연의 듀라켄','#71dbff']],
  ['machine',['동력포','strike','듀메카','#67fbc8']],
  ['giant',['암석 봉인','ice','듀골리앗','#b6e999']],
  ['liquid',['침식 전류','chain','변종 액체 듀미','#ff9aea']]
 ]);
 // One permanent player bonus per distinct guardian, including legacy eggs.
 for(let n=31;n<=35;n++){
  catalog.set(String(n),[['톱니 충격','burst'],['증기 분출','burst'],['동력 포격','strike'],['시간 결빙','ice'],['심장 파동','burst']][n-31]);
  materials[n]=['녹슨 톱니','압축 증기핵','조립 동력부','황금 태엽','기계듐의 심장석'][n-31];
 }
 for(let n=21;n<=30;n++){
  catalog.set(String(n),[
   ['산호의 격랑','burst'],['해무의 장막','heal'],['심해 닻 강타','strike'],['빙해 폭풍','ice'],['심연의 맹습','chain'],
   ['시간의 잎새','heal'],['역행의 파동','burst'],['기억의 번개','chain'],['영원의 뿌리','ice'],['시간의 심판','strike']
  ][n-21])
  materials[n]=['산호 진주','해무 방울','항구의 닻','빙해 결정','심연 비늘','시간 잎','시곗바늘','기억 결정','영원의 씨앗','시간의 핵'][n-21]
 }
 for(let n=36;n<=40;n++){
  catalog.set(String(n),[['이끼의 파동','burst'],['고대 룬 충격','strike'],['포자 폭풍','burst'],['거인의 뿌리','ice'],['생명의 심장','heal']][n-36]);
  materials[n]=['이끼의 결정','고대 룬석','심연 포자','거인의 뿌리 조각','태고의 생명석'][n-36];
 }
 const defensive=new Set(['0','1','5','6','9','11','14','17','19','abyss','giant','liquid']);
 const fmt=n=>Number(n.toFixed(3)).toLocaleString('ko-KR',{maximumFractionDigits:3});
 function perk(id,level=1){
  const x=DumiGrowth.multiplier(level);
  return '공격력 +'+fmt(x)+(defensive.has(String(id))?' · 방어력 +'+fmt(x/2):'')
 }
 function upgradePreview(g){
  const before=DumiGrowth.multiplier(g.level),after=DumiGrowth.multiplier(g.level+1),u=ultimate(g),next=ultimate({...g,level:g.level+1});
  return '<div class="relic-rate" style="display:grid;gap:5px;text-align:left;line-height:1.45"><b style="color:#ffe4a2">다음 레벨 효과</b><span>공격력 +'+fmt(before)+' → +'+fmt(after)+(defensive.has(g.id)?' · 방어력 +'+fmt(before/2)+' → +'+fmt(after/2):'')+'</span><span>궁극기 배율 '+u.mult.toFixed(2)+'× → '+next.mult.toFixed(2)+'×</span></div>'
 }
 function collectedPerks(r){
  const rows=[];
  for(const id of catalog.keys()){
   const g=info(r,id);
   if(g.owned)rows.push([g.name,perk(id,g.level)])
  }
  return rows
 }
 function bonuses(r){
  let attack=0,defense=0;
  for(const id of catalog.keys()){
   const wins=Number((+id<6||+id>20)?r.forestWins?.[id]:+id?r.bossDefeats?.[id]:r.hiddenChallenges?.[id]?.clears)||0;
   const g=DumiGrowth.read(r,id,wins);if(!g.owned)continue;const x=DumiGrowth.multiplier(g.level);
   attack+=x;if(defensive.has(String(id)))defense+=x/2;
  }
  return {attack:Number(attack.toFixed(3)),defense:Number(defense.toFixed(3))}
 }
 // Item icons are independent of the guardian portrait and stable across UI surfaces.
 function materialArt(key){
  const id=String(key);
  if(!catalog.has(id))return null;
  return /^\d+$/.test(id)&&+id>=6&&+id<=20?'assets/rewards/'+id+'.webp':'assets/guardian-materials/'+id+'.webp';
 }
 function materialInventory(r){
  return [...catalog.keys()].map(id=>info(r,id)).filter(g=>g.pieces>0);
 }
 function info(r,key){
  const id=String(key),row=catalog.get(id);if(!row)return null;
  const [skill,type,hiddenName,color]=row,c=hiddenName?null:+id>20?newMaps[id]:DumiExpansion.byStage(+id);
  const wins=Math.max(0,Math.floor(Number((+id<6||+id>20)?r.forestWins?.[id]:c?r.bossDefeats?.[id]:r.hiddenChallenges?.[id]?.clears)||0));
  const rank=wins>=7?3:wins>=3?2:wins?1:0;
  const growth=DumiGrowth.read(r,id,wins);
  const power=({strike:24,heal:9,ice:14,burst:11,chain:10})[type]+Math.max(0,rank-1)*3+Math.floor(growth.bond/20);
  const desc={strike:'단일 대상 피해 '+power,heal:'피해 '+power+' · 체력 4 회복',ice:'피해 '+power+' · 일반 적 1초 빙결',burst:'주변 최대 4마리에게 피해 '+power,chain:'최대 3마리에게 연쇄 피해 '+power}[type];
  return {...growth,id,material:materials[id],materialArt:materialArt(id),name:+id<6?["듀포레온","듀실바론","듀미르엘","듀아우렐","듀아리아","듀루나리스"][+id]:c?.boss||hiddenName,color:c?.tint||color||'#76dccf',skill,type,rank,wins,power,desc,
   illustrationIndex:/^(?:0|1|2|3|4|5)$/.test(id)?Number(id):null,art:fieldBossArt(id)||(id==='abyss'?window.DumiAbyssArt?.abyssFront||window.DumiChallengeArt?.abyss:'assets/raids/'+id+'.webp')}
 }
 // One source of truth for the town notice, book filters and the card's next action.
 function bookAction(g){
  if(!g)return null;
  if(g.owned)return g.level<10&&g.pieces>=1?'upgrade':null;
  return g.pieces>=g.need?'summon':g.attempts>0?'recruit':null;
 }
 function bookActions(r){return [...catalog.keys()].map(id=>info(r,id)).filter(g=>bookAction(g))}
 // Reuse the saved summonBoss slot; collection bonuses are independent of equipment.
 function current(r){
  const g=info(r,r.summonBoss);
  return g?.owned?g:null
 }
 function ultimate(g){return DumiUltimates.build(g)}
 function description(u){return DumiUltimates.describe(u).replace(/공격 배율 [\d.]+×/,'공격 배율 '+u.mult.toFixed(2)+'×')}
 function action(r,g){
  if(!g.owned)return '';
  return '<small>도감에서 고유 궁극기 장착 가능</small>'
 }
 const controlHint=()=>typeof matchMedia==='function'&&matchMedia('(pointer:coarse)').matches?'':' · F'
 function card(r,id){
  const g=info(r,id),u=ultimate(g),equipped=current(r)?.id===g.id;
  return '<div class="guardian-card ultimate-card">'+DumiSkillIcons.markup(g.id)+'<small>고유 궁극기'+controlHint()+' · '+DumiSquad.element(id)+'</small><strong>'+u.name+'</strong><span>'+description(u)+'</span><small>MP '+u.cost+' · 재사용 '+u.cooldown+'초 · 보스 레벨에 따라 강화</small>'+(g.owned?'<button type="button" data-equip-ultimate="'+g.id+'" aria-pressed="'+equipped+'">'+(equipped?'✓ 장착 중'+controlHint():'궁극기 장착')+'</button>':'<small>수집 후 바로 장착 가능</small>')+'</div>'
 }
 function header(r){
  const g=current(r);
  return '<div class="guardian-banner ultimate-banner">'+(g?DumiSkillIcons.markup(g.id)+'<div><small>장착한 궁극기'+controlHint()+'</small><b>'+ultimate(g).name+' <span>· '+g.name+'</span></b></div>':'<div><small>궁극기'+controlHint()+'</small><b>장착한 스킬이 없어요</b><span>수집한 보스의 상세 정보에서 궁극기를 장착하세요.</span></div>')+'<button class="secondary" data-owned-ultimates>보유 보스</button></div>'
 }
 const resultText=g=>g.outcome==='duplicate'&&g.duplicatePieces!=null?'중복 · '+g.material+' +'+g.duplicatePieces:g.outcome==='piece'?g.material+' +1':g.outcome==='complete'?g.material+' 교환 완료!':messages[g.outcome];
 const messages={friend:'수호자 수집 성공!',miss:'이번엔 아쉽게 놓쳤어요.',duplicate:'중복 수집',soul:'격파 보상 · 영혼 조각 +1'};
 function bondPanel(g,hidden=false,book=false){
  const exchange=!g.owned&&g.pieces>=g.need,prize=g.name;
  const hint=exchange?g.material+' '+g.need+'개로 '+prize+' 확정':(g.attempts?'이전 수집 기회 · ':'클리어 시 ')+ '합류 3% · 전리품 2% · 미획득 95%';
  const draw=exchange||g.attempts?'<button class="primary" data-bond="'+g.id+'" data-exchange="'+exchange+'">'+(exchange?''+g.material+' '+g.need+'개 · '+'확정 소환':'남은 획득 기회 사용'+(g.attempts>1?' ('+g.attempts+'회)':''))+'</button>':'';
  if(book&&g.owned){
   const max=g.level>=10;
   const retry=g.attempts?'<details style="grid-column:1/-1;color:#bddbd0;font-size:12px;line-height:1.5"><summary>이전 획득 기회 '+g.attempts+'회</summary><p>이전 플레이에서 남은 보스 획득 기회예요. 강화와는 별개이며, 중복 획득 시 해당 수호자의 전리품 2개를 받습니다.</p><button type="button" data-bond="'+g.id+'" data-exchange="false">남은 획득 기회 사용</button></details>':'';
   return '<div class="guardian-reward bond-box" data-book="true"><div class="relic-line"><small>보스 강화 · Lv.'+g.level+' / 10</small><b>'+g.material+' '+g.pieces+'개</b></div><progress max="10" value="'+Math.min(10,g.level)+'" aria-label="수호자 레벨"></progress>'+(max?'<div class="relic-rate">최대 강화 완료 · 수집 효과 ×4</div>':upgradePreview(g)+'<button type="button" data-level-boss="'+g.id+'" '+(g.pieces?'':'disabled')+'>'+(g.pieces?'Lv.'+(g.level+1)+' 강화 · 전리품 1개':'재료 부족 · '+g.material+' 1개 필요')+'</button>')+'<small role="status" aria-live="polite"></small>'+retry+'</div>'
  }
  if(book)return '<div class="guardian-reward bond-box" data-book="true" data-hidden="false"><div class="relic-line"><small><img class="material-mini" src="'+g.materialArt+'" alt="">'+g.material+'</small><b>'+g.pieces+' / '+g.need+'</b></div><progress max="'+g.need+'" value="'+g.pieces+'" aria-label="'+g.material+'"></progress><div class="relic-rate">'+(exchange?hint+' · 교환 후 '+(g.pieces-g.need)+'개 남음':'확정 소환까지 '+(g.need-g.pieces)+'개 · 노멀 이상 합류 3% · 전리품 2%')+'</div>'+draw+'</div>'
  const follow=g.owned&&!hidden&&!book?action(records,g):'';
  return `<div class="guardian-reward bond-box" data-hidden="${hidden}" data-book="${book}" data-outcome="${g.outcome||'ready'}">
   <img alt="" src="${g.art||'assets/crystal.webp'}"><div aria-live="polite">
   <small>${resultText(g)||'수호자 수집'}</small><b>${g.name}${g.owned?' · '+perk(g.id,g.level)+' 적용 중':''}</b>
   <span><img class="material-mini" src="${g.materialArt}" alt="">${g.material} ${g.pieces} / ${g.need}</span><progress max="${g.need}" value="${g.pieces}" aria-label="${g.material}"></progress>
   <span>${hint}</span></div>${draw||follow?'<div class="draw-actions">'+draw+follow+'</div>':''}</div>`
 }
 function reward(r,id,hidden=false){
  const g=info(r,id);return g?.rank?bondPanel(g,hidden):''
 }
 function reveal(g,refresh,publish=()=>{},next=records){
  const d=document.createElement('dialog'),kind=g.outcome;
  const item=kind==='piece'||kind==='duplicate',miss=kind==='miss';
  const note=kind==='duplicate'?g.material+' +'+(g.duplicatePieces||0)+' · 기존 보스와 강화는 그대로 유지돼요.':
   !item&&!miss?perk(g.id,g.level)+' · 소환하지 않아도 적용돼요.':
   g.pieces>=g.need?g.material+' '+g.need+'개를 모았어요. 이제 교환할 수 있어요!':
   miss?'수호자와 전용 재료를 얻지 못했어요.':g.owned?'전리품으로 수호자를 강화해요.':g.need+'개를 모으면 수호자로 교환할 수 있어요.';
  const loot=g.materialArt;
  const icon='<image href="'+loot+'" width="100" height="100" preserveAspectRatio="xMidYMid meet"/>';
  d.className='guardian-draw';d.setAttribute('aria-label',g.name+' 수집 결과');
  d.innerHTML=`<small>${g.name}</small><div class="draw-light" aria-hidden="true">
   <div class="seal"></div><img alt="" src="${g.art||'assets/crystal.webp'}">
   ${Array.from({length:12},(_,i)=>'<i style="--angle:'+i*30+'deg;--reach:'+(i%2?36:47)+'%"></i>').join('')}
   </div><div class="draw-text" aria-live="polite"><strong>수집 시도 중…</strong><p></p></div><button autofocus>바로 보기</button>`;
  const button=d.querySelector('button');
  let timer,settle,applied=false;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  function apply(){if(applied)return;applied=true;publish();button.disabled=false}
  function finish(){
   if(!d.open||d.dataset.result)return;
   clearTimeout(timer);
   if(item)d.querySelector('.draw-light').insertAdjacentHTML('beforeend','<svg viewBox="0 0 100 100">'+icon+'</svg>');
   d.dataset.result=kind;
   d.querySelector('strong').textContent=miss?'아쉽게 놓쳤어요':resultText(g);
   d.querySelector('p').textContent=note;
   if(miss||kind==='piece'){
    const bar=document.createElement('div');
    bar.className='fang-meter';
    bar.innerHTML='<span><b style="--amount:'+g.pieces/g.need+';--start:'+(g.pieces-Number(!miss))/g.need+'"></b></span>'+g.material+' '+g.pieces+' / '+g.need;
    d.querySelector('.draw-text').append(bar)
   }
   button.textContent='확인';button.disabled=true;
   settle=setTimeout(apply,reduced?120:650);
   window.DumiAudio?.play(miss?'forge-loss':kind==='piece'?'gift-pick':kind==='duplicate'?'gift-chain':'forge-win')
  }
  button.onclick=()=>{if(!d.dataset.result)finish();else if(applied)d.close()};
  d.oncancel=e=>{if(!applied){e.preventDefault();finish()}};
  d.onclose=()=>{clearTimeout(timer);clearTimeout(settle);apply();d.remove();refresh()};
  document.body.append(d);d.showModal();
  if(reduced)finish();
  else{timer=setTimeout(finish,420);window.DumiAudio?.play('gift-block')}
 }
 function bindBonds(panel){
  panel.querySelectorAll('[data-bond]').forEach(btn=>{
   const id=btn.dataset.bond,box=btn.closest('.bond-box'),owner=records,entry=records.guardianRosterV2?.[id];
   btn.onclick=()=>{
    if(document.querySelector('.guardian-draw[open]')||!btn.isConnected||btn.disabled||owner!==records||records.guardianRosterV2?.[id]!==entry||runOpen||window.DumiSave?.isBusy())return;
    btn.disabled=true;
    const copy=btn.dataset.exchange==='true'?DumiGrowth.exchangeMaterials(records,id):DumiGrowth.befriend(records,id,Math.random());
    const publish=copy&&DumiRecords.stageReward(gameStorage,records,copy);
    if(!publish){
     btn.disabled=false;box.querySelector('small').textContent='저장하지 못했어요. 다시 시도해 주세요.';return
    }
    const g=info(copy,id),book=box.dataset.book==='true',hidden=box.dataset.hidden==='true';
    const sheet=box.closest('.boss-sheet');
    reveal(g,()=>{
     if(!box.isConnected||owner!==records)return;
     box.outerHTML=bondPanel(g,hidden,book);
     if(book){
      sheet.dataset.changed='yes';
      if(g.owned){
       sheet.querySelector('.guardian-card').outerHTML=card(records,id);
       sheet.querySelector('.folio-perk span').textContent='수집 완료 · 적용 중';
       sheet.querySelector('.folio-perk b').textContent=perk(id,g.level);
      }
      bindBonds(sheet);
      if(g.owned)bind(sheet,()=>{sheet.close()});
     }else if(hidden)bindBonds(panel);else bind(panel);
     const next=(sheet||panel).querySelector(`[data-bond="${id}"]`);
     next?.focus({preventScroll:true})
    },publish,copy);
   }
  })
 }
 // Feedback is separate from the underlying sheet so it never shifts the layout.
 function feedbackStyles(){
  if(document.getElementById('guardian-action-styles'))return;
  const style=document.createElement('style');style.id='guardian-action-styles';
  style.textContent=`
   body dialog.guardian-action-result{box-sizing:border-box!important;position:fixed!important;inset:0!important;margin:auto!important;transform:none!important;width:min(420px,calc(100vw - 32px))!important;max-width:none!important;max-height:calc(100vh - 32px)!important;max-height:calc(100dvh - 32px)!important;height:fit-content!important;padding:22px!important;overflow:auto!important;color:#e7f4eb!important;background:radial-gradient(ellipse at 50% 0%,#31594a,#102f2a 58%,#0a231f)!important;border:1px solid #c9ac70!important;border-radius:16px!important;box-shadow:0 18px 70px #000a,inset 0 0 0 4px #122f28!important;text-align:center!important;font:inherit;overscroll-behavior:contain}
   body dialog.guardian-action-result::backdrop{background:#020f0dcc!important}
   body dialog.guardian-action-result[open]{display:grid!important;gap:12px;animation:guardian-result-in .24s ease-out both}
   .guardian-action-result *{box-sizing:border-box}
   .guardian-action-result .action-art{position:relative;width:104px;height:104px;margin:auto;display:grid;place-items:center;border:1px solid #d4bc7d;border-radius:50%;background:radial-gradient(circle,#e5bc6b44,#0f3029 70%);box-shadow:0 0 28px #e6bf6333}
   .guardian-action-result .action-art img{width:90px;height:90px;object-fit:contain;border-radius:50%;filter:drop-shadow(0 0 8px #ffdc8b55)}
   .guardian-action-result[data-kind=upgrade] .action-art{animation:guardian-result-glow .7s ease-out both}
   .guardian-action-result[data-kind=equip] .action-art{width:78px;height:78px;border-radius:14px}
   .guardian-action-result[data-kind=equip] .action-art :is(img,i){display:block;width:66px;height:66px;border-radius:9px;filter:drop-shadow(0 0 8px #ffdc8b55)}
   .guardian-action-result h2{margin:0!important;color:#ffe5a4!important;font-size:25px!important;line-height:1.25;font-weight:850;letter-spacing:-.04em}
   .guardian-action-result p{margin:0!important;line-height:1.5;color:#b9d8cc!important;font-size:14px!important;overflow-wrap:anywhere}
   .guardian-action-result .action-level{display:flex;align-items:center;justify-content:center;gap:15px;font-size:25px;font-weight:850;color:#ffe6a4;font-variant-numeric:tabular-nums}
   .guardian-action-result .action-level span:first-child{color:#9dbcb0;font-size:20px}
   .guardian-action-result .action-level i{font-style:normal;color:#c2a46d;font-size:16px}
   .guardian-action-result .action-stats{padding:4px 12px;background:#071f1bc9;border:1px solid #638a6b66;border-radius:8px;text-align:left}
   .guardian-action-result .action-stat{display:flex;gap:8px;align-items:center;justify-content:space-between;padding:9px 0;font-size:13px;color:#c9e1d6;line-height:1.4}
   .guardian-action-result .action-stat+.action-stat{border-top:1px solid #658b7433}
   .guardian-action-result .action-stat b{color:#ffe3a1;text-align:right;font-size:14px;letter-spacing:-.02em;font-variant-numeric:tabular-nums}
   .guardian-action-result .action-confirm{width:100%!important;min-height:46px!important;height:auto!important;margin:2px 0 0!important;padding:10px!important;border-radius:8px!important;background:linear-gradient(#ffefbb,#dfb45a)!important;color:#17362a!important;border:1px solid #e0bd76!important;font-size:15px!important;font-weight:850!important;touch-action:manipulation}
   .guardian-action-result .action-confirm:focus-visible{outline:2px solid white;outline-offset:3px}
   .guardian-action-result[data-kind=error] h2{color:#ffd4b6!important}
   body .boss-sheet .guardian-card button[data-equip-ultimate][aria-pressed=true]{background:#214a3d!important;color:#d0f4de!important;opacity:1!important;border:1px solid #709d80!important;box-shadow:none!important;cursor:default!important}
   body .boss-sheet .bond-box button[data-level-boss]:disabled{background:#193c34!important;color:#a9c5b8!important;border:1px solid #5a7b6d!important;box-shadow:none!important;opacity:1!important;cursor:not-allowed!important}
   @keyframes guardian-result-in{from{opacity:0;scale:.96}to{opacity:1;scale:1}}
   @keyframes guardian-result-glow{0%{box-shadow:0 0 0 #f5d78b00}45%{box-shadow:0 0 44px #f5d78b99}100%{box-shadow:0 0 28px #e6bf6333}}
   @media(max-width:480px){body dialog.guardian-action-result{padding:17px!important;gap:10px}.guardian-action-result h2{font-size:22px!important}.guardian-action-result .action-art{width:86px;height:86px}.guardian-action-result .action-art img{width:74px;height:74px}.guardian-action-result .action-stat{font-size:12px}.guardian-action-result .action-stat b{font-size:13px}}
   @media(prefers-reduced-motion:reduce){body dialog.guardian-action-result[open],.guardian-action-result[data-kind=upgrade] .action-art{animation:none!important}}
  `;
  document.head.append(style)
 }
 const actionOpen=()=>!!document.querySelector('.guardian-action-result[open],.guardian-draw[open]');
 function actionResult({kind,title,name,art,skillId,level,rows=[],message,focus}){
  feedbackStyles();
  const d=document.createElement('dialog');
  d.className='guardian-action-result';d.dataset.kind=kind;d.setAttribute('aria-label',title);
  const add=(tag,cls,value,parent=d)=>{const el=document.createElement(tag);if(cls)el.className=cls;if(value!=null)el.textContent=value;parent.append(el);return el};
  if(skillId!=null){const circle=add('div','action-art'),icon=add('i','',null,circle);icon.setAttribute('aria-hidden','true');DumiSkillIcons.apply(icon,0,1,skillId)}
  else if(art){const circle=add('div','action-art'),img=add('img','',null,circle);img.alt='';img.src=art;img.onerror=()=>{circle.remove()}}
  add('h2','',title);
  if(name)add('p','',name);
  if(level){const line=add('div','action-level');add('span','','Lv.'+level[0],line);add('i','','→',line);add('b','','Lv.'+level[1],line)}
  if(rows.length){const block=add('div','action-stats');for(const [label,value] of rows){const row=add('div','action-stat',null,block);add('span','',label,row);add('b','',value,row)}}
  if(message)add('p','',message);
  const button=add('button','action-confirm','확인');button.type='button';button.autofocus=true;button.onclick=()=>d.close();
  d.addEventListener('close',()=>{d.remove();const target=focus?.();if(target?.isConnected)target.focus({preventScroll:true})},{once:true});
  document.body.append(d);d.showModal();
 }
 function bind(panel,refresh){
  feedbackStyles();
  bindBonds(panel);
  panel.querySelectorAll('[data-level-boss]').forEach(b=>b.onclick=()=>{
   if(!b.isConnected||b.disabled||runOpen||actionOpen())return;
   const id=b.dataset.levelBoss,sheet=b.closest('.boss-sheet');
   if(!sheet?.open)return;
   const focus=()=>sheet.querySelector('[data-level-boss]:not(:disabled)')||sheet.querySelector('[data-dismiss]');
   const fail=message=>actionResult({kind:'error',title:'강화할 수 없어요',message,focus});
   if(window.DumiSave?.isBusy()||window.DumiSave?.isRestoring?.()){fail('저장 중이에요. 잠시 후 다시 시도해 주세요.');return}
   const before=info(records,id),copy=DumiGrowth.upgrade(records,id);
   if(!copy){fail('강화 재료와 현재 레벨을 확인해 주세요.');return}
   b.disabled=true;
   if(!DumiRecords.save(gameStorage,copy)){b.disabled=false;fail('저장에 실패했어요. 재료와 강화 레벨은 그대로예요.');return}
   Object.assign(records,copy);
   const g=info(records,id),oldMult=DumiGrowth.multiplier(before.level),newMult=DumiGrowth.multiplier(g.level);
   const rows=[['공격력','+'+fmt(oldMult)+' → +'+fmt(newMult)]];
   if(defensive.has(id))rows.push(['방어력','+'+fmt(oldMult/2)+' → +'+fmt(newMult/2)]);
   rows.push(['궁극기 배율',ultimate(before).mult.toFixed(2)+'× → '+ultimate(g).mult.toFixed(2)+'×']);
   sheet.dataset.changed='yes';
   sheet.querySelector('.folio-perk b').textContent=perk(id,g.level);
   sheet.querySelector('.guardian-card').outerHTML=card(records,id);
   sheet.querySelector('.bond-box').outerHTML=bondPanel(g,false,true);
   bind(sheet);
   window.DumiAudio?.play('forge-win');
   actionResult({kind:'upgrade',title:g.level>=10?'최대 강화 완료!':'강화 성공!',name:g.name,art:g.art,level:[before.level,g.level],rows,message:g.material+' 1개 사용 · '+g.pieces+'개 남음',focus});
  });
  panel.querySelectorAll('[data-equip-ultimate]').forEach(b=>{b.disabled=runOpen||b.getAttribute('aria-pressed')==='true';b.onclick=()=>{
   if(!b.isConnected||b.disabled||runOpen||actionOpen())return;
   const g=info(records,b.dataset.equipUltimate),sheet=b.closest('.boss-sheet');
   if(!g?.owned||current(records)?.id===g.id)return;
   const focus=()=>sheet?.querySelector('[data-dismiss]')||b;
   const fail=message=>actionResult({kind:'error',title:'장착할 수 없어요',message,focus:()=>b});
   if(window.DumiSave?.isBusy()||window.DumiSave?.isRestoring?.()){fail('저장 중이에요. 잠시 후 다시 시도해 주세요.');return}
   const copy={...records,summonBoss:g.id};
   if(copy.firstGuardianLesson==='pending')copy.firstGuardianLesson='done';
   b.disabled=true;
   if(!DumiRecords.save(gameStorage,copy)){b.disabled=false;fail('저장에 실패했어요. 기존 장착 상태는 그대로예요.');return}
   Object.assign(records,copy);
   if(sheet){sheet.dataset.changed='yes';sheet.querySelector('.guardian-card').outerHTML=card(records,g.id);bind(sheet)}
   else{b.setAttribute('aria-pressed','true');b.textContent='✓ 장착 중'+controlHint()}
   window.DumiAudio?.play('gift-pick');
   const u=ultimate(g);
   const touch=matchMedia('(pointer:coarse)').matches;
   actionResult({kind:'equip',title:'궁극기가 장착되었습니다',name:g.name+' · '+u.name,skillId:g.id,rows:[[touch?'사용 버튼':'사용 키',touch?'궁극기':'F'],['소모 MP',String(u.cost)],['재사용 대기시간',u.cooldown+'초']],message:touch?'다음 전투에서 적이 가까이 오면 궁극기 버튼을 눌러요.':'다음 전투에서 적이 가까이 오면 F 키를 눌러요.',focus});
  }});
  panel.querySelectorAll('[data-owned-ultimates]').forEach(b=>b.onclick=()=>{bossBookFilter='known';renderBossBook()});

 }
 function summon({root,opts,me,node,paint,targets,dist,land,strike,calm}){
  state.guardianParty=[];
  const available=[...catalog.keys()].map(id=>info(records,id)).filter(g=>g.hatched);
  if(!available.length)return null;
  const bar=document.createElement('div'),pick=document.createElement('select'),call=document.createElement('button');
  bar.className='guardian-call';
  const chosen=available.find(g=>g.id===DumiSquad.slots(records)[0])||available[0];
  pick.setAttribute('aria-label',chosen.name+' 자동 소환');
  pick.add(new Option(chosen.name+' · 자동','auto'));
  pick.add(new Option(chosen.name+' · 수동','manual'));
  try{pick.value=localStorage.getItem('dumi-boss-mode')==='manual'?'manual':'auto'}catch{}
  pick.onchange=()=>{try{localStorage.setItem('dumi-boss-mode',pick.value)}catch{}};
  const valid=q=>q?.hp>0&&elapsed>=(q.introUntil||0)&&elapsed>=(q.rebirthUntil||0);
  const reachable=q=>valid(q)&&dist(me,q)<580&&land.clear(me.u,me.v,q.u,q.v);
  call.type='button';call.textContent='소환 V · MP 50';call.title='15초간 소환 · 사용 후 30초 뒤 재사용';
  bar.append(pick,call);root.append(bar);
  bar.onpointerdown=e=>e.stopPropagation();
  let active=null,end=0,ready=0;
  function cast(){
   if(active||elapsed<ready||!sceneInputReady()||state.hp<=0||playerStunned()||!info(records,chosen.id)?.hatched)return;
   if(!DumiStats.spend(50))return;
   active=begin([chosen.id]);end=elapsed+15;ready=elapsed+30;
   if(!state.guardianParty.includes(chosen.id))state.guardianParty.push(chosen.id);
   popup(chosen.name+' 소환!','#ffe491');labels()
  }
  function labels(){
   const label=active?'소환 중 '+Math.ceil(end-elapsed)+'초':elapsed<ready?'대기 '+Math.ceil(ready-elapsed)+'초':'소환 V · MP 50';
   if(call.textContent!==label)call.textContent=label;
   call.classList.toggle("no-mana",state.mp<50);call.disabled=elapsed<ready
  }
  call.onclick=cast;
  document.addEventListener('keydown',e=>{if(e.code==='KeyV'&&!e.repeat&&!e.altKey&&!e.ctrlKey&&!e.metaKey)cast()},opts);
  let scanAt=0;
  function tick(dt){
   if(active&&elapsed>=end){active.dispose();active=null}
   if(!active&&pick.value==='auto'&&elapsed>=ready&&elapsed>=scanAt&&state.mp>=50&&sceneInputReady()){
    scanAt=elapsed+.15;
    if(targets().some(reachable))cast()
   }
   active?.(dt);labels()
  }
  tick.hurt=()=>active?.hurt();tick.block=()=>active?.block();tick.thaw=q=>active?.thaw(q);
  return tick
  function begin(ids){
  const life=new AbortController();
  const combo=DumiSquad.pair(ids)?.[2],fx=DumiSquad.support(DumiSquad.current(records));
  const pets=ids.map((id,i)=>{
   const g=info(records,id),el=node('guardian-pet'),side=i?1:-1;
   DumiGrowth.decorate(el,g);
   el.style.setProperty('--aura',g.color);el.setAttribute('aria-label',g.name+' 소환');
   const img=document.createElement('img');img.alt='';img.onerror=()=>{img.onerror=null;img.src='assets/crystal.webp'};
   img.src=g.art||'assets/crystal.webp';el.append(img);
   const pet={g,el,img:window.ancientMotion?.(img)||img,source:img,side,u:me.u+65*side,v:me.v-30,next:g.level<10?Infinity:elapsed+2+(combo==='열충격'?(g.type==='ice'?0:.6):i*.6),basic:elapsed+.4+i*.4,casts:0,close:['ice','burst'].includes(g.type)};

   paint(pet);return pet
  });
  const flights=[],ticks=[];
  let shield=false,recharge=12;

  const live=q=>valid(q)&&targets().includes(q);
  function fire(pet,to,from,delay,skill,awake){
   if(!delay)pet.source.strike?.();
   const orb=node('guardian-orb');orb.hidden=true;orb.style.setProperty('--aura',pet.g.color);
   if(!skill)orb.classList.add('small-shot');
   if(awake)orb.classList.add('awake-shot');
   flights.push({pet,to,u:from.u,v:from.v,at:elapsed+delay,orb,skill,awake})
  }
  function thaw(q){
   if(combo!=='열충격'||!(q.frostMark>elapsed))return;
   q.frostMark=0;popup(combo,'#ffbd80');
   for(const other of targets().filter(o=>o!==q&&valid(o)&&dist(o,q)<150&&land.clear(o.u,o.v,q.u,q.v)).slice(0,4)){
    if(mode!=='running')return;
    strike(other,9,'skillKill')
   }
  }
  function impactShot({pet,to,skill,awake}){
   const g=pet.g;
   thaw(to);if(mode!=='running'||!live(to))return;
   if(skill&&g.type==='ice'){
    to.frostMark=elapsed+1;
    if(!to.big)to.stunnedUntil=Math.max(to.stunnedUntil||0,elapsed+1)
   }
   if(skill&&(combo==='심연의 침식'||combo==='화염 폭풍'&&DumiSquad.element(g.id)==='불')){
    const area=combo==='화염 폭풍';
    const list=area?[to,...targets().filter(o=>o!==to&&valid(o)&&dist(o,to)<145&&land.clear(o.u,o.v,to.u,to.v)).slice(0,3)]:[to];
    for(const victim of list)ticks.push({victim,next:elapsed+1,left:3,power:area?3:4});
    popup(combo,area?'#ffd292':'#deb3ff')
   }
   strike(to,skill?(g.power+fx.power)*(awake?2:1):(pet.close?5:3)+g.rank+Math.floor(g.bond/20)+Math.floor(g.level/10),'skillKill')
  }
  const masters=pets.filter(p=>p.g.awake);
  let ultimateAt=0,button;
  if(masters.length&&root){
   button=document.createElement('button');button.className='growth-ultimate';button.textContent='각성 G';root.append(button);
   const cast=()=>{
    if(!sceneInputReady()||elapsed<ultimateAt||state.hp<=0||playerStunned())return;
    const foes=targets().filter(q=>valid(q)&&dist(me,q)<=650&&land.clear(me.u,me.v,q.u,q.v)).sort((a,b)=>Number(!!b.big)-Number(!!a.big)||dist(me,a)-dist(me,b)).slice(0,6);
    if(!foes.length){popup('범위 안에 적이 없어요','#ffe491');return}
    ultimateAt=elapsed+25;
    masters.forEach(p=>{
     if(!calm){
      p.el.querySelector('.pet-crest').animate([{scale:1},{scale:1.6,rotate:'24deg',filter:'brightness(2)'},{scale:1}],{duration:580});
      p.img.animate([{translate:'0 0'},{translate:'0 -18px'},{translate:'0 0'}],{duration:460})
     }
     foes.forEach((q,i)=>fire(p,q,p,i*.06,true,true))
    });
    popup(masters.map(p=>p.g.skill).join(' · ')+' 각성!','#ffe491');window.DumiAudio?.play('gift-fever')
   };
   button.onpointerdown=e=>e.stopPropagation();button.onclick=cast;
   document.addEventListener('keydown',e=>{if(e.code==='KeyG'&&!e.repeat&&mode==='running'&&!e.altKey&&!e.ctrlKey&&!e.metaKey)cast()},{signal:life.signal})
  }
  function update(dt){
   if(button){
    const wait=Math.ceil(ultimateAt-elapsed),label=wait>0?'각성 '+wait+'초':'각성 G';
    if(button.textContent!==label){button.textContent=label;button.disabled=wait>0}
   }
   if(combo==='수호의 축복'&&elapsed>=recharge){
    shield=true;recharge=elapsed+12;popup(combo,'#ffeca2')
   }
   const ride=whaleActive(),a=1-Math.exp(-dt*11);
   const list=targets().filter(reachable).sort((a,b)=>Number(!!b.big)-Number(!!a.big)||dist(me,a)-dist(me,b));
   for(const p of pets){
    const {g,img,el,side}=p;

    const lunge=p.until>elapsed&&live(p.target);
    const foe=list[0];
    let x=p.u,y=p.v;
    if(foe){
     const fraction=p.close?.82:.44;
     x=me.u+(foe.u-me.u)*fraction;
     y=me.v+(foe.v-me.v)*fraction-(ride?84:40);
     if(Math.abs(x-me.u)<55)x+=me.u<140?80:-80;
     y=Math.max(90,y)
    }
    if(lunge){x=p.target.u+side*38;y=p.target.v-12}
    p.u+=(x-p.u)*a;p.v+=(y-p.v)*a;paint(p);
    if(elapsed<Math.min(p.next,p.basic))continue;

    const first=list[0],skill=elapsed>=p.next;
    if(!first){p.next=Math.max(elapsed+.2,p.next);p.basic=Math.max(elapsed+.2,p.basic);continue}
    if(!calm)img.animate([{scale:1},{scale:skill?1.24:1.1},{scale:1}],{duration:300});
    if(!skill){
     p.basic=elapsed+(g.level>=20?2:2.6);
     if(p.close){p.until=elapsed+.32;p.target=first}
     fire(p,first,p,0,false,false);
     continue
    }
    p.next=elapsed+fx.period;el.dataset.casts=String(++p.casts);
    const awake=g.rank===3&&p.casts%3===0;
    if(awake)popup('격파 강화 · '+g.skill,'#ffe28b');
    fire(p,first,p,0,true,awake);
    const heal=(g.type==='heal'?4:0)+fx.heal;
    if(heal){const gain=healHP(state,heal);if(gain)popup(g.skill+' +'+gain,'#adffce')}
    if(g.type==='burst'||g.type==='chain'){
     const chain=g.type==='chain',remaining=list.slice(1);let origin=first;
     const limit=chain?(combo==='감전'?5:3):4;
     for(let j=1;j<limit;j++){
      const q=remaining.find(t=>dist(origin,t)<(chain?240:148)&&land.clear(origin.u,origin.v,t.u,t.v));
      if(!q)break;
      fire(p,q,origin,chain?j*.3:.3,true,awake);remaining.splice(remaining.indexOf(q),1);if(chain)origin=q
     }
    }
   }
   for(let i=ticks.length-1;i>=0;i--){
    const d=ticks[i];
    if(!live(d.victim)){ticks.splice(i,1);continue}
    if(elapsed<d.next)continue;
    d.next+=1;if(!--d.left)ticks.splice(i,1);
    strike(d.victim,d.power,'skillKill');if(mode!=='running')return
   }
   for(let i=flights.length-1;i>=0;i--){
    const flight=flights[i],{to,u,v,at,orb}=flight,t=Math.min(1,(elapsed-at)/.3);
    if(t<0)continue;
    if(!valid(to)||t>=1){
     orb.remove();flights.splice(i,1);
     if(live(to))impactShot(flight);
     if(mode!=='running')return;
     continue
    }
    orb.hidden=flight.pet.close&&!flight.skill;
    const x=u+(to.u-u)*t,y=v+(to.v-v)*t;
    orb.style.transform='translate3d('+x+'px,'+(y-52-40*Math.sin(Math.PI*t))+'px,0)';
    orb.style.zIndex=Math.round(y)+5
   }
  }
  update.thaw=thaw;
  update.hurt=()=>{if(!calm)for(const p of pets)p.img.animate([{rotate:'0deg'},{rotate:p.side*16+'deg',opacity:.65},{rotate:'0deg'}],{duration:240})};
  update.block=()=>{if(!shield)return false;shield=false;immuneUntil=elapsed+.7;popup('수호의 축복 · 방어','#fff5a5');window.DumiAudio?.play('gift-block');return true};
  update.dispose=()=>{life.abort();button?.remove();pets.forEach(p=>p.el.remove());flights.forEach(f=>f.orb.remove())};
  opts.signal.addEventListener('abort',update.dispose,{once:true,signal:life.signal});
  return update
  }
 }
 function drawBoss(r,random){
  const ids=Array.from(catalog.keys()).filter(id=>Number.isInteger(+id)),id=ids[Math.floor(random()*ids.length)];
  const g=info(r,id);
  if(g.hatched){
   r.guardianRosterV2={...r.guardianRosterV2,[id]:{...r.guardianRosterV2?.[id],pieces:Math.min(999999,g.pieces+2)}};
   return 'duplicate:'+id
  }
  r.guardianRosterV2={...r.guardianRosterV2,[id]:{...r.guardianRosterV2?.[id],wild:false,summoned:true,egg:false,xp:0,bond:0,awake:false}};
  return 'boss:'+id
 }
 function tradeDragon(r,key){
  const id=String(key),g=info(r,id);
  if(!g||g.owned||!Number.isSafeInteger(r.theDragonOwned)||r.theDragonOwned<2)return false;
  r.guardianRosterV2={...r.guardianRosterV2,[id]:{...r.guardianRosterV2?.[id],wild:false,summoned:true,egg:false,xp:0,bond:0,awake:false}};
  r.theDragonOwned--;return true
 }
 return {materialArt,materialInventory,reveal,tradeDragon,tradeList:r=>Array.from(catalog.keys(),id=>info(r,id)).filter(g=>!g.owned),drawBoss,available:r=>[...catalog.keys()].map(id=>info(r,id)).filter(g=>g.hatched),perk,collectedPerks,bonuses,info,bookAction,bookActions,current,ultimate,description,card,header,reward,bind,bondPanel,bindBonds,summon}
})();
