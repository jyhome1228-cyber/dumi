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
 const available=(r,ids)=>ids.length===1&&ids[0]==='starter';
 const strength=r=>240+15*DumiRecords.enhancement(r,'starter')+Math.max(0,DumiCollection.growth(r)-15)*5;



 const duration=m=>m<60?m+'분':m/60+'시간';
 const clock=ms=>[3600,60,1].map((n,i)=>String(Math.floor(Math.ceil(Math.max(0,ms)/1000)/n)%(i?60:100)).padStart(2,'0')).join(':');
 function init(){
  const now=Date.now(),starts={...records.lifeStarts},n=DumiCollection.growth(records);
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
  const count=DumiCollection.growth(r);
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
  if(!route||r.lifeTrip||DumiCollection.growth(r)<15||!available(r,ids)||strength(r,ids)<route[2])return null;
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
   const text=status(records,Date.now()).ready?'미션 · 보상 받기':'미션';
   if(b.textContent!==text)b.textContent=text
  };
  tick();const timer=setInterval(tick,1000);map.addEventListener('close',()=>clearInterval(timer),{once:true})
 }
 function open(travel){
  if(document.getElementById('lifePanel')||mode!=='ready')return;
  const anchor=document.getElementById('lobbyWorld');
  const d=document.createElement('dialog');d.id='lifePanel';d.setAttribute('aria-label','미션');
  document.body.append(d);
  const q=s=>d.querySelector(s);
  const prev=records.lifeTrip||records.lifeLast;
  let index=routes[prev?.route]?prev.route:0;
  const ids=['starter'];
  let note=init()?'':'저장 준비 중이에요. 잠시 후 다시 열어 주세요.';
  function draw(){
   const job=records.lifeTrip;
   d.innerHTML='<header><b>미션</b><button data-close aria-label="닫기">×</button></header><nav><button data-tab="0" aria-pressed="'+!travel+'">시설 생산</button><button data-tab="1" aria-pressed="'+travel+'">탐험대</button></nav><main></main><footer><div role="status"></div><button data-claim>보상 일괄 수령</button></footer>';
   q('[role=status]').textContent=note;
   if(!travel){
    q('main').innerHTML='<p>오프라인에서도 최대 8시간까지 생산해요.</p>'+sites.map(([need,name,id,m],i)=>'<article><div><b>'+name+'</b><small>'+labels[id]+' · '+duration(m)+'마다 1개</small></div><span data-row="'+i+'"></span></article>').join('')+'<p>정령 조각 '+(records.spiritDust||0)+' / 10 · 10개마다 화염의 정령 1개로 자동 합성</p>';
   }else if(DumiCollection.growth(records)<15&&!job)q('main').innerHTML='<h3>탐험 준비 중</h3><p>모험을 '+(15-DumiCollection.growth(records))+'회 더 클리어하세요.</p>';
   else{
    const [name,m,req,id,n,chance]=routes[index];

    q('main').innerHTML=(job?'<h3>'+name+' · <span data-clock></span></h3>':'<div class="life-routes">'+routes.map(([title,min,hp],i)=>'<button data-route="'+i+'" aria-pressed="'+(i===index)+'">'+title+'<small>'+duration(min)+' · 탐험력 '+hp+'</small></button>').join('')+'</div>')+
    '<p>'+labels[id]+' ×'+n+' · 대성공 20%로 2배 · 희귀 청옥석 '+chance+'%</p>'+
    '<p>듀미 탐험력 '+strength(records)+' / '+req+' · 강화당 +15, 모험 성장 15 이후 단계당 +5</p>'+
    (job?'<p>탐험 중에도 전투에 참여할 수 있어요.</p>':'<button data-send></button>');
    if(!job){
     const send=q('[data-send]'),valid=available(records,ids);
     send.disabled=!valid||strength(records,ids)<req;
     send.textContent=!valid?'듀미를 확인하세요':send.disabled?'탐험력이 부족해요':(prev&&index===prev.route&&ids.join()===prev.ids.join()?'다시 파견':'파견하기')+' · '+duration(m);
    }
   }
   tick()
  }
  function tick(){
   const now=Date.now(),state=status(records,now);
   state.rows.forEach((s,i)=>{
    const el=q('[data-row="'+i+'"]');if(el)el.textContent=s.locked?s.need+'회 필요':'×'+s.units+' · '+(s.full?'가득 참':clock(s.left))
   });
   if(q('[data-clock]'))q('[data-clock]').textContent=state.done?'탐험 완료':clock(state.due-now);
   q('[data-claim]').disabled=!state.ready
  }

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
