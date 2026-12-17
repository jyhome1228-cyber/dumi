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
 const gear=['숲지기 검','빙하의 검','뇌명의 대검','숲지기 방패','빙하의 방패','뇌명의 방패'].map((name,i)=>({
  name,id:'gear'+i,slot:i<3?'attack':'defense',stat:i<3?'공격':'방어',value:[2,4,7][i%3],tier:i%3+2,
  recipe:[[3,0,0],[5,2,0],[7,3,1]][i%3],cost:[300,900,2000][i%3],pos:(i%3*50)+'% '+(i<3?0:100)+'%'
 }));
 const equipped=(r,slot)=>gear.find(o=>o.slot===slot&&r.gearSlots?.[slot]===o.id&&r.gearOwned?.[o.id]===true);
 const art=o=>o.pos?'<i class="gear-art" style="background-position:'+o.pos+'"></i>':'<img src="'+o.art+'" alt="">';
 const fmt=n=>n.toLocaleString('ko-KR');
 const count=(r,o)=>Math.max(0,Math.min(999999,Math.floor(Number(r.fieldBag?.[o.id])||0)));
 const seen=o=>records.fieldSeen?.[o.id]||count(records,o);
 function roll(random=Math.random){
  if(random()>=.12)return null;
  let v=random()*100;
  const pool=pools[weights.findIndex(w=>(v-=w)<0)];
  return pool[Math.floor(random()*pool.length)]
 }
 function collect(o){
  const n=count(records,o),add=Math.min(rewardScale(),999999-n);
  if(!add)return popup('보유 한도에 도달했습니다','#ffd287');
  DumiRecords.addItem(records,o.id,add);
  state.bagLoot??={};state.bagLoot[o.id]=(state.bagLoot[o.id]||0)+add;
  DumiRecords.save(gameStorage,records);window.DumiAudio?.play('pickup');
  popup('['+o.grade+'] '+o.name+' +'+add,o.color)
 }
 function commit(r){
  if(runOpen||mode!=='ready'||window.DumiSave?.isBusy()||!Number.isSafeInteger(r.bp)||r.bp<0||r.bp>100000000||!DumiRecords.save(gameStorage,r))return false;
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
 function craft(o,lines){
  if(!gear.includes(o)||records.gearOwned?.[o.id]||lines.some(([x])=>x.tier<2))return false;
  if(!o.recipe.every((n,i)=>lines.reduce((s,[x,q])=>s+(x.tier===i+2?q:0),0)===n))return false;
  const r=consume(lines);if(!r)return false;
  r.bp-=o.cost;r.gearOwned={...records.gearOwned,[o.id]:true};
  return commit(r)
 }
 function open(shop){
  if(mode!=='ready'||runOpen||document.querySelector('#bazaar'))return;
  const box=document.createElement('dialog');box.id='bazaar';box.setAttribute('aria-label','아이템과 장비');
  document.body.append(box);
  box.innerHTML='<header><strong></strong><b></b><button aria-label="닫기">×</button></header><nav><button>아이템</button><button>아이템 도감</button><button>장비</button><button>거래소</button><button>판매 내역</button></nav><section><div class="filters"><select aria-label="등급"><option value="">전체 등급</option>'+grades.map((g,i)=>'<option value="'+i+'">'+g+'</option>').join('')+'</select><input type="search" placeholder="이름 검색" aria-label="이름 검색"><select aria-label="정렬"><option>기본순</option><option>가격순</option><option>수량순</option></select></div><div class="shelf"><div class="stock"></div><aside></aside></div></section><ol></ol><footer role="status"></footer>';
  const get=s=>box.querySelector(s),tabs=[...box.querySelectorAll('nav button')],list=get('.stock'),detail=get('aside'),filter=get('select'),search=get('input'),order=get('select:last-child'),foot=get('footer');
  let tab=shop?3:0,selected;
  const escape=e=>{if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();box.close()}};
  window.addEventListener('keydown',escape,true);box.addEventListener('keydown',e=>e.stopPropagation());
  box.onclose=()=>{window.removeEventListener('keydown',escape,true);box.remove()};
  get('header button').onclick=()=>box.close();
  function button(label,fn){const b=document.createElement('button');b.textContent=label;b.onclick=fn;detail.append(b);return b}
  function change(i,o){tab=i;selected=o;filter.value=search.value='';draw();list.scrollTop=0}
  function result(ok,msg){draw();tabs[tab].focus();foot.textContent=ok?msg:'처리할 수 없습니다. 보유 수량과 BP, 저장 상태를 확인하세요.'}
  function sale(lines){
   const sum=lines.reduce((s,[o,n])=>s+n*o.price,0);
   if(records.bp+sum>100000000){foot.textContent='BP 한도를 초과합니다.';return}
   const label=lines.length===1?lines[0][0].name+' '+lines[0][1]+'개':'목록에 있는 '+lines.length+'종 전부';
   if(confirm(label+' 판매 시 '+fmt(sum)+' BP를 받습니다.'+(lines.some(([o])=>o.tier>=2)?' 장비 조합 재료가 포함되어 있습니다.':'')+' 판매할까요?'))result(sell(lines),'판매 완료 · +'+fmt(sum)+' BP')
  }
  function equipment(o){
   const active=equipped(records,o.slot);
   detail.innerHTML=art(o)+'<strong>'+o.name+'</strong><p>'+o.stat+' +'+o.value+'　현재 +'+(active?.value||0)+'</p>';
   if(records.gearOwned?.[o.id]){
    button(active===o?'장착 해제':'장착하기',()=>result(commit({...records,gearSlots:{...records.gearSlots,[o.slot]:active===o?null:o.id}}),o.name+(active===o?' 해제':' 장착')));return
   }
   const fields=[];const materials=document.createElement('div');materials.className='materials';detail.append(materials);
   for(const [i,need] of o.recipe.entries()){
    if(!need)continue;
    const pool=pools[i+2].filter(x=>count(records,x)),total=pool.reduce((s,x)=>s+count(records,x),0);
    const group=document.createElement('details');group.open=!!pool.length;
    group.innerHTML='<summary style="color:'+colors[i+2]+'">'+grades[i+2]+' '+need+'개 필요 · 보유 '+total+'</summary>';
    materials.append(group);let left=need;
    for(const x of pool){
     const line=document.createElement('label'),max=Math.min(need,count(records,x)),v=Math.min(left,max);left-=v;
     line.innerHTML=art(x)+'<span>'+x.name+' ×'+count(records,x)+'</span><input type="number" min="0" max="'+max+'" value="'+v+'" aria-label="'+x.name+' 소모량">';
     group.append(line);fields.push([x,line.querySelector('input')])
    }
   }
   const choices=()=>fields.map(([x,input])=>[x,input.valueAsNumber]).filter(([,q])=>q>0);
   const buy=button('',()=>{
    const lines=choices();
    if(confirm(lines.map(([x,n])=>x.name+' × '+n).join(', ')+' 및 '+fmt(o.cost)+' BP를 사용해 '+o.name+'을 조합할까요?'))result(craft(o,lines),'조합 완료 · 장착하면 다음 모험부터 적용됩니다.')
   });
   function update(){
    const ready=fields.every(([,el])=>el.value!==''&&el.validity.valid)&&o.recipe.every((n,i)=>choices().reduce((s,[x,q])=>s+(x.tier===i+2?q:0),0)===n);
    buy.disabled=!ready||records.bp<o.cost;
    buy.textContent=fmt(o.cost)+' BP · '+(!ready?'재료 수량 확인':records.bp<o.cost?'BP 부족':'조합하기')
   }
   fields.forEach(([,el])=>el.oninput=update);update()
  }
  function draw(){
   const book=tab===1,equip=tab===2,history=tab===4;
   tabs.forEach((b,i)=>b.setAttribute('aria-pressed',i===tab));
   get('header strong').textContent=tabs[tab].textContent+(book?'  '+items.filter(seen).length+' / '+items.length:'');
   get('header b').textContent=fmt(records.bp)+' BP';
   get('section').hidden=history;get('ol').hidden=!history;get('.filters').hidden=equip;box.classList.toggle('gearing',equip);
   foot.textContent=['일반 몬스터 처치 시 12% 확률로 드롭 · 가까이 가면 자동 수집','일반 몬스터 1마리 기준 · 드롭 시 일반 55% / 고급 25% / 희귀 14% / 영웅 5% / 전설 1%','검 1개와 방패 1개 장착 가능 · 재료는 직접 변경 가능하며 조합 성공률은 100%입니다.','마을 상인에게 즉시 판매 · 도감 기록은 유지됩니다.','거래소에서 판매한 최근 30건'][tab];
   if(history){
    const log=get('ol');log.textContent='';
    for(const s of past()){if(!s)continue;const li=document.createElement('li');li.textContent=new Date(s.at).toLocaleString('ko-KR')+'　'+s.name+' × '+s.qty;const b=document.createElement('b');b.textContent='+'+fmt(s.earned)+' BP';li.append(b);log.append(li)}
    if(!log.children.length)log.textContent='아직 판매한 내역이 없습니다.';return
   }
   const rows=equip?gear:items.filter(o=>(!filter.value||o.tier===+filter.value)&&o.name.includes(search.value.trim())&&(book||count(records,o)));
   if(!equip&&order.selectedIndex)rows.sort((a,b)=>order.selectedIndex===1?b.price-a.price:count(records,b)-count(records,a));
   if(!rows.includes(selected))selected=rows[0];
   list.replaceChildren();detail.replaceChildren();
   if(!rows.length){list.textContent=search.value||filter.value?'검색 결과가 없습니다.':'보유 아이템이 없습니다.';button('아이템 도감 보기',()=>change(1));return}
   for(const o of rows){
    const b=document.createElement('button'),n=count(records,o);
    const caption=equip?(equipped(records,o.slot)===o?'장착 중':records.gearOwned?.[o.id]?'보유':o.stat+' +'+o.value):book?(seen(o)?'발견':'미발견'):tab===3?fmt(o.price)+' BP · × '+fmt(n):'× '+fmt(n);
    b.innerHTML='<small style="color:'+colors[o.tier]+'">'+grades[o.tier]+'</small>'+art(o)+'<b>'+o.name+'</b><small>'+caption+'</small>';
    b.classList.toggle('unknown',book&&!seen(o));b.setAttribute('aria-pressed',o===selected);
    b.onclick=()=>{selected=o;draw();detail.scrollTop=0};list.append(b)
   }
   const o=selected,n=count(records,o);
   if(equip){equipment(o);return}
   detail.innerHTML='<small style="color:'+o.color+'">'+o.grade+(o.tier>=2?' · 장비 재료':' · 판매용')+'</small>'+art(o)+'<strong>'+o.name+'</strong><p>보유 '+fmt(n)+'개　개당 '+fmt(o.price)+' BP</p>';
   if(tab!==3){
    detail.insertAdjacentHTML('beforeend','<p>일반 몬스터 처치당 약 '+Number(o.chance.toFixed(5))+'%</p><small>12% × '+weights[o.tier]+'% ÷ '+pools[o.tier].length+'종</small>');
    if(o.tier>=2)button('장비 조합 보기',()=>change(2,gear[o.tier-2]));
    button('거래소에서 판매',()=>change(3,o)).disabled=!n;return
   }
   detail.insertAdjacentHTML('beforeend','<label>판매 수량 <input aria-label="판매 수량" type="number" min="1" max="'+n+'" value="1"></label>');
   const input=get('aside input');
   button('최대 '+fmt(n)+'개',()=>{input.value=n;update()});
   const submit=button('',()=>sale([[o,input.valueAsNumber]]));
   function update(){const q=input.valueAsNumber;submit.disabled=!Number.isInteger(q)||q<1||q>n;submit.textContent=submit.disabled?'수량 확인':fmt(q*o.price)+' BP에 판매'}
   input.oninput=update;update();
   const cheap=rows.filter(x=>x.tier<2);
   if(cheap.length)button('목록 일반·고급 일괄 판매',()=>sale(cheap.map(x=>[x,count(records,x)]))).className='bulk';
   if(rows.length>1)button('목록 전체 판매 · '+fmt(rows.reduce((s,x)=>s+count(records,x)*x.price,0))+' BP',()=>sale(rows.map(x=>[x,count(records,x)]))).className='bulk'
  }
  tabs.forEach((b,i)=>b.onclick=()=>change(i));
  filter.onchange=search.oninput=order.onchange=()=>{draw();list.scrollTop=0;detail.scrollTop=0};
  draw();box.showModal()
 }
 return {open,roll,collect,items,gear,equipped,art}
})();
