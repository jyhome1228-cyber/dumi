// Collection milestones are derived from the current account, including legacy saves.
const DumiTown=(()=>{
 const places=[
  [1,'오두막','듀미 도감','dialogCollection'],
  [3,'열매 농장','열매 먹이기','feed'],
  [5,'부화장','알 부화하기','egg'],
  [8,'원석 광산','원석 거래','openMarket'],
  [10,'대장간','장비 관리','openGear'],
  [15,'탐험대','전투 편성','squadOpen'],
  [20,'정령의 샘','아이템 보기','openItems'],
  [25,'듀브크 둥지','듀브크 소환','dialogWhale'],
  [30,'수호자의 신전','수호자 육성','boss'],
  [40,'세계수','듀미 강화','enhanceOpen'],
  [46,'전설의 숲','모험 기록실','dialogRecords']
 ];
 function progress(r){
  const owned=DumiCollection.all.filter(c=>r.owned?.[c.id]>0);
  const level=places.filter(([n])=>n<=owned.length).length;
  return {owned,level,label:level===places.length?'MAX':'Lv.'+level,next:places[level]}
 }
 function sky(date=new Date()){
  const hour=date.getHours(),season=['겨울','봄','여름','가을'][Math.floor((date.getMonth()+1)%12/3)];
  return [season,hour<6||hour>=19?'밤':hour>=17?'노을':'낮']
 }
 function icon(i){
  if(!i)return '<img src="assets/house.png" alt="">';
  const hut='<path fill="#eed395" d="M19 46h62v31H19z"/><path fill="#a86c44" d="M55 44h26v33H55z"/><path fill="#613c30" d="M29 77V63a9 9 0 0118 0v14"/><path fill="#ffed84" d="M62 55h12v11H62z"/><path fill="currentColor" d="M6 49L37 16l26 4 31 29-39 4-18-22-17 22Z"/><path fill="#fff8b4" opacity=".45" d="M6 49L37 16l26 4-24 1Z"/>';
  const gem='<path fill="#58e9df" d="M50 8L69 34 50 66 31 34Z"/><path fill="#edffef" d="M50 8v29l-19-3Z"/><path fill="#2476ab" d="M69 34L50 66V37Z"/>';
  const tree='<path fill="#8f5439" d="M31 80q20-13 4-48h27q-12 37 8 48z"/><path fill="currentColor" d="M48 6Q76 4 77 28C108 44 80 70 51 53 15 73-4 36 23 26Q25 5 48 6"/><path fill="#fff68b" opacity=".56" d="M17 37Q22 6 55 6L38 19 29 31Z"/>';
  const art=[
   '',tree+'<g fill="#ff6648"><circle cx="35" cy="35" r="8"/><circle cx="60" cy="22" r="7"/><circle cx="70" cy="44" r="7"/></g>',
   '<ellipse cx="50" cy="43" rx="26" ry="34" fill="#fff2bd"/><path fill="#84c99c" d="M24 46l14-10 13 10 12-10 13 10-6 12-19 6-23-4Z"/><path fill="#bd733b" d="M9 50Q50 72 91 50L76 77H25Z"/>',
   '<path fill="#566579" d="M6 76l18-43 44-11 27 54Z"/>'+gem,
   '<path fill="#8a5340" d="M63 10h15v36H63z"/>'+hut,
   '<path fill="#ffe19d" d="M4 76L49 21 96 76Z"/><path fill="#985241" d="M49 21L67 76H35Z"/><path fill="#eb6244" d="M47 27V2l34 7-30 8v10Z"/>',
   '<ellipse cx="50" cy="67" rx="44" ry="15" fill="#96aeba"/><ellipse cx="50" cy="63" rx="40" ry="12" fill="#68f8ff"/>'+gem,
   '<path fill="#efd692" d="M8 52Q15 5 50 37Q87 6 93 52L64 42 50 72 35 43Z"/><path fill="#985741" d="M6 47Q49 76 94 47L75 77H27Z"/>'+gem,
   '<path fill="#ffe7aa" d="M7 77h86v-9H80V33h12L50 6 7 33H20V68H7ZM31 33H69V68H31Z" fill-rule="evenodd"/>'+gem,tree+gem,tree+'<path fill="#fff49d" d="M50 4l6 19 18 5-18 5-6 19-6-19-18-5 18-5Z"/>'
  ];
  return '<svg viewBox="0 0 100 90" aria-hidden="true" style="color:'+(['',' #89ce53','','','#dd6440','','','','','#36bf86','#e4b647'][i]||'#80d090')+'"><ellipse cx="50" cy="75" rx="45" ry="11" fill="#365e38"/><ellipse cx="50" cy="71" rx="44" ry="10" fill="#b9de72"/>'+art[i]+'</svg>'
 }
 function mount(world,images,party){
  function startProduction(){
   if(world.isConnected&&mode==='ready'&&!DumiLife.init()&&window.DumiSave?.isBusy())setTimeout(startProduction,1000)
  }
  startProduction();
  const [season,light]=sky();
  world.dataset.season=season;world.dataset.light=light;
  const image=party.image;
  const ids=new Set([...DumiSquad.slots(records),...Array.from({length:15},(_,i)=>String(6+i)),'abyss','machine','liquid','giant']);
  const companions=[...ids].map(id=>DumiGuardians.info(records,id)).filter(g=>g?.hatched);
  party.friends.push(...companions.map(g=>({id:'guardian-'+g.id,guardianArt:g.art,guardian:g})));
  party.image=(c,i)=>c.guardianArt||image(c,i);
  const old=world.querySelector('.lobby-location-name');if(!old)return;
  const b=document.createElement('button'),p=progress(records);
  b.id='townOpen';b.type='button';b.textContent='듀미 마을 · '+p.label+'  〉';
  b.setAttribute('aria-label','듀미 마을 재건 '+p.label);old.replaceWith(b);
  b.onclick=()=>open(images);
  DumiHub.mount(world)
 }
 function open(images){
  if(mode!=='ready'||document.getElementById('townMap'))return;
  const {owned,level,label,next}=progress(records),count=owned.length;
  const pets=[...Array.from({length:15},(_,i)=>i+6),'abyss','machine','giant','liquid'].map(id=>DumiGuardians.info(records,id)).filter(g=>g.owned);
  const friends=pets.filter(g=>g.hatched),egg=pets.find(g=>!g.hatched);
  const d=document.createElement('dialog');d.id='townMap';d.setAttribute('aria-label','듀미 마을 재건');
  const scene=sky();
  const walkers=[images[1],...friends.slice(0,2).map(g=>g.art),...owned.slice(0,2).map(c=>src(c.stage,1,false,c.color))];
  d.innerHTML='<header><strong>듀미 마을 <em>'+label+'</em></strong><button id="walletOpen">재화함</button><button id="lifeOpen">생활 · 탐험</button><span>듀미 '+count+' / 46종</span><button aria-label="닫기" data-exit>×</button></header>'+
   '<section data-season="'+scene[0]+'" data-light="'+scene[1]+'"><aside>'+scene.join(' · ')+'</aside>'+
   walkers.map((s,i)=>'<img class="town-walk" src="'+s+'" alt="" style="--i:'+i+'">').join('')+
   '<div class="town-sites">'+places.map(([n,name],i)=>'<button data-site="'+i+'" aria-pressed="false" class="'+(i<level?'built':'planned')+'" style="--delay:'+i*55+'ms">'+icon(i)+'<b>'+name+'</b><small>'+(i<level?'완공':n+'종')+'</small></button>').join('')+'</div></section>'+
   '<div class="town-track"><i style="width:'+(100*count/46)+'%"></i></div><footer><div aria-live="polite"></div><button id="townGo"></button></footer>';
  document.body.append(d);
  function markRewards(){
   const {rows,done}=DumiLife.status(records,Date.now());
   d.querySelectorAll('.built[data-site]').forEach(b=>{
    const i=+b.dataset.site,row=rows.find(r=>r.name===places[i][1]);
    const text=i===5&&done?'귀환 완료':row?.units?'수령 ×'+row.units:'완공';
    b.classList.toggle('hub-produced',text!=='완공');
    const badge=b.querySelector('small');
    if(badge.textContent!==text)badge.textContent=text
   })
  }
  markRewards();
  const badgeTimer=setInterval(markRewards,2000);
  d.addEventListener('close',()=>clearInterval(badgeTimer),{once:true});
  DumiLife.bind(d);d.querySelector('#walletOpen').onclick=openTownWallet;
  const go=d.querySelector('#townGo');
  function select(i){
   d.querySelectorAll('[data-site]').forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)));
   const [n,name,action,dest]=places[i],locked=i>=level;
   const pet=dest==='egg'?egg:dest==='feed'?friends.find(g=>g.level<29):null;
   const detail=locked?'새 듀미 '+(n-count)+'종을 더 모으면 열려요':dest==='egg'?'부화 대기 중인 알 '+(pets.length-friends.length)+'개':dest==='feed'?'성장 열매 '+(records.growthFruit||0)+'개 보유':next?'다음 시설 · '+next[1]+'까지 '+(next[0]-count)+'종':'모든 시설을 완성했어요!';
   d.querySelector('footer div').innerHTML='<b>'+name+'</b><small>'+detail+'</small>';
   const book=['boss','egg','feed'].includes(dest)&&!pet;
   go.textContent=!locked&&dest==="squadOpen"?"파견하기":locked?'듀미 도감':book?'보스 도감':action;
   go.onclick=()=>{
    if(!locked&&dest==="squadOpen")return DumiLife.open(true);
    d.close();
    if(locked)return openRecords('collection');
    if(book)return openRecords('bosses');
    if(pet)return DumiGrowth.open(pet.id);
    document.getElementById(dest)?.click()
   }
  }
  d.onclick=e=>{
   if(e.target.closest('[data-exit]'))return d.close();
   const site=e.target.closest('[data-site]');if(site)select(+site.dataset.site)
  };
  d.onclose=()=>d.remove();
  select(Math.max(0,level-1));d.showModal();d.scrollTop=0
 }
 return {mount,progress,sky}
})();

