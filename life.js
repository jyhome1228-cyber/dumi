// All timers are absolute. Only starts and settlements write to the account.
const DumiLife=(()=>{
 const minute=60000,cap=480*minute;
 const sites=[
  [3,'열매 농장','growthFruit',60],[8,'원석 광산','def1',60],
  [10,'대장간','drop04',240],[20,'정령의 샘','spiritDust',60],[30,'수호자의 신전','soulPieces',480]
 ];
 const routes=[
  ['햇살 초원',15,240,'growthFruit',1,5],['서리의 설산',60,285,'atk1',3,10],
  ['물빛 심해',180,330,'spiritDust',5,20],['영원의 불꽃',480,390,'soulPieces',2,35]
 ];
 const labels={growthFruit:'성장 열매',def1:'민트석',atk1:'산호석',drop04:'진홍 영약',spiritDust:'정령 조각',soulPieces:'영혼 조각',def3:'청옥석'};
 const owned=r=>DumiCollection.all.filter(c=>r.owned?.[c.id]>0);
 const power=(r,c)=>c.hp+5*DumiRecords.enhancement(r,c.id);
 const available=(r,ids)=>ids.length===3&&ids.every(id=>owned(r).some(c=>c.id===id)&&r.owned[id]>=ids.filter(k=>k===id).length);
 const strength=(r,ids)=>ids.reduce((sum,id)=>sum+power(r,DumiCollection.byId(id)),0);
 const duration=m=>m<60?m+'분':m/60+'시간';
 const clock=ms=>[3600,60,1].map((n,i)=>String(Math.floor(Math.ceil(Math.max(0,ms)/1000)/n)%(i?60:100)).padStart(2,'0')).join(':');
 function init(){
  const now=Date.now(),starts={...records.lifeStarts},n=owned(records).length;
  let changed=false;
  for(const [need,,id] of sites)if(n>=need&&!Number.isSafeInteger(starts[id])){starts[id]=now;changed=true}
  return !changed||commit({lifeStarts:starts})
 }
 function commit(patch){
  if(mode!=='ready'||runOpen||window.DumiSave?.isBusy()||window.DumiSave?.isRestoring?.())return false;
  const copy={...records,...patch,fieldBag:{...records.fieldBag,...patch.fieldBag},fieldSeen:{...records.fieldSeen,...patch.fieldSeen}};
  if(!DumiRecords.save(gameStorage,copy))return false;
  Object.assign(records,copy);return true
 }
 function status(r,now){
  const count=owned(r).length;
  const rows=sites.map(([need,name,id,m])=>{
   const start=r.lifeStarts?.[id],period=m*minute;
   const locked=count<need,age=locked||!Number.isSafeInteger(start)?0:Math.max(0,now-start);
   const units=Math.floor(Math.min(age,cap)/period);
   return {need,name,id,m,locked,units,full:age>=cap,left:period-age%period,next:age>=cap?now:start+units*period}
  });
  const job=r.lifeTrip,route=routes[job?.route];
  const due=route&&Number.isSafeInteger(job.start)?job.start+route[1]*minute:null;
  return {rows,done:!!due&&now>=due,due,ready:rows.some(s=>s.units>0)||!!due&&now>=due}
 }
 function dispatch(r,ids,index,now,random=Math.random){
  const route=routes[index];
  if(!route||r.lifeTrip||owned(r).length<15||!available(r,ids)||strength(r,ids)<route[2])return null;
  return {lifeTrip:{ids:[...ids],route:index,start:now,great:random()<.2,rare:random()*100<route[5]}}
 }
 function collect(r,now){
  const {rows,done,ready}=status(r,now);if(!ready)return null;
  const patch={lifeStarts:{...r.lifeStarts},fieldBag:{...r.fieldBag},fieldSeen:{...r.fieldSeen}},loot={};
  const give=(id,n)=>loot[id]=(loot[id]||0)+n;
  for(const row of rows)if(row.units){give(row.id,row.units);patch.lifeStarts[row.id]=row.next}
  if(done){
   const job=r.lifeTrip,[,,,id,n]=routes[job.route];
   give(id,n*(job.great?2:1));if(job.rare)give('def3',1);
   patch.lifeLast={ids:job.ids,route:job.route};patch.lifeTrip=null
  }
  const notes=[];
  for(const [id,n] of Object.entries(loot)){
   if(['growthFruit','soulPieces','spiritDust'].includes(id))patch[id]=(Number(r[id])||0)+n;
   else DumiRecords.addItem(patch,id,n);
   notes.push(labels[id]+' ×'+n)
  }
  if(patch.spiritDust>=10){
   const n=Math.floor(patch.spiritDust/10);patch.spiritDust%=10;
   DumiRecords.addItem(patch,'flame',n);notes.push('화염의 정령 ×'+n+' 합성')
  }
  return {patch,text:(done?(r.lifeTrip.great?'탐험 대성공! ':'탐험 성공! ')+(r.lifeTrip.rare?'희귀 보상! ':''):'')+notes.join(' · ')}
 }
 function bind(map){
  const anchor=document.getElementById('lobbyWorld');
  const b=map.querySelector('#lifeOpen');
  b.onclick=()=>open(false);
  const tick=()=>{
   if(!anchor?.isConnected){document.getElementById('lifePanel')?.close();map.close();return}
   const text=status(records,Date.now()).ready?'보상 받기':'생활 · 탐험';
   if(b.textContent!==text)b.textContent=text
  };
  tick();const timer=setInterval(tick,1000);map.addEventListener('close',()=>clearInterval(timer),{once:true})
 }
 function open(travel){
  if(document.getElementById('lifePanel')||mode!=='ready')return;
  const anchor=document.getElementById('lobbyWorld');
  const d=document.createElement('dialog');d.id='lifePanel';d.setAttribute('aria-label','생활 및 탐험');
  document.body.append(d);
  const q=s=>d.querySelector(s),list=owned(records).sort((a,b)=>power(records,b)-power(records,a));
  const prev=records.lifeTrip||records.lifeLast;
  let index=routes[prev?.route]?prev.route:0;
  let ids=Array.isArray(prev?.ids)&&available(records,prev.ids)?[...prev.ids]:list.slice(0,3).map(c=>c.id);
  let note=init()?'':'저장 준비 중이에요. 잠시 후 다시 열어 주세요.';
  function draw(){
   const job=records.lifeTrip;
   d.innerHTML='<header><b>마을 생활</b><button data-close aria-label="닫기">×</button></header><nav><button data-tab="0" aria-pressed="'+!travel+'">시설 생산</button><button data-tab="1" aria-pressed="'+travel+'">탐험대</button></nav><main></main><footer><div role="status"></div><button data-claim>보상 일괄 수령</button></footer>';
   q('[role=status]').textContent=note;
   if(!travel){
    q('main').innerHTML='<p>오프라인에서도 최대 8시간까지 생산해요.</p>'+sites.map(([need,name,id,m],i)=>'<article><div><b>'+name+'</b><small>'+labels[id]+' · '+duration(m)+'마다 1개</small></div><span data-row="'+i+'"></span></article>').join('')+'<p>정령 조각 '+(records.spiritDust||0)+' / 10 · 10개마다 화염의 정령 1개로 자동 합성</p>';
   }else if(list.length<15)q('main').innerHTML='<h3>탐험대 건설 중</h3><p>듀미 '+(15-list.length)+'종을 더 모으면 세 마리를 파견할 수 있어요.</p>';
   else{
    const [name,m,req,id,n,chance]=routes[index];
    const team=ids.map(k=>DumiCollection.byId(k));
    q('main').innerHTML=(job?'<h3>'+name+' · <span data-clock></span></h3>':'<div class="life-routes">'+routes.map(([title,min,hp],i)=>'<button data-route="'+i+'" aria-pressed="'+(i===index)+'">'+title+'<small>'+duration(min)+' · 체력 '+hp+'</small></button>').join('')+'</div>')+
    '<p>'+labels[id]+' ×'+n+' · 대성공 20%로 2배 · 희귀 청옥석 '+chance+'%</p>'+
    '<div class="life-team">'+team.map((c,i)=>'<label><img src="'+src(c.stage,1,false,c.color)+'" alt="">'+(job?'<b>'+c.name+'</b>':'<select aria-label="대원 '+(i+1)+'">'+list.map(o=>'<option value="'+o.id+'" '+(o.id===c.id?'selected':'')+'>'+o.name+' ×'+records.owned[o.id]+'</option>').join('')+'</select>')+'<small>체력 '+power(records,c)+'</small></label>').join('')+'</div>'+
    (job?'<p>탐험 중인 듀미도 전투에 참여할 수 있어요.</p>':'<p>합산 체력 '+strength(records,ids)+' / '+req+' · 같은 종류도 보유한 수만큼 선택할 수 있어요.</p><button data-send></button>');
    if(!job){
     const send=q('[data-send]'),valid=available(records,ids);
     send.disabled=!valid||strength(records,ids)<req;
     send.textContent=!valid?'같은 듀미의 보유 수량이 부족해요':send.disabled?'체력이 부족해요':(prev&&index===prev.route&&ids.join()===prev.ids.join()?'다시 파견':'파견하기')+' · '+duration(m);
    }
   }
   tick()
  }
  function tick(){
   const now=Date.now(),state=status(records,now);
   state.rows.forEach((s,i)=>{
    const el=q('[data-row="'+i+'"]');if(el)el.textContent=s.locked?s.need+'종 필요':'×'+s.units+' · '+(s.full?'가득 참':clock(s.left))
   });
   if(q('[data-clock]'))q('[data-clock]').textContent=state.done?'탐험 완료':clock(state.due-now);
   q('[data-claim]').disabled=!state.ready
  }
  d.onchange=()=>{ids=Array.from(d.querySelectorAll('select'),e=>e.value);draw()};
  d.onclick=e=>{
   if(!anchor?.isConnected)return d.close();
   const b=e.target.closest('button');if(!b||b.disabled)return;
   if(b.hasAttribute('data-close'))return d.close();
   if(b.dataset.tab!==undefined)travel=b.dataset.tab==='1';
   else if(b.dataset.route!==undefined)index=+b.dataset.route;
   else if(b.hasAttribute('data-send')){
    const patch=dispatch(records,ids,index,Date.now());
    note=patch&&commit(patch)?'탐험을 시작했어요.':'파견하지 못했어요. 다시 시도해 주세요.'
   }else if(b.hasAttribute('data-claim')){
    const payout=collect(records,Date.now());
    if(!payout)return tick();
    note=commit(payout.patch)?payout.text:'저장하지 못했어요. 다시 수령해 주세요.'
   }
   draw()
  };
  draw();d.showModal();
  const timer=setInterval(tick,1000);d.onclose=()=>{clearInterval(timer);d.remove()}
 }
 return {init,bind,open,status,dispatch,collect}
})();
