// Slots are validated against live ownership both at edit time and on dungeon entry.
const DumiSquad=(()=>{
 const elements={6:'얼음',7:'물',8:'불',9:'바람',10:'빛',11:'독',12:'얼음',13:'빛',14:'어둠',15:'어둠',16:'불',17:'대지',18:'얼음',19:'바람',20:'번개',abyss:'물',machine:'번개',giant:'대지',liquid:'독'};
 const pairs=[
  ['불','얼음','열충격','빙결된 적을 공격하면 주변에 폭발 피해'],
  ['물','번개','감전','연쇄 공격 대상 2마리 추가'],
  ['바람','불','화염 폭풍','불 속성 기술이 주변에 3초간 화염 피해'],
  ['대지','빛','수호의 축복','12초마다 피격 1회 방어'],
  ['독','어둠','심연의 침식','고유 기술에 3초간 추가 독 피해']
 ];
 const element=id=>elements[id];
 const pair=ids=>pairs.find(([a,b])=>ids.some(i=>element(i)===a)&&ids.some(i=>element(i)===b));
 const owned=(r,id)=>!!DumiGuardians.info(r,id)?.hatched;
 const slots=r=>[r.guardianId,r.guardianSecond].map(String).filter((id,i,ids)=>owned(r,id)&&ids.indexOf(id)===i);
 function options(r){
  const bag=o=>r.fieldBag?.[o.id]>0;
  const pets=Object.keys(elements).map(id=>DumiGuardians.info(r,id)).filter(g=>g.hatched);
  const mounts=[['whale','듀웨일'],['dragon','듀베일'],['theDragon','더듀베일']].filter(([id])=>r[id+'Owned']>0||r[id+'Trials']>0).map(([id,name])=>({id,name}));
  const gear=slot=>DumiMarket.gear.filter(g=>g.slot===slot&&r.gearOwned?.[g.id]===true);
  return {main:[DumiCollection.byId('starter'),...DumiCollection.all.filter(o=>r.owned[o.id])],first:pets,second:pets,mount:mounts,spirit:DumiRecords.companions.filter(bag),gem:DumiRecords.gems.filter(bag),attack:gear('attack'),defense:gear('defense')}
 }
 function validate(obj,opt){
  const plan={};
  for(const key of Object.keys(opt)){
   const match=opt[key].find(o=>o.id===obj?.[key]);
   plan[key]=match?.id||(['main','mount'].includes(key)?opt[key][0]?.id:'')||''
  }
  if(plan.first===plan.second)plan.second='';
  if(!plan.first){plan.first=plan.second;plan.second=''}
  return plan
 }
 function current(r,opt=options(r)){
  const [first,second]=slots(r);
  return validate({main:r.selected,first,second,mount:DumiRecords.duvkSpecies(r),spirit:r.squadSpirit,gem:r.squadGem,attack:r.gearSlots?.attack,defense:r.gearSlots?.defense},opt)
 }
 function support(plan){
  const gem=DumiRecords.gems.find(g=>g.id===plan.gem);
  const spirit=DumiRecords.companions.find(o=>o.id===plan.spirit);
  const power=gem?.id.startsWith('atk')?Number(gem.id.slice(-1)):0;
  const heal=gem?.id.startsWith('def')?Number(gem.id.slice(-1)):0;
  const speed=spirit?.id==='cosmos'||spirit?.id==='shadow'||spirit?.id==='aurora';
  const regen=['sun','pearl','ocean'].includes(spirit?.id);
  return {power:power+(spirit&&!regen&&!speed?2:0),heal:heal+(regen?2:0),period:speed?4.5:5}
 }
 function recommend(opt,p){
  const sorted=opt.first.slice().sort((a,b)=>b.rank-a.rank||b.power-a.power);
  let score=-1;
  for(const a of sorted)for(const b of sorted.length>1?sorted:[null]){
   if(a===b)continue;
   const value=a.rank+(b?.rank||0)+(pair([a.id,b?.id])?8:0);
   if(value>score){score=value;p.first=a.id;p.second=b?.id||''}
  }
  for(const k of ['attack','defense'])p[k]=opt[k].slice().sort((a,b)=>DumiMarket.stat(b)-DumiMarket.stat(a))[0]?.id||'';
  p.gem=opt.gem.slice().sort((a,b)=>+b.id.slice(-1)-a.id.slice(-1))[0]?.id||'';
  p.spirit=p.spirit||opt.spirit[0]?.id||'';
  return p
 }
 function save(changes){
  if(runOpen||window.DumiSave?.isBusy())return false;
  const copy={...records,...changes};
  if(!DumiRecords.save(gameStorage,copy))return false;
  Object.assign(records,copy);return true
 }
 function open(){
  if(document.querySelector('#squadEditor[open]')||runOpen||!['ready','records','cleared'].includes(mode))return;
  const dialog=document.createElement('dialog');dialog.id='squadEditor';dialog.setAttribute('aria-label','전투 편성');
  document.body.append(dialog);
  let draft=current(records),slot=0;
  const titles={main:'메인 듀미',first:'수호자 1',second:'수호자 2',mount:'듀브크',spirit:'정령',gem:'원석',attack:'목걸이',defense:'투구'};
  const preset=()=>records.squadPresets?.[slot];
  function draw(message=''){
   const opt=options(records);draft=validate(draft,opt);
   const p=pair([draft.first,draft.second]),fx=support(draft);
   const c=DumiCollection.byId(draft.main);
   const portrait=(key)=>{
    const g=opt[key].find(v=>v.id===draft[key]);
    if(!g)return '<div><strong>＋</strong><small>수호자 미편성</small></div>';
    return '<div><img src="'+(g.art||'assets/crystal.webp')+'" alt=""><b>'+g.name+'</b><small>'+element(g.id)+' · Lv.'+g.level+' '+(g.level<10?'기본 공격':g.skill)+'</small></div>'
   };
   const row=k=>'<label>'+titles[k]+'<select data-key="'+k+'" '+(!opt[k].length?'disabled':'')+'>'+(!opt[k].length?'<option>미보유</option>':!['main','mount'].includes(k)?'<option value="">미편성</option>':'')+opt[k].map(o=>'<option value="'+o.id+'" '+(draft[k]===o.id?'selected':'')+'>'+o.name+(o.rank?' · '+element(o.id):o.slot?' +'+DumiMarket.stat(o):'')+'</option>').join('')+'</select></label>';
   dialog.innerHTML='<header><b>전투 편성</b><button data-act="recommend">추천 편성</button><button data-act="close" aria-label="닫기">×</button></header>'+
   '<section class="lineup">'+portrait('first')+'<div><img src="'+src(c.stage,1,false,c.color)+'" alt=""><b>'+c.name+'</b><small>메인 듀미</small></div>'+portrait('second')+'</section>'+
   '<aside>'+(p?'<b>'+p[2]+'</b>　'+p[3]:opt.first.length<2?'보스 도감에서 수호자 알을 부화시켜 주세요.':'아래 속성 조합에서 어울리는 두 마리를 찾아보세요.')+'</aside>'+
   '<section class="squad-fields">'+['first','second','main','mount','spirit','gem','attack','defense'].map(row).join('')+'</section>'+
   '<p>수호자 기술 간격 '+fx.period+'초 · 피해 +'+fx.power+' · 회복 +'+fx.heal+'<br>원석과 정령은 보유 중에만 수호자를 지원해요. 듀브크는 직접 소환해요.</p>'+
   '<details><summary>속성 조합 5종 · 각성 조건</summary>'+pairs.map(([a,b,name,desc])=>'<p><b>'+a+' + '+b+' · '+name+'</b><br>'+desc+'</p>').join('')+'<p>Lv.10 이상이며 7회 격파한 수호자는 세 번째 고유 기술마다 각성해 피해가 두 배가 돼요.</p></details>'+
   '<nav>'+[0,1,2].map(i=>'<button data-slot="'+i+'" aria-pressed="'+(slot===i)+'">편성 '+(i+1)+(records.squadPresets?.[i]?' ✓':'')+'</button>').join('')+'</nav>'+
   '<footer><button data-act="save">'+(preset()?'덮어쓰기':'저장')+'</button><button data-act="load" '+(preset()?'':'disabled')+'>불러오기</button><button data-act="apply">적용하기</button></footer><output role="status">'+message+'</output>';
  }
  dialog.onchange=e=>{
   const key=e.target.dataset.key;if(!key)return;
   if(['first','second'].includes(key)){
    const other=key==='first'?'second':'first';
    if(e.target.value&&draft[other]===e.target.value)draft[other]=draft[key]
   }
   draft[key]=e.target.value;draw()
  };
  dialog.onclick=e=>{
   const {act,slot:index}=e.target.dataset;
   if(index!=null){slot=+index;draw('편성 '+(slot+1)+' 선택');return}
   if(act==='close')return dialog.close();
   const opt=options(records);
   if(act==='recommend'){draft=recommend(opt,draft);draw('속성 조합과 장비 능력치 우선 · 적용 전');return}
   if(act==='load'&&preset()){draft=validate(preset(),opt);draw('보유 중인 항목을 불러왔어요. 적용하기를 눌러 주세요.');return}
   if(act==='save'){
    const list=[0,1,2].map(i=>records.squadPresets?.[i]||null);list[slot]=validate(draft,opt);
    draw(save({squadPresets:list})?'편성 '+(slot+1)+' 저장 완료':'저장할 수 없어요. 잠시 후 다시 시도하세요.');return
   }
   if(act==='apply'){
    const v=validate(draft,opt);
    if(!save({selected:v.main,guardianId:v.first||null,guardianSecond:v.second||null,squadGem:v.gem,squadSpirit:v.spirit,equippedDuvk:v.mount,gearSlots:{...records.gearSlots,attack:v.attack,defense:v.defense}}))return draw('저장할 수 없어요. 잠시 후 다시 시도하세요.');
    window.DumiAudio?.play('gift-pick');dialog.close();
    if(mode==='records')renderBossBook();else if(mode==='ready')show('ready');else show('cleared')
   }
  };
  dialog.onkeydown=e=>e.stopPropagation();dialog.onclose=()=>dialog.remove();draw();dialog.showModal()
 }
 return {open,pair,element,slots,current,support}
})();
