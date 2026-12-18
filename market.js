// Field collectibles never apply effects or consume equipment slots.
const DumiMarket=(()=>{
 const names='생명의 핏방울|적엽초|혈석 조각|진홍 영약|가시 심장|불씨|해독초|질풍초|순환석|녹린|비취 결정|바람깃|빙정 파편|해류 나선|심해의 이슬|서리 송곳니|설화정|창공의 날개|섬광|태양륜|금맥 덩이|부러진 성검|불사조 깃|뇌광 각인|균열 촉|그믐달|흑수정 군락|심연의 발톱|공허의 눈|차원 소용돌이'.split('|');
 const grades=['일반','고급','희귀','영웅','전설'],prices=[50,100,200,350,500],weights=[55,25,14,5,1],colors=['#edefdb','#8ef2ac','#7fdaff','#d7a2ff','#ffcf53'];
 const items=names.map((name,i)=>{
  const id='drop'+String(i+1).padStart(2,'0');
  return {id,name,art:'assets/drops/'+id+'.png',tier:Math.max(0,i%6-1)}
 }).concat(DumiRecords.gems.map(o=>({...o,tier:grades.indexOf(o.grade)})),DumiRecords.companions.map((o,i)=>({...o,tier:[2,2,3,2,3,2,4,3,4][i]})));
 const pools=grades.map((_,i)=>items.filter(o=> o.tier===i));
 items.forEach(o=>Object.assign(o,{grade:grades[o.tier],price:prices[o.tier],color:colors[o.tier],chance:12*weights[o.tier]/100/pools[o.tier].length}));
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
 const gearNames=['새싹 투구','모험가 투구','강철 투구','수정 투구','용기사 투구','고대룡의 왕관','잎사귀 목걸이','도토리 목걸이','청옥 목걸이','루비 목걸이','정령의 목걸이','생명의 심장'];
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
 const art=o=>o.slot?Wardrobe.portrait(o,0,'green'):'<img src="'+o.art+'" alt="">';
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
 function consume(lines){
  const r={...records,fieldBag:{...records.fieldBag},fieldSeen:{...records.fieldSeen}};
  for(const [o,n] of lines){
   if(!items.includes(o)||!Number.isInteger(n)||n<=0||count(r,o)<n)return null;
   r.fieldBag[o.id]-=n;r.fieldSeen[o.id]=true
  }
  return r
 }
 const past=()=>Array.isArray(records.sales)?records.sales.slice(0,30):[];
 function sell(lines){
  const r=consume(lines);if(!r||!lines.length)return false;
  const earned=lines.reduce((s,[o,n])=>s+n*o.price,0),qty=lines.reduce((s,[o,n])=>s+n,0);
  r.bp+=earned;r.sales=[{at:Date.now(),name:lines.length===1?lines[0][0].name:'수집품 '+lines.length+'종',qty,earned},...past()].slice(0,30);
  return commit(r)
 }
 const common=o=>o.tier===0&&!o.boss&&pools[0].includes(o);
 const buyLimit=o=>Math.min(999999-count(records,o),Math.floor(records.bp/(2*o.price)));
 function purchase(o,n,expectedMode){
  if(!common(o)||!Number.isInteger(n)||n<1||n>buyLimit(o))return false;
  const r=consume([]),cost=n*o.price*2;
  DumiRecords.addItem(r,o.id,n);r.bp-=cost;
  r.sales=[{at:Date.now(),name:o.name,qty:n,earned:-cost},...past()].slice(0,30);
  return commit(r,expectedMode)
 }
 function buyStones(id,n){
  const o=pools[0].find(x=>x.id===id);
  return !!o&&['atk1','def1'].includes(id)&&!forgeBusy&&purchase(o,n,'enhance')
 }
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
  return commit(r)?{success,next}:false
 }
 // Basic gear carries its rank into advanced gear, so both share a rate.
 const fee=(o,lv)=>Math.round([100,140,180,230,290,360,440,540,670,820][lv]*[1,1,1.2,1.4,1.65,2][o.tier]/10)*10;
 const materialCount=lv=>lv<4?1:lv<7?2:3;
 function open(shop){
  if(mode!=='ready'||runOpen||document.querySelector('#bazaar'))return;
  registerBossItems();
  const box=document.createElement('dialog');box.id='bazaar';box.setAttribute('aria-label','아이템과 장비');
  document.body.append(box);
  box.innerHTML='<header><strong></strong><b></b><button aria-label="닫기">×</button></header><nav><button>아이템</button><button>아이템 도감</button><button>조합하기</button><button>거래소</button><button>거래 내역</button><button>보유 장비</button></nav><section><div class="filters"><select aria-label="아이템 분류 및 등급"><option value="">전체 분류</option><option value="boss">보스 전리품</option>'+grades.map((g,i)=>'<option value="'+i+'">'+g+'</option>').join('')+'</select><input type="search" placeholder="이름 검색" aria-label="이름 검색"><select aria-label="정렬"><option>기본순</option><option>가격순</option><option>수량순</option></select></div><div class="shelf"><div class="stock"></div><aside></aside></div></section><ol></ol><footer role="status"></footer>';
  const get=s=>box.querySelector(s),tabs=[...box.querySelectorAll('nav button')],list=get('.stock'),detail=get('aside'),filter=get('select'),search=get('input'),order=get('select:last-child'),foot=get('footer');
  let refill=null,buying=true,tab=shop==="gear"?5:shop?3:0,selected;
  const escape=e=>{if(DumiDecision.active)return;if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();if(get('.forgeFlash'))get('.forgeFlash').click();else box.close()}};
  window.addEventListener('keydown',escape,true);box.addEventListener('keydown',e=>e.stopPropagation());
  box.onclose=()=>{window.removeEventListener('keydown',escape,true);box.remove()};
  get('header button').onclick=()=>box.close();
  function button(label,fn){const b=document.createElement('button');b.textContent=label;b.onclick=fn;detail.append(b);return b}
  function change(i,o){buying=true;if(i!==3)refill=null;tab=i;selected=o;filter.value=search.value='';draw();list.scrollTop=0}
  function result(ok,msg){draw();tabs[tab].focus();foot.textContent=ok?msg:'처리할 수 없습니다. 보유 수량과 BP, 저장 상태를 확인하세요.'}
  const ask=options=>DumiDecision.ask({...options,balance:records.bp});
  const parts=lines=>lines.map(([x,n])=>[x.name,'× '+fmt(n)]);
  async function sale(lines){
   if(!lines.length||lines.some(([o,n])=>!Number.isSafeInteger(n)||n<1||n>count(records,o)))return;
   const sum=lines.reduce((s,[o,n])=>s+n*o.price,0);
   if(records.bp+sum>100000000){foot.textContent='BP 한도를 초과합니다.';return}
   const label=lines.length===1?lines[0][0].name+' '+lines[0][1]+'개':'목록에 있는 '+lines.length+'종 전부';
   if(await ask({action:'판매',subject:lines.length===1?'거래소':label,image:lines.length===1?lines[0][0].art:null,lines:parts(lines),delta:sum,note:lines.some(([o])=>common(o)||o.tier>=2)?'장비 강화 또는 조합에 쓰는 재료가 포함되어 있습니다.':''}))result(sell(lines),'판매 완료 · +'+fmt(sum)+' BP')
  }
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
    change(5,to);detail.scrollTop=0;foot.textContent=label+' 완료 · '+fmt(price)+' BP 사용'
   }).disabled=short>0
  }
  function forgeFlash(o,character,lv,next,success){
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
   let timer;
   function reveal(){
    clearTimeout(timer);
    if(!box.open)return dismiss();
    flash.className='forgeFlash '+(success?'won':'lost');
    flash.querySelector('b').textContent=success?'강화 성공!':'강화 실패';
    flash.querySelector('strong').textContent='+'+lv+' → +'+next;
    flash.querySelector('.forgeStat').textContent=o.stat+' +'+stat(o,lv)+' → +'+stat(o,next);
    foot.textContent=(success?'강화 성공':'강화 실패')+' · '+o.name+' +'+lv+' → +'+next+' · '+o.stat+' +'+stat(o,next);
    window.DumiAudio?.play(success?'forge-win':'forge-loss');
    flash.onclick=dismiss;
    timer=setTimeout(dismiss,2400);
   }
   function dismiss(){
    clearTimeout(timer);flash.remove();
    controls.forEach(el=>el.inert=false);
    if(box.open)tabs[tab].focus({preventScroll:true})
   }
   if(reduced)reveal();
   else{
    flash.onclick=reveal;
    window.DumiAudio?.play('forge-charge');
    timer=setTimeout(reveal,900);
   }
  }
  function equipment(o){
   const active=equipped(records,o.slot),owned=!!records.gearOwned?.[o.id],lv=rank(o),raising=tab===5;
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
   }else if(owned){button('보유 장비에서 관리',()=>change(5,o));return}
   function crafted(lines){
    if(!craft(o,lines)){result(false);return}
    change(5,o);foot.textContent=o.name+' 획득 · 장착하면 다음 모험부터 적용됩니다.'
   }
   if(!raising&&o.tier<2){button(fmt(o.cost)+' BP · '+(records.bp<o.cost?'BP 부족':'구매하기'),async()=>{if(await ask({action:'구매',subject:o.name,lines:[[o.stat,'+'+stat(o)]],delta:-o.cost}))crafted([])}).disabled=records.bp<o.cost;return}
   const cost=raising?fee(o,lv):o.cost,action=raising?'+'+(lv+1)+' 강화':'조합하기';
   const needs=raising?[]:o.recipe.map((n,i)=>[i+2,n]);
   const fields=[];const materials=document.createElement('div');materials.className='materials';detail.append(materials);
   if(raising){
    const x=o.material,need=materialCount(lv),have=count(records,x),missing=need-have;
    materials.classList.add('specific');
    materials.innerHTML=art(x)+'<b>'+x.name+' ×'+need+'</b><span>보유 '+fmt(have)+'개</span>';
    if(missing>0)button(x.name+' '+missing+'개 구매 · '+fmt(2*x.price*missing)+' BP',()=>{
     refill={gear:o,n:missing};change(3,x)
    })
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
     const {success,next}=outcome;
     result(true,o.name+' 강화 중…');
     forgeFlash(o,character,lv,next,success);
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
   const book=tab===1,equip=tab===2||tab===5,history=tab===4;
   tabs.forEach((b,i)=>{b.hidden=(i===2||i===5)!==equip;b.setAttribute('aria-pressed',i===tab)});
   get('header strong').textContent=equip?'장비':tabs[tab].textContent+(book?'  '+items.filter(seen).length+' / '+items.length:'');
   get('header b').textContent=fmt(records.bp)+' BP';
   get('section').hidden=history;get('ol').hidden=!history;get('.filters').hidden=equip;box.classList.toggle('gearing',equip);
   foot.textContent=['일반 던전 맵당 3% · 자유 필드 12% · 보스 전리품은 격파 시 20%','자유 필드 1마리 기준 · 드롭 시 일반 55% / 고급 25% / 희귀 14% / 영웅 5% / 전설 1%','일반 장비는 차액만 내고 고급으로 업그레이드할 수 있어요. 희귀 이상은 재료와 BP로 조합합니다.','일반 등급만 구매 가능 · 일반 아이템 1개당 구매 100 BP / 판매 50 BP','최근 구매·판매 30건','최대 +10강 · 시도마다 장비별 지정 재료 1~3개와 BP 소모 · 최저 +0강'][tab];
   if(!history&&!equip&&filter.value==='boss')foot.textContent='보스 격파 20% · 장비 조합에 사용하거나 판매할 수 있어요.';
   if(history){
    const log=get('ol');log.textContent='';
    for(const s of past()){if(!s)continue;const li=document.createElement('li');li.textContent=new Date(s.at).toLocaleString('ko-KR')+'　'+s.name+' × '+s.qty;const b=document.createElement('b');b.textContent=(s.earned<0?'구매 ':'판매 +')+fmt(s.earned)+' BP';li.append(b);log.append(li)}
    if(!log.children.length)log.textContent='아직 거래한 내역이 없습니다.';return
   }
   const rows=equip?gear.filter(o=>tab===2||records.gearOwned?.[o.id]):items.filter(o=>(filter.value==='boss'?o.boss:!filter.value||o.tier===+filter.value)&&o.name.includes(search.value.trim())&&(book||count(records,o)||(tab===3&&common(o))));
   if(!equip&&order.selectedIndex)rows.sort((a,b)=>order.selectedIndex===1?b.price-a.price:count(records,b)-count(records,a));
   if(!rows.includes(selected))selected=rows[0];
   const keep=list.scrollTop;list.replaceChildren();detail.replaceChildren();
   if(!rows.length&&equip){list.innerHTML='<div class="emptyGear"><b>아직 보유한 장비가 없어요</b>투구는 방어력, 목걸이는 공격력을 높여요.</div>';detail.innerHTML=art(gear[0])+'<strong>첫 장비 만들기</strong><p>새싹 투구와 잎사귀 목걸이는 각각 1,000 BP로 구매할 수 있어요.</p>';button('조합하기',()=>change(2));return}
   if(!rows.length){const empty=document.createElement('div');empty.className='stock-empty';empty.setAttribute('role','status');empty.textContent=search.value||filter.value?'검색 결과가 없습니다.':'보유 아이템이 없습니다.';list.append(empty);if(search.value||filter.value)button('검색 초기화',()=>{filter.value=search.value='';draw();search.focus()});button('아이템 도감 보기',()=>{const boss=filter.value==='boss';change(1);if(boss){filter.value='boss';draw()}});return}
   for(const o of rows){
    const b=document.createElement('button'),n=count(records,o);
    const caption=equip&&tradeSource(o)?'차액 '+fmt(o.cost-tradeSource(o).cost)+' BP':equip?((equipped(records,o.slot)===o?'장착 중 · ':records.gearOwned?.[o.id]?'보유 · ':'')+o.stat+' +'+stat(o)):book?(seen(o)?'발견':'미발견'):tab===3?(common(o)?'구매 '+fmt(2*o.price):'판매 '+fmt(o.price))+' BP':'';
    b.innerHTML='<small style="color:'+tints[o.tier]+'">'+labels[o.tier]+'</small>'+art(o)+'<b>'+o.name+(equip&&rank(o)?' +'+rank(o):'')+'</b>'+(caption?'<small>'+caption+'</small>':'')+(!equip?'<span class="qty'+(n?'':' none')+'">'+(n?'보유 '+fmt(n):'미보유')+'</span>':'');
    b.classList.toggle('unknown',book&&!seen(o));b.setAttribute('aria-pressed',o===selected);
    b.onclick=()=>{buying=true;selected=o;draw();detail.scrollTop=0};list.append(b)
   }
   list.scrollTop=keep;const o=selected,n=count(records,o);
   if(equip){equipment(o);return}
   detail.innerHTML='<small style="color:'+o.color+'">'+o.grade+(['atk1','def1'].includes(o.id)?' · 듀미 및 장비 강화':common(o)?' · 강화 재료':o.tier>=2?' · 조합 재료':' · 판매용')+'</small>'+art(o)+'<strong>'+o.name+'</strong><div class="facts"><div>보유 수량<b>×'+fmt(n)+'</b></div><div>개당 판매가<b>'+fmt(o.price)+' BP</b></div></div>';
   const usedBy=gear.find(g=>g.material===o);
   if(usedBy)detail.insertAdjacentHTML('beforeend','<small>'+usedBy.name+' 강화 재료</small>');
   if(tab!==3){
    if(o.boss)bossDetail(o);
    else detail.insertAdjacentHTML('beforeend','<p>자유 필드 처치당 약 '+Number(o.chance.toFixed(5))+'%</p><small>12% × '+weights[o.tier]+'% ÷ '+pools[o.tier].length+'종</small>');
    if(o.tier>=2)button('장비 조합 보기',()=>change(2,gear[o.tier]));
    button(common(o)?'거래소 구매 · 판매':'거래소에서 판매',()=>change(3,o)).disabled=!n&&!common(o);return
   }
   const buy=common(o)&&buying,limit=buy?buyLimit(o):n,unit=o.price*(buy?2:1);
   if(common(o)){
    const modes=document.createElement('div');modes.className='trade-modes';detail.append(modes);
    for(const flag of [true,false]){
     const b=document.createElement('button');b.textContent=flag?'구매 · '+fmt(2*o.price)+' BP':'판매 · '+fmt(o.price)+' BP';
     b.setAttribute('aria-pressed',flag===buy);b.onclick=()=>{buying=flag;draw()};modes.append(b)
    }
   }
   const action=buy?'구매':'판매';
   detail.insertAdjacentHTML('beforeend','<div class="quantity"><small>'+action+' 수량</small><div><button aria-label="한 개 줄이기">−</button><label>×<input aria-label="'+action+' 수량" type="number" min="1" max="'+Math.max(1,limit)+'" value="'+(buy&&refill?refill.n:1)+'"></label><button aria-label="한 개 늘리기">+</button><button>최대</button></div></div>');
   const input=detail.querySelector('.quantity input'),[minus,plus,max]=detail.querySelectorAll('.quantity button');
   const submit=button('',async()=>{
    const q=input.valueAsNumber;
    if(!buy)return sale([[o,q]]);
    if(!await ask({action:'구매',subject:'거래소',image:o.art,lines:[[o.name,'× '+fmt(q)]],delta:-unit*q}))return;
    const ok=purchase(o,q);
    if(ok&&refill)change(5,refill.gear);
    result(ok,o.name+' '+q+'개 구매 완료')
   });submit.className='sell';
   function update(){
    const q=input.valueAsNumber;minus.disabled=q<=1;plus.disabled=q>=limit;max.disabled=!limit||q===limit;
    const invalid=!Number.isInteger(q)||q<1;
    submit.disabled=invalid||q>limit;
    submit.textContent=invalid?'수량 확인':q>limit?(buy?(q+n>999999?'보유 한도 초과':'BP 부족'):'보유 수량 부족'):fmt(q)+'개 '+action+' · '+(buy?'−':'+')+fmt(q*unit)+' BP'
   }
   function set(q){input.value=Math.max(1,Math.min(limit,q||1));update()}
   minus.onclick=()=>set(input.valueAsNumber-1);plus.onclick=()=>set(input.valueAsNumber+1);max.onclick=()=>set(limit);
   input.oninput=update;update();
   if(refill)button('장비 강화로 돌아가기',()=>change(5,refill.gear)).className='bulk';
   const owned=rows.filter(x=>count(records,x)),cheap=owned.filter(x=>x.tier<2);
   if(owned.length>1){
    const group=document.createElement('details');group.className='saleGroup';
    group.innerHTML='<summary>검색 목록 일괄 판매 · '+owned.length+'종</summary>';
    detail.append(group);
    const option=(name,items)=>{
     const lines=items.map(x=>[x,count(records,x)]);
     const amount=lines.reduce((v,[x,q])=>v+x.price*q,0);
     const qty=lines.reduce((v,[x,q])=>v+q,0);
     const b=button('',()=>sale(lines));b.className='bulk';
     b.innerHTML='<span>'+name+' · '+fmt(qty)+'개</span><b>+'+fmt(amount)+' BP</b>';
     group.append(b)
    };
    if(cheap.length)option('일반·고급',cheap);
    if(owned.length>cheap.length)option('전체 등급',owned);
    group.ontoggle=()=>{if(group.open)group.scrollIntoView({block:'nearest'})}
   }
  }
  tabs.forEach((b,i)=>b.onclick=()=>change(i));
  filter.onchange=search.oninput=search.oncompositionend=order.onchange=e=>{if(e.isComposing)return;draw();list.scrollTop=0;detail.scrollTop=0};
  draw();box.showModal()
 }
 return {bossItems(){registerBossItems();return items.filter(o=>o.boss)},summonItem,buyStones,stat,open,roll,collect,collectPack,items,gear,equipped,art}
})();
