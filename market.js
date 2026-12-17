// Field collectibles never apply effects or consume equipment slots.
const DumiMarket=(()=>{
 const names='생명의 핏방울|적엽초|혈석 조각|진홍 영약|가시 심장|불씨|해독초|질풍초|순환석|녹린|비취 결정|바람깃|빙정 파편|해류 나선|심해의 이슬|서리 송곳니|설화정|창공의 날개|섬광|태양륜|금맥 덩이|부러진 성검|불사조 깃|뇌광 각인|균열 촉|그믐달|흑수정 군락|심연의 발톱|공허의 눈|차원 소용돌이'.split('|');
 const items=names.map((name,i)=>{
  const id='drop'+String(i+1).padStart(2,'0'),tier=i%6;
  return {id,name,kind:'item',art:'assets/drops/'+id+'.png',price:[3,5,8,12,24,50][tier],grade:['일반','일반','고급','희귀','영웅','전설'][tier],family:['홍염','수풀','빙하','황금','심연'][Math.floor(i/6)]}
 });
 const categories={item:'아이템',companion:'정령',gem:'원석'};
 const all=[...items,...['companion','gem'].flatMap(kind=>DumiRecords[kind+'s'].map(o=>({...o,kind,price:DumiRecords.equipmentSalePrice})))];
 const count=(r,o)=>{const n=r[o.kind==='item'?'fieldBag':o.kind+'s']?.[o.id];return Number.isSafeInteger(n)&&n>0?Math.min(n,999999):0};
 const available=(r,o)=>Math.max(0,count(r,o)-(o.kind==='item'?0:1));
 function roll(random=Math.random){
  if(random()>=.12)return null;
  const base=Math.floor(random()*5)*6,v=random()*100;
  return items[base+[30,54,72,86,95,100].findIndex(x=>v<x)]
 }
 function collect(o){
  const n=count(records,o),add=Math.min(rewardScale(),999999-n);
  if(!add)return popup('보유 한도에 도달했습니다','#ffd287');
  records.fieldBag={...records.fieldBag,[o.id]:n+add};
  records.fieldSeen={...records.fieldSeen,[o.id]:true};
  DumiRecords.save(gameStorage,records);
  window.DumiAudio?.play('pickup');popup(o.name+' +'+add+' · 아이템','#ffe7a5')
 }
 const num=n=>Number(n).toLocaleString('ko-KR');
 const past=r=>Array.isArray(r.sales)?r.sales.slice(0,30):[];
 function sell(lines){
  if(mode!=='ready'||runOpen||window.DumiSave?.isBusy()||!lines.length)return false;
  const r={...records,fieldBag:{...records.fieldBag},gems:{...records.gems},companions:{...records.companions}};
  let earned=0,qty=0;
  for(const [o,n] of lines){
   if(!all.includes(o)||!Number.isSafeInteger(n)||n<1||n>available(r,o))return false;
   if(o.kind==='item'){r.fieldBag[o.id]-=n;r.bp+=o.price*n}
   else if(!DumiRecords.sellEquipment(r,o.kind,o.id,n).ok)return false;
   earned+=o.price*n;qty+=n
  }
  if(!Number.isSafeInteger(r.bp)||r.bp>100000000||r.bp!==records.bp+earned)return false;
  r.sales=[{at:Date.now(),name:lines.length===1?lines[0][0].name:'수집품 '+lines.length+'종',qty,earned},...past(records)].slice(0,30);
  if(!DumiRecords.save(gameStorage,r))return false;
  Object.assign(records,r);$('bpCount').textContent=num(r.bp);return true
 }
 function open(shop){
  if(mode!=='ready'||runOpen||document.querySelector('#bazaar'))return;
  const box=document.createElement('dialog');box.id='bazaar';box.setAttribute('aria-label','아이템과 마을 거래소');
  document.body.append(box);
  box.innerHTML=`<header><strong></strong><b></b><button aria-label="닫기">×</button></header>
  <nav><button>아이템</button><button>거래소</button><button>판매 내역</button></nav>
  <section><div class="filters"><select aria-label="종류"><option value="item">아이템</option><option value="companion">정령</option><option value="gem">원석</option></select><input type="search" placeholder="이름 검색" aria-label="이름 검색"><select aria-label="정렬"><option>기본순</option><option>가격순</option><option>수량순</option></select></div>
  <div class="shelf"><div class="stock"></div><aside></aside></div></section><ol></ol><footer role="status"></footer>`;
  const get=s=>box.querySelector(s),tabs=[...box.querySelectorAll('nav button')],list=get('.stock'),detail=get('aside'),filter=get('select'),search=get('input'),order=get('select:last-child'),foot=get('footer');
  let tab=shop?1:0,selected;
  const escape=e=>{if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();box.close()}};window.addEventListener('keydown',escape,true);box.addEventListener('keydown',e=>e.stopPropagation());
  box.onclose=()=>{window.removeEventListener('keydown',escape,true);box.remove()};get('header button').onclick=()=>box.close();
  function confirmSale(lines){
   const sum=lines.reduce((s,[o,n])=>s+n*o.price,0);
   if(records.bp+sum>100000000){foot.textContent='BP 한도를 초과합니다. 판매 수량을 줄여주세요.';return}
   const label=lines.length===1?lines[0][0].name+' '+lines[0][1]+'개':'검색 결과 수집품 '+lines.length+'종 전체';
   if(!confirm(label+' 판매 시 '+num(sum)+' BP를 받습니다. 판매할까요?'))return;
   const ok=sell(lines);draw();tabs[tab].focus();foot.textContent=ok?'판매 완료  ·  +'+num(sum)+' BP':'판매하지 못했습니다. 저장 상태와 수량을 확인하세요.'
  }
  function draw(){
   const kind=filter.value,bag=!tab,history=tab===2;
   tabs.forEach((b,i)=>b.setAttribute('aria-pressed',i===tab));
   get('header strong').textContent=['내 아이템','마을 거래소','판매 내역'][tab];
   get('header b').textContent=num(records.bp)+' BP';
   get('section').hidden=history;get('ol').hidden=!history;
   foot.textContent=history?'거래소에서 판매한 최근 30건':bag?'일반 몬스터 처치 시 12% 확률로 떨어집니다. 가까이 가면 가방에 보관됩니다.':kind==='item'?'마을 상인에게 즉시 판매합니다. 판매 후에도 발견 기록은 남습니다.':'종류별로 1개를 남겨 장착과 강화 상태를 보호합니다.';
   if(history){
    const log=get('ol');log.textContent='';
    for(const s of past(records)){if(!s)continue;const li=document.createElement('li');li.textContent=new Date(s.at).toLocaleString('ko-KR')+'　'+s.name+' × '+s.qty;const b=document.createElement('b');b.textContent='+'+num(s.earned)+' BP';li.append(b);log.append(li)}
    if(!log.children.length)log.textContent='아직 판매한 내역이 없습니다.';return
   }
   const rows=all.filter(o=>o.kind===kind&&o.name.includes(search.value.trim())&&(bag||count(records,o)));
   if(order.selectedIndex)rows.sort((a,b)=>order.selectedIndex===1?b.price-a.price:count(records,b)-count(records,a));
   if(!rows.includes(selected))selected=rows.find(o=>available(records,o))||rows[0];
   list.replaceChildren();detail.replaceChildren();
   if(!rows.length){list.textContent=search.value?'검색 결과가 없습니다.':'보유한 '+categories[kind]+'이 없습니다.';detail.textContent='모험에서 획득한 물품을 여기에서 확인하세요.';return}
   for(const o of rows){
    const b=document.createElement('button'),n=count(records,o);
    b.innerHTML='<img alt="" src="'+o.art+'"><b>'+o.name+'</b><small>'+(bag?(n?'× '+num(n):records.fieldSeen?.[o.id]?'수집 완료':'미발견'):num(o.price)+' BP · × '+num(n))+'</small>';
    b.classList.toggle('unknown',!n&&!records.fieldSeen?.[o.id]);b.setAttribute('aria-pressed',o===selected);
    b.onclick=()=>{selected=o;draw()};list.append(b)
   }
   const o=selected,n=available(records,o),field=kind==='item';
   detail.innerHTML='<small>'+(field?o.family+' · '+o.grade:categories[kind])+'</small><img alt="" src="'+o.art+'"><strong>'+o.name+'</strong><p>보유 '+num(count(records,o))+'개　개당 '+num(o.price)+' BP</p>';
   function button(label,fn){const b=document.createElement('button');b.textContent=label;b.onclick=fn;detail.append(b);return b}
   if(bag){
    if(field)detail.insertAdjacentHTML('beforeend','<p>발견 '+items.filter(x=>records.fieldSeen?.[x.id]||count(records,x)).length+' / 30종</p>');
    button('거래소에서 판매',()=>{tab=1;draw()}).disabled=!n;return
   }
   if(n){
    detail.insertAdjacentHTML('beforeend','<label>판매 수량 <input aria-label="판매 수량" type="number" min="1" max="'+n+'" value="1"></label>');
    const input=get('aside input');
    button('최대 '+num(n)+'개',()=>{input.value=n;update()});
    const submit=button('',()=>confirmSale([[o,input.valueAsNumber]]));
    function update(){const q=input.valueAsNumber;submit.disabled=!Number.isInteger(q)||q<1||q>n;submit.textContent=submit.disabled?'수량 확인':num(q*o.price)+' BP에 판매'}
    input.oninput=update;update()
   }else detail.insertAdjacentHTML('beforeend','<p>판매할 여분이 없습니다.</p>');
   if(field&&rows.length>1)button('목록 전체 판매 · '+num(rows.reduce((s,x)=>s+count(records,x)*x.price,0))+' BP',()=>confirmSale(rows.map(x=>[x,count(records,x)]))).className='bulk'
  }
  tabs.forEach((b,i)=>b.onclick=()=>{tab=i;search.value='';draw()});
  filter.onchange=()=>{search.value='';draw();list.scrollTop=0};search.oninput=order.onchange=()=>{draw();list.scrollTop=0};
  draw();box.showModal()
 }
 return {open,roll,collect}
})();
