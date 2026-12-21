/* First six-map equipment pilot. Existing gearOwned/gearRanks/gearSlots IDs are
   deliberately reused; weapon and relic are additive slots. */
(function(root){
 'use strict';
 const rows=[
  ['sprout-wand','새싹 지팡이','weapon','drop01','초보자의 숲',1],
  ['defense0','새싹 투구','defense','drop02','성장의 숲',.5],
  ['attack0','잎사귀 목걸이','attack','drop07','이슬의 숲',.5],
  ['gold-leaf-seal','황금잎의 인장','relic','drop11','황금빛 숲',10],
  ['sunset-seed','노을 씨앗','relic','drop06','노을의 숲',10],
  ['moon-talisman','달빛의 부적','relic','drop26','달빛의 숲',10],
 ].map(([id,name,slot,material,map,value],stage)=>({id,name,slot,material,map,value,stage,art:'/assets/gear/forest-'+stage+'.webp?v=storybook1'}));
 const slots={weapon:'무기',defense:'방어구',attack:'장신구',relic:'유물'};
 const rates=[100,100,100,85,75,65,55,45,35,25],fees=[100,150,200,300,450,650,900,1200,1600,2200],materials=[1,1,1,2,2,3,3,4,5,6];
 const grade={normal:0,hero:1,legend:2}; const steps=[1,2,3],dropRates=[.05,.10,.15];
 const find=id=>rows.find(o=>o.id===id),forStage=n=>rows[Number(n)]?.stage===Number(n)?rows[Number(n)]:null;
 const count=(r,id)=>Math.max(0,Math.min(999999,Math.floor(Number(r.fieldBag?.[id])||0)));
 const owned=(r,id)=>r.gearOwned?.[id]===true;
 const rank=(r,id)=>Math.min(10,Math.max(0,Math.floor(Number(r.gearRanks?.[id])||0)));
 const failCount=(r,id)=>Math.min(3,Math.max(0,Math.floor(Number(r.gearFails?.[id])||0)));
 const progress=(r,n)=>Math.min(9,Math.max(0,Math.floor(Number(r.gearPity?.[n])||0)));
 const equipped=(r,slot)=>owned(r,r.gearSlots?.[slot])?find(r.gearSlots[slot]):null;
 const stat=(r,o)=>!o?0:+(o.value+((o.slot==='defense'||o.slot==='attack') ? .1 :o.value*.03)*rank(r,o.id)).toFixed(2);
 // Parent game already applies legacy attack/defense. Only additional slots and
 // the equipped first-region set bonus are returned here.
 function bonus(r,baseHP){
  const items=Object.keys(slots).map(slot=>equipped(r,slot)).filter(Boolean),n=items.length;
  return {atk:stat(r,equipped(r,'weapon'))+(n===4?1:0),def:n===4?.5:0,hp:stat(r,equipped(r,'relic'))+(n>=2?Math.min(100,Math.round(baseHP*.05)):0),pieces:n}
 }
 function copy(r){return {...r,fieldBag:{...r.fieldBag},fieldSeen:{...r.fieldSeen},gearOwned:{...r.gearOwned},gearSlots:{...r.gearSlots},gearRanks:{...r.gearRanks},gearFails:{...r.gearFails},gearPity:{...r.gearPity}}}
 function add(r,id,n){const prev=count(r,id);r.fieldBag[id]=Math.min(999999,prev+n);if(n)r.fieldSeen[id]=true;return r.fieldBag[id]-prev}
 function eligibility(r,o){return !!(r.stageTimes?.[o.stage]||r.heroStageTimes?.[o.stage]||r.legendStageTimes?.[o.stage])}
 function craft(r,id){
  const o=find(id);if(!o||owned(r,id)||!eligibility(r,o)||count(r,o.material)<20||r.bp<500)return null;
  const next=copy(r);next.fieldBag[o.material]-=20;next.bp-=500;next.gearOwned[id]=true;return next
 }
 function grantStarter(r){if(r.gearStarterGranted)return false;r.gearStarterGranted=true;r.gearOwned={...r.gearOwned,[rows[0].id]:true};return true}
 function equip(r,id,legacySlot){const o=find(id),slot=o?.slot||legacySlot;if(!slot||!Object.hasOwn(slots,slot)||!owned(r,id))return null;const next=copy(r);next.gearSlots[slot]=r.gearSlots?.[slot]===id?'':id;return next}
 function forgeQuote(r,id){
  const o=find(id),lv=rank(r,id);if(!o||lv>=10||!owned(r,id))return null;
  const stone=o.slot==='defense'||o.slot==='relic'?'def':'atk',needed=lv<3?1:lv<6?2:lv<9?3:4;
  // Exact denomination, prioritize high-grade stones without consuming excess points.
  let combination=null;function search(tier,left,used){if(left===0){combination=used;return true}if(tier===0)return false;const max=Math.min(count(r,stone+tier),Math.floor(left/tier));for(let n=max;n>=0;n--)if(search(tier-1,left-n*tier,n?[...used,[stone+tier,n]]:used))return true;return false}
  search(5,needed,[]);
  return {o,lv,fee:fees[lv],material:materials[lv],stone,needed,combination,pity:lv>=3&&failCount(r,id)>=3,rate:lv>=3&&failCount(r,id)>=3?100:rates[lv]}
 }
 function forge(r,id,random=Math.random){
  const q=forgeQuote(r,id);if(!q||!q.combination||r.bp<q.fee||count(r,q.o.material)<q.material)return null;
  const next=copy(r),success=q.rate===100||random()<q.rate/100;
  next.bp-=q.fee;next.fieldBag[q.o.material]-=q.material;for(const [key,n] of q.combination)next.fieldBag[key]-=n;
  next.gearRanks[id]=q.lv+Number(success);next.gearFails[id]=success?0:Math.min(3,failCount(r,id)+1);
  return {next,success,rank:next.gearRanks[id]}
 }
 function rollLoot(n,difficulty,kind,random=Math.random){
  const o=forStage(n),g=grade[difficulty];if(!o||g===undefined)return [];
  if(kind==='mid')return [[o.material,g+1]];
  if(kind==='final')return [[o.material,g+2]];
  if(kind!=='mob')return [];
  const loot=[];if(random()<[.08,.12,.16][g])loot.push([o.material,1]);
  if(random()<[.03,.05,.07][g])loot.push([random()<.5?'atk1':'def1',1]);return loot
 }
 function settle(r,n,difficulty,{loot={},kills=0,result,hunting=false},random=Math.random){
  const o=forStage(n),g=grade[difficulty];if(!o||g===undefined||!['cleared','dead'].includes(result)||!Number.isInteger(kills)||kills<0||kills>10000)return {next:r,items:[]};
  const next=copy(r),items=[];
  for(const id of [o.material,'atk1','def1']){
   const amount=loot[id],limit=id===o.material?kills+5:kills;
   if(Number.isInteger(amount)&&amount>0&&amount<=limit){const added=add(next,id,amount);if(added)items.push({id,got:added})}
  }
  if(result==='cleared'&&!hunting){
   const p=progress(r,n)+steps[g];
   if(p>=10||random()<dropRates[g]){
    next.gearPity[n]=0;if(owned(next,o.id)){const added=add(next,o.material,3);if(added)items.push({id:o.material,got:added,duplicate:o.name})}
    else{next.gearOwned[o.id]=true;items.push({gear:o.id,got:1})}
   }else next.gearPity[n]=p;
  }
  return {next,items};
 }
 function itemInfo(id){
  const o=find(id);if(o)return {name:o.name,art:o.art};const old=typeof DumiMarket!=='undefined'?DumiMarket.items.find(x=>x.id===id):null;
  return old?{name:old.name,art:'/'+old.art.replace(/^\//,'')}:{name:id,art:''}
 }
 function displayItems(items){const result=new Map();for(const x of items){const id=x.gear||x.id,key=x.gear?'gear:'+id:id,meta=itemInfo(id),prev=result.get(key);if(prev){prev.got+=x.got;if(x.duplicate)prev.name=meta.name+' · 중복 장비 분해'}else result.set(key,{...meta,got:x.got,...(x.duplicate?{name:meta.name+' · '+x.duplicate+' 분해'}:{})})}return [...result.values()]}
 function inv(r){const ids=new Set([...rows.map(x=>x.material),...Array.from({length:5},(_,i)=>'atk'+(i+1)),...Array.from({length:5},(_,i)=>'def'+(i+1))]);return [...ids].map(id=>{const n=count(r,id),meta=itemInfo(id);return {i:id,n,...meta,group:'강화',desc:id.startsWith('drop')?'장비 제작 및 강화 재료':'공격·방어 장비 강화석 · '+id.slice(-1)+'점'}}).filter(x=>x.n)}
 function open(){
  if(typeof mode==='undefined'||mode!=='ready'||runOpen||root.DumiSave?.isBusy()||document.querySelector('#du-equipment'))return;
  const box=document.createElement('dialog');box.id='du-equipment';box.setAttribute('aria-label','장비 및 강화');
  box.innerHTML='<header><div><h2>장비</h2><span class="eq-bp"></span></div><button type="button" data-close aria-label="닫기">×</button></header><main><section class="eq-slots" aria-label="장착 장비"></section><section class="eq-set"></section><div class="eq-heading"><strong>태초의 숲 장비</strong><span>6종</span></div><div class="eq-grid"></div><section class="eq-detail" aria-live="polite"></section><div class="eq-old"></div></main><footer role="status"></footer>';
  document.body.append(box);const $=s=>box.querySelector(s),fmt=n=>Number(n).toLocaleString('ko-KR',{maximumFractionDigits:2});let selected=rows[0].id;
  function commit(next,msg){if(!next||runOpen||mode!=='ready'||root.DumiSave?.isBusy()||!DumiRecords.save(gameStorage,next)){render('저장 상태 또는 재료를 확인하세요.');return false}Object.assign(records,next);showBPBalance();render(msg);return true}
  function button(label,fn,disabled=false){const b=document.createElement('button');b.type='button';b.textContent=label;b.disabled=disabled;b.onclick=fn;return b}
  function tile(o,slot){const b=button('',()=>{selected=o.id;render();$('.eq-detail').scrollIntoView({block:'nearest'})});b.className='eq-card';b.setAttribute('aria-pressed',String(selected===o.id));b.classList.toggle('unowned',!owned(records,o.id));b.innerHTML='<img src="'+o.art+'" alt=""><small>'+slot+'</small><strong>'+o.name+'</strong><span>'+(owned(records,o.id)?(records.gearSlots?.[o.slot]===o.id?'장착 · ':'')+'+'+rank(records,o.id):'미획득')+'</span>';return b}
  function render(msg=''){
   $('.eq-bp').textContent=fmt(records.bp)+' BP';$('.eq-slots').replaceChildren();
   for(const [key,label] of Object.entries(slots)){const o=equipped(records,key),legacy=typeof DumiMarket!=='undefined'&&DumiMarket.gear.find(x=>x.id===records.gearSlots?.[key]&&owned(records,x.id));const el=document.createElement('div');el.className='eq-slot';el.innerHTML='<small>'+label+'</small>'+(o?'<img src="'+o.art+'" alt="">':'<span class="eq-empty">'+(legacy?'장착':'—')+'</span>')+'<strong>'+(o?.name||legacy?.name||'미장착')+'</strong>';$('.eq-slots').append(el)}
   const b=bonus(records,80);$('.eq-set').textContent='태초의 숲 '+b.pieces+'/4 · 2세트 HP +5% · 4세트 공격 +1 / 방어 +0.5';
   $('.eq-grid').replaceChildren(...rows.map(o=>tile(o,slots[o.slot])));
   const o=find(selected),s=$('.eq-detail'),q=forgeQuote(records,o.id),has=owned(records,o.id),m=itemInfo(o.material);s.replaceChildren();
   const heading=document.createElement('div');heading.className='eq-selected';heading.innerHTML='<img src="'+o.art+'" alt=""><div><small>일반 · '+slots[o.slot]+' · '+o.map+'</small><h3>'+o.name+(has?' +'+rank(records,o.id):'')+'</h3><b>'+(o.slot==='relic'?'최대 HP':o.slot==='defense'?'방어력':'공격력')+' +'+fmt(stat(records,o))+'</b><p>획득: '+o.map+' 최종 보스 (노멀 이상) · 장비 확정 '+progress(records,o.stage)+'/10</p></div>';s.append(heading);
   if(has){s.append(button(records.gearSlots?.[o.slot]===o.id?'장착 해제':'장착',()=>commit(equip(records,o.id),'장착 상태를 변경했습니다.')));if(q){const info=document.createElement('p');info.textContent='강화 +'+q.lv+' → +'+(q.lv+1)+' · 성공률 '+q.rate+'%'+(q.pity?' (확정)':'')+' · '+fmt(q.fee)+' BP · '+m.name+' '+count(records,o.material)+'/'+q.material+' · '+(q.stone==='atk'?'공격':'방어')+'석 '+q.needed+'점'+(q.combination?' (충족)':' (부족)');s.append(info,button('강화하기',()=>{const res=forge(records,o.id);if(!res)return render('강화 재료 또는 BP가 부족합니다.');commit(res.next,res.success?'강화 성공! +'+res.rank:'강화 실패 · +'+res.rank+' 단계 유지');},!q.combination||records.bp<q.fee||count(records,o.material)<q.material))}else s.append(document.createTextNode('최대 강화 완료'))}
   else{const info=document.createElement('p');info.textContent='확정 제작 · '+m.name+' '+count(records,o.material)+'/20 · 500 BP · 해당 맵 노멀 이상 토벌 필요';s.append(info,button('장비 제작',()=>commit(craft(records,o.id),'장비 제작 완료!'),!eligibility(records,o)||count(records,o.material)<20||records.bp<500))}
   const old=$('.eq-old');old.replaceChildren();const legacy=typeof DumiMarket!=='undefined'?DumiMarket.gear.filter(x=>!find(x.id)&&owned(records,x.id)):[];
   if(legacy.length){const h=document.createElement('h3');h.textContent='보유 기존 장비';old.append(h);for(const item of legacy){const el=button(item.name+' +'+rank(records,item.id)+(records.gearSlots?.[item.slot]===item.id?' · 장착 해제':' · 장착'),()=>commit(equip(records,item.id,item.slot),'기존 장비 장착 상태 변경'));old.append(el)}}
   old.append(button('기존 장비 제작·강화 메뉴',()=>{box.close();DumiMarket.open('gear')}));
   $('footer').textContent=msg;
  }
  $('[data-close]').onclick=()=>box.close();box.onclose=()=>box.remove();box.addEventListener('keydown',e=>e.stopPropagation());
  render();box.showModal()
 }
 const api={rows,slots,rates,forStage,stat,rank,progress,find,bonus,craft,grantStarter,equip,forgeQuote,forge,rollLoot,settle,itemInfo,displayItems,inv,open};
 root.DumiEquipment=api;if(typeof module!=='undefined')module.exports=api;
})(typeof window!=='undefined'?window:globalThis);
