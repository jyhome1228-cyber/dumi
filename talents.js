// Dungeon-only abilities. All timers use active combat seconds.
const DumiTalents=(()=>{
 const pool=[
 ['split','분열','명중한 듐이 주변 적 1마리에게 갈라져요.',1,'M12 21V12L4 4M12 12L20 4M4 10V4H10M14 4H20V10'],
 ['pierce','관통','듐이 적 1마리를 더 관통해요.',0,'M2 12H22L17 7M22 12L17 17M6 5V19M10 5V19'],
 ['blast','폭발','듐 명중 시 근처 적에게 공격력의 60% 피해',1,'M3 4L10 7L14 1L16 8L23 9L18 14L21 21L13 18L8 23L7 16L1 14L6 10Z'],
 ['arc','연쇄 번개','듐 명중 시 주변 두 적에게 각각 80% 피해',2,'M14 2L4 14H11L9 22L20 9H13Z'],
 ['drain','흡혈','적을 처치할 때마다 체력 1 회복',1,'M12 2Q-4 21 12 22Q28 21 12 2M8 14Q8 18 12 18'],
 ['save','불굴','치명상을 한 번 견디고 체력 25% 회복',2,'M12 21L3 11Q0 1 12 6Q23 1 21 11ZM8 12H16M12 8V16'],
 ['guard','보호막','피해 1회 방어 · 12초마다 충전',1,'M12 2L21 6Q21 18 12 22Q3 18 3 6ZM8 11L11 14L16 9'],
 ['regen','재생','5초마다 체력 5 회복',0,'M12 4V20M4 12H20M4 7V4H7M17 20H20V17'],
 ['speed','이동 가속','이동 속도 15% 증가',0,'M4 5L11 12L4 19M12 5L19 12L12 19'],
 ['rush','돌격 강화','돌격 거리 25% 증가 · 대기 시간 25% 감소',0,'M1 8H11M5 12H19M1 16H11M15 6L22 12L15 18'],
 ['quake','거대 내려찍기','땅울림과 내려찍기 범위 30% 증가',0,'M12 2V15L6 9M12 15L18 9M2 15L6 20H18L22 15'],
 ['echo','분신','듐 공격마다 가장 가까운 적에게 1발 추가',2,'M3 3H15V15H3ZM9 15V21H21V9H15'],
 ['fever','피버 강화','피버 타임이 5초 더 지속돼요.',1,'M11 2Q21 9 20 15Q19 22 12 22Q2 21 4 9L9 12Z'],
 ['slow','시간 왜곡','일반 적의 이동과 적 탄속 15% 감소',1,'M4 3H20L7 21H17L4 3M4 21H20'],
 ['ally','수호자 강화','수호자가 2초마다 가장 가까운 적에게 듐 1발 발사',1,'M12 2L15 9L22 10L17 15L18 22L12 18L6 22L7 15L2 10L9 9Z'],
 ['cool','재사용 시간 감소','돌격과 지상 땅울림 대기 시간 15% 감소',0,'M3 9A9 9 0 1 1 3 15M3 3V9H9M12 7V12L16 14']
 ];
 let active=false,rank={},next,auto,shield,charge,regen,ally,saves,dialog,previous;
 const read=(key,fallback)=>{try{return localStorage.getItem('dumi.'+key)??fallback}catch{return fallback}};
 const count=id=>active?(rank[id]||0):0;
 const sound=id=>window.DumiAudio?.play(id);
 function init(){
  dialog=document.getElementById('talentPick');
  dialog.oncancel=e=>e.preventDefault();
  dialog.onkeydown=e=>{e.stopPropagation();if(!e.repeat&&/^[123]$/.test(e.key))dialog.querySelectorAll('button')[+e.key-1]?.click()};
  for(const key of ['autoPick','impactScale']){
   const input=document.getElementById(key),val=read(key,key==='autoPick'?'0':'1');
   if(input.type==='checkbox')input.checked=val==='1';else input.value=val;
   input.onchange=()=>{
    const value=input.type==='checkbox'?Number(input.checked):input.value;
    try{localStorage.setItem('dumi.'+key,String(value))}catch{}
    auto=document.getElementById('autoPick').checked
   }
  }
 }
 function reset(enabled=false){
  active=enabled;rank={};next=3;shield=saves=0;charge=regen=ally=Infinity;
  auto=document.getElementById('autoPick').checked;
  if(dialog.open)dialog.close();
  game.classList.remove('talent-paused')
 }
 function choose(card){
  const [id,name]=card;
  rank[id]=count(id)+1;next+=3;
  if(id==='guard'){shield++;charge=Math.min(charge,elapsed+12)}
  if(id==='save')saves++;
  if(id==='regen')regen=Math.min(regen,elapsed+5);
  if(id==='ally')ally=Math.min(ally,elapsed+.25);
  if(dialog.open){
   dialog.close();game.classList.remove('talent-paused');clearInput();mode='running';last=performance.now();
   immuneUntil=Math.max(immuneUntil,elapsed+.35)
  }
  sound('gift-pick');popup(name+' +'+count(id),'#ffe39b')
 }
 function offer(){
  if(!active||next>9||state.level<next||state.hp<=0)return false;
  const deck=pool.slice(),cards=[];
  while(cards.length<3)cards.push(deck.splice(Math.floor(Math.random()*deck.length),1)[0]);
  const best=cards.reduce((a,b)=>a[3]>=b[3]?a:b);
  if(auto){choose(best);return true}
  clearInput();mode='talent';game.classList.add('talent-paused');
  dialog.innerHTML='<small>Lv.'+next+'　·　'+next/3+' / 3</small><h2>이번 모험의 능력을 골라 주세요</h2><section>'+cards.map(([id,name,desc,r,path])=>
   '<button data-tier="'+r+'"><small>'+['일반','희귀','전설'][r]+'</small><svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+path+'"/></svg><b>'+name+(count(id)?' +'+(count(id)+1):'')+'</b><span>'+desc+'</span></button>').join('')+'</section><button class="pick-auto">이번 판 자동 선택 · 높은 등급 우선</button>';
  dialog.querySelectorAll('button').forEach((btn,i)=>btn.onclick=()=>{
   if(!dialog.open||mode!=='talent')return;
   if(i===3)auto=true;
   choose(cards[i]||best)
  });
  dialog.showModal();return true
 }
 function tick(fire){
  if(!active)return;
  if(elapsed>=charge){shield=count('guard');charge=elapsed+12;popup('보호막 충전','#99efff')}
  if(elapsed>=regen){regen=elapsed+5;healHP(state,5*count('regen'))}
  if(elapsed>=ally){ally=elapsed+2;fire(count('ally'))}
 }
 function block(){
  if(!active||!shield)return false;
  shield--;immuneUntil=elapsed+.7;popup('보호막 방어','#99efff');sound('gift-block');return true
 }
 function rescue(){
  if(!active||state.hp>0||!saves)return;
  saves--;state.hp=Math.ceil(stateHpCap(state)*.25);immuneUntil=elapsed+1.5;popup('불굴 발동','#ffedac');sound('gift-block')
 }
 function stagger(b,say){
  if(!active||b.hp<=0||elapsed<b.weakUntil||(b.breaks||0)>=2)return;
  if(b.hp>b.maxHp*(b.breaks ? .4 : .75))return;
  b.breaks=(b.breaks||0)+1;b.weakUntil=elapsed+3;
  b.stunnedUntil=Math.max(b.stunnedUntil||0,elapsed+.65);
  b.companionStunUntil=Math.max(b.companionStunUntil||0,elapsed+.65);
  say('무력화! 3초간 피해 +30%');sound('gift-break')
 }
 function replay(){
  if(!active)return false;
  const same=previous===state.mapStage;previous=state.mapStage;return same
 }
 init();
 return {stagger,reset,offer,tick,block,rescue,count,replay,get active(){return active},get shake(){return active?Number(document.getElementById('impactScale').value):1}}
})();