function openTownWallet(){
 const d=document.createElement('dialog');d.id='townWallet';d.setAttribute('aria-label','마을 재화함');
 document.body.append(d);
 function draw(msg=''){
  const eggs=Object.values(records.guardianGrowth||{}).filter(g=>g?.egg).length;
  const rows=[['BP',records.bp,'장비 구매와 강화'],['생명구슬',records.lifeOrbs,'모험 중 부활'],['수정체',DumiCollection.pendingCrystals(records),'듀미 구출'],['수호자의 알',eggs,'보스 도감에서 무료 부화'],['영혼 조각',records.soulPieces,'수호자 각성'],['성장 열매',records.growthFruit,'수호자 경험치'],['듀브크 소환권',records.whaleTickets,'동반자 소환'],['생명의 가루',records.lifeDust,'5개로 확정 구출']];
  d.innerHTML='<header>마을 재화함<button data-back aria-label="닫기">×</button></header>'+rows.map(([name,n,desc])=>'<article><b>'+name+'</b><small>'+desc+'</small><strong>'+(Number(n)||0).toLocaleString('ko-KR')+'</strong></article>').join('')+
  '<p>다음 수정체 구출 '+DumiCollection.chance(records)+'% · 4회 연속 실패 후 확정 구출</p><p>중복이 나오면 50% 확률로 미보유 일반 듀미로 바뀌어요. 중복 듀미는 탐험대에 함께 보낼 수 있어요.</p><div role="status">'+msg+'</div><button data-dust '+(records.lifeDust>=5?'':'disabled')+'>생명의 가루 5개로 구출 · 미보유 일반 듀미 우선</button>'
 }
 d.onclick=e=>{
  if(e.target.hasAttribute('data-back'))return d.close();
  if(!e.target.hasAttribute('data-dust')||mode!=='ready'||window.DumiSave?.isBusy())return;
  const copy={...records,owned:{...records.owned}},c=DumiCollection.exchangeDust(copy);if(!c)return;
  if(!DumiRecords.save(gameStorage,copy))return draw('저장에 실패했어요. 다시 시도해 주세요.');
  Object.assign(records,copy);d.close();document.getElementById('townMap')?.close();show('ready');
  popup(c.name+' 구출!','#ffe49e');window.DumiAudio?.play('prism-rescue')
 };
 d.onclose=()=>d.remove();draw();d.showModal()
}
