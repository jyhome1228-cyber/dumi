/* All 41 map equipment pieces. Existing gearOwned/gearRanks/gearSlots IDs are
   deliberately reused; weapon and relic are additive slots. */
(function(root){
 'use strict';
 const sets=["태초의 숲","개척자의 길","고대의 균열","수호자의 성전","심해의 항로","시간의 숲","기계의 숲","태고의 생명"];
 const craftFees=[500,800,1200,1800,2500,3500,5000,7000],feeScale=[1,1.2,1.4,1.6,1.8,2,2.2,2.4];
 const rankGrowth={defense0:.1,attack0:.1,defense1:.1,attack1:.1,gear3:.2,gear0:.2,gear4:.4,gear1:.4,gear5:.7,gear2:.7,defense5:1,attack5:1};
 const legacyNames={"산호 모험가 투구":"모험가 투구","용암의 목걸이":"도토리 목걸이","시간의 강철 투구":"강철 투구","거울 수정 목걸이":"청옥 목걸이","대지의 수정 투구":"수정 투구","폭풍 송곳니 목걸이":"루비 목걸이","해무 용기사 투구":"용기사 투구","침몰항 닻 목걸이":"정령의 목걸이","회귀의 왕관":"고대룡의 왕관","정오의 심장":"생명의 심장"};
 const rows=[
  ['sprout-wand','새싹 지팡이','weapon','drop01','초보자의 숲',1],
  ['defense0','새싹 투구','defense','drop02','성장의 숲',.5],
  ['attack0','잎사귀 목걸이','attack','drop07','이슬의 숲',.5],
  ['gold-leaf-seal','황금잎의 인장','relic','drop11','황금빛 숲',10],
  ['sunset-seed','노을 씨앗','relic','drop06','노을의 숲',10],
  ['moon-talisman','달빛의 부적','relic','drop26','달빛의 숲',10],
  ["frost-wand","서리 지팡이","weapon","drop13","서리의 설산",2],
  ["defense1","산호 모험가 투구","defense","drop14","물빛 심해",1],
  ["attack1","용암의 목걸이","attack","drop04","불꽃의 협곡",1],
  ["cloud-compass","구름의 나침반","relic","drop12","구름의 왕국",20],
  ["starlight-talisman","별빛 부적","relic","drop19","별빛의 성역",20],
  ["spore-wand","포자 마력봉","weapon","drop07","환각의 버섯숲",3],
  ["gear3","시간의 강철 투구","defense","drop09","시간의 사막",2],
  ["gear0","거울 수정 목걸이","attack","drop03","거울의 미궁",2],
  ["gravity-seal","중력의 인장","relic","drop25","무중력의 균열",30],
  ["dark-eye","어둠의 눈","relic","drop27","태초의 어둠",30],
  ["phoenix-wand","불사조 지팡이","weapon","drop23","영원의 불꽃",4],
  ["gear4","대지의 수정 투구","defense","drop21","대지의 신전",4],
  ["gear1","폭풍 송곳니 목걸이","attack","drop16","폭풍의 황야",4],
  ["sky-crest","천공의 문장","relic","drop18","천공의 제단",45],
  ["thunder-seal","뇌명의 인장","relic","drop24","뇌명의 성전",45],
  ["coral-wand","산호 마력봉","weapon","drop10","산호빛 여울",5],
  ["gear5","해무 용기사 투구","defense","drop15","물안개 해협",7],
  ["gear2","침몰항 닻 목걸이","attack","drop22","침몰한 항구",7],
  ["glacier-seal","빙해의 인장","relic","drop17","빙하 해구",60],
  ["abyss-compass","심연의 나침반","relic","drop28","심연의 난파선",60],
  ["time-wand","시간의 지팡이","weapon","drop08","고래의 정원",6],
  ["defense5","회귀의 왕관","defense","drop14","거꾸로 흐르는 개울",10],
  ["attack5","정오의 심장","attack","drop20","멈춰 선 정오",10],
  ["return-seal","회귀의 인장","relic","drop05","어제의 노을",75],
  ["eternity-watch","영원의 회중시계","relic","drop30","영원의 고목",75],
  ["cog-wand","톱니 마력봉","weapon","drop21","고철의 숲",7],
  ["steam-helmet","증기 투구","defense","drop06","증기의 공장",11],
  ["power-necklace","동력 목걸이","attack","drop22","잊혀진 조립소",11],
  ["clock-seal","황금 시계 인장","relic","drop24","멈춰버린 시계탑",90],
  ["machine-heart","기계심장의 문장","relic","drop25","기계듐의 심장",90],
  ["moss-wand","이끼 수호봉","weapon","drop02","이끼의 정원",8],
  ["rune-helmet","고대룬 투구","defense","drop29","잠들어 있는 유적",12],
  ["spore-necklace","포자 목걸이","attack","drop07","포자의 심연",12],
  ["root-seal","거목의 인장","relic","drop05","거인의 뿌리",120],
  ["life-seal","태고 수호의 인장","relic","drop30","태고의 생명석",120],
 ].map(([id,name,slot,material,map,value],stage)=>{
  const region=stage<6?0:1+Math.floor((stage-6)/5),legacy=Object.hasOwn(rankGrowth,id);
  return {id,name,slot,material,map,value,stage,region,legacy,legacyName:legacyNames[name],growth:legacy?rankGrowth[id]:value*.03,craftBP:craftFees[region],art:'/assets/gear/forest-'+stage+'.webp?v='+ (stage<6?'storybook1':'storybook2')};
 });
 const slots={weapon:'무기',defense:'방어구',attack:'장신구',relic:'유물'};
 const rates=[100,100,100,85,75,65,55,45,35,25],fees=[100,150,200,300,450,650,900,1200,1600,2200],materials=[1,1,1,2,2,3,3,4,5,6];
 const grade={normal:0,hero:1,legend:2}; const steps=[1,2,3],dropRates=[.05,.10,.15];
 const find=id=>rows.find(o=>o.id===id),forStage=n=>rows[Number(n)]?.stage===Number(n)?rows[Number(n)]:null;
 const count=(r,id)=>Math.max(0,Math.min(999999,Math.floor(Number(r.fieldBag?.[id])||0)));
 const owned=(r,id)=>r.gearOwned?.[id]===true;
 const rank=(r,id)=>Math.min(10,Math.max(0,Math.floor(Number(r.gearRanks?.[id])||0)));
 const failCount=(r,id)=>Math.min(3,Math.max(0,Math.floor(Number(r.gearFails?.[id])||0)));
 const progress=(r,n)=>Math.min(9,Math.max(0,Math.floor(Number(r.gearPity?.[n])||0)));
 const equipped=(r,slot)=>{const o=find(r.gearSlots?.[slot]);return o?.slot===slot&&owned(r,o.id)?o:null};
 const stat=(r,o)=>!o?0:+(o.value+o.growth*rank(r,o.id)).toFixed(2);
 // Parent still applies the original 12 legacy attack/defense pieces with
 // the exact market formula. Add only new equipment and one active set.
 function setStatus(r){
  const counts=sets.map(()=>0);for(const slot of Object.keys(slots)){const o=equipped(r,slot);if(o)counts[o.region]++}
  const pieces=Math.max(...counts),region=counts.lastIndexOf(pieces);
  return {pieces,region,counts};
 }
 function bonus(r,baseHP){
  const {pieces:n}=setStatus(r),a=equipped(r,'attack'),d=equipped(r,'defense');
  return {atk:stat(r,equipped(r,'weapon'))+(a&&!a.legacy?stat(r,a):0)+(n===4?1:0),def:(d&&!d.legacy?stat(r,d):0)+(n===4?.5:0),hp:stat(r,equipped(r,'relic'))+(n>=2?Math.min(100,Math.round(baseHP*.05)):0),pieces:n}
 }
 function copy(r){return {...r,fieldBag:{...r.fieldBag},fieldSeen:{...r.fieldSeen},gearOwned:{...r.gearOwned},gearSlots:{...r.gearSlots},gearRanks:{...r.gearRanks},gearFails:{...r.gearFails},gearPity:{...r.gearPity}}}
 function add(r,id,n){const prev=count(r,id);r.fieldBag[id]=Math.min(999999,prev+n);if(n)r.fieldSeen[id]=true;return r.fieldBag[id]-prev}
 function eligibility(r,o){return !!(r.stageTimes?.[o.stage]||r.heroStageTimes?.[o.stage]||r.legendStageTimes?.[o.stage])}
 function craft(r,id){
  const o=find(id);if(!o||owned(r,id)||!eligibility(r,o)||count(r,o.material)<20||r.bp<o.craftBP)return null;
  const next=copy(r);next.fieldBag[o.material]-=20;next.bp-=o.craftBP;next.gearOwned[id]=true;return next
 }
 function grantStarter(r){if(r.gearStarterGranted)return false;r.gearStarterGranted=true;r.gearOwned={...r.gearOwned,[rows[0].id]:true};return true}
 function equip(r,id){const o=find(id),slot=o?.slot;if(!slot||!owned(r,id))return null;const next=copy(r);next.gearSlots[slot]=r.gearSlots?.[slot]===id?'':id;return next}
 function forgeQuote(r,id){
  const o=find(id),lv=rank(r,id);if(!o||lv>=10||!owned(r,id))return null;
  const stone=o.slot==='defense'||o.slot==='relic'?'def':'atk',needed=lv<3?1:lv<6?2:lv<9?3:4;
  // Exact denomination, prioritize high-grade stones without consuming excess points.
  let combination=null;function search(tier,left,used){if(left===0){combination=used;return true}if(tier===0)return false;const max=Math.min(count(r,stone+tier),Math.floor(left/tier));for(let n=max;n>=0;n--)if(search(tier-1,left-n*tier,n?[...used,[stone+tier,n]]:used))return true;return false}
  search(5,needed,[]);
  return {o,lv,fee:Math.round(fees[lv]*feeScale[o.region]/10)*10,material:materials[lv],stone,needed,combination,pity:lv>=3&&failCount(r,id)>=3,rate:lv>=3&&failCount(r,id)>=3?100:rates[lv]}
 }
 function forge(r,id,random=Math.random){
  const q=forgeQuote(r,id);if(!q||!q.combination||r.bp<q.fee||count(r,q.o.material)<q.material)return null;
  const next=copy(r),success=q.rate===100||random()<q.rate/100;
  next.bp-=q.fee;next.fieldBag[q.o.material]-=q.material;for(const [key,n] of q.combination)next.fieldBag[key]-=n;
  next.gearRanks[id]=q.lv+Number(success);next.gearFails[id]=success?0:Math.min(3,failCount(r,id)+1);
  return {next,success,rank:next.gearRanks[id]}
 }
 function rollLoot(n,difficulty,kind,random=Math.random){
  const o=forStage(n),g=Object.hasOwn(grade,difficulty)?grade[difficulty]:undefined;if(!o||g===undefined)return [];
  if(kind==='mid')return [[o.material,g+1]];
  if(kind==='final')return [[o.material,g+2]];
  if(kind!=='mob')return [];
  const loot=[];if(random()<[.08,.12,.16][g])loot.push([o.material,1]);
  if(random()<[.06,.09,.12][g])loot.push([random()<.5?'atk1':'def1',1]);return loot
 }
 function settle(r,n,difficulty,{loot={},kills=0,result,hunting=false},random=Math.random){
  const o=forStage(n),g=Object.hasOwn(grade,difficulty)?grade[difficulty]:undefined;if(!o||g===undefined||!['cleared','dead'].includes(result)||!Number.isInteger(kills)||kills<0||kills>10000)return {next:r,items:[]};
  const next=copy(r),items=[];
  for(const id of [o.material,'atk1','def1']){
   const amount=loot[id],limit=id===o.material?kills+5:kills;
   if(Number.isInteger(amount)&&amount>0&&amount<=limit){const added=add(next,id,amount);if(added)items.push({id,got:added})}
  }
  if(result==='cleared'&&!hunting){
   // Guaranteed matching basic stones at the final boss; resources, not more BP.
   const stone=o.slot==='weapon'||o.slot==='attack'?'atk1':'def1',stones=add(next,stone,g+1);
   if(stones)items.push({id:stone,got:stones});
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
 function open(initialId){
  if(typeof mode==='undefined'||mode!=='ready'||runOpen||root.DumiSave?.isBusy()||document.querySelector('#du-equipment'))return;
  const box=document.createElement('dialog');box.id='du-equipment';box.setAttribute('aria-label','장비 및 강화');
  box.innerHTML='<header><div><h2>장비</h2><span class="eq-bp"></span></div><button type="button" data-close aria-label="닫기">×</button></header><main><section class="eq-slots" aria-label="장착 장비"></section><section class="eq-set"></section><div class="eq-heading"><strong>지역별 장비</strong><nav id="eq-region" aria-label="장비 지역"></nav><button type="button" class="eq-owned" aria-pressed="false">보유만</button><span class="eq-count"></span></div><div class="eq-grid"></div><section class="eq-detail" aria-live="polite"></section><div class="eq-old"></div></main><footer role="status"></footer>';
  document.body.append(box);const $=s=>box.querySelector(s),fmt=n=>Number(n).toLocaleString('ko-KR',{maximumFractionDigits:2});const initial=find(initialId)||rows[0];let selected=initial.id,region=initial.region,ownedOnly=false;
  function commit(next,msg){if(!next||runOpen||mode!=='ready'||root.DumiSave?.isBusy()||!DumiRecords.save(gameStorage,next)){render('저장 상태 또는 재료를 확인하세요.');return false}Object.assign(records,next);showBPBalance();render(msg);return true}
  function button(label,fn,disabled=false){const b=document.createElement('button');b.type='button';b.textContent=label;b.disabled=disabled;b.onclick=fn;return b}
  function tile(o,slot){const b=button('',()=>{selected=o.id;render();$('.eq-detail').scrollIntoView({block:'nearest'})});b.className='eq-card';b.dataset.gearId=o.id;b.setAttribute('aria-pressed',String(selected===o.id));b.classList.toggle('unowned',!owned(records,o.id));b.innerHTML='<img src="'+o.art+'" alt=""><small>'+slot+'</small><strong>'+o.name+'</strong><span>'+(owned(records,o.id)?(records.gearSlots?.[o.slot]===o.id?'장착 · ':'')+'+'+rank(records,o.id):'미획득')+'</span>';return b}
  function render(msg=''){
   $('.eq-bp').textContent=fmt(records.bp)+' BP';$('.eq-slots').replaceChildren();
   for(const [key,label] of Object.entries(slots)){const o=equipped(records,key),legacy=typeof DumiMarket!=='undefined'&&DumiMarket.gear.find(x=>x.id===records.gearSlots?.[key]&&owned(records,x.id));const el=document.createElement(o?'button':'div');el.className='eq-slot';if(o){el.type='button';el.onclick=()=>{region=o.region;selected=o.id;render();$('.eq-detail').scrollIntoView({block:'nearest'})}}el.innerHTML='<small>'+label+'</small>'+(o?'<img src="'+o.art+'" alt="">':'<span class="eq-empty">'+(legacy?'장착':'—')+'</span>')+'<strong>'+(o?.name||legacy?.name||'미장착')+'</strong>';$('.eq-slots').append(el)}
   const active=setStatus(records);$('.eq-set').textContent=(active.pieces?sets[active.region]+' '+active.pieces+'/4':'활성 세트 없음')+' · 2세트 HP +5% (최대 100) · 4세트 공격 +1 / 방어 +0.5';
   const setRows=rows.filter(o=>o.region===region&&(!ownedOnly||owned(records,o.id)));
   const chosen=setRows.find(o=>o.id===selected)||setRows[0];selected=chosen?.id||'';
   $('.eq-count').textContent=setRows.length+'종 · 전체 '+rows.filter(o=>owned(records,o.id)).length+'/41';
   const tabs=$('#eq-region');tabs.replaceChildren(...sets.map((label,i)=>{const b=button(label,()=>{region=i;render()});b.dataset.region=i;b.setAttribute('aria-pressed',String(i===region));b.setAttribute('aria-label',label+' '+rows.filter(x=>x.region===i&&owned(records,x.id)).length+'/'+rows.filter(x=>x.region===i).length);return b}));
   $('.eq-owned').setAttribute('aria-pressed',String(ownedOnly));
   $('.eq-grid').replaceChildren(...setRows.map(o=>tile(o,slots[o.slot])));
   if(!chosen){$('.eq-detail').replaceChildren();$('.eq-detail').textContent='이 지역에서 보유한 장비가 아직 없어요.';$('.eq-old').replaceChildren();$('footer').textContent=msg;return}

   const o=find(selected),s=$('.eq-detail'),q=forgeQuote(records,o.id),has=owned(records,o.id),m=itemInfo(o.material);s.replaceChildren();
   const heading=document.createElement('div');heading.className='eq-selected';heading.innerHTML='<img src="'+o.art+'" alt=""><div><small>'+sets[o.region]+' · '+slots[o.slot]+' · '+o.map+'</small><h3>'+o.name+(has?' +'+rank(records,o.id):'')+'</h3>'+(o.legacyName?'<small>기존 '+o.legacyName+'</small>':'')+'<b>'+(o.slot==='relic'?'최대 HP':o.slot==='defense'?'방어력':'공격력')+' +'+fmt(stat(records,o))+'</b><p>획득: '+o.map+' 최종 보스 (노멀 이상) · 장비 확정 '+progress(records,o.stage)+'/10</p></div>';s.append(heading);
   if(has){s.append(button(records.gearSlots?.[o.slot]===o.id?'장착 해제':'장착',()=>commit(equip(records,o.id),'장착 상태를 변경했습니다.')));if(q){const info=document.createElement('p');info.textContent='강화 +'+q.lv+' → +'+(q.lv+1)+' · 성공률 '+q.rate+'%'+(q.pity?' (확정)':'')+' · '+fmt(q.fee)+' BP · '+m.name+' '+count(records,o.material)+'/'+q.material+' · '+(q.stone==='atk'?'공격':'방어')+'석 '+q.needed+'점'+(q.combination?' (충족)':' (부족)');s.append(info,button('강화하기',()=>{const res=forge(records,o.id);if(!res)return render('강화 재료 또는 BP가 부족합니다.');commit(res.next,res.success?'강화 성공! +'+res.rank:'강화 실패 · +'+res.rank+' 단계 유지');},!q.combination||records.bp<q.fee||count(records,o.material)<q.material))}else s.append(document.createTextNode('최대 강화 완료'))}
   else{const info=document.createElement('p');info.textContent='확정 제작 · '+m.name+' '+count(records,o.material)+'/20 · '+fmt(o.craftBP)+' BP · 해당 맵 노멀 이상 토벌 필요';s.append(info,button('장비 제작',()=>commit(craft(records,o.id),'장비 제작 완료!'),!eligibility(records,o)||count(records,o.material)<20||records.bp<o.craftBP))}
   $('.eq-old').replaceChildren();
   $('footer').textContent=msg;
  }
  $('.eq-owned').onclick=()=>{ownedOnly=!ownedOnly;render()};
  $('[data-close]').onclick=()=>box.close();box.onclose=()=>box.remove();box.addEventListener('keydown',e=>e.stopPropagation());
  render();box.showModal()
 }
 const api={rows,sets,slots,rates,setStatus,forStage,stat,rank,progress,find,bonus,craft,grantStarter,equip,forgeQuote,forge,rollLoot,settle,itemInfo,displayItems,inv,open};
 root.DumiEquipment=api;if(typeof module!=='undefined')module.exports=api;
})(typeof window!=='undefined'?window:globalThis);
