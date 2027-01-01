// Field collectibles never apply effects or consume equipment slots.
const DumiMarket=(()=>{
 const names='생명의 핏방울|적엽초|혈석 조각|진홍 영약|가시 심장|불씨|해독초|질풍초|순환석|녹린|비취 결정|바람깃|빙정 파편|해류 나선|심해의 이슬|서리 송곳니|설화정|창공의 날개|섬광|태양륜|금맥 덩이|부러진 성검|불사조 깃|뇌광 각인|균열 촉|그믐달|흑수정 군락|심연의 발톱|공허의 눈|차원 소용돌이'.split('|');
 const grades=['일반','고급','희귀','영웅','전설'],prices=[50,100,200,350,500],weights=[55,25,14,5,1],colors=['#edefdb','#8ef2ac','#7fdaff','#d7a2ff','#ffcf53'];
 const items=names.map((name,i)=>{
  const id='drop'+String(i+1).padStart(2,'0');
  return {id,name,art:'assets/drops/'+id+'.png',tier:Math.max(0,i%6-1)}
 }).concat(DumiRecords.gems.map(o=>({...o,tier:grades.indexOf(o.grade)})),DumiRecords.companions.map((o,i)=>({...o,tier:[2,2,3,2,3,2,4,3,4][i]})),[{id:'duel-guardian-ticket',name:'듀엘의 수호자 입장권',art:'/assets/item-art/duel-ticket.webp',tier:4,grade:'전설',price:0,color:'#79ead7',chance:0},{id:'duel-guardian-ore',name:'듀엘 수호의 원석',art:'/assets/item-art/duel-ore.webp',tier:4,grade:'전설',price:500000,color:'#65e7dc',chance:0},{id:'duel-guardian-spiritstone',name:'듀엘 수호의 정령석',art:'/assets/item-art/duel-spirit.webp',tier:4,grade:'전설',price:2000000,color:'#b98cff',chance:0}]);
 const pools=grades.map((_,i)=>items.filter(o=> o.tier===i&&!o.id.startsWith('duel-guardian-')));
 items.filter(o=>!o.id.startsWith('duel-guardian-')).forEach(o=>Object.assign(o,{grade:grades[o.tier],price:prices[o.tier],color:colors[o.tier],chance:12*weights[o.tier]/100/pools[o.tier].length}));
 // Boss drops are rolled separately from the field pools.
 const craftingPools=pools.map(pool=>pool.slice());
 function registerBossItems(){
  if(items.some(o=>o.boss))return;
  for(let boss=6;boss<=24;boss++){
   const tier=boss<=10?2:boss<=15?3:4;
   const raid=['machine','giant','liquid','abyss'][boss-21];
   const source=raid?(boss===24?'심연의 듀라켄':window.DumiRaids[raid].name):'STAGE '+boss+' · '+DumiExpansion.byStage(boss).boss;
   const item={id:'boss'+boss,boss,raid,source,tier,name:relicDefs[boss]?.name||'심연의 문장',art:boss===24?(window.DumiRelicArt?.abyss||'assets/crystal.webp'):relicArt(boss),grade:grades[tier],price:2*prices[tier],color:colors[tier]};
   items.push(item);craftingPools[tier].push(item)
  }
 }
 const gearNames=['새싹 투구','산호 모험가 투구','시간의 강철 투구','대지의 수정 투구','해무 용기사 투구','회귀의 왕관','잎사귀 목걸이','용암의 목걸이','거울 수정 목걸이','폭풍 송곳니 목걸이','침몰항 닻 목걸이','정오의 심장'];
 // Retain the exact ownership and stats of all previously crafted pieces.
 // One purchasable field material per piece, in gearNames order.
 const materialIds=['def1','drop08','drop13','drop19','atk1','drop25','drop02','drop07','drop14','drop20','drop26','drop01'];
 const gear=gearNames.map((name,i)=>{
  const tier=i%6,slot=i<6?'defense':'attack';
  const id=tier>=2&&tier<=4?'gear'+(tier-2+(i<6?3:0)):slot+tier;
  return {name,id,slot,material:pools[0].find(x=>x.id===materialIds[i]),stat:i<6?'방어':'공격',value:[.5,1,2,4,7,10][tier],tier,
   recipe:[[0,0,0],[0,0,0],[3,0,0],[5,2,0],[7,3,1],[10,6,3]][tier],cost:[1000,1800,2800,4000,5500,7000][tier]}
 });
 const labels=[...grades,'신화'],tints=[...colors,'#ff9eab'];
 const equipped=(r,slot)=>gear.find(o=>o.slot===slot&&r.gearSlots?.[slot]===o.id&&r.gearOwned?.[o.id]===true);
 const art=o=>o.slot?(window.DumiEquipment?.find(o.id)?'<img src="'+window.DumiEquipment.find(o.id).art+'" alt="">':Wardrobe.portrait(o,0,'green')):'<img src="'+o.art+'" alt="">';
 const fmt=n=>n.toLocaleString('ko-KR');
 const count=(r,o)=>Math.max(0,Math.min(999999,Math.floor(Number(r.fieldBag?.[o.id])||0)));
 const seen=o=>records.fieldSeen?.[o.id]||count(records,o);
 function roll(random=Math.random){
  if(typeof state!=='undefined'&&state?.difficulty==='easy'&&!state.fieldSession)return null;
  if(random()>=.12)return null;
  let v=random()*100;
  const pool=pools[weights.findIndex(w=>(v-=w)<0)];
  return pool[Math.floor(random()*pool.length)]
 }
 function summonItem(random){
  registerBossItems();
  const pool=items.filter(o=>o.boss);
  return pool[Math.floor(random()*pool.length)]
 }
 function collect(o){collectPack([o])}
 // One pickup tick, one inventory write. Preserve every item and reward multiplier.
 function collectPack(pack){
  const gains=new Map(),scale=rewardScale();
  let total=0,top=null,full=false;
  for(const o of pack){
   const add=Math.min(scale,999999-count(records,o));
   if(!add){full=true;continue}
   DumiRecords.addItem(records,o.id,add);
   state.bagLoot??={};state.bagLoot[o.id]=(state.bagLoot[o.id]||0)+add;
   if(!top||o.tier>top.tier)top=o;
   gains.set(o.id,(gains.get(o.id)||0)+add);total+=add
  }
  if(full)popup('보유 한도에 도달했습니다','#ffd287');
  if(!top)return;
  DumiRecords.save(gameStorage,records);window.DumiAudio?.play('pickup');
  const amount=gains.get(top.id),other=total-amount;
  popup('['+top.grade+'] '+top.name+' +'+amount+(other?' 외 '+other+'개':''),top.color)
 }
 function commit(r,expectedMode="ready"){
  if(runOpen||mode!==expectedMode||window.DumiSave?.isBusy()||!Number.isSafeInteger(r.bp)||r.bp<0||r.bp>100000000||!DumiRecords.save(gameStorage,r))return false;
  Object.assign(records,r);$('bpCount').textContent=fmt(r.bp);return true
 }
 function consume(lines,allowed=items){
  const r={...records,fieldBag:{...records.fieldBag},fieldSeen:{...records.fieldSeen}};
  for(const [o,n] of lines){
   if(!allowed.includes(o)||!Number.isInteger(n)||n<=0||count(r,o)<n)return null;
   r.fieldBag[o.id]-=n;r.fieldSeen[o.id]=true
  }
  return r
 }
 const common=o=>o.tier===0&&!o.boss&&pools[0].includes(o);
 function craft(o,lines){
  if(!gear.includes(o)||records.gearOwned?.[o.id]||lines.some(([x])=>x.tier<2))return false;
  if(!o.recipe.every((n,i)=>lines.reduce((s,[x,q])=>s+(x.tier===i+2?q:0),0)===n))return false;
  const r=consume(lines);if(!r)return false;
  r.bp-=o.cost;r.gearOwned={...records.gearOwned,[o.id]:true};
  return commit(r)
 }
 const rates=[100,90,80,70,60,50,40,30,25,20];
 const rank=o=>Math.min(rates.length,Math.max(0,Math.trunc(Number(records.gearRanks?.[o.id])||0)));
 const stat=(o,lv=o&&rank(o))=>o?Number((o.value+lv*[.1,.1,.2,.4,.7,1][o.tier]).toFixed(1)):0;
 // Only the two BP-only tiers can be exchanged. Keep enhancement and the worn slot.
 function tradeSource(target){
  if(target.tier!==1||records.gearOwned?.[target.id])return;
  return gear.find(g=>g.slot===target.slot&&g.tier===0&&records.gearOwned?.[g.id]===true)
 }
 function promote(from,to,lv){
  if(!gear.includes(to)||tradeSource(to)!==from||rank(from)!==lv)return false;
  const cost=to.cost-from.cost;
  if(cost<=0||records.bp<cost)return false;
  const r={...records,bp:records.bp-cost,gearOwned:{...records.gearOwned,[to.id]:true},
   gearRanks:{...records.gearRanks,[to.id]:lv},gearSlots:{...records.gearSlots}};
  delete r.gearOwned[from.id];delete r.gearRanks[from.id];
  if(r.gearSlots[from.slot]===from.id)r.gearSlots[from.slot]=to.id;
  return commit(r)
 }
 function upgrade(o,lv,lines){
  if(!records.gearOwned?.[o.id]||rank(o)!==lv||lv>=rates.length||!gear.includes(o)||lines.length!==1||lines[0][0]!==o.material)return false;
  if(lines[0][1]!==materialCount(lv))return false;
  const r=consume(lines);if(!r)return false;
  if(r.bp<fee(o,lv))return false;
  const success=Math.random()<rates[lv]/100;
  const next=success?lv+1:Math.max(0,lv-(Math.random()<.3?2:1));
  r.bp-=fee(o,lv);r.gearRanks={...records.gearRanks,[o.id]:next};
  if(runOpen||mode!=='ready'||window.DumiSave?.isBusy()||!Number.isSafeInteger(r.bp)||r.bp<0||r.bp>100000000)return false;
  const publish=DumiRecords.stageReward(gameStorage,records,r);
  return publish?{success,next,publish}:false
 }
 // Basic gear carries its rank into advanced gear, so both share a rate.
 const fee=(o,lv)=>Math.round([100,140,180,230,290,360,440,540,670,820][lv]*[1,1,1.2,1.4,1.65,2][o.tier]/10)*10;
 const materialCount=lv=>lv<4?1:lv<7?2:3;
 function open(shop){
  if(mode!=='ready'||runOpen||document.querySelector('#bazaar'))return;
  registerBossItems();
  const box=document.createElement('dialog');box.id='bazaar';box.setAttribute('aria-label','아이템과 장비');
  document.body.append(box);
  box.innerHTML='<header><strong></strong><b></b><button aria-label="닫기">×</button></header><nav><button>아이템</button><button>아이템 도감</button><button>조합하기</button><button>보유 장비</button></nav><section><div class="filters"><select aria-label="아이템 분류 및 등급"><option value="">전체 분류</option><option value="boss">보스 전리품</option>'+grades.map((g,i)=>'<option value="'+i+'">'+g+'</option>').join('')+'</select><input type="search" placeholder="이름 검색" aria-label="이름 검색"><select aria-label="정렬"><option>기본순</option><option>수량순</option></select></div><div class="shelf"><div class="stock"></div><aside></aside></div></section><footer role="status"></footer>';
  const get=s=>box.querySelector(s),tabs=[...box.querySelectorAll('nav button')],list=get('.stock'),detail=get('aside'),filter=get('select'),search=get('input'),order=get('select:last-child'),foot=get('footer');
  let tab=shop==="gear"?3:0,selected;
  const escape=e=>{if(DumiDecision.active)return;if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();if(get('.forgeFlash'))get('.forgeFlash').click();else box.close()}};
  window.addEventListener('keydown',escape,true);box.addEventListener('keydown',e=>e.stopPropagation());
  box.onclose=()=>{window.removeEventListener('keydown',escape,true);box.remove()};
  get('header button').onclick=()=>box.close();
  function button(label,fn){const b=document.createElement('button');b.textContent=label;b.onclick=fn;detail.append(b);return b}
  function change(i,o){tab=i;selected=o;filter.value=search.value='';draw();list.scrollTop=0}
  function result(ok,msg){draw();tabs[tab].focus();foot.textContent=ok?msg:'처리할 수 없습니다. 보유 수량과 BP, 저장 상태를 확인하세요.'}
  const ask=options=>DumiDecision.ask({...options,balance:records.bp});
  const parts=lines=>lines.map(([x,n])=>[x.name,'× '+fmt(n)]);
  function promotion(from,to){
   const price=to.cost-from.cost,lv=rank(from),short=price-records.bp;
   const label=to.name+' 업그레이드';
   const rows=[[from.name,'−'+fmt(from.cost)+' BP'],[to.name,fmt(to.cost)+' BP'],
    [to.stat,'+'+stat(from)+' → +'+stat(to,lv)],['강화 단계','+'+lv+' 유지']];
   detail.insertAdjacentHTML('beforeend','<div class="forgeOdds"><b>'+from.name+' → '+to.name+'</b><small>'+fmt(to.cost)+' BP − '+fmt(from.cost)+' BP = '+fmt(price)+' BP</small><small>'+to.stat+' +'+stat(from)+' → +'+stat(to,lv)+' · +'+lv+'강 유지</small></div>');
   button(fmt(price)+' BP · '+(short>0?fmt(short)+' BP 부족':'업그레이드'),async()=>{
    if(!await ask({action:'업그레이드',subject:to.name,lines:rows,delta:-price,
     note:'기존 장비는 새 장비로 교체됩니다. 장착 상태는 유지됩니다.'}))return;
    if(!promote(from,to,lv)){result(false);return}
    change(3,to);detail.scrollTop=0;foot.textContent=label+' 완료 · '+fmt(price)+' BP 사용'
   }).disabled=short>0
  }
  function forgeFlash(o,character,lv,next,success,publish){
   const flash=document.createElement('button');
   flash.className='forgeFlash charging';
   flash.innerHTML='<span class="forgeCard"><b role="status">강화 중…</b>'+
    '<span class="forgeFocus">'+Wardrobe.portrait(o,character.stage,character.color,true)+'</span>'+
    '<span>'+o.name+'</span><strong>+'+lv+' → +'+(lv+1)+'</strong>'+
    '<span class="forgeStat">기운을 모으고 있어요</span>'+
    '<small>'+o.material.name+' ×'+materialCount(lv)+' · '+fmt(fee(o,lv))+' BP 소모</small></span>';
   const controls=[...box.children];
   controls.forEach(el=>el.inert=true);
   box.append(flash);flash.focus({preventScroll:true});
   const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
   let timer,settle,applied=false,revealed=false;
   function apply(){if(applied)return;applied=true;publish();if(box.open){draw();foot.textContent=(success?'강화 성공':'강화 실패')+' · '+o.name+' +'+lv+' → +'+next;flash.onclick=dismiss}}
   function reveal(){
    if(revealed)return;revealed=true;
    clearTimeout(timer);
    if(!box.open)return dismiss();
    flash.className='forgeFlash '+(success?'won':'lost');
    flash.querySelector('b').textContent=success?'강화 성공!':'강화 실패';
    flash.querySelector('strong').textContent='+'+lv+' → +'+next;
    flash.querySelector('.forgeStat').textContent=o.stat+' +'+stat(o,lv)+' → +'+stat(o,next);
    foot.textContent=(success?'강화 성공':'강화 실패')+' · '+o.name+' +'+lv+' → +'+next+' · '+o.stat+' +'+stat(o,next);
    window.DumiAudio?.play(success?'forge-win':'forge-loss');
    flash.onclick=()=>{};
    settle=setTimeout(apply,reduced?120:650);
    timer=setTimeout(dismiss,2400);
   }
   function dismiss(){
    clearTimeout(timer);clearTimeout(settle);box.removeEventListener('close',dismiss);apply();flash.remove();
    controls.forEach(el=>el.inert=false);
    if(box.open)tabs[tab].focus({preventScroll:true})
   }
   box.addEventListener('close',dismiss,{once:true});
   if(reduced)reveal();
   else{
    flash.onclick=reveal;
    window.DumiAudio?.play('forge-charge');
    timer=setTimeout(reveal,900);
   }
  }
  function equipment(o){
   const pilot=window.DumiEquipment?.find(o.id);
   if(pilot){detail.innerHTML='<img src="'+pilot.art+'" alt="" style="width:100%;max-height:140px;object-fit:contain"><strong>'+pilot.name+'</strong><p>지역 장비 · 장비창에서 획득, 장착 및 강화할 수 있어요.</p>';button('장비창 열기',()=>{box.close();window.DumiEquipment.open()});return}
   const active=equipped(records,o.slot),owned=!!records.gearOwned?.[o.id],lv=rank(o),raising=tab===3;
   const character=DumiCollection.byId(records.selected);
   detail.innerHTML=Wardrobe.portrait(o,character.stage,character.color,true)+'<strong>'+o.name+(lv?' +'+lv:'')+'</strong><p>'+o.stat+' +'+stat(o)+(raising?(lv<rates.length?' → +'+stat(o,lv+1):' · 최대 강화'):'　현재 +'+stat(active))+'</p>';
   const source=tradeSource(o);
   if(source){promotion(source,o);return}
   const target=owned&&o.tier===0&&gear.find(g=>tradeSource(g)===o);
   if(target)promotion(o,target);
   if(raising){
    button(active===o?'장착 해제':'장착하기',()=>result(commit({...records,gearSlots:{...records.gearSlots,[o.slot]:active===o?null:o.id}}),o.name+(active===o?' 해제':' 장착')));
    if(lv>=rates.length)return;
    detail.insertAdjacentHTML('beforeend','<div class="forgeOdds"><b>+'+(lv+1)+'강 성공률 '+rates[lv]+'%</b><small>'+(lv===0?'첫 강화는 반드시 성공합니다':lv===1?'실패 시 +0으로 하락':'실패 시 −1강 70% · −2강 30%')+'</small></div>')
   }else if(owned){button('보유 장비에서 관리',()=>change(3,o));return}
   function crafted(lines){
    if(!craft(o,lines)){result(false);return}
    change(3,o);foot.textContent=o.name+' 획득 · 장착하면 다음 모험부터 적용됩니다.'
   }
   if(!raising&&o.tier<2){button(fmt(o.cost)+' BP · '+(records.bp<o.cost?'BP 부족':'구매하기'),async()=>{if(await ask({action:'구매',subject:o.name,lines:[[o.stat,'+'+stat(o)]],delta:-o.cost}))crafted([])}).disabled=records.bp<o.cost;return}
   const cost=raising?fee(o,lv):o.cost,action=raising?'+'+(lv+1)+' 강화':'조합하기';
   const needs=raising?[]:o.recipe.map((n,i)=>[i+2,n]);
   const fields=[];const materials=document.createElement('div');materials.className='materials';detail.append(materials);
   if(raising){
    const x=o.material,need=materialCount(lv),have=count(records,x),missing=need-have;
    materials.classList.add('specific');
    materials.innerHTML=art(x)+'<b>'+x.name+' ×'+need+'</b><span>보유 '+fmt(have)+'개</span>';
    if(missing>0)materials.append(' · '+missing+'개 부족')
   }
   const groups=[];
   if(!raising){
    materials.classList.add('recipe');
    materials.innerHTML='<div class="recipeTabs"></div><div class="recipeTools"><span aria-live="polite"></span><button type="button">초기화</button><button type="button">자동 선택</button></div><div class="recipeList"></div>';
    const tabs=materials.querySelector('.recipeTabs'),tools=materials.querySelector('.recipeTools'),list=materials.querySelector('.recipeList');
    for(const [i,need] of needs){
     if(!need)continue;
     const pool=craftingPools[i].filter(x=>count(records,x)),total=pool.reduce((s,x)=>s+count(records,x),0);
     const tab=document.createElement('button'),rows=document.createElement('div');
     tab.type='button';tab.innerHTML='<b style="color:'+colors[i]+'">'+grades[i]+'</b><span></span>';
     tabs.append(tab);list.append(rows);
     const entries=[],group={entries,tab,rows,need,total,i};groups.push(group);
     tab.onclick=()=>{select(group);update()};
     if(!total)rows.innerHTML='<div class="recipeEmpty">'+grades[i]+' 재료가 없어요. 도감에서 획득처를 확인하세요.</div>';
     let left=need;
     for(const x of pool){
      const have=count(records,x),max=Math.min(need,have),v=Math.min(left,max);left-=v;
      const row=document.createElement('div');row.className='recipeRow';
      row.innerHTML=art(x)+'<div><b>'+x.name+'</b><small>보유 '+fmt(have)+'개</small></div><div class="stepper"><button type="button" aria-label="'+x.name+' 줄이기">−</button><input type="number" inputmode="numeric" min="0" max="'+max+'" value="'+v+'" aria-label="'+x.name+' 투입량"><button type="button" aria-label="'+x.name+' 늘리기">+</button></div>';
      const input=row.querySelector('input'),[minus,plus]=row.querySelectorAll('button');
      const set=n=>{input.value=Math.max(0,Math.min(max,need-sum(group,input),Math.floor(n)||0));update()};
      minus.onclick=()=>set(+input.value-1);plus.onclick=()=>set(+input.value+1);
      input.onfocus=()=>input.select();
      input.onblur=()=>set(+input.value);
      input.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();input.blur()}};
      rows.append(row);fields.push([x,input]);entries.push({row,input,minus,plus,max})
     }
    }
    function sum(g,except){return g.entries.reduce((s,{input})=>s+(input===except?0:Math.max(0,Math.floor(+input.value)||0)),0)}
    let active;
    function select(g){
     active=g;
     groups.forEach(t=>{t.rows.hidden=t!==g;t.tab.setAttribute('aria-pressed',t===g)});
     list.scrollTop=0
    }
    select(groups[0]);
    const [clear,fill]=tools.querySelectorAll('button');
    function allocate(left){
     for(const {input,max} of active.entries){input.value=Math.min(left,max);left-=+input.value}
     update()
    }
    clear.onclick=()=>allocate(0);fill.onclick=()=>allocate(active.need);
    materials.refresh=()=>{
     for(const g of groups){
      const used=sum(g),valid=g.entries.every(({input})=>input.value!==''&&input.validity.valid);
      g.tab.querySelector('span').textContent=used+' / '+g.need;
      g.tab.classList.toggle('complete',valid&&used===g.need);
      if(g!==active)continue;
      const msg=tools.firstElementChild;
      msg.textContent=!valid||used>g.need?'수량 확인':g.total<g.need?'보유량 '+(g.need-g.total)+'개 부족':used<g.need?(g.need-used)+'개 더 선택':'선택 완료';
      msg.classList.toggle('done',valid&&used===g.need);
      clear.disabled=!used;fill.disabled=!g.total;
      for(const {row,input,minus,plus,max} of g.entries){
       const n=+input.value;
       row.classList.toggle('picked',n>0);
       minus.disabled=n<=0;plus.disabled=n>=max||used>=g.need;
       input.setAttribute('aria-invalid',!input.validity.valid||input.value===''||used>g.need)
      }
     }
    }
   }
   const choices=()=>raising?[[o.material,materialCount(lv)]]:fields.map(([x,input])=>[x,input.valueAsNumber]).filter(([,q])=>q>0);
   const buy=button('',async()=>{
    const lines=choices();
    const risk=lv===1?'실패 시 +0강으로 하락합니다.':'실패 시 70% 확률로 1단계, 30% 확률로 2단계 하락합니다.';
    if(!await ask({action:raising?'강화':'조합',subject:o.name,delta:-cost,
     lines:raising?[['강화 단계','+'+lv+' → +'+(lv+1)],['성공률',rates[lv]+'%'],...parts(lines)]:parts(lines),
     note:raising&&lv>0?risk+'\n실패해도 재료와 BP가 소모됩니다.':''}))return;
    if(raising){
     const outcome=upgrade(o,lv,lines);
     if(!outcome){result(false);return}
     const {success,next,publish}=outcome;
     foot.textContent=o.name+' 강화 중…';
     forgeFlash(o,character,lv,next,success,publish);
    }
    else crafted(lines)
   });
   function update(){
    materials.refresh?.();
    const ready=raising?count(records,o.material)>=materialCount(lv):fields.every(([,el])=>el.value!==''&&el.validity.valid)&&needs.every(([i,n])=>choices().reduce((s,[x,q])=>s+(x.tier===i?q:0),0)===n);
    buy.disabled=!ready||records.bp<cost;
    const missing=groups.find(g=>!g.tab.classList.contains('complete'));
    const reason=missing?grades[missing.i]+' 재료 '+(missing.total<missing.need?'부족':'확인'):!ready?'재료 수량 확인':records.bp<cost?fmt(cost-records.bp)+' BP 부족':action;
    buy.textContent=fmt(cost)+' BP · '+reason
   }
   fields.forEach(([,el])=>el.oninput=update);update()
  }
  function bossDetail(o){
   detail.insertAdjacentHTML('beforeend','<p>'+o.source+'</p><small>드롭 20% · 노멀 ×1 / 히어로 ×2</small>');
   if(!o.raid)button('보스 도전',()=>{box.close();openStageBrief(o.boss,'ready')})
  }
  function draw(){
   const book=tab===1,equip=tab===2||tab===3;
   tabs.forEach((b,i)=>{b.hidden=(i===2||i===3)!==equip;b.setAttribute('aria-pressed',i===tab)});
   get('header strong').textContent=equip?'장비':tabs[tab].textContent+(book?'  '+items.filter(seen).length+' / '+items.length:'');
   get('header b').textContent=fmt(records.bp)+' BP';
   get('.filters').hidden=equip;box.classList.toggle('gearing',equip);
   foot.textContent=['일반 던전 맵당 3% · 자유 필드 12% · 보스 전리품은 격파 시 20%','자유 필드 1마리 기준 · 드롭 시 일반 55% / 고급 25% / 희귀 14% / 영웅 5% / 전설 1%','일반 장비는 차액만 내고 고급으로 업그레이드할 수 있어요. 희귀 이상은 재료와 BP로 조합합니다.','최대 +10강 · 시도마다 장비별 지정 재료 1~3개와 BP 소모 · 최저 +0강'][tab];
   if(!equip&&filter.value==='boss')foot.textContent='보스 격파 20% · 장비 조합에 사용해요.';
   const rows=equip?gear.filter(o=>tab===2||records.gearOwned?.[o.id]):items.filter(o=>(filter.value==='boss'?o.boss:!filter.value||o.tier===+filter.value)&&o.name.includes(search.value.trim())&&(book||count(records,o)));
   if(!equip&&order.selectedIndex)rows.sort((a,b)=>count(records,b)-count(records,a));
   if(!rows.includes(selected))selected=rows[0];
   const keep=list.scrollTop;list.replaceChildren();detail.replaceChildren();
   if(!rows.length&&equip){list.innerHTML='<div class="emptyGear"><b>아직 보유한 장비가 없어요</b>투구는 방어력, 목걸이는 공격력을 높여요.</div>';detail.innerHTML=art(gear[0])+'<strong>첫 장비 만들기</strong><p>새싹 투구와 잎사귀 목걸이는 각각 1,000 BP로 구매할 수 있어요.</p>';button('조합하기',()=>change(2));return}
   if(!rows.length){const empty=document.createElement('div');empty.className='stock-empty';empty.setAttribute('role','status');empty.textContent=search.value||filter.value?'검색 결과가 없습니다.':'보유 아이템이 없습니다.';list.append(empty);if(search.value||filter.value)button('검색 초기화',()=>{filter.value=search.value='';draw();search.focus()});button('아이템 도감 보기',()=>{const boss=filter.value==='boss';change(1);if(boss){filter.value='boss';draw()}});return}
   for(const o of rows){
    const b=document.createElement('button'),n=count(records,o);
    const caption=equip&&tradeSource(o)?'차액 '+fmt(o.cost-tradeSource(o).cost)+' BP':equip?((equipped(records,o.slot)===o?'장착 중 · ':records.gearOwned?.[o.id]?'보유 · ':'')+o.stat+' +'+stat(o)):book?(seen(o)?'발견':'미발견'):'';
    b.innerHTML='<small style="color:'+tints[o.tier]+'">'+labels[o.tier]+'</small>'+art(o)+'<b>'+o.name+(equip&&rank(o)?' +'+rank(o):'')+'</b>'+(caption?'<small>'+caption+'</small>':'')+(!equip?'<span class="qty'+(n?'':' none')+'">'+(n?'보유 '+fmt(n):'미보유')+'</span>':'');
    b.classList.toggle('unknown',book&&!seen(o));b.setAttribute('aria-pressed',o===selected);
    b.onclick=()=>{selected=o;draw();detail.scrollTop=0};list.append(b)
   }
   list.scrollTop=keep;const o=selected,n=count(records,o);
   if(equip){equipment(o);return}
   detail.innerHTML='<small style="color:'+o.color+'">'+o.grade+(['atk1','def1'].includes(o.id)?' · 듀미 및 장비 강화':common(o)?' · 강화 재료':o.tier>=2?' · 조합 재료':' · 재료')+'</small>'+art(o)+'<strong>'+o.name+'</strong><div class="facts"><div>보유 수량<b>×'+fmt(n)+'</b></div></div>';
   const usedBy=gear.find(g=>g.material===o);
   if(usedBy)detail.insertAdjacentHTML('beforeend','<small>'+usedBy.name+' 강화 재료</small>');
    if(o.boss)bossDetail(o);
    else detail.insertAdjacentHTML('beforeend','<p>자유 필드 처치당 약 '+Number(o.chance.toFixed(5))+'%</p><small>12% × '+weights[o.tier]+'% ÷ '+pools[o.tier].length+'종</small>');
    if(o.tier>=2)button('장비 조합 보기',()=>change(2,gear[o.tier]));
  }
  tabs.forEach((b,i)=>b.onclick=()=>change(i));
  filter.onchange=search.oninput=search.oncompositionend=order.onchange=e=>{if(e.isComposing)return;draw();list.scrollTop=0;detail.scrollTop=0};
  draw();box.showModal()
 }
 // The shop only lists starter supplies. Existing field and treasure prices govern sales.
 const stock=new Map([['atk1',[250,'무기 · 목걸이 강화']],['def1',[250,'투구 · 유물 강화']],['drop01',[150,'새싹 지팡이 제작']],['drop02',[150,'새싹 투구 제작']]]);
 const available=()=>mode==='ready'&&!runOpen&&!window.DumiSave?.isRestoring?.()&&!window.DumiSave?.isBusy();
 function trade(initial='buy',target){
  if(!available()||document.querySelector('#forestMarket'))return;
  registerBossItems();
  const gems=window.DumiTreasure;
  const catalog=items.filter(o=>o.price>0).concat(gems.names.slice(1).map((name,k)=>({id:'rareGem'+(k+1),name,price:gems.prices[k+1],art:gems.art[k+1],grade:'희귀 보석'})));
  const bulkable=o=>common(o)&&/^drop\d+$/.test(o.id);
  const host=document.createElement('dialog');
  host.id='forestMarket';host.setAttribute('aria-label','숲의 상점과 거래소');
  host.style.cssText='border:0;padding:0;background:transparent;width:min(790px,96vw);max-width:96vw;max-height:96dvh;margin:auto;overflow:auto;color:#fff2cb';
  const wrap=document.createElement('div');host.append(wrap);
  const root=wrap.attachShadow({mode:'open'}),q=s=>root.querySelector(s);
  root.innerHTML=`<style>
*{box-sizing:border-box;letter-spacing:-.03em} [hidden]{display:none!important}
main,dialog{font:600 13px/1.4 Pretendard,system-ui,sans-serif;color:#c0dfd2;background:radial-gradient(ellipse at top left,#215c49,#103a32 55%,#092823);border:2px solid #bfaa6e;box-shadow:inset 0 0 0 4px #0c352c,inset 0 0 0 5px #98834d;border-radius:18px;padding:16px}
header,nav,footer,.tools,.step,#total div,.balance div,.bill div,.list button{display:flex;gap:8px;align-items:center;justify-content:space-between}
h2,strong,b{color:#ffe39c;margin:0}h2{font-size:19px}strong{font-size:17px}b{font-size:14px;white-space:nowrap;font-variant-numeric:tabular-nums}header h2{margin-right:auto}
button,input{font:inherit;color:#fff4ce;border-radius:9px;min-height:42px;border:1px solid #69937d;background:linear-gradient(#306657,#153f34);padding:6px 10px;cursor:pointer;touch-action:manipulation}
input{background:#082c26;min-width:0;flex:1;width:0;font-size:16px;cursor:text;color-scheme:dark}input::placeholder{font-size:13px;color:#acccbf}
button:hover,button:focus-visible,input:focus-visible{border-color:#ffe392;outline-color:#ffe392}button:disabled{opacity:.58;cursor:default}
img{width:44px;height:44px;object-fit:contain;filter:drop-shadow(0 3px 3px #031f18)}
#leave{width:42px;font-size:19px;padding:0}nav{margin:10px 0}nav button,footer button{flex:1}
[aria-pressed=true],.list button[aria-pressed=true]{border-color:#ffdb85;background:linear-gradient(120deg,#427b56,#205448);box-shadow:inset 0 0 0 1px #dabc74}
section{display:grid;grid-template-columns:1.23fr 1fr;gap:12px}
article,aside,.bill{min-width:0;background:#092e28;border:1px solid #577767;border-radius:12px;padding:10px}
.list,.bill{overflow-y:auto;overscroll-behavior:contain;scrollbar-width:thin;scrollbar-color:#8ab399 transparent}
.list{height:min(330px,44dvh);margin-top:8px}
.list button{width:100%;margin-bottom:5px;text-align:left;padding:8px;background:linear-gradient(115deg,#235444,#133b33);border-color:#426953}
.list span,.bill span{flex:1;overflow-wrap:anywhere;color:#fff2cc;font-size:14px}small{display:block;color:#c1dfd2;font-size:12px;margin-top:3px}
nav:has([data-tab=bulk][aria-pressed=true])+section .list button:before{content:'○';color:#a2bfb2}
nav:has([data-tab=bulk][aria-pressed=true])+section .list button[aria-pressed=true]:before{content:'✓';color:#ffe399}
aside{display:flex;flex-direction:column;justify-content:center;gap:10px;padding:14px}
#pick{text-align:center;margin:auto 0}p{margin:5px 0 9px;word-break:keep-all}
.portrait{background:radial-gradient(closest-side,#5b996b80,transparent);padding:6px}.portrait img{width:88px;height:88px}
.step input{text-align:center;appearance:textfield}.step button{min-width:43px}.step input::-webkit-inner-spin-button{appearance:none}
#total,.balance{border-top:1px solid #70968177;padding-top:8px;line-height:1.8}
#total b,.balance b{font-size:19px}
.gold{font-size:15px;color:#27391f;background:linear-gradient(#fff4bc,#ffd36d 65%,#e8a33b);border-color:#ffe7a1;box-shadow:inset 0 -2px #c18b42;min-height:46px;font-weight:800}
[role=status]:not(:empty){text-align:center;color:#acffd0;padding-top:8px}
dialog{margin:auto;width:min(380px,94vw);max-width:94vw;max-height:94dvh;overflow:auto}dialog::backdrop{background:#021b18db}
.bill{margin:12px 0;max-height:35dvh}.bill div+div{border-top:1px solid #49695d;margin-top:6px;padding-top:6px}dialog p{font-size:12px;color:#ffdda3}
@media(max-width:650px){
 main{padding:12px}header img{width:34px;height:34px}header h2{font-size:16px}header{gap:4px}b{font-size:12px}
 section{grid-template-columns:1fr;gap:6px}article,aside{padding:8px}aside{gap:6px}
 .list{height:clamp(104px,calc(91dvh - 460px),265px)}.list button{padding:5px}img{width:38px;height:38px}
 #pick{display:flex;align-items:center;justify-content:center;gap:8px;text-align:left;flex-wrap:wrap;font-size:12px}#pick p{margin:1px 0}#pick strong{font-size:15px}.portrait img{width:52px;height:52px}.portrait{padding:0}
 #total{line-height:1.45;padding-top:3px}#total b{font-size:16px}nav{margin:6px 0}
}
@media(max-height:510px) and (min-width:651px){
 main{padding:10px;display:grid;grid-template-columns:45% 1fr;gap:6px}section,[role=status]{grid-column:1/-1}
 nav{margin:0}aside,article{padding:6px;gap:5px}#pick{text-align:left;font-size:11px}.portrait{float:left;padding:0 6px}.portrait img{width:50px;height:50px}
 .list{height:calc(94dvh - 162px)}p{margin:2px 0}#total{padding-top:2px;line-height:1.4}#total b{font-size:16px}
 dialog{padding:12px}.bill{max-height:calc(90dvh - 194px);margin:6px 0}.balance{line-height:1.4}footer{margin-top:6px}
}

  </style><main>
   <header><img src="/assets/village/${['forest','starlight','guardian'][VillageMissions.currentTown(records)]}-npc2.webp"  alt=""><h2>숲의 거래소</h2><b id="wallet"></b><button id="leave" aria-label="닫기">×</button></header>
   <nav><button data-tab="buy">상점</button><button data-tab="sell">판매</button><button data-tab="bulk">일괄 판매</button></nav>
   <section><article><div class="tools"><input type="search" placeholder="아이템 이름 검색" aria-label="아이템 이름 검색"><button id="sort">가격순</button></div>
   <div class="list"></div></article>
   <aside><div id="pick"></div>
   <div class="step"><button id="minus" aria-label="수량 줄이기">−</button><input type="number" inputmode="numeric" min="1" aria-label="수량"><button id="plus" aria-label="수량 늘리기">＋</button><button id="max">최대</button></div>
   <div id="total"></div><button class="gold" id="review"></button></aside></section>
   <div role="status"></div></main>
   <dialog aria-labelledby="tradeTitle"><h2 id="tradeTitle"></h2><div class="bill"></div><div class="balance"></div><p></p><footer><button id="back">취소</button><button class="gold" id="accept"></button></footer></dialog>`;
  document.body.append(host);
  const check=q('dialog'),qty=q('.step input'),search=q('[type=search]'),list=q('.list'),picked=new Set();
  let tab=initial,id=target,sorted=false,rows=[];
  const buy=()=>tab==='buy',bulk=()=>tab==='bulk',verb=()=>buy()?'구매':bulk()?'일괄 판매':'판매';
  const price=o=>buy()?stock.get(o.id)[0]:o.price;
  const owned=o=>count(records,o);
  const icon=o=>'<img alt="" src="'+o.art+'">';
  const current=()=>rows.find(o=>o.id===id);
  const limit=o=>buy()?Math.min(999999-owned(o),Math.floor(records.bp/price(o))):owned(o);
  const lines=()=>rows.filter(o=>bulk()?picked.has(o.id):o.id===id).map(o=>({o,n:bulk()?owned(o):qty.valueAsNumber,had:owned(o)}));
  function quote(){
   const order=lines(),before=records.bp;
   const valid=order.length&&order.every(({o,n})=>Number.isSafeInteger(n)&&n>0&&n<=limit(o)&&(!bulk()||bulkable(o)));
   const total=order.reduce((s,{o,n})=>s+n*price(o),0),after=before+(buy()?-total:total);
   const error=!order.length?'선택한 품목이 없어요':buy()&&owned(order[0].o)>=999999?'보유 한도 도달':!Number.isSafeInteger(total)||total<=0?'수량을 확인해 주세요':after<0?'BP 부족':!valid?'수량을 확인해 주세요':after>1e8?'BP 보유 한도 초과':'';
   return {order,before,total,after,error}
  }
  function totals(){
   const {order,total,after,error}=quote(),o=current();
   q('#total').innerHTML='<div>'+(buy()?'결제':'받을')+' 금액<b>'+fmt(Number.isSafeInteger(total)&&total>0?total:0)+' BP</b></div><div>거래 후 잔액<span>'+(error?'—':fmt(after)+' BP')+'</span></div>';
   q('#review').disabled=!!error;q('#review').textContent=error||fmt(order.reduce((s,x)=>s+x.n,0))+'개 '+verb();
   q('#minus').disabled=qty.valueAsNumber<=1;q('#plus').disabled=!o||qty.valueAsNumber>=limit(o);q('#max').disabled=!o||!limit(o)
  }
  function detail(){
   const o=current(),pick=q('#pick');
   q('.step').hidden=bulk()||!o;
   if(bulk()){
    const all=rows.length&&rows.every(x=>picked.has(x.id));
    pick.innerHTML='<strong>일반 필드 재료만 판매</strong><p>선택한 종류의 보유 수량을 모두 팔아요. 강화석과 희귀품은 제외돼요.</p><button id="all">'+(all?'선택 해제':'목록 전체 선택')+' · '+picked.size+' / '+rows.length+'종</button>';
    q('#all').disabled=!rows.length;q('#all').onclick=()=>{picked.clear();if(!all)rows.forEach(x=>picked.add(x.id));mark()};
   }else if(o){
    const tip=stock.get(o.id)?.[1]||o.source||(o.id.startsWith('duel-')?'영구 능력치에 쓰이는 유물':o.grade);
    pick.innerHTML='<div class="portrait">'+icon(o)+'</div><div><strong>'+o.name+'</strong><p>'+tip+'</p>보유 '+fmt(owned(o))+'개 · 개당 '+fmt(price(o))+' BP</div>';
    qty.max=limit(o);qty.value=1
   }else pick.textContent=search.value?'검색 결과가 없어요.':'판매할 아이템이 없어요.';
   totals()
  }
  function mark(){
   for(const b of list.children)b.setAttribute('aria-pressed',String(bulk()?picked.has(b.dataset.sku):b.dataset.sku===id));
   detail()
  }
  function render(){
   q('#wallet').textContent=fmt(records.bp)+' BP';
   root.querySelectorAll('nav button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.tab===tab)));
   const term=search.value.replace(/\s/g,'');
   rows=catalog.filter(o=>(buy()?stock.has(o.id):owned(o)&&(!bulk()||bulkable(o)))&&o.name.replace(/\s/g,'').includes(term));
   if(sorted)rows.sort((a,b)=>price(b)-price(a));else if(buy())rows.sort((a,b)=>[...stock.keys()].indexOf(a.id)-[...stock.keys()].indexOf(b.id));
   if(!current())id=rows[0]?.id;
   list.replaceChildren();
   for(const o of rows){
    const b=document.createElement('button');b.dataset.sku=o.id;
    b.innerHTML=icon(o)+'<span>'+o.name+'<small>'+o.grade+' · 보유 '+fmt(owned(o))+'개</small></span><b>'+fmt(price(o)*(bulk()?owned(o):1))+' BP</b>';
    b.onclick=()=>{q('[role=status]').textContent='';if(bulk()){if(!picked.delete(o.id))picked.add(o.id)}else id=o.id;mark()};
    list.append(b)
   }
   if(!rows.length)list.textContent=term?'검색 결과가 없어요.':bulk()?'일괄 판매할 일반 재료가 없어요.':'모험에서 얻은 아이템을 여기서 팔 수 있어요.';
   mark()
  }
  root.querySelectorAll('nav button').forEach(b=>b.onclick=()=>{tab=b.dataset.tab;search.value='';picked.clear();id=null;q('[role=status]').textContent='';render();list.scrollTop=0});
  search.oninput=()=>{picked.clear();render();list.scrollTop=0};
  q('#sort').onclick=e=>{sorted=!sorted;e.currentTarget.textContent=sorted?'기본순':'가격순';render()};
  qty.oninput=totals;
  for(const [key,n] of [['minus',-1],['plus',1],['max',Infinity]])q('#'+key).onclick=()=>{qty.value=Math.max(1,Math.min(limit(current()),(Math.floor(qty.valueAsNumber)||0)+n));totals()};
  const accept=q('#accept');
  q('#back').onclick=()=>check.close();
  q('#review').onclick=()=>{
   const {order,before,total,after,error}=quote();
   if(check.open||error||!available())return;
   q('#tradeTitle').textContent=verb()+' 확인';
   q('.bill').innerHTML=order.map(({o,n,had})=>'<div>'+icon(o)+'<span>'+o.name+' × '+fmt(n)+'<small>보유 '+fmt(had)+' → '+fmt(had+(buy()?n:-n))+'개</small></span><b>'+fmt(price(o)*n)+' BP</b></div>').join('');
   q('.balance').innerHTML='<div>합계<b>'+(buy()?'−':'+')+fmt(total)+' BP</b></div><div>보유 BP<span>'+fmt(before)+' → '+fmt(after)+'</span></div>';
   q('dialog p').textContent=buy()?'구매한 아이템은 가방에 들어가요.':'판매한 아이템은 되돌릴 수 없어요.';
   accept.textContent=verb()+' 확정';accept.disabled=false;
   accept.onclick=()=>{
    if(!check.open||accept.disabled)return;
    accept.disabled=true;
    const fail=msg=>{q('dialog p').textContent=msg;check.onclose=()=>{check.onclose=null;picked.clear();render()}};
    if(!available()||records.bp!==before||order.some(({o,had})=>owned(o)!==had))return fail('거래 상태가 바뀌었어요. 취소 후 다시 확인해 주세요.');
    const next=buy()?{...records,fieldBag:{...records.fieldBag},fieldSeen:{...records.fieldSeen}}:consume(order.map(({o,n})=>[o,n]),catalog);
    if(!next)return fail('보유 수량을 다시 확인해 주세요.');
    if(buy())for(const {o,n} of order)DumiRecords.addItem(next,o.id,n);
    next.bp=after;
    if(!commit(next))return fail('저장하지 못했어요. 취소 후 다시 시도해 주세요.');
    check.close();picked.clear();render();
    q('[role=status]').textContent=order[0].o.name+(order.length>1?' 외 '+(order.length-1)+'종':'')+' · '+verb()+' 완료  '+(buy()?'−':'+')+fmt(total)+' BP';
    window.DumiAudio?.play('pickup')
   };
   check.showModal();q('#back').focus()
  };

  q('#leave').onclick=()=>host.close();
  host.onclose=()=>host.remove();
  host.addEventListener('keydown',e=>{e.stopPropagation();if(e.code==='KeyI'&&!check.open&&root.activeElement?.tagName!=='INPUT')host.close()});
  render();host.showModal();list.querySelector('[aria-pressed=true]')?.scrollIntoView({block:'nearest'})
 }
 return {trade,bossItems(){registerBossItems();return items.filter(o=>o.boss)},summonItem,stat,open,roll,collect,collectPack,items,gear,equipped,art}
})();
