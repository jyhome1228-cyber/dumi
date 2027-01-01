const duvkColors=[['숲의 민트',0,100,100,'#69b78a'],['에메랄드',12,145,88,'#158b66'],['올리브',-42,110,100,'#8fa849'],['레몬',-70,150,125,'#d6ca53'],['황금',-85,155,110,'#daa34c'],['호박',-103,155,100,'#db843f'],['진홍',-145,145,95,'#c94f55'],['장미',-175,130,120,'#df83aa'],['라벤더',175,100,125,'#af92de'],['자수정',140,145,92,'#8353d2'],['남색',105,150,85,'#4c59b8'],['사파이어',75,155,95,'#347fd1'],['하늘',55,115,128,'#79c5e8'],['아쿠아',36,140,116,'#50c9cc'],['청록',24,135,81,'#268a91'],['은빛',0,12,126,'#b8c6cd'],['백옥',0,32,160,'#edf6eb'],['흑요석',0,22,45,'#475159'],['모카',-95,68,73,'#956f55'],['복숭아',-115,100,145,'#efb3a0']];
let batchRewards=[];
let duvkTab="summon",duvkInspect="whale",duvkPaintNotice="",duvkManagementNotice="",duvkPending=null,whaleRideSpecies="whale";
let theDragonBreathUntil=0,whaleUntil=0,whaleAt=0,whaleNext=0,whaleTrialRun=false,whaleReturn="ready",whalePrize=null,whaleBusy=false;
let giftBusy=false,giftReturn="ready",giftNotice="",whaleOddsOpen=false;
const gameStorage=window.DumiSave||localStorage;
const {types,names,stage,requirement,effect,pick,enemyCollision,CLEAR_LEVEL,WORLD,HOUSE,canClear,MAX_HP,HIT_COOLDOWN,patrolDirection,enemyLimit,enemyDelay,maxHP,stateHpCap:normalStateHpCap,reviveHP,healHP,maps,mapConfig:baseMapConfig}=DumiRules,$=id=>document.getElementById(id);
const stateHpCap=s=>normalStateHpCap(s);
const game=$('game'),player=$('player'),sprite=$('sprite'),held=new Set,cache=[],cacheKeys=new Set;
let stickGestureY=0;
let touchDevice=false,ipadControls=false,mobileDoubleAt=null,stickPointer=null,mobileStickX=0,mobileStickY=0,mobileAttackPointer=null,touchPortrait=null;
function mobilePortrait(){return !!window.matchMedia?.('(orientation: portrait)').matches}
// Measure the visible top-level viewport after Safari leaves the battle iframe.
let lobbyViewportTimers=[];
function syncLobbyViewport(resetScroll=false){
 if(!touchDevice||mode==='forest-run'||!game.classList.contains('map-lobby-context')||$('overlay').classList.contains('hidden'))return;
 const viewport=window.visualViewport;
 if(viewport&&Math.abs((viewport.scale||1)-1)>.03)return;
 const height=Math.round(viewport?.height||window.innerHeight||document.documentElement.clientHeight);
 const header=document.querySelector('body > header');
 if(!header||!(height>0))return;
 const top=Math.ceil(header.getBoundingClientRect().height);
 if(height<=top)return;
 document.body.style.setProperty('--dumi-visible-height',height+'px');
 document.body.style.setProperty('--dumi-lobby-head',top+'px');
 if(resetScroll&&(window.scrollX||window.scrollY))window.scrollTo(0,0);
}
function refreshLobbyViewport(){
 if(!touchDevice)return;
 lobbyViewportTimers.forEach(clearTimeout);lobbyViewportTimers=[];
 syncLobbyViewport(true);
 requestAnimationFrame(()=>syncLobbyViewport(true));
 // Safari's address bar and history restoration can settle later.
 for(const delay of [100,350,750])lobbyViewportTimers.push(setTimeout(()=>syncLobbyViewport(true),delay));
}
function syncBattleReadout(running){
 const hud=game.querySelector('.hud'),dock=$('controlDock');
 if(!hud||!dock)return;
 let row=$('battleReadout');
 if(!row){
  row=document.createElement('div');row.id='battleReadout';dock.before(row);
  const goal=document.createElement('div');goal.id='battleGoal';goal.hidden=true;game.append(goal)
 }
 if(running&&hud.querySelector('.status'))row.append(hud.querySelector('.status'));
 if(!running&&row.firstElementChild)hud.prepend(row.firstElementChild);
 if(!running)$('battleGoal').hidden=true
}
function syncTouchLayout(){document.body.classList.toggle('field-wide',mode==='running'||(mode==='paused'&&runOpen));if(!touchDevice){syncBattleReadout(mode==='running');return}const running=mode==='running';syncBattleReadout(running);document.body.classList.toggle('touch-playing',!!runOpen);document.body.classList.toggle('touch-running',running);$('rotateHint').hidden=!mobilePortrait()||running||runOpen;}
function releaseMobileStick(){const el=$('mobileStick'),id=stickPointer;stickPointer=null;stickGestureY=0;mobileStickX=0;mobileStickY=0;rushStickDir=0;if(!touchDevice)return;const t=$('stickThumb');t.style.transform='translate(-50%,-50%)';if(id!==null&&el.hasPointerCapture?.(id))el.releasePointerCapture(id);}
function releaseMobileAttack(){const el=$('attack'),id=mobileAttackPointer;mobileAttackPointer=null;if(!touchDevice)return;el.classList.remove('touch-pressed');if(id!==null&&el.hasPointerCapture?.(id))el.releasePointerCapture(id);}
function setMobileStick(e){
 const r=$('mobileStick').querySelector('.stick-track').getBoundingClientRect();
 const limit=Math.max(16,r.width*.32);
 let dx=(e.clientX-r.left-r.width/2)/limit,dy=(e.clientY-r.top-r.height/2)/limit;
 const length=Math.hypot(dx,dy),gain=Math.max(0,Math.min(1,(length-.16)/.84))/Math.max(.16,Math.min(1,length));
 if(length>1){dx/=length;dy/=length}
 mobileStickX=grove?(Math.abs(dx)<.09?0:dx*gain):Math.abs(dx)<.17?0:Math.sign(dx)*Math.min(1,(Math.abs(dx)-.17)/.66);
 const tapDir=Math.abs(dx)>.52&&Math.abs(dx)>=Math.abs(dy)*.85?Math.sign(dx):0;
 // A new directional stroke, not a held input, counts toward a dash.
 if(tapDir&&tapDir!==rushStickDir)rushTap(tapDir,performance.now(),ipadControls?480:300);
 if(!ipadControls||tapDir||Math.abs(dx)<.28)rushStickDir=tapDir;
 const vertical=dy<-.43?-1:dy>.52?1:mobileStickY<0&&dy<-.22?-1:mobileStickY>0&&dy>.25?1:0;
 if(grove){
  const gesture=dy<-.43?-1:dy>.52?1:stickGestureY<0&&dy<-.22?-1:stickGestureY>0&&dy>.25?1:0;
  if(gesture&&gesture!==stickGestureY)grove.verticalTap(gesture,430);
  stickGestureY=gesture;
 }
 if(!grove&&vertical&&vertical!==mobileStickY){if(vertical<0)jump(false);else downPress(performance.now(),ipadControls?480:380);}
 mobileStickY=grove?(Math.abs(dy)<.09?0:dy*gain):vertical;
 $('stickThumb').style.transform='translate(calc(-50% + '+(dx*limit)+'px),calc(-50% + '+(dy*limit)+'px))';target=null;
}
function setupTouchControls(){
 if(!window.matchMedia||!document.body)return;
 const force=new URLSearchParams(window.location.search).get('touch')==='1';
 const mq=window.matchMedia('(pointer:coarse), (any-pointer:coarse) and (hover:none)');
 const ipad=/iPad/i.test(navigator.userAgent)||(/Mac/i.test(navigator.platform||navigator.userAgent)&&navigator.maxTouchPoints>1);ipadControls=ipad;document.body.classList.toggle('ipad-mode',ipad);touchDevice=force||ipad||mq.matches;
 document.body.classList.toggle('touch-device',touchDevice);
 if(!touchDevice)return;
 const stick=$('mobileStick'),front=$('front'),atk=$('attack');
 // iPad: disable viewport pinch and double-tap zoom while retaining single-finger panel scrolling.
 if(ipad){
   const viewport=document.querySelector('meta[name="viewport"]');
   viewport?.setAttribute('content','width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no,viewport-fit=cover');
   const stopGesture=e=>{if(e.cancelable)e.preventDefault()};
   for(const type of ['gesturestart','gesturechange','gestureend'])document.addEventListener(type,stopGesture,{capture:true,passive:false});
   for(const type of ['touchstart','touchmove'])document.addEventListener(type,e=>{if(e.touches.length>1&&e.cancelable&&!Array.from(e.touches).every(t=>t.target?.closest?.('#controlDock,#lobbyWorld')))e.preventDefault()},{capture:true,passive:false});
   let tap=null,startTap=null;
   document.addEventListener('touchstart',e=>{const t=e.touches[0];startTap=e.touches.length===1&&t?{x:t.clientX,y:t.clientY}:null},{capture:true,passive:true});
   document.addEventListener('touchend',e=>{
    const t=e.changedTouches[0],p=startTap;startTap=null;
    if(!p||!t||e.touches.length||Math.hypot(t.clientX-p.x,t.clientY-p.y)>12||e.target?.closest?.('button,a,input,textarea,select,[role="button"],#mobileStick,canvas')){tap=null;return}
    const now=performance.now();if(tap&&now-tap.time<350&&Math.hypot(t.clientX-tap.x,t.clientY-tap.y)<35&&e.cancelable){e.preventDefault();tap=null}else tap={time:now,x:t.clientX,y:t.clientY};
   },{capture:true,passive:false});
 }
 // On other touch devices, guard controls only.
 const noZoomTarget=el=>el?.closest?.('button, #mobileStick, canvas, .stage-card, .collection-card, .control, #game:not(:has(.overlay:not(.hidden)))');
 document.addEventListener('dblclick',e=>{if(ipad||noZoomTarget(e.target))e.preventDefault()},{passive:false});
 document.addEventListener('contextmenu',e=>{if(e.target?.closest?.('#controlDock, #hiddenChallenge canvas'))e.preventDefault()});
 window.addEventListener('blur',()=>{if(mode==='running')clearInput()});
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&mode==='running')clearInput()});
 front.innerHTML='↓ <span>하강</span>';
 if(ipadControls){
  stick.setAttribute('aria-label','왼손 원형 스틱: 좌우 이동, 위·대각선 위 점프, 위 두 번 2단 점프, 아래 두 번 하강');
  stick.querySelector('.stick-label').textContent='';
  $('jump').setAttribute('aria-label','점프 · Lv.6부터 공중에서 다시 누르면 2단 점프');
  const activate=(id,action)=>{
   const b=$(id);
   b.addEventListener('pointerdown',e=>{if(b.disabled||mode!=='running'||performance.now()<inputReadyAt)return;e.preventDefault();e.stopPropagation();action()});
   b.addEventListener('click',e=>{if(e.detail===0&&!b.disabled&&mode==='running')action()});
  };
  activate('mobileRush',()=>castRush(Math.sign(mobileStickX)||raidControlDirection(attackDirection)||1));
  activate('mobileDoubleJump',castMobileDoubleJump);
  activate('front',castDown);
 }else{
  $('mobileRush').addEventListener('pointerdown',e=>{
   if(e.currentTarget.disabled||!sceneInputReady()||playerStunned())return;
   e.preventDefault();e.stopPropagation();
   if(grove)grove.dash(0);else castRush(Math.sign(mobileStickX)||attackDirection||1)
  });
  front.addEventListener('pointerdown',e=>{
   if(front.disabled||!sceneInputReady())return;
   e.preventDefault();e.stopPropagation();castDown()
  });
 }
 front.setAttribute('aria-label','땅울림 · 공중에서 내려찍기');
 stick.addEventListener('pointerdown',e=>{if(mode!=='running'||performance.now()<inputReadyAt||stickPointer!==null)return;e.preventDefault();e.stopPropagation();stickPointer=e.pointerId;stick.setPointerCapture?.(e.pointerId);setMobileStick(e)});
 stick.addEventListener('pointermove',e=>{if(e.pointerId===stickPointer){e.preventDefault();setMobileStick(e)}});
 for(const event of ['pointerup','pointercancel','lostpointercapture'])stick.addEventListener(event,e=>{if(e.pointerId===stickPointer)releaseMobileStick()});
 atk.addEventListener('pointerdown',e=>{if(sceneInputReady()&&!atk.disabled&&mobileAttackPointer===null){e.preventDefault();mobileAttackPointer=e.pointerId;atk.setPointerCapture?.(e.pointerId);atk.classList.add('touch-pressed');attack()}});
 for(const event of ['pointerup','pointercancel','lostpointercapture'])atk.addEventListener(event,e=>{if(e.pointerId===mobileAttackPointer)releaseMobileAttack()});
 for(const id of ['front','jump','ultimateSkill','spirit','bagInspect','gearInspect','whaleSkill','healSkill','mobileRush','mobileDoubleJump']){
  const b=$(id);b.addEventListener('pointerdown',e=>{if(b.disabled)return;b.classList.add('touch-pressed')});
  for(const ev of ['pointerup','pointercancel','pointerleave','lostpointercapture'])b.addEventListener(ev,()=>b.classList.remove('touch-pressed'));
 }
 const orient=window.matchMedia('(orientation: portrait)');touchPortrait=orient.matches;
 const onOrientation=()=>{const next=orient.matches;if(next!==touchPortrait){touchPortrait=next;clearInput();if(mode==='running')show('paused')}syncTouchLayout()};
 if(orient.addEventListener)orient.addEventListener('change',onOrientation);else orient.addListener?.(onOrientation);
 window.visualViewport?.addEventListener('resize',()=>syncLobbyViewport());
 window.addEventListener('resize',()=>syncLobbyViewport());
 window.addEventListener('orientationchange',refreshLobbyViewport);
 window.addEventListener('pageshow',refreshLobbyViewport);
 window.addEventListener('popstate',refreshLobbyViewport);
 syncTouchLayout();
}

function preload(url){if(cacheKeys.has(url))return;cacheKeys.add(url);let im=new Image;im.src=url;cache.push(im)}
for(let i=0;i<4;i++)for(const d of [1,5])preload(DumiCollection.image(i,d))
for(let v=0;v<3;v++)for(let d of [2,5])for(const kind of ['enemy','shooter'])preload('assets/vector/'+kind+'-'+v+'-'+d+'.svg');
for(let k of ['up','down'])for(let n=0;n<5;n++){preload('assets/vector/fx-'+k+'-'+n+'.svg')}
let best=0,bestClear=0;try{best=Number(gameStorage.getItem('dumi-drops-best'))||0;bestClear=Number(gameStorage.getItem('dumi-clear-best'))||0}catch{}$('best').textContent=best;
const records=DumiCollection.normalize(DumiRecords.read(gameStorage));
// Hold only the visible BP balance until the dungeon result reveal. The ledger
// remains durably settled immediately, including on reload/disconnect.
let resultBalanceHold=null;
function showBPBalance(){setText($('bpCount'),Number(resultBalanceHold?.balance??records.bp??0).toLocaleString('ko-KR'))}
function beginResultBalance(run){if(resultBalanceHold?.run!==run)resultBalanceHold={run,balance:Number(records.bp)||0}}
function releaseResultBalance(run){if(resultBalanceHold?.run!==run)return;resultBalanceHold=null;showBPBalance()}
let runOpen=false,recordReturn='ready',recordTab='history',collectionFilter='all',collectionOwnedOnly=false,lastRescue=null,crystalAt=null,crystalX=null,gradeToken=0;
records.lifeOrbs=Math.max(0,Math.min(999999,Math.floor(Number(records.lifeOrbs)||0)));
function seriesAttack(r=records){return Math.max(Number(r.legacyAttack)||0,Math.min(25,Math.floor(DumiCollection.growth(r)/9)*5))}
// Keep earned growth intact. Only scale the dungeon contribution before Lv.20.
function dungeonGrowthAttack(r,level){
 const earned=seriesAttack(r)
 return Math.round(earned*(.6+.4*Math.min(1,level/20))*10)/10
}
function nextCollectionGoal(){const n=DumiCollection.growth(records),atk=seriesAttack();return atk>=25?'성장 공격력 +25 달성':'성장 공격력 +'+atk+' · 다음 단계까지 '+(atk/5*9+9-n)+'회 클리어'}
function journeyHero(c){
 const j=DumiRecords.journey(records)
 return {...c,name:j.name,short:j.name,stage:j.form,level:j.level,pct:j.pct}
}
function xpText(n,d){
 const j=DumiRecords.journey(records)
 return j.level===60?'Lv.60 MAX':'클리어 경험치 +'+(100*DumiRecords.clearXP(records,n,d)/DumiRecords.stepXP).toFixed(2)+'%'
}
function journeyReport(j){
 if(j?.kills!=null){
  const amount=j.gain.toLocaleString('ko-KR')
  const label=j.previous===60?'최고 레벨 달성':'처치 경험치 +'+amount+' EXP · +'+(100*j.gain/DumiRecords.stepXP).toFixed(2)+'%'
  return '<div role="status" style="padding:10px;background:#133c32;color:#ffe5a3;text-align:center;border-radius:9px"><b>'+label+'</b><br><small>Lv.'+j.level+' · '+j.pct+''+'</small></div>'
 }
 if(!j)return ''
 const gain=j.gain?' · EXP +'+(100*j.gain/DumiRecords.stepXP).toFixed(2)+'%':''
 return '<div style="padding:10px;background:#133c32;color:#ffe5a3;text-align:center;border-radius:9px">'+(j.evolved?'자동 전직 완료! ':j.previous<j.level?'레벨 업! ':'')+j.name+' Lv.'+j.level+gain+(j.level>j.previous?' · 내 스탯 +'+(j.level-j.previous)+'P':'')+'<div style="height:6px;background:#071d19;margin:7px 0"><div style="height:100%;background:#8af6c5;width:'+(j.level===60?'100%':j.pct)+'"></div></div>'+j.pct+'</div>'
}
const careerLore=[
 {title:'숲의 작은 씨앗',story:'거목 아래 태어난 작은 듀미. 사라진 숲의 빛을 되찾기 위해 처음으로 마을 밖을 향한다.',strength:'기본 조작과 전투를 익히며 안정적으로 성장',skills:['리프 샷','그린 웨이브','새싹의 숨결'],desc:['잎사귀 1발 발사','반경 250px · 최대 3마리 공격','최대 HP 25% 회복']},
 {title:'깨어난 숲의 힘',story:'모험에서 만난 정령들이 듀미에게 새 힘을 건넨다. 두 갈래 잎의 마법으로 동료들을 지키기 시작한다.',strength:'강화 공격과 속박, 추가 회복으로 사냥 효율 향상',skills:['트윈 리프','바인 버스트','블루밍'],desc:['두 잎을 모아 강화 1타','반경 350px · 최대 5마리 · 2연타 · 일반 몬스터 1초 속박','HP 30% 회복 · 3초 뒤 10% 추가 회복']},
 {title:'에메랄드의 수호자',story:'고대 숲의 기억을 밝힌 튜미는 수정의 힘을 받아들인다. 이제 숲을 위협하는 거대한 수호자에게도 맞설 수 있다.',strength:'넓은 범위 공격과 보호막으로 강력한 적에 대응',skills:['크리스탈 애로우','에메랄드 스톰','스피릿 가드'],desc:['기본 공격 2연타 · 최대 4마리','반경 480px · 최대 8마리 · 4연타','HP 40% 회복 · 5초간 HP 15% 보호막']},
 {title:'듀엘의 계승',story:'모든 숲의 빛을 이어받은 듀미크. 듀엘의 의지와 함께 시간의 끝에 숨은 비밀을 찾아 나선다.',strength:'최종 전직 · 가장 넓은 타격 범위와 강력한 생존력',skills:['디바인 리프','듀엘의 계승','이터널 블룸'],desc:['기본 공격 3연타 · 최대 4마리','반경 650px · 최대 12마리 · 6연타','HP 50% 회복 · 2초간 피해 보호']}
];
function careerDetail(i){
 const v=careerLore[i];
 return '<div class="career-story"><small>'+v.title+'</small><h3>'+DumiRecords.forms[i]+'</h3><p>'+v.story+'</p><b>'+v.strength+'</b>'+(i>0&&i<=DumiRecords.journey(records).form?'<button type="button" data-job-review="'+i+'">전직 안내 다시 보기</button>':'')+'</div><div class="career-skills">' +v.skills.map((n,k)=>'<div><kbd>'+['D','자동','E'][k]+'</kbd><div><strong>'+n+'</strong><small>'+v.desc[k]+'</small></div></div>').join('')+'</div>';
}
function jobGuide(j){
 const levels=[1,20,40,60],next=j.form+1;
 const note=next<4?'Lv.'+levels[next]+'에 '+DumiRecords.forms[next]+'로 자동 전직 · '+(levels[next]-j.level)+'레벨 남음':'최종 전직을 완료했어요.';
 const pct=j.level>=60?100:Math.min(100,Math.max(0,parseFloat(j.pct)||0));
 return '<div class="career-track"><div class="career-xp"><b>'+j.name+' · Lv.'+j.level+'</b><span>'+(j.level>=60?'최고 레벨':'경험치 '+j.pct)+'</span></div><div class="career-meter"><i style="width:'+pct+'%"></i></div><div class="career-cards">'+DumiRecords.forms.map((name,i)=>
 '<article '+(i===j.form?'aria-current="step"':'')+'><button type="button" class="career-select" data-career="'+i+'" aria-pressed="'+(i===j.form)+'"><small>'+(i===j.form?'현재 전직':i<j.form?'달성':'Lv.'+levels[i]+' 달성 시')+'</small><div><img data-job="'+i+'" src="'+(jobSprites[i]||src(i,1))+'" alt="" style="width:'+(58+13*i)+'%"></div><strong>'+name+'</strong><span>Lv.'+levels[i]+'</span></button></article>').join('')+'</div><section class="career-detail" aria-live="polite">'+careerDetail(j.form)+'</section><b class="career-next">'+note+'</b></div>'
}
function bindCareer(panel){
 const detail=panel.querySelector('.career-detail');
 if(!detail)return;
 detail.onclick=event=>{const button=event.target.closest('[data-job-review]');if(button)careerNotice(Number(button.dataset.jobReview))};
 panel.querySelectorAll('[data-career]').forEach(b=>b.onclick=()=>{
  panel.querySelectorAll('[data-career]').forEach(n=>n.setAttribute('aria-pressed',String(n===b)));
  detail.innerHTML=careerDetail(Number(b.dataset.career));
 });
}
function mintStages(){
 return '<div class="mint-stages">'+DumiRecords.forms.map((name,i)=>'<div><img src="'+src(i,1)+'" alt=""><b>'+name+'</b><small>Lv.'+[1,20,40,60][i]+'</small></div>').join('')+'</div>'
}







// Only scale guardian perks on dungeon entry. The first five attack and one defense remain intact.
function dungeonPerks(book,difficulty,level){
 const [a,d]=difficulty==='legend'?[10,4]:difficulty==='hero'?[14,6]:difficulty==='normal'?[20,9]:[30,14];
 const shots=level>=60?4:level>=40?3:level>=20?2:1;
 const soften=(value,start,limit)=>value<=start?value:start+limit*(value-start)/(limit+value-start);
 return {attack:soften(book.attack,5,a/Math.sqrt(shots)),defense:soften(book.defense,1,d)}
}
// The character sheet, entry URL and mid-fight level-ups use the same bonuses.
function forestCombatStats(st,free=false){
 const j=DumiRecords.journey(records),raw=DumiGuardians.bonuses(records)
 const perks=free?raw:dungeonPerks(raw,st.difficulty,j.level)
 const growth=free?seriesAttack(records):dungeonGrowthAttack(records,j.level)
 const sets=window.forestAlbum?.setAttack(records)??0
 return {lv:j.level,hp:st.hp,atk:st.attackBonus,bookAtk:growth+perks.attack+sets,
  def:Math.max(0,st.defenseBonus-raw.defense)+perks.defense,growth,sets,perks}
}
function collectionAttackBonus(r=records){return seriesAttack(r)+DumiGuardians.bonuses(r).attack+(window.forestAlbum?.setAttack(r)??0)}
function playerAttackBonus(){return (state.attackBonus||0)+collectionAttackBonus(records)}
const initial=()=>{const c=DumiCollection.byId(records.selected),mapStage=DumiRecords.normalizeStageSelection(records,records.selectedStage),level=mapStage!==1?1:c.level,enhance=DumiRecords.enhancement(records,c.id),growth=DumiStats.initial(records),gear=window.DumiEquipment?.bonus(records,maxHP(level)+growth.hpBonus)||{atk:0,def:0,hp:0};growth.hpBonus+=gear.hp;return {...growth,difficulty:records.selectedDifficulty||"normal",stunUntil:0,bagLoot:{},attackBonus:growth.baseAtk+growth.stats.atk+gear.atk+DumiMarket.stat(DumiMarket.equipped(records,'attack')),defenseBonus:growth.baseDef+growth.stats.def/2+gear.def+DumiMarket.stat(DumiMarket.equipped(records,'defense'))+DumiGuardians.bonuses(records).defense,hp:maxHP(level)+growth.hpBonus,enhance,level,maxLevel:level,xp:0,count:0,kills:0,bossKills:0,time:0,color:c.color,character:c.id,mapStage}};
const rewardScale=()=>DumiRecords.rewardMultiplier(state),heroHP=hp=>Math.ceil(hp*(state.difficulty==='legend'?2.25:rewardScale()===2?1.5:1));
let state=initial(),x=.5,z=0,vy=0,target=null,dir=0,mode='ready',drops=[],enemies=[],elapsed=0,spawn=.25,enemySpawn=3,last=performance.now(),prevStage=-1,prevUI='',hurtUntil=0,visualStage=null,fxToken=0,immuneUntil=0,flashTimer,drag=false,ground=.857,journey=false,journeySpawnMark=0,cam=0,shots=[],attackAt=0,bannerToken=0,motionUntil=0,motion='',facing=0,turnAt=0,attackDirection=1,backJump=false;
const BOSS_GATE=4.60,RETURN_CRYSTAL=HOUSE-.12;
let journeyStarted=-Infinity,journeyPending=0,journeyNextSpawn=0,journeyFromCam=0;
let abyssRun=null;
let traitPulseAt=10,traitGuardAt=20,traitHits=0;let boss=null,bossPlan=null,bossNoticeUntil=0,stageBossWon=false,stageHazards=[],regionShown=-1,lastRelicReward=null;
let lastDownAt=-Infinity,slamArmed=false,slamActive=false;
let activePointer=null,inputReadyAt=0,sceneReadyAt=0,lifeAt=null,lifeX=null,lifeNoticeUntil=0;
let grounded=true,airJumpUsed=false,crystalNoticeUntil=0,shipNoticeUntil=0,revived=false,novaUsed=false,pendingNova=false,shipAt=null,shipStart=null,shipX=0,shipDropped=0,helpReturn='ready';
const physicalGameKeys=new Set(),blockedGameKeys=new Set();
function sceneInputReady(){return mode==='running'&&!state.fieldSession?.revive&&performance.now()>=inputReadyAt}
function resetScenePresentation(){if(game.classList.contains('map-loading'))endMapLoad();sceneReadyAt=0;game.classList.remove('scene-entering');game.classList.add('scene-paused')}
function renderSceneFirstFrame(){nextHudRefresh=0;prevUI='';ui();$('platforms').style.transform='translateX('+(-cam*game.clientWidth)+'px)';if(abyssRun?.kind){if(boss)raidBossPosition();for(const c of abyssRun.crabs)raidRenderMinion(c,game.clientWidth,game.clientHeight)}else if(abyssRun&&boss)nativeAbyssBossPosition()}
const traitDefs={green:['생명의 숨결','10초마다 HP +5'],blue:['서리의 기운','10초마다 주변 적 3마리 이동속도 −25% · 3초'],yellow:['행운의 빛','경험치 획득량 +10%'],red:['불꽃의 의지','듐 10회 적중 후 다음 공격 2배'],orange:['대지의 울림','땅울림 범위 +15%'],purple:['독의 오염','10초마다 적 최대 3마리 오염 · 3초 후 1회 피해'],pink:['사랑의 가호','회복 아이템 HP +3'],cyan:['바람의 발걸음','이동속도 +5% · 점프 높이 약 +10%'],black:['어둠의 장막','20초마다 적 공격 1회 방어'],white:['순백의 정화','20초마다 독 아이템 피해 1회 방어']};
function activeTrait(){if(abyssRun)return '';return state.character==='starter'?'':traitDefs[state.color]?state.color:''}
function resetTrait(){traitPulseAt=10;traitGuardAt=20;traitHits=0}
function traitProtect(id){const t=activeTrait();if(elapsed<traitGuardAt)return false;if((t==='black'&&['enemy','shot','bossAttack'].includes(id))||(t==='white'&&id==='poison')){traitGuardAt=elapsed+20;popup(traitDefs[t][0]+'!','#e9f5df');return true}return false}
function doomTraitMultiplier(){if(activeTrait()!=='red')return 1;if(++traitHits>=11){traitHits=0;popup('불꽃의 의지!','#ffb99c');return 2}return 1}
function tickTrait(){const t=activeTrait();if(t==='purple'){for(const e of [...enemies])if(e.toxinAt&&elapsed>=e.toxinAt){e.toxinAt=0;e.el.classList.remove('trait-poison');let i=enemies.indexOf(e);if(i>=0)damageEnemy(i,'poisonKill',1,true)}}if(elapsed<traitPulseAt)return;traitPulseAt=elapsed+10;if(t==='green'){let gain=Math.min(5,stateHpCap(state)-state.hp);if(gain>0){state.hp+=gain;popup('생명의 숨결 HP +'+gain,'#c7f9b8')}}else if(t==='blue'||t==='purple'){let near=enemies.filter(e=>Math.abs(e.x-x)<.18&&Math.abs((e.z||0)-z)<.24).sort((a,b)=>Math.abs(a.x-x)-Math.abs(b.x-x)).slice(0,3);for(const e of near){if(t==='blue'){e.slowUntil=elapsed+3;e.el.classList.add('trait-chill');setTimeout(()=>e.el.classList.remove('trait-chill'),3000)}else{e.toxinAt=elapsed+3;e.el.classList.add('trait-poison')}}if(near.length)popup(traitDefs[t][0]+'!','#e7defa')}}
function cardTier(lv){return lv>=8?'tier-gold':lv>=5?'tier-silver':lv>0?'tier-bronze':'tier-base'}
function enhancementBadge(lv,extra=''){return '<span class="enhancement-badge '+cardTier(lv)+(extra?' '+extra:'')+'" aria-label="강화 +'+lv+'">+'+lv+'</span>'}

const regionColors={6:['blue','cyan','white'],7:['cyan','blue','green'],8:['red','orange','yellow'],9:['white','cyan','blue'],10:['purple','pink','black'],11:["purple", "pink", "green"],12:["yellow", "orange", "red"],13:["white", "blue", "black"],14:["cyan", "blue", "purple"],15:["black", "red", "purple"]};
const relicDefs=Object.fromEntries(['빙결 결정', '심해 산호', '화산의 핵', '천공의 깃털', '별빛 문장', '환각의 조각', '시간의 조각', '거울의 조각', '중력의 조각', '태초의 조각', '불멸의 깃털', '대지의 갑각', '야수의 송곳니', '천공의 날개', '뇌명의 결정', '에메랄드 동력핵', '거인의 심장', '변종 액체 결정'].map((name,i)=>[i+6,{name}]));
Object.assign(regionColors,{"16": ["red", "orange", "yellow"], "17": ["green", "orange", "yellow"], "18": ["white", "black", "cyan"], "19": ["white", "blue", "cyan"], "20": ["yellow", "blue", "white"]});
function relicArt(n){return rewardIcon(n)}
function bossVisualSize(b,w,h,base){const im=b.el.firstElementChild,ratio=im.naturalWidth&&im.naturalHeight?im.naturalHeight/im.naturalWidth:1;const width=.8*.96*Math.min((base/.8)*1.8,w*.56,h*.54/ratio);b.el.style.width=width+'px';b.el.style.setProperty('--boss-lift',((b.z||0)*h)+'px');b.el.style.setProperty('--boss-foot-pad',Math.max(0,Math.round(width*ratio*(b.stageConfig?.id>=11&&b.stageConfig?.id<=15?.012:0)))+'px');return width}
// Use the battle layers separately so a cover crop never cuts through a boss.
function mapBackdrop(n){
 if(newMaps[n])return newMaps[n].bg
 const key=['frost','deepsea','canyon','sky-court','starlight','mushroom','time-sands','mirror-hall','zero-rift','first-dark','eternal-fire','earth-temple','storm-wilds','high-altar','thunder-hall'][n-6]
 return key?'assets/'+key+'.webp':null
}
function bossArt(n,d=0){
 return fieldBossArt(n)||window.DumiExpansionArt?.[n]?.boss?.[d===0?0:2]||(n>=16?src(3,d===0?0:2,false,regionColors[n][0]):'')}
function updateGearUI(){$('gearInspect').disabled=mode!=='running'||!!abyssRun}
function inspectGear(){if(mode==='running'&&!abyssRun)popup('총 보너스 · 공격 +'+playerAttackBonus()+' · 방어 +'+(state.defenseBonus||0),'#ffe6a0')}
function regionScene(n){if(newMaps[n])return newMaps[n].bg;const art=window.DumiExpansionArt?.[n===17?20:n===20?17:n]?.background;if(art)return art;let bg,shapes='',floor='#496879';
if(n===6){bg=['#c1e9f9','#f6fcff'];floor='#a5d9e8';shapes='<path fill="#a6c9e3" d="M0 360 170 100 310 285 510 42 720 305 890 95 1200 350V520H0Z"/><path fill="#f5fdff" d="m100 208 70-108 83 110-63-21-32 19zm335-72L510 42l100 143-84-36-43 18zm375 37 80-78 110 140-92-46-48 20z"/><path fill="#78acbf" d="M0 450 115 340 250 420 400 300 580 430 800 325 1000 425 1200 340V520H0Z"/>'}
if(n===7){bg=['#359eb5','#cbeef1'];floor='#497d81';shapes='<path fill="#82c5cb" d="M0 100Q200 20 400 100T800 100T1200 100V145Q1000 230 800 145T400 145T0 145Z"/><path fill="#3e849b" opacity=".35" d="M0 470Q100 290 220 450T455 450T690 450T930 450T1200 450V520H0Z"/>'+Array.from({length:12},(_,i)=>'<path fill="none" stroke="'+(i%2?'#75c7bc':'#5da2ae')+'" stroke-width="15" stroke-linecap="round" d="M'+(40+i*104)+' 505q-36 -45 0 -100m0 42q32 -5 40 -45"/>').join('')}
if(n===8){bg=['#562c3a','#f5b097'];floor='#4c3239';shapes='<path fill="#7a4147" d="M0 350 180 140 290 340 470 100 550 100 740 372 950 160 1200 390V520H0Z"/><path fill="#f89349" d="M470 100 510 180 535 240 520 300 550 410 580 520 548 520 503 410 480 300 500 240 485 170Z"/><path fill="#aa5750" d="M0 430 140 345 275 410 430 330 600 450 790 330 980 430 1200 345V520H0Z"/>'}
if(n===9){bg=['#96d6f3','#fcfcff'];floor='#94b5de';shapes=Array.from({length:8},(_,i)=>'<g transform="translate('+(i*180-70)+','+(110+(i%3)*112)+')"><ellipse rx="95" ry="36" fill="#c4d8f5"/><circle cx="-25" cy="-23" r="42" fill="#fff"/><circle cx="24" cy="-9" r="40" fill="#fff"/><ellipse rx="102" ry="25" fill="#f5fcff"/></g>').join('')+'<path fill="#a7c8ed" opacity=".8" d="M0 500Q130 400 260 500T520 500T780 500T1040 500T1300 500V520H0Z"/>'}
if(n>=16){const p=[["#44202a","#e99a6d","#633838"],["#485240","#ccc09b","#5b5a40"],["#34464b","#97b5ad","#43575a"],["#527caa","#dbeafb","#7896b4"],["#302b53","#d1c58d","#44405b"]][n-16];bg=p.slice(0,2);floor=p[2];shapes='<path fill="'+floor+'" opacity=".6" d="M0 450 160 265 350 410 530 210 750 455 970 260 1200 450V520H0Z"/>'+Array.from({length:7},(_,i)=>'<path opacity=".26" fill="'+p[0]+'" d="M'+(i*200-25)+' 514v-170h85v170Z"/>').join("")}
 if(n>=11&&n<=15){const palettes=[['#625179','#f4d9e9','#534766'],['#a96643','#f8d49a','#8c603d'],['#6e87a9','#e2e7fa','#67728e'],['#182a55','#497cbe','#263861'],['#302143','#8b62b0','#302238']];const p=palettes[n-11];bg=p.slice(0,2);floor=p[2];shapes=Array.from({length:9},(_,i)=>{let xx=i*150-30,y=260+(i%3)*54;return n===11?'<g transform="translate('+xx+','+y+')"><rect x="-15" y="0" width="30" height="250" rx="12" fill="#c8a8d2"/><ellipse rx="88" ry="45" fill="#da7f99"/><circle cx="-24" cy="-12" r="13" fill="#ffe9d2"/><circle cx="30" cy="5" r="11" fill="#ffe9d2"/></g>':n===12||n===13?'<path fill="'+floor+'" opacity=".55" d="M'+xx+' 514V'+y+'h65V514Z"/><path fill="#fff" opacity=".3" d="M'+(xx-8)+' '+y+'h81v15h-81Z"/>':'<path fill="'+floor+'" opacity=".72" d="M'+xx+' '+y+'l70 -40 78 33 -35 29 -46 35Z"/><circle cx="'+(xx+60)+'" cy="'+(y-110)+'" r="4" fill="#e6e5ff"/>'}).join('')}
 if(n===10){bg=['#29264d','#9c80bc'];floor='#363555';shapes='<path fill="none" stroke="#8ce5d1" opacity=".45" stroke-width="50" d="M-80 140Q200 -35 480 140T1080 90T1350 0"/><path fill="#554c81" d="M0 410 160 260 300 400 480 250 650 420 850 240 1000 400 1200 270V520H0Z"/>'+Array.from({length:11},(_,i)=>'<path fill="'+(i%2?'#8196de':'#a38cd3')+'" d="m'+(30+i*110)+' 510 25 -90 24 90 -20 12z"/>').join('')}
return 'data:image/svg+xml;charset=utf-8,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 600" preserveAspectRatio="none"><defs><linearGradient id="s" x2="0" y2="1"><stop stop-color="'+bg[0]+'" /><stop offset="1" stop-color="'+bg[1]+'"/></linearGradient></defs><rect width="1200" height="600" fill="url(#s)"/>'+shapes+'<path fill="'+floor+'" d="M0 514H1200V600H0Z"/><path stroke="'+bg[0]+'" stroke-width="6" d="M0 514H1200"/></svg>')}
function updateRegion(){if(abyssRun?.kind){raidRegion();return}if(abyssRun){const n='abyss-'+abyssRun.phase+(abyssRun.transitionAt?'-transition':'');if(regionShown===n)return;regionShown=n;const el=$('regionSky');el.hidden=false;el.className='region-sky abyss-sky '+n;el.style.backgroundImage='url("'+window.DumiAbyssArt[abyssRun.phase===2&&!abyssRun.transitionAt?'wreck':'sea']+'")';el.innerHTML='';if(abyssRun.transitionAt){const layer=document.createElement('div');layer.className='abyss-wreck-fade';layer.style.backgroundImage='url("'+window.DumiAbyssArt.wreck+'")';el.append(layer);el.style.setProperty('--abyss-descent','0');el.style.setProperty('--abyss-dim','.78')}return}let n=state.mapStage;if(regionShown===n)return;regionShown=n;let el=$('regionSky');el.hidden=n<6;el.className='region-sky region-'+n;if(n<6){el.innerHTML='';return}el.style.backgroundImage='url("'+regionScene(n)+'")';el.innerHTML=Array.from({length:24},(_,i)=>'<i style="--px:'+((i*37+13)%100)+'%;--py:'+((i*23+9)%83)+'%;--dur:'+(3+i%7)+'s;--delay:-'+(i%8)+'s;--size:'+(3+i%5*2)+'px"></i>').join('')}
function clearStageHazards(){for(const q of stageHazards)q.el.remove();stageHazards=[];$('stageHazards').innerHTML=''}
function spawnStageBoss(){if(abyssRun?.kind==='duel'||boss||stageBossWon)return;let c=DumiExpansion.byStage(state.mapStage);if(!c)return;c={...c,hp:dungeonBossHP(c.hp,state.difficulty)};for(const e of enemies)e.expires=Infinity;for(const s of shots)s.el.remove();shots=[];clearStageHazards();for(const o of drops)o.el.remove();drops=[];journeyPending=0;bossPlan=null;shipAt=shipStart=null;crystalAt=crystalX=lifeAt=lifeX=null;crystalNoticeUntil=shipNoticeUntil=lifeNoticeUntil=0;for(const id of ['fieldCrystal','fieldLife','shipEvent','shipNotice','crystalNotice','lifeNotice','banner'])$(id).hidden=true;state.hp=rewardScale()===2?Math.min(stateHpCap(state),state.hp+Math.ceil(stateHpCap(state)*.25)):stateHpCap(state);immuneUntil=elapsed+3;spawn=3;let el=document.createElement('div');el.className='hidden-boss stage-boss' ;el.style.setProperty('--elite-color',c.tint);el.innerHTML='<img src="'+bossArt(c.id,0)+'" alt="'+c.boss+'">';$('enemies').append(el);window.ancientMotion?.(el.firstElementChild);const bx=x<4.86?5.03:4.52;monsterCaption(el,c.boss,2);boss={stageConfig:c,c:{name:c.boss,hex:c.tint},engine:{...DumiExpansion.createBoss(c.id,elapsed),hp:c.hp,maxHP:c.hp},el,x:bx,z:0,hp:c.hp,d:bx>x?-1:1,freezeUntil:0,stompReady:true,stompAt:0,knockUntil:0,knockDir:0,counter:null,counterReadyAt:0,nextWaveAt:elapsed+10,waveCount:0,move:null,moveIndex:0,nextMoveAt:elapsed+1.55,turnAt:elapsed+1};game.style.setProperty('--boss-tint',c.tint);game.classList.add('boss-active');$('bossHud').hidden=false;$('bossName').textContent=c.boss;bossHP();DumiEncounter.ship(false);DumiEncounter.entrance(boss,bx-cam,ground,true);boss.introUntil=boss.freezeUntil=elapsed+1.3;battleCues.sync(boss,c.boss,false)}
function grantBossBP(countKill=true,base=DumiRecords.bossBP(state.mapStage)){
 if(countKill)state.kills++;
 state.bossKills=(state.bossKills||0)+1;
 if(state.forestLootBP!=null)return;
 const amount=DumiRecords.bossPayout(base,state.difficulty);
 state.bossPaidBP=(state.bossPaidBP||0)+amount;
 showBPDrop(amount,boss);
 records.bp=Math.min(100000000,(Number(records.bp)||0)+amount);
 $('bpCount').textContent=records.bp.toLocaleString('ko-KR');popup('+'+amount+' BP','#ffe58c')
}
function beginRaidPhase(b){
 clearStageHazards();b.counter=null;b.move=null;b.extraDash=null;b.guardUntil=0;b.engine.active=null;b.engine.sequence=b.engine.phase===3?4:3;
 b.freezeUntil=Math.max(b.freezeUntil,elapsed+1.25);b.engine.nextAt=b.freezeUntil+.25;b.nextMoveAt=b.freezeUntil+1;
 b.el.classList.remove('boss-motion-prep','boss-leaping','boss-rushing','boss-aiming','boss-head-charge');
 b.el.classList.add('boss-phase-shift');setTimeout(()=>b.el.classList.remove('boss-phase-shift'),850);
 immuneUntil=Math.max(immuneUntil,elapsed+1.25);DumiEncounter.phase(b,b.x-cam,ground,b.engine.phase===3);
 bossMessage('PHASE '+b.engine.phase+' / 3 · '+(b.engine.phase===3?'최종 폭주':'각성'),'새 체력 게이지 · 공격 패턴 강화',2);
}
function awardStageBoss(b,kind,countKill=true){stageBossWon=true;const n=b.stageConfig.id;DumiRecords.defeatBoss(records,n);const quantity=state.difficulty==='easy'||kind==='forest'?0:DumiRecords.rollRelic(records,n,rewardScale()===2);lastRelicReward=quantity?{name:relicDefs[n].name,quantity}:null;grantBossBP(countKill);if(kind==='blast')state.hp=Math.min(stateHpCap(state),state.hp+2);DumiRecords.save(gameStorage,records);}
function damageStageBoss(points,kind,crit){const b=boss;if(!b?.stageConfig||elapsed<(b.introUntil||0))return;const prev=b.engine.phase;if(b.guardUntil>elapsed){popup('절대 방어 · 피해 감소','#f4e5a3');points*=.25}dumiHit(b,points,crit);b.hp=Math.max(0,Math.round((b.hp-points)*10)/10);if(b.hp===0&&b.stageConfig.id===16&&!b.reborn){b.reborn=true;b.hp=Math.ceil(b.stageConfig.hp*.22);b.engine.hp=b.hp;b.engine.phase=3;clearStageHazards();b.engine.active=null;b.freezeUntil=elapsed+1.3;b.engine.nextAt=elapsed+1.6;showBossSkillVisual(b,1,1.3);bossMessage('불사조 부활!','불멸의 불꽃 · 최종 체력 회복',3);bossHP();return}b.engine.hp=b.hp;b.engine.phase=DumiExpansion.phaseFor(b.hp,b.stageConfig.hp);bossHP();b.el.classList.remove('boss-hurt');void b.el.offsetWidth;b.el.classList.add('boss-hurt');bossPuff(b.x,b.el.offsetHeight/game.clientHeight*.6,b.c.hex);if(b.hp>0){if(prev!==b.engine.phase){beginRaidPhase(b)}return}
b.engine.defeated=true;const n=b.stageConfig.id;awardStageBoss(b,kind);clearStageHazards();for(const e of enemies)e.el.remove();enemies=[];for(const shot of shots)shot.el.remove();shots=[];DumiEncounter.defeat(b,b.x-cam,ground,true);boss=null;$('bossHud').hidden=true;finishAdventure()}
function showBossSkillVisual(b,art,life){const image=window.DumiExpansionArt?.[b.stageConfig.id]?.skills?.[art];if(!image)return;const el=document.createElement('i');el.className='boss-skill-visual';el.style.backgroundImage='url("'+image+'")';b.el.append(el);const end=elapsed+life;(b.skillVisuals??=[]).push({el,end})}
function makeHazard(kind,xx,yy,radius,life,a,opts={}){let el=document.createElement('div');el.className='raid-hazard '+kind+(a.ultimate?' ultimate-hazard':'');el.style.setProperty('--raid-color',(DumiExpansion.byStage(state.mapStage)?.tint||'#c5ecff'));$('stageHazards').append(el);const art=window.DumiExpansionArt?.[state.mapStage]?.skills?.[a.art];if(art&&kind!=='warning'){el.classList.add('skill-art');el.style.setProperty('--skill-art','url("'+art+'")');if(opts.dx<0)el.classList.add('skill-left')}let q={kind,el,x:xx,y:yy,r:radius,until:elapsed+life,damage:a.damage||0,shock:a.shock||0,dx:0,dy:0,...opts};stageHazards.push(q);drawHazard(q);return q}
function drawHazard(q){q.el.style.left=(q.x-cam)*100+'%';q.el.style.top=q.y*100+'%';q.el.style.width=(q.r*200)+'%';q.el.style.height=q.h? q.h*100+'%':q.kind==='orb'?'auto':q.kind==='warning'||q.kind==='column'?'100%':'12%';}
function arenaX(t){return Math.max(4.36,Math.min(5.24,t))}
function attackTargets(a,t){const count=a.zones||a.count||1;return Array.from({length:Math.min(8,count)},(_,i)=>arenaX(t+(i===0?0:(i%2?1:-1)*Math.ceil(i/2)*.19)))}
function stageAttack(e){const a=e.attack,b=boss;if(!b)return;const t=e.type==='telegraph'?arenaX(cam+e.target):b.warnWorld??arenaX(cam+e.target),kind=a.kind;let dir=x>=b.x?1:-1;
 if(e.type==='telegraph'){b.warnWorld=t;b.warnZ=z;if(kind==='crown')b.el.classList.add('boss-head-charge');bossMessage(a.ultimate?'필살기 · '+a.name:a.name,a.ultimate?'2배 피해! 위험 범위를 피하세요.':'위험 범위를 피하세요!',a.ultimate?a.warning+1:Math.min(a.warning+1,2));b.el.classList.add('boss-aiming');if(['crown','fan','groundWave','sweep','regen','guard','multiDash'].includes(kind)){makeHazard('warning',b.x,ground-.15,.1,a.warning,a,{damage:0,h:.3})}else for(const tx of attackTargets(a,t))makeHazard('warning',tx,.43,a.radius||(a.width||.15)/2,a.warning,a,{damage:0,h:.86});return}
 b.el.firstElementChild.strike?.();b.el.classList.remove('boss-aiming','boss-head-charge');
 if(kind==='regen'){if(Number.isInteger(a.art))showBossSkillVisual(b,a.art,1.15);const caps=DumiExpansion.phaseCaps(b.stageConfig.hp),ceiling=caps.slice(b.engine.phase-1).reduce((a,v)=>a+v,0);const gain=Math.min(a.heal||45,ceiling-b.hp);if(gain>0){b.hp+=gain;b.engine.hp=b.hp;bossHP();popup('재생 +'+gain,b.c.hex)}}
 else if(kind==='guard'){if(Number.isInteger(a.art))showBossSkillVisual(b,a.art,a.duration||3);b.guardUntil=elapsed+(a.duration||3);b.el.classList.add('guardian-shield');bossMessage('절대 방어','3초간 받는 피해 75% 감소',3)}
 else if(kind==='chain'){for(const tx of attackTargets(a,t))makeHazard('column',tx,.43,(a.width||.1)/2,.75,a,{h:.86})}
 else if(kind==='teleport'){b.x=arenaX(t+(t<4.8?.16:-.16));b.move=null;b.nextMoveAt=elapsed+1;makeHazard('zone',b.x,ground-.13,a.radius||.12,.65,a,{h:.26});bossPuff(b.x,b.z,b.c.hex)}
 else if(kind==='multiDash'){b.extraDash={at:elapsed+.85,attack:a};b.d=dir;beginBossMove(b,'dash',arenaX(b.x+dir*.42),0);makeHazard('wave',b.x,ground-.065,.075,.75,a,{dx:dir*.72,h:.14})}
 else if(kind==='crown'){crownAttack(b,a,t,b.warnZ||0)}
 else if(kind==='fan'){for(let i=0;i<a.count;i++){let angle=(i-(a.count-1)/2)*.17;makeHazard('orb',b.x,Math.max(.1,ground-(b.z||0)-b.el.offsetHeight/Math.max(1,game.clientHeight)*.72),.022,2.4,a,{dx:dir*a.speed,dy:angle,h:.045})}}
 else if(kind==='groundWave'){for(let d of [-1,1])makeHazard('wave',b.x,ground-.035,.05,2.1,a,{dx:d*a.speed,h:.075})}
 else if(kind==='sweep'){makeHazard('column',dir>0?4.33:5.27,.43,.044,2.6,a,{dx:dir*.36,h:.86})}
 else if(kind==='dash'||kind==='dive'){makeHazard('wave',b.x,kind==='dive'?.66:ground-.065,.09,.9,a,{dx:dir*.62,h:kind==='dive'?.39:.14});b.d=dir;beginBossMove(b,kind==='dive'?'dive':'dash',arenaX(b.x+dir*.40),0)}
 else if(kind==='rain'){for(const tx of attackTargets(a,t))makeHazard('orb',tx,-.05,a.radius||.04,1.5,a,{dy:.78,h:.09})}else if(kind==='columns'||kind==='zones'||kind==='elementCycle'||kind==='burst'){for(const tx of attackTargets(a,t))makeHazard(kind==='columns'?'column':'zone',tx,kind==='columns'?.43:ground-(kind==='burst'?.16:.10),a.radius||(a.width||.14)/2,a.duration||(kind==='burst'?1.05:.57),a,{h:kind==='columns'?.86:kind==='burst'?.32:.20})}
 else if(kind==='slowZone'||kind==='pullZone'||kind==='movingZone'){makeHazard('zone',t,ground-.13,a.radius||.10,a.duration||2,a,{h:.26,dx:kind==='movingZone'?.12*dir:0,pull:kind==='pullZone'?.07:0,slow:kind==='slowZone'})}
}
function updateStageHazards(dt,w,h){for(let i=stageHazards.length-1;i>=0;i--){let q=stageHazards[i];if(elapsed>=q.until){q.el.remove();stageHazards.splice(i,1);continue}q.x+=q.dx*dt;q.y+=q.dy*dt;drawHazard(q);if(q.kind==='warning')continue;let ph=player.offsetHeight/h,py=ground-z-ph*.5,inside=Math.abs(x-q.x)<q.r+player.offsetWidth/w*.27&&Math.abs(py-q.y)<(q.h||.1)*.5+ph*.35;if(inside&&!whaleActive()&&q.pull)x=arenaX(x+Math.sign(q.x-x)*q.pull*dt);if(inside&&!whaleActive()&&q.slow&&target!==null)x-=Math.sign(target-x)*.06*dt;if(inside&&!whaleActive()&&elapsed>=immuneUntil){if(q.shock&&boss&&elapsed>= (boss.shockUntil||0)){boss.shockUntil=elapsed+q.shock;popup('감전 · 이동 속도 감소','#fff4a2')}immuneUntil=elapsed+HIT_COOLDOWN;hit('bossAttack',false,q.damage);if(mode!=='running')return}}}
function beginBossMove(b,kind,dest,wind=.34){const m=b.stageConfig.motion,air=kind==='hop'||kind==='slam'||kind==='dive',duration=air?m.air:Math.max(.45,Math.abs(dest-b.x)/m.dash);b.move={kind,from:b.x,to:arenaX(dest),baseZ:b.z,start:elapsed+wind,duration,height:air?m.hop*(kind==='dive'?1.1:1):0};b.d=Math.sign(dest-b.x)||b.d;b.nextMoveAt=elapsed+wind+duration+m.step/(1+.15*(b.engine.phase-1));b.el.classList.toggle('boss-motion-prep',wind>0)}
function advanceBossMotion(b,dt){const m=b.stageConfig.motion,phase=b.engine.phase,pace=1+.14*(phase-1),dist=x-b.x,hover=0;
 if(b.move){const q=b.move;if(elapsed<q.start){b.el.classList.add('boss-motion-prep');return}b.el.classList.remove('boss-motion-prep');const t=Math.max(0,Math.min(1,(elapsed-q.start)/q.duration));b.x=arenaX(q.from+(q.to-q.from)*(t*t*(3-2*t)));b.z=Math.max(0,hover+q.height*Math.sin(Math.PI*t));b.el.classList.toggle('boss-leaping',q.height>0);b.el.classList.toggle('boss-rushing',q.height===0);if(t>=1){b.move=null;b.el.classList.remove('boss-leaping','boss-rushing');if(q.height>0){bossPuff(b.x,b.z,b.c.hex);if(q.kind==='slam'||q.kind==='dive'){for(const d of [-1,1])makeHazard('wave',b.x,ground-.035,.036,.9,{damage:10+phase*2},{dx:d*.38,h:.065})}}}return}
 b.z=hover;if(elapsed>=b.nextMoveAt&&!b.engine.active){const k=b.moveIndex++%3;let d=Math.sign(dist)||b.d||1,dest;if(k===1){dest=arenaX(b.x-d*.28);if(Math.abs(dest-b.x)<.12)dest=arenaX(b.x+d*.32);beginBossMove(b,'dash',dest,.32)}else{dest=arenaX(x+d*.13);if(Math.abs(dest-b.x)<.14)dest=arenaX(b.x+d*.32);if(Math.abs(dest-b.x)<.14)dest=arenaX(b.x-d*.32);beginBossMove(b,k===2&&(b.stageConfig.id===8||b.stageConfig.id===10)?'slam':'hop',dest,.38)}return}
 if(Math.abs(dist)>.28)b.d=Math.sign(dist);else if(Math.abs(dist)<.15)b.d=-Math.sign(dist||b.d||1);else if(elapsed>=b.turnAt){b.d=-b.d;b.turnAt=elapsed+1.15}if(b.x<=4.405)b.d=1;if(b.x>=5.195)b.d=-1;b.x=arenaX(b.x+b.d*dt*m.speed*pace*(b.engine.active?.55:1))}
function crownAttack(b,a,targetX,targetZ){const yy=Math.max(.10,ground-b.z-b.el.offsetHeight/Math.max(1,game.clientHeight)*.88),dy=ground-targetZ-player.offsetHeight/Math.max(1,game.clientHeight)*.5-yy,dx=targetX-b.x,angle=Math.atan2(dy,Math.abs(dx)<.035?(.035*(Math.sign(dx)||b.d||1)):dx);for(let i=0;i<a.count;i++){const theta=angle+(i-(a.count-1)/2)*a.spread,orb=makeHazard('orb',b.x,yy,.019+(b.stageConfig.id===8?.004:0),2.3,a,{dx:Math.cos(theta)*a.speed,dy:Math.sin(theta)*a.speed,h:.048});orb.el.classList.add('crown-orb');orb.el.style.setProperty('--shot-angle',theta+'rad')}}
function updateRaidWave(b){if(elapsed<b.nextWaveAt)return;b.nextWaveAt+=10;b.waveCount++;const colors=regionColors[b.stageConfig.id];for(let i=0;i<10;i++){const left=i%2===0,xx=left?4.38+Math.floor(i/2)*.035:5.22-Math.floor(i/2)*.035;spawnEnemy(null,xx,{color:colors[i%colors.length],hex:b.c.hex},true)}popup('적 듀미 10마리 등장!',b.c.hex)}
function raidStompContact(b,h,w){return bossStompAttack(b,w,bossVisualSize(b,w,h,player.offsetWidth*b.stageConfig.scale),b.z+b.el.offsetHeight/h,10)}
function updateRaidCounter(b){
 if(b.counter&&elapsed>=b.counter.at){const q=b.counter;b.counter=null;makeHazard('zone',q.x,q.y,.105,.65,q.a,{h:.30})}
}
function updateStageBoss(dt,w,h,prevFoot,slammed){if(bossNoticeUntil&&elapsed>=bossNoticeUntil){$('bossNotice').hidden=true;bossNoticeUntil=0}if(!boss&&!stageBossWon&&journey&&x>=BOSS_GATE&&shipStart===null&&shipAt===null)spawnStageBoss();if(!boss?.stageConfig)return;let b=boss,c=b.stageConfig;updateRaidWave(b);if(b.skillVisuals)b.skillVisuals=b.skillVisuals.filter(v=>{if(elapsed>=v.end){v.el.remove();return false}return true});b.el.classList.toggle('guardian-shield',b.guardUntil>elapsed);if(elapsed>=b.freezeUntil){if(b.extraDash&&elapsed>=b.extraDash.at){const a=b.extraDash.attack,d=x>=b.x?1:-1;b.extraDash=null;beginBossMove(b,'dash',arenaX(b.x+d*.42),0);makeHazard('wave',b.x,ground-.065,.08,.8,a,{dx:d*.72,h:.14})}updateRaidCounter(b);advanceBossMotion(b,dt*(1));for(const e of DumiExpansion.step(b.engine,elapsed,x-cam))stageAttack(e)}setImage(b.el.firstElementChild,bossArt(c.id,b.d));b.el.firstElementChild.style.scale=b.d>0?'-1 1':'1 1';const size=bossVisualSize(b,w,h,player.offsetWidth*c.scale);b.x=Math.max(4.3+size/w*.46,Math.min(5.3-size/w*.46,b.x));b.el.style.left=(b.x-cam)*100+'%';b.el.style.bottom='calc('+((1-ground+b.z)*100)+'% - var(--boss-foot-pad,0px))';updateStageHazards(dt,w,h);if(mode!=='running'||!boss||elapsed<(b.introUntil||0))return;bossSafeLanding(b,w,size);const foot=(ground-z)*h,eh=b.el.offsetHeight,by=(ground-b.z)*h,contact=enemyCollision({dx:(b.x-x)*w,pw:player.offsetWidth,ew:size,prevFoot,foot,enemyTop:by-eh,playerTop:foot-player.offsetHeight,ground:by,descending:vy<=0});if(contact!=='side')b.contactStunRolled=false;if(!playerStunned()&&contact==='stomp'&&!slamActive&&!slammed&&foot>prevFoot+.05){raidStompContact(b,h,w)}else if(contact==='side')bossContactHit(b,'bossAttack',12)}

const platforms=[{x:.17,z:.11,w:.13},{x:.30,z:.22,w:.115},{x:.43,z:.33,w:.11},{x:.72,z:.13,w:.15},{x:1.17,z:.12,w:.16},{x:1.33,z:.24,w:.14},{x:1.49,z:.36,w:.13},{x:2.05,z:.16,w:.18},{x:2.26,z:.29,w:.16},{x:2.84,z:.12,w:.13},{x:2.99,z:.24,w:.13},{x:3.14,z:.36,w:.13},{x:3.76,z:.19,w:.22},{x:4.18,z:.11,w:.16},{x:4.36,z:.23,w:.14},{x:4.55,z:.35,w:.14}].map((p,i)=>({...p,baseX:p.x,dx:0,amp:.017+(i%3)*.004,rate:.65+(i%4)*.09,sign:i%2?-1:1}));
function standingPlatform(xx,zz,half=.025){return platforms.find(p=>Math.abs(p.x-xx)<p.w/2+half&&Math.abs(p.z-zz)<.001)||null}
function platformSupport(xx,zz,half=.025){return standingPlatform(xx,zz,half)?.z||0}
function updatePlatforms(t,w){const rider=grounded?standingPlatform(x,z,player.offsetWidth/w*.25):null;const passengers=enemies.map(e=>e.vy===0?standingPlatform(e.x,e.z,e.el.offsetWidth/w*.25):null);platforms.forEach((p,i)=>{const nx=p.baseX+p.sign*p.amp*Math.sin(t*p.rate);p.dx=nx-p.x;p.x=nx;$('stone'+i).style.left=(p.x*100)+'%'});if(rider)x+=rider.dx;enemies.forEach((e,i)=>{if(passengers[i])e.x+=passengers[i].dx})}
function resetPlatforms(){platforms.forEach(p=>{p.x=p.baseX;p.dx=0});drawPlatforms()}
function platformLanding(xx,previous,next,half=.025){let land=next<=0?0:null;for(const p of platforms)if(Math.abs(p.x-xx)<p.w/2+half&&previous>=p.z-.002&&next<=p.z&&(land===null||p.z>land))land=p.z;return land}
function drawPlatforms(){ $('platforms').innerHTML=platforms.map((p,i)=>'<div id="stone'+i+'" class="stone-platform" style="left:'+(p.x*100)+'%;width:'+p.w*100+'%;bottom:'+((1-ground+p.z)*100)+'%"><i></i><i></i><i></i></div>').join('')}
const src=(i,d,h=false,c='green')=>DumiCollection.image(i,d,c,h);
const jobSprites=[0,1,2,3].map(i=>DumiCollection.image(i,1));
function battleJob(form,color){
 return color==='green'?jobSprites[form]:color&&!color.startsWith('hidden-')?src(form,1,false,color):null
}
function showBattleHero(form,color,angle,hurt){
 const art=battleJob(form,color);
 setImage($('avatar'),art||src(form,1,false,color));
 setImage(sprite,art||src(form,[0,1,2,3,4,3,5,1][angle],hurt,color));
 const right=angle===5||angle===7||(art&&angle===6);
 sprite.style.scale=right?'-1 1':'1 1'
}
const setImage=(el,url)=>{if(el.getAttribute('src')!==url)el.setAttribute('src',url)};
const setText=(el,value)=>{const v=String(value);if(el.textContent!==v)el.textContent=v};
const rushFrames=[["<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"146.408 71.867 66.611 47.588\"><path d=\"M181.16,77.82c.17,1.44-1.73,2.08-1.46,4.23.22,1.68,2.44,2.98,4.19,3.05,2.18.09,3.88-1.36,4.2-3.52.08-.55.11-1.06.58-1.41,8.16,3.89,13.93,11.94,14.54,21.08.32,4.81-1.42,10.07-4.87,13.2,0-.15-.07-.27-.15-.29-.1-.02-.26,0-.4.05-1.86.59-3.74.59-5.69.57-5.31-.05-10.86-1.61-12-7.3l-1.09,3.31c-.76,2.29-1.84,4.33-3.42,6.07-.36.39-1,.86-1.55,1.13-2.04.98-4.21.39-5.05-1.6-1.65-3.91.12-9.12,3.32-12.09.88-.82,1.69-1.56,2.46-2.47.71-.84,1.57-1.49,2.02-2.61-3.92,3.32-8.25,5.42-13.28,4-1.32-.37-2.54-1.18-3.63-2.14-2.56-2.24-4.05-5.42-3.63-8.87.33-2.71,1.78-4.94,3.6-6.94s3.96-3.37,6.23-4.69c.31-.18.61-.22.86-.23l.24,1.41c.24,1.4,4.26,2.15,7.29-.6.89-.8,1.42-1.76,1.4-2.99,1.06-.21,1.97-.15,2.92-.24-.19-.18-.31-.22-.36-.33l2.73.22ZM164.5,86.6c-.03-.5-.33-.95-.62-1.12-.36-.23-.91-.25-1.31,0-2.53,1.62-3.2,5.2-1.9,5.95,1.4.81,3.98-2.05,3.83-4.83ZM176.88,98.92l-.09.09.09.09.09-.09-.09-.09Z\" fill=\"#c1edd2\" />\n            <path d=\"M198.34,114.45c-2.24,2.03-5.21,2.9-8.25,2.89l-10.75-.02c-1.24,0-2.51.1-3.75-.46,1.58-1.74,2.66-3.78,3.42-6.07l1.09-3.31c1.14,5.69,6.7,7.25,12,7.3,1.95.02,3.82.02,5.69-.57.14-.04.3-.08.4-.05.07.02.14.15.15.29Z\" fill=\"#93dbaf\" />\n            <path d=\"M168.98,116.38c-.38.05-.77-.1-1.07-.41l-1.96-2c-1.65-2.31-2.36-5.43-2.54-8.27-.05-.85-.34-1.72.09-2.5,5.03,1.43,9.36-.68,13.28-4-.45,1.13-1.31,1.77-2.02,2.61-.77.91-1.58,1.65-2.46,2.47-3.2,2.97-4.97,8.19-3.32,12.09Z\" fill=\"#91daae\" />\n            <path d=\"M188.67,80.18c-.47.34-.5.86-.58,1.41-.32,2.16-2.03,3.61-4.2,3.52-1.74-.07-3.97-1.38-4.19-3.05-.28-2.14,1.62-2.79,1.46-4.23.84.07,1.43-1.54,3.27-2.92.98-.73,2.17-.51,2.79.49,1.46,2.35.65,4.4,1.45,4.78Z\" fill=\"#cbf0d8\" />\n            <path d=\"M178.43,77.6c.05.11.18.15.36.33-.95.09-1.86.02-2.92.24.02,1.23-.51,2.18-1.4,2.99-3.04,2.75-7.05,2-7.29.6l-.24-1.41,4.22-6.33c.4-.6.83-1.05,1.38-1.13,2.09-.3,2.97,2.33,3.37,4.73h2.53Z\" fill=\"#cbf0d8\" />\n            <path d=\"M190.09,117.34s-.06.16-.19.16h-10.36c-.14,0-.21-.11-.2-.19l10.75.02Z\" fill=\"#c1edd2\" />\n            <path d=\"M164.5,86.6c.15,2.78-2.43,5.64-3.83,4.83-1.3-.75-.63-4.33,1.9-5.95.4-.26.95-.23,1.31,0,.28.18.59.62.62,1.12Z\" fill=\"#090b09\" />\n            </svg>","<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"208.561 71.840 66.611 47.588\"><path d=\"M242.79,82.52c.06.3.03.62-.22.87l-1.9,1.93c-.87.89-.59,2.19.34,3.02,1.75,1.57,4.49,1.92,6.46.49s1.47-4.33,2.91-4.05c3.31,1.23,6.96,3.9,9.45,6.6,4.48,4.85,7.23,11.76,5.33,18.21-.49,1.67-1.34,3.16-2.52,4.3-6.24,2.25-11.93.23-16.41-4.57l-1.92-2.05c-.45,3.16-1.31,6.19-3.21,8.7-.25.33-.44.67-.58.9l-1.16.84c-1.78,1.29-4.01.78-5.27-1.05-1.05.96-2.15,1.2-3.56.98-3.73-.59-5.14-8.83-4.57-12.51.8,2.27,2.17,4.26,3.73,6.13,1.08,1.28,2.11,2.45,3.65,3.34-.34-2.19-.03-4.2.67-6.22.79-2.3,2.23-4.01,3.68-6.1-2.56,1.41-4.76,2.59-7.48,2.8-1.42.15-2.8-.04-4.11-.19-2.11-.54-3.91-1.75-5.43-3.36-3.67-3.91-3.67-9.64.38-13.24.72-.64,1.29-1.35,2.17-1.83,1.41-.78,2.71-1.81,4.25-2.13l.27,1.05c.16.66.92,1.12,1.57,1.32,1.74.53,3.38-.04,4.87-.91s2.33-2.11,2.21-3.8c1.86-.03,5,.12,6.39.53ZM225.39,88.34c-.36-.26-.88-.31-1.31-.08-2.63,1.41-3.64,4.88-2.47,5.69,1.76,1.22,5.52-4.33,3.78-5.61ZM238.03,102.2c0-.09-.07-.16-.16-.16s-.16.07-.16.16.07.16.16.16.16-.07.16-.16Z\" fill=\"#c1edd2\" />\n              <path d=\"M262.65,113.9c-.06.24-.21.52-.46.74-2.39,2.11-5.39,2.71-8.45,2.71l-9.3-.02c-1.3,0-2.62.05-3.91-.44.14-.23.33-.57.58-.9,1.9-2.51,2.76-5.54,3.21-8.7l1.92,2.05c4.49,4.79,10.18,6.82,16.41,4.57Z\" fill=\"#91daae\" />\n              <path d=\"M250.38,84.79c-1.44-.28-.94,2.62-2.91,4.05s-4.71,1.08-6.46-.49c-.93-.84-1.21-2.14-.34-3.02l1.9-1.93c.25-.25.28-.57.22-.87,1.06.31,2.41-2.21,4.77-2.52.67-.09,1.49.5,1.77,1.06.94,1.86-.31,3.22,1.04,3.73Z\" fill=\"#cbf0d8\" />\n              <path d=\"M236.4,81.99c.12,1.68-.78,2.97-2.21,3.8s-3.14,1.45-4.87.91c-.65-.2-1.41-.65-1.57-1.32l-.27-1.05c.67-.77,1.07-1.75,1.66-2.71l1.12-1.8c.64-1.03,1.28-2.11,2.33-2.75,1.9-1.17,3.59,1.78,3.81,4.92Z\" fill=\"#cbf0d8\" />\n              <path d=\"M225.98,105.14c.14,0,.15-.16.13-.24,1.32.15,2.69.34,4.11.19,2.73-.22,4.93-1.4,7.48-2.8-1.45,2.09-2.89,3.8-3.68,6.1-.69,2.03-1.01,4.03-.67,6.22-1.54-.9-2.57-2.06-3.65-3.34-1.56-1.87-2.93-3.86-3.73-6.13Z\" fill=\"#91daae\" />\n              <path d=\"M253.73,117.35s-.06.16-.19.16h-8.91c-.13,0-.21-.11-.2-.18l9.3.02Z\" fill=\"#c1edd1\" />\n              <path d=\"M225.39,88.34c1.74,1.28-2.02,6.82-3.78,5.61-1.17-.81-.15-4.27,2.47-5.69.43-.23.95-.18,1.31.08Z\" fill=\"#090b09\" />\n              </svg>","<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"270.728 71.858 66.611 47.588\"><path d=\"M310.62,88.55c5.53.8,11.89,3.01,15.5,7.46,3.96,4.87,3.97,11.16.79,16.27-.54-.16-.84.22-1.26.4-5.64,2.42-15.36,2.94-17.84-3.4.03,3.32-1.72,6.37-4.67,8.1.11.14.29.19.44.27-.81,0-1.48.24-2.34.51-1.47.47-3.38.45-4.31-.76-1.32-1.7-.78-4.11.58-5.92,1.48-1.97,3.63-3.16,5.84-4.13-1.78.11-3.38.88-4.77,1.96-2.53,1.98-5.28,3.36-8.67,3.82.94.43,1.72.8,2.3,1.65l1.33,1.39c.23.24.34.46.33.73-1.17,1.43-3.31,2-5.03,1.07-1.85-1-2.86-2.9-2.84-4.98-5.13-1.25-8.56-6.19-6.55-11.18.45-1.13.89-2.31,1.68-3.23l2.44-2.85,3.18-2.62c.47.15.76.48,1.15.84,1.31,1.18,5.73.12,7.55-2.71.33-.52.22-1.44.21-1.94,2.14-.75,4.37-1.13,6.59-1.25-.06.09-.01.27.17.28l1.11.07-2.42,2.27c-.52.49-.82,1.19-.68,1.92.48,2.55,5.24,3.25,7.49,1.42,1.55-1.26,2.1-3.66,2.71-5.47ZM284.87,98.87c-.42-.2-.97-.18-1.37.13-2.33,1.87-2.77,5.51-1.5,6.02,2.16.86,4.83-5.19,2.86-6.15Z\" fill=\"#c1edd2\" />\n              <path d=\"M326.91,112.28l-.62,1c-1.67,2.69-4.5,4.27-7.69,4.36l-4.27.12c-.54.01-.87-.01-1.38-.02l-9.36-.1c-.15-.08-.33-.13-.44-.27,2.95-1.73,4.7-4.78,4.67-8.1,2.48,6.34,12.2,5.81,17.84,3.4.42-.18.72-.55,1.26-.4Z\" fill=\"#93dbaf\" />\n              <path d=\"M310.62,88.55c-.61,1.81-1.16,4.22-2.71,5.47-2.25,1.82-7.01,1.12-7.49-1.42-.14-.73.16-1.43.68-1.92l2.42-2.27-1.11-.07c-.18-.01-.23-.19-.17-.28l1.77-.09c1.25-.98,2.55-1.88,4.11-2.28.97-.25,2.11.51,2.26,1.43l.24,1.45Z\" fill=\"#cbf0d8\" />\n              <path d=\"M295.65,89.3c.01.51.12,1.43-.21,1.94-1.82,2.83-6.23,3.89-7.55,2.71-.39-.35-.68-.69-1.15-.84,1.13-2.19,4.1-8.07,5.73-8.5,1.82-.48,3.12,2.54,3.18,4.68Z\" fill=\"#cbf0d8\" />\n              <path d=\"M296.94,117.4c-1.07.21-2.12-.13-3.07-.5.01-.27-.1-.49-.33-.73l-1.33-1.39c-.58-.85-1.36-1.22-2.3-1.65,3.39-.46,6.14-1.85,8.67-3.82,1.39-1.08,2.99-1.85,4.77-1.96-2.22.97-4.36,2.16-5.84,4.13-1.36,1.81-1.89,4.22-.58,5.92Z\" fill=\"#93dbaf\" />\n              <path d=\"M284.87,98.87c1.97.96-.7,7.01-2.86,6.15-1.27-.5-.84-4.14,1.5-6.02.39-.31.95-.34,1.37-.13Z\" fill=\"#090b09\" />\n            </svg>","<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"336.048 71.811 66.611 47.588\"><path d=\"M400.34,111.87c-.4-.14-.72.04-1.1.17-1.71.59-3.4.85-5.22,1-7,.54-13.75-.54-20.57-2.77,1.21,1.24,2.4,2.12,2.91,3.67.57,1.48.14,2.21-.25,3.38-.38,0-.49.26-.85.48-2.23,1.32-5.02.16-7.39-.64-.03-.26-.18-.37-.41-.5-2.92-1.7-4.78-5.02-2.89-7.18.63-.73,1.62-.88,2.66-1.11-.7-.39-1.43-.63-2.26-.87-3.51,2.52-7.51,3.88-11.7,4.47s-9.42-.34-12.86-3.06l-1.98-2.01c-1.51-1.91-1.76-4.31-.86-6.51.57-1.38,1.48-2.46,2.51-3.51l1.18-1.2c.94-.96,2.02-1.77,3.23-2.26.54.48,1.17,1.16,2.07,1.16,2.39,0,4.78-1.15,6.15-3.09l.4-1.26,2.21-.36c1.01.95-.97,1.35-.83,2.8.21,2.05,4.54,3.26,7.23,1.42,1.33-.91,1.83-2.5,2.19-4l2.14-.06c.22,0,.25-.27.19-.38l2,.17,2.92.18,9.81,1.53c3.46.8,6.74,1.85,9.94,3.34,2.86,1.33,6.73,3.79,8.4,6.2l1.05,1.52c1.64,2.92,1.83,6.54-.02,9.3ZM343.52,97.5c-.25-.15-.7-.18-1.11.04-2.64,1.38-3.61,4.77-2.5,5.57,1.82,1.33,5.56-4.47,3.62-5.61Z\" fill=\"#c1edd2\" />\n            <path d=\"M400.34,111.87c-.14.21-.29.49-.51.76l-.83,1c-.79.66-1.61,1.36-2.57,1.8-2.82,1.29-5.84,1.79-8.95,1.81l-11.37.08c.38-1.16.82-1.9.25-3.38-.52-1.55-1.7-2.43-2.91-3.67,6.82,2.22,13.57,3.31,20.57,2.77,1.83-.14,3.52-.4,5.22-1,.38-.13.69-.31,1.1-.17Z\" fill=\"#93dbaf\" />\n            <path d=\"M366.24,89.62c.06.11.03.38-.19.38l-2.14.06c-.36,1.51-.85,3.09-2.19,4-2.69,1.83-7.02.62-7.23-1.42-.15-1.45,1.84-1.84.83-2.8.24-.04.71.11.98-.11l3.73-2.99c.67-.53,1.61-.69,2.38-.33,1.38.64,1.3,1.96,1.68,3.21h2.13Z\" fill=\"#cbf0d8\" />\n            <path d=\"M353.12,90.21l-.4,1.26c-1.37,1.94-3.76,3.09-6.15,3.09-.9,0-1.53-.68-2.07-1.16.26-.11.15-.58.25-.8l2.04-4.54c.46-1.02.98-2,1.76-2.77.88-.87,2.13-.76,2.88.21,1.05,1.35,1.59,3.09,1.68,4.71Z\" fill=\"#cbf0d8\" />\n            <path d=\"M367.88,117.15l-1.37-.11c-4.7-1-9.11-2.63-13.23-5.11,4.19-.59,8.18-1.95,11.7-4.47.83.24,1.56.49,2.26.87-1.04.24-2.03.39-2.66,1.11-1.89,2.17-.03,5.49,2.89,7.18.24.14.38.25.41.5Z\" fill=\"#93dbaf\" />\n            <path d=\"M343.52,97.5c1.94,1.14-1.79,6.94-3.62,5.61-1.11-.81-.14-4.2,2.5-5.57.41-.22.86-.19,1.11-.04Z\" fill=\"#090b09\" />\n          </svg>","<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"404.320 71.827 66.611 47.588\"><path d=\"M452.86,117.51c.01.06-.06.18-.2.18h-8.18c-.13,0-.21-.11-.2-.19h8.57Z\" fill=\"#c1edd2\" />\n          <path d=\"M434.79,86.76c.04.41-.16.75-.49,1.09l-1.24,1.29c-.81.84-.53,2.02.45,2.77,1.89,1.45,4.92,1.62,6.84-.03,1.17-1.01,1.59-2.67,1.87-4.04.52-.13.98.07,1.48.18,6.79,1.53,12.5,4.95,16.51,10.65,3.24,4.6,4.55,10.65,1.69,15.39-.12-.22-.28-.24-.35-.2l-.31.16c-5.32,1.97-14.15.14-17.66-4.6-.19,3.26-1.86,6.07-4.6,7.76l.62.27c-1.69-.01-3.45,1.54-6.04.73l-1.48-.89c.17-.41-.17-.78-.27-1.19-.49-2.06.38-3.96,1.72-5.56,1.41-1.7,3.36-2.58,5.36-3.58-1.7.22-3.11.95-4.6,1.65-3.08,1.46-6.23,2.47-9.54,2.71,2.65,1.41,3.59,3.87,5.79,5.54-.34.06-.62.29-.91.53-1.73,1.44-4.11,1.23-5.64-.43-1.42-1.53-2.12-3.53-2.16-5.68-2.33-.5-4.6-1.14-6.29-2.79l-2.22-2.18c-2.53-4.17-1.87-7.93,1.38-11.48,1.95-2.13,4.12-3.75,6.63-4.99.38,1.07,1.27,1.77,2.56,1.8,2.41.06,4.88-1.07,6.22-3.09.16-.24.04-.84.24-.96.65-.4,1.7.04,1.15-.54.57-.32,1.78-.18,3.3-.35ZM418.87,96.77c.06-.57-.22-1.07-.58-1.29-1.77-1.09-5.41,4.5-3.46,5.65,1.41.83,3.78-1.91,4.04-4.36Z\" fill=\"#c1edd1\" />\n            <path d=\"M461.9,114.07c-1.26,2.09-3.46,3.29-6.05,3.36l-2.99.08h-8.57s-4.68-.04-4.68-.04l-.62-.27c2.74-1.69,4.41-4.5,4.6-7.76,3.5,4.74,12.33,6.57,17.66,4.6l.31-.16c.08-.04.23-.02.35.2Z\" fill=\"#93dbaf\" />\n            <path d=\"M442.22,87.85c-.28,1.37-.7,3.03-1.87,4.04-1.92,1.65-4.95,1.48-6.84.03-.98-.75-1.25-1.93-.45-2.77l1.24-1.29c.33-.35.53-.69.49-1.09,1.47-.16,4.85-4.48,6.62-2.46.86.98,1.06,2.32.81,3.55Z\" fill=\"#cbf0d8\" />\n            <path d=\"M431.49,87.11c.55.58-.5.13-1.15.54-.2.12-.08.72-.24.96-1.35,2.02-3.81,3.15-6.22,3.09-1.29-.03-2.17-.74-2.56-1.8.12-.53.4-1.01.76-1.49l3.63-4.73c.49-.64,1.27-1.05,2.03-.94,1.61.22,2.36,2.38,2.58,4.27.41.1.87.14,1.17.11Z\" fill=\"#cbf0d8\" />\n            <path d=\"M432.09,117.31c-.52-.09-1.12-.1-1.55-.42-2.2-1.67-3.13-4.14-5.79-5.54,3.31-.24,6.45-1.25,9.54-2.71,1.49-.7,2.9-1.43,4.6-1.65-2,1-3.94,1.89-5.36,3.58-1.34,1.6-2.21,3.5-1.72,5.56.1.41.44.78.27,1.19Z\" fill=\"#93dbaf\" />\n            <path d=\"M418.87,96.77c-.26,2.45-2.62,5.19-4.04,4.36-1.96-1.15,1.69-6.74,3.46-5.65.36.22.64.73.58,1.29Z\" fill=\"#090b09\" />\n          </svg>","<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"469.724 71.885 66.611 47.588\"><path d=\"M511.75,117.52c.01.05-.06.17-.2.17h-7.82c-.13,0-.21-.11-.19-.18h8.21Z\" fill=\"#cbf0d8\" />\n      <path d=\"M504.33,78.58c-.31,1.36-1.76,2.11-1.16,4.01.27.85.86,1.56,1.74,2.06,1.75.98,3.85.94,5.32-.55.72-.73.88-1.86,1.14-2.84l1.28.21c1.38.23,5.16,3.16,6.41,4.66l1.93,2.31c1.92,2.29,3.16,4.84,4.17,7.69,1.5,4.24,1.7,8.91.02,13.1-.8,2-1.83,3.8-3.45,5.02-6.69,1.65-16.97,1.09-18.19-6.93-.83,2.7-1.53,5.14-2.95,7.42l-1.67,2.36c-.84.47-1.61,1.21-2.67,1.29-1.76.37-3.18-.54-3.94-1.94.07-.03.1-.19.05-.32-1.53-3.8.41-8.79,3.44-11.8,1.5-1.49,3-2.83,4.18-4.76l-3.98,2.61c-2.79,1.46-6.02,2.04-9.03,1.07-3.98-1.29-7.43-5.76-7.27-10.15.11-3.05,1.7-5.7,3.81-7.79s4.15-3.72,6.77-4.74l-.02,1.41c.34,1.15,1.5,1.76,2.71,1.72,2.68-.1,6.17-2.28,5.97-5.15h3.14c.2-.01.24-.28.17-.39.39,0,.71.13,1.09.25.24.07.72-.18.97.19ZM485.6,91.54c2.6-1.77,3.09-5.29,1.62-5.91-.35-.15-.82-.12-1.23.16-2.39,1.63-3.12,5.19-1.69,5.84.4.18.9.18,1.3-.09ZM500.24,99.29c0-.09-.07-.16-.16-.16s-.16.07-.16.16.07.16.16.16.16-.07.16-.16Z\" fill=\"#c2edd2\" />\n            <path d=\"M521.74,114.24c-.41.66-1.04,1.22-1.82,1.58-2.52,1.54-5.34,1.71-8.16,1.71h-8.21c-1.51-.02-3.23.01-4.62-.43l1.67-2.36c1.42-2.28,2.12-4.72,2.95-7.42,1.22,8.02,11.5,8.58,18.19,6.93Z\" fill=\"#93dbaf\" />\n            <path d=\"M492.32,116.44c-1.47-.42-2.37-1.69-3.15-2.98-1.34-2.23-1.88-4.73-2.14-7.32l-.04-2.91c3.01.98,6.24.4,9.03-1.07l3.98-2.61c-1.18,1.92-2.68,3.27-4.18,4.76-3.03,3.01-4.97,8-3.44,11.8.05.13.02.29-.05.32Z\" fill=\"#91daae\" />\n            <path d=\"M512.66,81.46l-1.28-.21c-.26.98-.42,2.11-1.14,2.84-1.47,1.49-3.57,1.53-5.32.55-.88-.49-1.47-1.21-1.74-2.06-.6-1.9.85-2.65,1.16-4.01l2.73-3.04c.53-.59,1.12-.91,1.86-.85,1.81.16,2.47,3.12,2.45,5.3,0,1.23.83.82,1.28,1.48Z\" fill=\"#cbf0d8\" />\n            <path d=\"M502.27,78.14c.07.12.03.38-.17.38h-3.14c.19,2.89-3.3,5.07-5.97,5.17-1.21.05-2.38-.57-2.71-1.72l.02-1.41,3.62-5.65c.46-.71,1.13-1.54,2-1.63,1.79-.16,2.82,2.7,3.12,4.87l3.23-.02Z\" fill=\"#cbf0d8\" />\n            <path d=\"M485.6,91.54c-.39.27-.89.27-1.3.09-1.43-.65-.69-4.21,1.69-5.84.4-.28.88-.3,1.23-.16,1.47.62.97,4.15-1.62,5.91Z\" fill=\"#090b09\" />\n            </svg>"],["<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"148.029 191.813 69.651 53.321\"><path d=\"M173.75,201.65c-.11.38-.37.58-.72.89-1.15,1.04-1.9,2.82-1.13,4.31.73,1.4,2.42,2.08,4.06,2.1,3.89.04,7.43-2.33,8.98-5.79,11.02,3.53,20.01,12.52,20.61,24.4.22,4.33-.87,8.49-3.31,11.95-.38.54-.73,1.02-1.28,1.14-3.55.84-7.24,1.15-10.88.18-4.08-1.09-6.11-3.08-8.37-6.41,0-1.34-.39-2.67-.73-4.05-.84-2.06-1.46-4.06-2.05-6.22-.14.02-.28.04-.39-.03-2.91,2.87-6.53,5.09-10.56,5.67-2.43-.81-4.43-2.28-5.88-4.48-4.38-6.68-.87-15.59,4.86-20.57,1.96-1.7,4.35-2.68,6.78-3.08ZM169.45,204.27c-1.26.57-2.67,1.24-3.36,2.33-.58.92-.25,2.24-.21,3.26,2.93-.98,4.3-2.64,3.57-5.59ZM167.79,211.48c-.31-.22-.92-.33-1.32-.07-2.62,1.73-3.29,5.34-1.94,6.18,1.82,1.13,5.29-4.66,3.26-6.11Z\" fill=\"#7dc99c\" />\n        <path d=\"M181.71,234.42c0,2.57-.49,5.2-1.88,7.47-.3.48-.86.78-.89,1.32-.47-.03-2.36,1.53-6.68.66-1.3-.26-2.15-1.22-2.3-2.51l-.24-2.04c.21-2.84,1.18-5.67,3.11-7.89l3.14-3.61c1.03-1.18,2-2.33,2.58-3.72.11.07.24.05.39.03.59,2.16,1.21,4.17,2.05,6.22.34,1.38.73,2.71.73,4.05Z\" fill=\"#a6e0b9\" />\n        <path d=\"M184.94,203.16c-1.55,3.45-5.09,5.83-8.98,5.79-1.64-.02-3.32-.7-4.06-2.1-.78-1.49-.02-3.27,1.13-4.31.35-.31.61-.51.72-.89,1.63-.83,3.28-1.77,4.66-3.06,1.64-1.66,1.82-3.85.21-5.76,1.85-.15,3.17.74,4.38,1.85,2.36,2.18,3.27,5.54,1.95,8.48Z\" fill=\"#b9e8c7\" />\n        <path d=\"M200.96,240.65c-1.57,1.78-4.9,2.48-7.57,2.67-4.86.35-9.67.16-14.44-.1.03-.55.59-.84.89-1.32,1.39-2.28,1.89-4.9,1.88-7.47,2.27,3.33,4.3,5.32,8.37,6.41,3.63.97,7.33.66,10.88-.18Z\" fill=\"#53a270\" />\n        <path d=\"M169.72,239.32c-2.12-2.39-2.46-6.4-1.73-9.54,4.02-.58,7.64-2.8,10.56-5.67-.58,1.39-1.55,2.54-2.58,3.72l-3.14,3.61c-1.93,2.21-2.9,5.04-3.11,7.89Z\" fill=\"#53a270\" />\n        <path d=\"M167.79,211.48c2.04,1.44-1.44,7.24-3.26,6.11-1.35-.84-.68-4.44,1.94-6.18.4-.26,1.01-.15,1.32.07Z\" fill=\"#020503\" />\n        <path d=\"M169.45,204.27c.73,2.96-.64,4.61-3.57,5.59-.05-1.02-.38-2.34.21-3.26.69-1.09,2.1-1.76,3.36-2.33Z\" fill=\"#c7eccd\" />\n      </svg>","<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"209.134 191.496 69.651 53.321\"><path d=\"M233.95,206.72c-.76.55-1.42,1.23-1.94,1.96-1.04,1.48-.72,3.38.81,4.42,3.65,2.51,10.41-.03,12.21-5.01,9.77,2.22,18.78,8.74,21.57,18.56,1.4,4.94.88,10.91-2.8,14.08-4.13,1.03-8.42,1.03-12.56-.23-3.49-1.06-6.32-3.22-8.46-6.14-.17-.23-.3-.33-.51-.33-.1-1.23-1.81-3.91-2.26-6.38l-.37-.04c-2.95,1.66-8,4.56-10.85,4-5.72-1.12-9.34-6.48-7.85-12.31.99-3.87,3.19-7.37,6.26-9.98,1.95-1.66,4.38-2.35,6.76-2.6ZM229.27,212.42c.44-.97.15-2.08-.07-3.05-1.18.53-2.54,1.13-3.13,2.24-.48.9-.02,2.12.22,3.05,1.11-.58,2.44-1.06,2.97-2.23ZM228.74,217.18c-.04-.55-.35-.95-.74-1.13-.37-.17-.88-.13-1.3.17-2.3,1.65-2.82,5.07-1.56,5.71s3.8-1.89,3.6-4.75Z\" fill=\"#7dc99c\" />\n          <path d=\"M245.03,208.09c-1.8,4.98-8.56,7.53-12.21,5.01-1.52-1.05-1.85-2.95-.81-4.42.52-.74,1.18-1.41,1.94-1.96,1.35-.98,2.87-1.67,4.09-2.82,1.73-1.62,1.88-3.75.18-5.81,2.47-.07,4.34,1.44,5.72,3.21,1.52,1.95,1.94,4.42,1.09,6.79Z\" fill=\"#b9e8c7\" />\n          <path d=\"M242.27,234.03c.26,3.27-1.55,6.62-4.09,8.47-1.84,1.33-4.69,1.82-6.8.68-1.26-.68-1.14-2.54-.93-3.62.54-2.77,1.89-5.17,3.95-7.19l3.31-2.77c.75-.63,1.48-1.18,1.92-1.99l.37.04c.45,2.47,2.17,5.15,2.26,6.38Z\" fill=\"#a6e0b9\" />\n          <path d=\"M263.81,240.73c-1.57,1.35-3.61,2-5.81,2.19-4.98.43-9.88.32-14.9.12l-4.92-.54c2.54-1.84,4.36-5.19,4.09-8.47.21,0,.35.1.51.33,2.14,2.92,4.97,5.08,8.46,6.14,4.14,1.25,8.43,1.26,12.56.23Z\" fill=\"#53a270\" />\n          <path d=\"M230.45,239.56c-1.53-1.62-2.1-3.92-1.8-6.2.08-.62.21-1.19.13-1.75,2.85.56,7.9-2.34,10.85-4-.44.81-1.17,1.36-1.92,1.99l-3.31,2.77c-2.06,2.01-3.41,4.42-3.95,7.19Z\" fill=\"#53a270\" />\n          <path d=\"M228.74,217.18c.2,2.86-2.31,5.41-3.6,4.75s-.74-4.06,1.56-5.71c.42-.3.93-.34,1.3-.17.39.18.7.57.74,1.13Z\" fill=\"#020503\" />\n          <path d=\"M229.27,212.42c-.53,1.17-1.86,1.65-2.97,2.23-.24-.93-.7-2.15-.22-3.05.59-1.11,1.95-1.71,3.13-2.24.22.97.51,2.08.07,3.05Z\" fill=\"#c7eccd\" />\n        </svg>","<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"267.771 191.798 69.651 53.321\"><path d=\"M293.05,212.55c-.09.34-.38.41-.73.64-1.26.81-2.56,2.1-2.49,3.75.07,1.89,1.8,3.08,3.64,3.34,4.48.63,8.81-1.99,10.64-6.06,5.4.54,10.59,2.37,15.1,5.45,5.21,3.56,8.85,9.79,7.65,16.08-.41,2.14-1.5,4.03-3.1,5.33-.03-.18-.19-.21-.37-.12-5.82,1.35-11.92.92-17.21-1.92-1.5-.8-2.74-1.83-3.96-2.84-1.11-.91-1.68-2.39-2.38-3.69-.19-.03-.29.14-.33.19-.12-.26-.5-.08-.3.2-.06.03-.19.1-.26.09-.6-.11-4.93,3.06-9.2,4.27-1.19.34-2.73.04-3.83-.2-5.41-1.23-9.03-6.48-7.44-11.94,1.21-4.17,3.88-7.81,7.4-10.34,2.15-1.55,4.69-2.1,7.17-2.23ZM287.47,218.47c.59-.99.31-2.27.11-3.25-1.18.52-2.54,1.08-3.21,2.13-.61.97-.48,2.42-.27,3.47,1.32-.43,2.65-1.17,3.36-2.35ZM286.56,223.7c0-.62-.34-1.13-.77-1.34-.33-.16-.93-.17-1.35.13-2.26,1.62-3,5.05-1.73,5.77,1.43.81,3.87-1.93,3.84-4.56Z\" fill=\"#7eca9c\" />\n          <path d=\"M304.1,214.22c-1.82,4.07-6.15,6.69-10.64,6.06-1.85-.26-3.57-1.45-3.64-3.34-.06-1.65,1.23-2.94,2.49-3.75.35-.23.63-.29.73-.64,1.66-.7,3.39-1.52,4.69-2.81,1.39-1.54,1.44-3.26.14-5.19,4.6.28,7.96,5.79,6.23,9.67Z\" fill=\"#b9e8c7\" />\n          <path d=\"M302.21,236.2c.42,2.7-.96,5.38-3.35,6.76-.26.15-.39.21-.41.43-2.03.54-4.1,1-6.33.54-.93-.05-1.71-.81-1.68-1.7.08-1.89,1.18-3.55,2.51-4.97s2.92-2.31,4.63-3.2c.54-.28,1.08-.61,1.34-1.07.07.01.2-.06.26-.09.09-.05.24-.13.3-.2.04-.05.15-.22.33-.19.69,1.3,1.27,2.78,2.38,3.69Z\" fill=\"#a6e0b9\" />\n          <path d=\"M323.74,241.07c-2.28,1.84-6.23,2.45-9.4,2.43l-15.9-.1c.02-.23.15-.29.41-.43,2.39-1.38,3.77-4.06,3.35-6.76,1.22,1.01,2.47,2.03,3.96,2.84,5.29,2.84,11.39,3.27,17.21,1.92.18-.1.34-.07.37.12Z\" fill=\"#53a270\" />\n          <path d=\"M298.93,232.99c-.26.47-.8.79-1.34,1.07-1.71.89-3.31,1.8-4.63,3.2s-2.44,3.08-2.51,4.97c-2.53-.49-4.48-2.55-4.54-5.18,1.1.25,2.64.54,3.83.2,4.27-1.21,8.6-4.38,9.2-4.27Z\" fill=\"#53a270\" />\n          <path d=\"M286.56,223.7c.03,2.63-2.41,5.37-3.84,4.56-1.27-.72-.53-4.15,1.73-5.77.41-.3,1.01-.29,1.35-.13.42.21.76.72.77,1.34Z\" fill=\"#020503\" />\n          <path d=\"M287.47,218.47c-.71,1.18-2.04,1.92-3.36,2.35-.21-1.05-.34-2.5.27-3.47.67-1.05,2.03-1.61,3.21-2.13.19.98.48,2.26-.11,3.25Z\" fill=\"#c7eccd\" />\n          <path d=\"M299.2,232.9c-.2-.28.18-.46.3-.2-.06.07-.21.15-.3.2Z\" fill=\"#53a270\" />\n        </svg>","<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"333.835 192.003 69.651 53.321\"><path d=\"M347.66,216.24l-1.4,1.52c-1.43,1.41-1.13,3.55.56,4.79,3.52,2.57,10.97.23,12.19-5.21,8.77-.35,17.49.62,25.85,3.38,6.04,1.99,13.29,5.45,16.49,10.88,1.53,2.6,1.57,5.65-.22,7.92-.31-.28-.65-.14-1.04-.05-3.29.75-6.52.88-9.92.9-5.76.03-11.3-.68-16.8-2.05-2.79-2.35-6.91-4.07-10.54-3.1-1.07.29-1.99.96-2.38,1.95-2.89.88-5.8,1.56-8.86,1.77-.08,0-.12.13-.08.19-.95-.58-10,.44-14.56-4.77-2.16-2.48-2.67-5.68-1.51-8.71.98-2.57,2.66-4.57,4.71-6.38s4.81-2.52,7.51-3.02ZM343.25,221.61c.27-1.12.45-2.09.19-3.15-1.21.54-2.52,1.12-3.32,2.06-.46.79-.18,1.96-.25,2.87,1.3-.25,2.33-.89,3.37-1.77ZM342.2,225.64c.03-.66-.25-1.14-.76-1.35-.37-.14-.87-.13-1.32.18-2.07,1.42-2.89,4.44-1.76,5.29,1.24.92,3.71-1.35,3.84-4.12Z\" fill=\"#7eca9c\" />\n        <path d=\"M359,217.34c-1.22,5.44-8.67,7.78-12.19,5.21-1.69-1.24-1.99-3.38-.56-4.79l1.4-1.52c1.41-.26,2.87-1.44,4.03-2.33.87-.67,1.19-1.74,1.06-2.65s-.79-1.51-1.5-2.47c4.41-.27,8.67,4.45,7.76,8.55Z\" fill=\"#b9e8c7\" />\n        <path d=\"M373.37,238.31c1.26,1.06,2.66,3.33,2.19,5.04-.65.49-1.45.86-2.42.88l-4.03.08c-2.23.11-4.26-.43-6.11-1.4-.02-.34-.39-.47-.68-.71-1.55-1.25-2.57-3.24-1.86-5.05.39-.99,1.31-1.67,2.38-1.95,3.63-.96,7.76.75,10.54,3.1Z\" fill=\"#a6e0b9\" />\n        <path d=\"M401.12,239.51c-2.4,3.04-6.91,3.84-10.96,3.84h-14.61c.47-1.72-.93-3.98-2.19-5.05,5.5,1.37,11.04,2.08,16.8,2.05,3.4-.02,6.63-.15,9.92-.9.38-.09.73-.23,1.04.05Z\" fill=\"#53a270\" />\n        <path d=\"M360.44,237.16c-.71,1.81.31,3.79,1.86,5.05.3.24.67.36.68.71-4.04-.59-8.02-1.67-11.48-3.79-.04-.07,0-.19.08-.19,3.06-.2,5.97-.88,8.86-1.77Z\" fill=\"#53a270\" />\n        <path d=\"M342.2,225.64c-.13,2.77-2.6,5.04-3.84,4.12-1.14-.85-.31-3.87,1.76-5.29.45-.31.95-.32,1.32-.18.51.2.79.68.76,1.35Z\" fill=\"#020503\" />\n        <path d=\"M343.25,221.61c-1.04.89-2.07,1.52-3.37,1.77.06-.9-.22-2.08.25-2.87.79-.94,2.1-1.52,3.32-2.06.26,1.07.08,2.04-.19,3.15Z\" fill=\"#c7eccd\" />\n      </svg>","<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"402.729 191.834 69.651 53.321\"><path d=\"M426.5,213.47c-.09.56-.52.77-.85,1.11-.86.86-1.48,2-1.2,3.16.25,1.04.98,2.12,2.2,2.53,4.73,1.59,10.03-.9,11.93-5.39,6.79.88,15.14,3.97,19.72,9.09s6.47,12.73,1.94,16.91c-3.18.91-6.43,1.02-9.79.77-4.23-.31-8.13-1.73-11.38-4.3-.37-.29-.5-.53-.68-1.1-.51-1.57-2.42-2.64-3.45-4.25-.39.61-.85.73-1.25.97-.53-.09-.93.19-1.42.42-3.53,1.61-7.4,3.67-10.82,3-1.65-.32-3.24-.79-4.74-1.65-3.78-2.15-5.33-6.32-3.92-10.47.97-2.86,2.93-5.15,5.19-7.14,2.49-2.19,5.37-3.21,8.53-3.67ZM421.85,218.96c.72-.81.59-2.15.47-3.11-1.3.43-2.64.94-3.55,1.83-.39.87-.28,1.98-.32,3.02,1.15-.39,2.52-.74,3.39-1.74ZM420.41,223.25c.03-.6-.17-1.11-.55-1.34s-.97-.24-1.47.04c-2.28,1.28-3.17,4.59-2.01,5.39,1.22.84,3.87-1.32,4.03-4.09Z\" fill=\"#7eca9c\" />\n          <path d=\"M438.58,214.89c-1.91,4.49-7.2,6.98-11.93,5.39-1.22-.41-1.95-1.49-2.2-2.53-.27-1.16.34-2.3,1.2-3.16.34-.34.77-.55.85-1.11,1.43-.21,5.85-2.55,5.93-5.11.04-1.07-.66-1.78-1.4-2.87,2.37-.15,4.28,1.21,5.82,2.79,1.78,1.82,2.39,4.22,1.74,6.6Z\" fill=\"#b9e8c7\" />\n          <path d=\"M439.06,237.36c-.1-.04-.31.06-.31.23.07,2.13-.87,4.12-2.67,5.27-.29.18-.5.31-.51.6l-1.72.41c-1.86.44-3.82.29-5.69.08-1.1-.12-1.82-.9-1.95-1.87-.39-3.01,2.4-6.36,5.55-7.89l1.92-1.21c.39-.25.85-.36,1.25-.97,1.03,1.61,2.94,2.68,3.45,4.25.18.56.32.81.68,1.1Z\" fill=\"#a6e0b9\" />\n          <path d=\"M460.24,240.89c-2.27,2.1-6.3,2.62-9.67,2.61l-14.99-.03c.02-.29.22-.42.51-.6,1.8-1.15,2.74-3.14,2.67-5.27,0-.17.2-.27.31-.23,3.25,2.57,7.16,3.99,11.38,4.3,3.37.25,6.61.14,9.79-.77Z\" fill=\"#53a270\" />\n          <path d=\"M433.68,232.99l-1.92,1.21c-3.15,1.53-5.94,4.88-5.55,7.89-2.73-.44-4.93-2.83-4.77-5.68,3.41.66,7.28-1.39,10.82-3,.5-.23.9-.51,1.42-.42Z\" fill=\"#53a270\" />\n          <path d=\"M420.41,223.25c-.15,2.76-2.8,4.93-4.03,4.09-1.16-.8-.27-4.11,2.01-5.39.5-.28,1.07-.28,1.47-.04s.58.75.55,1.34Z\" fill=\"#020503\" />\n          <path d=\"M421.85,218.96c-.87.99-2.24,1.34-3.39,1.74.04-1.04-.07-2.15.32-3.02.91-.89,2.25-1.39,3.55-1.83.11.96.24,2.3-.47,3.11Z\" fill=\"#c7eccd\" />\n        </svg>","<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"467.332 191.829 69.651 53.321\"><path d=\"M492.53,201.99c-.08.42-.3.62-.63.89-1.16.97-1.9,2.68-1.18,4.13s2.33,2.21,4.04,2.25c3.8.08,7.4-2.28,8.89-5.69,5.09,1.67,9.74,4.26,13.56,8.01,6.69,6.55,10.28,16.56,6.3,25.27-.68,1.49-1.5,2.81-2.68,3.81-.15-.35-.43-.07-.71,0-3.79.99-7.69,1-11.44-.07-3.39-.97-6.07-3.13-7.76-6.19-.14-.26-.19-.45-.43-.48-.04-1.19-.5-2.21-.86-3.42l-1.91-6.4c-.27.22-.45.45-.57.66-.06-.25-.24-.19-.36-.09-1.35,1.17-2.5,2.3-4.14,3.12-1.79.89-4.05,2.29-6.04,1.87-2.48-.52-4.55-2.66-5.83-4.84-3.93-6.68-.25-15.05,5.41-19.83,1.91-1.61,4.12-2.32,6.36-2.99ZM484.83,210.23c1.44-.47,2.16-1.12,3.11-1.8.57-1.16.72-2.42.29-3.67-1.24.62-2.62,1.24-3.28,2.41-.48.87-.17,2.2-.13,3.05ZM487.38,212.97c-.04-.51-.35-.9-.62-1.08-.32-.22-.93-.32-1.33-.06-2.69,1.72-3.12,5.48-1.8,6.08,1.45.65,3.97-2.1,3.75-4.93Z\" fill=\"#7dc99c\" />\n        <path d=\"M500.48,233.9c.1,2.88-.36,5.93-2.22,8.33-.24.32-.82.46-.71.9-2.21,1.33-6.97,1.46-8.23-.21-.81-1.06-.87-2.62-.78-3.86.49-6.88,5.96-9.8,8.6-14.32.13-.22.31-.45.57-.66l1.91,6.4c.36,1.21.82,2.23.86,3.42Z\" fill=\"#a6e0b9\" />\n        <path d=\"M503.64,203.56c-1.49,3.42-5.09,5.77-8.89,5.69-1.72-.04-3.3-.75-4.04-2.25s.02-3.17,1.18-4.13c.33-.27.55-.47.63-.89,1.56-.47,3.08-1.72,4.37-2.78,1.85-1.52,2-3.86.37-5.8,1.5-.25,2.63.4,3.71,1.18,2.85,2.06,4.08,5.74,2.67,8.98Z\" fill=\"#b9e8c7\" />\n        <path d=\"M520.82,240.64c-1.96,1.64-4.48,2.4-7.17,2.65-5.4.5-10.75.3-16.1-.16-.11-.44.47-.58.71-.9,1.86-2.4,2.32-5.45,2.22-8.33.24.03.29.22.43.48,1.69,3.05,4.37,5.21,7.76,6.19,3.75,1.08,7.65,1.06,11.44.07.27-.07.56-.35.71,0Z\" fill=\"#53a270\" />\n        <path d=\"M497.14,224.74c-2.64,4.52-8.11,7.44-8.6,14.32-.16.05-.37,0-.52-.25-1.61-2.76-2.09-5.96-1.42-9.17,1.99.42,4.26-.98,6.04-1.87,1.65-.82,2.79-1.95,4.14-3.12.11-.1.29-.16.36.09Z\" fill=\"#53a270\" />\n        <path d=\"M487.38,212.97c.22,2.83-2.3,5.59-3.75,4.93-1.32-.6-.89-4.36,1.8-6.08.4-.25,1.01-.15,1.33.06.26.18.58.57.62,1.08Z\" fill=\"#020503\" />\n        <path d=\"M484.83,210.23c-.04-.86-.35-2.19.13-3.05.66-1.17,2.04-1.79,3.28-2.41.43,1.24.27,2.51-.29,3.67-.95.68-1.67,1.32-3.11,1.8Z\" fill=\"#c7eccd\" />\n      </svg>"],["<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"148.726 130.314 69.674 55.338\"><path d=\"M169.19,147.33c-.09.14-.35.21-.61.24.2-.14.49-.13.61-.24Z\" fill=\"#127342\" />\n        <path d=\"M175.34,142.43l-1.82,1.91c-1.22,1.45-1.92,3.46-1.07,5.26,1.47,3.09,6.43,3.23,10.16.35.26-.2.44-.38.72-.38.31,2.16-.25,4.31-1.31,6.32-2.6,4.92-7.56,7.34-8.79,12.88,4.02-1.22,7.37-3.26,10.52-5.71,3.34-2.59,6.53-4.2,10.73-2.45,4.44,1.85,8.16,6.97,11.26,3.97.91,3.38,1.35,6.93.65,10.47-1.1,5.54-4.36,8.4-10.04,8.9s-11.81.32-17.74-.27c3.49-3.91,3.91-11.24-.43-13.5-2.17-1.13-4.6-.46-6.4,1.13-2.11,1.86-3.15,4.52-3.42,7.37-2.12-2.25-2.84-5.47-2.3-8.76-5.14-3.08-6.73-8.86-4.99-14.6.91-3.03,2.54-5.63,4.48-7.99.19.48-.58,1.21-.04,2.57.9-1.35,1.87-3.26,1.11-3.62,2.42-2.2,5.39-3.71,8.73-3.85ZM167.9,147.98c-.64.77-1.43,1.31-1.94,2.23,2.24.59,4.47-.48,5.68-2.6l-2.45-.28c1.31-.87,2.5-1.83,2.94-3.42-2.5.15-4.56,1.72-5.05,4.1.28.03.56,0,.82-.03ZM169.17,153.95c.09-.7-.19-1.32-.7-1.57-.4-.19-1.03-.15-1.54.18-2.08,1.37-3.29,4.79-1.94,5.68,1.22.81,3.85-1.73,4.18-4.3Z\" fill=\"#127342\" />\n        <path d=\"M167.9,147.98c.08-.05.14-.1.21-.15-.04.04-.11.14-.21.15Z\" fill=\"#127342\" />\n        <path d=\"M168.58,147.56l-.47.27c.1-.1.3-.15.47-.27Z\" fill=\"#127342\" />\n        <path d=\"M205.74,164.57c-3.1,3-6.82-2.12-11.26-3.97-4.2-1.76-7.39-.14-10.73,2.45-3.15,2.45-6.51,4.49-10.52,5.71,1.23-5.54,6.19-7.96,8.79-12.88,1.06-2.01,1.62-4.15,1.31-6.32-.07-.5,1.87-1.96,2.88-4.6,9.39,3.22,16.94,9.96,19.53,19.6Z\" fill=\"#b1e4c0\" />\n        <path d=\"M178.6,183.67l-1.55.7c-2.02.4-4.09.35-6.11,0-2.25-.4-2.81-3.38-2.6-5.69.27-2.85,1.31-5.5,3.42-7.37,1.81-1.59,4.23-2.26,6.4-1.13,4.34,2.26,3.92,9.6.43,13.5Z\" fill=\"#78cb95\" />\n        <path d=\"M186.21,144.97c-1.01,2.64-2.95,4.09-2.88,4.6-.28,0-.46.18-.72.38-3.73,2.88-8.69,2.73-10.16-.35-.86-1.8-.15-3.81,1.07-5.26l1.82-1.91c1.12-.63,2.06-1.73,2.7-2.87l1.11.95c2.58,1.38,5.83.17,6.95-2.53.94,2.2,1,4.68.11,6.99Z\" fill=\"#80d097\" />\n        <path d=\"M186.1,137.98c-1.12,2.7-4.38,3.91-6.95,2.53l-1.11-.95c1.39-2.48.99-5.49-1.03-7.55-1.59-1.63,6.23-.69,9.09,5.98Z\" fill=\"#c7eccd\" />\n        <path d=\"M165.55,147.33c.34-.41.68-.71,1.07-1.05.76.36-.21,2.27-1.11,3.62-.54-1.36.23-2.09.04-2.57Z\" fill=\"#a6e0b9\" />\n        <path d=\"M169.17,153.95c-.33,2.57-2.96,5.1-4.18,4.3-1.35-.89-.14-4.31,1.94-5.68.51-.33,1.14-.38,1.54-.18.51.25.79.87.7,1.57Z\" fill=\"#020503\" />\n        <path d=\"M169.19,147.33c-.12.11-.41.1-.61.24-.17.11-.37.17-.47.27-.07.05-.14.1-.21.15-.27.02-.54.06-.82.03.5-2.38,2.55-3.96,5.05-4.1-.44,1.6-1.62,2.56-2.94,3.42Z\" fill=\"#b1e4c0\" />\n        <path d=\"M167.9,147.98c.11,0,.18-.11.21-.15l.47-.27c.26-.03.52-.1.61-.24l2.45.28c-1.22,2.12-3.44,3.19-5.68,2.6.5-.92,1.29-1.46,1.94-2.23Z\" fill=\"#b1e4c0\" />\n      </svg>","<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"209.845 130.320 69.674 55.338\"><path d=\"M235.96,147.38c-2.33,1.74-4.36,3.89-3.15,6.65,1.4,3.19,6.71,3.12,10.25.46-.19,7.56-8.02,10.41-10,17.54,1.95-1.22,3.7-2.36,5.74-3.27,2.31-1.03,4.29-2.39,6.31-3.87,3.13-2.42,6.94-3.05,10.64-1.66,1.58.59,2.96,1.43,4.43,2.27,2.32,1.33,5.33,2.3,6.53.27,1.17,3.25,1.72,6.77.88,10.26-1.4,5.82-5.02,7.64-10.67,7.99s-11.12-.03-16.77-.61c1.91-2.09,2.93-4.89,2.69-7.71-.26-3.09-2.94-5.14-5.95-4.48-4.08.89-6.8,4.9-7.12,8.94-2.32-1.4-3.39-4.99-2.91-8.06-1.49-.66-2.64-1.6-3.59-2.94-3.92-5.47-1.18-12.03,2.8-16.87-.03.75-.31,1.45-.06,2.34.74-.99,1.14-2.03,1.62-3.28-.26-.06-.44,0-.67-.05,2.32-2.44,5.58-3.89,9.01-3.91ZM232.59,148.73c-2.46.15-4.38,1.61-4.96,4.01,2.11-.51,4.12-1.78,4.96-4.01ZM232.02,152.4c-2.48-.62-4.49.87-5.49,2.65,2.35.54,4.41-.67,5.49-2.65ZM229.72,158.36c.01-.58-.41-1.05-.83-1.22-1.32-.53-3.55,1.8-3.57,4.77,0,.5.34.89.62,1.02,1.38.65,3.73-1.79,3.78-4.57Z\" fill=\"#127342\" />\n          <path d=\"M240.15,183.4c-1.35,1.47-5.53,1.4-8.03,1.04-2.11-.3-2.54-2.07-2.36-4.29.33-4.03,3.05-8.04,7.12-8.94,3.01-.66,5.69,1.39,5.95,4.48.24,2.82-.77,5.62-2.69,7.71Z\" fill=\"#78cb95\" />\n          <path d=\"M247.31,143.36c.73,2.26.48,4.55-.62,6.66-.88,1.68-2.13,3.34-3.64,4.47-3.54,2.66-8.84,2.73-10.25-.46-1.21-2.76.82-4.9,3.15-6.65,1.14-.85,2.29-1.67,3.18-2.89l.95.95c2.24,1.48,5.33.59,6.72-1.67.17-.28.26-.45.51-.41Z\" fill=\"#80d097\" />\n          <path d=\"M247.31,143.36c-.25-.05-.34.13-.51.41-1.4,2.26-4.48,3.15-6.72,1.67l-.95-.95c1.61-2.22,1.67-5.02-.09-7.21-1.61-2.01,6.18-.36,8.27,6.08Z\" fill=\"#c7eccd\" />\n          <path d=\"M226.95,151.29c.24.04.42,0,.67.05-.48,1.25-.88,2.29-1.62,3.28-.25-.89.02-1.59.06-2.34.3-.37.59-.67.89-.99Z\" fill=\"#b1e4c0\" />\n          <path d=\"M229.72,158.36c-.05,2.78-2.4,5.22-3.78,4.57-.28-.13-.62-.52-.62-1.02.02-2.97,2.25-5.3,3.57-4.77.42.17.84.64.83,1.22Z\" fill=\"#020503\" />\n          <path d=\"M232.02,152.4c-1.08,1.97-3.14,3.19-5.49,2.65,1-1.77,3.01-3.27,5.49-2.65Z\" fill=\"#a6e0b9\" />\n          <path d=\"M232.59,148.73c-.84,2.23-2.84,3.5-4.96,4.01.58-2.4,2.5-3.86,4.96-4.01Z\" fill=\"#b1e4c0\" />\n          <path d=\"M266.7,165.77c-1.2,2.02-4.21,1.06-6.53-.27-1.47-.84-2.85-1.68-4.43-2.27-3.7-1.39-7.51-.76-10.64,1.66-2.02,1.48-4,2.85-6.31,3.87-2.04.91-3.79,2.05-5.74,3.27,1.98-7.14,9.81-9.99,10-17.54,1.51-1.13,2.76-2.79,3.64-4.47,8.99,1.66,16.9,7.12,20.01,15.75Z\" fill=\"#b1e4c0\" />\n        </svg>","<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"268.365 130.396 69.674 55.338\"><path d=\"M294.88,153.59c-2.32,1.41-4.32,3.38-3.75,5.99.25,1.14,1.27,2.27,2.66,2.78,2.61.96,5.4.24,7.72-1.14-.32,2.27-1.48,4.23-3.05,5.94l-3.59,3.36c-2.06,1.93-3.88,4.09-4.7,7.02,2.52-1.74,4.91-3.15,7.73-3.99,2.66-.79,4.91-2.1,7.09-3.76,2.6-1.99,5.75-2.81,8.97-2.24,4.99.88,9.92,4.72,12.48.87,1.08,2.89,1.52,6,.66,9.1s-3.02,5.32-6.13,6.08l-4.11.66c-5.98.27-11.9.2-17.9-.16,2.24-.75,3.75-2.88,3.87-5.16.1-1.71-.89-3.05-2.47-3.48-4.02-1.09-9.22,2.7-10.61,7.06-2.19-.46-3.62-2.38-4.15-4.64-4.35-1.19-7.12-5.14-6.71-9.65.36-3.93,2.64-7.11,4.99-10.03l.28,2.31c.95-1.04,1.53-2.33,1.39-3.73,2.35-2.41,5.89-3.31,9.3-3.21ZM291.15,154.86c-2.64-.11-4.76,1.62-5.32,3.95,2.52-.57,4.44-1.74,5.32-3.95ZM290.65,158.49c-2.34-.58-4.68.39-5.84,2.41,2.43.75,4.57-.41,5.84-2.41ZM284.82,168.73c2.59-1.47,3.53-4.56,2.26-5.48-.36-.26-.85-.29-1.29-.06-2.53,1.29-3.46,4.66-2.2,5.53.32.22.82.26,1.24.02Z\" fill=\"#127342\" />\n          <path d=\"M326.44,168.43c-2.56,3.85-7.49.01-12.48-.87-3.22-.57-6.37.25-8.97,2.24-2.18,1.67-4.43,2.98-7.09,3.76-2.82.84-5.22,2.25-7.73,3.99.82-2.94,2.64-5.09,4.7-7.02l3.59-3.36c1.57-1.7,2.73-3.66,3.05-5.94,1.94-1.47,3.59-3.31,4.52-5.58,5.24.42,10.35,2.11,14.63,5.19,2.76,1.99,4.67,4.59,5.79,7.59Z\" fill=\"#b1e4c0\" />\n          <path d=\"M306.02,155.64c-.93,2.27-2.58,4.11-4.52,5.58-2.32,1.39-5.1,2.1-7.72,1.14-1.39-.51-2.41-1.64-2.66-2.78-.57-2.61,1.43-4.58,3.75-5.99,1.28-.78,2.58-1.58,3.54-2.75.57,1.27,1.85,2.01,3.33,2.08,1.96.1,3.6-1.04,4.61-2.59.43,1.81.29,3.57-.34,5.31Z\" fill=\"#80d097\" />\n          <path d=\"M298.98,184.1c-2.52.84-5.33.7-8.02.4-.93-.1-1.5-1.01-1.19-1.97,1.39-4.36,6.59-8.15,10.61-7.06,1.58.43,2.57,1.77,2.47,3.48-.13,2.28-1.63,4.41-3.87,5.16Z\" fill=\"#78cb95\" />\n          <path d=\"M306.36,150.33c-1.01,1.55-2.65,2.68-4.61,2.59-1.47-.07-2.76-.81-3.33-2.08,1.72-2.09,2.09-4.82.56-7.21-1.27-1.99,5.84.24,7.38,6.7Z\" fill=\"#c7eccd\" />\n          <path d=\"M285.58,156.8c.14,1.4-.44,2.69-1.39,3.73l-.28-2.31c.52-.55.97-1.2,1.67-1.42Z\" fill=\"#a6e0b9\" />\n          <path d=\"M284.82,168.73c-.42.24-.92.2-1.24-.02-1.25-.86-.33-4.24,2.2-5.53.45-.23.94-.2,1.29.06,1.27.92.32,4.02-2.26,5.48Z\" fill=\"#020503\" />\n          <path d=\"M290.65,158.49c-1.27,2-3.41,3.17-5.84,2.41,1.16-2.03,3.5-3,5.84-2.41Z\" fill=\"#a6e0b9\" />\n          <path d=\"M291.15,154.86c-.88,2.21-2.81,3.38-5.32,3.95.57-2.33,2.68-4.06,5.32-3.95Z\" fill=\"#b1e4c0\" />\n        </svg>","<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"334.304 130.878 69.674 55.338\"><path d=\"M350.06,157.67c-2.3,1.65-4.35,3.71-3.38,6.32,1.17,3.15,6.7,3.65,10.51.86.24-.18.38-.25.66-.27-.24,1.63-.58,3.27-1.55,4.79l-2.62,4.1c-.96,1.5-1.96,2.84-2.67,4.72,4.27-1.04,7.98-3.02,11.53-5.42,7.1-4.8,15.39-4.04,23.42-2.01l7.79,1.97c2.35.6,6.4.75,7.38-1.07.95,1.34,1.7,2.88,1.83,4.67.22,3-1.6,5.54-4.37,6.65-2.11.85-4.32,1.19-6.67,1.2l-15.27-.04c.91-3.5-7.62-9.45-13.03-7.29-1.72.69-2.39,2.53-1.62,4.19.82,1.76,1.98,2.15,2.58,3.06-4.85-.25-10.01-1.31-14.27-4.03-4.93-.09-10.55-.77-13.56-4.85-1.58-2.15-1.77-4.79-1.03-7.36s2.37-4.41,4.06-6.2l.16,1.94c.96-.93,1.89-2.66,1.53-3.39,2.53-1.69,5.46-2.7,8.61-2.53ZM342.59,161.74c1.89-.32,3.47-1.43,4.29-2.96-2.46-.16-4.53.99-5.24,3.1.38.13.6-.02.77-.07.03,0,.1-.01.18-.08ZM342.6,162.14c-.9.34-1.66.92-2.11,1.77,2.2.63,4.32-.15,5.52-1.89-1.24-.43-2.29-.29-3.26.03-.02.03-.06.06-.15.09ZM342.92,167.2c.06-.58-.22-1.14-.6-1.37-.36-.22-.94-.19-1.43.09-2.12,1.2-3.29,4.59-1.75,5.25,1.24.53,3.57-1.7,3.78-3.96Z\" fill=\"#127342\" />\n          <path d=\"M401.12,171.66c-.98,1.82-5.03,1.67-7.38,1.07l-7.79-1.97c-8.02-2.03-16.32-2.79-23.42,2.01-3.56,2.41-7.27,4.38-11.53,5.42.72-1.88,1.71-3.22,2.67-4.72l2.62-4.1c.97-1.52,1.31-3.15,1.55-4.79l2.62-3.63.99-2.24,4.68-.32c7.97-.15,15.77,1.37,23.08,4.53,4.52,1.95,9.18,4.87,11.91,8.75Z\" fill=\"#b1e4c0\" />\n          <path d=\"M361.02,154.18c.56,1.49.49,2.98.43,4.53l-.99,2.24-2.62,3.63c-.28.02-.42.09-.66.27-3.8,2.79-9.34,2.29-10.51-.86-.97-2.61,1.08-4.67,3.38-6.32.95-.68,1.83-1.29,2.58-2.22.42-.13.56.37.87.6,2.27,1.65,5.38.86,6.9-1.46.19-.29.33-.47.6-.41Z\" fill=\"#80d097\" />\n          <path d=\"M376.62,184.14c-.17.64-1.38.91-1.97.93l-4.47.14c-3.31.1-4.8-1.07-5.63-1.11-.61-.91-1.76-1.3-2.58-3.06-.77-1.66-.1-3.5,1.62-4.19,5.41-2.15,13.94,3.79,13.03,7.29Z\" fill=\"#78cb95\" />\n          <path d=\"M361.02,154.18c-.27-.06-.41.12-.6.41-1.52,2.32-4.63,3.11-6.9,1.46-.31-.23-.46-.73-.87-.6,1.74-2.17,1.64-5.18-.46-7.25-1.71-1.69,6.43-.43,8.83,5.98Z\" fill=\"#c7eccd\" />\n          <path d=\"M341.45,160.2c.36.73-.57,2.46-1.53,3.39l-.16-1.94c.56-.59,1.07-1.04,1.69-1.45Z\" fill=\"#a6e0b9\" />\n          <path d=\"M342.92,167.2c-.22,2.26-2.54,4.49-3.78,3.96-1.54-.66-.37-4.05,1.75-5.25.49-.28,1.07-.31,1.43-.09.39.23.66.79.6,1.37Z\" fill=\"#020503\" />\n          <path d=\"M342.41,161.82c-.17.05-.39.2-.77.07.72-2.11,2.78-3.26,5.24-3.1-.82,1.53-2.4,2.63-4.29,2.96l.16.31c.96-.32,2.02-.46,3.26-.03-1.2,1.74-3.32,2.53-5.52,1.89.46-.84,1.21-1.42,2.11-1.77l-.19-.32Z\" fill=\"#b1e4c0\" />\n        </svg>","<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"403.253 130.390 69.674 55.338\"><path d=\"M428.3,154.92l-.53.51c-2.52,1.3-4.22,3.58-3.34,5.99,1.25,3.43,7.02,3.7,10.66.99-.09,1.52-.76,3-1.9,4.12l-4.06,3.97c-1.45,1.41-2.86,2.7-3.82,4.54,4.41-2.31,8.3-2.41,12.74-5.17,3.34-2.08,7.18-2.58,11.02-1.59,2.29.59,4.35,1.59,6.51,2.58,2.5,1.15,5.97,1.98,7.1-.09.89,2.18,1.44,4.55,1.09,7-.41,2.91-2.36,5.15-5.19,5.9-1.35.36-2.67.62-4.12.62l-18.8-.04c2.06-.8,3.82-2.01,4.68-4.03.5-1.21.56-2.5-.18-3.58-2.47-3.59-11.63-1.05-14.99,5.68-1.68-.52-2.78-2.11-3.21-3.96-2.64-.36-5.05-1.31-7.03-3.12-5.11-4.7-1.98-12.59,2.71-16.45.04.71-.4,1.31-.05,2.24.95-.94,1.97-2.78,1.48-3.42,2.69-1.83,5.87-2.8,9.22-2.67ZM424.53,156.14c-2.38-.2-4.42.91-5.17,3.17,2.09-.05,4.27-1.22,5.17-3.17ZM423.85,159.48c-2.37-.79-4.49.18-5.72,1.99,2.27.78,4.57-.13,5.72-1.99ZM420.73,164.63c.02-.51-.34-1-.65-1.17-1.18-.64-3.93,1.41-3.95,4.34,0,.41.23.77.45.91,1.26.85,4.02-1.28,4.15-4.09Z\" fill=\"#127342\" />\n          <path d=\"M439.23,151.9c.45,1.43.58,3.13.14,4.61-.74,2.44-2.24,4.38-4.28,5.9-3.64,2.71-9.42,2.45-10.66-.99-.88-2.41.83-4.69,3.34-5.99l.53-.51c1.08-.51,1.98-1.32,2.65-2.22.62.99,1.54,1.53,2.65,1.71,2.08.35,4.09-.46,5.23-2.24.1-.16.3-.25.39-.28Z\" fill=\"#80d097\" />\n          <path d=\"M435.66,184.23c-2.89.67-10.06.81-10.46-.51-.12-.39-.25-.97-.03-1.41,3.36-6.74,12.52-9.27,14.99-5.68.74,1.08.68,2.37.18,3.58-.86,2.01-2.62,3.23-4.68,4.03Z\" fill=\"#78cb95\" />\n          <path d=\"M439.23,151.9c-.1.03-.29.11-.39.28-1.14,1.78-3.15,2.59-5.23,2.24-1.12-.19-2.03-.72-2.65-1.71,3.07-4.14-.45-7.25-.05-7.71.56-.65,6.59,1.43,8.33,6.9Z\" fill=\"#c7eccd\" />\n          <path d=\"M417.65,158.77l1.43-1.18c.49.64-.54,2.48-1.48,3.42-.34-.93.09-1.53.05-2.24Z\" fill=\"#a6e0b9\" />\n          <path d=\"M420.73,164.63c-.13,2.81-2.9,4.94-4.15,4.09-.22-.15-.45-.5-.45-.91.02-2.93,2.77-4.98,3.95-4.34.31.17.67.66.65,1.17Z\" fill=\"#020503\" />\n          <path d=\"M423.85,159.48c-1.14,1.86-3.45,2.78-5.72,1.99,1.23-1.81,3.35-2.78,5.72-1.99Z\" fill=\"#a6e0b9\" />\n          <path d=\"M424.53,156.14c-.9,1.95-3.07,3.12-5.17,3.17.74-2.26,2.78-3.37,5.17-3.17Z\" fill=\"#b1e4c0\" />\n          <path d=\"M462.68,170.76c-1.13,2.06-4.6,1.24-7.1.09-2.15-.99-4.21-1.99-6.51-2.58-3.84-.99-7.68-.49-11.02,1.59-4.44,2.77-8.33,2.86-12.74,5.17.97-1.84,2.38-3.12,3.82-4.54l4.06-3.97c1.14-1.12,1.81-2.6,1.9-4.12,2.04-1.52,3.54-3.46,4.28-5.9,5.93.44,11.62,2.41,16.47,5.82,3.11,2.19,5.47,5.05,6.85,8.43Z\" fill=\"#b1e4c0\" />\n        </svg>","<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"467.504 130.247 69.674 55.338\"><path d=\"M494.05,142.39c-1,1.25-2.11,1.77-2.95,3.82-.93,2.29.13,4.54,2.46,5.42,2.14.81,4.47.31,6.5-.8l2.11-1.32c.17,4.17-1.42,7.19-4.21,10.33l-3.67,4.13c-1.19,1.33-2.01,2.92-2.28,4.85,4.19-1.38,7.77-3.56,11.14-6.18,3.7-2.88,7.84-3.83,11.82-1.17l4.68,3.13c1.18.79,2.62,1.2,4.01.69.32-.12.6-.58.96-.44,1.37,5.2,1.65,12.47-2.35,16.26-1.72,1.63-3.93,2.49-6.36,2.75-6.2.68-12.36.39-18.6-.24,3.61-3.97,3.81-11.19-.24-13.36-3.02-1.62-6.46.04-8.37,3.13-1.01,1.63-1.51,3.49-1.72,5.32-2.17-2.42-2.85-5.65-2.4-8.92-1.46-.89-2.6-1.94-3.51-3.35-3.97-6.18-1.27-13.82,3.29-19.08-.21.81-.49,1.58-.12,2.57.73-.98,1.48-2.98,1.43-3.21-.03-.14-.17-.29-.33-.4,2.41-2.21,5.39-3.66,8.68-3.91ZM486.48,148.04l-1.77,2.14c2.29.66,4.5-.49,5.7-2.59-1.07-.36-1.97-.01-3.09-.08,1.62-.72,3.07-1.76,3.55-3.63-2.5.17-4.55,1.8-5.09,4.11l.7.05ZM487.94,153.95c.08-.61-.17-1.24-.56-1.5s-1.05-.29-1.55.02c-2.4,1.5-3.38,4.94-2.09,5.79s3.87-1.75,4.2-4.31Z\" fill=\"#127342\" />\n        <path d=\"M486.94,147.83c-.15.2-.29.25-.46.21.13-.16.21-.23.46-.21Z\" fill=\"#127342\" />\n        <path d=\"M487.32,147.51c-.03.17-.2.34-.38.32.02-.18.22-.18.38-.32Z\" fill=\"#127342\" />\n        <path d=\"M524.63,164.83c-.36-.14-.64.33-.96.44-1.4.51-2.83.1-4.01-.69l-4.68-3.13c-3.98-2.66-8.12-1.72-11.82,1.17-3.37,2.62-6.94,4.8-11.14,6.18.27-1.92,1.09-3.51,2.28-4.85l3.67-4.13c2.79-3.13,4.38-6.15,4.21-10.33.64-1.52,2.18-2.76,2.71-4.47,2.14.53,4.03,1.54,6.05,2.64,6.77,3.67,11.74,9.79,13.69,17.16Z\" fill=\"#b1e4c0\" />\n        <path d=\"M497.33,183.6c-.74.82-2.25,1.02-3.25.98l-4.26-.16c-2.37-.09-3.08-3.48-2.82-5.73.21-1.83.71-3.69,1.72-5.32,1.91-3.09,5.35-4.76,8.37-3.13,4.06,2.18,3.85,9.39.24,13.36Z\" fill=\"#78cb95\" />\n        <path d=\"M504.89,138.31c.88,2.22.7,4.5,0,6.71-.54,1.72-2.07,2.95-2.71,4.47l-2.11,1.32c-2.04,1.11-4.36,1.61-6.5.8-2.33-.88-3.39-3.13-2.46-5.42.83-2.05,1.95-2.57,2.95-3.82,1.16-.6,2.04-1.68,2.68-2.82l1.1,1.04c2.16,1.14,5.07.39,6.37-1.7.23-.36.28-.68.69-.6Z\" fill=\"#80d097\" />\n        <path d=\"M504.89,138.31c-.41-.08-.47.23-.69.6-1.3,2.09-4.21,2.84-6.37,1.7l-1.1-1.04c1.37-2.44.99-5.48-.98-7.55-1.7-1.78,6.41-.57,9.15,6.29Z\" fill=\"#c7eccd\" />\n        <path d=\"M484.38,147.34c.13-.52.63-.72.99-1.04.16.11.3.26.33.4.04.23-.71,2.23-1.43,3.21-.37-.99-.1-1.75.12-2.57Z\" fill=\"#99d99f\" />\n        <path d=\"M487.94,153.95c-.33,2.56-2.95,5.12-4.2,4.31s-.32-4.28,2.09-5.79c.51-.32,1.17-.28,1.55-.02s.64.89.56,1.5Z\" fill=\"#020503\" />\n        <path d=\"M487.32,147.51c-.16.14-.36.14-.38.32-.25-.02-.33.05-.46.21l-.7-.05c.55-2.31,2.59-3.94,5.09-4.11-.48,1.87-1.94,2.91-3.55,3.63Z\" fill=\"#b1e4c0\" />\n        <path d=\"M486.48,148.04c.18.04.32-.01.46-.21.18.02.35-.16.38-.32,1.12.07,2.02-.27,3.09.08-1.21,2.1-3.41,3.25-5.7,2.59l1.77-2.14Z\" fill=\"#b1e4c0\" />\n      </svg>"],["<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"147.660 251.420 71.880 60.178\"><path d=\"M177.96,266.82l-4.12,2.12c-1.33.68-1.72,2.35-.94,3.62,1.79,2.95,6.39,3.39,9.83,1.84l-.38,1.64c-1.42,3.1-3.68,5.79-6.52,7.92l-3.86,2.89c-3.32,2.49-4.9,6.4-4.94,10.48,0,.66-.03,1.41.35,2.3,2.48-4.65,7.22-7.97,12.65-7.88,3.33.06,6.15-.82,8.76-2.86s5.97-2.14,8.6-.23l2.64,2.15c2.17,1.77,4.25,3.48,6.96,2.31.5,2.75.77,5.6.1,8.44-1.23,5.19-4.53,7.68-9.82,8.21-6.74.67-13.48.4-20.24-.44,3.57-4.58,3.82-11.85-.62-13.79-2.06-.9-4.36-.22-6.03,1.26-1.97,1.75-3.09,4.19-3.53,6.8-1.83-2.66-2.41-5.97-1.99-9.37-4.16-2.85-5.8-8.17-4.92-13.15.6-3.45,2.19-6.48,4.31-9.09.23.11.54.61.83.53l2.27-.67c-.08-.5-.3-.86-.47-1.09-.26-.36-.9-.28-1.23-.2,3.04-3.37,7.73-4.22,12.31-3.74ZM171.17,267.96c-1.05.25-1.87.69-2.7,1.26s-1,1.55-.58,2.45c2.09-.78,3.18-1.43,3.28-3.71ZM172.48,273.28c-.52-1.03-1-1.49-1.76-1.87-.94.07-1.76.3-2.64.7.39.58.74,1.47,1.4,1.65,1.02.28,2.1-.26,3.01-.48ZM167.85,274.33c.38-.55,0-1.42-.23-2.03-.86.23-1.92.64-2.36,1.49-.36.7-.21,1.61-.06,2.32,1.03-.48,2.01-.86,2.65-1.78ZM167.56,276.91c-.42-.25-.96-.13-1.46.17-2.62,1.59-3.17,5.56-1.89,6.01,2.03.7,5.55-4.88,3.35-6.18Z\" fill=\"#23604a\" />\n        <path d=\"M187.49,270.77c7.38,2.25,12.8,6.67,16.37,13.48-1.37-.1-2.52-.72-3.72-1.37-5.82-3.13-11.28-2.8-16.51,1.28-2.45,1.91-4.88,3.45-7.78,4.61-3.72,1.49-6.74,4.29-8.32,7.97-.15.34-.11.63-.49.59.04-4.08,1.62-7.99,4.94-10.48l3.86-2.89c2.84-2.13,5.1-4.82,6.52-7.92.85-.17,1.05-1.05.96-1.92.6-.48,1.36-.69,1.81-1.28.67-.89,1.31-1.76,2.37-2.07Z\" fill=\"#c0e8c8\" />\n        <path d=\"M203.86,284.25c1.46,2.79,2.58,5.75,3.15,8.88-2.72,1.16-4.8-.54-6.96-2.31l-2.64-2.15c-2.64-1.9-6.03-1.77-8.6.23s-5.43,2.91-8.76,2.86c-5.43-.09-10.17,3.23-12.65,7.88-.37-.89-.35-1.64-.35-2.3.38.04.34-.25.49-.59,1.59-3.68,4.61-6.48,8.32-7.97,2.91-1.16,5.33-2.7,7.78-4.61,5.23-4.09,10.68-4.41,16.51-1.28,1.2.65,2.35,1.27,3.72,1.37Z\" fill=\"#78be90\" />\n        <path d=\"M190.01,262.87l-1.97.99c-1.11.56,1.29,3.36,5.07,2.38,0,.24-.1.45-.33.56l-3.09,1.51c-1.05.51-1.78,1.55-2.2,2.47-1.06.31-1.7,1.18-2.37,2.07-.45.6-1.21.8-1.81,1.28.09.87-.11,1.75-.96,1.92l.38-1.64c-3.44,1.56-8.04,1.11-9.83-1.84-.78-1.28-.38-2.94.94-3.62l4.12-2.12c3.14-1.62,5.88-4.55,5.17-8.17.9.29,1.89.55,2.9.29,1.09-.28,1.7-1.27,1.87-2.24.38-.05.56.19.76.55.99,1.75,1.28,3.67,1.36,5.63Z\" fill=\"#c7eccd\" />\n        <path d=\"M177.04,309.34c-1.15,1.48-4.98,1.39-7.43,1.05-2.71-.37-3.2-4.11-2.75-6.78s1.56-5.05,3.53-6.8c1.67-1.48,3.97-2.16,6.03-1.26,4.45,1.93,4.19,9.21.62,13.79Z\" fill=\"#78be90\" />\n        <path d=\"M193.11,266.24c-3.78.98-6.19-1.82-5.07-2.38l1.97-.99c2.47-1.24,2.59-4.82,4.9-4.41.75.13,1.47.75,1.71,1.74.58,2.44-1.06,5.4-3.51,6.04Z\" fill=\"#99d99f\" />\n        <path d=\"M187.9,256.7c-.17.97-.79,1.96-1.87,2.24-1.01.26-2,0-2.9-.29-.67-3.38-4.37-4.14-4.04-5.23.45-1.47,5.07-1.68,8.24,1.88.4.45.66.85.57,1.4Z\" fill=\"#99d99f\" />\n        <path d=\"M165.65,270.56c.33-.08.98-.15,1.23.2.17.24.39.6.47,1.09l-2.27.67c-.28.08-.6-.42-.83-.53.4-.5.72-1.24,1.4-1.43Z\" fill=\"#c7eccd\" />\n        <path d=\"M167.56,276.91c2.2,1.3-1.32,6.88-3.35,6.18-1.29-.44-.73-4.42,1.89-6.01.5-.3,1.04-.42,1.46-.17Z\" fill=\"#020503\" />\n        <path d=\"M172.48,273.28c-.91.23-1.99.76-3.01.48-.65-.18-1.01-1.08-1.4-1.65.88-.4,1.7-.63,2.64-.7.77.38,1.25.84,1.76,1.87Z\" fill=\"#c7eccd\" />\n        <path d=\"M167.85,274.33c-.64.92-1.62,1.3-2.65,1.78-.15-.7-.3-1.61.06-2.32.44-.86,1.5-1.26,2.36-1.49.24.61.62,1.47.23,2.03Z\" fill=\"#c7eccd\" />\n        <path d=\"M171.17,267.96c-.09,2.28-1.18,2.92-3.28,3.71-.43-.9-.26-1.88.58-2.45s1.65-1.01,2.7-1.26Z\" fill=\"#c7eccd\" />\n      </svg>","<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"207.568 251.645 71.880 60.178\"><path d=\"M235.8,271.89l-3.24,2.1c-.94.61-1.4,1.73-1.11,2.83.89,3.39,6.27,4.59,10.23,2.33-.35,5.06-4.08,7.91-8.13,10.61-3.71,2.47-5.87,5.6-5.92,9.96,0,.54.05,1.11.33,1.77,2.77-4.43,7.39-6.6,12.72-6.53,2.78.04,5.33-.67,7.63-2.18,2.88-1.89,6.38-2.19,9.39-.49l4.83,2.72c1.58.89,3.4,1.02,4.91.15,1.42,5.96,0,12.6-6.17,14.25-1.78.48-3.51.69-5.4.78-5.89.28-11.69-.02-17.55-.8,2.73-3.47,3.2-9.05-.32-11.33-1.5-.97-3.16-.96-4.77-.33-2.73,1.07-4.63,3.62-5.18,6.52l-.28,1.07c-2.28-2.15-3.63-5.14-3.64-8.34-4.02-2.31-5.75-6.8-4.81-11.28.66-3.15,2.22-5.86,4.05-8.38.29-.12.51.33.68.55.74-.05,1.57-.44,2.29-.79-.07-.54-.29-.95-.66-1.4l-1.27.57c2.96-3.55,6.69-4.58,11.39-4.37ZM229.93,273.18c-1.29.34-2.37.87-3.06,1.86-.35.5-.2,1.25,0,1.83,2.01-.71,3.05-1.53,3.06-3.69ZM231.4,278.31c-.59-.99-1.03-1.41-1.78-1.74l-2.49.73c.31.69.69,1.58,1.43,1.68.99.14,2.05-.29,2.84-.68ZM227.06,279.36c.11-.6-.27-1.36-.42-1.85-.9.38-1.83.77-2.21,1.58-.31.65-.15,1.42-.01,2.24.97-.47,2.18-.89,2.65-1.97ZM227.57,283.27c0-.52-.35-.9-.62-1.07-.28-.17-.87-.23-1.21-.03-2.7,1.54-3.24,5.18-2.01,5.73,1.44.64,3.88-1.78,3.83-4.63Z\" fill=\"#23604a\" />\n        <path d=\"M245.48,275.92c8.06,1.37,15,5.53,19.26,12.64-.89.17-1.74-.18-2.63-.5l-6.23-2.22c-4.01-.83-8.01-.1-11.26,2.39-2.2,1.68-4.45,2.76-7.12,3.53-3.85,1.11-7.15,3.46-9.16,6.9-.25.42-.26.9-.69,1.06.05-4.36,2.21-7.49,5.92-9.96,4.05-2.7,7.77-5.56,8.13-10.61,1.29-.74,2.43-1.64,3.3-2.96l.49-.27Z\" fill=\"#c0e8c8\" />\n        <path d=\"M264.74,288.56c1.24,2.06,2.14,4.27,2.7,6.61-1.51.87-3.33.74-4.91-.15l-4.83-2.72c-3.01-1.69-6.51-1.4-9.39.49-2.29,1.5-4.85,2.22-7.63,2.18-5.32-.08-9.95,2.1-12.72,6.53-.27-.66-.33-1.23-.33-1.77.43-.15.45-.64.69-1.06,2.01-3.44,5.31-5.79,9.16-6.9,2.67-.77,4.92-1.84,7.12-3.53,3.25-2.49,7.26-3.23,11.26-2.39l6.23,2.22c.89.32,1.74.67,2.63.5Z\" fill=\"#78be90\" />\n        <path d=\"M247.28,267.34c-.65.99-2.01.92-2.23,1.27-.65,1.06,2.29,3.05,5.2,2.14-.7,1.68-3.18,1.02-4.46,4.12-.15.37-.55.72-.31,1.06l-.49.27c-.88,1.32-2.02,2.22-3.3,2.96-3.96,2.26-9.34,1.06-10.23-2.33-.29-1.11.17-2.22,1.11-2.83l3.24-2.1c2.87-1.86,5.46-4.92,4.45-8.22l1.59.31c1.63.32,2.85-.97,3.24-2.54,1.44,1.39,1.84,3.82,2.19,5.9Z\" fill=\"#c7eccd\" />\n        <path d=\"M238.33,309.4c-.71.9-1.96,1.27-3.06,1.33-3.31.2-7.02.38-7.28-2.88l-.2-2.53.28-1.07c.55-2.9,2.44-5.45,5.18-6.52,1.61-.63,3.27-.64,4.77.33,3.52,2.28,3.05,7.85.32,11.33Z\" fill=\"#78be90\" />\n        <path d=\"M250.25,270.74c-2.9.9-5.85-1.08-5.2-2.14.21-.35,1.58-.27,2.23-1.27,2.13-1.38,1.79-4.35,3.97-4.41.8-.02,1.69.46,2.04,1.43.87,2.43-.53,5.6-3.04,6.38Z\" fill=\"#99d99f\" />\n        <path d=\"M245.08,261.44c-.39,1.56-1.61,2.85-3.24,2.54l-1.59-.31c-1.02-3.33-4.25-3.65-3.97-4.89.43-1.88,6.89-1.44,8.8,2.66Z\" fill=\"#99d99f\" />\n        <path d=\"M223.38,277.33c.3-.42.49-.83,1.03-1.07l1.27-.57c.37.45.59.86.66,1.4-.71.34-1.55.74-2.29.79-.16-.22-.39-.67-.68-.55Z\" fill=\"#c7eccd\" />\n        <path d=\"M227.57,283.27c.05,2.85-2.39,5.28-3.83,4.63-1.24-.55-.7-4.19,2.01-5.73.34-.19.93-.14,1.21.03s.61.55.62,1.07Z\" fill=\"#020503\" />\n        <path d=\"M231.4,278.31c-.78.38-1.84.82-2.84.68-.74-.11-1.12-.99-1.43-1.68l2.49-.73c.75.32,1.19.75,1.78,1.74Z\" fill=\"#c7eccd\" />\n        <path d=\"M229.93,273.18c0,2.16-1.05,2.98-3.06,3.69-.2-.58-.35-1.33,0-1.83.68-.99,1.77-1.53,3.06-1.86Z\" fill=\"#c7eccd\" />\n        <path d=\"M227.06,279.36c-.47,1.08-1.67,1.5-2.65,1.97-.14-.82-.3-1.59.01-2.24.38-.81,1.31-1.19,2.21-1.58.15.5.53,1.25.42,1.85Z\" fill=\"#c7eccd\" />\n      </svg>","<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"266.023 252.014 71.880 60.178\"><path d=\"M293.76,278.89l-1.37.83c-.97.59-2.24.86-3.03,1.76-.92,1.03-.54,2.73.42,3.74,2.65,2.77,6.81,3.14,10.19,1.32.18.55.02.89,0,1.21-.42,1.99-1.62,3.65-3.18,5.08l-4.91,3.54c-2.34,1.68-4.08,3.85-4.61,6.69-.06.3.08.62.36.61,1.36-.09,4.89-3.36,13.03-3.66,2.32-.09,4.47-.88,6.35-2.16,3.18-2.17,6.98-2.46,10.47-.81l4.57,2.15c1.7.8,3.52.89,5.16.07.76,4.9-1.21,9.43-6.17,10.64-1.93.47-3.81.75-5.86.73l-17.92-.22c2.87-1.22,4.64-4.76,2.88-7-2.54-3.25-10.32-.75-12.61,5.17-2.28-.75-3.83-2.68-4.36-5.06-5.59-1.96-7.92-7.6-5.89-13.06.96-2.59,2.47-4.86,4.2-6.87.08.22.17.47.31.57.34.25,1.68-.16,2.19-.53.24-.18,0-.86-.2-1.07-.21-.23-.69-.25-1.02-.25,2.89-2.85,6.95-3.96,11-3.41ZM284.6,283.36c1.71-.22,3.15-1.47,3.21-3.46-2.04.66-3.77,1.48-3.21,3.46ZM286.19,285.58c1.02.14,1.85-.24,2.66-.6-.45-.64-.89-1.41-1.59-1.6-.76-.21-1.6.22-2.35.44.15.7.51,1.66,1.28,1.76ZM284.47,286.05c.34-.61.01-1.46-.07-2.04-.84.38-1.7.68-2.19,1.39-.45.66-.3,1.58-.22,2.34.93-.41,1.97-.77,2.48-1.69ZM285.09,289.97c.03-.6-.26-1.11-.61-1.35s-.98-.27-1.44.04c-2.33,1.57-3.13,4.85-1.93,5.52,1.4.78,3.86-1.82,3.97-4.21ZM287.29,303.58l-.11.16.11.11.1-.11-.1-.15Z\" fill=\"#23604a\" />\n        <path d=\"M325.28,293.84c-.87.2-1.75.05-2.64-.26l-5.34-1.81c-2.37-.8-4.83-.89-7.32-.58-5.11.65-7.15,4.01-10.21,5.01l-4.58,1.5c-2.88.95-5.26,2.66-7.15,5.04-.25.31-.44.57-.39.91-.28.02-.42-.31-.36-.61.53-2.84,2.27-5.01,4.61-6.69l4.91-3.54c1.56-1.43,2.76-3.09,3.18-5.08.58-.03.54-.76.4-1.32,1.38-.94,2.74-2.02,3.46-3.43,8.06.5,17.33,3.72,21.45,10.85Z\" fill=\"#b9e8c7\" />\n        <path d=\"M325.28,293.84c.97,1.68,1.65,3.5,1.94,5.4-1.64.82-3.46.73-5.16-.07l-4.57-2.15c-3.49-1.64-7.3-1.36-10.47.81-1.88,1.29-4.03,2.08-6.35,2.16-8.14.31-11.67,3.57-13.03,3.66-.05-.34.15-.6.39-.91,1.88-2.38,4.27-4.09,7.15-5.04l4.58-1.5c3.06-1.01,5.11-4.37,10.21-5.01,2.49-.31,4.95-.22,7.32.58l5.34,1.81c.9.3,1.77.45,2.64.26Z\" fill=\"#78be90\" />\n        <path d=\"M305.52,274.72c-.74.88-1.94.89-2.16,1.31-.48.92,1.23,2.36,2.55,2.31l2.35-.09c-.22,1.1-2.71,1.32-3.31,2.52l-1.12,2.23c-.71,1.42-2.07,2.49-3.46,3.43.14.56.18,1.29-.4,1.32.02-.32.18-.66,0-1.21-3.38,1.82-7.54,1.45-10.19-1.32-.97-1.01-1.34-2.71-.42-3.74.8-.89,2.06-1.17,3.03-1.76l1.37-.83c3.06-1.23,6.13-4.7,5.35-8.24l1.61.32c1.56.33,2.59-1.15,2.77-2.57.55,0,.69.56.92,1.04.81,1.69.89,3.53,1.12,5.27Z\" fill=\"#c7eccd\" />\n        <path d=\"M297.26,310.41c-2.65,1.13-8.99,1.02-9.59-.23-.2-.42-.32-1.14-.14-1.6,2.29-5.92,10.07-8.42,12.61-5.17,1.75,2.24-.01,5.78-2.88,7Z\" fill=\"#78be90\" />\n        <path d=\"M308.27,278.25l-2.35.09c-1.33.05-3.03-1.39-2.55-2.31.22-.42,1.41-.43,2.16-1.31,2.1-1.4,1.67-4.29,3.73-4.36.81-.03,1.64.5,2,1.43.98,2.52-.57,5.43-2.99,6.45Z\" fill=\"#99d99f\" />\n        <path d=\"M303.48,268.41c-.18,1.42-1.21,2.9-2.77,2.57l-1.61-.32c-.83-3.74-4.57-4.13-3.58-5.46s4.87-.85,7.25,1.77c.43.47.78.88.7,1.45Z\" fill=\"#99d99f\" />\n        <path d=\"M281.48,283.58c.12-.69.86-.87,1.28-1.28.33,0,.81.01,1.02.25.2.22.44.9.2,1.07-.52.38-1.85.78-2.19.53-.14-.1-.23-.35-.31-.57Z\" fill=\"#c7eccd\" />\n        <path d=\"M285.09,289.97c-.11,2.39-2.58,5-3.97,4.21-1.2-.67-.4-3.95,1.93-5.52.46-.31,1.08-.29,1.44-.04s.64.75.61,1.35Z\" fill=\"#020503\" />\n        <path d=\"M284.47,286.05c-.52.92-1.56,1.28-2.48,1.69-.08-.76-.23-1.68.22-2.34.49-.71,1.36-1.01,2.19-1.39.08.58.41,1.43.07,2.04Z\" fill=\"#c7eccd\" />\n        <path d=\"M286.19,285.58c-.78-.1-1.13-1.06-1.28-1.76.75-.22,1.59-.64,2.35-.44.7.19,1.14.96,1.59,1.6-.81.37-1.64.74-2.66.6Z\" fill=\"#c7eccd\" />\n        <path d=\"M284.6,283.36c-.56-1.98,1.17-2.8,3.21-3.46-.05,1.99-1.5,3.23-3.21,3.46Z\" fill=\"#c7eccd\" />\n        </svg>","<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"332.678 252.223 71.880 60.178\"><path d=\"M349.59,283.04l-3.48,2.42c-1.13.79-1.06,2.64-.13,3.75,2.75,3.27,7.77,3.41,10.95.75.16,1.67-.56,3.27-1.56,4.75-2.55,3.74-7.42,5.35-9.71,10.09.39.14.61,0,.83-.06l9.63-2.1c3.34-.73,6.42-1.44,9.66-2.54,6.03-2.05,12.32-2.75,18.61-1.76,3.16.5,5.98,1.51,8.96,2.55s7.37,2.31,9.72.55c.96,2.39.55,5.02-1.66,6.71-2.45,1.87-6.64,2.42-9.94,2.42h-16.37c.64-1.44-.52-3.34-1.89-4.56-2.88-2.55-6.82-3.87-10.64-3.32-1.79.26-3.37,1.67-3.16,3.5.2,1.67,1.48,3.06,2.79,3.87-3.98-.17-7.84-.92-11.75-1.89l-5.53-1.84c-2.04-.68-4.12-.65-6.1-1.52-3.58-1.57-5.61-5-5.05-8.98.44-3.16,2.1-5.87,4.16-8.16.08.25.15.51.33.62.12.07.35.06.55,0l1.49-.51c.25-.09.07-.78-.07-1.01-.17-.28-.59-.3-.99-.39,2.84-2.42,6.55-3.59,10.36-3.34ZM341.04,287.51c1.98-.36,3.13-1.6,3.19-3.29-1.33.29-2.23.89-3.1,1.67-.29.54-.34,1.18-.1,1.62ZM345.24,289.29c-.35-.64-.76-1.42-1.41-1.61-.86-.26-1.76.12-2.61.27.19.69.54,1.54,1.19,1.72.94.26,1.9-.09,2.83-.38ZM340.88,289.9c.27-.51-.1-1.29-.19-1.76-.76.33-1.54.55-2.02,1.13-.51.61-.4,1.56-.28,2.28.97-.41,2.01-.73,2.49-1.65ZM341.57,293.44c.04-.65-.27-1.15-.78-1.36-.35-.14-.87-.09-1.34.19-2.19,1.33-2.97,4.74-1.81,5.35,1.33.7,3.78-1.59,3.93-4.18Z\" fill=\"#23604a\" />\n        <path d=\"M399.73,296.76c-.65.26-1.28.29-1.91.1l-6.13-1.91c-5.62-1.75-11.31-2.72-17.19-2.25-3.78.31-7.38,1.07-10.74,2.76l-5.08,2.96-7.24,3.18-4.39,2.34c-.36.19-.57.45-.56.79-.22.05-.44.19-.83.06,2.29-4.74,7.16-6.35,9.71-10.09,1-1.47,1.72-3.07,1.56-4.75,1.08-.91,1.93-1.95,2.5-3.39l.84-1.44c2.95-.48,5.77-.79,8.79-.55,8.43.67,16.53,2.98,23.88,7.12,2.58,1.46,4.8,3.09,6.79,5.05Z\" fill=\"#b9e8c7\" />\n        <path d=\"M399.73,296.76c1.38,1.36,2.6,2.86,3.34,4.68-2.34,1.76-6.64.52-9.72-.55s-5.81-2.05-8.96-2.55c-6.29-1-12.58-.3-18.61,1.76-3.24,1.1-6.32,1.81-9.66,2.54l-9.63,2.1c0-.35.2-.61.56-.79l4.39-2.34,7.24-3.18,5.08-2.96c3.36-1.7,6.95-2.46,10.74-2.76,5.88-.48,11.57.5,17.19,2.25l6.13,1.91c.63.19,1.26.16,1.91-.1Z\" fill=\"#78be90\" />\n        <path d=\"M360.77,278.68c-.84.89-2,.86-2.19,1.27-.45.98,1.17,2.43,3.13,2.42h1.73c-.13.5-.88.84-1.45,1.05-.99.36-1.3,1.02-1.71,1.71l-.84,1.44c-.57,1.43-1.42,2.48-2.5,3.39-3.18,2.67-8.19,2.52-10.95-.75-.93-1.1-1-2.96.13-3.75l3.48-2.42c2.85-1.98,5.3-5.09,4.58-8.43,1.05.24,2.07.48,3.03-.11.81-.5,1.42-1.32,1.47-2.37.38-.04.56.2.72.57.86,1.97,1.41,3.93,1.37,5.99Z\" fill=\"#c7eccd\" />\n        <path d=\"M375.09,310.57c-.64.37-1.35.73-2.21.74l-5.32.09c-1.92.03-3.8-.38-5.37-1.35-1.31-.81-2.59-2.2-2.79-3.87-.21-1.82,1.37-3.24,3.16-3.5,3.82-.55,7.76.77,10.64,3.32,1.37,1.22,2.54,3.12,1.89,4.56Z\" fill=\"#78be90\" />\n        <path d=\"M363.43,282.36h-1.73c-1.96.03-3.58-1.43-3.13-2.4.19-.42,1.35-.38,2.19-1.27,2.11-1.25,1.75-4.19,4.1-4.02.92.07,1.77.78,2.02,1.89.55,2.49-1.12,4.91-3.45,5.8Z\" fill=\"#99d99f\" />\n        <path d=\"M358.67,272.12c-.06,1.05-.66,1.87-1.47,2.37-.96.59-1.98.36-3.03.11-.43-2.01-1.83-3.68-3.66-4.74-.43-.25-.63-.64-.56-1.1.25-1.63,5.64-1.74,8.56,2.44.22.31.19.64.17.91Z\" fill=\"#99d99f\" />\n        <path d=\"M337.93,287.67c.43-.48.83-.88,1.31-1.29.39.09.81.11.99.39.14.22.32.92.07,1.01l-1.49.51c-.2.07-.43.07-.55,0-.18-.11-.25-.37-.33-.62Z\" fill=\"#c7eccd\" />\n        <path d=\"M341.57,293.44c-.15,2.59-2.6,4.88-3.93,4.18-1.16-.61-.38-4.02,1.81-5.35.46-.28.99-.33,1.34-.19.51.21.82.71.78,1.36Z\" fill=\"#020503\" />\n        <path d=\"M345.24,289.29c-.93.28-1.89.64-2.83.38-.65-.18-1-1.03-1.19-1.72.85-.15,1.75-.53,2.61-.27.65.2,1.06.98,1.41,1.61Z\" fill=\"#c7eccd\" />\n        <path d=\"M341.04,287.51c-.24-.44-.19-1.09.1-1.62.87-.78,1.76-1.38,3.1-1.67-.06,1.7-1.21,2.93-3.19,3.29Z\" fill=\"#c7eccd\" />\n        <path d=\"M340.88,289.9c-.48.92-1.52,1.24-2.49,1.65-.12-.72-.23-1.67.28-2.28.48-.58,1.27-.8,2.02-1.13.1.47.46,1.25.19,1.76Z\" fill=\"#c7eccd\" />\n      </svg>","<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"401.837 251.974 71.880 60.178\"><path d=\"M429.33,279.77c-.04.2-.14.34-.39.46l-3.22,1.55c-1.37.66-1.94,2.11-1.34,3.51,1.41,3.27,6.79,4.21,10.4,2.26.2.17.13.45.13.68-.44,2.1-1.81,4.09-3.62,5.45l-4.34,3.25c-2.16,1.62-3.64,3.93-3.93,6.66.24.06.46-.06.6-.13,3.73-2.05,7.72-3.3,12.06-3.62,2.39-.17,4.63-.97,6.57-2.37,3.23-2.33,7.12-2.78,10.78-1.03l3.7,2.11c2.33,1.33,5.07,2.54,7.16,1.18.88,4.5-.29,8.8-4.88,10.14-1.85.54-3.66.75-5.64.75l-18.53-.17c2.98-1.07,5.27-4.91,3.45-7.41-2.7-3.73-11.83-.46-13.69,5.72-2.41-.64-3.98-2.66-4.45-5.15-3.6-.61-6.7-2.66-8.06-6.03-2.05-5.09.71-10.28,4.53-13.84.1.21.3.73.51.67l2.02-.53c.05-.35-.03-1.05-.37-1.21-.34-.14-.79.11-1.09.07,5.75-4.41,10.76-2.71,11.63-2.99ZM423.18,280.69c-2.13.28-4.01,1.41-3.32,3.03,1.98-.57,2.93-1.08,3.32-3.03ZM423.94,285.54c-.35-.61-.78-1.54-1.52-1.72-.79-.2-1.65.17-2.43.29.14.69.44,1.57,1.14,1.77.9.25,1.79-.06,2.81-.33ZM416.92,287.57c.9-.39,1.94-.63,2.52-1.41.35-.46.1-1.29,0-1.85-.76.23-1.72.42-2.25,1.12-.42.56-.32,1.41-.26,2.14ZM420.09,289.52c.06-.57-.31-1.16-.66-1.35-.45-.24-1.04-.15-1.56.14-2.05,1.13-3.13,4.16-2.15,5.09,1.07,1.03,4.1-1.1,4.38-3.89Z\" fill=\"#23604a\" />\n          <path d=\"M440.41,282.71c8,.64,16.93,4.68,21.28,11.72-.89.14-1.76,0-2.62-.38l-4.7-2.04c-2.39-1.04-4.86-1.56-7.47-1.61-3.61-.07-6.77,1.26-9.34,3.69-3.64,3.44-8.88,3.18-13.29,7.99-.39.42-.72.85-.66,1.38-.14.08-.36.2-.6.13.28-2.73,1.77-5.04,3.93-6.66l4.34-3.25c1.82-1.36,3.18-3.35,3.62-5.45.39-.02.44-.73.62-.95,1.5-1.09,2.99-2.24,3.92-3.91.14-.26.67-.68.97-.66Z\" fill=\"#b9e8c7\" />\n          <path d=\"M461.69,294.43c1.02,1.65,1.83,3.41,2.2,5.31-2.09,1.36-4.83.15-7.16-1.18l-3.7-2.11c-3.66-1.76-7.55-1.31-10.78,1.03-1.94,1.4-4.19,2.2-6.57,2.37-4.35.31-8.33,1.57-12.06,3.62-.06-.53.27-.96.66-1.38,4.41-4.81,9.65-4.55,13.29-7.99,2.57-2.43,5.72-3.76,9.34-3.69,2.61.05,5.08.58,7.47,1.61l4.7,2.04c.86.37,1.73.51,2.62.38Z\" fill=\"#78be90\" />\n          <path d=\"M441.29,276.21c-1.01,1.11-2.87.82-2.37,2.03.62,1.5,2.92,1.94,4.97,1.49,0,.28-.16.5-.47.64l-2.35,1.13c-.55.26-.89.75-.66,1.21-.3-.02-.82.4-.97.66-.93,1.67-2.41,2.82-3.92,3.91-.18.22-.23.93-.62.95,0-.23.06-.5-.13-.68-3.61,1.95-8.99,1.01-10.4-2.26-.6-1.4-.02-2.86,1.34-3.51l3.22-1.55c.25-.12.35-.26.39-.46,2.99-.95,5.85-4.35,5.29-7.43l2.23.14c1.36-.16,2.14-1.38,2.53-2.61l.52.56c.97,1.86,1.31,3.82,1.39,5.79Z\" fill=\"#c7eccd\" />\n          <path d=\"M434.85,310.46c-2.74.99-5.89.72-8.86.4-1.06-.11-1.65-1.15-1.37-2.09,1.86-6.18,10.99-9.45,13.69-5.72,1.81,2.5-.48,6.34-3.45,7.41Z\" fill=\"#78be90\" />\n          <path d=\"M443.88,279.73c-2.04.45-4.35.01-4.97-1.49-.49-1.21,1.37-.91,2.37-2.03,2.02-.95,1.85-4.13,4.18-3.88.93.1,1.72.8,1.94,1.93.45,2.31-1.19,4.96-3.53,5.47Z\" fill=\"#99d99f\" />\n          <path d=\"M439.38,269.86c-.39,1.24-1.18,2.45-2.53,2.61l-2.23-.14c-.67-3.68-4.22-4.34-4.03-5.52.26-1.69,6.73-1.41,8.8,3.05Z\" fill=\"#99d99f\" />\n          <path d=\"M416.63,283.75l1.07-1c.3.04.75-.21,1.09-.07.35.16.43.86.37,1.21l-2.02.53c-.21.05-.41-.46-.51-.67Z\" fill=\"#c7eccd\" />\n          <path d=\"M420.09,289.52c-.28,2.79-3.32,4.92-4.38,3.89-.97-.94.11-3.97,2.15-5.09.52-.29,1.11-.38,1.56-.14.36.19.72.77.66,1.35Z\" fill=\"#020503\" />\n          <path d=\"M423.94,285.54c-1.01.27-1.91.58-2.81.33-.71-.19-1.01-1.08-1.14-1.77.78-.12,1.64-.49,2.43-.29.74.19,1.17,1.11,1.52,1.72Z\" fill=\"#c7eccd\" />\n          <path d=\"M423.18,280.69c-.4,1.95-1.34,2.47-3.32,3.03-.69-1.63,1.19-2.76,3.32-3.03Z\" fill=\"#c7eccd\" />\n          <path d=\"M416.92,287.57c-.06-.73-.16-1.58.26-2.14.53-.7,1.49-.89,2.25-1.12.11.56.36,1.39,0,1.85-.58.78-1.62,1.02-2.52,1.41Z\" fill=\"#c7eccd\" />\n        </svg>","<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"467.702 251.726 71.880 60.178\"><path d=\"M496.44,267.08c-.08.17-.21.36-.44.47l-3.02,1.54c-.77.39-1.36,1.05-1.5,1.69-.51,2.21,1.64,3.93,4.15,4.54,2.22.54,4.19-.15,6.18-.7-.55,3.9-2.93,6.97-5.99,9.47l-4.3,3.52c-2.79,2.65-4.16,6.17-3.96,9.92.04.69.03,1.43.48,2.27,2.39-5,7.18-8.09,12.73-8.16,2.74-.04,5.01-1.23,7.08-2.88,2.78-2.21,6.29-2.55,9.27-.62l3.32,2.54c2,1.53,4.1,3.15,6.54,2.24.65,3.09.97,6.29.22,9.5-1.24,5.26-4.52,7.52-9.89,7.95-6.6.52-13.15.33-19.73-.55,3.01-3.43,4.31-9.91.95-13.08-1.73-1.63-4.33-1.64-6.34-.41-2.76,1.69-4.29,4.51-4.78,7.69-2.23-2.76-3.11-6.32-2.79-10.04-4.37-3.38-5.83-9-4.49-14.32.7-2.81,2.08-5.31,3.82-7.46.06.2.13.74.3.77.88,0,1.62-.38,2.4-.7-.05-.4-.17-.97-.51-1.18-.38-.23-.95.03-1.33.04,3.03-3.12,7.29-4.51,11.64-4.08ZM490.33,268.44c-1.02.21-1.88.61-2.66,1.22s-.93,1.53-.41,2.37c2.07-.91,2.9-1.24,3.07-3.59ZM491.49,273.65l-.74-1.06c-.39-.56-.98-.81-1.66-.62l-1.74.47c.23.63.64,1.56,1.34,1.74.93.24,1.87-.31,2.81-.52ZM487.14,274.57c.21-.61-.13-1.34-.23-1.85-.89.34-1.84.75-2.19,1.59-.28.67-.17,1.42-.01,2.26.89-.49,2.07-.94,2.43-1.99ZM488.05,278.89c.08-.67-.16-1.29-.6-1.59-.36-.25-1-.27-1.46.04-2.4,1.64-3.15,5.06-2.02,5.84,1.33.92,3.79-1.79,4.08-4.3Z\" fill=\"#23604a\" />\n        <path d=\"M523.95,284.69c-.64.16-1.16.06-1.67-.18l-3.82-1.83c-5.83-2.78-10.68-2.4-15.59,1.96-2.15,1.91-4.46,3.28-7.07,4.46-3.58,1.62-6.3,4.44-7.81,8.05-.12.28-.21.4-.41.41-.2-3.75,1.17-7.27,3.96-9.92l4.3-3.52c3.06-2.51,5.44-5.57,5.99-9.47.37-.1.59-.02,1.04-.5l3.24-3.46c5.27,1.38,10,4.13,13.69,8.05,1.76,1.86,3.03,3.86,4.17,5.96Z\" fill=\"#c0e8c8\" />\n        <path d=\"M523.95,284.69c1.41,2.59,2.41,5.36,3.02,8.26-2.43.91-4.54-.71-6.54-2.24l-3.32-2.54c-2.98-1.93-6.49-1.59-9.27.62-2.06,1.64-4.33,2.84-7.08,2.88-5.55.08-10.34,3.16-12.73,8.16-.45-.84-.44-1.57-.48-2.27.2-.01.3-.13.41-.41,1.51-3.6,4.23-6.43,7.81-8.05,2.61-1.18,4.92-2.55,7.07-4.46,4.91-4.36,9.76-4.74,15.59-1.96l3.82,1.83c.51.24,1.04.34,1.67.18Z\" fill=\"#78be90\" />\n        <path d=\"M508.45,262.79c-.67.64-1.39.95-2.24,1.37s1.02,2.99,4.96,2.28c-.58.67-1.59,1.3-2.49,1.59-1.49.48-1.99,1.54-2.6,2.65l-3.24,3.46c-.45.48-.67.4-1.04.5-1.99.55-3.96,1.24-6.18.7-2.51-.61-4.66-2.33-4.15-4.54.15-.64.73-1.3,1.5-1.69l3.02-1.54c.23-.12.36-.3.44-.47,3.04-1.27,5.65-4.83,4.74-7.94l1.99.25c1.51.22,2.3-1.33,2.44-2.75,1.11,1.1,1.78,2.63,2,4.28l.35,1.67c.05.23.25.29.5.21Z\" fill=\"#c7eccd\" />\n        <path d=\"M497.56,309.84c-1.15,1.31-5.1,1.18-7.53.82-2.6-.39-3.04-4.01-2.64-6.62.48-3.18,2.02-6,4.78-7.69,2.02-1.23,4.61-1.22,6.34.41,3.36,3.17,2.06,9.65-.95,13.08Z\" fill=\"#78be90\" />\n        <path d=\"M511.18,266.44c-3.95.71-5.79-1.88-4.96-2.28s1.58-.73,2.24-1.37c1.91-1.84,1.81-4.02,3.52-4.2.76-.08,1.43.24,1.89.89,1.57,2.22-.06,5.69-2.69,6.95Z\" fill=\"#99d99f\" />\n        <path d=\"M505.6,256.64c-.14,1.41-.93,2.96-2.44,2.75l-1.99-.25c-1.02-3.49-4.42-3.66-3.99-5.06.6-1.91,6.69-1.04,8.42,2.56Z\" fill=\"#99d99f\" />\n        <path d=\"M483.94,272.22l.86-1.06c.38,0,.96-.27,1.33-.04.34.21.46.78.51,1.18-.78.32-1.52.7-2.4.7-.17-.03-.24-.57-.3-.77Z\" fill=\"#c7eccd\" />\n        <path d=\"M488.05,278.89c-.29,2.5-2.75,5.22-4.08,4.3-1.13-.78-.38-4.2,2.02-5.84.46-.31,1.1-.29,1.46-.04.44.3.68.92.6,1.59Z\" fill=\"#020503\" />\n        <path d=\"M491.49,273.65c-.94.22-1.88.77-2.81.52-.7-.18-1.11-1.11-1.34-1.74l1.74-.47c.68-.18,1.27.06,1.66.62l.74,1.06Z\" fill=\"#c7eccd\" />\n        <path d=\"M490.33,268.44c-.17,2.35-1,2.68-3.07,3.59-.52-.84-.34-1.78.41-2.37.78-.61,1.64-1.01,2.66-1.22Z\" fill=\"#c7eccd\" />\n        <path d=\"M487.14,274.57c-.36,1.05-1.54,1.51-2.43,1.99-.15-.84-.27-1.59.01-2.26.35-.83,1.3-1.24,2.19-1.59.1.51.44,1.24.23,1.85Z\" fill=\"#c7eccd\" />\n      </svg>"]];
const rushPalettes=[{"blue":{"#91daae":"#86b0e2","#93dbaf":"#86b0e2","#c2edd2":"#c2d9f4","#c1edd1":"#c2d9f4","#c1edd2":"#c2d9f4","#cbf0d8":"#c2d9f4"},"yellow":{"#91daae":"#e2ce86","#93dbaf":"#e2ce86","#c2edd2":"#f4e9c2","#c1edd1":"#f4e9c2","#c1edd2":"#f4e9c2","#cbf0d8":"#f4e9c2"},"red":{"#91daae":"#e28691","#93dbaf":"#e28691","#c2edd2":"#f4c2c8","#c1edd1":"#f4c2c8","#c1edd2":"#f4c2c8","#cbf0d8":"#f4c2c8"},"orange":{"#91daae":"#e2af86","#93dbaf":"#e2af86","#c2edd2":"#f4d8c2","#c1edd1":"#f4d8c2","#c1edd2":"#f4d8c2","#cbf0d8":"#f4d8c2"},"purple":{"#91daae":"#ba86e2","#93dbaf":"#ba86e2","#c2edd2":"#dec2f4","#c1edd1":"#dec2f4","#c1edd2":"#dec2f4","#cbf0d8":"#dec2f4"},"pink":{"#91daae":"#e286b8","#93dbaf":"#e286b8","#c2edd2":"#f4c2dd","#c1edd1":"#f4c2dd","#c1edd2":"#f4c2dd","#cbf0d8":"#f4c2dd"},"cyan":{"#91daae":"#86dde2","#93dbaf":"#86dde2","#c2edd2":"#c2f1f4","#c1edd1":"#c2f1f4","#c1edd2":"#c2f1f4","#cbf0d8":"#c2f1f4"},"black":{"#91daae":"#687282","#93dbaf":"#687282","#c2edd2":"#7b8595","#c1edd1":"#7b8595","#c1edd2":"#7b8595","#cbf0d8":"#7b8595"},"white":{"#91daae":"#cfd4d7","#93dbaf":"#cfd4d7","#c2edd2":"#e1e4e6","#c1edd1":"#e1e4e6","#c1edd2":"#e1e4e6","#cbf0d8":"#e1e4e6"}},{"blue":{"#7dc99c":"#6395cf","#7eca9c":"#6395cf","#c7eccd":"#b1cdee","#a6e0b9":"#8cb3e0","#53a270":"#2a63a5","#b9e8c7":"#b1cdee"},"yellow":{"#7dc99c":"#cfb763","#7eca9c":"#cfb763","#c7eccd":"#eee1b1","#a6e0b9":"#e0ce8c","#53a270":"#a58a2a","#b9e8c7":"#eee1b1"},"red":{"#7dc99c":"#cf6370","#7eca9c":"#cf6370","#c7eccd":"#eeb1b8","#a6e0b9":"#e08c96","#53a270":"#a52a39","#b9e8c7":"#eeb1b8"},"orange":{"#7dc99c":"#cf9463","#7eca9c":"#cf9463","#c7eccd":"#eeccb1","#a6e0b9":"#e0b28c","#53a270":"#a5612a","#b9e8c7":"#eeccb1"},"purple":{"#7dc99c":"#9f63cf","#7eca9c":"#9f63cf","#c7eccd":"#d3b1ee","#a6e0b9":"#bb8ce0","#53a270":"#6f2aa5","#b9e8c7":"#d3b1ee"},"pink":{"#7dc99c":"#cf639d","#7eca9c":"#cf639d","#c7eccd":"#eeb1d2","#a6e0b9":"#e08cb9","#53a270":"#a52a6c","#b9e8c7":"#eeb1d2"},"cyan":{"#7dc99c":"#63c8cf","#7eca9c":"#63c8cf","#c7eccd":"#b1ebee","#a6e0b9":"#8cdbe0","#53a270":"#2a9ea5","#b9e8c7":"#b1ebee"},"black":{"#7dc99c":"#5d6673","#7eca9c":"#5d6673","#c7eccd":"#747f90","#a6e0b9":"#697383","#53a270":"#474f59","#b9e8c7":"#747f90"},"white":{"#7dc99c":"#c2c9cc","#7eca9c":"#c2c9cc","#c7eccd":"#dbdfe1","#a6e0b9":"#d0d5d7","#53a270":"#acb5b9","#b9e8c7":"#dbdfe1"}},{"blue":{"#99d99f":"#7ea7d8","#c7eccd":"#cbddf2","#127342":"#0f3d74","#a6e0b9":"#b6cde9","#78cb95":"#6e99cc","#b1e4c0":"#b6cde9","#80d097":"#7ea7d8"},"yellow":{"#99d99f":"#d8c47e","#c7eccd":"#f2e9cb","#127342":"#745e0f","#a6e0b9":"#e9deb6","#78cb95":"#ccb76e","#b1e4c0":"#e9deb6","#80d097":"#d8c47e"},"red":{"#99d99f":"#d87e89","#c7eccd":"#f2cbd0","#127342":"#740f1b","#a6e0b9":"#e9b6bc","#78cb95":"#cc6e79","#b1e4c0":"#e9b6bc","#80d097":"#d87e89"},"orange":{"#99d99f":"#d8a67e","#c7eccd":"#f2ddcb","#127342":"#743c0f","#a6e0b9":"#e9cdb6","#78cb95":"#cc986e","#b1e4c0":"#e9cdb6","#80d097":"#d8a67e"},"purple":{"#99d99f":"#b07ed8","#c7eccd":"#e1cbf2","#127342":"#480f74","#a6e0b9":"#d3b6e9","#78cb95":"#a36ecc","#b1e4c0":"#d3b6e9","#80d097":"#b07ed8"},"pink":{"#99d99f":"#d87eaf","#c7eccd":"#f2cbe0","#127342":"#740f46","#a6e0b9":"#e9b6d2","#78cb95":"#cc6ea1","#b1e4c0":"#e9b6d2","#80d097":"#d87eaf"},"cyan":{"#99d99f":"#7ed3d8","#c7eccd":"#cbf0f2","#127342":"#0f6e74","#a6e0b9":"#b6e6e9","#78cb95":"#6ec7cc","#b1e4c0":"#b6e6e9","#80d097":"#7ed3d8"},"black":{"#99d99f":"#646e7d","#c7eccd":"#7c8796","#127342":"#373d45","#a6e0b9":"#747f90","#78cb95":"#5e6876","#b1e4c0":"#747f90","#80d097":"#646e7d"},"white":{"#99d99f":"#cbd0d3","#c7eccd":"#e2e5e7","#127342":"#9aa5ab","#a6e0b9":"#dbdfe1","#78cb95":"#c4cace","#b1e4c0":"#dbdfe1","#80d097":"#cbd0d3"}},{"blue":{"#99d99f":"#92b5df","#c7eccd":"#c0d5ee","#c0e8c8":"#c0d5ee","#78be90":"#7098c6","#23604a":"#022b5b","#b9e8c7":"#c0d5ee"},"yellow":{"#99d99f":"#dfce92","#c7eccd":"#eee4c0","#c0e8c8":"#eee4c0","#78be90":"#c6b370","#23604a":"#5b4702","#b9e8c7":"#eee4c0"},"red":{"#99d99f":"#df929b","#c7eccd":"#eec0c5","#c0e8c8":"#eec0c5","#78be90":"#c6707a","#23604a":"#5b020d","#b9e8c7":"#eec0c5"},"orange":{"#99d99f":"#dfb592","#c7eccd":"#eed5c0","#c0e8c8":"#eed5c0","#78be90":"#c69770","#23604a":"#5b2a02","#b9e8c7":"#eed5c0"},"purple":{"#99d99f":"#bd92df","#c7eccd":"#dac0ee","#c0e8c8":"#dac0ee","#78be90":"#a070c6","#23604a":"#34025b","#b9e8c7":"#dac0ee"},"pink":{"#99d99f":"#df92bc","#c7eccd":"#eec0d9","#c0e8c8":"#eec0d9","#78be90":"#c6709e","#23604a":"#5b0232","#b9e8c7":"#eec0d9"},"cyan":{"#99d99f":"#92dadf","#c7eccd":"#c0ebee","#c0e8c8":"#c0ebee","#78be90":"#70c1c6","#23604a":"#02565b","#b9e8c7":"#c0ebee"},"black":{"#99d99f":"#6a7584","#c7eccd":"#788393","#c0e8c8":"#788393","#78be90":"#5d6775","#23604a":"#2f343b","#b9e8c7":"#788393"},"white":{"#99d99f":"#d1d6d8","#c7eccd":"#dfe2e4","#c0e8c8":"#dfe2e4","#78be90":"#c3cacd","#23604a":"#929da4","#b9e8c7":"#dfe2e4"}}];
/* V67 — directional double-tap headbutt. Cooldown uses simulation time. */
const RUSH_COOLDOWN=4,RUSH_WIND=.12,RUSH_TRAVEL=.25,RUSH_END=.55;
let rushMove=null,rushReadyAt=0,rushTapAt=-Infinity,rushTapDir=0,rushStickDir=0;
const rushArtCache=new Map();
function rushArt(i,f,color){if(color==='green')return src(i,1);
 const key=i+':'+f+':'+color;if(rushArtCache.has(key))return rushArtCache.get(key);
 const palette=rushPalettes[i]?.[color]||{};
 const svg=rushFrames[i][f].replace(/#[a-fA-F0-9]{6}/g,c=>palette[c]||c);
 const url='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);rushArtCache.set(key,url);return url;
}
function preloadRush(color){if(color.startsWith('hidden-'))return;for(let i=0;i<4;i++)for(let f=0;f<6;f++)preload(rushArt(i,f,color))}
function rushTap(d,now=performance.now(),windowMs=300){
 if(mode!=='running'||playerStunned()||now<inputReadyAt||!d)return false;
 const double=rushTapDir===d&&now-rushTapAt<=windowMs;
 rushTapDir=d;rushTapAt=double?-Infinity:now;
 if(double)return castRush(d);return false;
}
function castRush(d){if(grove)return grove.dash(d);
 d=raidControlDirection(d);
 if(!sceneInputReady()||playerStunned()||state.hp<=0||rushMove||elapsed<rushReadyAt||!grounded||slamActive||whaleActive())return false;
 if(boss?.stompPush||boss?.stageConfig&&elapsed<boss.knockUntil)return false;
 rushReadyAt=elapsed+RUSH_COOLDOWN;rushMove={start:elapsed,d,stage:stage(state.level),color:state.color,kills:0,bossHit:false,cap:[2,3,4,4][stage(state.level)],impact:false};
 target=null;backJump=false;attackDirection=d;dir=facing=d<0?2:6;turnAt=0;motionUntil=0;
 groundBurst('rush-start',ground-z);updateRushUI();return true;
}
function rushTravel(){return rushMove&&elapsed-rushMove.start>=RUSH_WIND&&elapsed-rushMove.start<RUSH_WIND+RUSH_TRAVEL}
function rushStep(dt){
 if(!rushMove)return false;const r=rushMove,t=elapsed-r.start;
 if(whaleActive()||elapsed< (boss?.knockUntil||0)){finishRush(false);return false}
 if(t>=RUSH_END){finishRush();return false}
 const from=Math.max(RUSH_WIND,t-dt),to=Math.min(RUSH_WIND+RUSH_TRAVEL,t);
 if(to>from){
  // Short burst: ease into and out of the dash without frame-rate-dependent distance.
  const ease=q=>q*q*(3-2*q),a=(from-RUSH_WIND)/RUSH_TRAVEL,b=(to-RUSH_WIND)/RUSH_TRAVEL;
  x+=r.d*.32*(ease(b)-ease(a));
 }
 return true;
}
function rushHit(prev,w,h){
 const r=rushMove;if(!r||elapsed-r.start<RUSH_WIND||elapsed-r.start>RUSH_WIND+RUSH_TRAVEL+.05)return;
 const pw=player.offsetWidth,ph=player.offsetHeight;
 const contact=e=>{const ew=e.el.offsetWidth,eh=e.el.offsetHeight,reach=(pw*.65+ew*.40)/w,low=Math.min(prev,x)-reach,high=Math.max(prev,x)+reach;
  return e.x>=low&&e.x<=high&&(e.x-prev)*r.d>=-reach*.35&&Math.abs((e.z||0)+eh/h*.45-z-ph/h*.45)<(ph+eh)*.40/h};
 const victims=enemies.filter(contact).sort((a,b)=>(a.x-b.x)*r.d).slice(0,Math.max(0,r.cap-r.kills));
 for(const e of victims){const i=enemies.indexOf(e);if(i>=0&&damageEnemy(i,'skillKill',100,true)){r.kills++;rushImpact(e.x,e.z||0,r.d)}}
 if(boss&&!r.bossHit&&contact(boss)){r.bossHit=true;rushImpact(boss.x,boss.z||0,r.d);damageBoss(10,'rush')}
}
function rushImpact(xx,zz,d){
 const el=document.createElement('div');el.className='rush-impact';el.style.left=(xx-cam)*100+'%';el.style.top=(ground-zz-.025)*100+'%';el.style.setProperty('--rush-dir',d);el.innerHTML='<strong>쿵!</strong><i></i><i></i><i></i>';game.append(el);setTimeout(()=>el.remove(),420);
 if(!rushMove?.impact){if(rushMove)rushMove.impact=true;game.classList.remove('rush-shake');game.classList.add('rush-shake');setTimeout(()=>game.classList.remove('rush-shake'),180);rushSound()}
}
let rushAudio=null;
function rushSound(){window.DumiAudio?.play('rush')}
function finishRush(announce=true){const r=rushMove;rushMove=null;player.classList.remove('rushing','rush-rare');const img=$('rushSprite');if(img)img.hidden=true;if(announce&&r?.kills&&mode==='running')popup('돌격! '+r.kills+'마리 처치','#ffec9b')}
function resetRush(){finishRush(false);rushReadyAt=0;rushTapAt=-Infinity;rushTapDir=rushStickDir=0;game.classList.remove('rush-shake');game.querySelectorAll('.rush-impact').forEach(e=>e.remove())}
function updateRushUI(){
 const el=$('rushStatus'),img=$('rushSprite'),r=rushMove;if(!el||!img)return;
 el.hidden=mode!=='running';const left=Math.max(0,rushReadyAt-elapsed);
 setText($('rushLabel'),r?'돌격!':left?'돌격 · '+Math.ceil(left)+'초':'돌격 · 준비');
 el.classList.toggle('rush-ready',!left&&!r);el.style.setProperty('--rush-progress',(1-left/RUSH_COOLDOWN)*100+'%');
 const active=!!r&&mode==='running';player.classList.toggle('rushing',active);const rare=active&&(r.color.startsWith('hidden-')||!!battleJob(DumiRecords.journey(records).form,state.color));player.classList.toggle('rush-rare',rare);img.hidden=!active||rare;
 if(active){const t=elapsed-r.start,f=t<.04?0:t<.085?1:t<.12?2:t<.37?3:t<.46?4:5;
  if(rare){sprite.style.transform='scale('+(f===3?1.42:f===2||f===4?1.1:1)+','+(f===3?.66:f===2||f===4?.83:1)+')';sprite.style.scale=r.d>0?'-1 1':'1 1'}
  else{setImage(img,rushArt(r.stage,f,r.color));img.style.scale=r.d>0?'-1 1':'1 1'}
 }else sprite.style.removeProperty('transform');
}

/* V65 — ticket inventory notification on the summon menu. */
function hasMemberAccess(){return window.DumiSave?.isSignedIn?.()===true}
function updateMemberLocks(){
 const locked=!hasMemberAccess();
 for(const id of ['giftOpen','onlineRewardOpen']){
  const b=$(id);if(!b)continue;
  const lobbyEntry=b.classList.contains('lobby-destination');if(b.disabled!==(locked&&!lobbyEntry))b.disabled=locked&&!lobbyEntry;if(lobbyEntry){b.classList.toggle('member-locked',locked);const lock=b.querySelector('.lobby-lock');if(lock)lock.hidden=!locked;}
  if(b.dataset.memberLocked===String(locked))continue;
  b.dataset.memberLocked=String(locked);
  const label=({giftOpen:'선물함',onlineRewardOpen:'30분 접속 보상'})[id];
  b.title=locked?'로그인 후 이용할 수 있어요':label;
  b.setAttribute('aria-label',label+(locked?' · 로그인 필요':''));
  if(id==='onlineRewardOpen'&&locked){b.querySelector('.online-label').textContent='로그인 필요';b.querySelector('.online-fill').style.width='0%';b.querySelector('.online-track').setAttribute('aria-valuenow','0')}
 }
}
let nextHudRefresh=0;
let stunControlState=false;
const dungeonChain=createKillChain(game);
function updateHealthGauge(current,cap){
 const bar=$('hpbar'),hp=Math.min(cap,Math.max(0,current)),low=hp>0&&hp<=cap*.3;
 setText($('hp'),Math.ceil(hp*10)/10+' / '+cap);
 bar.style.width=(cap>0?hp/cap*100:0)+'%';
 bar.classList.toggle('low-health',low);
 setText(bar.parentElement.previousElementSibling,low?'위험':'HP');
}
function ui(){if(mode==='running'&&abyssRun?.kind!=='duel')dungeonChain(state,state.kills,elapsed);const stamp=performance.now();if(mode!=='running'||stamp>=nextHudRefresh){nextHudRefresh=stamp+100;updateHealUI();updateAutoAttackUI();updateMemberLocks();updateGiftBadge();if($('lifeCount').textContent!==String(records.lifeOrbs))$('lifeCount').textContent=records.lifeOrbs;showBPBalance();if(game.dataset.stage!==String(state.mapStage??0))game.dataset.stage=String(state.mapStage??0);updateRegion();updateGearUI();updateUltimateUI();updateBagUI();updateWhaleUI();updateIpadActions();}let i=stage(state.level),career=DumiRecords.journey(records),shown=career.form,req=requirement(state.level),cap=stateHpCap(state),key=[career.total,state.hp,state.level,state.color,state.xp,state.count,state.kills,Math.floor(state.time)].join(',');
 if(key!==prevUI){prevUI=key;updateHealthGauge(state.hp,cap);$('xp').textContent=state.level>=CLEAR_LEVEL?'MAX':state.xp+'/'+req;$('xpbar').style.width=(state.level>=CLEAR_LEVEL?100:state.xp/req*100)+'%';$('name').textContent=career.name+' Lv.'+career.level;$('level').textContent=(state.fieldSession?'자유 필드 · ':grove&&(abyssRun||state.mapStage>=1)?difficultyName(state.difficulty)+' · ':'')+'전투 '+state.level+'단계';$('count').textContent=state.count;$('kills').textContent=state.kills;$('time').textContent=Math.floor(state.time)+'초';}
 if(facing!==dir&&performance.now()>=turnAt){facing=DumiRecords.turnStep(facing,dir);turnAt=performance.now()+43;}showBattleHero(shown,state.color,facing,hurtUntil>performance.now());updateRushUI();if(!grove){player.style.left=(x-cam)*100+'%';game.style.backgroundPositionX=(-cam*game.clientWidth)+'px';$('house').style.left=(HOUSE-cam)*100+'%';$('house').hidden=!journey||state.mapStage>=6;const crystalVisible=runOpen&&journey&&state.mapStage<6&&state.level>=CLEAR_LEVEL;$('returnCrystal').hidden=!crystalVisible;$('returnCrystal').style.left=(RETURN_CRYSTAL-cam)*100+'%';$('doorHint').hidden=true}const goal=grove?grove.goal():journey?(state.mapStage>=6?(stageBossWon?'보스 처치 완료!':boss?'보스를 물리치세요':'보스 전투 지역으로 이동하세요'):state.level>=CLEAR_LEVEL?'집 앞 귀환 지점에 닿으세요':'Lv.12 달성 후 집 앞 귀환 지점 발견'):'튜미로 진화하세요 · Lv.10';if($('goal').textContent!==goal)$('goal').textContent=goal;$('journeyHud').hidden=!journey||!!boss?.stageConfig||stageBossWon;setText($('destinationLabel'),state.mapStage>=6?'보스까지':'귀환 지점까지');const finishX=state.mapStage>=6?BOSS_GATE:RETURN_CRYSTAL;const progressPct=Math.min(100,Math.max(0,(x-.5)/(finishX-.5)*100));$('progress').style.width=progressPct+'%';setText($('distance'),Math.round(progressPct)+'%');$('attack').disabled=mode!=='running'||state.hp<=0;const skill=doomLabel();if($('skillLabel').textContent!==skill)$('skillLabel').textContent=skill;$('attack').classList.toggle('charging',elapsed<attackAt);const sp=spiritActive(),spWait=Math.max(0,Math.ceil(spiritCooldown-elapsed));$('spirit').disabled=mode!=='running'||spWait>0;$('spirit').classList.toggle('spirit-on',sp);setText($('spiritLabel'),sp?'무적 '+Math.ceil(spiritUntil-elapsed)+'초':spWait?'재사용 '+spWait+'초':'듐의 보호막');player.classList.toggle('spirit-active',sp&&mode==='running');setText($('chapter'),mapLabel(state.mapStage)+(state.difficulty==='easy'?' · 이지':state.difficulty==='legend'?' · LEGEND':state.difficulty==='hero'?' · HERO':'')+' · '+(journey?(state.mapStage>=6?(boss||stageBossWon?'보스전':'보스 진입'):'귀환'):mapConfig(state.mapStage).name));if(!grove){player.style.bottom=((1-ground+z)*100)+'%';player.classList.toggle('airborne',!grounded);player.classList.toggle('ascending',!grounded&&vy>0);player.classList.toggle('descending',!grounded&&vy<=0);player.classList.toggle('squash',motionUntil>elapsed&&motion==='squash');player.classList.toggle('firing',motionUntil>elapsed&&motion==='fire');$('shadow').style.left=(x-cam)*100+'%';let shadowFloor=0;const shadowHalf=player.offsetWidth/Math.max(1,game.clientWidth)*.22;for(const p of platforms)if(p.z<=z+.002&&Math.abs(p.x-x)<p.w/2+shadowHalf)shadowFloor=Math.max(shadowFloor,p.z);let shadowGap=z-shadowFloor;$('shadow').style.bottom=(1-ground+shadowFloor)*100+'%';$('shadow').style.transform='translate(-50%,50%) scale('+Math.max(.25,1-shadowGap*2)+')';$('shadow').style.opacity=Math.max(.12,1-shadowGap*2);player.classList.toggle('invulnerable',immuneUntil>elapsed)}setText($('passive'),state.fieldSession?'획득 '+state.fieldSession.bp.toLocaleString()+' BP':((playerAttackBonus()||state.defenseBonus)?'공격 +'+playerAttackBonus().toFixed(1)+' · 방어 +'+(state.defenseBonus||0).toFixed(1)+' / ':'')+'소생 '+(revived?'사용 완료':'1회 보유')+(i===3?' · 숲의 심판 '+(novaUsed?'사용 완료':'준비'):''));$('doubleJumpStatus').hidden=i<2;setText($('doubleJumpStatus'),'2단 점프 '+(airJumpUsed?'사용 완료':'준비'));if(shown+state.color!==prevStage){prevStage=shown+state.color;sprite.alt=career.name;$('evolutions').innerHTML=DumiRecords.forms.slice(0,shown+1).map((n,j)=>'<div class="evo '+(j<=shown?'unlocked ':'')+(shown===j?'current':'')+'"><img src="'+(battleJob(j,state.color)||src(j,1,false,state.color))+'" alt=""><span>'+n+'</span></div>').join('')}
 if(abyssRun)nativeAbyssUI();
 const stunnedNow=playerStunned();if(stunnedNow!==stunControlState){stunControlState=stunnedNow;for(const id of ['attack','ultimateSkill','spirit','healSkill','bagInspect','gearInspect','whaleSkill','mobileRush','mobileDoubleJump','jump','left','right','front','mobileStick'])$(id)?.classList.toggle('stun-locked',stunnedNow)}player.classList.toggle('player-stunned',playerStunned());if(playerStunned())player.dataset.stunSeconds=Math.ceil(state.stunUntil-elapsed)+'초';else delete player.dataset.stunSeconds;
}
function settleForestItems(result){
 const pending=state.pendingForest
 delete state.pendingForest
 if(!pending)return
 if(result!=='cleared'&&result!=='dead'){state.pickedItems={};return}
 // Retired generic scroll pickups are no longer credited.
 for(const [id,n] of Object.entries(pending.scrolls)){
  const album=records.mobAlbum??={}
  const row=album[id]??={owned:false,pieces:0}
  row.tries=(Number(row.tries)||0)+n
 }
}
// Keep the actual earned level change until the player returns to the visible town.
let pendingTownLevelUp=null,townLevelUpUntil=0;
function queueTownLevelUp(j){
 if(!j||!Number.isFinite(j.previous)||j.level<=j.previous)return;
 pendingTownLevelUp={previous:pendingTownLevelUp?.previous??j.previous,level:j.level,name:j.name,evolved:!!(pendingTownLevelUp?.evolved||j.evolved)};
}
function hasTownLevelUp(){return !!pendingTownLevelUp||performance.now()<townLevelUpUntil}
function takeTownLevelUp(){
 const j=pendingTownLevelUp;
 if(j){pendingTownLevelUp=null;townLevelUpUntil=performance.now()+2400}
 return j;
}
// Final-boss clearance, not per-monster loot. Uses the same rates as the sanctuary.
function awardDungeonTicket(r,run,result,random=Math.random){
 if(result!=='cleared'||run.hunting||run.fieldSession)return;
 const chance=DUEL_RAID_GRADES[run.difficulty]?.ticket||0;
 if(chance&&random()<chance){
  const id='duel-guardian-ticket',before=r.fieldBag?.[id]||0;
  DumiRecords.addItem(r,id,1);
  run.duelTicketReward=Math.max(0,(r.fieldBag?.[id]||0)-before);
 }
}
function recordRun(result){if(abyssRun){finishNativeAbyss(result==='cleared','도전 종료');return}if(!runOpen)return;if(!state.fieldSession&&(result==='cleared'||result==='dead'))beginResultBalance(state);runOpen=false;queueMicrotask(()=>{if(!runOpen)releaseAdventure()});if(state.fieldSession)return;settleForestItems(result);if(state.gearLootResult&&window.DumiEquipment){const settled=window.DumiEquipment.settle(records,state.mapStage,state.difficulty,{loot:state.gearLootResult,kills:Math.floor(state.kills),result,hunting:state.hunting});Object.assign(records,settled.next);state.gearRewards=settled.items;}if(!state.hunting&&result==='cleared'&&state.difficulty!=='easy'){DumiGrowth.drop(records,state.mapStage);awardDungeonTicket(records,state,result)}DumiProgress.record(records,state,state.hunting&&result==='cleared'?'hunt':result);VillageMissions.run(records,state,state.hunting&&result==='cleared'?'hunt':result);if(result==='cleared'&&state.demovePart)state.oldRouteTime=DumiDemove.best(records,state.mapStage,state.demovePart,state.difficulty)||0;
 const rec=DumiRecords.finish(records,state,result);if(result==='cleared'&&Number(state.mapStage)===0&&(!state.demovePart||state.demovePart===4)){ForestLessons.grant(records,records.firstForestQuest==='chapter1');if(!state.hunting&&window.DumiEquipment){const already=records.gearOwned?.['sprout-wand']===true;if(window.DumiEquipment.grantStarter(records)&&!already)(state.gearRewards??=[]).push({gear:'sprout-wand',got:1});}}queueTownLevelUp(state.journeyReward);DumiRecords.save(gameStorage,records);showBPBalance()}
function openRecords(tab='history',initialFilter=null){if(DumiMotion.protectedMode(mode))return;if(mode==='records'||mode==='crystal'||mode==='crystalResult'||mode==='crystalOpening'||mode==='reviveOffer')return;records.bestDrops=Math.max(records.bestDrops,best);recordReturn=mode==='running'?'paused':mode;recordTab=typeof tab==='string'?tab:'history';if(recordTab==='bosses')bossBookFilter=initialFilter==='known'?'known':!runOpen&&DumiGuardians.bookActions(records).length?'ready':'all';collectionFilter='all';collectionOwnedOnly=false;show('records');$('dialog').scrollTop=0}
function openFirstGuardian(){
 if(runOpen||!DumiGuardians.info(records,'0').owned)return
 openRecords('bosses','known')
 if(mode!=='records'||recordTab!=='bosses')return
 const panel=$('dialog')
 const equip=panel.querySelector('[data-equip-ultimate="0"]')
 equip?.closest('.boss-book-card')?.querySelector('.boss-tile')?.click()
 if(equip){if(!equip.disabled)equip.focus({preventScroll:true});equip.scrollIntoView({block:'center'})}
}
function closeRecords(){show(recordReturn)}
async function loadRanking(){const token=++rankRequest,metric=rankingMetric;let result=await (window.DumiSave?.rankings(metric)||Promise.resolve({guest:true}));if(token!==rankRequest||recordTab!=='ranking'||mode!=='records')return;const el=$('rankResults');if(!el)return;if(result.guest){el.textContent='로그인한 모험가만 경쟁 기록을 확인할 수 있어요.';const b=document.createElement('button');b.className='secondary';b.textContent='로그인';b.onclick=()=>window.DumiSave?.openAccount();el.append(b);return}if(result.error){el.textContent=result.error;return}if(!result.rows?.length){el.textContent='아직 랭킹에 등록된 기록이 없어요. 첫 모험을 시작해 보세요!';return}el.textContent='';result.rows.forEach((r,i)=>{const row=document.createElement('div');row.className='rank-row'+(r.me?' mine':'');const place=document.createElement('b'),name=document.createElement('span'),value=document.createElement('strong');place.textContent=String(i+1);name.textContent=r.name+(r.me?' (나)':'');value.textContent=metric==='time'?timeFormat(r.value):metric==='level'?'Lv.'+r.value:metric==='collection'?r.value+'/40':r.value+(metric==='kills'?'마리':'회');row.append(place,name,value);el.append(row)})}
function timeFormat(t){return t?Math.floor(t/60)+'분 '+t%60+'초':'—'}
let rankingMetric='kills',rankRequest=0;
let bossBookFilter='all';
const guardianTales={
 0:'처음 숲에 들어온 듀미에게 작은 꽃을 건네요. 꽃이 피면 지친 발걸음도 가벼워져요.',
 1:'뿔에 자란 어린 가지를 흔들면 숲속 깊은 뿌리들이 함께 깨어나요.',
 2:'새벽마다 꽃잎에 맺힌 이슬을 모아 차가운 서리로 바꿔요.',
 3:'황금빛 잎사귀 사이를 뛰어다니며 햇살을 엮어 적을 쫓아내요.',
 4:'해 질 무렵 뿔 끝에 모인 붉은빛은 한 송이 불꽃이 돼요.',
 5:'달빛이 닿지 않는 숲길에서 작은 별을 밝혀 친구들을 지켜요.',
 6:'눈보라에 길을 잃은 듀미들은 푸른 뿔 두 개를 따라 걸어요. 듀미엘이 빙하의 문을 떠나는 건 그들을 집까지 데려다줄 때뿐이에요.',
 7:'해저 유적에 마지막 종소리가 울린 날, 듀라켄은 산호를 품고 잠들었어요. 낯선 발소리가 들리면 촉수 하나가 먼저 눈을 떠요.',
 8:'화산의 핵이 식을 때마다 듀레인은 협곡을 내달려요. 발자국에 고인 불꽃이 밤새 마을을 따뜻하게 해 줘요.',
 9:'바람에 흩어진 왕국의 구름을 모으는 게 듀엘의 일이에요. 폭풍의 눈 한가운데에는 아직 어린 구름들이 숨어 있어요.',
 10:'별 하나가 떨어질 때마다 더듀미의 문장에 작은 빛이 새겨져요. 그 빛을 모두 이으면 성역으로 돌아오는 길이 돼요.',
 11:'듀미코의 버섯 아래에서 잠들면 가장 그리운 친구를 만난대요. 잠에서 깬 뒤에도 한동안 발자국이 두 줄로 남아요.',
 12:'듀크로노는 사막을 건너다 사라진 여행자의 시간을 모아요. 모래시계를 뒤집으면 그들의 마지막 세 걸음이 다시 나타나요.',
 13:'거울 미궁을 처음 빠져나간 듀미가 놓고 간 그림자가 듀미러예요. 오늘도 수많은 거울 속에서 자기와 다른 표정을 찾아요.',
 14:'균열이 열리던 날, 듀비온은 흩어지는 땅을 작은 궤도에 붙들어 뒀어요. 떠다니는 바위들은 한때 하나의 섬이었어요.',
 15:'세상에 첫 빛이 비쳤을 때 듀카오스도 태어났어요. 균열의 끝에서 주인을 잃은 그림자들을 거두고 있어요.',
 16:'신전의 마지막 불씨를 지키던 듀피닉스가 재가 된 밤, 잿더미에서 작은 날갯짓이 들렸어요. 그 뒤로 신전의 불은 한 번도 꺼지지 않았어요.',
 17:'처음에는 작은 돌 하나였어요. 듀타이탄이 천천히 숲을 걷는 동안 등 위에 이끼가 자라고, 그 위에 신전이 세워졌어요.',
 18:'황야에 폭풍이 몰아치면 듀펜리르는 무리의 맨 뒤에서 달려요. 뒤처진 새끼가 모두 굴에 들어가야 발걸음을 멈춰요.',
 19:'구름 위 제단에 오르는 마지막 계단은 보이지 않아요. 듀그리폰이 날개를 펼칠 때만 깃털 그림자가 길을 알려 줘요.',
 20:'듀라이오의 뿔에는 성전에 처음 떨어진 번개가 남아 있어요. 천둥이 세 번 울리면 잠들었던 제단들이 차례로 깨어나요.',
 abyss:'가라앉은 배의 등불이 모두 꺼진 뒤에도 푸른빛 하나가 남았어요. 난파선 아래에서 듀라켄이 수정을 품고 잠든 거예요.',
 machine:'오래 멈춘 공장에서 혼자 깨어난 듀메카는 낡은 부품으로 친구들을 고쳤어요. 공장의 첫 기적 소리는 그들이 함께 낸 인사였어요.',
 giant:'무너지는 협곡을 두 손으로 받치고 있던 듀골리앗은 오랜 세월 바위로 불렸어요. 땅이 흔들린 건 그가 처음 발을 옮긴 날이었어요.',
 liquid:'동굴 천장에서 떨어진 한 방울이 작은 듀미를 닮아 갔어요. 외로울 때마다 몸을 나눠 동굴을 친구들로 채워요.'
};
function renderBossBook(){
 const panel=$('dialog'),stages=Array.from({length:15},(_,i)=>i+6);
 const all=stages.map(n=>{const c=DumiExpansion.byStage(n);return {id:n,name:c.boss,region:c.name,art:bossArt(n),tint:c.tint,hp:c.hp,skills:fieldSkills[n],wins:Math.max(0,Number(records.bossDefeats?.[n])||0)}});
 all.unshift(...['초보자의 숲','성장의 숲','이슬의 숲','황금빛 숲','노을의 숲','달빛의 숲'].map((region,n)=>{
  const g=DumiGuardians.info(records,n);
  return {id:g.id,region,name:g.name,art:g.art,tint:g.color,wins:g.wins,forest:true}
 }));
 for(let n=21;n<=40;n++){const g=DumiGuardians.info(records,n);all.push({id:n,name:g.name,region:newMaps[n].name,hp:newMaps[n].hp,skills:fieldSkills[n]||fieldSkills[newMaps[n].base],tint:g.color,art:g.art,wins:g.wins,forest:true})}
 // Preserve access to previously acquired retired raid guardians without advertising them as new drops.
 for(const id of ['abyss','machine','giant','liquid']){const g=DumiGuardians.info(records,id);if(g.owned||g.pieces>0||g.attempts>0)all.push({id,name:g.name,region:'이전 획득 보스',art:g.art,tint:g.color,wins:g.wins})}
 for(const c of all){c.guardian=DumiGuardians.info(records,c.id);c.art=c.guardian.art;c.name=c.guardian.name}
 const forgeCount=all.filter(c=>DumiGuardians.bookAction(c.guardian)==='summon').length;
 const nextAction=c=>DumiGuardians.bookAction(c.guardian),actionable=all.filter(nextAction),upgradeCount=actionable.filter(c=>nextAction(c)==='upgrade').length,acquireCount=actionable.length-upgradeCount;
 const book=DumiGuardians.bonuses(records),found=all.filter(c=>c.guardian.owned).length;
 const filters=[
  ['ready','지금 가능',c=>Boolean(nextAction(c))],
  ['upgrade','강화 가능',c=>nextAction(c)==='upgrade'],
  ['all','전체',()=>true],
  ['missing','미수집',c=>!c.guardian.owned],
  ['known','수집 완료',c=>c.guardian.owned],
  ['bond','획득 가능',c=>['summon','recruit'].includes(nextAction(c))],

 ];
 if(!filters.some(([id])=>id===bossBookFilter))bossBookFilter="all";
 const selected=filters.find(([id])=>id===bossBookFilter)||filters[0];
 const counts=filters.map(([id,label,test])=>all.filter(test).length);
 const tabs=filters.map(([id,label],i)=>'<button class="secondary '+(selected[0]===id?'selected':'')+'" data-boss-filter="'+id+'" aria-pressed="'+(selected[0]===id)+'">'+label+' '+counts[i]+'</button>').join('');
 const empty={ready:'지금 가능한 강화와 획득을 모두 마쳤어요.',upgrade:'지금 강화할 수 있는 보스가 없어요. 보스 전리품을 모아 보세요.',missing:'모든 수호자를 모았어요!',known:'보스를 쓰러뜨리고 수호자를 수집해 보세요.',bond:'보스 전리품을 모으면 확정 소환할 수 있어요.'};

 function entry(c){
  const g=DumiGuardians.info(records,c.id),num=String(Number(c.id)+1).padStart(2,'0');
  const status=(g.owned?'수집 완료':'미수집')+(g.owned?' · Lv.'+g.level:g.pieces>=g.need?' · 확정 소환':g.attempts?' · 시도 가능 '+g.attempts+'회':'');
  const name=g.name,action=DumiGuardians.bookAction(g);
  const next=action==='upgrade'?'강화 가능 · Lv.'+g.level+' → '+(g.level+1):action==='summon'?'확정 소환 가능':action==='recruit'?'획득 기회 '+g.attempts+'회':'';
  const requirement=action==='upgrade'?g.material+' '+g.pieces+'개 보유':action==='summon'?g.material+' '+g.pieces+' / '+g.need:'';
  const portrait=`<img loading="lazy" src="${g.art||'assets/vector/light.svg'}" alt="">`;
  return `<article class="boss-book-card ${g.owned?'known':'unknown'} ${g.attempts?'bond-ready':''} ${action?'book-action-ready':''}" data-book-action="${action||''}" style="--boss-color:${c.tint}">
   <button type="button" class="boss-tile" aria-haspopup="dialog">
    <span class="boss-book-top"><span>${Number.isInteger(+c.id)?"ST. "+num:"HIDDEN"}</span><b>${status}</b></span>
    <span class="boss-book-art">${portrait}</span>
    <strong>${name}</strong>
    <small>${c.region}</small>
    ${next?`<span class="boss-next-action"><b>${next}</b>${requirement?`<small>${requirement}</small>`:''}</span>`:''}
    <span class="tile-ultimate">${g.owned?'궁극기 · '+DumiGuardians.ultimate(g).name:'고유 궁극기 · '+DumiGuardians.ultimate(g).name}</span><span class="tile-perk">${g.owned?"적용 중":"수집 시"} · ${DumiGuardians.perk(c.id,g.level)}</span>
    <small>${g.owned?'Lv.'+g.level+'/10 · 효과 ×'+DumiGrowth.multiplier(g.level):g.material+' '+g.pieces+'/'+g.need+(g.pieces<g.need?' · '+(g.need-g.pieces)+'개 부족':'')}</small>
    <span class="bond-track" aria-hidden="true"><i style="width:${g.owned?Math.min(100,g.level*10):Math.min(100,g.pieces*100/g.need)}%"></i></span>
   </button>
   <dialog class="boss-sheet" aria-label="${name} 상세 정보">
    <div class="boss-sheet-head"><b>${Number.isInteger(+c.id)?"STAGE "+num:"HIDDEN"}</b><button type="button" aria-label="닫기" data-dismiss>×</button></div>
    <div class="folio-layout"><div class="folio-art"><div class="boss-preview"></div><div class="folio-origin"><strong>${name}</strong>${c.region} · ${DumiSquad.element(g.id)}</div></div><div class="folio-info">
    <div class="folio-perk"><span>${g.owned?'수집 완료 · 적용 중':'수집하면'}</span><b>${DumiGuardians.perk(c.id,g.level)}</b></div>
    <div class="folio-story"><b>공격 패턴</b><small>${c.wins}회 격파</small><p>${newMaps[c.id]?.tip||(+c.id<6?fieldSkills[c.id].join(' · '):guardianTales[c.id]||'')}</p></div>
    
    ${DumiGuardians.card(records,c.id)}${DumiGuardians.bondPanel(g,false,true)}
    <div class="hunt-actions" data-hunt="${c.id}"></div>
    <div role="status" class="pin-note"></div>
    ${c.hp&&c.skills?`<details class="boss-book-details"><summary>보스 체력과 공격 기술</summary><p>노멀 최대 HP ${dungeonBossHP(c.hp,'normal',Number(c.id)).toLocaleString('ko-KR')}</p><ul>${c.skills.map(k=>'<li>'+k+'</li>').join('')}</ul></details>`:''}
   </div></div></dialog></article>`
 }
 const landscapes=['frost','deepsea','canyon','sky-court','starlight','mushroom','time-sands','mirror-hall','zero-rift','first-dark','eternal-fire','earth-temple','storm-wilds','high-altar','thunder-hall'];
 const scenery=id=>newMaps[id]?newMaps[id].bg:+id<6?["v2/forest.webp","v2/bloom/forest.webp","v2/dew/forest.webp","v2/gold/forest.webp","v2/sunset/forest.webp","v2/moon/forest.webp"][+id]:'assets/'+(landscapes[Number(id)-6]||({abyss:'wreck',machine:'raids/forge-floor',giant:'raids/giant-gorge',liquid:'raids/ooze-cave'})[id])+'.webp';
 const group=(name,items)=>{
  const shown=items.filter(selected[2]).sort((a,b)=>Number(Boolean(nextAction(b)))-Number(Boolean(nextAction(a))));
  return shown.length?`<section class="boss-book-group"><h2 class="realm-title"><img class="realm-scene" alt="" loading="lazy" src="${scenery(items[0].id)}"><img class="realm-hero" alt="" loading="lazy" src="${items[0].art}"><span><em>${!Number.isInteger(+items[0].id)?'보유 기록':'STAGE '+(+items[0].id+1)+' – '+(+items[items.length-1].id+1)}</em>${name}</span><small>${items.filter(c=>c.guardian.owned).length} / ${items.length}</small></h2><div class="boss-book-grid">${shown.map(entry).join('')}</div></section>`:''
 };
 const focused=['ready','upgrade','bond'].includes(selected[0]);
 const shownActions=all.filter(selected[2]);
 const actionSummary=actionable.length?'<div class="boss-action-summary" role="status"><b>지금 가능한 활동 '+actionable.length+'종</b><span>강화 '+upgradeCount+'종 · 획득 '+acquireCount+'종</span><button type="button" data-show-actions>확인하기</button></div>':'';
 const actionGrid=focused&&shownActions.length?'<section class="boss-book-group"><div class="boss-book-grid boss-book-action-grid">'+shownActions.map(entry).join('')+'</div></section>':'';
 panel.innerHTML='<div class="record-head"><div><h1>보스 도감</h1><span>수집 효과는 자동 적용 · 궁극기는 하나만 장착</span></div><button class="record-close" id="closeRecords" aria-label="닫기">×</button></div><div class="collection-progress collection-summary"><div><b>수호자 수집 · '+Math.floor(found*100/all.length)+'%</b><span>합계 · 공격력 +'+book.attack+'　방어력 +'+book.defense+'</span></div><strong>'+found+'<small> / '+all.length+'</small></strong><div class="collection-track"><i style="width:'+found/all.length*100+'%"></i></div></div>'+actionSummary+DumiGuardians.header(records)+'<div data-hunt-note role="status"></div><div class="book-tools"><details class="collection-guide"><summary>수집 방법</summary><div class="collection-guide-body"><div><b>보스 격파 · 노멀 이상</b><span>즉시 합류 3% · 전리품 2% · 미획득 95%</span></div><div><b>전리품 교환</b><span>같은 보스 전리품 5~10개로 확정 소환 · 중복 보스는 해당 전리품 2개로 자동 변환</span></div><div><b>보스 강화</b><span>전리품 1개로 강화 · 매 레벨 수집 능력치 및 궁극기 상승 · Lv.5 ×2 · Lv.10 ×4</span><span>도감 공격 +5 / 방어 +1까지 그대로 적용. 초과분은 난이도와 타격 수에 따라 조정됩니다.</span></div></div></details><button class="primary" id="bossForge">전리품 소환대</button></div><div class="boss-book-filters">'+tabs+'</div>'+(focused?actionGrid:group('태초의 숲, 더뮤브',all.slice(0,6))+group('미지의 땅, 더멜브',all.slice(6,11))+group('비밀의 숲, 테라리아',all.slice(11,16))+group('고대의 숲, 모하른',all.slice(16,21))+group('심해의 난파선, 오렐리아',all.slice(21,26))+group('시간의 숲, 테더른',all.slice(26,31))+group('낡은 기계의 숲, 듀그네스',all.slice(31,36))+group('이끼의 숲, 테어토르',all.slice(36,41))+group('이전 획득 보스',all.slice(41))) +(!counts[filters.indexOf(selected)]?'<p class="boss-book-empty">'+empty[selected[0]]+'</p>':'')+'<button class="secondary" id="backRecords">돌아가기</button>';
 const notice=panel.querySelector('[data-show-actions]');if(notice){notice.hidden=selected[0]==='ready';notice.onclick=()=>{bossBookFilter='ready';renderBossBook();panel.scrollTop=0}}
 const forge=panel.querySelector('#bossForge')
 if(forgeCount){
  const badge=document.createElement('span')
  badge.style.cssText='display:inline-grid;place-items:center;min-width:21px;height:21px;padding:0 4px;border:1px solid #ffebaf;background:#d95131;color:white;border-radius:99px;font:bold 13px system-ui;margin-left:6px'
  badge.textContent=forgeCount;forge.append(badge)
  forge.setAttribute('aria-label','전리품 소환대 · 교환 가능한 보스 '+forgeCount+'종')
 }
 forge.disabled=runOpen;
 panel.querySelector('#bossForge').onclick=()=>{
  window.forestAlbum.open('boss')
  document.getElementById('forestAlbum')?.addEventListener('close',()=>{if(mode==='records'&&recordTab==='bosses')renderBossBook()},{once:true})
 }
 panel.querySelectorAll('.boss-tile').forEach(tile=>{
  const sheet=tile.nextElementSibling;
  tile.onclick=()=>{
   const art=tile.querySelector('.boss-book-art').cloneNode(true);
   const portrait=art.querySelector('img');
   if(portrait)portrait.loading='eager';
   sheet.querySelector('.boss-preview').replaceChildren(art);
   const id=sheet.querySelector('[data-hunt]').dataset.hunt;
   const scene=scenery(id);
   const preview=sheet.querySelector('.boss-preview');
   if(scene)preview.style.backgroundImage='linear-gradient(90deg,#04192099,#102b291a,#04192099),url("'+scene+'")';
   if(!sheet.open)sheet.showModal();
   const content=sheet.querySelector('.folio-layout');content.scrollTop=0;
   if(focused&&tile.closest('.boss-book-card')?.dataset.bookAction&&!runOpen){
    const actionButton=sheet.querySelector('[data-level-boss]:not(:disabled),[data-bond]:not(:disabled)');
    if(actionButton){actionButton.focus({preventScroll:true});content.scrollTop=Math.max(0,actionButton.getBoundingClientRect().bottom-content.getBoundingClientRect().bottom+14)}
   }
   const note=sheet.querySelector('.pin-note');
   if(note)note.textContent='';
  };
  sheet.addEventListener('click',e=>{
   if(e.target.closest('[data-dismiss],[data-go],[data-guardian]'))sheet.close();
  },true);
  sheet.onclose=()=>{
   sheet.querySelector('.boss-preview').replaceChildren();sheet.querySelector('.boss-preview').style.backgroundImage='';
   if(!sheet.isConnected||!sheet.dataset.changed||mode!=='records')return;
   const scroll=panel.scrollTop;
   renderBossBook();panel.scrollTop=scroll;
  };
 });
 DumiHub.bindBook(panel);
 DumiGuardians.bind(panel,()=>{const top=panel.scrollTop,id=document.activeElement.closest(".boss-book-card")?.querySelector("[data-hunt]")?.dataset.hunt;renderBossBook();panel.scrollTop=top;if(id)panel.querySelector(`[data-hunt="${id}"]`)?.closest(".boss-book-card").querySelector(".boss-tile").focus({preventScroll:true})});
 $('closeRecords').onclick=$('backRecords').onclick=closeRecords;panel.querySelectorAll('[data-boss-filter]').forEach(b=>b.onclick=()=>{bossBookFilter=b.dataset.bossFilter;renderBossBook();panel.scrollTop=0});
}
function renderMyStatsHTML(){
 const current=runOpen&&recordReturn==='paused',st=current?state:initial();
 const {j,left,used}=DumiStats.points(records),max=j.level===60,step=DumiRecords.stepXP,exp=max?step:j.total%step;
 const unrestricted=current&&(abyssRun||state.fieldSession)
 const combat=forestCombatStats(st,unrestricted),{perks,growth:growthAttack,sets}=combat
 const baseAttack=current&&abyssRun?12:[10,7,6,5.5][j.form]
 const fmt=n=>n.toLocaleString('ko-KR',{maximumFractionDigits:2}),values={hp:stateHpCap(st),mp:st.maxMp,atk:baseAttack+combat.atk+combat.bookAtk,def:combat.def};
 const marks={hp:['#ff978a','M12 21 3 12C-3 4 7 0 12 7C17 0 27 4 21 12Z'],mp:['#84d6ff','M12 2Q4 11 4 15a8 8 0 1 0 16 0Q20 11 12 2Z'],atk:['#ffda83','M3 19 7 15 5 13 7 11 9 13 18 3 22 2 21 7 11 15 13 17 11 19 9 17 5 21Z'],def:['#94e8ba','M12 2 21 5V11Q21 18 12 22Q3 18 3 11V5Z']}
 return `<section class="hero-sheet">
 <div class="hero-exp">
 <img src="${jobSprites[j.form]||src(j.form,1)}" alt="">
 <div><div class="hero-line"><strong><small>Lv. ${j.level}</small> ${j.name}</strong><b>${j.pct}</b></div>
 <progress aria-label="경험치" value="${exp}" max="${step}"></progress>
 <div class="hero-line xp-count"><span>경험치 ${fmt(exp)} / ${fmt(step)}</span><span>${max?'최고 레벨':'다음 레벨까지 '+fmt(step-exp)}</span></div></div>
 </div>
 <div class="growth-path" aria-label="전직 단계">${DumiRecords.forms.map((name,i)=>`<span class="${i<=j.form?'lit':''}" ${i===j.form?'aria-current="step"':''}>Lv.${[1,20,40,60][i]} <b>${name}</b></span>`).join('')}</div>
 <div class="hero-line fp-head"><b>남은 포인트　${left}P</b><span role="status">${left?'1P씩 배분 · 즉시 적용':max?'배분 완료':'레벨업마다 +1P'}</span></div>
 <div class="hero-grid">${DumiStats.choices.map(([k,label,unit])=>`<div class="hero-cell">
 <div><svg aria-hidden="true" viewBox="0 0 24 24" width="17" height="17" fill="${marks[k][0]}"><path d="${marks[k][1]}"/></svg>${label}<small class="spent">${used[k]}P</small></div>
 <strong>${fmt(values[k])} <small class="added" title="배분 포인트로 얻은 수치">${used[k]?'+'+fmt(used[k]*unit):''}</small></strong></strong><button data-point="${k}" aria-label="${label} ${unit} 올리기" ${left?'':'disabled'}>+${unit}</button></div>`).join('')}</div>
 <details style="margin-top:10px;font-size:13px;line-height:1.65;color:#d4efe5;overflow-wrap:anywhere">
 <summary style="cursor:pointer;color:#ffeaac;font-weight:800">능력치 상세 · ${unrestricted?'현재 전투':({easy:'이지',normal:'노멀',hero:'히어로',legend:'레전드'})[st.difficulty]+' 기준'}</summary>
 <div>공격력 · 기본 ${fmt(baseAttack)} + 레벨·강화·장비 ${fmt(st.attackBonus)} + 누적 성장 ${fmt(growthAttack)} + 보스 도감 ${fmt(perks.attack)} + 몬스터 세트 ${fmt(sets)}</div>
 <div>방어력 · 레벨·강화·장비 ${fmt(combat.def-perks.defense)} + 보스 도감 ${fmt(perks.defense)}</div>
 <div>체력 · 기본 ${fmt(values.hp-st.hpBonus)} + 성장 ${fmt(st.hpBonus)}　MP · 기본 100 + 성장 ${fmt(st.maxMp-100)}</div>
 </details>
 </section>`
}
function bindLevelPoints(panel){
 for(const button of panel.querySelectorAll('[data-point]'))button.onclick=()=>{
  if(!button.isConnected||mode!=='records'||recordTab!=='stats')return;
  const key=button.dataset.point,status=panel.querySelector('.fp-head span');
  if(window.DumiSave?.isBusy()){status.textContent='저장 중이에요. 잠시 후 다시 눌러 주세요.';return}
  if(!DumiStats.allocate(records,key,gameStorage)){status.textContent='저장하지 못했어요. 다시 시도해 주세요.';return}
  const [,label,unit]=DumiStats.choices.find(([k])=>k===key);
  if(runOpen&&recordReturn==='paused'){
   state.stats[key]++;
   if(key==='hp'){state.hpBonus+=unit;state.hp=Math.min(stateHpCap(state),state.hp+unit)}
   if(key==='mp'){state.maxMp+=unit;state.mp=Math.min(state.maxMp,state.mp+unit)}
   if(key==='atk')state.attackBonus+=unit;
   if(key==='def')state.defenseBonus+=unit
  }
  const y=panel.scrollTop;
  panel.querySelector('.hero-sheet').outerHTML=renderMyStatsHTML();
  bindLevelPoints(panel);
  const changed=panel.querySelector('[data-point="'+key+'"]');
  changed.closest('.hero-cell').classList.add('just-raised');
  if(!changed.disabled)changed.focus({preventScroll:true});
  panel.querySelector('.fp-head span').textContent=label+' +'+unit+' 적용 완료';
  panel.scrollTop=y
 }
}
function renderRecords(){if(recordTab==='bosses'){renderBossBook();return}const panel=$('dialog');const previousScroll=panel.scrollTop||0;const history=recordTab==='history',ranking=recordTab==='ranking',stats=recordTab==='stats',labels={cleared:'모험 성공',dead:'모험 실패',abandoned:'중도 종료'};if(stats||recordTab==='collection'){
 panel.innerHTML=`<div id="heroLedger">
 <div class="hero-switch"><button id="statsTab" aria-pressed="${stats}">스탯</button><button id="collectionTab" aria-pressed="${!stats}">전직</button><button id="closeRecords" aria-label="닫기">×</button></div>
 ${stats?renderMyStatsHTML():jobGuide(DumiRecords.journey(records))}
 </div>`
 $('closeRecords').onclick=closeRecords
 for(const [id,tab] of [['statsTab','stats'],['collectionTab','collection']])$(id).onclick=()=>{recordTab=tab;renderRecords()}
 if(stats)bindLevelPoints(panel);else bindCareer(panel)
 panel.scrollTop=0
 return
}
const rows=records.runs.map(r=>'<div class="record-row"><div><b class="record-result '+(r.result==='cleared'?'success':'')+'">'+(labels[r.result]||'모험 종료')+'</b><small>'+mapLabel(r.mapStage??1)+' · '+new Date(r.date).toLocaleDateString('ko-KR')+'</small></div><b>Lv.'+Number(r.level)+'</b><span>'+timeFormat(Number(r.time))+'</span><span>'+Number(r.kills)+' 처치</span><span>'+Number(r.count)+' 수집</span></div>').join('');
const collection=recordTab==='collection'?'<section class="mint-growth">'+jobGuide(DumiRecords.journey(records))+'</section>':'';




panel.innerHTML='<div class="record-head"><div><h1>'+(ranking?'숲의 명예의 전당':history?'모험 기록실':stats?'스탯':'전직')+'</h1><span>'+(ranking?'모험가들의 경쟁 기록':history?'듀미의 여정':'')+'</span></div><button class="record-close" id="closeRecords" aria-label="기록실 닫기">×</button></div><div class="record-tabs duo-tabs">'+(history||ranking?'<button id="historyTab" class="'+(history?'selected':'')+'">플레이 기록</button><button id="rankingTab" class="'+(ranking?'selected':'')+'">유저 랭킹</button>':'<button id="statsTab" class="'+(stats?'selected':'')+'">스탯</button><button id="collectionTab" class="'+(!history&&!ranking&&!stats?'selected':'')+'">전직</button>')+'</div>'+(ranking?'<div class="ranking-filters">'+[['kills','최고 처치'],['time','최장 생존'],['clears','귀환 성공'],['level','최고 레벨']].map(([k,l])=>'<button data-rank="'+k+'" class="'+(rankingMetric===k?'active':'')+'">'+l+'</button>').join('')+'</div><div id="rankResults" class="rank-results" aria-live="polite">랭킹 불러오는 중…</div><p class="collection-note">베타 랭킹 · 모험가별 최고 기록 TOP 50</p>':history?'<div class="life-inventory"><img src="assets/vector/life.svg" alt=""><div><b>듀미의 생명구슬</b><small>사망 시 사용하여 부활</small></div><strong>'+records.lifeOrbs+'개</strong></div><div class="record-stats"><div><small>듀미 레벨</small><b>Lv.'+DumiRecords.journey(records).level+'</b></div><div><small>최장 생존</small><b>'+timeFormat(records.bestTime)+'</b></div><div><small>최고 처치</small><b>'+records.bestKills+'</b></div><div><small>최고 수집</small><b>'+records.bestDrops+'</b></div><div><small>귀환 성공</small><b>'+records.clears+'회</b></div><div><small>최단 귀환</small><b>'+timeFormat(records.bestClear)+'</b></div></div><div class="record-list-title"><b>최근 모험</b><span>총 '+records.totalRuns+'회</span></div><div class="record-list">'+(rows||'<div class="record-empty">아직 기록된 모험이 없어요.</div>')+'</div>':stats?renderMyStatsHTML():collection)+'<div class="record-footer">로그인 시 계정에 자동 저장됩니다.</div><button class="secondary record-back" id="backRecords">돌아가기</button>';
if(stats)bindLevelPoints(panel);$('closeRecords').onclick=closeRecords;$('backRecords').onclick=closeRecords;if($('historyTab'))$('historyTab').onclick=()=>{recordTab='history';renderRecords()};if($('collectionTab'))$('collectionTab').onclick=()=>{recordTab='collection';renderRecords()};if($('statsTab'))$('statsTab').onclick=()=>{recordTab='stats';renderRecords();panel.scrollTop=0};if($('rankingTab'))$('rankingTab').onclick=()=>{recordTab='ranking';renderRecords()};if(ranking){panel.querySelectorAll('[data-rank]').forEach(el=>el.onclick=()=>{rankingMetric=el.dataset.rank;renderRecords()});loadRanking()};if(!history&&!ranking&&!stats)panel.scrollTop=previousScroll}









































function gradeChange(before,after){let token=++gradeToken;const el=$('gradeBanner');el.className='grade-banner '+(after>before?'up':'down');el.innerHTML='<strong>GRADE '+(after>before?'UP!':'DOWN!')+'</strong><span>'+names[before]+' → '+names[after]+'</span>';el.hidden=false;setTimeout(()=>{if(token===gradeToken)el.hidden=true},1800)}




// Rare field pickups are committed only after touching them, never on spawn.
let fieldRare=[],fieldRareAt=Infinity,fieldRareKinds=[];
function resetRareField(active=false){for(const q of fieldRare)q.el.remove();fieldRare=[];fieldRareKinds=[];fieldRareAt=active?12+Math.random()*8:Infinity;}

function fieldRareSpawn(kind,item,xx=null,zz=0){
 if((state.difficulty==='easy'&&!state.fieldSession)||fieldRare.length>=3||!item)return false;
 if(grove)return grove.rare(kind,item);
 const lo=boss?.stageConfig?4.37:cam+.095,hi=boss?.stageConfig?5.23:cam+.905;
 const direction=x>(lo+hi)/2?-1:1,px=Math.max(lo,Math.min(hi,xx??x+direction*(.20+Math.random()*.18)));
 const el=document.createElement('button');el.type='button';el.className='field-rare field-rare-'+kind;el.setAttribute('aria-label',item.name+' 수집');el.innerHTML='<img src="'+item.art+'" alt=""><span>'+ (item.grade)+'</span>';
 const q={kind,item,x:px,z:Math.max(0,zz),el,until:elapsed+32};fieldRare.push(q);game.append(el);
 el.addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();if(mode!=='running')return;if(rareFieldNear(q,true))collectRareField(q);else popup('아이템에 가까이 이동하세요.','#ffe8a4')});
 el.addEventListener('click',e=>{if(e.detail===0&&mode==='running'&&rareFieldNear(q,true))collectRareField(q)});
 el.style.left=(px-cam)*100+'%';el.style.bottom=(1-ground+q.z)*100+'%';popup(item.name+' 발견!','#f9e8a5');return true;
}
function rareFieldNear(q,touch=false){const w=game.clientWidth,h=game.clientHeight,px=player.offsetWidth,ph=player.offsetHeight;return Math.abs(q.x-x)*w<px*.5+(touch?64:22)&&q.z<=z+ph/h+.025&&q.z>=z-(touch?.12:.035)}
function collectRareField(q){
 const i=fieldRare.indexOf(q);if(i<0||mode!=='running')return;fieldRare.splice(i,1);q.el.remove();window.DumiAudio?.play('pickup');

 DumiMarket.collect(q.item)
}
function tickRareField(){
 if(!runOpen||mode!=='running')return;

 for(const q of [...fieldRare]){if(grove){grove.checkRare(q);continue}if(elapsed>=q.until||q.x<cam-.08||q.x>cam+1.08){q.el.remove();fieldRare.splice(fieldRare.indexOf(q),1);continue}q.el.style.left=(q.x-cam)*100+'%';q.el.classList.toggle('near',rareFieldNear(q,true));if(rareFieldNear(q))collectRareField(q);if(mode!=='running')break}
}

function mapLabel(n){return 'STAGE '+n}
function chooseMap(n){if(!DumiRecords.stageAvailable(records,n)||window.DumiSave?.isBusy())return;records.selectedStage=n;records.selectedDifficulty=briefDifficulty;DumiRecords.save(gameStorage,records);show('ready')}
const chapter3Plans=[['환각의 버섯숲','듀미코','포자 탄환 · 환각 구역 · 포자 회오리','#a98ac7'],['시간의 사막','듀크로노','시간 정지 지대 · 모래 낙하 · 시계 광선','#d5ab66'],['거울의 미궁','듀미러','반사 탄환 · 거울 칼날 · 반사 광선','#a8b6d7'],['무중력의 균열','듀비온','중력장 · 공간 돌진 · 공간 낙석','#7497d2'],['태초의 어둠','듀카오스','그림자 기둥 · 심연 광선 · 혼돈 폭발','#9272c7']];
chapter3Plans.push(...[["영원의 불꽃","듀피닉스","재생 중 피해 25로 차단 · 폭발은 푸른 문양으로 · 1회 부활","#f0a06b"],["대지의 신전","듀타이탄","지진은 점프 · 절대 방어는 땅울림 · 대지의 분노는 초록 길로","#c0af74"],["폭풍의 황야","듀펜리르","돌진은 바위 뒤로 · 바람칼은 표식 고정 후 회피","#9ab2ac"],["천공의 제단","듀그리폰","급강하는 옆으로 · 심판은 푸른 문양 안으로","#a8c8df"],["뇌명의 성전","듀라이오","연쇄 번개 · 순간이동 · 심판의 전기 고리","#d5c488"]]);
const stageStories=[["첫 발걸음","위 또는 좌우 방향키를 두 번 눌러 돌격하세요. 아래 키를 두 번 누르면 발판을 내려가고, 지면에서는 땅울림을 씁니다. 바위 뒤에서 황금 듀미의 독 구슬을 피하세요.","Lv.12부터 남은 적을 모두 처치한 뒤 중앙 귀환 지점 도착","입문"],["숲의 부름","고대 나무 아래로 가시뿌리가 번져요. 그림자가 짙어지기 전에 자리를 피하고, 먹구름처럼 몰려오는 적은 ↓↓ 땅울림으로 밀어내세요.","Lv.12부터 모든 적을 처치하고 오른쪽 집 앞 귀환 지점 도착","어려움"],["새벽의 이슬","푸른 물결을 따라 물기둥이 연달아 솟아요. 파문이 번지기 전에 옆으로 피하고 바위 뒤에서 독 구슬을 막으세요.","Lv.12부터 모든 적을 처치하고 돌다리 앞 귀환 지점 도착","어려움"],["황금빛 흔적","태양의 문이 열리면 발밑에서 불꽃이 번져요. 초록 잎 쪽으로 빠져나가고 바위로 독 구슬을 막으세요.","Lv.12부터 모든 적을 처치하고 태양의 문 앞 귀환 지점 도착","어려움"],["노을 속 약속","붉은 단풍이 일렁이면 불바람이 숲을 가로질러요. 민트빛 길로 이동하거나 돌격으로 불바람을 통과하세요.","Lv.12부터 모든 적을 처치하고 석등 사이 귀환 지점 도착","어려움"],["달빛 아래 마지막 길","은빛 파동이 발밑을 지날 때 점프하거나 파동을 향해 돌격하세요. 파수꾼이 분노하면 두 번째 파동이 따라와요.","Lv.12부터 모든 적을 처치하고 달의 제단에서 귀환 지점 도착","매우 어려움"],["얼어붙은 수호자","Lv.10이 되면 빙하의 문 앞에서 듀미엘이 깨어나요. 세 단계를 돌파하고 빙결 결정을 되찾으세요.","얼음 화살과 빙결 가시, 눈보라를 조심하세요.","보스"],["심해의 부름","Lv.10에 해저 유적에서 듀라켄이 깨어나요. 해일을 뛰어넘고 심해 산호를 되찾으세요.","소용돌이는 돌격으로 탈출하세요. 초록 물방울을 모으면 HP가 10 회복돼요.","보스"],["화산의 심장","Lv.10에 화산의 문이 열리고 듀레인이 나타나요. 세 번의 격전을 이겨내고 화산의 핵을 되찾으세요.","흑요석으로 화염구를 막고 대폭발 때는 푸른 빛으로 이동하세요.","보스"],["바람의 왕관","듀그리엘을 지나면 듀엘이 왕궁 광장으로 날아옵니다. 폭풍의 눈을 따라가며 천공의 깃털을 되찾으세요.","돌풍은 점프로 넘고 폭풍의 눈을 따라가세요.","보스"],["별들의 심판","듀아스트라를 지나면 더듀미가 성역의 별을 깨웁니다. 두 번의 폭발을 견디고 별빛 문장을 되찾으세요.","광선을 옆으로 피하고 두 번의 폭발 때 안전 지대로 이동하세요.","최상급 보스"],["환상의 숲","포자에 뒤덮인 숲에서 듀미코가 환영을 만들어 냅니다. 환각 폭발 때 붉은 실선 밖으로 피하세요. 보라색 점선은 환영입니다.","포자 탄환 · 환각 구역 · 포자 회오리","상급 보스"],["시간의 모래","듀크로노의 시계가 모래 위에 발자취를 기록합니다. 시간 붕괴가 시작되면 발밑에 남는 세 개의 시계를 피하세요.","시간 정지 지대 · 모래 낙하 · 시계 광선","상급 보스"],["반사된 세계","듀미러가 거울 사이로 빛을 튕겨 보냅니다. 반사 광선의 경로를 잘 살피고, 거울이 무너질 때는 푸른 거울 안으로 들어가세요.","반사 탄환 · 거울 칼날 · 반사 광선","상급 보스"],["중력의 저편","부서진 공간의 조각이 허공을 떠다닙니다. 듀비온이 중력의 중심을 장악하고 있어요.","중력장 · 공간 돌진 · 공간 낙석","상급 보스"],["첫 어둠의 끝","균열의 끝에서 듀카오스가 모든 세계의 그림자를 불러냅니다. 태초의 조각이 잠든 마지막 전장입니다.","그림자 기둥 · 심연 광선 · 혼돈 폭발","상급 보스"]];
stageStories.push(...[["불멸의 불꽃","용암이 흐르는 신전 깊숙이 꺼지지 않는 불씨가 있어요. 이곳을 지키는 듀피닉스는 잿더미 속에서 한 번 더 날아오릅니다.","재생 중 피해 25로 차단 · 폭발은 푸른 문양으로 · 1회 부활","고대의 숲, 모하른 · 불사조 · 회복형"],["대지의 맹세","오래된 신전을 등에 진 듀타이탄이 대지를 울립니다. 가까이에서 땅울림으로 방어막을 깨세요.","지진은 점프 · 절대 방어는 땅울림 · 대지의 분노는 초록 길로","고대의 숲, 모하른 · 거북이 · 방어형"],["폭풍의 추격자","거친 황야를 달리는 듀펜리르. 방향을 바꾸며 추격하는 돌진의 빈틈을 찾아보세요.","돌진은 바위 뒤로 · 바람칼은 표식 고정 후 회피","고대의 숲, 모하른 · 늑대 · 돌격형"],["하늘의 심판","천공 제단 위를 날아오르는 듀그리폰. 폭풍의 범위를 피해 안전한 발판을 찾으세요.","급강하는 옆으로 · 심판은 푸른 문양 안으로","고대의 숲, 모하른 · 그리폰 · 광역형"],["뇌명의 왕관","번개가 내리치는 성전에서 듀라이오가 신속하게 모습을 바꿉니다. 연쇄 번개를 피해 최후의 결정에 다가가세요.","연쇄 번개 · 순간이동 · 심판의 전기 고리","고대의 숲, 모하른 · 사슴 · 전격형"]]);
const plannedRelicNames=["환각의 조각", "시간의 조각", "거울의 조각", "중력의 조각", "태초의 조각"];
const plannedRelicArt=["data:image/webp;base64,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","data:image/webp;base64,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","data:image/webp;base64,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","data:image/webp;base64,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","data:image/webp;base64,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"];

let briefStage=null,briefReturn='ready',stageScroll=0;
let briefDifficulty='normal';
// A hunt clear opens this map's boss route at every difficulty; old boss times stay intact.
function huntCleared(r,n){return ['easy','normal','hero','legend'].some(d=>Number(r.huntTimes?.[n+'-'+d])>0)}
function bossRouteLocked(r,n,route='boss'){if(n<41&&DumiDemove.part(route))return !DumiDemove.available(r,n,DumiDemove.part(route));return route==='boss'&&window.DumiSave?.developerDungeonAccess?.()!==true&&!huntCleared(r,n)}
let albumHuntStage=null;let atlasPart=0;
function openRouteAtlas(n,difficulty=records.selectedDifficulty,fromAlbum=false,part=0){
 atlasPart=part;
 albumHuntStage=fromAlbum?n:null;
 atlasStage=n;atlasRegion=n<6?0:n<11?1:n<16?2:n<21?3:n<26?4:n<31?5:n<36?6:7;atlasLevel=difficulty||'normal';show('stages')
}
function openStageBrief(n,from='ready',difficulty=records.selectedDifficulty){
 if(n>=0&&n<41){if(mode!=='running'&&!window.DumiSave?.isBusy())openRouteAtlas(n,difficulty);return}
 if(Number.isInteger(n)&&n>=0&&n<=40&&(window.DumiSave?.developerDungeonAccess?.()===true||newMaps[n]||bossRouteLocked(records,n))){if(mode==='running'||window.DumiSave?.isBusy())return;openRouteAtlas(n,difficulty);return}
 if(!Number.isInteger(n)||n<0||n>20||window.DumiSave?.isBusy()||mode==='running')return;briefStage=n;briefDifficulty=from==='stages'?atlasLevel:difficulty||'normal';briefReturn=from;if(from==='stages')stageScroll=$('dialog').scrollTop||0;show('intro')}
function closeStageBrief(){const from=briefReturn;if(from==='stages')atlasLevel=briefDifficulty;briefStage=null;briefReturn='ready';show(from);if(from==='stages')$('dialog').scrollTop=stageScroll}
function beginStageBrief(){if(mode!=='intro')return;if(window.DumiSave?.guestTrialUsed()){window.DumiSave.openGuestGate();return}startAdventure(briefStage??records.selectedStage)}
function startFirstForest(){if(runOpen||window.DumiSave?.isBusy()||records.firstForestQuest!=='active')return;briefDifficulty='easy';startAdventure(0,null,DumiDemove.route(DumiDemove.next(records,0)))}
let atlasLaunching=false;
function startAdventure(n,button,route='boss'){
 if(n<41&&!DumiDemove.part(route))route=DumiDemove.route(route==='hunt'?1:DumiDemove.next(records,n));
 if(atlasLaunching||runOpen||!DumiRecords.stageAvailable(records,n)||!currentFieldStage(n))return;
 if(bossRouteLocked(records,n,route)){openRouteAtlas(n,briefDifficulty);return}
 const origin=mode,go=button||$('beginIntro'),label=go?.textContent,difficulty=briefDifficulty;
 const feedback=(message)=>{const status=$('atlasStartStatus');if(status){status.textContent=message;status.hidden=!message}else if(message&&go?.isConnected){go.textContent=message;setTimeout(()=>{if(go.isConnected&&!atlasLaunching)go.textContent=label},2500)}};
 if(window.DumiSave?.isBusy()){feedback('계정 동기화 중입니다. 잠시 후 다시 눌러 주세요.');return}
 atlasLaunching=true;if(go){go.disabled=true;go.textContent='입장 준비 중…'}feedback('');
 requestAnimationFrame(()=>setTimeout(()=>{
  try{
   if(mode!==origin)return;
   if(window.DumiSave?.isBusy()){feedback('계정 동기화 중입니다. 잠시 후 다시 눌러 주세요.');return}
   forestGuide.nextVisit();records.selectedStage=n;records.selectedDifficulty=difficulty;DumiRecords.save(gameStorage,records);briefStage=null;briefReturn='ready';reset(route);
   if(!runOpen&&mode===origin)feedback('입장하지 못했어요. 다시 눌러 주세요.');
  }catch(error){console.error('Dungeon launch',error);if(runOpen&&mode!=='forest-run'){runOpen=false;releaseAdventure()}feedback('입장하지 못했어요. 다시 눌러 주세요.')}
  finally{atlasLaunching=false;if(go?.isConnected){go.disabled=false;go.textContent=label}}
 },0))
}
/* V64 — user-provided illustrated dungeon and whale title banners. */
const adventureBannerURLs=Object.freeze({"0":"v2/forest.webp","1":"v2/bloom/forest.webp","2":"v2/dew/forest.webp","3":"v2/gold/forest.webp","4":"v2/sunset/forest.webp","5":"v2/moon/forest.webp","6": "https://nineworksdatabase.planus253.workers.dev/cdn/uncategorized/20261216-005532-62d5d8d2-c16f-48e1-bd8b-325b54186b70-74a726ec.webp", "7": "https://nineworksdatabase.planus253.workers.dev/cdn/uncategorized/20261216-005531-02e8741b-a925-4a67-95e9-097201ef58ab-8b120a62.webp", "8": "https://nineworksdatabase.planus253.workers.dev/cdn/uncategorized/20261216-005530-1c636001-7d54-42e7-a43c-e82de14c0508-8e2879c8.webp", "9": "https://nineworksdatabase.planus253.workers.dev/cdn/uncategorized/20261216-005536-fbfbd7bd-e4ab-42ad-9d49-9a8ec6974811-1-53e6718c.webp", "10": "https://nineworksdatabase.planus253.workers.dev/cdn/uncategorized/20261216-005531-1eb2121d-84e8-4f46-9974-8825243802f6-d3b82753.webp", "11": "https://nineworksdatabase.planus253.workers.dev/cdn/uncategorized/20261216-005533-b4a07f17-ad61-4bbc-819b-2c70b7ee1715-61129948.webp", "12": "https://nineworksdatabase.planus253.workers.dev/cdn/uncategorized/20261216-005534-c033012d-2513-42cd-a7f8-f6780418659c-0c14b227.webp", "13": "https://nineworksdatabase.planus253.workers.dev/cdn/uncategorized/20261216-005533-861caef5-0afb-4db5-9ba3-dd091b459565-cf31f349.webp", "14": "https://nineworksdatabase.planus253.workers.dev/cdn/uncategorized/20261216-005533-b5493485-4a52-4597-9d4e-4cb4d96562dc-e31147ba.webp", "15": "v2/eclipse/banner.webp", "whale": "https://nineworksdatabase.planus253.workers.dev/cdn/uncategorized/20261216-005535-ebba0a53-687d-46cd-9a85-dd741c3cde86-df063af9.webp", "16": "https://nineworksdatabase.planus253.workers.dev/cdn/uncategorized/20261216-045611-d0e92b85-947e-444a-9e7e-17fec7037574-9f40b508.webp", "17": "https://nineworksdatabase.planus253.workers.dev/cdn/uncategorized/20261216-045609-14bba83e-7b37-42d9-babc-bf9528214236-6361504b.webp", "18": "https://nineworksdatabase.planus253.workers.dev/cdn/uncategorized/20261216-045611-dacb1697-fb70-4dc8-ab9a-3ec3f7563ff1-984d8e13.webp", "19": "https://nineworksdatabase.planus253.workers.dev/cdn/uncategorized/20261216-045610-598c9a27-c717-4cff-bb40-c56066acd66f-ca1fb937.webp", "20": "https://nineworksdatabase.planus253.workers.dev/cdn/uncategorized/20261216-045610-478b786b-810a-4421-8860-0626a91e3f43-82186558.webp"});
const scrollGoals={9:'듀그리엘 격파 → 듀엘 격파',10:'듀아스트라 격파 → 더듀미 격파',15:'듀녹시온 격파 → 듀카오스 격파'}
function skyPortrait(tile){
 return '<figure role="img" aria-label="듀그리엘과 듀엘" class="forest-pair bloom-pair sky-pair '+(tile?'forest-tile':'forest-wide')+'" style="background-image:url(assets/sky-court.webp)"></figure>'
}
function starPortrait(tile){
 return '<figure role="img" aria-label="듀아스트라와 더듀미" class="forest-pair bloom-pair sky-pair star-pair '+(tile?'forest-tile':'forest-wide')+'" style="background-image:url(assets/starlight.webp)"></figure>'
}
function applyAdventureBanner(hero,key){
 if(+key===9||+key===10)return;
 const url=adventureBannerURLs[key];if(!hero||!url)return;
 const art=document.createElement('img');art.className='adventure-illustration';art.alt='';art.decoding='async';art.fetchPriority='high';
 art.onload=()=>{hero.classList.add('banner-illustrated');};
 art.onerror=()=>{if(art.src!==url){art.src=url;return;}art.remove();hero.classList.remove('banner-illustrated');};
 hero.classList.add('banner-pending');hero.prepend(art);art.src=window.DumiExpansionArt?.[key]?.banner||url;
}
function doubleBossHP(hp){return hp*2}
function raidMaxHP(hp){return doubleBossHP(heroHP(hp))}
function paintBossRows(track,ratio){
 const count=state.difficulty==='hero'?3:2;
 if(track.childElementCount!==count){
  track.classList.add('boss-layers');
  track.innerHTML='<span></span>'.repeat(count)
 }
 const remaining=Math.max(0,Math.min(1,ratio))*count;
 for(let i=0;i<count;i++){
  const fill=Math.min(1,Math.max(0,remaining-count+1+i));
  const row=track.children[i];
  if(row._fill!==fill){row._fill=fill;row.style.setProperty('--left',fill)}
 }
}
function dungeonBossHP(base,level,n=state.mapStage){
 return forestFinalHP(n,level,base)
}
function targetDuration(n,level){
 return n<6?'40~60초':level==='legend'?'120~150초':level==='hero'?'90~120초':'60~90초'
}
function difficultyName(k){return k==='easy'?'이지':k==='legend'?'레전드':k==='hero'?'히어로':'노멀'}
function stageRecords(k){return k==='easy'?records.easyStageTimes:k==='legend'?records.legendStageTimes:k==='hero'?records.heroStageTimes:records.stageTimes}
// Reserve identical goal, reward and selected difficulty record slots for both routes.
const FOREST_HUNT_TOTAL=37; // 4 sections × 8 enemies, 3 extra ground mobs, 2 connecting platforms.
function atlasRecordSummary(xp,best,goal,info=false){
 const record=Number(best)>0?Math.floor(best/60)+'분 '+String(Math.floor(best%60)).padStart(2,'0')+'초':'아직 기록 없음';
 return '<div class="atlas-records"><div class="atlas-goal"><div class="atlas-stat-label">클리어 목표'+(info?'<button type="button" id="atlasInfo">상세 정보 ›</button>':'')+'</div><strong>'+goal+'</strong></div><div class="atlas-time"><div class="atlas-stat-label">최단 기록</div><strong>'+record+'</strong></div><div class="atlas-reward"><small>주요 보상</small><b>'+xp+'</b></div></div>';
}
function difficultyChoices(current,raid=false){
 const labels={easy:raid?'적 공격력 ½ · 아이템 없음':'적 공격력 80% · 아이템 없음',normal:'기본 난이도 · 기본 보상',hero:raid?'적 공격력 2.5배 · BP 2배':'적 공격 2배 · BP 2배',legend:'강화된 적 · 공격력 6배 · BP 2.5배'};
 return Object.keys(labels).map(k=>'<button type="button" data-difficulty="'+k+'" '+(raid?'data-hc-difficulty="'+k+'" ':'')+'class="difficulty-choice '+(current===k?'selected':'')+'" aria-pressed="'+(current===k)+'"><b>'+difficultyName(k)+'</b><span>'+labels[k]+'</span></button>').join('')
}
const DUEL_RAID_GRADES={
 easy:{label:'이지',bp:DumiRecords.duelBP.easy,xp:.85,ore:0,spirit:0,gem:0,ticket:0,gems:[]},
 normal:{label:'노멀',bp:DumiRecords.duelBP.normal,xp:1,ore:.04,spirit:0,gem:.15,ticket:.02,gems:[1,2]},
 hero:{label:'히어로',bp:DumiRecords.duelBP.hero,xp:1.3,ore:.09,spirit:0,gem:.25,ticket:.04,gems:[2,3,4]},
 legend:{label:'레전드',bp:DumiRecords.duelBP.legend,xp:1.6,ore:0,spirit:.025,gem:.35,ticket:.06,gems:[3,4,5]}
};
function duelRaidGrade(d){return Object.hasOwn(DUEL_RAID_GRADES,d)?d:'normal'}
function duelRaidRewardText(d){
 const g=DUEL_RAID_GRADES[duelRaidGrade(d)],percent=x=>(x*100).toLocaleString('ko-KR',{maximumFractionDigits:1})+'%'
 return [g.bp.toLocaleString('ko-KR')+' BP · 모험 경험치',g.ore?'듀엘 수호의 원석 '+percent(g.ore):g.spirit?'듀엘 수호의 정령석 '+percent(g.spirit):'',g.gem?'보석 '+percent(g.gem):'',g.ticket?'입장권 '+percent(g.ticket):''].filter(Boolean)
}
function renderDuelRaidBrief(){
 const panel=$('dialog'),preview=!!window.DumiRaidPreviewMode,entry=DumiRecords.duelRaidStatus(records),count=entry.tickets;
 panel.classList.remove('crystal-panel');
 panel.innerHTML='<article class="stage-brief departure duel-raid-brief" style="--brief-frame:#1b5c50;--brief-ink:#16483f;--brief-tint:#64dcca"><header class="brief-head"><span>듀엘의 수호자</span><small>4인 파티 · '+(preview?'연습 입장':entry.free?'오늘 무료 입장':'입장권 사용')+'</small><button id="raidBriefClose" class="record-close" aria-label="닫기">×</button></header><div class="brief-scroll"><div class="brief-hero brief-boss"><img class="brief-landscape" src="assets/raids/duel-guardian/sanctuary-art.webp" alt=""><div class="brief-hero-shade"></div><div class="brief-title"><span>RAID 01 · HIDDEN BOSS</span><h1>듀엘의 성역</h1><p>수호자의 체력이 20% 줄 때마다 갑주가 깨져요.</p></div><img class="brief-monster" src="assets/raids/duel-guardian/guardian-full.webp" alt="듀엘의 수호자"></div><div class="dungeon-difficulty" id="duelDifficultyChoices" role="group" aria-label="레이드 난이도"></div><div class="raid-plan"><div class="raid-squad"><b>중앙 배치</b><span>나와 함께 중앙을 맡을 AI 동료 선택</span></div><div class="raid-roles" role="group" aria-label="중앙 동료 선택"></div><div class="raid-prizes"><b id="duelRewardMain"></b><span id="duelRewardExtra"></span></div><div class="raid-order">파편체 30마리 처치 → 수호자 격파 · 제한 시간 20분</div></div></div><div class="departure-bottom"><div class="brief-status">'+(preview?'입장권 없이 레이드 구조를 미리 확인합니다.':entry.free?'오늘 첫 입장 무료 · 보유 입장권 '+count+'장':'입장권 1장 사용 · 남은 입장권 '+Math.max(0,count-1)+'장')+'</div><div class="brief-actions"><button class="secondary" id="raidBriefCancel">돌아가기</button><button class="primary" id="raidBriefStart">'+(preview?'미리보기 시작':'레이드 시작하기')+'</button></div></div></article>';
 let chosen=duelRaidGrade(window.DumiRaidSelectedDifficulty)
 const roles=panel.querySelector('.raid-roles')
 let center=2
 const refreshRoles=()=>Array.from(roles.children).forEach((b,i)=>{
  b.setAttribute('aria-pressed',String(i===center))
  b.querySelector('small').textContent=i===center?'중앙':(i===2?center:i)===0?'왼쪽':'오른쪽'
 })
 ;[['선봉','체력 115%'],['강타','높은 한 방'],['연사','빠른 공격']].forEach(([name,trait],i)=>{
  const button=document.createElement('button');button.type='button'
  button.innerHTML=`<img src="assets/dumi/forest${i+1}.webp" alt=""><b>${name}</b><small></small><span>${trait}</span>`
  button.onclick=()=>{center=i;refreshRoles()};roles.append(button)
 })
 refreshRoles()
 const choices=$('duelDifficultyChoices')
 choices.innerHTML=Object.entries(DUEL_RAID_GRADES).map(([id,g])=>'<button type="button" class="difficulty-choice" data-grade="'+id+'"><b>'+g.label+'</b><span>'+({easy:'BP · 경험치',normal:'원석 4%',hero:'원석 9%',legend:'정령석 2.5%'}[id])+'</span></button>').join('')
 const refresh=()=>{for(const b of choices.children){const selected=b.dataset.grade===chosen;b.classList.toggle('selected',selected);b.setAttribute('aria-pressed',String(selected))}const [main,...items]=duelRaidRewardText(chosen);$('duelRewardMain').textContent=main;$('duelRewardExtra').textContent=items.join(' · ')||'아이템 보상 없음';$('raidBriefStart').textContent=DUEL_RAID_GRADES[chosen].label+' · '+(preview?'연습 시작':'레이드 시작')}
 for(const b of choices.children)b.onclick=()=>{chosen=duelRaidGrade(b.dataset.grade);refresh()}
 refresh()
 const cancel=()=>{if(window.DumiRaidCancelStart?.()===false)return;show('ready')};
 $('raidBriefClose').onclick=$('raidBriefCancel').onclick=cancel;
 $('raidBriefStart').onclick=async()=>{const button=$('raidBriefStart');if(button.disabled)return;button.disabled=true;for(const b of choices.children)b.disabled=true;roles.inert=true;window.DumiRaidCenter=center;window.DumiRaidSelectedDifficulty=chosen;button.textContent='입장 준비 중…';const ok=await window.DumiRaidConfirmStart?.();if(!ok&&button.isConnected){roles.inert=false;button.disabled=false;for(const b of choices.children)b.disabled=false;refresh()}};
}
function renderStageBrief(){
 const n=briefStage??records.selectedStage,rift=n>=11,raid=n>=6,locked=!DumiRecords.stageAvailable(records,n),m=rift?chapter3Plans[n-11]:null,c=raid?DumiExpansion.byStage(n):null,r=raid?relicDefs[n]:null,story=stageStories[n],name=m?m[0]:mapConfig(n).name;
 const frame=['#9ebd70','#80ac87','#79b8cb','#c5a457','#c88788','#a191c5','#86b9d6','#43a9b6','#db8b69','#92b5cf','#a497c7'][n]||m[3];
 const ink=['#486b29','#35683d','#326f8d','#816222','#995352','#67588e','#326b8e','#1c6871','#9d4930','#47749a','#675098'][n]||'#654b88';
 const color=['green','green','cyan','yellow','red','purple'][n];const scene=mapBackdrop(n)||(n===5?'assets/moon.webp':n===4?'assets/sunset.webp':n===3?'assets/golden.webp':n===2?'assets/dew.webp':n>=6?regionScene(n):'assets/vector/field.svg');
 const avatar=n>=6?bossArt(n):src(0,1,false,color);const loot=DumiGuardians.materialArt(n)||'assets/rewards/29.webp';
 const reward=DumiGuardians.info(records,n)?.material||'모험 경험치';
 const mult=DumiRecords.rewardMultiplier({difficulty:briefDifficulty}),hero=mult===2;
 const region=n<6?'태초의 숲, 더뮤브':n>=16?'고대의 숲, 모하른':rift?'비밀의 숲, 테라리아':'미지의 땅, 더멜브';
 const status=locked?stageLockText(n):DumiRecords.stageCleared(records,n)?'클리어 완료 · 다시 도전 가능':raid?'자유 도전':'도전 가능';
 const description=n<6?forestStory(n):story[1];
 const goal=scrollGoals[n]|| (raid?'Lv.10 이후 '+c.boss+' 격파':n===4?'듀바르크와 듀아리아 격파':n===5?'듀녹티스와 듀루나리스 격파':n===3?'듀오르비스와 듀아우렐 격파':n===2?'듀플로아와 듀미르엘 격파':n===1?'듀블리에와 듀실바론 격파':n===0?'듀모르와 듀포레온 격파':n<6?'듀미와 튜미 격파 · Lv.12 달성 후 남은 적 처치':'Lv.12 달성 후 귀환 지점 도착');
 const hint=raid?(n===6?'빙판에서':n===7?'해저 유적에서':n===8?'협곡에서':n===9?'왕궁 광장에서':n===20?'뇌명의 성전에서':n===19?'천공의 제단에서':n===18?'폭풍의 황야에서':n===17?'신전 광장에서':n===16?'불꽃 신전에서':n===10?'성역에서':n===11?'버섯숲에서':n===12?'모래시계 유적에서':n===13?'거울 회랑에서':n===15?'일식의 제단에서':n===14?'공중 섬에서':'맵 끝에서')+' 3페이즈 전투 · HP '+dungeonBossHP(c.hp,briefDifficulty,n).toLocaleString('ko-KR'):n===0?'듀모르를 쓰러뜨리고 듀포레온에게 도전하세요.':n===1?'꽃가루와 뿌리를 점프로 피하세요.':n===5?'월식이 시작되면 붉은 범위 밖으로 피하세요.':n===4?'붉은 착지 표시 밖으로 피하세요.':n===3?'듀아우렐의 삼중 돌진을 점프로 피하세요.':n===2?'파도를 뛰어넘고 물기둥 표시를 피하세요.':'집 앞의 귀환 지점에 닿으면 귀환합니다.';
 const controls=n===20?'방향키 이동 · 낙뢰는 숫자 순서대로 회피 · Space로 전기 고리 넘기':n===19?'방향키 이동 · 급강하는 Shift로 회피 · 신성한 심판은 푸른 문양 안으로':n===18?'방향키 이동 · 돌진은 바위로 유도 · 바람칼 표식이 멈추면 Shift로 회피':n===17?'방향키 이동 · Space로 지진 넘기 · 듀타이탄 가까이에서 ↓↓ 땅울림으로 방어 파괴':n===15?'방향키 이동 · Space로 파동 넘기 · Shift 돌진 · S 내려찍기':n===14?'방향키 이동 · Space로 중력장 탈출 · Shift 돌진 · S 내려찍기':n===13?'방향키 이동 · Space 점프 · Shift 돌진 · S 내려찍기 · 분홍색 탄환은 이미 한 번 반사됐어요.':n===12?'방향키 이동 · Space 점프 · Shift 돌진 · S 내려찍기 · 시간 정지 지대는 돌격으로 탈출하세요.':n===11?'방향키 이동 · Space 점프 · Shift 돌진 · S 내려찍기 · 큰 버섯 뒤에서 포자 탄환을 피하세요.':n===6?'얼음 화살은 바위 뒤로 피하고 서리 충격파는 점프로 넘으세요.':n===7?'해일이 다가오면 파도 앞에서 점프하세요.':n===8?'붉은 낙석 표시를 피하고 대폭발 때는 푸른 원으로 들어가세요.':n===9?'회오리가 따라오면 멈추지 말고 이동하세요.':n===10?'별빛 탄환이 날아오면 수정 뒤로 숨으세요.':n===16?'재생 중 피해 25를 주면 회복을 막을 수 있어요. 부활 직후에는 폭발을 피하세요.':'← → 이동 · 같은 방향 두 번 돌격 · Space 점프 · ↓↓ 하강·급강하 · 적 머리를 밟아 공격하세요.';
 const panel=$('dialog'),previous=panel.querySelector('.brief-scroll');
 const scroll=previous?.scrollTop||0,opened=[...panel.querySelectorAll('details[open]')].map(d=>d.dataset.guide);
 panel.classList.remove('crystal-panel');panel.scrollTop=0;
 panel.innerHTML=`<article class="stage-brief departure" style="--brief-frame:${frame};--brief-ink:${ink};--brief-tint:${mapConfig(n).tint}">
  <header class="brief-head"><span>${region}</span><small>${status}</small><button id="briefClose" class="record-close" aria-label="닫기">×</button></header>
  <div class="brief-scroll">
   <div class="brief-hero ${raid?'brief-boss':'brief-forest'}">
    <img class="brief-landscape" src="${scene}" alt=""><div class="brief-hero-shade"></div>
    <div class="brief-title"><span>${mapLabel(n)}　·　${story[0]}</span><h1>${name}</h1><p>${description}</p></div>
    <img class="brief-monster" src="${avatar}" alt="${c?.boss||'듀미'}">
   </div>
   <div class="departure-grid">
    <section><h2>클리어 조건</h2><b>${goal}</b><p>${hint}</p><p>목표 시간 ${targetDuration(n,briefDifficulty)}${raid&&briefDifficulty==='legend'?' · 수호자 별빛 왕관 획득':''}</p><p>보스전 · 10초마다 적 10마리 추가${hero&&raid?' · 진입 시 HP 25% 회복':''}</p></section>
    <section><h2>모험 보상</h2>${briefDifficulty==='easy'?'<p>경험치·BP 지급 · 아이템 드롭 없음</p>':`<div class="departure-item"><img src="${loot}" alt=""><div><b>${reward} · 보스 드롭 30%</b><p>${raid?'격파 시 '+DumiRecords.bossPayout(DumiRecords.bossBP(n),briefDifficulty)+' BP 추가':xpText(n,briefDifficulty)}</p></div></div>`}</section>
    <section><h2>필드 보상</h2><b>${briefDifficulty==="easy"?"이지 · 아이템 없음":"맵당 3% · 24종 중 하나"}</b><p>일반 몬스터는 종류와 스테이지에 따라 체력이 달라지며 난이도가 높을수록 강해져요.</p></section>
   </div>
   <div class="departure-guides">
    <details data-guide="tips"><summary>${raid?'보스 패턴과 전리품':'숲 공략과 조작 방법'}</summary>
     <p>${story[3]} · ${'일반 적 '+DumiRecords.enemyBPRange(n,2,briefDifficulty).join('~')+' BP · 보스 '+DumiRecords.enemyBPRange(n,8,briefDifficulty).join('~')+' BP'}</p>
     ${raid?`<p>${controls}</p><p>${c.attacks.map(a=>a.name+(a.ultimate?' (필살기 2배 피해)':'')).join(' · ')}</p>${briefDifficulty==='easy'?'':`<b>${r.name} · 드롭 확률 20%</b><p>장비 조합 및 강화 시 소모됩니다.</p>`}`:`<p>${n>1?story[2]+' ':''}${controls}</p>`}
    </details>
    <details data-guide="keys"><summary>${raid?'이동과 스킬 조작':'스킬 단축키'}</summary>${raid?'<p>'+controls+'</p>':''}<p>D 일반 공격 · F 보스 궁극기 · 범위 공격 자동 · T 무적 · E 회복 · I 아이템 · Q 장비 확인</p></details>
   </div>
  </div>
  <div class="departure-bottom">
   <div class="dungeon-difficulty" role="group" aria-label="던전 난이도">${difficultyChoices(briefDifficulty)}</div>
   <div class="brief-actions"><button class="secondary" id="cancelIntro">돌아가기</button><button class="primary" id="beginIntro" ${locked?'disabled':''}>${locked?stageLockText(n):'모험 시작하기'}</button></div>
  </div>
 </article>`;
 if(n<6)panel.querySelector('.brief-hero').insertAdjacentHTML('afterbegin',forestPair(n));

 for(const d of panel.querySelectorAll('details'))d.open=opened.includes(d.dataset.guide);
 panel.querySelector('.brief-scroll').scrollTop=scroll;
 panel.querySelectorAll('[data-difficulty]').forEach(b=>b.onclick=()=>{
  if(briefDifficulty===b.dataset.difficulty)return;
  briefDifficulty=b.dataset.difficulty;renderStageBrief();
  panel.querySelector('[aria-pressed=true]').focus({preventScroll:true})
 });
 $('briefClose').onclick=$('cancelIntro').onclick=closeStageBrief;$('beginIntro').onclick=beginStageBrief;if(!locked&&window.DumiSave?.guestTrialUsed())$('beginIntro').textContent='로그인하고 도전하기';
}

let atlasStage=null,atlasRegion=0,atlasLevel='normal';
function stageLockText(n){const level=DumiRecords.journey(records).level,required=DumiRecords.stageRequirement(n);return level<required?'현재 Lv.'+level+' · Lv.'+required+'부터 입장 가능':'이전 모험 완료 필요'}
// Describe the same prerequisites as DumiDemove.available without moving the selection.
function routeLockText(n,part){
 const required=DumiRecords.stageRequirement(n),needsLevel=DumiRecords.journey(records).level<required;
 const step=DumiDemove.prerequisite(records,n,part);
 return [needsLevel?'Lv.'+required:'',step?step+' 완료':''].filter(Boolean).join(' · ')||stageLockText(n);
}
const atlasChapters=['가방으로 돌아온 편지','나란히 찍힌 발자국','어둠 속의 배달길','다섯이 나눈 불씨','마지막 항해일지','어제를 놓아주는 법','마지막 명령','내일에 도착한 편지'];
function atlasMid(n){
 return newMaps[n]?.mid?.name||newMaps[n]?.mobs?.[3]?.name||['듀모르','듀블리에','듀플로아','듀오르비스','듀바르크','듀녹티스','설목양','펄레이','듀플레아','듀그리엘','듀아스트라','듀스네일','듀페넥','듀스핑크스','듀코스모','듀녹시온','듀해태','듀골렘','듀아리에스','듀레온','듀보어'][n]||'중간 보스'
}
function atlasArrival(panel,region){
 if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
 const ribbon=document.createElement('div')
 ribbon.className='atlas-arrival'
 ribbon.innerHTML='<small>✦　제'+(atlasRegion+1)+'장　✦</small><strong>'+region.replace(', ',' · ')+'</strong>'+atlasChapters[atlasRegion]
 panel.querySelector('.atlas').append(ribbon)
 panel.querySelector('.atlas-split').addEventListener('click',()=>ribbon.remove(),{once:true})
 const remove=()=>ribbon.remove()
 ribbon.addEventListener('animationend',remove,{once:true})
 setTimeout(remove,1700)
}
function atlasGuardian(n,name,level){
 const profile=typeof GuardianFolio!=='undefined'&&GuardianFolio.profiles?.[n]
 const card=document.createElement('dialog')
 card.className='atlas-guide'
 card.setAttribute('aria-label',mapConfig(n).name+' 보스 정보')
 card.innerHTML=`<header>${mapConfig(n).name} · ${difficultyName(level)}<button type="button" aria-label="보스 정보 닫기">×</button></header>
 <small>${DumiDemove.code(n,2)} · ${DumiDemove.code(n,4)} 중간 보스</small><strong>${atlasMid(n)}</strong>
 <small>${DumiDemove.code(n,4)} 최종 보스</small><strong>${name}</strong>
 ${profile?'<p>'+profile.element+'</p><small>주요 기술</small><p>'+profile.moves+'</p><p>'+profile.story+'</p>':''}
 <footer>${difficultyName(level)} · BP ×${DumiRecords.bpMultiplier(level)}</footer>`
 $('dialog').append(card)
 card.querySelector('button').onclick=()=>card.close()
 card.onclose=()=>card.remove()
 card.showModal()
}
function renderStages(world=atlasStage==null,future=false,forest=0){
 const p=$('dialog'),regions=['태초의 숲, 더뮤브','미지의 땅, 더멜브','비밀의 숲, 테라리아','고대의 숲, 모하른','심해의 난파선, 오렐리아','시간의 숲, 테더른','낡은 기계의 숲, 듀그네스','이끼의 숲, 테어토르'],starts=[0,6,11,16,21,26,31,36,41];
 p.classList.remove('crystal-panel');
 p.classList.toggle('atlas-compact',matchMedia('(pointer:coarse), (max-width:900px) and (orientation:portrait), (max-width:760px)').matches);
 const here=records.selectedStage||0
 if(atlasStage==null){atlasPart=0;atlasStage=records.selectedStage||0;atlasRegion=starts.filter(v=>v<=atlasStage).length-1;atlasLevel=records.selectedDifficulty||'normal'}
 const art=n=>'<img class="atlas-landscape" src="'+mapBackdrop(n)+'" alt=""><img class="atlas-guardian" src="'+bossArt(n)+'" alt="'+(newMaps[n]?.boss||DumiExpansion.byStage(n).boss)+'">' ;
 const cleared=n=>DumiRecords.stageCleared(records,n),allowed=n=>DumiDemove.available(records,n,1);
 const wins=DumiDemove.maps.reduce((sum,_,n)=>sum+[1,2,3,4].filter(part=>DumiDemove.cleared(records,n,part)).length,0);
 const upcoming=[
 ['정령의 숲','토글리아','빛을 잃은 정령을 깨워 안개 속 길을 여세요.','별빛 나방 루미엘'],
 ['고대의 깊은 숲','라에리아','석판이 빛난 순서대로 봉인을 풀어 신전에 들어가세요.','룬 수호상 라오른'],
 ['거대나무숲','포르비아','상승 기류를 타고 흔들리는 가지 사이를 건너세요.','하늘다람쥐 포르칸'],
 ['죽은 자의 숲','데모르','꺼지기 전의 혼불을 따라 유령의 습격을 피하세요.','혼불 사슴 모르딘']
 ]
 const paths=[
 ['반딧불 오솔길','잠든 요정의 샘','은빛 등꽃 터널','물안개 폭포','별연꽃 호수'],
 ['뿌리에 묻힌 길','이끼 낀 석문','메아리 회랑','봉인의 계단','황금 룬 신전'],
 ['구름 아래 둥지','바람의 줄기','흔들다리 마을','햇살 전망대','하늘꼭대기 둥지'],
 ['잊힌 장례길','푸른 불씨 언덕','침묵의 묘지','무너진 예배당','망자의 월문']
 ]
 const plans=future?'<div class="new-forests"><nav>'+upcoming.map(([kind,name],i)=>'<button type="button" data-forest="'+i+'" aria-pressed="'+(i===forest)+'">'+name+'<small>Lv.'+DumiRecords.regionLevels[i+8]+'</small></button>').join('')+'</nav><section><div class="forest-view" style="--x:'+(forest%2?99.6:0.4)+'%;--y:'+(forest>1?99.6:0.4)+'%"></div><div class="route"><small>공개 예정　·　Lv.'+DumiRecords.regionLevels[forest+8]+'부터</small><h2>'+upcoming[forest][0]+' · '+upcoming[forest][1]+'</h2><p>'+upcoming[forest][2]+'</p><ol>'+paths[forest].map((title,j)=>'<li><b>'+(41+forest*5+j)+'</b>'+title+(j===4?'<strong>'+upcoming[forest][3]+'</strong>':'')+'</li>').join('')+'</ol></div></section></div>':''

 const head='<div class="atlas-head"><svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="18" fill="none" stroke="currentColor" stroke-width="1.6"/><path fill="currentColor" d="M24 0L29 19L48 24L29 29L24 48L19 29L0 24L19 19Z"/><path fill="#123628" d="M24 15L30 24L24 33L18 24Z"/></svg><h1>모험 선택'+(window.DumiSave?.developerDungeonAccess?.()===true?' <small style="font-size:11px;color:#f9d98b">개발 테스트</small>':'')+'</h1><div class="atlas-progress"><b>'+wins+' / 164 모험 완료</b><progress max="164" value="'+wins+'"></progress></div>'+(future?'<button type="button" class="record-close" id="forecast" aria-label="세계 지도로 뒤로가기"><svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round"><path d="M19 12H5m6-6-6 6 6 6"/></svg><span class="atlas-back-label" aria-hidden="true">세계 지도</span></button>':world?'':'<button type="button" class="record-close" id="atlasBack" aria-label="세계 지도로 뒤로가기"><svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round"><path d="M19 12H5m6-6-6 6 6 6"/></svg><span class="atlas-back-label" aria-hidden="true">세계 지도</span></button>')+'<button type="button" class="record-close" id="closeStages" aria-label="모험 선택 닫기"><svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round"><path d="M6 6L18 18M18 6L6 18"/></svg></button></div>';
 const stageRange=i=>'<span class="stage-range">STAGE '+(starts[i]+1)+'–'+starts[i+1]+'</span>'
 const lands=regions
 const map=lands.concat(upcoming.map(([kind,name])=>kind+", "+name)).map((r,i)=>{
  const [kind,name]=r.split(', ')
  const current=i<8&&here>=starts[i]&&here<starts[i+1]
  const done=i<8?Array.from({length:starts[i+1]-starts[i]},(_,j)=>[1,2,3,4].filter(k=>DumiDemove.cleared(records,starts[i]+j,k)).length).reduce((a,b)=>a+b,0):0
  return '<button type="button" data-zone="'+i+'" '+(current?'aria-current="location"':'')+' style="--ix:'+((i%4)*100/3)+'%;--iy:'+(i<4?0:73)+'%;--mobile-y:'+(i<4?0:100)+'%" '+(i>=8?'disabled':'')+'>'+(current?'<mark class="atlas-pin">✦ 현재 위치</mark>':'')+'<span class="island"><small>'+kind+'</small>'+name+'<span class="stage-range">Lv.'+Math.max(1,DumiRecords.regionLevels[i])+(i>=8?' · 공개 예정':' · '+(starts[i]+1)+'–'+starts[i+1]+' · 완료 '+done+'/'+((starts[i+1]-starts[i])*4))+'</span>'+'</span></button>'
 }).join('')
 p.innerHTML=head+'<div class="atlas"'+(world&&!future?' tabindex="0" aria-label="세계 지도 · 아래로 스크롤하여 모든 지역 보기"':'')+'>'+(world?future?plans:'<div class="isles" role="group" aria-label="세계 지도">'+map+'</div>':'<div class="region-line"><button id="toWorld">‹ 세계 지도</button><b>'+regions[atlasRegion].replace(', ',' · ')+stageRange(atlasRegion)+'</b></div><div class="atlas-body"></div>')+'</div>'
 const body=p.querySelector('.atlas-body')
 if(future)p.querySelectorAll('[data-forest]').forEach(btn=>btn.onclick=()=>{renderStages(true,true,+btn.dataset.forest);p.querySelector('[aria-pressed=true]').focus({preventScroll:true})})
 if(future)$('forecast').onclick=()=>{renderStages(true);const zone=p.querySelector('[data-zone="'+(8+forest)+'"]');zone.focus({preventScroll:true});zone.scrollIntoView({block:'nearest'})}
 $('closeStages').onclick=()=>show('ready')
 if(!world)$('atlasBack').onclick=$('toWorld').onclick=()=>{renderStages(true);p.scrollTop=0;const zone=p.querySelector('[data-zone="'+atlasRegion+'"]');zone?.focus({preventScroll:true});zone?.scrollIntoView({block:'nearest',inline:'nearest'})}
 p.querySelectorAll('[data-zone]').forEach(b=>b.onclick=()=>{
  if(b.disabled)return;
  if(+b.dataset.zone>=8)return;
  atlasPart=0;atlasRegion=+b.dataset.zone;
  if(atlasRegion<8){const lo=starts[atlasRegion],hi=starts[atlasRegion+1],current=records.selectedStage;
  atlasStage=current>=lo&&current<hi?current:Array.from({length:hi-lo},(_,i)=>lo+i).find(n=>allowed(n)&&!cleared(n))??lo}
  renderStages();p.scrollTop=0
  atlasArrival(p,regions[atlasRegion])
 });
 if(world){
  const current=p.querySelector('[data-zone][aria-current]')
  if(current&&current.getBoundingClientRect().bottom>p.getBoundingClientRect().bottom)current.scrollIntoView({block:'nearest'})
  return
 }
 body.classList.add('atlas-split');
 const lo=starts[atlasRegion],hi=starts[atlasRegion+1];

 const six=hi-lo===6
 const trail=six?'M25 14 C54 4 46 25 75 14 S52 31 75 47 C57 56 43 36 25 47 S53 64 25 80 C47 72 53 91 75 80':'M25 14 C52 4 47 25 75 14 S52 31 75 47 C54 56 46 38 25 47 S32 67 50 80'
 body.innerHTML='<div class="region-sheet"><div class="trail"><svg aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none"><path fill="none" stroke="#805026" stroke-width=".65" stroke-linecap="round" stroke-dasharray=".12 1.45" d="'+trail+'"/></svg>'+Array.from({length:hi-lo},(_,i)=>{
  const n=lo+i,status=cleared(n)?'클리어':allowed(n)?'도전 가능':'잠김'
  return '<button type="button" data-map="'+n+'" '+(here===n?'aria-current="location" ':'')+(allowed(n)?'':'data-preview')+' aria-pressed="'+(n===atlasStage)+'" aria-label="'+(here===n?'현재 위치 ':'')+(n+1)+' '+mapConfig(n).name+' '+status+'" style="--col:'+(i===4&&!six?'1/3':[1,2,2,1,1,2][i])+';--row:'+(1+(i>>1))+';--land:url('+(n>=36?newMaps[n].art:n>=31?newMaps[n].bg:'atlas-'+(n<16?'west':'east')+'.webp')+');'+(n>=31?'--machine-land:1;':'')+'--x:'+n%4*100/3+'%;--y:'+((n%16)>>2)*100/3+'%"><span class="landmark"></span><b>'+(here===n?'<mark class="atlas-here" aria-hidden="true">✦</mark>':'')+(n+1)+' '+mapConfig(n).name+(cleared(n)?' <em>✓</em>':allowed(n)?'':' <i>잠김</i>')+'</b></button>'
 }).join('')+'</div></div><div class="atlas-detail"></div>'
 body.firstChild.prepend(p.querySelector('.region-line'))
 const detail=body.querySelector('.atlas-detail'),actions=document.createElement('div');
 actions.className='atlas-actionbar';
 let route=atlasStage<41?DumiDemove.route(atlasPart|| (albumHuntStage===atlasStage?1:DumiDemove.next(records,atlasStage))):albumHuntStage===atlasStage?'hunt':huntCleared(records,atlasStage)?'boss':'hunt';atlasPart=0;albumHuntStage=null;function preview(){
  const n=atlasStage,raid=n>=6,boss=newMaps[n]||(raid?DumiExpansion.byStage(n):null),loot=raid?relicDefs[n]:null,mult=DumiRecords.rewardMultiplier({difficulty:atlasLevel}),hero=mult===2,can=allowed(n),best=(stageRecords(atlasLevel))?.[n];
  const changed=detail.dataset.stage!==String(n)||!detail.querySelector('.atlas-facts');
  detail.dataset.stage=n;
  detail.toggleAttribute('data-preview',!can);
  if(changed){detail.innerHTML='<header class="atlas-map-title"><div><small>STAGE '+(n+1)+'</small><strong>'+mapConfig(n).name+'</strong></div><button class="atlas-boss" type="button" aria-haspopup="dialog"></button></header><div class="atlas-route-wrap"><div class="route-choice" role="group" aria-label="모험 진행 순서"></div><p class="atlas-lock-tip" role="status">첫 모험을 완료하면 다음 모험에 입장할 수 있어요.</p></div><div class="atlas-scene">'+(n<6?forestPair(n):n===9?skyPortrait(false):n===10?starPortrait(false):art(n))+'<div class="atlas-scene-copy"><strong>보스 토벌</strong><span>'+(newMaps[n]?.tip||(n<6?forestStory(n):stageStories[n][1]))+'</span><section class="map-mobs">'+[1,2,3].map(k=>'<b style="background-image:url('+(newMaps[n]?.mobs?boss.mobs[k-1].src:newMaps[n]?'v2/'+['','bloom','dew','ginkgo','ember','','frost','sea'][boss.base]+'/'+(k+1):n===15?'v2/eclipse/'+(k+1):n===10?'v2/astral/'+(k+1):n===9?'v2/aerie/renewal/'+(k+1):n===8?'v2/lava/renewal/'+(k+1):n===7?'v2/sea/renewal/'+(k+1):n===6?'v2/frost/'+(k+1):n===4?'v2/ember/'+(k+1):n===5?'v2/moon/'+(k+1):n===3?'v2/ginkgo/'+(k+1):n===2?'v2/lotus/'+(k+1):n===1?'v2/orchardBloom/'+(k+1):n===0?'v2/grove/'+(k+1):'assets/mobs/'+n+'-'+k)+'.webp'+(n>=36&&n<=40?'?v=teatorSharp1':'')+')">'+'</b>').join('')+'</section></div></div><div class="atlas-facts"></div>';detail.scrollTop=0;}
  const part=n<41?DumiDemove.part(route):0,hunting=part?part<4:route==='hunt',key=n+'-'+atlasLevel,huntBest=records.huntTimes?.[key]
  const bossName=DumiGuardians.info(records,n).name
  const guide=detail.querySelector('.atlas-boss')
  guide.textContent='보스 · '+bossName+' ›'
  guide.onclick=()=>atlasGuardian(n,bossName,atlasLevel)
  const facts=detail.querySelector('.atlas-facts'),scene=detail.querySelector('.atlas-scene')
  if(!scene.dataset.original)scene.dataset.original=scene.innerHTML
  if(scene.dataset.route!==route){
  scene.dataset.route=route;scene.innerHTML=scene.dataset.original
  if(hunting){
   const copy=scene.querySelector('.map-mobs').parentElement
   const mobs=copy.querySelector('.map-mobs').cloneNode(true)
   copy.querySelector('strong').textContent='필드몬스터 사냥'
   copy.querySelector('span').textContent='몬스터를 처치하며 경험치와 전리품을 모으세요.'
   copy.querySelector('.map-mobs').remove()
   scene.replaceChildren(copy)
   const bg=document.createElement('img');bg.className='atlas-landscape';bg.src=resultLandscape(n);bg.alt='';scene.prepend(bg)
   mobs.classList.add('hunt-pack');scene.append(mobs)
  }
  }
  const huntDone=huntCleared(records,n),bossDone=cleared(n),bossLocked=part?!DumiDemove.available(records,n,part):bossRouteLocked(records,n),locked=part?bossLocked:!hunting&&bossLocked
  detail.dataset.route=route;detail.toggleAttribute('data-boss-locked',bossLocked)
  const tip=detail.querySelector('.atlas-lock-tip');tip.hidden=!bossLocked;tip.textContent=part?'입장 조건 · '+routeLockText(n,part):'첫 모험을 완료하면 보스에 도전할 수 있어요.'
  const value=DumiRecords.clearXP(records,n,atlasLevel)
  const xp=hunting?'처치 경험치 '+(DumiRecords.journey(records).level===60?'Lv.60 MAX':Math.floor(value*FOREST_HUNT_TOTAL/50).toLocaleString('ko-KR')+' EXP')+' · BP':xpText(n,atlasLevel)+' · 보스 '+DumiRecords.bossPayout(n<6?DumiRecords.forestBP(n):DumiRecords.bossBP(n),atlasLevel)+' BP'
  const tabs=detail.querySelector('.route-choice')
  tabs.innerHTML=[['hunt','1','몬스터 사냥',huntDone,false],['boss','2','보스 도전',bossDone,bossLocked]].map(([id,no,title,done,isLocked])=>
    '<button type="button" data-route="'+id+'" '+(isLocked?'data-locked aria-describedby="atlasBossHint"':'')+' aria-pressed="'+(route===id)+'"><small class="route-step">'+no+'</small><span class="route-label"><strong>'+title+'</strong><small>'+('던전 '+no+' · '+(isLocked?'잠김':done?'클리어 완료':'도전 가능'))+'</small></span><i class="route-mark" aria-hidden="true">'+(isLocked?'':done?'✓':'›')+'</i></button>').join('')
  if(part){
   tabs.dataset.fourRoutes='true';
   tabs.innerHTML=[1,2,3,4].map(v=>'<button type="button" data-route="part'+v+'" '+(!DumiDemove.available(records,n,v)?'data-locked':'')+' aria-pressed="'+(part===v)+'"><small class="route-step">'+DumiDemove.code(n,v)+'</small><span class="route-label"><strong>'+DumiDemove.name(n,v)+'</strong><small>'+ (DumiDemove.cleared(records,n,v)?'✓ 완료':DumiDemove.available(records,n,v)?'입장 가능':routeLockText(n,v)+' 필요')+'</small></span></button>').join('');
  }else delete tabs.dataset.fourRoutes;
  tip.id='atlasBossHint'
  facts.innerHTML=atlasRecordSummary(xp,hunting?huntBest:best,hunting?'일반 몬스터 '+FOREST_HUNT_TOTAL+'마리 전부 처치':'모든 몬스터 · 보스 격파',!hunting&&!locked&&!newMaps[n])
  if(part){
   const summary='필드몬스터 '+DumiDemove.counts[part-1]+'마리'+(part===2||part===4?' · '+atlasMid(n):'')+(part===4?' · '+bossName:'');
   const ledger=DumiRecords.routeXP(DumiRecords.beginForestXP(records,n,atlasLevel),part)
   const expected=DumiDemove.counts[part-1]+Number(part===2)+2*Number(part===4)
   const exp=DumiRecords.forestXPTarget(ledger,expected,part===4)
   const amount=DumiRecords.journey(records).level===60?'Lv.60 MAX':'경험치 '+exp.toLocaleString('ko-KR')+' EXP'
   facts.innerHTML=atlasRecordSummary(amount+' · BP',DumiDemove.best(records,n,part,atlasLevel),summary+' 모두 격파',false);
   scene.querySelector('.atlas-scene-copy strong').textContent=DumiDemove.code(n,part)+' '+DumiDemove.name(n,part);
   const intro=n===0&&records.firstForestQuest==='chapter1'&&records.villageMissions?.demoveActive
   const target=intro?(records.villageMissions.demoveIndex===1?3:1):0
   const objective=part===target&&!DumiDemove.cleared(records,0,target)
   const guardianTip=n===0&&part===4&&!locked&&!bossDone&&records.firstForestQuest==='chapter1'
   scene.querySelector('.atlas-scene-copy span').textContent=guardianTip?(matchMedia('(pointer:coarse)').matches?'듀포레온 · 자동 회복을 확인해요':'듀포레온 · E 키로 회복하거나 회복 AUTO를 켜세요'):objective?'듀베리 의뢰 · '+summary+' 처치':summary+(part===3?' · 강화된 필드몬스터':'');
  }
  const equipment=window.DumiEquipment?.forStage(n);
  let rewardNote='BP ×'+DumiRecords.bpMultiplier(atlasLevel)
  if(equipment){
   const mat=window.DumiEquipment.itemInfo(equipment.material)
   const grade=['normal','hero','legend'].indexOf(atlasLevel)
   rewardNote=grade<0?'확률 획득 없음':hunting
    ?`제작 재료 ${[8,12,16][grade]}% · 강화석 ${[6,9,12][grade]}%`
    :`보스 장비 ${[5,10,15][grade]}% · 확정 ${window.DumiEquipment.progress(records,n)}/10 · 강화석 ${grade+1}개 확정`
   facts.insertAdjacentHTML('beforeend',`<div class="atlas-equipment-drop"><img src="${hunting?mat.art:equipment.art}" alt=""><span><b>${hunting?mat.name:equipment.name}</b>${rewardNote}</span></div>`)
  }
  tabs.querySelectorAll('[data-route]').forEach(b=>b.onclick=()=>{
   if(atlasLaunching||route===b.dataset.route)return
   route=b.dataset.route;preview();tabs.querySelector('[aria-pressed=true]').focus({preventScroll:true})
  })
  if(changed||!actions.firstChild){
   actions.innerHTML='<div class="atlas-level" role="group" aria-label="난이도와 BP 배율">'+difficultyChoices(atlasLevel)+'</div><div class="atlas-tools"><button class="primary" id="atlasGo"></button></div><div id="atlasStartStatus" role="status" hidden></div>';
   actions.querySelectorAll('[data-difficulty]').forEach(b=>{b.title=difficultyName(b.dataset.difficulty)+' · BP ×'+DumiRecords.bpMultiplier(b.dataset.difficulty);
    b.querySelector('span').textContent='BP ×'+DumiRecords.bpMultiplier(b.dataset.difficulty)
    b.onclick=()=>{if(atlasLaunching)return;atlasLevel=b.dataset.difficulty;preview()}});
   (p.classList.contains('atlas-compact')?p:detail).append(actions);
  }
  actions.querySelectorAll('[data-difficulty]').forEach(b=>{const selected=b.dataset.difficulty===atlasLevel;b.classList.toggle('selected',selected);b.setAttribute('aria-pressed',String(selected))});
  const go=$('atlasGo');go.disabled=!can||locked;
  if(go.disabled&&part)go.setAttribute('aria-describedby','atlasBossHint');else go.removeAttribute('aria-describedby');
  go.textContent=go.disabled&&part?'입장 조건 · '+routeLockText(n,part):!DumiRecords.stageAvailable(records,n)?stageLockText(n):locked?'이전 모험 완료 후 입장 가능':can?window.DumiSave?.guestTrialUsed()?'로그인하고 도전하기':difficultyName(atlasLevel)+(part===2?' · 중간 보스 도전':hunting?' · 사냥 시작':' · 보스 도전'):stageLockText(n);
  const status=$('atlasStartStatus')
  status.hidden=false
  status.textContent=difficultyName(atlasLevel)+' · '+rewardNote
  const info=$('atlasInfo');if(info)info.onclick=()=>openStageBrief(n,'stages');
  go.onclick=()=>{if(!can||locked||mode!=='stages')return;if(window.DumiSave?.guestTrialUsed()){window.DumiSave.openGuestGate();return}briefDifficulty=atlasLevel;startAdventure(n,go,route)};
 }
 body.addEventListener('error',e=>{if(e.target.tagName==='IMG'&&!e.target.dataset.fallback){const img=e.target,n=+(img.closest('[data-map]')?.dataset.map??atlasStage);img.dataset.fallback='1';img.src=n>=6?regionScene(n):'assets/forest.png'}},true);
 body.querySelectorAll('[data-map]').forEach(b=>b.onclick=()=>{if(atlasLaunching)return;atlasStage=+b.dataset.map;route=atlasStage<41?DumiDemove.route(DumiDemove.next(records,atlasStage)):huntCleared(records,atlasStage)?'boss':'hunt';body.querySelectorAll('[data-map]').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));preview();if(!p.classList.contains('atlas-compact')&&matchMedia('(max-width:720px)').matches)detail.scrollIntoView({block:'nearest'})});
 preview();


}
function returnMain(next=false){if(abyssRun){finishNativeAbyss(false,'중도 종료');return}const completedGuest=window.DumiSave?.guestTrialUsed()&&(runOpen||mode==='dead'||mode==='cleared');if(runOpen)recordRun('abandoned');if(next&&!state.hunting&&state.mapStage<40&&DumiRecords.stageCleared(records,state.mapStage)&&DumiRecords.stageAvailable(records,state.mapStage+1)){records.selectedStage=state.mapStage+1;DumiRecords.save(gameStorage,records)}show('ready');if(completedGuest)window.DumiSave.openGuestGate()}
let enhanceToken=0, forgeEffect=null, forgeBusy=false;
function clearForgeEffect(){if(forgeEffect)forgeEffect.remove();forgeEffect=null;forgeBusy=false}
function bagSummary(){return Object.values(state.bagLoot||{}).reduce((a,b)=>a+b,0)}
function updateBagUI(){
 $('bagInspect').disabled=mode!=='running'||!!abyssRun;
 setText($('bagLabel'),'아이템 '+bagSummary())
}
function inspectBag(){
 if(mode!=='running')return;
 const n=bagSummary(),bp=DumiMarket.items.reduce((sum,o)=>sum+(state.bagLoot?.[o.id]||0)*o.price,0);
 popup('이번 모험 · '+n+'개 수집','#ffe6a0')
}
function renderRareLoot(){
 if(state.mapReward)return '<div class="rare-result-card"><img width="56" src="'+rewardIcon(state.mapReward.id)+'" alt=""><b>필드 획득 · '+state.mapReward.label+'</b></div>';
 const rows=DumiMarket.items.filter(o=>state.bagLoot?.[o.id]);
 return rows.length?'<details class="loot-fold"><summary>수집한 아이템 '+bagSummary()+'개</summary><section class="rare-loot-results">'+rows.map(o=>'<div class="rare-result-card" style="--loot-color:'+o.color+'"><div class="rare-result-art">'+DumiMarket.art(o)+'</div><div class="rare-result-copy"><span>'+o.grade+'</span><b>'+o.name+' × '+state.bagLoot[o.id]+'</b></div></div>').join('')+'</section><div class="series-goal">'+nextCollectionGoal()+'</div></details>':''
}
let firstStone='atk1';

const victoryThemes=[
 ['#dcebb8','#567a32','#f4f8dd'],['#bde8a9','#367841','#eaf7de'],['#bce5ed','#397f93','#e8f7fb'],['#f5d689','#926019','#fff4d6'],['#f1b3ac','#9a4a43','#fff0e9'],['#cdbde8','#65548c','#f4effe'],
 ['#b9dfee','#316c91','#e9f7ff'],['#a1edd9','#167b77','#e6faf5'],['#ffba80','#a34627','#fff0e0'],['#c5d8f4','#4d70aa','#edf4ff'],['#d5b7f3','#75509e','#f5eafe'],['#dec3ed','#795397','#f7edf9'],['#f3d7a0','#97632a','#fff5df'],['#c7dded','#536c9a','#eff5fc'],['#b6d9ec','#346d91','#e8f5fa'],['#c7a5ec','#67438f','#f4ebff'],
 ['#f5b589','#a94f2a','#fff0df'],['#b8d6a2','#4b7745','#edf5e0'],['#b6c8de','#425d83','#edf3fa'],['#f5daa1','#99701d','#fff6dc'],['#c9c2f2','#57448c','#f1edfc']
];
function careerNotice(replay=0){
 const j=DumiRecords.journey(records),i=replay||j.form;
 if(!i||i>j.form||(!replay&&records.careerArtSeen>=i)||document.getElementById('careerNews'))return;
 const level=[1,20,40,60][i],info=careerLore[i],names=DumiRecords.forms;
 const rows=[
  [],
  ['두 잎의 힘을 한 번에 실어 적 한 마리를 강하게 공격해요.','최대 5마리를 2번씩 공격하고 일반 몬스터를 1초간 묶어요.','최대 HP의 30%를 즉시, 3초 뒤에 10%를 더 회복해요.'],
  ['수정 화살이 앞쪽의 적 최대 4마리를 2번씩 맞혀요.','최대 8마리를 4번씩 공격해요. 여러 적이 몰릴 때 유리해요.','최대 HP의 40%를 회복하고 5초 동안 최대 HP의 15%만큼 피해를 막아요.'],
  ['한 번 공격할 때 앞쪽의 적 최대 4마리를 3번씩 맞혀요.','최대 12마리를 6번씩 공격해요. 공격 범위도 가장 넓어져요.','최대 HP의 50%를 회복하고 2초 동안 피해를 받지 않아요.']
 ][i];
 const box=document.createElement('dialog');
 box.id='careerNews';box.setAttribute('aria-labelledby','jobHeading');
 box.style.setProperty('--scene','url("'+adventureBannerURLs[[0,1,2,3][i]]+'")');
 box.innerHTML=`<header>
 <div class="jobText"><small>✦　Lv.${level} · ${i===3?'최종 ':''}전직 완료</small>
 <h2 id="jobHeading">${names[i]}</h2><b>${info.title}</b>
 <p>${names[i-1]} → ${names[i]}</p></div>
 <div class="jobAura"><img src="${jobSprites[i]}" alt="${names[i]}"></div></header>
 <section><h3>달라진 스킬</h3>
 ${info.skills.map((name,k)=>`<article><i aria-hidden="true" style='${DumiSkillIcons.css(i,[0,3,2][k])}'></i>
 <div><div class="jobLine"><strong>${name}</strong><span>${['D · 기본 공격','자동 · 범위 공격','E · 회복'][k]}</span></div>
 <p>${rows[k]}</p><b>${[ ['','강화 1타','1타 → 2연타　·　1마리 → 4마리','2연타 → 3연타　·　최대 4마리'][i],
 '반경 '+[250,350,480,650][i]+'px　·　MP '+(20+5*i)+'　·　재사용 '+(5-.5*i)+'초',
 'MP '+(i===1?'30 (Lv.30부터 25)':25)+'　·　재사용 6초'][k]}</b></div></article>`).join('')}
 <aside>전투에서 <b>범위 공격</b>을 켜면 적이 가까울 때 자동으로 발동해요. <b>F</b>는 보스 도감에서 장착한 궁극기예요.</aside>
 </section><footer><button type="button" autofocus>${replay?'전직 목록으로':'확인'}</button></footer>`;
 document.body.append(box);
 box.querySelector('button').onclick=()=>box.close();
 box.onclose=()=>{box.remove();if(!replay&&DumiRecords.journey(records).form===i){records.careerArtSeen=i;records.careerNoticeSeen=i;DumiRecords.save(gameStorage,records)}};
 box.showModal();box.scrollTop=0;
}
function levelNotice(j){
 if(!j||!(j.level>j.previous))return ''
 const extra=j.evolved?' · '+j.name+' 전직 완료':''
 return '<section class="level-notice" role="status"><b>레벨 업!　Lv.'+j.previous+' → Lv.'+j.level+'</b><small>스탯 포인트 +'+(j.level-j.previous)+extra+'</small></section>'
}
function runLootSummary(){
 const rows=window.forestAlbum?.inventory().filter(o=>o.got).map(o=>({...o,art:'/assets/item-art/scroll.webp'}))||[]
 if(state.gearRewards)rows.unshift(...(window.DumiEquipment?.displayItems(state.gearRewards)||[]));
 for(const [id,got] of Object.entries(state.treasures||{}))rows.push({name:window.DumiTreasure.names[id],art:window.DumiTreasure.art[id],got});for(const [id,name] of Object.entries(DumiBag.titles)){
  const got=state.pickedItems?.[id]
  if(got)rows.push({name,i:+id,got})
 }
 for(const [rate,got] of Object.entries(state.impactLoot||{}))rows.push({name:+rate?'듐임팩터의 도안 '+rate+'%':window.DumiImpact.material(state.mapStage),got,art:window.DumiImpact.icon(+rate,state.mapStage)})
 if(mode==="cleared"&&lastRelicReward)rows.unshift({name:lastRelicReward.name,got:lastRelicReward.quantity,art:relicArt(state.mapStage)})
 if(state.duelTicketReward)rows.unshift({name:'듀엘의 수호자 입장권',got:state.duelTicketReward,art:'/assets/item-art/duel-ticket.webp'})
 const list=document.createElement('section')
 list.className='runLoot'
 list.innerHTML='<strong>획득 아이템</strong>'
 if(!rows.length)return ''
 for(const o of rows){
  const chip=document.createElement('span'),icon=document.createElement(o.art?'img':'i')
  if(o.art){icon.src=o.art;if(o.hue!=null)icon.style.filter='hue-rotate('+o.hue+'deg) saturate(1.12)'}
  else{
   lootIcon(icon,o.hue!=null?15:o.i)
   icon.style.backgroundImage='url('+battleDropArt+')'
   if(o.hue!=null)icon.style.filter='hue-rotate('+o.hue+'deg) saturate(1.65)'
  }
  if(o.art)icon.alt=''
  const qty=document.createElement('b');qty.textContent='× '+o.got
  chip.append(icon,o.name,qty);list.append(chip)
 }
 return list.outerHTML
}
function showFailureTitle(){

 const panel=$('dialog'),s=document.createElement('dialog');
 s.id='adventureWin';
 s.setAttribute('aria-label','FAILED');
 s.innerHTML='<div><svg viewBox="0 0 300 80" aria-hidden="true"><path fill="none" stroke="#fbd580" d="M0 44H105 M195 44H300 M117 44l33-33 33 33-33 33Z"/><path fill="#ffdc86" d="M150 0Q156 40 190 44Q156 48 150 80Q144 48 110 44Q144 40 150 0M92 35l6 9-6 9-6-9zm116 0 6 9-6 9-6-9z"/></svg><strong>FAILED</strong><span></span></div>';
 s.className='lost'
 s.querySelector('span').textContent='스테이지 '+String(state.mapStage).padStart(2,'0')+'  ·  '+mapConfig(state.mapStage).name;
 s.oncancel=e=>e.preventDefault();
 document.body.append(s);s.showModal();
 panel.classList.add('winWaiting');
 setTimeout(()=>{if(s.open&&mode==='dead')window.DumiAudio?.play('lose')},300);
 setTimeout(()=>{
  panel.classList.remove('winWaiting');
  s.close();s.remove();
  if(mode==='dead'&&!matchMedia('(prefers-reduced-motion: reduce)').matches)panel.animate([{opacity:0,translate:'0 12px'},{opacity:1,translate:'0 0'}],{duration:330});
 },2850)
}
function resultLandscape(n){
 return ['v2/forest.webp','v2/bloom/forest.webp','v2/dew/forest.webp','v2/gold/forest.webp','v2/sunset/forest.webp','v2/moon/forest.webp'][n]||mapBackdrop(n)||'v2/forest.webp'
}
function renderVictory(sec,won=true){
 const n=state.mapStage, map=mapConfig(n), panel=$('dialog'), j=state.journeyReward;
 const lvl=DumiRecords.journey(records),exp=Math.max(0,j?.gain||0),step=DumiRecords.stepXP;
 const pct=j?.previous===60?'MAX':'+'+(100*exp/step).toFixed(2)+'%';
 const bp=DumiRecords.runBP(state),kills=state.kills;
 const best=(state.demovePart?DumiDemove.best(records,n,state.demovePart,state.difficulty):state.hunting?records.huntTimes?.[n+'-'+state.difficulty]:stageRecords(state.difficulty)?.[n])||sec;
 const next=won&&!window.DumiSave?.guestTrialUsed()?(state.hunting?n:n<40&&DumiRecords.stageAvailable(records,n+1)?n+1:null):null;
 const profile=typeof GuardianFolio!=='undefined'&&GuardianFolio.profiles?.[n]||{name:map.boss||'수호자'};
 const count=(kind,value,final)=>`<b data-tally="${kind}" data-value="${value}">${final}</b>`;
 panel.classList.add('run-finale',won?'run-won':'run-lost');
 const description=state.hunting?(won?(state.demovePart===2?'중간 보스 격파':'필드몬스터 전투 완료'):'모험 실패'):profile.name+(won?' 격파':' 도전 실패');
 const gradeLabel=({easy:'이지',normal:'노멀',hero:'히어로',legend:'레전드'})[state.difficulty]||'노멀';
 const stamp=!won?(kills?'처치 보상 유지':'다시 도전') : state.oldRouteTime===0?'첫 클리어':state.oldRouteTime>best?'최고 기록 갱신':'모험 완료'
 const summary=`<div class="fn-hero">
 <img class="fn-scene" src="${resultLandscape(n)}" alt="">
 <div class="fn-portrait"><img src="${state.demovePart&&state.demovePart<4?fieldBossArt(n).replace(/8\.webp/,state.demovePart===2?"5.webp":"2.webp"):"/assets/raid-art/"+n+".webp"}" data-fallback="${fieldBossArt(n)}" alt="${state.demovePart&&state.demovePart<4?"필드몬스터":profile.name}"></div>
 <div class="fn-text"><div class="fn-stage">스테이지 ${state.demovePart?DumiDemove.code(n,state.demovePart):String(n).padStart(2,'0')}　·　${gradeLabel}</div>
 <h1>${won?'CLEAR!':'FAILED'}</h1><div class="fn-map">${state.demovePart?DumiDemove.code(n,state.demovePart)+' '+DumiDemove.name(n,state.demovePart):map.name}</div><div class="fn-boss">${description}</div><div class="fn-seal">${won?'✦':'◇'}　${stamp}</div>${won&&state.demovePart===4&&n===5?'<p>CHAPTER 01 COMPLETE · 더멜브로 이어지는 모험</p>':won&&state.demovePart===4&&n===10?'<p>CHAPTER 02 COMPLETE · 테라리아로 이어지는 모험</p>':won&&state.demovePart===4&&n===15?'<p>CHAPTER 03 COMPLETE · 모하른으로 이어지는 모험</p>':won&&state.demovePart===4&&n===20?'<p>CHAPTER 04 COMPLETE · 오렐리아로 이어지는 모험</p>':won&&state.demovePart===4&&n===25?'<p>CHAPTER 05 COMPLETE · 테더른으로 이어지는 모험</p>':won&&state.demovePart===4&&n===30?'<p>CHAPTER 06 COMPLETE · 듀그네스로 이어지는 모험</p>':won&&state.demovePart===4&&n===35?'<p>CHAPTER 07 COMPLETE · 테어토르로 이어지는 모험</p>':won&&state.demovePart===4&&n===40?'<p>CHAPTER 08 COMPLETE · 마을에서 마지막 편지를 확인하세요.</p>':won&&[1,3].includes(state.demovePart)?'<p>마을에서 메인 스토리 진행 상황을 확인하세요.</p>':""}</div>
 <button type="button" class="fn-skip" hidden>건너뛰기</button></div>
 <div class="fn-body">
 <div class="fn-score"><div><span>획득 경험치</span>${j?.previous===60?'<b>MAX</b>':count('percent',100*exp/step,pct)}<small data-tally="exp" data-value="${exp}">${exp.toLocaleString('ko-KR')} EXP</small></div>
 <div><span>획득 BP</span>${count('bp',bp,clearCountText('bp',bp))}</div></div>
 <div class="fn-level"><span>Lv. ${lvl.level}</span><div class="fn-track"><i></i></div><span>${lvl.pct}</span></div>
 <div class="fn-log"><span>${won?'소요 시간':'생존 시간'} <strong>${clearCountText('time',sec)}</strong></span>
 <span>처치 수 <strong>${kills}</strong></span>
 ${won?'<span>최고 기록 <strong>'+clearCountText('time',best)+'</strong></span>':''}</div>
 </div>${levelNotice(j)}`;
 const reward=won&&!state.hunting&&state.difficulty!=='easy'&&['friend','duplicate'].includes(DumiGuardians.info(records,n)?.outcome)?DumiGuardians.reward(records,n):'';
 return {summary,reward,next};
}
function clearCountText(kind,value){
 const n=Math.max(0,Math.floor(value));
 if(kind==='time')return n>=60?Math.floor(n/60)+'분 '+String(n%60).padStart(2,'0')+'초':n+'초';
 if(kind==='exp')return n.toLocaleString('ko-KR')+' EXP';
 return kind==='percent'?'+'+Math.max(0,value).toFixed(2)+'%':'+'+n.toLocaleString('ko-KR')
}
let lastVictoryState=null,stopVictoryPresentation=null;
function presentVictory(panel){
 mountFinaleArt(panel);
 const won=mode==='cleared',run=state,skip=panel.querySelector('.fn-skip'),bar=panel.querySelector('.fn-track i');
 const final=DumiRecords.journey(records),stepXP=DumiRecords.stepXP,base=Math.max(0,final.total-(run.journeyReward?.gain||0));
 const items=[...panel.querySelectorAll('[data-tally]')].map(el=>({el,text:el.textContent,value:+el.dataset.value}));
 const drops=[...panel.querySelectorAll('.runLoot>span,.guardian-reward,.rare-result-card')];
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 let stopped=false,frame=0,origin=0,beat=-1,shown=0;
 const meter=bar.parentElement,level=meter.previousElementSibling,percent=meter.nextElementSibling
 const loot=panel.querySelector('.runLoot')
 if(loot){
  const jump=document.createElement('button')
  jump.type='button';jump.className='fn-items-link'
  jump.textContent='획득 아이템 '+loot.querySelectorAll(':scope > span').length+'종  ›'
  jump.onclick=()=>{
   finish()
   loot.tabIndex=-1;loot.focus({preventScroll:true})
   loot.scrollIntoView({block:'nearest',behavior:reduced?'instant':'smooth'})
  }
  panel.querySelector('.fn-score>div:last-child').append(jump)
  drops.push(jump)
 }
 const notice=panel.querySelector('.level-notice')
 const gained=final.total-base
 const motion=[]
 let lastLevel=1+Math.floor(base/stepXP)
 function progress(total,animate=false){
  const lv=1+Math.floor(total/stepXP),ratio=lv>=60?100:(total%stepXP)*100/stepXP
  bar.style.width=ratio+'%'
  level.textContent='Lv. '+lv
  percent.textContent=lv>=60?'MAX':(Math.floor(ratio*100)/100).toFixed(2)+'%'
  if(animate&&lv>lastLevel){
   notice?.classList.remove('fn-wait')
   for(const el of [level,notice,meter])if(el)motion.push(el.animate([{filter:'brightness(2)',scale:el===meter?'1':'1.08'},{filter:'brightness(1)',scale:'1'}],{duration:560,easing:'ease-out'}))
  }
  lastLevel=lv
 }
 for(const image of panel.querySelectorAll('.runLoot img')){
  const fallback=()=>{const gem=document.createElement('i');gem.className='fn-gem';gem.setAttribute('aria-hidden','true');image.replaceWith(gem)}
  image.addEventListener('error',fallback,{once:true})
  if(image.complete&&!image.naturalWidth)fallback()
 }
 function finish(){
  if(stopped)return;
  stopped=true;cancelAnimationFrame(frame);panel.removeEventListener('click',onTap,true);
  panel.classList.remove('fn-rolling');skip.hidden=true;
  for(const x of items)x.el.textContent=x.text;
  progress(final.total);percent.textContent=final.pct
  notice?.classList.remove('fn-wait')
  for(const animation of motion)animation.cancel()
  for(const d of drops)d.classList.remove('fn-wait','fn-drop');
  releaseResultBalance(run);
  if(stopVictoryPresentation===finish)stopVictoryPresentation=null
  if(won&&run.mapStage===0&&run.demovePart===4&&records.firstGuardianLesson==='pending'){
   queueMicrotask(()=>{
    if(mode==='cleared'&&state===run&&skip.isConnected&&!document.querySelector('dialog[open]'))ForestLessons.teach()
   })
  }
 }
 function onTap(e){if(e.target.closest('button,a,input,summary')&&e.target!==skip)return;finish()}
 stopVictoryPresentation=finish;
 if(lastVictoryState===run){finish();return}
 lastVictoryState=run;
 if(!reduced){
  panel.classList.add('fn-rolling');skip.hidden=false;panel.addEventListener('click',onTap,true);
  for(const x of items)x.el.textContent=clearCountText(x.el.dataset.tally,0);
  if(gained>0)notice?.classList.add('fn-wait')
  progress(base);for(const d of drops)d.classList.add('fn-wait')
 }
 function tick(now){
  if(stopped||state!==run||!skip.isConnected||document.hidden||mode!==(won?'cleared':'dead')){finish();return}
  if(document.querySelector('dialog[open]')||panel.classList.contains('winWaiting')){frame=requestAnimationFrame(tick);return}
  if(!origin){
   origin=now;window.DumiAudio?.play(won?'tally-rise':'tally-fall');
   if(reduced){finish();return}
   const hero=panel.querySelector('.fn-hero')
   motion.push(hero.querySelector('h1').animate(won?
    [{opacity:0,scale:'1.32'},{opacity:1,scale:'.95',offset:.62},{scale:'1'}]:
    [{opacity:0,translate:'0 -12px'},{opacity:1,translate:'0 0'}],{duration:won?450:650,easing:'ease-out'}))
   motion.push(hero.querySelector('.fn-seal').animate([{opacity:0,translate:'0 5px'},{opacity:1,translate:'0 0'}],{delay:380,duration:260,fill:'backwards'}))
   if(won)for(let i=0;i<12;i++){
    const star=document.createElement('i')
    star.className='fn-spark';star.textContent='✦';star.style.left=(5+i*8)+'%';star.setAttribute('aria-hidden','true')
    hero.append(star)
    const a=star.animate([{opacity:0,translate:'0 0'},{opacity:.95,offset:.28},{opacity:0,translate:((i%3-1)*20)+'px -110px'}],{duration:950,delay:i%5*110})
    a.onfinish=a.oncancel=()=>star.remove();motion.push(a)
   }
  }
  const ms=now-origin;
  const ease=p=>1-Math.pow(1-Math.min(1,Math.max(0,p)),3);
  const earned=ease((ms-350)/1450)
  for(const x of items)x.el.textContent=clearCountText(x.el.dataset.tally,x.value*(x.el.dataset.tally==='bp'?ease((ms-740)/1110):earned))
  progress(base+Math.floor(gained*earned),true)
  const note=Math.floor((ms-180)/125);
  if(note>=0&&note<13&&note!==beat){beat=note;window.DumiAudio?.play((won?'result-count-':'fall-count-')+(note%6))}
  const spacing=Math.min(145,640/Math.max(1,drops.length))
  const amount=Math.min(drops.length,Math.max(0,1+Math.floor((ms-1850)/spacing)));
  if(amount>shown){
   while(shown<amount){let d=drops[shown++];d.classList.remove('fn-wait');d.classList.add('fn-drop')}
   window.DumiAudio?.play('tally-loot')
  }
  if(ms>=2210+drops.length*spacing){window.DumiAudio?.play(won?'tally-done':'tally-settle');finish();return}
  frame=requestAnimationFrame(tick)
 }
 frame=requestAnimationFrame(tick)
}
// A failed image request must not leave an empty/broken finale card. Try the same boss's field art once.
function watchFinaleImage(img,fallback,onReady){
 if(!img)return;
 let retried=false;
 const cleanup=()=>{img.removeEventListener('load',loaded);img.removeEventListener('error',failed)};
 function loaded(){if(!img.isConnected||!img.naturalWidth)return;cleanup();onReady?.()}
 function failed(){
  if(!img.isConnected){cleanup();return}
  if(!retried&&fallback&&new URL(fallback,document.baseURI).href!==img.src){retried=true;img.src=fallback;return}
  cleanup();img.hidden=true;
 }
 img.addEventListener('load',loaded);img.addEventListener('error',failed);
 if(img.complete){if(img.naturalWidth)loaded();else failed()}
}
// Only remove the connected paper margin. Preserve white fur and internal highlights.
function mountFinaleArt(panel){
 const scene=panel.querySelector('.fn-scene');
 watchFinaleImage(scene,'/v2/forest.webp',()=>{
  $('overlay').style.setProperty('--result-landscape','url("'+scene.src+'")')
 });
 const img=panel.querySelector('.fn-portrait img');
 if(!img)return;
 const paint=()=>{
  if(!img.isConnected||!img.naturalWidth)return;
  try{
   const canvas=document.createElement('canvas'),scale=Math.min(1,840/Math.max(img.naturalWidth,img.naturalHeight));
   const w=canvas.width=Math.round(img.naturalWidth*scale),h=canvas.height=Math.round(img.naturalHeight*scale);
   const ctx=canvas.getContext('2d');ctx.drawImage(img,0,0,w,h);
   const image=ctx.getImageData(0,0,w,h),px=image.data,stack=new Int32Array(w*h);
   let len=0;
   function add(i){
    const k=i*4;
    if(!px[k+3]||Math.min(px[k],px[k+1],px[k+2])<236)return;
    px[k+3]=0;stack[len++]=i
   }
   for(let x=0;x<w;x++){add(x);add((h-1)*w+x)}
   for(let y=0;y<h;y++){add(y*w);add(y*w+w-1)}
   while(len){
    const i=stack[--len],x=i%w;
    if(x)add(i-1);if(x+1<w)add(i+1);if(i>=w)add(i-w);if(i+w<w*h)add(i+w)
   }
   ctx.putImageData(image,0,0);canvas.setAttribute('role','img');canvas.setAttribute('aria-label',img.alt);
   img.after(canvas);img.hidden=true;img.parentNode.classList.add('fn-painted');
  }catch{ /* The original picture remains visible if pixel access is unavailable. */ }
 };
 watchFinaleImage(img,img.dataset.fallback,paint)
}
function renderMapLobby(c){c=journeyHero(c);

 const member=hasMemberAccess();
 const destination=(id,label,icon,art='',locked=false)=>'<button type="button" id="'+id+'" class="lobby-destination'+(locked&&!member?' member-locked':'')+'" '+(locked&&!member?'title="로그인 후 이용"':'')+'><span class="lobby-destination-art" aria-hidden="true">'+(art?'<img src="'+art+'" alt="">':icon)+'</span><b>'+label+'</b>'+(locked&&!member?'<span class="lobby-lock" aria-hidden="true">🔒</span>':'')+'</button>';
 return '<section class="lobby-world map-lobby" id="lobbyWorld" tabindex="0" aria-label="듀미 마을 · 방향키, WASD 또는 잔디밭 터치로 이동 · 스페이스바로 점프">'+
 '<div class="lobby-top"><button type="button" id="chooseCharacter" class="lobby-profile" aria-label="전직 안내 및 성장 기록"><span class="lobby-profile-portrait"><img src="'+jobSprites[c.stage]+'" alt=""></span><span class="lobby-profile-info"><b>'+c.name+'</b><small>Lv.'+c.level+' · '+c.pct+'</small><span>'+(c.stage<3?'Lv.'+[20,40,60][c.stage]+' 전직':'전직 완료')+'</span></span></button><div class="lobby-location"><img class="logo" src="forest-logo.webp" alt="듀미의 숲"><div class="lobby-location-name">듀미 마을</div></div><div class="lobby-crystal-slot"></div></div>'+
 '<img class="lobby-house" src="assets/house.png" alt="" aria-hidden="true">'+
 '<div class="lobby-patrol" id="lobbyPatrol"><span class="lobby-patrol-name">'+c.name+'</span><img id="lobbySprite" draggable="false" role="button" tabindex="0" aria-label="내 듀미 톡톡 · 1 BP 획득, 1% 확률로 10 BP" title="톡톡! +1 BP · 1% 확률로 +10 BP" src="'+src(c.stage,5,false,c.color)+'" alt="'+c.name+'"><i></i></div>'+
 '<nav class="lobby-destinations lobby-left" aria-label="성장 및 수집">'+destination('freeField','자유 필드','','assets/vector/light.svg',true)+destination('heroStatsOpen','스탯','',jobSprites[c.stage]||src(0,1))+destination('openGear','장비',DumiMarket.art(DumiMarket.gear[4]))+destination('openItems','아이템','','assets/drops/drop11.png')+destination('dialogCollection','전직 안내','',src(c.stage,1,false,c.color))+destination('dialogRecords','모험 기록실','▤')+'</nav>'+
 '<nav class="lobby-destinations lobby-right" aria-label="동반자 및 도움말">'+destination('lobbyGift','선물함','🎁','',true)+destination('dialogHelp','게임 방법','?')+destination('lobbyTutorial','튜토리얼','','assets/vector/xp.svg')+'</nav>'+
 '<div class="lobby-footer"><div class="lobby-adventure"><div class="map-switch"><span class="map-hint" aria-hidden="true">여기서 맵을 골라요!</span><button type="button" class="map-arrow" data-step="-1" aria-label="이전 맵"></button><button class="stage-picker secondary" id="chooseStage" title="던전 선택" aria-live="polite">'+villageMapCard(records.selectedStage)+'</button><button type="button" class="map-arrow" data-step="1" aria-label="다음 맵"></button></div><button class="primary" id="start">모험 시작</button></div></div></section>';
}
function villageMapCard(n){
 const banner=n>=6?bossArt(n):adventureBannerURLs[n];
 return '<img class="dock-art" alt="" src="'+banner+'"><b>'+mapConfig(n).name+' <small>'+mapLabel(n)+' · '+(difficultyName(records.selectedDifficulty))+'</small></b>';
}
function cycleVillageMap(step){
 if(mode!=='ready'||window.DumiSave?.isBusy())return;
 let n=records.selectedStage;
 for(let i=0;i<41;i++){
  n=(n+step+41)%41;
  if(!DumiRecords.stageAvailable(records,n))continue;
  records.selectedStage=n;
  DumiRecords.save(gameStorage,records);
  const card=$('chooseStage');
  card.innerHTML=villageMapCard(n);
  const profile=document.querySelector('.lobby-profile-info small');
  if(profile){const stats=initial();profile.textContent='Lv.'+stats.level+' · HP '+stats.hp}
  if(!matchMedia('(prefers-reduced-motion: reduce)').matches)card.animate([{transform:'translateX('+step*7+'px)',opacity:.65},{transform:'translateX(0)',opacity:1}],{duration:170});
  return;
 }
}
var mapHintSeen;
function mountLobby(c){c=journeyHero(c);forestGuide.mount();queueMicrotask(function afterLogin(){
 if(mode!=='ready'||!DumiRecords.journey(records).form)return;
 const modal=document.querySelector('dialog[open]');
 if(modal)modal.addEventListener('close',afterLogin,{once:true});else careerNotice()
});
 const portrait=document.querySelector('#accountProfile .account-avatar img')
 if(portrait)portrait.src=jobSprites[c.stage]
 const world=$('lobbyWorld');
 if(!world)return;
 refreshLobbyViewport();
 world.querySelectorAll('.map-arrow').forEach(b=>b.onclick=()=>cycleVillageMap(Number(b.dataset.step)));

 const card=$('chooseStage');
 const hint=world.querySelector('.map-hint');
 if(mapHintSeen)hint.remove();
 world.querySelector('.map-switch').addEventListener('click',()=>{mapHintSeen=true;hint.remove()},{once:true,capture:true});
 let origin=null,swiped=false;
 card.onpointerdown=e=>{swiped=false;origin=[e.clientX,e.clientY];card.setPointerCapture(e.pointerId)};
 card.onpointercancel=()=>origin=null;
 card.onpointerup=e=>{
  if(!origin)return;
  const dx=e.clientX-origin[0],dy=e.clientY-origin[1];origin=null;
  if(Math.abs(dx)>32&&Math.abs(dx)>Math.abs(dy)){swiped=true;cycleVillageMap(dx<0?1:-1)}
 };
 card.addEventListener('click',e=>{if(swiped&&e.detail)e.stopImmediatePropagation();swiped=false},true);
 mountVillage(world,Array.from({length:6},(_,i)=>src(c.stage,i,false,c.color)),()=>mode==='ready'&&!document.querySelector('#squadEditor[open]')&&!$('accountDialog').open&&!$('gameSettings')?.open&&!window.DumiSave?.isBusy(),{
  takeLevelUp:takeTownLevelUp,hasLevelUp:hasTownLevelUp,
  petReward(){
   const before=Number(records.bp)||0;
   if(before>=100000000)return 0;
   records.bp=Math.min(100000000,before+(Math.random()<.01?10:1));
   if(!DumiRecords.save(gameStorage,records)){records.bp=before;return 0}
   setText($('bpCount'),records.bp.toLocaleString('ko-KR'));
   return records.bp-before
  },
  wear:(base,a)=>Wardrobe.dress(base,a,c.stage,c.color),friends:[],
  image:(d,i)=>src(d.stage,i,false,d.color),
  mounts:[]
 });
}
function renderResultLayout(result,nav){
 const won=mode==='cleared',next=won&&result.next!=null;
 const rewards=(result.reward||'')+runLootSummary()+renderRareLoot();
 const advance=next?'<button id="resultNextStage" data-stage="'+result.next+'"><span>'+(state.demovePart&&state.demovePart<4?'다음 모험':state.hunting?'보스 도전':'다음 지역')+'</span><small>'+(state.demovePart&&state.demovePart<4?DumiDemove.name(state.mapStage,state.demovePart+1):mapConfig(result.next).name)+'</small></button>':'';
 return `<div class="result-scroll" tabindex="0" aria-label="전투 결과">${result.summary}
 ${rewards?'<section class="result-rewards">'+rewards+'</section>':''}${window.DumiSave?.guestTrialCard()||''}</div>
 <div class="fn-actions"><button id="mainMenu">마을로</button><button id="restart">다시 도전</button>${advance}</div>`
}
// Use the combat clock, so loading and pause do not spend a burst.
function feverSeconds(){
 if(mode!=='running'||elapsed<40||state.hp<=0)return 0;
 return Math.max(0,Math.ceil(10+5*DumiTalents.count("fever")-elapsed%40))
}
let feverBadge=null,feverLast=0;
function syncFever(){
 if(mode==='talent')return;
 const left=feverSeconds();
 if(left===feverLast)return;
 feverLast=left;
 if(!left){feverBadge?.remove();feverBadge=null;return}
 if(!feverBadge){
  feverBadge=document.createElement('div');feverBadge.className='fever-badge';
  feverBadge.innerHTML='<b>피버 타임!</b> 듐 2배 <strong></strong>';
  game.append(feverBadge);window.DumiAudio?.play(DumiTalents.active?'gift-fever':'level');if(DumiTalents.active&&!matchMedia('(prefers-reduced-motion: reduce)').matches)feverBadge.animate([{scale:1.35,opacity:.35},{scale:1,opacity:1}],{duration:320})
 }
 feverBadge.lastChild.textContent=left+'초'
}
function defeatCue(finish){
 if(mode==='defeat')return;
 mode='defeat';clearInput();battleCues.reset();syncFever();
 game.classList.remove('scene-paused','boss-active');
 $('overlay').classList.add('hidden');
 const panel=document.createElement('div');panel.className='defeat-cue';panel.setAttribute('role','alert');
 panel.innerHTML='<strong>실패!</strong><span>체력이 모두 소진됐어요.</span>';
 game.append(panel);
 setTimeout(()=>{panel.remove();if(mode==='defeat'){mode='settling';finish()}},1550)
}
function finishAdventure(){
 if(mode!=='running')return;
 mode='encounter-clear';clearInput();
 game.classList.remove('scene-paused','boss-active','encounter-final');
 window.DumiAudio?.setMode('cleared');
 setTimeout(()=>{if(mode==='encounter-clear')show('cleared')},DumiTalents.active?900:1450)
}
// Only scene changes animate; refreshing a record or switching a filter never moves the UI.
let sceneRevealAnimation;
function revealScene(){
 if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
 const panel=$('dialog');
 sceneRevealAnimation?.cancel();
 sceneRevealAnimation=panel?.animate?.([{opacity:0},{opacity:1}],{duration:230,easing:'ease-out'});
}
function show(name,fieldDefeat=false){
 if(mode==='running'&&name!=='running')window.DumiBag?.close()
 if(name==='ready'&&!runOpen&&!records.forestStarterSaved&&!window.DumiSave?.isBusy()&&!window.DumiSave?.isRestoring?.()){
  records.forestStarterSaved=true;
  if(!DumiRecords.save(gameStorage,records))delete records.forestStarterSaved;
 }
 if(mode==='defeat')return;
 if(name==='dead'&&mode==='dead')return;
 if(name!==mode&&['ready','stages','intro','raidIntro','cleared','dead','records','gift','progress','help'].includes(name))revealScene();
 if(name!=='running')dungeonChain(null,0,0);
 if(name!==mode)game.querySelectorAll('.float').forEach(el=>el.remove());
 if(name==='cleared')battleCues.reset();
 if(name==='ready'||name==='dead'){battleCues.reset();closeGrove()}
 if(name==='cleared'&&grove)game.classList.add('forest-finished');
if(mode==='encounter-clear'&&name!=='cleared'||mode==='raid-clear'&&abyssRun)return;if(abyssRun&&!['paused','crystal','crystalResult'].includes(name)){if(['ready','dead','cleared'].includes(name))finishNativeAbyss(name==='cleared','도전 종료');return;}if(['gift','progress'].includes(name)&&!hasMemberAccess())return;$('dialog').scrollTop=0;if(name==='ready'){atlasStage=null;resetRareField();resetWhale();resetRush()}clearForgeEffect();if(stopVictoryPresentation)stopVictoryPresentation(false);if(name!=='dead'&&name!=='cleared'&&resultBalanceHold)releaseResultBalance(resultBalanceHold.run);$('dialog').classList.remove('run-finale','run-won','run-lost','clear-presentation','clear-counting','clear-revealed','victory-panel','result-layout','equipment-forge','equipment-v143','crystal-batch-panel');$('dialog').classList.toggle('result-layout',name==='cleared'||name==='dead');
 if(name==='cleared'||name==='dead'){
  $('overlay').style.setProperty('--result-landscape','url("'+resultLandscape(state.mapStage)+'")')
 }else $('overlay').style.removeProperty('--result-landscape')
 enhanceToken++;if(name==='ready'){resetSpirit();slamActive=slamArmed=false;player.classList.remove('slamming');clearBoss();clearInput();resetScenePresentation();journey=false;journeyStarted=-Infinity;journeyPending=0;journeyFromCam=0;cam=0;x=.5;z=0;vy=0;elapsed=0;grounded=true;facing=dir=0;airJumpUsed=false;revived=novaUsed=pendingNova=false;visualStage=null;hurtUntil=immuneUntil=0;motionUntil=0;motion='';backJump=false;attackDirection=1;turnAt=0;attackAt=0;fxToken++;gradeToken++;bannerToken++;drops=[];enemies=[];shots=[];for(const id of ['drops','enemies','shots'])$(id).innerHTML='';for(const id of ['fieldLife','fieldCrystal','lifeNotice','crystalNotice','shipNotice','shipEvent','gradeBanner','fx','banner','nova'])$(id).hidden=true;game.querySelectorAll('.float,.dust,.boss-puff,.gem-loot-toast,.rare-loot-stack,.ultimate-fx,.item-pickup-fx,.wide-slam-fx,.raid-chain-pulse,.whale-summon-fx').forEach(e=>e.remove());player.classList.remove('damaged','levelup');resetPlatforms();$('platforms').style.transform='';state=initial();prevUI='';mode='ready';ui()}if(name==='dead'||name==='cleared')recordRun(name);mode=name;if(name==='ready')setMapPalette(null);resetScenePresentation();window.DumiAudio?.setMode(name);syncTouchLayout();updateBagUI();updateWhaleUI();clearInput();game.classList.toggle('lobby-scene',name==='ready'||name==='intro'||name==='raidIntro'||name==='stages');game.classList.toggle('map-lobby-context',name==='ready'||(!runOpen&&!['cleared','dead'].includes(name)));held.clear();target=null;player.classList.remove('moving');$('overlay').classList.remove('hidden');$('overlay').classList.toggle('splash',name==='ready');$('dialog').classList.toggle('records-panel',name==='records'||name==='stages'||name==='whale'||name==='gift'||name==='progress');$('dialog').classList.toggle('stage-panel',name==='stages');$('dialog').classList.toggle('brief-panel',name==='intro'||name==='raidIntro');$('dialog').classList.toggle('intro-panel',name==='intro'||name==='raidIntro');$('dialog').classList.toggle('whale-panel',name==='whale');$('dialog').classList.toggle('gift-panel',name==='gift');$('dialog').classList.toggle('progress-panel',name==='progress');if(name==='progress'){renderProgress();return}if(name==='gift'){renderGift();return}if(name==='stages'){renderStages();$('dialog').scrollTop=0;refreshLobbyViewport();return}$('dialog').classList.toggle('help-panel',name==='help');$('dialog').classList.toggle('intro-panel',name==='intro');$('dialog').classList.toggle('life-panel',name==='reviveOffer');if(name==='reviveOffer'){renderReviveOffer();return}if(name==='records'){renderRecords();return}if(name==='help'){renderHelp();return}if(name==='intro'){renderStageBrief();return}if(name==='raidIntro'){renderDuelRaidBrief();return}if(name==='paused'&&abyssRun?.kind==='duel'){duelPause();return}let i=stage(state.level),html,result;

 $('dialog').classList.remove('crystal-panel');
 if(name==='ready'){html=renderMapLobby(DumiCollection.byId(records.selected));}
 else if(name==='paused'&&state.fieldSession)html=freePause();
 else if(name==='paused')html='<header class="pause-heading"><img src="'+jobSprites[DumiRecords.journey(records).form]+'" alt=""><div><h1>모험 일시정지</h1><span>Lv.'+state.level+'　·　'+Math.floor(elapsed/60)+'분 '+Math.floor(elapsed%60)+'초　·　처치 '+state.kills+'마리</span></div></header><button class="primary" id="resume">계속하기</button><button class="secondary" id="restart">처음부터</button><button class="secondary" id="dialogSettings">게임 설정</button><button class="secondary" id="mainMenu">중도 종료</button>';
 else if(name==='cleared'){let sec=Math.max(1,Math.floor(elapsed));if(!state.hunting&&(!bestClear||sec<bestClear)){bestClear=sec;try{gameStorage.setItem('dumi-clear-best',bestClear)}catch{}}result=renderVictory(sec)}
 else result=renderVictory(Math.max(0,Math.floor(state.time||elapsed)),false);
 const nav='<button class="secondary dialog-records" id="dialogRecords">모험 기록실</button><button class="secondary dialog-records" id="dialogCollection">스탯</button><button class="secondary dialog-records" id="dialogHelp">게임 방법</button>';if(result){html=renderResultLayout(result,nav);if(name==='dead'&&!fieldDefeat)showFailureTitle();else if(name==='cleared'&&!state.impactLoot)window.DumiAudio?.play('adventure-win')}else if(name!=='ready')html+=nav;$('dialog').innerHTML=html;if(name==='ready')mountLobby(DumiCollection.byId(records.selected));$('dialog').querySelector('[data-guest-signup]')?.addEventListener('click',()=>window.DumiSave.openGuestGate(true));$('dialog').querySelector('[data-guest-login]')?.addEventListener('click',()=>window.DumiSave.openGuestGate());syncLobbyStart();if(window.DumiSave?.guestTrialUsed()&&$('restart'))$('restart').textContent=runOpen?'체험 종료 후 로그인':'로그인하고 다시 도전';if($('dialogRecords'))$('dialogRecords').onclick=()=>openRecords();if($('dialogCollection'))$('dialogCollection').onclick=()=>openRecords(result?'stats':'collection');if($('dialogHelp'))$('dialogHelp').onclick=openHelp;if($('openGear')&&$('openItems')){$('openGear').onclick=()=>window.DumiEquipment?.open();$('openItems').onclick=()=>DumiMarket.open(false)}if($('freeField'))$('freeField').onclick=()=>hasMemberAccess()?openFreeField():window.DumiSave?.openGuestGate();if($('lobbyTutorial'))$('lobbyTutorial').onclick=()=>openTutorial(true);if($('lobbyGift'))$('lobbyGift').onclick=()=>hasMemberAccess()?openGift():window.DumiSave?.openGuestGate();updateMemberLocks();if($('chooseCharacter'))$('chooseCharacter').onclick=()=>openRecords('collection');if($('heroStatsOpen'))$('heroStatsOpen').onclick=()=>openRecords('stats');if($('chooseStage'))$('chooseStage').onclick=()=>show('stages');if($('mainMenu'))$('mainMenu').onclick=()=>runOpen?askAdventureExit():returnMain(name==='cleared');if($('start'))$('start').onclick=()=>{if(window.DumiSave?.isRestoring?.()||window.DumiSave?.isBusy())return;if(!window.DumiSave?.isSignedIn()&&window.DumiSave?.guestTrialUsed())window.DumiSave.openGuestGate();else openStageBrief(records.selectedStage,'ready')};if($('restart'))$('restart').onclick=()=>reset(state.demovePart?DumiDemove.route(state.demovePart):state.hunting?'hunt':'boss');if($('resume'))$('resume').onclick=resume;if($('dialogSettings'))$('dialogSettings').onclick=()=>window.DumiAudio?.openSettings();
 if($('resultNextStage'))$('resultNextStage').onclick=()=>{
  const n=Number($('resultNextStage').dataset.stage),grade=state.difficulty;
  if(runOpen||window.DumiSave?.isBusy()||window.DumiSave?.guestTrialUsed()||!DumiRecords.stageAvailable(records,n))return;
  if(state.demovePart&&state.demovePart<4){const part=state.demovePart+1;returnMain(false);openRouteAtlas(n,grade,false,part);return}if(state.hunting){returnMain(false);briefDifficulty=grade;startAdventure(n);return}returnMain(false);openStageBrief(n,'ready',grade)
 };
 if($('resultBossBook'))$('resultBossBook').onclick=()=>{bossBookFilter='all';openRecords('bosses')};
 if(name==='cleared')DumiGuardians.bind($('dialog'));
 if(result&&state.journeyReward?.evolved)careerNotice();
 if(result){DumiHub.result($('dialog'),name==='cleared');const exit=$('resultNextStage');if(exit)for(const btn of $('dialog').querySelectorAll('.hunt-next button'))if(btn.textContent==='다음 던전')btn.closest('.hunt-next').remove()}
 if(name==='cleared'){
  const reward=ForestLessons.rewardFor(state),town=$('mainMenu')
  if(reward&&town){
   const hint=$('dialog').querySelector('.fn-text p')
   if(hint)hint.textContent='듀베리 의뢰 완료'
   town.dataset.quest='ready'
   town.innerHTML='<span>의뢰 보상</span><small>마을로</small>'
   town.setAttribute('aria-label','마을로 돌아가 듀베리에게 의뢰 보상 받기')
   town.onclick=()=>{if(town.isConnected&&!runOpen){ForestLessons.requestReward(reward);returnMain(false)}}
  }
 }
 if(result)presentVictory($('dialog'));
}
function syncLobbyStart(){const el=$('start');if(!el||mode!=='ready')return;const signed=window.DumiSave?.isSignedIn(),restoring=window.DumiSave?.isRestoring?.();el.disabled=!!restoring;el.textContent=restoring?'계정 확인 중…':!signed&&window.DumiSave?.guestTrialUsed()?'로그인하고 모험하기':'모험하기';}
document.addEventListener('dumi-auth-state',syncLobbyStart);
function guardAdventure(){
 try{if(!history.state?.forestGuard)history.pushState({...history.state,forestGuard:true},'',location.href)}catch(error){console.warn('Adventure history',error)}
}
function releaseAdventure(){
 if(history.state?.forestGuard)history.back()
}
function askAdventureExit(){
 if(!runOpen)return
 if(abyssRun?.kind==='duel'){if(mode==='running')show('paused');if(mode==='paused')duelPause(true);return}
 if(mode==='forest-run'){
  const dialog=document.querySelector('dialog[open].forest-session')
  if(dialog?.cancelEntry?.())return
  const field=dialog?.querySelector('iframe')?.contentWindow
  if(field?.leave){field.leave();return}
  return
 }
 if(document.getElementById('dumiExit'))return
 const wasRunning=mode==='running'
 if(wasRunning)show('paused')
 window.dumiAskExit(ok=>{if(!runOpen)return;if(ok)returnMain(false);else if(wasRunning&&mode==='paused')resume()})
}
window.addEventListener('popstate',()=>{
 if(!runOpen)return
 guardAdventure()
 askAdventureExit()
})
window.addEventListener('beforeunload',e=>{
 if(runOpen){e.preventDefault();e.returnValue=true}
})
function currentFieldStage(n){return Number.isInteger(n)&&n>=0&&n<=40&&(n<=20||Object.prototype.hasOwnProperty.call(newMaps,n))}
// Asset revisions may change without changing the side-view bridge contract.
const FOREST_BUILD='teatorChapter8',FOREST_PROTOCOL='sideview-v1';
const FOREST_COMPAT_BUILDS=new Set(['economySeason1','seasonalHUD2','allMapScale80','teatorPreview1','regionalArt1','sideview1','jumpDamage1','redHp1','forestReady2','forestBalance3','routes701','fullClear1','impact801','bossUltimate1','bossUltimate2','dugnes1','signatureArts1','machineGroundHD1','dugnesSceneryHD2','dugnesFXPerf3','winterPolish2','hiddenPractice1','hiddenEventV2','hiddenGroveDark1','hiddenRaidMotion2','seasonalLevelCue1','duelPartyDifficulty1','duelPolish2','duelDailySacred1','demoveChapter1','delmelveChapter2','terrariaChapter3','moharnChapter4','aureliaChapter5','tethernChapter6','dugnesChapter7',FOREST_BUILD]);
function compatibleForestFrame(child,route){return child.__dumiForestRoute===route&&(!state.demovePart||child.__dumiForestPart===state.demovePart&&(route<6||route<11&&child.__dumiForestRevision==='delmelveChapter2'||route<16&&child.__dumiForestRevision==='terrariaChapter3'||route<21&&child.__dumiForestRevision==='moharnChapter4'||route<26&&child.__dumiForestRevision==='aureliaChapter5'||route<31&&child.__dumiForestRevision==='tethernChapter6'||route<36&&child.__dumiForestRevision==='dugnesChapter7'||child.__dumiForestRevision===FOREST_BUILD))&&(child.__dumiForestProtocol===FOREST_PROTOCOL||FOREST_COMPAT_BUILDS.has(child.__dumiForestBuild))}
function awardSanctuary(a,clear,score){
 const difficulty=duelRaidGrade(a.difficulty),g=DUEL_RAID_GRADES[difficulty]
 const source=DumiRecords.journey(records),copy={...records,fieldBag:{...records.fieldBag},fieldSeen:{...records.fieldSeen},hiddenChallenges:JSON.parse(JSON.stringify(records.hiddenChallenges||{}))}
 const progress=Math.min(1,Math.max(0,(a.kills||0)/30)*.4+Math.max(0,Math.min(1,(a.bossDamage||0)/468000))*.6)
 const raidBP=DumiRecords.raidBP(difficulty,clear,a.kills,(a.bossDamage||0)/468000)
 a.rewardBP=DumiRecords.creditBP(copy,raidBP);a.rareRewards=[];a.rewardItems=[]
 const refStage=Math.round((source.level-1)*40/59),xp=Math.floor(DumiRecords.clearXP(records,refStage,difficulty)*g.xp*(clear?1:progress*.35))
 a.rewardXP=Math.min(Math.max(0,xp),59*DumiRecords.stepXP-source.total);copy.journeyXP=source.total+a.rewardXP
 if(clear){
  const grant=(id,label)=>{if((copy.fieldBag[id]||0)>=999999)return;DumiRecords.addItem(copy,id,1);a.rareRewards.push(label);a.rewardItems.push({id,label})}
  if(g.ore&&Math.random()<g.ore)grant('duel-guardian-ore','듀엘 수호의 원석 ×1')
  if(g.spirit&&Math.random()<g.spirit)grant('duel-guardian-spiritstone','듀엘 수호의 정령석 ×1')
  if(g.gem&&Math.random()<g.gem){const n=g.gems[Math.floor(Math.random()*g.gems.length)];grant('rareGem'+n,(window.DumiTreasure?.names?.[n]||'희귀 보석')+' ×1')}
  if(g.ticket&&Math.random()<g.ticket)grant('duel-guardian-ticket','듀엘의 수호자 입장권 ×1')
 }
 window.DumiChallenge?.finishRecord?.(copy,'duel',score,clear,{bp:a.rewardBP,shards:0,tickets:0},Date.now(),difficulty)
 if(!DumiRecords.save(gameStorage,copy)){a.rewardBP=0;a.rewardXP=0;a.rareRewards=[];a.rewardItems=[];a.saveFailed=true;return false}
 a.balance=copy.bp;a.beforeLevel=source.level;a.afterLevel=DumiRecords.journey(copy).level;a.tickets=DumiRecords.duelRaidStatus(copy).tickets;
 Object.assign(records,copy);$('bpCount').textContent=records.bp.toLocaleString('ko-KR');return true
}
function launchSanctuary(preview){
 clearBoss();clearInput();resetSpirit();resetRareField(true);
 state={...initial(),mapStage:0,difficulty:duelRaidGrade(window.DumiRaidSelectedDifficulty),hunting:true,hiddenPractice:true};
 runOpen=true;guardAdventure();
 launchForest('duel',preview);
}
function launchForest(practiceKind='',preview=false){
 const sanctuary=practiceKind==='duel';

 const practice=sanctuary||practiceKind==='elder'||practiceKind==='winter';
 lastRelicReward=null;state.treasures={};state.impactLoot={};state.pickedItems={};if(!state.fieldSession)state.pendingForest={items:{},scrolls:{}};
 const touchFrame=touchDevice||matchMedia('(any-pointer:coarse)').matches||/iPhone|iPad|iPod/i.test(navigator.userAgent)||navigator.maxTouchPoints>1;
 const dlg=document.createElement('dialog');let frame=document.createElement('iframe')
 dlg.style.cssText='position:fixed;inset:0;margin:auto;padding:0;border:none;width:100vw;height:100dvh;max-width:none;max-height:none;background:#000;z-index:2147483000;overflow:hidden;box-sizing:border-box'
 frame.style.cssText='display:block;width:100%;height:100%;border:0'
 const free=!!state.fieldSession
 const visitRoll=free?1:Math.random(),visitLevel=DumiRecords.journey(records).level
 const visitKind=practice?practiceKind:visitRoll<.1?'elder':visitRoll<.2&&Date.now()<Date.parse('2027-01-31T00:00:00+09:00')?'winter':''
 let visitPaid=false
 if(free)frame.fieldKill=(gold,time)=>{
  if(done||!runOpen||mode!=='forest-run'||!state.fieldSession)return
  elapsed=time
  const f=state.fieldSession
  if(!freeReward({golden:gold}))return
  const slot=f.respawns.pop(),bp=f.pending;f.pending=0
  return {bp,slot,crystals:f.crystals}
 }
 const clearBP=DumiRecords.bossPayout(state.mapStage<6?DumiRecords.forestBP(state.mapStage):DumiRecords.bossBP(state.mapStage),state.difficulty)
 const forestId=state.mapStage;frame.title=[9,10,15].includes(forestId)||forestId===14||forestId===13||forestId===11||forestId===12||forestId>=16&&forestId<=20?mapConfig(forestId).name:newMaps[forestId]?newMaps[forestId].name:forestId===5?'달빛의 숲':forestId===8?'불꽃의 협곡':forestId===7?'물빛 심해':forestId===6?'서리의 설산':forestId===4?'노을의 숲':forestId===3?'황금빛 숲':forestId===2?'이슬의 숲':forestId===1?'성장의 숲':'초보자의 숲'
 const combat=forestCombatStats(state,free);
 if(!free&&!practice){state.forestXP=DumiRecords.routeXP(DumiRecords.beginForestXP(records,forestId,state.difficulty),state.demovePart)}
 const rewardXP=state.forestXP?.clear??state.forestXP?.full??0,rewardXPRoom=59*DumiRecords.stepXP-DumiRecords.journey(records).total;
 const fieldURL='v2/index.html?raid10=1&seaMotion=1&steamMotion=1&clockMotion=1&lavaMotion=1&mossMotion=1&skyMotion=1&scrapMotion=1&summonLink=2&eventSink=1&legend150=1&elderClear=2&resultCopy=2&equipmentPilot=1&ticketArt=1&questClick=1&partySkills=2&finale=13&commonArena=7&forest='+FOREST_BUILD+'&forge=802&gem=4&lootNotice=805&balance=814&groveFight=winterBossLoot2&duelName=1&teatorArt=2&monsterNames=1&autoHunt=4&motion=5&encounter=6&growth=7&itemBag=1&'+new URLSearchParams({stage:forestId,part:state.demovePart||0,hunt:state.hunting?1:0,free:free?1:0,mapName:state.demovePart?DumiDemove.code(forestId,state.demovePart)+' '+DumiDemove.name(forestId,state.demovePart):forestId>=6?mapConfig(forestId).name:['초보자의 숲','성장의 숲','이슬의 숲','황금빛 숲','노을의 숲','달빛의 숲'][forestId],bossHP:forestFinalHP(forestId,state.difficulty,forestId>=6?(newMaps[forestId]||DumiExpansion.byStage(forestId)).hp:undefined),lv:DumiRecords.journey(records).level,exp:parseFloat(DumiRecords.journey(records).pct)||0,run:state.difficulty,hp:state.hp,mp:state.maxMp,atk:combat.atk,bookAtk:combat.bookAtk,clearBP,rewardXP,rewardXPRoom,ultimate:JSON.stringify(DumiGuardians.ultimate(DumiGuardians.current(records))),def:combat.def})
 mode='forest-run'
 window.DumiAudio?.setChallenge('');window.DumiAudio?.setMap(forestId);window.DumiAudio?.setMode('running');if(sanctuary)window.DumiAudio?.setEncounter?.('duel')
 let done=false,loadTimer,loaded=false,fieldReady=false,attempt=0,fieldPoll,mismatchPending=false;
 dlg.classList.add('forest-session');
 dlg.cancelEntry=()=>{if(fieldReady||done)return false;settle(false);return true};
 const cover=document.createElement('div');cover.className='forest-entry-cover';
 cover.innerHTML='<div><span class="entry-orb" aria-hidden="true"></span><strong role="status"></strong><div class="entry-actions"><button type="button" data-retry>다시 시도</button><button type="button" data-leave>마을로 돌아가기</button></div></div>';
 const retryButton=cover.querySelector('[data-retry]');
 retryButton.onclick=()=>{if(!retryButton.disabled&&!retryButton.hidden)loadFrame(true)};
 cover.querySelector('[data-leave]').onclick=()=>{if(!fieldReady)settle(false)};
 function showEntry(message,failed=false){
  if(done)return;
  cover.getAnimations?.().forEach(a=>a.cancel());cover.hidden=false;
  cover.querySelector('strong').textContent=message;
  cover.querySelector('.entry-orb').hidden=failed;
  retryButton.hidden=retryButton.disabled=!failed;
  if(failed)retryButton.focus({preventScroll:true});
 }
 function clearLoadWatch(){clearTimeout(loadTimer);clearInterval(fieldPoll)}
 function failedEntry(message){
  if(done||fieldReady||!frame.isConnected)return;
  clearLoadWatch();
  // A timed-out frame must not start playing behind the recovery screen.
  frame.remove();
  showEntry(message,true);
 }
 function loadFrame(retry=false){
  if(done||fieldReady)return;
  clearLoadWatch();loaded=false;mismatchPending=false;attempt++;
  if(retry){
   const old=frame;frame=document.createElement('iframe');frame.title=old.title;frame.style.cssText=old.style.cssText;
   if(free)frame.fieldKill=old.fieldKill;old.remove();
  }
  const current=frame;
  current.forestProgress=()=>DumiRecords.journey(records);
  if(!free&&!practice)current.forestLevelStats=()=>{
   if(current!==frame||done||!fieldReady||!runOpen||mode!=='forest-run')return null;
   const fresh=initial();
   fresh.difficulty=state.difficulty;
   return forestCombatStats(fresh);
  };
  current.loading='eager';
  current.forestBridge=(message,source,origin)=>receive({data:message,source,origin});
   if(sanctuary){
    current.raidCenter=window.DumiRaidCenter;current.title='듀엘의 성역';current.raidPreview=preview;current.raidReward=DUEL_RAID_GRADES[duelRaidGrade(state.difficulty)];
    current.finishSanctuary=(kills,ratio)=>{
     if(preview||visitPaid||current!==frame||done||!fieldReady||!runOpen||mode!=='forest-run'||!Number.isFinite(ratio)||!Number.isInteger(kills)||kills<0||kills>30||ratio<0||ratio>1||(kills<30&&ratio>0))return;
     visitPaid=true;
     const a={kills,bossDamage:Math.floor(468000*ratio),difficulty:duelRaidGrade(state.difficulty)};
     awardSanctuary(a,kills===30&&ratio===1,a.bossDamage+10*kills);
     return a;
    };
   }
   current.visitKind=visitKind;current.visitPractice=practice;current.visitLevel=visitLevel
   if(visitKind)current.visitGift=()=>{
    if(practice||visitPaid||current!==frame||done||!fieldReady||!runOpen||mode!=='forest-run'||visitKind==='winter'&&Date.now()>=Date.parse('2027-01-31T00:00:00+09:00'))return 0
    const copy={...records,fieldBag:{...records.fieldBag},fieldSeen:{...records.fieldSeen}};
    const bp=DumiRecords.creditBP(copy,DumiRecords.eventBP(visitLevel));
    const gear=window.DumiEquipment?.forStage(forestId),stone=gear&&(gear.slot==='weapon'||gear.slot==='attack'?'atk1':'def1');
    let items=[];
    if(visitKind==='elder'&&state.difficulty!=='easy'&&stone){
     const n=Math.min(999999-(copy.fieldBag[stone]||0),2);if(n>0){DumiRecords.addItem(copy,stone,n);items=[{id:stone,...DumiEquipment.itemInfo(stone),n}]}
    }
    if(!DumiRecords.save(gameStorage,copy))return 0;
    Object.assign(records,copy);visitPaid=true;current.visitRewardItems=items;current.visitRewardReceipt={bp,items};
    $('bpCount').textContent=records.bp.toLocaleString('ko-KR');
    return bp
   }
   // Plan winter rewards once, then award atomically after the field pickup animation.
    if(visitKind==='winter'){
     let giftPlan=null,giftReceipt=null;
     current.winterGift=(claim=false)=>{
      if(current!==frame||done||!fieldReady||!runOpen||mode!=='forest-run')return null;
      if(!giftPlan){
       if(claim||Date.now()>=Date.parse('2027-01-31T00:00:00+09:00'))return null;
       const amount=DumiRecords.eventBP(visitLevel),total=practice?amount:Math.min(amount,Math.max(0,100000000-(Number(records.bp)||0)));
       const count=20+Math.floor(Math.random()*11),base=Math.floor(total/count),extra=total%count;
       const common=[5,6,13];for(let i=common.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[common[i],common[j]]=[common[j],common[i]]}
       const gem=state.difficulty!=='easy'&&Math.random()<.05?(Math.random()<.7?1:2+Math.floor(Math.random()*4)):null;
       giftPlan={bp:total,coins:Array.from({length:count},(_,i)=>base+(i<extra?1:0)).filter(x=>x>0),common:common.slice(0,2+Math.floor(Math.random()*2)),gem,gemName:gem?window.DumiTreasure?.names?.[gem]||'희귀 보석':''};
      }
      if(!claim)return giftPlan;
      if(giftReceipt)return giftReceipt;
      if(practice)return giftReceipt={bp:0,gem:null,practice:true};
      if(visitPaid)return null;
      const copy={...records,fieldBag:{...records.fieldBag},fieldSeen:{...records.fieldSeen}};
      const before=Number(copy.bp)||0;copy.bp=Math.min(100000000,before+giftPlan.bp);
      const id=giftPlan.gem?'rareGem'+giftPlan.gem:null;
      const gem=id&&(copy.fieldBag[id]||0)<999999?giftPlan.gem:null;
      if(gem)DumiRecords.addItem(copy,id,1);
      if(!DumiRecords.save(gameStorage,copy))return null;
      Object.assign(records,copy);visitPaid=true;
      $('bpCount').textContent=records.bp.toLocaleString('ko-KR');
      return giftReceipt={bp:copy.bp-before,gem,gemName:gem?giftPlan.gemName:''};
     };
    }
    if(!free&&!practice)current.forestKillXP=kills=>{
    if(current!==frame||done||!fieldReady||!runOpen||mode!=='forest-run')return 0;
    return DumiRecords.forestKillXP(records,state.forestXP,kills,gameStorage);
   };
  current.onerror=()=>{if(current===frame)failedEntry('전투 화면 연결이 끊겼어요.')};
  // Safari can suspend a blank iframe attached to a modal. Set a real URL before insertion.
  showEntry('모험을 준비하고 있어요…');
  current.onload=()=>{if(current===frame)pollField()};
  // A unique request on every launch prevents stale HTML between deployments.
  current.src=fieldURL+'&attempt='+attempt+'&launch='+Date.now();
  dlg.insertBefore(current,cover);
  function pollField(){
   if(done||current!==frame||fieldReady)return;
   try{
    const child=current.contentWindow;
    if(child?.location.origin!==location.origin)return;
    const phase=child.__dumiForestStage;
    if(phase==='forest-shell'||phase==='forest-boot'||phase==='forest-ready'||phase==='forest-load-error')receive({data:phase,source:child,origin:location.origin});
   }catch{}
  }
  fieldPoll=setInterval(pollField,250);
  loadTimer=setTimeout(()=>{
   if(done||fieldReady)return;
   if(!loaded&&attempt===1){loadFrame(true);return}
   failedEntry('전투 화면을 불러오지 못했어요. 다시 시도해 주세요.');
  },10000);
 }
 function markLoaded(ready=false){
  if(done||fieldReady)return;
  const wasLoaded=loaded;loaded=true;if(!wasLoaded&&!cover.hidden&&!matchMedia('(prefers-reduced-motion: reduce)').matches&&cover.animate){const fade=cover.animate([{opacity:1},{opacity:0}],{duration:220,easing:'ease-out',fill:'forwards'});fade.onfinish=()=>{cover.hidden=true;fade.cancel()}}else if(!wasLoaded)cover.hidden=true;
  if(ready){clearLoadWatch();fieldReady=true;if(!touchFrame){try{frame.focus({preventScroll:true})}catch{}}return}
  if(!wasLoaded){clearTimeout(loadTimer);loadTimer=setTimeout(()=>failedEntry('전투 준비 시간이 길어지고 있어요. 다시 시도해 주세요.'),28000)}
 }
 function settle(end){
  if(done||(end&&!fieldReady))return
  let r;if(fieldReady)try{r=frame.contentWindow?.forestResult?.()}catch{}
  if(end&&!practice&&(!r||(!r.won&&r.hp>0)))return
  done=true;clearLoadWatch();game.classList.remove('forest-battle-active');window.removeEventListener('message',receive)
  window.DumiBag?.close();clearInput()
  if(end&&!practice&&!free&&r)beginResultBalance(state);
  const lost=end&&!practice&&!free&&!r.won&&typeof frame.contentWindow.showAdventureClear==='function'
  const dismissNow=()=>{if(touchFrame){frame.blur?.();dlg.removeAttribute('open')}else dlg.close();dlg.remove();refreshLobbyViewport()}
  const dismiss=()=>{
   if(matchMedia('(prefers-reduced-motion: reduce)').matches||!dlg.isConnected){dismissNow();return}
   dlg.oncancel=e=>e.preventDefault();frame.inert=true;
   const veil=document.createElement('div');veil.className='forest-exit-veil';veil.setAttribute('aria-hidden','true');dlg.append(veil);
   const fadeOut=veil.animate?.([{opacity:0},{opacity:1}],{duration:160,easing:'ease-in',fill:'forwards'});
   let swapped=false;
   const swap=()=>{
    if(swapped)return;swapped=true;
    document.body.append(veil);veil.style.opacity='1';fadeOut?.cancel();dismissNow();
    const fadeIn=veil.animate?.([{opacity:1},{opacity:0}],{duration:240,easing:'ease-out',fill:'forwards'});
    if(fadeIn)fadeIn.onfinish=()=>veil.remove();
    setTimeout(()=>veil.remove(),300);
   };
   if(fadeOut)fadeOut.onfinish=swap;
   setTimeout(swap,190);
  }
  if(lost){
   // Keep the paused last frame above the result while saving the run immediately.
   dlg.oncancel=e=>e.preventDefault()
   frame.inert=true
   setTimeout(dismiss,matchMedia('(prefers-reduced-motion: reduce)').matches?1250:2100)
   frame.contentWindow.showAdventureClear(true)
   setTimeout(()=>{if(dlg.open)window.DumiAudio?.play('lose')},420)
  }else dismiss()
  // Leaving during setup never counts as an attempt or grants any loot.
  if(!fieldReady||practice){runOpen=false;state=initial();queueMicrotask(()=>{if(!runOpen)releaseAdventure()});show('ready');return}
  if(free){recordRun('abandoned');show('ready');return}
  if(r){if(Number.isSafeInteger(r.bp)&&r.bp>=0&&r.bp<=r.kills*DumiRecords.enemyBPRange(forestId,8,state.difficulty)[1]+clearBP)state.forestLootBP=r.bp;state.time=elapsed=r.time;state.kills=r.kills;state.count=r.count;state.hp=r.hp}
  if(r)window.DumiImpact.settle(records,state,r.impactLoot||{});
  if(r&&window.DumiEquipment?.forStage(forestId)&&r.gearLoot&&typeof r.gearLoot==='object')state.gearLootResult=r.gearLoot;
  if(!end){recordRun('abandoned');show('stages');return}
  if(!r.won){show('dead',lost);return}
  if(state.hunting){show('cleared');return}
  if(newMaps[forestId]){records.forestWins={...records.forestWins,[forestId]:(Number(records.forestWins?.[forestId])||0)+1};show("cleared");return}
  if((forestId>=6&&forestId<=20)){awardStageBoss({stageConfig:DumiExpansion.byStage(forestId)},"forest",false);show("cleared");return}
  records.forestWins={...records.forestWins,[forestId]:(Number(records.forestWins?.[forestId])||0)+1}
  
  grantBossBP(false,DumiRecords.forestBP(forestId))
  show('cleared')
 }
 function receive(e){
  if(done||!frame.isConnected||e.source!==frame.contentWindow||e.origin!==location.origin)return
  // Only compatible side-view clients may join this exact selected dungeon.
  if(['forest-shell','forest-boot','forest-ready','forest-load-error'].includes(e.data)){
   let compatible=false;try{compatible=compatibleForestFrame(e.source,forestId)}catch{}
   if(!compatible){
    if(done||fieldReady||mismatchPending)return;
    if(attempt===1){
     mismatchPending=true;clearLoadWatch();showEntry('전투 화면을 새로 연결하고 있어요…');
     const current=frame;setTimeout(()=>{if(!done&&!fieldReady&&frame===current)loadFrame(true)},0);
    }else failedEntry('전투 화면 연결을 확인하지 못했어요. 다시 시도해 주세요.');
    return
   }
  }
  if(e.data==='forest-shell'||e.data==='forest-boot')markLoaded();
  if(e.data==='forest-load-error')failedEntry('전투 화면을 불러오지 못했어요. 연결을 확인하고 다시 시도해 주세요.');
  if(e.data==='forest-ready')markLoaded(true);
  if(e.data==='forest-retry')loadFrame(true);
  if(e.data==='forest-end')settle(true)
  if(e.data==='forest-preview-close')settle(false)
 }
 window.addEventListener('message',receive)
 dlg.oncancel=e=>{e.preventDefault();askAdventureExit()}
 // Keep the embedded battle outside Safari's modal top layer on touch devices.
 dlg.append(cover);document.body.append(dlg);game.classList.add('forest-battle-active');
 loadFrame();
 if(touchFrame){dlg.setAttribute('open','');dlg.setAttribute('aria-label','모험 전투 화면')}
 else dlg.showModal()
}
function reset(source){if(records.selectedStage<41&&source!=='free'&&!DumiDemove.part(source))source=DumiDemove.route(source==='hunt'?1:DumiDemove.next(records,records.selectedStage));if(mode==="forest-run")return;const free=source==='free';if(abyssRun){finishNativeAbyss(false,'중도 종료');return}if(!free&&(!currentFieldStage(records.selectedStage)||!DumiRecords.stageAvailable(records,records.selectedStage))){records.selectedStage=DumiRecords.normalizeStageSelection(records,records.selectedStage);atlasStage=null;show('stages');return}if(!free&&bossRouteLocked(records,records.selectedStage,DumiDemove.part(source)?source:source==='hunt'?'hunt':'boss')){openRouteAtlas(records.selectedStage);return}if(window.DumiSave?.isBusy())return;if(window.DumiSave?.guestTrialUsed()){if(runOpen){recordRun('abandoned');show('ready')}window.DumiSave.openGuestGate();return}if(window.DumiSave?.beginGuestTrial&&!window.DumiSave.beginGuestTrial())return;resetWhale();resetRush();resetTrait();resetSpirit();slamActive=slamArmed=false;player.classList.remove('slamming');clearInput();if(runOpen)recordRun('abandoned');DumiProgress.normalize(records);runOpen=true;guardAdventure();lastRescue=null;clearBoss();bossPlan=rareEventsAllowed(records.selectedStage)?DumiCollection.bossPlan(Math.random,records.lastHiddenBoss):null;resetRareField(true);crystalAt=null;crystalX=null;lifeAt=DumiCollection.lifePlan();lifeX=null;lifeNoticeUntil=0;$('lifeNoticeTitle').textContent='희귀한 생명구슬이 나타났다!';$('lifeNoticeText').textContent='듀미의 생명구슬을 찾아보세요.';$('fieldLife').hidden=true;$('lifeNotice').hidden=true;$('fieldCrystal').hidden=true;$('gradeBanner').hidden=true;gradeToken++;fxToken++;visualStage=null;hurtUntil=0;immuneUntil=0;$('fx').hidden=true;player.classList.remove('damaged','levelup');$('drops').innerHTML='';$('enemies').innerHTML='';game.querySelectorAll('.float,.dust,.boss-puff,.gem-loot-toast,.rare-loot-stack,.ultimate-fx,.item-pickup-fx,.wide-slam-fx,.raid-chain-pulse,.whale-summon-fx').forEach(e=>e.remove());drops=[];enemies=[];shots=[];$('shots').innerHTML='';journey=false;journeyStarted=-Infinity;journeyPending=0;journeyFromCam=0;journeySpawnMark=0;cam=0;attackAt=0;motionUntil=0;motion='';bannerToken++;$('banner').hidden=true;state=free?freeFieldState():initial();state.demovePart=DumiDemove.part(source);state.hunting=source==='hunt'||(state.demovePart>0&&state.demovePart<4);
 if(free){bossPlan=lifeAt=null;prevUI=''}
 else{DumiRecords.discover(records,state.level,stage(state.level));DumiRecords.save(gameStorage,records)}
 x=.5;z=0;vy=0;grounded=true;airJumpUsed=false;crystalNoticeUntil=0;shipNoticeUntil=0;$('crystalNotice').hidden=true;$('shipNotice').hidden=true;revived=false;novaUsed=false;pendingNova=false;shipAt=rareEventsAllowed(state.mapStage)?DumiCollection.shipPlan():null;shipStart=null;shipDropped=0;$('shipEvent').hidden=true;$('nova').hidden=true;resetPlatforms();$('platforms').style.transform='';dir=0;facing=0;turnAt=0;attackDirection=1;backJump=false;spawn=.25;enemySpawn=3;elapsed=0;target=null;held.clear();closeGrove();launchForest();return}
function resume(fresh=false){$('duelPauseDialog')?.remove();$('dialog').classList.remove('duel-pause-panel');if(fresh)setMapPalette(abyssRun?.kind||(abyssRun?'abyss':state.mapStage));if(DumiMotion.protectedMode(mode))return;const starting=fresh===true;clearInput();for(const key of physicalGameKeys)blockedGameKeys.add(key);mode='running';window.DumiAudio?.setMap(state.mapStage);window.DumiAudio?.setMode('running');window.DumiAudio?.setBoss(battleCues.active()||!!boss);if(abyssRun)window.DumiAudio?.setChallenge(abyssRun.kind?(boss?.id==='machine'?'machine-final':abyssRun.kind+((boss||abyssRun.machineTransitionUntil)?'-boss':'')):(abyssRun.phase===2?'abyss-boss':'abyss'));syncTouchLayout();game.classList.remove('lobby-scene','map-lobby-context','scene-paused','scene-entering');if(!game.querySelector('.scene-veil')){const veil=document.createElement('div');veil.className='scene-veil';veil.setAttribute('aria-hidden','true');game.append(veil)}renderSceneFirstFrame();const now=performance.now(),duration=DumiMotion.launchDuration(starting,window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);inputReadyAt=sceneReadyAt=now+duration;if(starting){void game.offsetWidth;game.classList.add('scene-entering')}$('overlay').classList.add('hidden');$('overlay').classList.remove('splash');last=now;held.clear();target=null}
function faceFront(){if(mode==='running'&&!playerStunned()){backJump=false;dir=0;target=null;held.clear()}}
function downPress(now=performance.now(),windowMs=380){if(grove)return grove.verticalTap(1);if(!sceneInputReady()||playerStunned()||boss?.stompPush)return;faceFront();const doubleTap=now-lastDownAt<=windowMs;lastDownAt=doubleTap?-Infinity:now;if(doubleTap)castDown()}
function castDown(){if(grove)return grove.quake();if(mode!=='running'||playerStunned()||boss?.stompPush)return;faceFront();mobileDoubleAt=null;lastDownAt=-Infinity;if(!grounded){if(slamArmed&&!slamActive&&z>.025){slamActive=true;airJumpUsed=true;vy=-1.9;motionUntil=0;player.classList.add('slamming');popup('급강하!','#fff0a1');ui()}return}if(z<=0)return;const platform=standingPlatform(x,z,player.offsetWidth/Math.max(1,game.clientWidth)*.25);if(!platform)return;slamArmed=false;z=platform.z-.008;vy=-.22;grounded=false;airJumpUsed=false;backJump=false;motionUntil=0;player.classList.add('airborne');ui()}
let autoHealEnabled=false,autoAttackEnabled=false;
try{autoHealEnabled=localStorage.getItem('dumi-auto-heal')==='1';autoAttackEnabled=false}catch{}
let healAt=0,spiritUntil=0,spiritCooldown=0,doorIntentUntil=-Infinity,ultimateAt=0;const ULTIMATE_COOLDOWN=20,ULTIMATE_DAMAGE=50,ULTIMATE_TARGET_LIMIT=12;
function spiritActive(){return elapsed<spiritUntil}
function spirit(){if(abyssRun&&!abyssRun.kind||playerStunned())return false;if(mode!=='running'||state.hp<=0||elapsed<spiritCooldown||!DumiStats.spend(30))return false;spiritUntil=elapsed+5;spiritCooldown=elapsed+24;immuneUntil=Math.max(immuneUntil,spiritUntil);popup('듐의 보호막! 5초 무적','#eaffad');ui();return true}
function canUseHeal(){return mode==='running'&&!playerStunned()&&state.hp>0&&elapsed>=healAt&&state.hp<stateHpCap(state)}
function tickAutoHeal(){if(autoHealEnabled&&state.hp<=Math.max(50,stateHpCap(state)*.5)&&canUseHeal())return castHeal(true);return false}
function tickAutoAttack(){return false}
function updateAutoAttackUI(){const auto=$('autoAttackToggle');if(auto){
 const f=state.fieldSession;
 setText(auto.querySelector('span'),f?'자동 사냥':'자동 전투');
 auto.setAttribute('aria-label',f?'자동 사냥 · 이동과 공격':'자동 전투 · 듐과 땅울림');
 if(f){auto.setAttribute('aria-pressed',String(f.auto));setText(auto.querySelector('b'),f.auto?'ON':'OFF');auto.title='가까운 적을 찾아 이동하고 공격합니다';return}
 auto.setAttribute('aria-pressed',String(autoAttackEnabled));setText(auto.querySelector('b'),autoAttackEnabled?'ON':'OFF');auto.title='듐 자동 발사 · 지상에서 주변 적 2마리 이상이면 땅울림'}}
function castHeal(automatic=false){if(!canUseHeal()||!DumiStats.spend(20,automatic===true))return false;const gain=abyssRun?Math.min(40,stateHpCap(state)-state.hp):healHP(state,40);if(abyssRun)state.hp+=gain;healAt=elapsed+6;playFx('heal',stage(state.level),stage(state.level));popup((automatic===true?'자동 회복! HP +':'회복! HP +')+gain,'#d2ff9b');ui();return true} function updateHealUI(){const wait=Math.max(0,Math.ceil(healAt-elapsed));$('healSkill').disabled=!canUseHeal();setText($('healLabel'),wait?'재사용 '+wait+'초':'체력 회복 +40');const auto=$('autoHealToggle');if(auto){auto.setAttribute('aria-pressed',String(autoHealEnabled));setText(auto.querySelector('b'),autoHealEnabled?'ON':'OFF');auto.title='HP 50 이하 또는 최대 체력의 절반 이하에서 자동으로 E 회복 · '+(wait?'재사용 '+wait+'초':'회복 준비')}} function resetSpirit(){healAt=0;spiritUntil=spiritCooldown=ultimateAt=0;doorIntentUntil=-Infinity;player.classList.remove('spirit-active')}
function houseNear(){return mode==='running'&&runOpen&&state.hp>0&&state.mapStage<6&&journey&&state.level>=CLEAR_LEVEL&&Math.abs(x-RETURN_CRYSTAL)<Math.max(.045,(player.offsetWidth+$('returnCrystal').offsetWidth)*.40/Math.max(1,game.clientWidth))}
function houseReady(){return houseNear()&&z<.065}
function enterHouse(){if(!houseReady())return false;clearInput();$('doorHint').hidden=true;finishAdventure();return true}
function jump(back=false){if(grove)return grove.jump();if(!sceneInputReady()||playerStunned()||boss?.stompPush)return;if(houseReady()){enterHouse();return}if(slamActive||rushMove)return;lastDownAt=-Infinity;const second=!grounded&&(abyssRun||stage(state.level)>=2)&&!airJumpUsed;if(!grounded&&!second)return;window.DumiAudio?.play('jump');if(back){dir=4;backJump=true}if(second){airJumpUsed=true;vy=.98*(activeTrait()==='cyan'?1.05:1);groundBurst('double-jump',ground-z);popup('2단 점프!','#d8ffc7')}else{airJumpUsed=false;vy=1.04*(activeTrait()==='cyan'?1.05:1);groundBurst('jump',ground-z)}slamArmed=true;grounded=false;z+=.003;motion='squash';motionUntil=elapsed+.09;player.classList.add('airborne')}
// One touch performs the normal jump followed by the existing second jump.
function canDoubleJump(){return !!abyssRun||(!!grove&&state.mapStage===9)||stage(state.level)>=2}
function castMobileDoubleJump(){
 if(mode!=='running'||!canDoubleJump()||slamActive||rushMove||mobileDoubleAt!==null)return false;
 if(!grounded){if(airJumpUsed)return false;jump(false);return true}
 jump(false);if(mode==='running'&&!grounded)mobileDoubleAt=elapsed+.23;
 return mobileDoubleAt!==null;
}
function tickMobileDoubleJump(){
 if(mobileDoubleAt===null||elapsed<mobileDoubleAt)return;
 mobileDoubleAt=null;
 if(!grounded&&!airJumpUsed&&canDoubleJump()&&!slamActive&&!rushMove)jump(false);
}
function updateIpadActions(){
 if(!touchDevice)return;
 if(!ipadControls){
  const goal=$('battleGoal');
  if(goal){
   const text=mode==='running'&&grove?.objective?.();
   goal.hidden=!text;
   if(text)setText(goal,text)
  }
  const r=$('mobileRush'),left=Math.max(0,rushReadyAt-elapsed);
  r.disabled=mode!=='running'||state.hp<=0||left>0||whaleActive()||playerStunned()||(!grove&&(!grounded||slamActive||!!rushMove));
  setText($('mobileRushLabel'),left>0?Math.ceil(left)+'초':'돌격');
  for(const [id,name] of Object.entries({skillLabel:'듐',ultimateLabel:'필살기',spiritLabel:'무적',healLabel:'회복',bagLabel:'아이템',gearLabel:'장비',whaleLabel:abyssRun?.kind&&!machineMount()?'상향':''})){
   const label=$(id),txt=label.textContent,wait=txt.match(/\d+초/);
   const value=wait?wait[0]:id==='whaleLabel'&&txt.includes('미보유')?'미보유':name;
   if(label.dataset.phone!==value)label.dataset.phone=value
  }
  return
 }
 const labels={attack:'듐',ultimateSkill:'필살기',spirit:'무적',healSkill:'회복',bagInspect:'아이템',gearInspect:'장비',whaleSkill:abyssRun?.kind&&!machineMount()?'상향 공격':''};
 for(const [id,caption] of Object.entries(labels)){
  const b=$(id),label=b?.querySelector('b');if(!label)continue;
  const match=label.textContent.match(/(\d+)초/);
  const short=b.disabled&&match?match[1]+'초':caption;
  if(label.dataset.ipadText!==short)label.dataset.ipadText=short;
 }
 const d=$('mobileDoubleJump'),r=$('mobileRush'),left=Math.max(0,rushReadyAt-elapsed);
 if(!d||!r)return;
 d.disabled=mode!=='running'||!canDoubleJump()||(!grounded&&airJumpUsed)||slamActive||!!rushMove||mobileDoubleAt!==null;
 d.title=!canDoubleJump()?'Lv.6부터 2단 점프 가능':'한 번 누르면 2단 점프';
 r.disabled=mode!=='running'||state.hp<=0||left>0||!!rushMove||!grounded||slamActive||whaleActive()||!!(boss?.stageConfig&&elapsed<boss.knockUntil);
 setText($('mobileRushLabel'),left>0?'돌격 '+Math.ceil(left)+'초':'돌격');
}
function itemPickupFx(o){const el=document.createElement('div');el.className='item-pickup-fx pickup-'+o.id;el.style.left=(o.x-cam)*100+'%';el.style.top=o.y*100+'%';el.innerHTML='<i></i><i></i><i></i><i></i>';game.append(el);setTimeout(()=>el.remove(),520)}
function fall(){let id=boss?.stageConfig?(Math.random()<.65?'berry':'light'):pick(),el=document.createElement('div');el.className='drop drop-'+id;el.setAttribute('aria-label',types.find(t=>t.id===id).name);el.innerHTML='<img class="orb asset" src="assets/vector/'+id+'.svg" alt="">';$('drops').append(el);let xx=cam+.055+Math.random()*.89;drops.push({id,el,x:xx,y:-.06,speed:.20+Math.random()*.055+Math.min(.23,elapsed*.0017)+stage(state.level)*.018});el.style.left=(xx-cam)*100+'%';el.style.top='-6%'}
function monsterCaption(el,name,rank=0){
 if(!el||!name)return
 let tag=el.querySelector(':scope > .monster-caption')
 if(!tag){tag=document.createElement('span');tag.className='monster-caption';el.append(tag)}
 const line=rank?'◆  '+name+'  ◆':name
 if(tag.textContent!==line){tag.textContent=line;tag.dataset.rank=rank}
}
function spawnEnemy(airX=null,groundX=null,summon=null,raidWave=false){const mobHP=Math.max(1,Math.round(heroHP(2)*.6));if(stageBossWon||boss?.stageConfig&&!raidWave||raidWave&&!boss?.stageConfig)return;if(!raidWave&&airX===null&&enemies.length>=enemyLimit(state.level,journey,state.mapStage))return;let d=groundX===null?(Math.random()<.5?1:-1):(groundX>x?-1:1),variant=Math.floor(Math.random()*3),elite=state.mapStage!==0&&!summon&&state.level>=6&&enemies.filter(e=>e.elite).length<Math.ceil(3*mapConfig(state.mapStage).density)&&Math.random()<.20,shooter=!summon&&(elite||state.level>=3&&Math.random()<(state.mapStage===0?.15:journey?.8:.42)),duglakan=state.mapStage===6&&!summon&&!elite&&variant===2,el=document.createElement('div');el.className='enemy'+(shooter?' shooter':'')+(elite?' elite':'')+(duglakan?' duglakan':'');el.setAttribute('aria-label',duglakan?'듀글라칸 · 체력 '+mobHP+'/'+mobHP:elite?'적 듀듀듀미 · 체력 '+mobHP+'/'+mobHP:'적 듀미');const color=summon?.color||(state.mapStage>=6?regionColors[state.mapStage][variant]:['purple','red','orange'][variant]);if(summon){el.classList.add('boss-minion');el.style.setProperty('--minion-color',summon.hex)}el.innerHTML=duglakan?'<div class="duglakan-frame" aria-hidden="true"><div class="duglakan-sprite"></div></div>':summon?'<img src="'+src(0,d===1?5:2,false,color)+'" alt="">':elite?'<img src="'+src(2,d===1?5:2,false,color)+'" alt="">':'<img src="assets/vector/'+(shooter?'shooter':'enemy')+'-'+variant+'-'+(d===1?5:2)+'.svg" alt="">';monsterCaption(el,duglakan?'듀글라칸':summon?.name||(elite?'듀듀듀미':shooter?'궁수 듀미':'듀미'));mobMeter(el,mobHP,mobHP);$('enemies').append(el);let ex=groundX??(airX===null?cam+(d===1?-.07:1.07):airX);if(journey){ex=Math.max(-.09,Math.min(WORLD+.09,ex))}el.style.left=(ex-cam)*100+'%';el.style.bottom=(1-ground+(airX===null?0:.60))*100+'%';enemies.push({el,x:ex,d,variant,shooter,elite,summon,duglakan,hp:mobHP,maxHp:mobHP,color,climbGoal:null,climbWait:elapsed+.3,z:airX===null?0:.60,vy:0,jumpAt:elapsed+1+Math.random()*3,speed:(journey?.21:.13)+Math.random()*.035+Math.min(.11,elapsed*.0005)+stage(state.level)*.022,min:raidWave?4.36:groundX!==null?Math.max(.035,ex-.42):airX===null?Math.max(.035,cam+(d===1?.035+Math.random()*.12:.14+Math.random()*.26)):Math.max(.035,ex-.28),max:raidWave?5.24:groundX!==null?Math.min(WORLD-.035,ex+.30):airX===null?Math.min((journey?WORLD:1)-.035,cam+(d===1?.65+Math.random()*.27:.86+Math.random()*.10)):Math.min((journey?WORLD:1)-.035,ex+.28),expires:raidWave?Infinity:elapsed+(journey?25:24)+Math.random()*7,fireAt:elapsed+(1.1+Math.random()*2)/mapConfig(state.mapStage).fire,wind:0})}
function popup(text,color){
 const active=[...game.querySelectorAll('.float')];
 if(active.some(e=>e.textContent===text&&performance.now()-Number(e.dataset.at)<220))return;
 while(active.length>=3)active.shift().remove();
 const e=document.createElement('div');
 e.className='float';e.textContent=text;e.style.color=color;e.dataset.at=performance.now();
 const [a,b]=grove?grove.popup():[(x-cam)*100,(ground-z)*100-player.offsetHeight/Math.max(1,game.clientHeight)*100-4];
 e.style.left='clamp(min(32%, 135px), '+a+'%, 100% - min(32%, 135px))';
 e.style.top='clamp(62px, '+b+'%, 90%)';
 for(const other of active)other.style.translate='0 '+((parseFloat(other.style.translate.split(' ')[1])||0)-26)+'px';
 game.append(e);e.onanimationend=()=>e.remove();setTimeout(()=>e.remove(),1000)
}
function playFx(kind,before,after){if(grove)return grove.flash(kind);let token=++fxToken,fx=$('fx'),frames=kind==='up'||kind==='down',duration=kind==='damage'?300:kind==='heal'?500:kind==='up'?1000:800;visualStage=frames&&before!==after?before:null;hurtUntil=(kind==='damage'||kind==='down')?performance.now()+duration:0;player.classList.remove('damaged','levelup');if(kind==='damage'||kind==='down')player.classList.add('damaged');if(kind==='up')player.classList.add('levelup');fx.hidden=false;fx.classList.remove('simple');if(!frames)fx.classList.add('simple');const frame=n=>{if(token!==fxToken)return;fx.src='assets/vector/fx-'+kind+(frames?'-'+n:'')+'.svg';if(n===2){visualStage=null;ui()}};frame(0);if(frames)for(let j=1;j<5;j++)setTimeout(()=>frame(j),duration*j/5);setTimeout(()=>{if(token!==fxToken)return;visualStage=null;hurtUntil=0;fx.hidden=true;player.classList.remove('damaged','levelup');ui()},duration)}
function playerStunned(){return mode==='running'&&elapsed<(state.stunUntil||0)}
function tryBossContactStun(b,random=Math.random){
 if(!b||b.contactStunRolled||playerStunned()||whaleActive()||mode!=='running'||state.hp<=0)return false;
 b.contactStunRolled=true;if(random()>=(b.contactStunChance??.5))return false;
 state.stunUntil=elapsed+2;clearInput();if(boss)boss.stompPush=null;vy=Math.min(0,vy);slamArmed=false;slamActive=false;player.classList.remove('slamming');popup('기절! 2초','#ffdc86');return true;
}
function bossContactHit(b,id,damage){
 if(!b||mode!=='running'||whaleActive()||elapsed<immuneUntil)return;
 const before=state.hp;
 if(abyssRun)nativeAbyssHurt(damage);else{immuneUntil=elapsed+HIT_COOLDOWN;hit(id,false,damage)}
 if(mode==='running'&&boss===b&&state.hp>0&&state.hp<before)tryBossContactStun(b);
}
function hit(id,quiet=false,damage=10){if(whaleActive()&&['enemy','shot','bossAttack'].includes(id))return;if(abyssRun){nativeAbyssHurt(damage);return}let before=stage(state.level);let res=effect(state,id,Math.random,whaleActive()||spiritActive()||traitProtect(id),damage,activeTrait(),!!grove);if(res.hp<0)window.DumiHitFeedback?.hit($('hitFeedback'));DumiTalents.rescue();if(id==='stomp'||id==='blast'||id==='poisonKill'||id==='skillKill')state.kills++;else if(id!=='enemy'&&id!=='shot'&&id!=='bossAttack'){state.count++;if(state.count>best){best=state.count;$('best').textContent=best;try{gameStorage.setItem('dumi-drops-best',best)}catch{}}}let after=stage(state.level);if(res.lvl>0)window.DumiAudio?.play('level');else if(res.hp<0)window.DumiAudio?.play('hurt');else if(!['stomp','blast','poisonKill','skillKill','enemy','shot','bossAttack'].includes(id))window.DumiAudio?.play('pickup');if(state.hp<=0&&!revived){revived=true;reviveHP(state);immuneUntil=elapsed+3;specialFx('rebirth');popup('소생!','#d2ff9b');ui();return}if(after===3&&res.hp<0&&state.hp<=10&&!novaUsed&&(rewardScale()===1||state.hp>0)){novaUsed=true;pendingNova=true;state.hp=stateHpCap(state);immuneUntil=Math.max(immuneUntil,elapsed+2)}if(after!==before)gradeChange(before,after);state.maxLevel=Math.max(state.maxLevel,state.level);if(DumiRecords.discover(records,state.level,after))DumiRecords.save(gameStorage,records);if(res.lvl>0)playFx('up',before,after);else if(res.lvl<0)playFx('down',before,after);else if(res.hp<0)playFx('damage',before,after);else if(res.hp>0)playFx('heal',before,after);if(!quiet)popup(after!==before?names[after]+(after>before?' 진화!':' 퇴화'):id==='stomp'&&res.lvl===0?'처치! +'+res.xp+' XP':res.label,(res.hp<0||res.lvl<0)?'#ffc1be':id==='xp'||id==='stomp'?'#ffe794':'#dcffcc');if(res.hp||after!==before){$('flash').className='flash '+(res.hp<0?'bad':'good');clearTimeout(flashTimer);flashTimer=setTimeout(()=>$('flash').className='flash',130)}if(!quiet||!grove||after!==before||state.hp<=0)ui();if(state.hp<=0)show(records.lifeOrbs>0?'reviveOffer':'dead');}
function loop(now){if(mode==='forest-run'){last=now;setTimeout(()=>requestAnimationFrame(loop),160);return}syncFever();const dt=DumiMotion.frameDelta(now,last),stalled=now-last>250;last=now;if(stalled&&mode==='running'&&(document.hidden||!document.hasFocus()))clearInput();if(mode==='running'&&sceneReadyAt){if(now<sceneReadyAt){requestAnimationFrame(loop);return}sceneReadyAt=0;endMapLoad();game.classList.remove('scene-entering');clearInput();requestAnimationFrame(loop);return}if(mode!=='defeat'&&(mode==='running'||DumiMotion.protectedMode(mode)))DumiEncounter.tick(dt);if(mode==='running'&&grove){grove.update(dt);requestAnimationFrame(loop);return}if(mode==='running'&&game.clientWidth>0&&game.clientHeight>0){elapsed+=dt;state.time=elapsed;tickAutoHeal();tickMobileDoubleJump();tickTrait();updatePlatforms(elapsed,game.clientWidth);if(mobileAttackPointer!==null)attack();else tickAutoAttack();let d=playerStunned()?0:raidControlDirection(mobileStickX||((held.has('right')?1:0)-(held.has('left')?1:0))),prev=x,moveSpeed=(journey?.29:.472)*(activeTrait()==='cyan'?1.05:1)*(whaleActive()&&['dragon','theDragon'].includes(whaleRideSpecies)?1.28:1)*(boss?.shockUntil>elapsed?.55:1),dragSpeed=(journey?.29:.68)*(activeTrait()==='cyan'?1.05:1)*(whaleActive()&&['dragon','theDragon'].includes(whaleRideSpecies)?1.28:1)*(boss?.shockUntil>elapsed?.55:1);if(playerStunned()){finishRush(false);target=null}else if(bossStompPush()){target=null}else if(rushStep(dt)){target=null}else if(d){target=null;x+=d*dt*moveSpeed}else if(target!==null&&!playerStunned()){let dx=target-x,step=dt*dragSpeed;if(Math.abs(dx)<step){x=target;target=null}else x+=Math.sign(dx)*step}
 if(!playerStunned()&&!whaleActive()&&boss?.stageConfig&&elapsed<boss.knockUntil)x+=boss.knockDir*dt*.72;
 const w=game.clientWidth,h=game.clientHeight,pw=player.offsetWidth,ph=player.offsetHeight,min=pw/(2*w)+.01;
 x=Math.max(boss?.stageConfig?4.36:min,Math.min(boss?.stageConfig?5.24:journey?HOUSE+.16:1-min,x));cam=journey?DumiMotion.followCamera(cam,x,dt,WORLD,!!boss?.stageConfig):0;if(Math.abs(x-prev)>.0001){attackDirection=x<prev?-1:1;if(!backJump)dir=x<prev?2:6;player.classList.add('moving')}else player.classList.remove('moving');
 let slammedThisFrame=false;let prevFoot=(ground-z)*h;if(grounded&&z>0&&!platformSupport(x,z,pw/w*.25))grounded=false;if(!grounded||vy>0){const old=z;vy-=2.25*dt;z+=vy*dt;const ceiling=Math.max(.42,ground-ph/h-.04);if(z>ceiling){z=ceiling;vy=Math.min(vy,0)}const landing=vy<=0?platformLanding(x,old,z,pw/w*.25):null;if(landing!==null){z=landing;vy=0;grounded=true;airJumpUsed=false;backJump=false;motion='squash';motionUntil=elapsed+.16;if(slamActive){slammedThisFrame=true;slamImpact()}else{slamArmed=false;groundBurst('land',ground-z)}}}if(rushMove)rushHit(prev,w,h);if(mode!=='running'){ui();requestAnimationFrame(loop);return}if(houseReady()){enterHouse();ui();requestAnimationFrame(loop);return}$('platforms').style.transform='translateX('+(-cam*w)+'px)';tickRareField();if(mode!=='running'){ui();requestAnimationFrame(loop);return}if(abyssRun){updateNativeAbyss(dt,w,h,prevFoot,slammedThisFrame);ui();requestAnimationFrame(loop);return}updateShip();tickWhale(w,h);if(mode==='running')updateBoss(dt,w,h,prevFoot,slammedThisFrame);if(mode!=='running'){ui();requestAnimationFrame(loop);return}$('crystalNotice').hidden=elapsed>=crystalNoticeUntil;$('shipNotice').hidden=elapsed>=shipNoticeUntil;let foot=(ground-z)*h,top=foot-ph;
 spawn-=dt;while(spawn<=0){fall();spawn+=boss?.stageConfig?3.6:Math.max(.39,.87-elapsed*.0034-stage(state.level)*.04)}
 if(journey&&journeyPending>0&&elapsed>=journeyNextSpawn){spawnAhead();journeyPending--;journeyNextSpawn=elapsed+.14}
 enemySpawn-=dt;if(enemySpawn<=0){if(journey&&Math.random()<.70)spawnAhead();else spawnEnemy();enemySpawn=enemyDelay(state.level,journey,elapsed,Math.random,state.mapStage)}
 if(journey&&x-journeySpawnMark>=.60){journeySpawnMark=x;if(enemies.filter(e=>e.x>=cam-.05&&e.x<=cam+1.05).length<8)spawnJourneyGroup(2)}
 for(let j=enemies.length-1;mode==='running'&&j>=0;j--){let e=enemies[j];let delta=x-e.x;if(elapsed>=e.expires){e.el.remove();enemies.splice(j,1);continue}if(elapsed<(e.stunnedUntil||0)){e.wind=0;e.el.classList.remove('aiming');e.el.classList.add('enemy-stunned');e.el.style.left=(e.x-cam)*100+'%';e.el.style.bottom=(1-ground+e.z)*100+'%';continue}e.el.classList.remove('enemy-stunned');e.d=patrolDirection(e.x,e.d,e.min,e.max);if(e.shooter&&(!e.elite||!e.climbGoal&&e.vy===0)&&Math.abs(delta)<.85&&elapsed>=e.fireAt&&!e.wind){e.wind=elapsed+.42;e.aim=delta>=0?1:-1;e.el.classList.add('aiming')}let look=e.wind?e.aim:e.d;if(e.duglakan){e.el.classList.toggle('moving',!e.wind);e.el.classList.toggle('aiming',!!e.wind);e.el.classList.toggle('face-right',look===1)}else setImage(e.el.firstElementChild,e.summon?src(0,look===1?5:2,false,e.color):e.elite?src(2,look===1?5:2,false,e.color):state.mapStage>=6?src(e.shooter?1:0,look===1?5:2,false,e.color):'assets/vector/'+(e.shooter?'shooter':'enemy')+'-'+e.variant+'-'+(look===1?5:2)+'.svg');if(e.wind&&elapsed>=e.wind){e.wind=0;e.el.classList.remove('aiming');e.fireAt=elapsed+(2.25+Math.random()*1.7)/mapConfig(state.mapStage).fire;projectile('poison',e.x+e.aim*.035,ground-e.z-e.el.offsetHeight/h*.56,e.aim);if(Math.random()<.65)projectile('poison',e.x,ground-e.z-e.el.offsetHeight/h*.8,0,1,-.64)}if(e.elite){advanceClimber(e,dt*(elapsed<(e.slowUntil||0)?.75:1),w)}else{if(!e.wind)e.x+=e.d*e.speed*dt*(elapsed<(e.slowUntil||0)?.75:1);let ehf=e.el.offsetWidth/w*.30;if(e.shooter&&elapsed>=e.jumpAt&&e.vy===0&&(e.z===0||platformSupport(e.x,e.z,ehf))){e.vy=.91;e.jumpAt=elapsed+2.2+Math.random()*3}if(e.vy!==0||e.z>platformSupport(e.x,e.z,ehf)){const old=e.z;e.vy-=2.25*dt;e.z+=e.vy*dt;let land=e.vy<=0?platformLanding(e.x,old,e.z,ehf):null;if(land!==null){e.z=land;e.vy=0}}}e.el.style.bottom=(1-ground+e.z)*100+'%';e.el.style.left=(e.x-cam)*100+'%';let ew=e.el.offsetWidth,eh=e.el.offsetHeight,contact=enemyCollision({dx:(e.x-x)*w,pw,ew,prevFoot,foot,enemyTop:(ground-e.z)*h-eh,playerTop:top,ground:(ground-e.z)*h,descending:vy<=0});if(contact==='stomp'&&(slamActive||slammedThisFrame))continue;if(contact==='stomp'){z=Math.max(z,e.z+eh/h);vy=.72;grounded=false;motion='squash';motionUntil=elapsed+.12;groundBurst('stomp',ground-e.z-eh/h);j-=sideHit(j,'stomp');if(mode!=='running')break;continue}else if(contact==='side'&&!rushTravel()&&elapsed>=immuneUntil){immuneUntil=elapsed+HIT_COOLDOWN;hit('enemy');if(mode!=='running')break}if(e.x<cam-.4||e.x>cam+1.4){e.el.remove();enemies.splice(j,1)}}
 if(mode==='running'){foot=(ground-z)*h;top=foot-ph;for(let j=drops.length-1;j>=0;j--){let o=drops[j];o.y+=o.speed*dt;o.el.style.top=o.y*100+'%';o.el.style.left=(o.x-cam)*100+'%';if(o.layoutWidth!==w){o.layoutWidth=w;o.hitRadius=o.el.offsetWidth*.40}let radius=o.hitRadius,hitX=Math.abs(o.x-x)*w<pw*.36+radius,hitY=o.y*h>=top-radius*.55&&o.y*h<=foot+radius*.55;if(hitX&&hitY){itemPickupFx(o);o.el.remove();drops.splice(j,1);hit(o.id);if(mode!=='running')break}else if(o.y>1.08||o.x<cam-.2||o.x>cam+1.2){o.el.remove();drops.splice(j,1)}}}if(mode==='running'){if(!journey&&state.level>=10)beginJourney();updateShots(dt,w,h);if(mode==='running'){resolveNova();if(mode==='running')checkLife();}}ui()}requestAnimationFrame(loop)}
function groundShockTargets(mobs,screenCam,playerX){const visible=mobs.filter(e=>e.x>=screenCam-.025&&e.x<=screenCam+1.025).sort((a,b)=>Math.abs(a.x-playerX)-Math.abs(b.x-playerX));return visible.slice(0,Math.round(visible.length*.8))}
function slamImpact(){if(playerStunned()){slamActive=slamArmed=false;player.classList.remove('slamming');return}const wide=z<=.001&&Math.random()<.20;let defeated=0;window.DumiAudio?.play('slam');slamActive=false;slamArmed=false;player.classList.remove('slamming');const r=Math.max(.14,player.offsetWidth/Math.max(1,game.clientWidth)*2)*(activeTrait()==='orange'?1.15:1);
 if(abyssRun?.kind)defeated=raidSlam(wide);else if(abyssRun){if(wide){for(const c of groundShockTargets(abyssRun.crabs,0,x)){const i=abyssRun.crabs.indexOf(c);if(i<0)continue;c.el.remove();abyssRun.crabs.splice(i,1);state.kills++;defeated++}}}else{const victims=wide?groundShockTargets(enemies,cam,x):enemies.filter(e=>Math.abs(e.x-x)<=r&&Math.abs(e.z-z)<=.085).sort((a,b)=>Math.abs(a.x-x)-Math.abs(b.x-x)).slice(0,4);for(const e of victims){const i=enemies.indexOf(e);if(i>=0&&damageEnemy(i,'stomp',wide?Math.max(2,e.hp||1):2,true))defeated++}}
 let bossDefeated=false;if(boss&&Math.abs(z-(boss.z||0))<.085&&Math.abs(boss.x-x)<=r){const b=boss,w=game.clientWidth;if(bossStompAttack(b,w,b.el.offsetWidth,z,10,true))bossDefeated=!boss}let healed=0;if(state.stats.hp>=4&&(defeated||bossDefeated)){healed=Math.min(stateHpCap(state)-state.hp,(defeated+Number(bossDefeated)));state.hp+=healed}groundBurst('slam',ground-z);if(wide){const fx=document.createElement('div');fx.className='wide-slam-fx';game.append(fx);setTimeout(()=>fx.remove(),750)}popup((wide?'대지 충격파! ': '쿵! ')+(defeated?defeated+'마리 처치!':'')+(healed?' · HP +'+healed:''),'#ffe88d');immuneUntil=Math.max(immuneUntil,elapsed+.25)}

function groundBurst(kind,y=ground){let e=document.createElement('div');e.className='dust '+kind;e.style.left=(x-cam)*100+'%';e.style.top=y*100+'%';e.innerHTML='<i></i><i></i><i></i><i></i><i></i>';game.append(e);setTimeout(()=>e.remove(),480)}
function spawnAhead(){const candidates=[cam+.91,cam+1.08,cam+.75,cam+.62, x-.38,x-.57].map(v=>Math.max(.06,Math.min(WORLD-.06,v)));const available=candidates.filter(v=>Math.abs(v-x)>=.19&&enemies.every(e=>Math.abs(e.x-v)>.10||e.z>.12));if(available.length)spawnEnemy(null,available[0]);else spawnEnemy()}
function spawnJourneyGroup(count){for(let i=0;i<Math.max(1,Math.round(count*mapConfig(state.mapStage).density));i++)spawnAhead()}
function beginJourney(){if(journey)return;journey=true;journeyStarted=elapsed;journeyFromCam=cam;journeySpawnMark=x;journeyPending=Math.max(1,Math.round(3*mapConfig(state.mapStage).density));journeyNextSpawn=elapsed+.18;enemySpawn=.85;const token=++bannerToken;const b=$('banner');b.hidden=false;setTimeout(()=>{if(token===bannerToken)b.hidden=true},3000);$('journeyBannerTitle').textContent=state.mapStage>=6?'보스에게로!':'튜미의 귀환';$('journeyBannerText').textContent=state.mapStage>=6?'맵 끝에서 보스와 결투하세요!':'집 앞 귀환 지점을 찾으세요!';popup(state.mapStage>=6?'보스 지역으로!':'튜미의 집으로!','#f9edb0')}
// All player attacks share the same number of shots, spread and cooldown.
function doomLabel(){
 const grade=stage(state.level);
 return feverSeconds()?'피버 '+[2,4,6,24][grade]+'발':DumiCollection.skills[grade]
}
function doomVolley(aim,baseInterval,fire){
 const grade=stage(state.level),cross=grade===3;
 const count=(cross?3:grade+1)*(feverSeconds()?2:1);
 attackAt=elapsed+(grade===0?baseInterval:3);
 for(let axis=0;axis<(cross?4:1);axis++){
  const center=cross?axis*Math.PI/2:aim;
  for(let j=0;j<count;j++){
   const offset=(j-(count-1)/2)*(count>3?.079:.115);
   fire(center+offset,j===Math.floor(count/2)&&(!cross||axis===((Math.round(aim/(Math.PI/2))+4)%4)))
  }
 }
}
function sideVolley(dx,dy,interval){
 const w=game.clientWidth,h=game.clientHeight,cy=ground-z-player.offsetHeight/h*.52;
 const speed=1.26*w/h;
 doomVolley(Math.atan2(dy,dx*speed),interval,angle=>{
  const vx=Math.cos(angle),vy=Math.sin(angle);
  projectile('leaf',x+vx*player.offsetWidth/w*.5,cy+vy*player.offsetHeight/h*.28,vx,1,vy*speed);
  const shot=shots.at(-1);
  if(Math.abs(vy)>.001){shot.el.classList.add('raid-aim-shot');shot.el.style.setProperty('--raid-shot-angle',angle*180/Math.PI+'deg')}
 })
}
function projectile(kind,xx,yy,d,pierce=1,vertical=0){
 const fever=kind==='leaf'&&feverSeconds()>0;
 let el=document.createElement('img');el.className='projectile '+kind;if(fever)el.classList.add('fever-shot');el.src='assets/vector/'+(kind==='poison'?'poison':'green-poison')+'.svg';el.alt='';el.style.left=(xx-cam)*100+'%';el.style.top=yy*100+'%';el.style.setProperty('--shot-facing',d<0?-1:1);$('shots').append(el);shots.push({kind,el,x:xx,y:yy,d,vertical,life:2.6,pierce})}
function updateUltimateUI(){
 const wait=Math.max(0,Math.ceil(ultimateAt-elapsed)),el=$('ultimateSkill'),locked=state.level<6&&!abyssRun&&!state.fieldSession;el.disabled=mode!=='running'||locked||wait>0;el.classList.toggle('ultimate-ready',!el.disabled);setText($('ultimateLabel'),locked?'Lv.6 듐 이펙트':wait?'재사용 '+wait+'초':'듐 이펙트');
 el.style.setProperty('--ultimate-progress',Math.max(0,Math.min(100,(1-Math.max(0,ultimateAt-elapsed)/ULTIMATE_COOLDOWN)*100))+'%');
}
function castUltimate(){if(grove)return grove.ultimate();if(abyssRun)return raidUltimate();if(playerStunned())return false;
 if(mode!=='running'||state.hp<=0||state.level<6||elapsed<ultimateAt)return false;
 const b=boss&&boss.x>=cam-.08&&boss.x<=cam+1.08?boss:null;
 const victims=enemies.filter(e=>Math.abs(e.x-x)<=.31&&Math.abs((e.z||0)-z)<=.42).sort((a,b)=>Math.abs(a.x-x)-Math.abs(b.x-x)).slice(0,ULTIMATE_TARGET_LIMIT);
 if(!b&&!victims.length){popup('공격 범위에 적이 없어요.','#fff0bd');return false}
 ultimateAt=elapsed+ULTIMATE_COOLDOWN;
 const fx=document.createElement('div');fx.className='ultimate-fx';fx.style.left=(x-cam)*100+'%';fx.style.top=(ground-z-player.offsetHeight/game.clientHeight*.5)*100+'%';fx.style.setProperty('--ultimate-color','#70f34f');fx.innerHTML='<i></i><i></i><i></i><em></em>'+Array.from({length:12},(_,i)=>'<u style="--ray:'+i*30+'deg"></u>').join('')+'<strong>듐 이펙트!</strong>';game.append(fx);setTimeout(()=>fx.remove(),1050);
 for(const e of victims){const i=enemies.indexOf(e);if(i>=0)damageEnemy(i,'stomp',e.hp??2,true)}
 if(b&&boss===b){popup('듐 이펙트 · 보스 50 피해'+(victims.length?' · '+victims.length+'마리 처치':'')+'!','#fff2ae');damageBoss(ULTIMATE_DAMAGE,'ultimate')}else popup('듐 이펙트 · '+victims.length+'마리 처치!','#fff2ae');
 ui();return true
}
function attack(){
 if(grove)return grove.attack();
 if(!sceneInputReady()||playerStunned()||rushMove||elapsed<attackAt||state.hp<=0)return;
 if(abyssRun?.kind)return raidFirePlayer();
 if(abyssRun?.transitionAt)return;
 window.DumiAudio?.play('attack');motion='fire';motionUntil=elapsed+.18;
 dir=attackDirection<0?2:6;backJump=false;
 sideVolley(attackDirection,0,abyssRun?.57:.72)
}
function mobMeter(el,hp,max){
 el.style.setProperty('--mob-life',Math.max(0,hp/max*100)+'%');
 el.setAttribute('aria-label','몬스터 체력 '+hp+' / '+max);
 if(!el.querySelector('.mob-life')){
  const bar=document.createElement('span');bar.className='mob-life';el.append(bar)
 }
}
function chainChance(){return Math.min(83,50+3*(state.level-1))/100}
function chainTarget(e){return !!e&&!e.big&&!e.elite&&!e.golden&&!e.mutant&&e!==boss&&e.hp>0&&elapsed>=(e.rebirthUntil||0)&&elapsed>=(e.introUntil||0)}
function sideHit(i,kind,power=1){
 const e=enemies[i],proc=chainTarget(e)&&Math.random()<chainChance();
 damageEnemy(i,kind,power);
 if(!proc)return 0;
 let skipped=0;
 for(const other of [...enemies]){
  if(mode!=='running')break;
  if(other===e||!chainTarget(other)||Math.hypot(other.x-e.x,other.z-e.z)>.115)continue;
  const j=enemies.indexOf(other);if(j>=0&&damageEnemy(j,'skillKill',other.hp,true)&&j<i-skipped)skipped++
 }
 return skipped
}
function damageEnemy(index,kind,points=1,quiet=false,compact=false,mounted=false,rolled){const e=enemies[index];if(!e)return false;if(!quiet)window.DumiAudio?.play('hit');const crit=rolled??(kind!=='poisonKill'&&dumiCritical());
 const factor=crit?2:1, base=rolled==null?points:points/factor;
 const bonus=(kind==="blast"||kind==="stomp")&&base<=1.5?playerAttackBonus()/10:0;
 const loss=(e.mobHits?(mounted?base:1):base+bonus)*factor;
 e.hp=Math.round(((e.hp??(e.elite?2:1))-loss)*100)/100;
 if(rolled==null)dumiHit(e,loss,crit,grove?e.el.parentElement:null);
 if(e.hp>0){e.el.dataset.hp=String(e.hp);if(!e.bar)mobMeter(e.el,e.hp,e.maxHp);e.el.classList.remove('enemy-hurt');e.el.classList.add('enemy-hurt');setTimeout(()=>e.el.classList.remove('enemy-hurt'),180);return false}if(state.fieldSession&&!freeReward(e))return false;if(grove)e.line?.remove();
 if(compact)e.el.remove();
 else{e.el.classList.add('defeated');setTimeout(()=>e.el.remove(),240)}
 enemies.splice(index,1);if(state.fieldSession){grove?.fieldDrops?.(e);return true}if(!e.big){e.dropBP=DumiRecords.enemyBP(state.mapStage,2,state.difficulty);(state.mobRolls??=[]).push(e.dropBP)}
 if(grove)grove.dropLoot(e);else if(e.dropBP)showBPDrop(e.dropBP,e);hit(kind,quiet);return true}
function updateShots(dt,w,h){for(let i=shots.length-1;i>=0;i--){let s=shots[i];s.x+=s.d*dt*(s.kind==='leaf'?1.26:.62);s.y+=s.vertical*dt;s.life-=dt;s.el.style.left=(s.x-cam)*100+'%';s.el.style.top=s.y*100+'%';let remove=s.life<=0||s.x<cam-.22||s.x>cam+1.22||s.y<-.1||s.y>1.1;if(!remove&&s.kind!=='leaf'&&elapsed>=immuneUntil&&Math.abs(s.x-x)*w<player.offsetWidth*.38+(s.kind==='bossPoison'?s.el.offsetWidth*.38:12)&&s.y*h>=(ground-z)*h-player.offsetHeight-(s.kind==='bossPoison'?s.el.offsetHeight*.28:0)&&s.y*h<=(ground-z)*h+(s.kind==='bossPoison'?s.el.offsetHeight*.28:0)){immuneUntil=elapsed+HIT_COOLDOWN;remove=true;if(s.damage)hit('bossAttack',false,s.damage);else hit('shot')}if(!remove&&s.kind==='leaf'){let j=enemies.findIndex(e=>Math.abs(e.x-s.x)*w<e.el.offsetWidth*.42+15&&s.y*h>=(ground-e.z)*h-e.el.offsetHeight-10&&s.y<=ground-e.z+.02);if(j>=0){remove=true;sideHit(j,'blast',doomTraitMultiplier())}else if(boss&&Math.abs(boss.x-s.x)*w<boss.el.offsetWidth*.42+15&&s.y*h>=(ground-(boss.z||0))*h-boss.el.offsetHeight-10&&s.y<=ground-(boss.z||0)+.02){remove=true;damageBoss(10*doomTraitMultiplier(),'blast')}}if(remove){s.el.remove();shots.splice(i,1)}if(mode!=='running')break}}
$('bagInspect').addEventListener('click',()=>inspectBag());$('gearInspect').addEventListener('click',()=>inspectGear());$('ultimateSkill').addEventListener('click',()=>castUltimate());$('spirit').addEventListener('click',()=>spirit());$('healSkill').addEventListener('click',()=>castHeal());$('autoHealToggle').addEventListener('pointerdown',e=>e.stopPropagation());$('autoHealToggle').addEventListener('click',e=>{e.stopPropagation();autoHealEnabled=!autoHealEnabled;try{localStorage.setItem('dumi-auto-heal',autoHealEnabled?'1':'0')}catch{}updateHealUI();tickAutoHeal()});$('autoAttackToggle').addEventListener('pointerdown',e=>e.stopPropagation());$('autoAttackToggle').addEventListener('click',e=>{e.stopPropagation();if(state.fieldSession){state.fieldSession.auto=!state.fieldSession.auto;grove?.reset();updateAutoAttackUI();return}autoAttackEnabled=!autoAttackEnabled;try{localStorage.setItem('dumi-auto-attack',autoAttackEnabled?'1':'0')}catch{}updateAutoAttackUI();tickAutoAttack()});$('attack').addEventListener('pointerdown',e=>{if(!touchDevice){e.preventDefault();attack()}});$('attack').addEventListener('click',e=>{if(e.detail===0)attack()});
function moveKey(k){return ['ArrowLeft','a','A'].includes(k)?'left':['ArrowRight'].includes(k)?'right':null}
document.addEventListener('keydown',e=>{if(!DumiMotion.gameKey(e))return;const key=DumiMotion.keyCode(e);physicalGameKeys.add(key);if(mode==='running'&&(!sceneInputReady()||blockedGameKeys.has(key))){blockedGameKeys.add(key);e.preventDefault();e.stopImmediatePropagation()}},true);document.addEventListener('keyup',e=>{const key=DumiMotion.keyCode(e);physicalGameKeys.delete(key);blockedGameKeys.delete(key)},true);for(const evt of ['pointerdown','click'])document.addEventListener(evt,e=>{if(mode==='running'&&!sceneInputReady()&&e.target?.closest?.('#game,#controlDock')&&!e.target?.closest?.('#pause')){e.preventDefault();e.stopImmediatePropagation()}},true);
 document.addEventListener('keydown',e=>{if(e.defaultPrevented||document.querySelector('dialog[open]:not(#dialog)')||e.key==='Escape'&&e.repeat)return;if(forgeBusy||$('accountDialog').open||$('gameSettings')?.open||e.ctrlKey||e.metaKey||e.altKey||e.target?.closest?.('input,textarea,select,[contenteditable=true]')||window.DumiSave?.isBusy())return;let k=moveKey(e.key);if(k){e.preventDefault();if(mode==='ready')return;if(mode==='running'&&(!e.repeat||held.has(k))){if(!e.repeat&&!held.has(k))rushTap(k==='left'?-1:1);held.add(k)}}if(e.key==='ArrowDown'){e.preventDefault();if(!e.repeat)downPress()}if(e.code==='Space'||e.code==='KeyZ'||e.key==='ArrowUp'||e.key==='w'||e.key==='W'){e.preventDefault();if(e.repeat){if(mode==='running'&&e.key==='ArrowUp'&&houseNear())jump(true);return}if(mode==='running')jump(e.key==='ArrowUp'||e.key.toLowerCase()==='w');else if(mode==='ready'&&(e.code==='Space'||e.code==='KeyZ'))$('lobbyWorld')?.dispatchEvent(new Event('villagejump'));else if(mode==='intro'&&e.code==='Space')beginStageBrief();else if(mode==='paused'&&e.code==='Space')resume()}if(e.code==='KeyE'||e.key.toLowerCase()==='e'){e.preventDefault();if(!e.repeat)castHeal()}if(e.code==='KeyF'||e.key.toLowerCase()==='f'){e.preventDefault();if(!e.repeat)castUltimate()}if(e.code==='KeyQ'||e.key.toLowerCase()==='q'){e.preventDefault();if(!e.repeat)inspectGear()}if(e.code==='KeyT'||e.key.toLowerCase()==='t'){e.preventDefault();if(!e.repeat)spirit()}if(e.code==='KeyU'&&abyssRun?.kind){e.preventDefault();raidFirePlayer(true)}if(e.code==='KeyD'){e.preventDefault();attack()}if(e.key==='Escape'){e.preventDefault();if(mode==='running')show('paused');else if(mode==='paused')resume();else if(mode==='records')closeRecords();else if(mode==='help')show(helpReturn);else if(mode==='progress'){closeProgress()}else if(mode==='gift')closeGift();else if(mode==='intro')closeStageBrief();else if(mode==='stages')show('ready');else if(mode==='dead'||mode==='cleared')returnMain(mode==='cleared');else if(mode==='reviveOffer')show('dead')}});document.addEventListener('keyup',e=>{let k=moveKey(e.key);if(k)held.delete(k)});
for(let k of ['left','right']){let el=$(k);el.addEventListener('pointerdown',e=>{e.preventDefault();el.setPointerCapture(e.pointerId);if(mode==='running'&&performance.now()>=inputReadyAt){rushTap(k==='left'?-1:1);held.add(k);el.classList.add('active')}});for(let ev of ['pointerup','pointercancel','lostpointercapture'])el.addEventListener(ev,()=>{held.delete(k);el.classList.remove('active')})}
$('jump').addEventListener('pointerdown',e=>{e.preventDefault();if(mode==='running'&&!$('jump').disabled&&performance.now()>=inputReadyAt)jump(!touchDevice)});$('jump').addEventListener('click',e=>{if(e.detail===0&&!$('jump').disabled&&mode==='running'&&performance.now()>=inputReadyAt)jump(!touchDevice)});$('front').addEventListener('click',e=>{if(touchDevice&&e.detail)return;if(grove){if(!ipadControls)grove.quake();return}if(ipadControls)return;if(touchDevice){lastDownAt=-Infinity;const now=performance.now();downPress(now-1);downPress(now)}else downPress()});$('recordsOpen').onclick=()=>openRecords();$('collectionOpen').onclick=()=>openRecords('collection');$('helpOpen').onclick=openHelp;$('giftOpen').onclick=openGift;$('onlineRewardOpen').onclick=openGift;$('bossBookOpen').onclick=()=>openRecords('bosses');
function clearInput(){grove?.reset();mobileDoubleAt=null;rushTapAt=-Infinity;rushTapDir=rushStickDir=0;finishRush(false);releaseMobileStick();releaseMobileAttack();lastDownAt=-Infinity;held.clear();target=null;drag=false;const old=activePointer;activePointer=null;if(old!==null&&game.hasPointerCapture?.(old))game.releasePointerCapture(old);for(const k of ['left','right'])$(k).classList.remove('active')}
function aim(e){if(mode!=='running'||!drag||activePointer!==e.pointerId||performance.now()<inputReadyAt||e.target.closest('button')||(e.pointerType==='mouse'&&!(e.buttons&1)))return;let r=game.getBoundingClientRect();target=cam+Math.max(0,Math.min(1,(e.clientX-r.left)/r.width));held.clear()}
game.addEventListener('pointerdown',e=>{if(grove||touchDevice||mode!=='running'||performance.now()<inputReadyAt||e.target.closest('button')||e.button!==0)return;drag=true;activePointer=e.pointerId;game.setPointerCapture(e.pointerId);aim(e)});game.addEventListener('pointermove',e=>{if(drag&&e.pointerId===activePointer)aim(e)});for(let event of ['pointerup','pointercancel','lostpointercapture'])game.addEventListener(event,e=>{if(e.pointerId===activePointer){drag=false;activePointer=null;target=null}});$('pause').onclick=()=>{if(mode==='running')show('paused');else if(mode==='paused')resume()};document.addEventListener('visibilitychange',()=>{if(document.hidden&&mode==='running')show('paused')});window.addEventListener('blur',()=>{clearInput();physicalGameKeys.clear();blockedGameKeys.clear();if(mode==='running')show('paused')});setupTouchControls();drawPlatforms();ui();show('ready');requestAnimationFrame(loop)

function specialFx(kind){if(grove)return grove.flash(kind);const n=$('nova');n.className='special-effect '+kind;n.hidden=false;n.style.setProperty('--origin',(x-cam)*100+'%');n.innerHTML='<div class="nova-rays"></div><div class="nova-ring"></div><div class="nova-caption">'+(kind==='rebirth'?'소생':'숲의 심판')+'</div>';clearTimeout(n._timer);n._timer=setTimeout(()=>n.hidden=true,1400)}
function resolveNova(){if(!pendingNova)return;pendingNova=false;let n=enemies.length;for(const e of enemies){e.el.classList.add('defeated');setTimeout(()=>e.el.remove(),240)}enemies=[];for(const s of shots.filter(s=>s.kind!=='leaf'))s.el.remove();shots=shots.filter(s=>s.kind==='leaf');state.kills+=n;DumiRules.addXp(state,n*10);state.hp=stateHpCap(state);if(boss)damageBoss(10,"nova");state.maxLevel=Math.max(state.level,state.maxLevel);if(DumiRecords.discover(records,state.level,stage(state.level)))DumiRecords.save(gameStorage,records);immuneUntil=Math.max(immuneUntil,elapsed+2);specialFx('judgment');popup('숲의 심판! '+n+'마리 처치','#f8ffb5');ui()}
function rareEventsAllowed(n){return Number.isInteger(n)&&n>=0&&n<=20}
function updateShip(){const el=$('shipEvent');if(!rareEventsAllowed(state.mapStage)||boss?.stageConfig||stageBossWon){shipAt=shipStart=null;el.hidden=true;DumiEncounter.ship(false);$('shipNotice').hidden=true;shipNoticeUntil=0;return}if(shipAt!==null&&(elapsed>=shipAt||journey&&state.mapStage>=6&&x>=BOSS_GATE-.8)){shipAt=null;shipStart=elapsed;shipX=cam+.52;shipDropped=0;el.hidden=false;DumiEncounter.ship(true);shipNoticeUntil=elapsed+7.5;$('shipNotice').hidden=false;popup('위험! 3초 후 듀미 투하!','#ffb5a0')}if(shipStart===null)return;let t=elapsed-shipStart;shipX=cam+.52;el.style.left=(shipX-cam)*100+'%';if(t>=2.7&&t<6.6&&!el.classList.contains('beaming'))window.DumiAudio?.play('ship-beam');el.classList.toggle('beaming',t>=2.7&&t<6.6);if(t>=6.6)el.classList.add('encounter-ship-exit');if(t>=3){let count=Math.min(20,Math.floor((t-3)*6)+1);while(shipDropped<count){let xx=Math.max(.05,Math.min((journey?WORLD:1)-.05,shipX+(Math.random()-.5)*.78));spawnEnemy(xx);shipDropped++}}if(t>7.3){el.hidden=true;shipStart=null;DumiEncounter.ship(false)}}
function openHelp(){if(DumiMotion.protectedMode(mode))return;if(['crystal','crystalResult','crystalOpening','reviveOffer','help','records'].includes(mode))return;helpReturn=mode==='running'?'paused':mode;show('help')}
function renderHelp(){
 const d=$('dialog');d.classList.add('records-panel','help-panel');
 const keys=(rows)=>'<div class="help122-keys">'+rows.map(([key,title,detail])=>'<div class="help122-key"><kbd>'+key+'</kbd><div><b>'+title+'</b>'+(detail?'<small>'+detail+'</small>':'')+'</div></div>').join('')+'</div>';
 const list=(rows)=>'<ul class="help122-list">'+rows.map(([title,detail])=>'<li><b>'+title+'</b><span>'+detail+'</span></li>').join('')+'</ul>';
 const section=(title,body)=>'<section class="help122-card"><h2>'+title+'</h2>'+body+'</section>';
 const descriptions={xp:'경험치 +10 · 초보자의 숲은 수집과 처치 경험치 2배',poison:'HP −10 · 피하세요',light:'HP +5',forest:'각 25%: 레벨 +1 / −1, HP +20 / −20',berry:'HP +10'};
 const artBox=images=>'<div class="help125-art">'+images.filter(Boolean).map(url=>'<img src="'+url+'" alt="" decoding="async">').join('')+'</div>';
 const artList=rows=>'<div class="help125-art-list">'+rows.map(([images,title,detail])=>'<div class="help125-art-row">'+artBox(images)+'<div><b>'+title+'</b><span>'+detail+'</span></div></div>').join('')+'</div>';
 const skillList=rows=>'<div class="help125-skill-list">'+rows.map(([key,title,level,detail])=>'<div class="help125-skill"><kbd>'+key+'</kbd><div><div class="help125-skill-title"><b>'+title+'</b><small>'+level+'</small></div><span>'+detail+'</span></div></div>').join('')+'</div>';
 const fullSection=(title,body)=>'<section class="help122-card help125-full"><h2>'+title+'</h2>'+body+'</section>';
 const elite=DumiCollection.all.find(c=>c.hidden);
 const tabs=[
 ['controls','조작 방법',()=>section('이동',keys([['← →','좌우 이동',''],['↑ / Z','점프',''],['Space','공중 점프',''],['↓ + Space','아래층 이동',''],['Shift','돌진',''],['S','내려찍기','']]))+section('전투',keys([['D','일반 공격',''],['F','보스 궁극기',''],['E','회복',''],['I','보관함','']]))],
 ['skills','스킬',()=>section('던전 전직 스킬 · D / 자동 / E',list([['Lv.1 듀미','리프 샷 · 그린 웨이브 · 새싹의 숨결'],['Lv.20 듀듀미','트윈 리프 · 바인 버스트 · 블루밍'],['Lv.40 튜미','크리스탈 애로우 · 에메랄드 스톰 · 스피릿 가드'],['Lv.60 듀미크','디바인 리프 · 듀엘의 계승 · 이터널 블룸']]))],
 ['combat','마을 의뢰',()=>section('의뢰 게시판',list([['첫 모험','초보자의 숲에서 한 번 모험하고 마을에서 보상을 받으세요.'],['던전 의뢰','의뢰를 수락한 뒤 퀘스트 하러 가기를 눌러 지정된 던전을 클리어하세요.'],['특수 의뢰','지정된 던전과 난이도에서 승리하거나 쓰러지면 인정됩니다. 중간에 나가면 다시 도전하세요.']]))],
 ['items','아이템 · 수집',()=>section('모험 보상',list([['보관함','I를 눌러 이번 모험에서 모은 아이템을 확인하세요.'],['수호자','보스 도감에서 수호자별 수집 현황을 확인하세요.'],['조합','모은 재료와 BP로 장비를 만들고 강화하세요.']]))],
 ['rewards','보상',()=>section('매일 접속 보상','<div class="help122-reward"><b>30분마다 1회</b><strong>하루 최대 4회</strong><span>1회당 250 BP</span></div>'+list([['누적 접속 120분','30 · 60 · 90 · 120분마다 한 번씩 수령할 수 있어요.'],['하루 최대 보상','1,000 BP'],['수령 방법','로그인 후 선물함에서 수령. 한국 시간 매일 00:00 초기화.'],['오늘의 선물','별도로 매일 500 BP 및 기본 공격·방어 강화석 각 1개 지급.']]))]
 ];
 d.innerHTML='<div class="record-head"><div><h1>게임 방법</h1><button class="secondary" id="practiceReplay">튜토리얼</button></div><button id="closeHelp" class="record-close" aria-label="닫기">×</button></div><div class="help122-tabs" role="tablist" aria-label="게임 방법 분류">'+tabs.map(([id,label])=>'<button type="button" role="tab" id="help-tab-'+id+'" data-help-tab="'+id+'" aria-controls="helpContent" aria-selected="false">'+label+'</button>').join('')+'</div><div id="helpContent" class="help122-grid" role="tabpanel"></div><button class="primary help122-back" id="backHelp">돌아가기</button>';
 const paint=id=>{d.scrollTop=0;const tab=tabs.find(t=>t[0]===id)||tabs[0];d.querySelectorAll('[data-help-tab]').forEach(b=>b.setAttribute('aria-selected',String(b.dataset.helpTab===tab[0])));const content=$('helpContent');content.setAttribute('aria-labelledby','help-tab-'+tab[0]);content.innerHTML=tab[2]()};
 d.querySelectorAll('[data-help-tab]').forEach(b=>b.onclick=()=>paint(b.dataset.helpTab));paint('controls');$('practiceReplay').onclick=()=>openTutorial();$('closeHelp').onclick=$('backHelp').onclick=()=>show(helpReturn);
}

function renderIntro(){const panel=$('dialog');panel.classList.remove('crystal-panel');panel.innerHTML='<div class="intro-heading"><img src="assets/dumi/forest0.webp?v=leaf107" alt=""><div><h1>숲으로 떠나볼까요?</h1><p>모험을 시작하기 전에 이것만 기억해요.</p></div></div><div class="intro-steps"><div><div class="intro-visual"><kbd>←</kbd><kbd>→</kbd></div><div><b>이동하고 점프하세요</b><span>방향키 또는 스틱으로 이동 · 같은 방향 두 번 돌격 · Space / Z 점프 · ↓↓ 땅울림</span></div></div><div><div class="intro-visual stomp-demo"><img src="assets/dumi/forest0.webp?v=leaf107" alt=""><span>↓</span><img src="assets/vector/enemy-0-2.svg" alt=""></div><div><b>점프해서 적 듀미를 밟으세요</b><span>공중에서 적의 머리 위로 착지하면 공격! 적 듀듀듀미는 두 번 밟아 처치해요.</span></div></div><div><div class="intro-visual"><img src="assets/vector/xp.svg" alt=""><img src="assets/vector/light.svg" alt=""></div><div><b>경험치와 빛을 모으세요</b><span>레벨업하고 회복하세요. 보라색 독은 피해요.</span></div></div><div><div class="intro-visual"><img src="assets/vector/green-poison.svg" alt=""><kbd>D</kbd></div><div><b>성장하면 듐 발사 수가 늘어나요</b><span>Lv.1 듐 (처치 시 HP +2) · Lv.6 2단 점프·F 듐 이펙트 · I 아이템 · Lv.12 모든 적 처치 후 귀환 지점 · 6~20 보스 처치</span></div></div></div><button class="primary" id="beginIntro">모험 시작 <span class="start-key">SPACE</span></button><button class="secondary" id="cancelIntro">돌아가기</button>';$('beginIntro').onclick=reset;$('cancelIntro').onclick=()=>show('ready')}


function checkLife(){const el=$('fieldLife');if(lifeAt!==null&&elapsed>=lifeAt){lifeAt=null;const d=x-cam>.52?-1:1;lifeX=Math.max(cam+.1,Math.min(cam+.9,x+d*(.22+Math.random()*.18)));el.hidden=false;lifeNoticeUntil=elapsed+4.5;$('lifeNotice').hidden=false;popup('듀미의 생명구슬 등장!','#fff4ac')}if(elapsed>=lifeNoticeUntil)$('lifeNotice').hidden=true;if(lifeX===null)return;el.style.left=(lifeX-cam)*100+'%';if(lifeX<cam-.12||lifeX>cam+1.12){lifeX=null;el.hidden=true;return}if(z<.065&&Math.abs(lifeX-x)*game.clientWidth<(player.offsetWidth+el.offsetWidth)*.39){lifeX=null;el.hidden=true;records.lifeOrbs=Math.min(999999,records.lifeOrbs+1);DumiRecords.save(gameStorage,records);lifeNoticeUntil=elapsed+3;$('lifeNotice').hidden=false;$('lifeNoticeTitle').textContent='생명구슬 획득!';$('lifeNoticeText').textContent='보유 '+records.lifeOrbs+'개 · 사망 시 부활 가능';popup('생명구슬 +1','#fff2a6');playFx('heal',stage(state.level),stage(state.level));ui()}}
function renderReviveOffer(){const p=$('dialog');p.classList.remove('crystal-panel');p.innerHTML='<div class="life-rescue-art"><img src="assets/vector/life.svg" alt="듀미의 생명구슬"></div><h1>체력이 다했어요. 부활할까요?</h1><p>생명구슬 1개를 사용하면<br>HP 100으로 다시 살아납니다.</p><div class="life-balance">보유 생명구슬 <b>'+records.lifeOrbs+'개</b></div><button id="useLife" class="primary">생명구슬 사용 · 부활</button><button id="declineLife" class="secondary">사용하지 않고 종료</button>';$('useLife').onclick=useLife;$('declineLife').onclick=()=>show('dead')}
function useLife(){if(mode!=='reviveOffer'||records.lifeOrbs<=0||state.hp>0)return;records.lifeOrbs--;DumiRecords.save(gameStorage,records);reviveHP(state);immuneUntil=elapsed+3;pendingNova=false;hurtUntil=0;player.classList.remove('damaged');resume();specialFx('rebirth');popup('생명구슬로 부활!','#fff0a8');window.DumiAudio?.play('gift-pick');ui()}

// Elite climbers choose reachable higher steps and steer toward their moving landing surface.
function advanceClimber(e,dt,w){const half=e.el.offsetWidth/w*.25;const support=standingPlatform(e.x,e.z,half);const groundedEnemy=e.vy===0&&(e.z===0||support);
 if(groundedEnemy&&elapsed>=e.climbWait&&!e.wind){const reachable=platforms.filter(p=>p.x>=cam-.12&&p.x<=cam+1.12&&p.z>e.z+.04&&p.z<=e.z+.25&&Math.abs(p.x-e.x)<(support?.34:.43));reachable.sort((a,b)=>Math.abs(a.x-e.x)-Math.abs(b.x-e.x)+(a.z-b.z)*.4);e.climbGoal=reachable[0]||null;
 if(e.climbGoal){const gap=e.climbGoal.x-e.x;if(Math.abs(gap)<.14){e.vy=1.14;e.climbWait=elapsed+.8}else{e.d=gap<0?-1:1;e.x+=Math.sign(gap)*Math.min(Math.abs(gap),dt*.30)}}
 else if(support){e.x+=Math.sign(support.x-e.x)*Math.min(Math.abs(support.x-e.x),dt*.20);e.climbWait=elapsed+.6}
 else{e.d=patrolDirection(e.x,e.d,e.min,e.max);e.x+=e.d*e.speed*dt}}
 if(e.vy!==0||e.z>platformSupport(e.x,e.z,half)){if(e.climbGoal){const gap=e.climbGoal.x-e.x;if(Math.abs(gap)>.003){e.d=gap<0?-1:1;e.x+=Math.sign(gap)*Math.min(Math.abs(gap),dt*.34)}}else if(!e.wind)e.x+=e.d*e.speed*dt;const old=e.z;e.vy-=2.25*dt;e.z+=e.vy*dt;const land=e.vy<=0?platformLanding(e.x,old,e.z,half):null;if(land!==null){e.z=land;e.vy=0;e.climbGoal=null;e.climbWait=elapsed+.35+Math.random()*.6}}
}

if(window.DumiSave)window.DumiSave.attach({firstForestPending:()=>records.firstForestQuest==='active',firstForestStart:startFirstForest,canSwitch:()=>!DumiRecords.rewardPending()&&!runOpen&&!window.DumiChallenge?.active(),refresh:()=>{pendingTownLevelUp=null;townLevelUpUntil=0;$('bazaar')?.close();onlineSave=0;onlineTick=performance.now();clearBoss();fxToken++;gradeToken++;bannerToken++;visualStage=null;hurtUntil=0;immuneUntil=0;$('fx').hidden=true;$('gradeBanner').hidden=true;$('lifeNotice').hidden=true;$('crystalNotice').hidden=true;$('shipNotice').hidden=true;$('banner').hidden=true;$('nova').hidden=true;player.classList.remove('damaged','levelup');game.querySelectorAll('.float,.dust,.boss-puff,.gem-loot-toast,.rare-loot-stack,.ultimate-fx,.item-pickup-fx,.wide-slam-fx,.raid-chain-pulse,.whale-summon-fx').forEach(e=>e.remove());const fresh=DumiCollection.normalize(DumiRecords.read(gameStorage));Object.keys(records).forEach(k=>delete records[k]);Object.assign(records,fresh);records.lifeOrbs=Math.max(0,Math.min(999999,Math.floor(Number(records.lifeOrbs)||0)));best=Number(gameStorage.getItem('dumi-drops-best'))||0;bestClear=Number(gameStorage.getItem('dumi-clear-best'))||0;$('best').textContent=best;clearInput();journey=false;journeyStarted=-Infinity;journeyPending=0;journeyFromCam=0;cam=0;x=.5;z=0;vy=0;grounded=true;enemies=[];drops=[];shots=[];$('enemies').innerHTML='';$('drops').innerHTML='';$('shots').innerHTML='';$('fieldCrystal').hidden=true;$('fieldLife').hidden=true;$('shipEvent').hidden=true;prevUI='';prevStage=-1;show('ready')}});

// Hidden elite encounter: independent from regular enemy population and instant clears.
function clearBoss(){battleCues.reset();DumiEncounter.reset();clearStageHazards();stageBossWon=false;lastRelicReward=null;if(boss)boss.el.remove();boss=null;bossPlan=null;bossNoticeUntil=0;$('bossHud').hidden=true;$('bossNotice').hidden=true;game.classList.remove('boss-active')}
function bossMessage(title,detail,seconds=6){$('bossNoticeTitle').textContent=title;$('bossNoticeText').textContent=detail;$('bossNotice').hidden=false;bossNoticeUntil=elapsed+seconds}
function spawnBoss(id){if(abyssRun?.kind==='duel')return;if(!rareEventsAllowed(state.mapStage)||boss||stageBossWon)return;const c=DumiCollection.byId(id);if(!c.hidden)return;records.lastHiddenBoss=c.id;DumiRecords.save(gameStorage,records);const el=document.createElement('div');el.className='hidden-boss';el.style.setProperty('--elite-color',c.hex);el.innerHTML='<img src="'+src(3,0,false,c.color)+'" alt="'+c.name+'">';$('enemies').append(el);const bx=Math.max(.10,Math.min((journey?WORLD:1)-.10,x+(x-cam<.5?.34:-.34)));monsterCaption(el,c.name,2);boss={c,el,x:bx,hp:raidMaxHP(300),d:bx>x?-1:1,fireAt:elapsed+2,cycleAt:elapsed+10,wind:0,pulseAt:0,ultimateAt:elapsed+24+Math.random()*10,ultimateWind:false};game.style.setProperty('--boss-tint',c.hex);game.classList.add('boss-active');$('bossHud').hidden=false;$('bossName').textContent=c.name;bossHP();DumiEncounter.entrance(boss,bx-cam,ground,false);boss.introUntil=elapsed+1.3;immuneUntil=Math.max(immuneUntil,elapsed+1.5);battleCues.sync(boss,c.name,false);}
function bossHP(){if(!boss)return;if(abyssRun?.kind){raidBossHP();return}if(abyssRun){const phase=abyssRun.phase,max=raidMaxHP(phase===2?1875:375);$('bossKind').textContent='ABYSS RAID';$('bossName').textContent=boss.c.name;$('bossPhases').hidden=false;$('bossPhaseLabel').textContent='PHASE '+phase+' / 2';for(let i=1;i<=2;i++){$('bossPhase'+i).className=i===phase?'active':'done';$('bossPhase'+i).textContent=i<phase?'✓':String(i)}$('bossPhase3').hidden=true;$('bossHealth').textContent=boss.hp+' / '+max;paintBossRows($('bossBar'),boss.hp/max);return}$('bossPhase3').hidden=false;const raid=!!boss.stageConfig,st=raid?DumiExpansion.phaseStatus(boss.hp,boss.stageConfig.hp):{phase:1,max:raidMaxHP(300),current:boss.hp};$('bossKind').textContent=raid?'RAID BOSS':'HIDDEN ELITE';$('bossPhases').hidden=!raid;$('bossPhaseLabel').textContent='PHASE '+st.phase+' / 3';for(let i=1;i<=3;i++){const el=$('bossPhase'+i);el.className=i<st.phase?'done':i===st.phase?'active':'pending';el.textContent=i<st.phase?'✓':String(i)}$('bossHealth').textContent=Math.round(st.current*10)/10+' / '+st.max;paintBossRows($('bossBar'),boss.hp/(raid?boss.stageConfig.hp:st.max))}
function bossPuff(xx,zz,color){let el=document.createElement('div');el.className='boss-puff';el.style.left=(xx-cam)*100+'%';el.style.top=(ground-zz)*100+'%';el.style.setProperty('--puff',color);el.innerHTML='<i></i><i></i><i></i><i></i>';game.append(el);setTimeout(()=>el.remove(),700)}
function bossCycle(){if(!boss)return;const b=boss;b.hp=Math.min(300,b.hp+10);bossHP();for(let i=0;i<10;i++){const xx=Math.max(.05,Math.min((journey?WORLD:1)-.05,b.x+(i-4.5)*.081));spawnEnemy(xx,null,b.c);bossPuff(xx,.57,b.c.hex)}bossPuff(b.x,.13,b.c.hex);bossMessage('듀미 소환!','10마리 소환 · 체력 +10',2.5)}
function damageBoss(points,kind){if(abyssRun){nativeAbyssDamage(points+(['blast','stomp','rush'].includes(kind)?playerAttackBonus():0));return}if(!boss||elapsed<(boss.introUntil||0))return;window.DumiAudio?.play('hit');if(!kind||kind==="blast"||kind==="stomp")points=Math.round((points+playerAttackBonus())*10)/10;else if(kind==='rush')points+=playerAttackBonus();const crit=dumiCritical();if(crit)points*=2;if(boss.stageConfig){damageStageBoss(points,kind,crit);return}const b=boss;dumiHit(b,points,crit);b.hp=Math.max(0,Math.round((b.hp-points)*10)/10);bossHP();b.el.classList.remove('boss-hurt');void b.el.offsetWidth;b.el.classList.add('boss-hurt');bossPuff(b.x,b.el.offsetHeight/game.clientHeight*.6,b.c.hex);if(b.hp>0)return;const award=DumiCollection.captureHidden(records,b.c.id);if(rewardScale()>1)DumiCollection.captureHidden(records,b.c.id);grantBossBP(countKill);if(kind==='blast'){state.hp=Math.min(stateHpCap(state),state.hp+2);popup('HP +2','#d7ff9b')}DumiRecords.save(gameStorage,records);DumiEncounter.defeat(b,b.x-cam,ground,false);boss=null;$('bossHud').hidden=true;game.classList.remove('boss-active','encounter-final');battleCues.reset();bossMessage('히든 엘리트 격파!',award.name+' · +'+(DumiRecords.bossPayout(DumiRecords.bossBP(state.mapStage),state.difficulty))+' BP',7);for(const s of shots)if(s.kind==='bossPoison')s.life=0}
function updateBoss(dt,w,h,prevFoot,slammedThisFrame=false){if(bossNoticeUntil&&elapsed>=bossNoticeUntil){$('bossNotice').hidden=true;bossNoticeUntil=0}if(state.mapStage>=6&&journey&&x>=BOSS_GATE&&!stageBossWon&&(!boss||!boss.stageConfig)){bossPlan=null;if(boss){boss.el.remove();boss=null;for(const q of shots.filter(q=>q.kind==='bossPoison'))q.el.remove();shots=shots.filter(q=>q.kind!=='bossPoison');$('bossHud').hidden=true;game.classList.remove('boss-active')}shipAt=shipStart=null;for(const id of ['shipEvent','shipNotice'])$(id).hidden=true;updateStageBoss(dt,w,h,prevFoot,slammedThisFrame);return}if(!boss&&!stageBossWon&&bossPlan&&state.level>=3&&elapsed>=bossPlan.at&&!(state.mapStage>=6&&journey)){const id=bossPlan.id;bossPlan=null;spawnBoss(id)}if(state.mapStage>=6&&(!boss||boss.stageConfig)){updateStageBoss(dt,w,h,prevFoot,slammedThisFrame);return}if(!boss)return;const b=boss;const size=bossVisualSize(b,w,h,player.offsetWidth*1.8);if(elapsed<(b.introUntil||0)){b.el.style.left=(b.x-cam)*100+'%';b.el.style.bottom=(1-ground)*100+'%';return}if(elapsed<(b.stunnedUntil||0)){b.el.style.left=(b.x-cam)*100+'%';return}const delta=x-b.x;const left=Math.max(.07,cam+.09),right=Math.min((journey?WORLD:1)-.07,cam+.91);if(b.x<left)b.x=Math.min(left,b.x+dt*.40);else if(b.x>right)b.x=Math.max(right,b.x-dt*.40);else if(!b.wind){if(Math.abs(delta)>.24)b.d=Math.sign(delta);else if(Math.abs(delta)<.13)b.d=-Math.sign(delta||1);if(b.x<=left+.015)b.d=1;if(b.x>=right-.015)b.d=-1;b.x+=b.d*dt*.105}b.el.style.left=(b.x-cam)*100+'%';b.el.style.bottom=(1-ground)*100+'%';setImage(b.el.firstElementChild,src(3,(b.wind?b.aim:b.d)>0?5:2,false,b.c.color));if(elapsed>=b.fireAt&&!b.wind){b.aim=delta>=0?1:-1;b.ultimateWind=elapsed>=b.ultimateAt;b.wind=elapsed+(b.ultimateWind?2.1:.45);if(b.ultimateWind){b.ultimateAt=b.wind+28+Math.random()*10;bossMessage('필살기 · 히든 듐 폭발','2배 피해! 공격을 피하세요.',3)}b.el.classList.add('boss-aiming')}if(b.wind&&elapsed>=b.wind){b.wind=0;b.el.classList.remove('boss-aiming');b.fireAt=elapsed+1.65;const yy=ground-b.el.offsetHeight/h*.53;projectile('bossPoison',b.x+b.aim*size/w*.5,yy,b.aim);if(b.ultimateWind){shots.at(-1).damage=20;shots.at(-1).el.classList.add('ultimate-shot')}if(z>.13){projectile('bossPoison',b.x,yy,0,1,-.55);if(b.ultimateWind){shots.at(-1).damage=20;shots.at(-1).el.classList.add('ultimate-shot')}}b.ultimateWind=false}if(elapsed>=b.cycleAt&&!b.ultimateWind){b.cycleAt+=10;bossCycle()}bossSafeLanding(b,w,size);const foot=(ground-z)*h,eh=b.el.offsetHeight;const contact=enemyCollision({dx:(b.x-x)*w,pw:player.offsetWidth,ew:size,prevFoot,foot,enemyTop:ground*h-eh,playerTop:foot-player.offsetHeight,ground:ground*h,descending:vy<=0});if(contact!=='side')b.contactStunRolled=false;if(contact==='stomp'&&(slamActive||slammedThisFrame))return;if(contact==='stomp'&&foot>prevFoot+.05){bossStompAttack(b,w,size,eh/h,10)}else if(contact==='side')bossContactHit(b,'enemy',10)}
function machineMount(){
 return abyssRun?.kind==='machine'&&['dragon','theDragon'].includes(whaleTrialRun||DumiRecords.duvkSpecies(records))
}
const mountInterval=1.25;
const rideBalance={
 theWhale:{duration:9,cooldown:45,radius:245,limit:5,damage:9},
 whale:{duration:6,cooldown:60,radius:195,limit:3,damage:8},
 dragon:{duration:6,cooldown:60,radius:155,limit:3,damage:4.2},
 theDragon:{duration:9,cooldown:45,radius:205,limit:4,damage:6}
};
function mountPower(e){
 if(e.big||e===boss)return rideBalance[whaleRideSpecies].damage;
 const dragon=whaleRideSpecies==='dragon',scale=(dragon||whaleRideSpecies==='theDragon') ? 0.6 : 1;
 if(e.mobHits)return scale;
 const hp=e.maxHp??e.hp??1;
 if(e.golden)return hp*scale/3;
 if(dragon)return hp*scale;
 return (state.fieldSession?hp/2:10)*scale
}
function whaleActive(){return mode==='running'&&elapsed<whaleUntil}
function resetWhale(){theDragonBreathUntil=0;whaleUntil=whaleAt=whaleNext=0;whaleTrialRun=false;whaleRideSpecies='whale';player.classList.remove('whale-riding');$('whaleSprite').hidden=true}

function mountSprite(id,motion=true){
 if(id==='theWhale')return 'assets/duvk/theWhale-v1.webp';
 const kind=['ship','dragon','theDragon'].includes(id)?id:'whale';
 return 'assets/duvk/'+kind+(motion&&!matchMedia('(prefers-reduced-motion: reduce)').matches?'Fly':'Still')+(kind==='whale'?'-v3.webp':'-v2.webp')
}
function duvkArt(id){return Array(7).fill(mountSprite(id))}
// Decode only the equipped mount during map arrival. Keep this cache bounded
// to one loadout, and never await artwork in the combat loop.
let rideImages=new Map();
function prepareRideArt(){}
function duvkPaintFilter(id){if(id==='theDragon'||id==='theWhale')return 'none';const c=duvkColors[records.duvkPaint?.[id]||0]||duvkColors[0];return 'hue-rotate('+c[1]+'deg) saturate('+c[2]+'%) brightness('+c[3]+'%)'}
function whaleContact(e,w,h){const dx=e.x-x,dy=Math.abs((e.z||0)+e.el.offsetHeight/h*.48-z-player.offsetHeight/h*.5);return Math.abs(dx)*w<(player.offsetWidth*1.8+e.el.offsetWidth)*.43&&dy<(player.offsetHeight+e.el.offsetHeight)*.6/h||['dragon','theDragon'].includes(whaleRideSpecies)&&dx*attackDirection>=0&&Math.abs(dx)<(whaleRideSpecies==='theDragon'?.28:.16)&&dy<.12}
function updateWhaleUI(){}
function whaleSound(win=false){window.DumiAudio?.play(win?'win':'summon')}
function tickWhale(){}
function giftIcon(){return '<span class="gift-box-art" aria-hidden="true"><i></i><b></b></span>'}
let duvkViewAngle=0;
function onlineClock(t){return String(Math.floor(t/60)).padStart(2,'0')+':'+String(t%60).padStart(2,'0')}
function onlineInfo(){if(!hasMemberAccess())return {total:0,progress:0,claimed:0,earned:0,readyCount:0,ready:false,complete:false,label:'로그인 필요'};const o=DumiRecords.onlineStatus(records);return {...o,ready:o.readyCount>0,label:o.complete?'4/4 · 완료':o.readyCount?o.claimed+'/4 · 받기 '+o.readyCount+'회':o.claimed+'/4 · '+onlineClock(o.progress)}}
function giftReadyCount(daily,online,missions){return Number(!!daily)+Math.max(0,online||0)+Math.max(0,missions||0)}
function updateOnlineUI(){
 const o=onlineInfo();
 for(const id of ['onlineRewardOpen','onlineGiftCard']){
  const b=$(id);if(!b)continue;b.classList.toggle('online-ready',o.ready);
  const label=b.querySelector('.online-label');if(label)label.textContent=id==='onlineGiftCard'?'수령 '+o.claimed+'/4':o.label;
  const fill=b.querySelector('.online-fill'),value=id==='onlineGiftCard'?Math.min(7200,o.total):o.progress,max=id==='onlineGiftCard'?7200:1800;
  if(fill){fill.style.width=value/max*100+'%';fill.parentElement.setAttribute('aria-valuenow',value)}
 }
 const claim=$('claimOnlineGift');
 if(claim){claim.disabled=giftBusy||!o.ready;claim.textContent=giftBusy?'지급 중…':o.complete?'수령 완료':o.ready?'보상 받기':'대기 중'}
 const next=$('onlineNext');
 if(next)next.textContent=o.complete?'오늘 접속 보상을 모두 받았어요.':o.ready?o.readyCount+'회 수령 가능 · 회당 '+DumiRecords.giftBP.online+' BP':'다음 보상까지 '+onlineClock(1800-o.progress);
 const total=$('onlineTotal');if(total)total.textContent='누적 '+onlineClock(Math.min(7200,o.total))+' / 120:00';
 const slots=$('onlineRewardSlots');
 if(slots){
  const key=o.claimed+'/'+o.earned;
  if(slots.dataset.state!==key){slots.dataset.state=key;slots.innerHTML=Array.from({length:4},(_,i)=>{
   const state=i<o.claimed?'received':i<o.earned?'ready':'waiting';
   return '<div class="online-slot '+state+'"><b>'+((i+1)*30)+'분</b><span>'+(state==='received'?'✓ 완료':state==='ready'?'받기 가능':DumiRecords.giftBP.online+' BP')+'</span></div>'
  }).join('')}
 }
 const summary=$('giftReadySummary');
 if(summary){const count=giftReadyCount(DumiRecords.dailyAvailable(records),o.readyCount,readyMissions());summary.textContent=count?'받을 보상 '+count+'개':'받을 보상 없음';summary.classList.toggle('ready',count>0)}
 if($('giftOpen'))$('giftOpen').title=o.ready?'접속 보상 '+o.readyCount+'회 수령 가능':'선물함';
}
let onlineTick=performance.now(),onlineSave=0;setInterval(()=>{const now=performance.now(),delta=now-onlineTick;onlineTick=now;if(hasMemberAccess()&&document.visibilityState==='visible'&&!window.DumiSave?.isBusy()&&!giftBusy){const before=records.onlineSeconds;DumiRecords.addOnline(records,Math.min(2,Math.max(1,Math.round(delta/1000))));if(records.onlineSeconds!==before&&++onlineSave>=10){DumiRecords.save(gameStorage,records);onlineSave=0}}updateMemberLocks();updateOnlineUI();updateGiftBadge()},1000);
document.addEventListener('visibilitychange',()=>{onlineTick=performance.now();if(document.visibilityState==='hidden'&&onlineSave){DumiRecords.save(gameStorage,records);onlineSave=0}});window.addEventListener('pagehide',()=>{if(onlineSave)DumiRecords.save(gameStorage,records)});
function updateGiftBadge(){
 const button=$('giftOpen');if(!button)return;
 const available=hasMemberAccess()&&(DumiRecords.dailyAvailable(records)||DumiRecords.onlineAvailable(records)||readyMissions()>0);
 const gift=$('lobbyGift');
 if(gift){
  gift.classList.toggle('has-gift',!!available);
  let hint=gift.querySelector('.gift-hint');
  if(available&&!hint){
   hint=document.createElement('span');hint.className='gift-hint';hint.role='status';
   gift.append(hint);hint.textContent='선물이 왔어요!';
  }else if(!available)hint?.remove();
 }
 const badgeState=hasMemberAccess()?String(available):'locked';if(button.dataset.available===badgeState)return;button.dataset.available=badgeState;button.classList.toggle('gift-ready',available);button.setAttribute('aria-label',!hasMemberAccess()?'선물함 · 로그인 필요':available?'선물함 · 보상 수령 가능':'선물함 · 현재 수령 가능한 보상 없음');button.title=!hasMemberAccess()?'로그인 후 이용할 수 있어요':available?'받을 수 있는 보상이 있어요':'선물함';const dot=button.querySelector('.gift-dot');if(dot)dot.hidden=!available}
function openGift(){if(!hasMemberAccess())return;if(giftBusy||whaleBusy||forgeBusy||window.DumiSave?.isBusy()||!['ready','running','paused','dead','cleared','whale'].includes(mode))return;giftReturn=mode==='running'?'paused':mode;giftNotice='';show('gift')}
function closeGift(){if(giftBusy)return;show(giftReturn)}

let progressTab='missions',progressNotice='',progressDate='';
function prizeText(x,art=false){
 const item=x.itemId&&DumiMarket.items.find(o=>o.id===x.itemId);
 const icon=art&&item?'<img src="'+item.art+'" alt="">':'';
 const label=[x.bp?x.bp.toLocaleString('ko-KR')+' BP':'',item?item.grade+' · '+item.name+' ×'+x.quantity:''].filter(Boolean).join(' + ');
 return icon+label
}
function readyMissions(){
 return DumiProgress.readyCount(records)
}
let missionOnly=false;
function missionReady(){
 return ['missions','weekly'].some(tab=>DumiProgress.entries(records,tab).some(x=>x.ready))
}
function openMissions(preferredTab){
 if(giftBusy||runOpen)return;
 missionOnly=true;
 progressTab=['missions','weekly'].includes(preferredTab)?preferredTab:DumiProgress.entries(records,'weekly').some(x=>x.ready)&&!DumiProgress.entries(records,'missions').some(x=>x.ready)?'weekly':'missions';
 progressNotice='';show('progress')
}
function closeProgress(){if(!giftBusy)show(missionOnly?'ready':'gift')}
function renderProgress(){
 const panel=$('dialog'),tabs=missionOnly?{missions:'일일 미션',weekly:'주간 미션'}:{missions:'일일 미션',weekly:'주간 미션',achievements:'업적',collection:'성장 보상'},list=DumiProgress.entries(records,progressTab);
 progressDate=DumiProgress.day();
 const summary=progressTab==='missions'?'매일 자정 초기화 · 한국 시간':progressTab==='weekly'?'매주 월요일 자정 초기화 · 한국 시간':progressTab==='achievements'?'달성한 업적의 칭호와 보상을 획득하세요.':'모험을 클리어하고 성장 보상을 받으세요.';
 panel.innerHTML='<div class="record-head"><div><h1>'+(missionOnly?'미션':'미션 · 업적')+'</h1><span>모험 보상</span></div><button id="progressClose" class="record-close" aria-label="닫기">×</button></div><div class="progress-tabs">'+Object.entries(tabs).map(([k,v])=>'<button class="'+(progressTab===k?'primary':'secondary')+'" aria-pressed="'+(progressTab===k)+'" data-progress-tab="'+k+'">'+v+'</button>').join('')+'</div><div class="progress-summary"><span>'+summary+'</span><b>수령 '+list.filter(x=>x.claimed).length+'/'+list.length+'</b></div><div class="progress-list">'+list.map(x=>'<section class="progress-card '+(x.claimed?'claimed':x.ready?'ready':'')+'"><div><h3>'+x.name+'</h3><p>'+x.desc+'</p><div class="progress-count"><span>진행도</span><b>'+Math.min(x.value,x.goal)+' / '+x.goal+'</b></div><div class="progress-track"><div class="progress-fill" style="width:'+Math.min(100,x.value/x.goal*100)+'%"></div></div><div class="progress-reward">'+prizeText(x,true)+'</div></div><button class="'+(x.ready?'primary':'secondary')+'" data-progress-id="'+x.id+'" '+(giftBusy||(!x.ready&&!(x.claimed&&progressTab==='achievements'))?'disabled':'')+'>'+(x.claimed?(progressTab==='achievements'?(x.equipped?'칭호 해제':'칭호 사용'):'수령 완료'):x.ready?'보상 받기':'진행 중')+'</button></section>').join('')+'</div><p class="progress-notice" role="status">'+(progressNotice||(['weekly','missions'].includes(progressTab)?'일반 모험 종료 후 반영 · 중도 종료 제외 · 초기화 전까지 수령하세요.':''))+'</p><button class="secondary" id="progressBack">'+(missionOnly?'마을로 돌아가기':'선물함 돌아가기')+'</button>';
 $('progressClose').onclick=$('progressBack').onclick=closeProgress;
 panel.querySelectorAll('[data-progress-tab]').forEach(b=>b.onclick=()=>{if(!giftBusy){progressTab=b.dataset.progressTab;progressNotice='';renderProgress()}});
 panel.querySelectorAll('[data-progress-id]').forEach(b=>b.onclick=async()=>{if(giftBusy)return;const id=b.dataset.progressId;const entry=list.find(x=>x.id===id);
 if(entry.claimed){if(DumiProgress.equip(records,id)){DumiRecords.save(gameStorage,records);renderProgress()}return}
 if(!entry.ready)return;giftBusy=true;progressNotice='보상 저장 중…';renderProgress();let result;try{DumiRecords.save(gameStorage,records);result=await window.DumiSave.claimDailyReward('progress:'+id)}catch{}finally{giftBusy=false}
 if(result?.record){const fresh=DumiCollection.normalize(result.record);Object.keys(records).forEach(k=>delete records[k]);Object.assign(records,fresh);records.lifeOrbs=Math.max(0,Number(records.lifeOrbs)||0)}
 progressNotice=result?.ok?prizeText(entry)+' 획득!':result?.reason==='claimed'?'이미 받았거나 기간이 종료된 미션이에요.':result?.reason==='login'?'회원가입 후 보상을 받을 수 있어요.':result?.reason==='conflict'?'다른 기기에서 저장했어요. 새로고침 후 다시 시도해 주세요.':'보상을 저장하지 못했어요. 다시 확인해 주세요.';setText($('bpCount'),Number(records.bp||0).toLocaleString('ko-KR'));if(mode==='progress')renderProgress()
 });
}

function renderGift(){
 progressDate=DumiProgress.day();updateGiftBadge();const panel=$('dialog'),available=DumiRecords.dailyAvailable(records);
 const missions=readyMissions();
 panel.innerHTML='<div class="gift-simple"><div class="gift-top"><div><h1>선물함</h1><span id="giftReadySummary" class="gift-ready-summary"></span></div><button class="record-close" id="closeGift" aria-label="닫기">×</button></div><div class="gift-list"><section class="gift-row '+(available?'is-ready':'is-received')+'"><div class="gift-symbol">'+giftIcon()+'</div><div class="gift-copy"><h2>오늘의 선물</h2><p>'+(available?'매일 한 번 받을 수 있어요.':'내일 다시 받을 수 있어요.')+'</p><strong>'+DumiRecords.giftBP.daily+' BP</strong><small>기본 공격·방어 강화석 각 1개</small></div><button class="primary gift-action" id="claimGift" '+(!available||giftBusy?'disabled':'')+'>'+(giftBusy?'지급 중…':available?'받기':'✓ 수령 완료')+'</button></section><section class="gift-row gift-online" id="onlineGiftCard"><div class="gift-symbol"><img alt="" src="assets/rewards/29.webp"></div><div class="gift-copy"><h2>접속 보상 <span class="online-label"></span></h2><p id="onlineNext"></p></div><button class="primary gift-action" id="claimOnlineGift" disabled>대기 중</button><div class="gift-milestones"><div class="gift-time"><span id="onlineTotal"></span><span>30분마다 '+DumiRecords.giftBP.online+' BP</span></div><div class="online-track" role="progressbar" aria-label="오늘 누적 접속 시간" aria-valuemin="0" aria-valuemax="7200"><i class="online-fill"></i></div><div id="onlineRewardSlots" class="online-reward-slots"></div></div></section><section class="gift-row '+(missions?'is-ready':'')+'"><div class="gift-symbol mission-symbol" aria-hidden="true">✓</div><div class="gift-copy"><h2>미션 보상</h2><p>'+ (missions?'완료한 일일 · 주간 미션 '+missions+'개':'일일 · 주간 미션 및 업적')+'</p></div><button class="'+(missions?'primary':'secondary')+' gift-action" id="missionOpen" '+(giftBusy?'disabled':'')+'>'+(missions?'보상 '+missions+'개 보기':'미션 보기')+'</button></section></div><p class="gift-feedback" role="status" '+(giftNotice?'':'hidden')+'>'+giftNotice+'</p><p class="gift-reset">매일 00:00 초기화 · 한국 시간</p></div>';
 $('missionOpen').onclick=()=>{if(!giftBusy){missionOnly=false;progressTab=DumiProgress.entries(records,'weekly').some(x=>x.ready)&&!DumiProgress.entries(records).some(x=>x.ready)?'weekly':'missions';progressNotice='';show('progress')}};$('closeGift').onclick=closeGift;updateOnlineUI();$('claimOnlineGift').onclick=()=>claimGiftReward(true);$('claimGift').onclick=()=>claimGiftReward(false);async function claimGiftReward(online){
  if(!hasMemberAccess()||giftBusy||!(online?DumiRecords.onlineAvailable(records):DumiRecords.dailyAvailable(records)))return;if(online)DumiRecords.save(gameStorage,records);giftBusy=true;giftNotice='';const beforeBP=Number(records.bp)||0,beforeAtk=Number(records.fieldBag?.atk1)||0,beforeDef=Number(records.fieldBag?.def1)||0;renderGift();
  let result;try{result=await (online?window.DumiSave.claimOnlineReward():window.DumiSave.claimDailyReward())}catch{result={ok:false,reason:'save'}}finally{giftBusy=false}
  if(result?.record){const fresh=DumiCollection.normalize(result.record);Object.keys(records).forEach(k=>delete records[k]);Object.assign(records,fresh);records.lifeOrbs=Math.max(0,Number(records.lifeOrbs)||0)}
  if(result?.ok){giftNotice=Math.max(0,(Number(records.bp)||0)-beforeBP).toLocaleString('ko-KR')+' BP를 받았어요!'+(!online?' · 강화석 '+Math.max(0,(records.fieldBag?.atk1||0)-beforeAtk+(records.fieldBag?.def1||0)-beforeDef)+'개':'');whaleSound(true)}else giftNotice=result?.reason==='claimed'?(online?'아직 수령 가능한 접속 보상이 없어요.':'이미 오늘의 선물을 받았어요.'):result?.reason==='conflict'?'다른 기기의 저장 기록이 변경됐어요. 새로고침 후 다시 시도해 주세요.':'보상을 저장하지 못했어요. 다시 시도해 주세요.';
  updateGiftBadge();setText($('bpCount'),Number(records.bp||0).toLocaleString('ko-KR'));if(mode==='gift')renderGift()
 };
}
setInterval(()=>{
 if(!giftBusy&&progressDate!==DumiProgress.day()){
  if(mode==='progress'){progressNotice='';renderProgress()}
  if(mode==='gift')renderGift()
 }
 const b=$('giftOpen'),was=b?.dataset.available;updateGiftBadge();if(mode==='gift'&&!giftBusy&&was!==b?.dataset.available)renderGift()},30000);

// The abyss uses the ordinary game surface, player physics, sprite animation and inputs.
function startNativeAbyss(difficulty='normal'){
 show('ready');const preload=new Image();preload.src='assets/wreck.webp';const c=DumiCollection.byId(records.selected);
 state={...initial(),difficulty,abyssMode:true,mapStage:7,level:c.level||1,enhance:0};state.hp=stateHpCap(state);
 abyssRun={difficulty:state.difficulty,phase:1,score:0,crabs:[],hazards:[],drops:[],nextDrop:1.4,revived:false,nextSkill:2,skill:0,crabAt:5,stompAt:0,transitionAt:0};
 runOpen=true;guardAdventure();x=.22;z=vy=0;grounded=true;airJumpUsed=false;attackDirection=1;facing=dir=0;healAt=attackAt=0;elapsed=0;immuneUntil=1.3;regionShown=-1;
 resetRareField(true);game.classList.add('abyss-native');document.body.classList.add('abyss-native-run');grove=openGrove(true);resume(true);
}
function spawnNativeAbyssBoss(){
 if(abyssRun?.kind==='duel')return;
 const a=abyssRun,deep=a.phase===2,art=window.DumiAbyssArt;const el=document.createElement('div');
 el.className='hidden-boss abyss-native-boss'+(deep?' deep abyss-emerging':'');el.style.setProperty('--elite-color',deep?'#477fbf':'#3a9fa8');
 const im=document.createElement('img');im.alt=deep?'심연의 듀라켄':'듀라켄';im.src='assets/guardians/ancient-abyss.webp';el.append(im);$('enemies').append(el);
 monsterCaption(el,im.alt,2);boss={c:{name:im.alt,hex:deep?'#87b7ff':'#8de2dc'},el,x:.72,z:0,hp:raidMaxHP(deep?1875:375),d:-1};game.classList.add('boss-active');$('bossHud').hidden=false;
 game.style.setProperty('--boss-tint',deep?'#294982':'#26a6a7');nativeAbyssBossPosition();bossHP();boss.introUntil=elapsed+1.3;DumiEncounter.entrance(boss,boss.x,ground,deep);immuneUntil=Math.max(immuneUntil,elapsed+1.5);
 bossMessage(deep?'심연의 듀라켄 각성':'듀라켄 등장',deep?'난파선의 심연 · 위험 범위를 피하세요!':'듀라켄을 물리치고 심연으로 들어가세요.',2.8);
}
function nativeAbyssBossPosition(){
 if(!boss||grove)return;const b=boss;b.el.style.left=b.x*100+'%';b.el.style.bottom=(1-ground)*100+'%';b.el.style.setProperty('--abyss-facing',b.d<0?1:-1);
}
function nativeAbyssHurt(points){
 if(!abyssRun||whaleActive()||abyssRun.clearPending||abyssRun.transitionAt||elapsed<immuneUntil||state.hp<=0)return;
 points=Math.max(1,Math.round(points*.9*({easy:.5,normal:1,hero:2.5,legend:6}[state.difficulty]||1)*(abyssRun.kind==='duel'&&abyssRun.preview?.18:1)));
 const limit=Math.ceil(stateHpCap(state)*({easy:.26,normal:.34,hero:.44,legend:.56}[state.difficulty]||.34));
 points=Math.min(limit,Math.round(DumiRules.incomingDamage(Math.max(1,points-state.defenseBonus))*10)/10);
 const a=abyssRun,oldHP=state.hp;state.hp=Math.max(0,state.hp-points);if(state.hp<oldHP)window.DumiHitFeedback?.hit($('hitFeedback'));if(a.kind==='duel')a.damageTaken=(a.damageTaken||0)+(oldHP-state.hp);if(a.kind==='machine'){const lost=oldHP-state.hp;a.score-=lost;a.damageTaken=(a.damageTaken||0)+lost;popup('점수 −'+lost,'#ffc0b4')}immuneUntil=elapsed+1.05;hurtUntil=performance.now()+400;window.DumiAudio?.play('hurt');
 if(!state.hp&&!a.revived){a.revived=true;state.hp=stateHpCap(state);immuneUntil=elapsed+3.5;hurtUntil=0;specialFx('rebirth');popup('소생! HP '+state.hp,'#d2ff9b');return}
 popup('-'+points+' HP','#ffc0b4');if(!state.hp)defeatCue(()=>finishNativeAbyss(false,'체력이 모두 소진되었습니다.'));
}
function nativeAbyssDamage(points){if(!grove&&boss&&points>0&&!abyssRun?.transitionAt&&elapsed>=(boss.introUntil||0)){const crit=dumiCritical();if(crit)points*=2;dumiHit(boss,points,crit)}if(abyssRun?.kind){raidDamageBoss(points);return}
 const a=abyssRun,b=boss;if(!a||!b||a.transitionAt||points<=0||elapsed<(b.introUntil||0))return;
 const damage=Math.min(b.hp,points);b.hp-=damage;if(a.phase===2)a.score=Math.min(1000,a.score+damage*1000/b.maxHp);
 if(!grove||elapsed>=(b.feedbackAt||0)){
  b.feedbackAt=elapsed+.1;window.DumiAudio?.play('hit');
  if(!grove){b.el.classList.remove('boss-hurt');void b.el.offsetWidth;b.el.classList.add('boss-hurt');bossPuff(b.x,b.el.offsetHeight/game.clientHeight*.5,b.c.hex)}
  bossHP()
 }
 if(b.hp>0)return;
 if(a.phase===2){DumiEncounter.defeat(b,b.x,grove?b.v/900:ground,true);boss=null;finishNativeAbyss(true,'심연의 듀라켄을 격파했습니다!');return}
 DumiEncounter.defeat(b,b.x,b.v/900,false);boss=null;$('bossHud').hidden=true;clearNativeAbyssObjects();a.phase=2;a.transitionAt=elapsed+2.5;a.nextSkill=a.transitionAt+2.2;a.crabAt=a.transitionAt+6;a.nextDrop=a.transitionAt+.6;a.nextUltimateAt=a.transitionAt+24+Math.random()*10;regionShown=-1;updateRegion();
 window.DumiAudio?.setChallenge('abyss-boss');window.DumiAudio?.play('descent');bossMessage('심연으로 내려갑니다','난파선 · 심연의 듀라켄 HP '+raidMaxHP(1875).toLocaleString('ko-KR'),2.5);immuneUntil=a.transitionAt+1;
}
function clearNativeAbyssObjects(){
 if(abyssRun){for(const q of [...abyssRun.crabs,...abyssRun.hazards,...(abyssRun.drops||[])])q.el.remove();abyssRun.crabs=[];abyssRun.hazards=[];abyssRun.drops=[]}
 for(const q of shots)q.el.remove();shots=[];
}
function finishNativeAbyss(clear,reason,afterBanner=false){
 const a=abyssRun;if(!a||a.clearPending&&!afterBanner)return;
 if(clear&&!afterBanner){
  a.clearPending=true;mode='raid-clear';clearInput();game.classList.remove('scene-paused');if(typeof resetRareField==='function')resetRareField();clearNativeAbyssObjects();window.DumiAudio?.setMode('cleared');window.DumiAudio?.setChallenge('');
  battleCues.reset();
  setTimeout(()=>{if(abyssRun===a)battleCues.victory(({giant:'거대 듀미의 습격',liquid:'액체의 침식',machine:'기계의 반란',duel:'듀엘의 수호자'})[a.kind]||'심연의 듀라켄')},850);
  setTimeout(()=>{if(abyssRun===a)finishNativeAbyss(true,reason,true)},2350);return;
 }
 const score=Math.max(0,Math.floor(a.score+1e-7)),rareRewards=DumiMarket.items.filter(o=>state.bagLoot?.[o.id]).map(o=>o.name+' × '+state.bagLoot[o.id]);
 if(a.kind==='duel'){$('duelPauseDialog')?.remove();duelRestoreVitals(a);duelCleanup(a);document.getElementById('raidMapBadge')?.remove();game.querySelectorAll('.duel-sanctuary-intro,.duel-ai-hit-fx,.duel-ultimate-art').forEach(el=>el.remove());game.style.removeProperty('--duel-map-height');game.style.removeProperty('--duel-floor-bottom');ground=a.originalGround??.857;document.body.classList.remove('duel-sanctuary-run');$('dialog').classList.remove('duel-pause-panel');const bar=$('bossBar');bar.style.removeProperty('width');bar.style.removeProperty('--left');}
 if(a.kind==='duel'&&!a.preview){
  awardSanctuary(a,clear,score)
 }
 if(typeof resetRareField==='function')resetRareField();clearNativeAbyssObjects();if(a.kind){platforms.splice(0,platforms.length,...a.originalPlatforms);drawPlatforms();game.classList.remove('raid-native','raid-'+a.kind)}abyssRun=null;runOpen=false;queueMicrotask(()=>{if(!runOpen)releaseAdventure()});game.classList.remove('abyss-native');document.body.classList.remove('abyss-native-run');$('bossPhase3').hidden=false;$('count').previousElementSibling.textContent='수집';$('kills').previousElementSibling.textContent='처치';regionShown=-1;
 if(clear){if(a.kind!=='duel')DumiRecords.advance(records,20,a.difficulty);if(!a.preview)DumiRecords.save(gameStorage,records)}window.DumiAudio?.setChallenge('');if(a.kind==='duel'){a.finishedAt=elapsed;show('ready');duelShowResult(a,clear,reason);return}show('ready');if(a.preview)popup(clear?'미리보기 완료 · 보상은 지급되지 않았어요':'미리보기 종료 · 보상은 지급되지 않았어요','#b5f2d2');else if(a.kind&&window.DumiChallenge?.completeNativeRaid)window.DumiChallenge.completeNativeRaid(a.kind,score,clear,reason,{bossDamage:a.bossDamage||0,minionPoints:a.kind==='liquid'?Math.floor(Math.min(a.kills,RAID.liquid.killGoal)*RAID.liquid.minionScore/RAID.liquid.killGoal):a.kills*10,damageTaken:a.damageTaken||0,rareRewards,difficulty:a.difficulty});else if(!a.kind&&window.DumiChallenge?.completeNativeAbyss)window.DumiChallenge.completeNativeAbyss(score,clear,reason,rareRewards,a.difficulty);else popup(clear?'듀엘의 수호자 격파 완료!':'레이드 도전 종료',clear?'#b5f2d2':'#f2d3a2');
}
const nativeAbyssPatterns=[
 {name:'심연의 소용돌이',art:'vortex',r:.10,h:.43,damage:19,warning:.95,life:2.2},
 {name:'촉수 강타',art:'tentacles',r:.075,h:.58,damage:24,warning:.85,life:.8},
 {name:'심해의 파도',art:'wave',r:.12,h:.17,damage:18,warning:.95,life:2.5},
 {name:'심연 낙하',art:'slam',r:.10,h:.65,damage:26,warning:1.05,life:.75},
 {name:'먹물 탄막',art:'ink',r:.09,h:.25,damage:15,warning:.75,life:1.5},
 {name:'먹물 구름',art:'cloud',r:.14,h:.36,damage:17,warning:.85,life:2.6}
];
// Fit the visual and collision volume to the source artwork, without stretching.
const abyssEffectAspect={vortex:525/362,tentacles:435/288,wave:480/311,slam:460/382,ink:217/58,cloud:520/369};
function fitNativeAbyssHazard(q,w,h){
 if(w<=0||h<=0)return;
 const aspect=abyssEffectAspect[q.art]||1,maxWidth=q.baseR*2*w,maxHeight=q.baseH*h;
 const width=Math.min(maxWidth,maxHeight*aspect),height=width/aspect;
 q.r=width/(2*w);q.h=height/h;q.fitW=w;q.fitH=h;
 q.el.style.width=q.r*200+'%';q.el.style.height=q.h*100+'%';
}
function nativeAbyssHazard(p,xx,d=0){
 const el=document.createElement('div');el.className='abyss-native-hazard warning'+(p.ultimate?' ultimate-hazard':'');$('stageHazards').append(el);
 const q={...p,baseR:p.r,baseH:p.h,el,x:xx,d,activate:elapsed+p.warning,until:elapsed+p.warning+p.life,live:false};
 abyssRun.hazards.push(q);fitNativeAbyssHazard(q,game.clientWidth,game.clientHeight);el.style.bottom=(1-ground)*100+'%';el.style.left=xx*100+'%';
}
function nativeAbyssCrab(){
 const a=abyssRun;if(a.crabs.length>=3)return;const el=document.createElement('div'),im=document.createElement('img');el.className='abyss-native-crab';im.src=window.DumiAbyssArt.crabLeft;im.alt='심해의 게';el.append(im);$('enemies').append(el);
 monsterCaption(el,'심해 집게게');a.crabs.push({el,x:x<.5?.91:.09,z:0,hp:Math.round(heroHP(24)*.6),fire:elapsed+1.1});
}
function nativeAbyssShot(xx,yy,d,vertical=0){projectile('bossPoison',xx,yy,d,1,vertical);const q=shots.at(-1);q.el.src=window.DumiAbyssArt.ink;q.el.classList.add('abyss-ink-shot');q.life=3;q.damage=10;}
function nativeAbyssShots(dt,w,h){
 for(let i=shots.length-1;i>=0&&abyssRun;i--){const q=shots[i];if(!q)continue;q.x+=q.d*dt*(q.kind==='leaf'?1.26:.48);q.y+=q.vertical*dt;q.life-=dt;q.el.style.left=q.x*100+'%';q.el.style.top=q.y*100+'%';
 let remove=q.life<=0||q.x<-.15||q.x>1.15||q.y<0||q.y>1.05;
 if(!remove&&q.kind==='leaf'){
 const c=abyssRun.crabs.find(e=>Math.abs(e.x-q.x)*w<e.el.offsetWidth*.45+12&&q.y>=ground-(e.el.offsetHeight+12)/h&&q.y<=ground+.025);
 if(c){c.hp-=12+playerAttackBonus();remove=true;if(c.hp<=0){c.el.remove();abyssRun.crabs.splice(abyssRun.crabs.indexOf(c),1);state.kills++}}
 else if(boss&&Math.abs(boss.x-q.x)*w<boss.el.offsetWidth*.40+12&&q.y>=ground-boss.el.offsetHeight/h&&q.y<=ground+.025){remove=true;nativeAbyssDamage(12+playerAttackBonus())}
 }else if(!remove&&Math.abs(q.x-x)*w<player.offsetWidth*.48+12&&q.y>=ground-z-player.offsetHeight/h-.02&&q.y<=ground-z+.025){remove=true;nativeAbyssHurt(q.damage||12)}
 if(remove){q.el.remove();const ix=shots.indexOf(q);if(ix>=0)shots.splice(ix,1)}
 }
}
// Fixed-HP challenge: the falling items are strictly restorative, not XP or harmful rolls.
function nativeAbyssDropKind(random=Math.random){const r=random();return r<.13?'forest':r<.64?'berry':'light'}
function spawnNativeAbyssDrop(a){
 const id=nativeAbyssDropKind(),el=document.createElement('div'),im=document.createElement('img');
 el.className='drop drop-'+id;el.setAttribute('aria-label',id==='forest'?'숲의 기운 · HP 20 회복':id==='berry'?'열매 · HP 10 회복':'빛 · HP 5 회복');im.className='orb asset';im.src='assets/vector/'+id+'.svg';im.alt='';el.append(im);$('drops').append(el);
 const xx=Math.max(.075,Math.min(.925,state.hp<70&&Math.random()<.65?x+(Math.random()-.5)*.36:.075+Math.random()*.85));
 if(a.kind==='duel'){el.classList.add('duel-recovery-drop');el.setAttribute('aria-label','회복 수정');im.src=duelArt('core');const yy=ground-.018;el.style.left=xx*100+'%';el.style.top=yy*100+'%';a.drops.push({id,el,x:xx,y:yy,speed:0,expires:elapsed+18});return}
 el.style.left=xx*100+'%';el.style.top='-6%';a.drops.push({id,el,x:xx,y:-.06,speed:.20+Math.random()*.035});
}
function updateNativeAbyssDrops(a,dt,w,h){
 if(elapsed>=a.nextDrop){if(a.kind!=='duel'||a.drops.length<3)spawnNativeAbyssDrop(a);a.nextDrop=elapsed+(a.kind==='duel'?6:2.6)+Math.random()*.8}
 const foot=(ground-z)*h,top=foot-player.offsetHeight;
 for(let i=a.drops.length-1;i>=0;i--){
  const o=a.drops[i],prev=o.y;if(a.kind==='duel')o.y=ground-.018;o.y+=o.speed*dt;o.el.style.top=o.y*100+'%';
  const radius=Math.max(8,o.el.offsetWidth*.4),hitX=Math.abs(o.x-x)*w<player.offsetWidth*.42+radius,hitY=o.y*h>=top-radius&&prev*h<=foot+radius;
  if(hitX&&hitY){const gain=Math.min(stateHpCap(state)-state.hp,o.id==='forest'?20:o.id==='berry'?10:5);state.hp+=gain;state.count=(state.count||0)+1;itemPickupFx(o);window.DumiAudio?.play('pickup');if(gain>0)popup('HP +'+gain,'#dcffac');o.el.remove();a.drops.splice(i,1)}
  else if(o.y>1.08||o.expires&&elapsed>=o.expires){o.el.remove();a.drops.splice(i,1)}
 }
}
function updateNativeAbyss(dt,w,h,prevFoot,slammed){if(abyssRun?.kind){updateNativeRaid(dt,w,h,prevFoot,slammed);return}
 const a=abyssRun;if(!a)return;
 if(bossNoticeUntil&&elapsed>=bossNoticeUntil){$('bossNotice').hidden=true;bossNoticeUntil=0}
 if(a.transitionAt){if(elapsed>=a.transitionAt){a.transitionAt=0;regionShown=-1;updateRegion();clearInput();resetRush();
 for(const q of fieldRare)q.el.remove();fieldRare=[];
 $('bossNotice').hidden=true;bossNoticeUntil=0;grove=openGrove(true);return
 }else{const p=Math.max(0,Math.min(1,1-(a.transitionAt-elapsed)/2.5)),v=p*p*(3-2*p);$('regionSky').style.setProperty('--abyss-descent',String(v));$('regionSky').style.setProperty('--abyss-dim',String(.78-.13*4*p*(1-p)));return}}
 const b=boss;if(!b)return;if(elapsed<(b.introUntil||0)){nativeAbyssBossPosition();return}
 updateNativeAbyssDrops(a,dt,w,h);
 const deep=a.phase===2,rate=deep?(b.hp<=350?.85:b.hp<=700?.95:1.08):1;
 b.d=x<b.x?-1:1;if(Math.abs(x-b.x)>.045)b.x=Math.max(.15,Math.min(.85,b.x+b.d*dt*(deep?.11:.135)/rate));nativeAbyssBossPosition();
 bossSafeLanding(b,w,b.el.offsetWidth);let contact=enemyCollision({dx:(b.x-x)*w,pw:player.offsetWidth,ew:b.el.offsetWidth*.84,prevFoot,foot:(ground-z)*h,enemyTop:ground*h-b.el.offsetHeight*.8,playerTop:(ground-z)*h-player.offsetHeight,ground:ground*h,descending:vy<=0});
 if(contact!=='side')b.contactStunRolled=false;
 if(contact==='stomp'&&!slammed&&(ground-z)*h>prevFoot+.05){bossStompAttack(b,w,b.el.offsetWidth,b.el.offsetHeight/h*.8,16)}
 else if(contact==='side'&&!rushTravel())bossContactHit(b,'bossAttack',deep?16:10);
 if(!abyssRun||a.transitionAt)return;
 if(elapsed>=a.nextSkill){
 if(!deep){a.nextSkill=elapsed+2.8}
 else{const ultimate=elapsed>=a.nextUltimateAt,base=ultimate?nativeAbyssPatterns.find(v=>v.art==='slam'):nativeAbyssPatterns[a.skill++%nativeAbyssPatterns.length],p=ultimate?{...base,damage:base.damage*2,warning:2.1,ultimate:true}:base;if(ultimate)a.nextUltimateAt=elapsed+p.warning+28+Math.random()*10;bossMessage(ultimate?'필살기 · '+p.name:p.name,ultimate?'2배 피해! 위험 범위에서 벗어나세요.':'위험 범위에서 벗어나세요!',p.warning+1);b.el.classList.add('boss-aiming');
 if(p.art==='wave')nativeAbyssHazard(p,b.x,b.d);else if(p.art==='tentacles'){for(const xx of [x,x-.21,x+.21])nativeAbyssHazard(p,Math.max(.09,Math.min(.91,xx)))}else if(p.art==='ink'){nativeAbyssHazard(p,x);for(let i=0;i<3;i++)nativeAbyssShot(b.x,ground-.12-i*.09,b.d,(i-1)*.13)}else nativeAbyssHazard(p,Math.max(.12,Math.min(.88,x)));
 a.nextSkill=elapsed+(p.warning+p.life+1.45)*rate;}
 }
 if(deep&&elapsed>=a.crabAt){nativeAbyssCrab();a.crabAt=elapsed+7.2*rate}
 for(let i=a.hazards.length-1;i>=0;i--){const q=a.hazards[i];if(q.fitW!==w||q.fitH!==h)fitNativeAbyssHazard(q,w,h);if(elapsed>=q.until){q.el.remove();a.hazards.splice(i,1);continue}if(elapsed>=q.activate){if(!q.live){q.live=true;q.el.classList.remove('warning');q.el.style.backgroundImage='url("'+window.DumiAbyssArt[q.art]+'")';b.el.classList.remove('boss-aiming')}if(q.d){q.x+=q.d*dt*.42;q.el.style.left=q.x*100+'%'}if(Math.abs(q.x-x)<q.r+player.offsetWidth/w*.22&&z<q.h){if(q.art==='vortex')x+=(q.x-x)*dt*1.5;nativeAbyssHurt(q.damage);if(!abyssRun)return}}}
 for(let i=a.crabs.length-1;i>=0;i--){const c=a.crabs[i],d=x<c.x?-1:1;c.x+=d*dt*.16;c.el.style.left=c.x*100+'%';c.el.style.bottom=(1-ground)*100+'%';c.el.style.setProperty('--abyss-facing',d<0?1:-1);
 if(elapsed>=c.fire){nativeAbyssShot(c.x,ground-.04,d);c.fire=elapsed+2.8}
 if(Math.abs(c.x-x)*w<(c.el.offsetWidth+player.offsetWidth)*.32&&z<c.el.offsetHeight/h){if(vy<0&&prevFoot<ground*h-c.el.offsetHeight*.45||rushTravel()||slammed){c.el.remove();a.crabs.splice(i,1);state.kills++;if(!rushTravel()){vy=.65;grounded=false}}else nativeAbyssHurt(10);if(!abyssRun)return}}
 nativeAbyssShots(dt,w,h);
}
function nativeAbyssUI(){if(abyssRun?.kind){raidUI();return}
 const a=abyssRun;if(!a)return;
 setText($('chapter'),'보스전 · '+(a.phase===2?'심연의 난파선':'햇살의 난파선'));
 setText($('goal'),grove?'이동 방향키  ·  점프 Space  ·  공격 R':a.transitionAt?'심연의 듀라켄이 깨어납니다':a.phase===2?'심연의 듀라켄을 물리치세요':'듀라켄을 물리치고 심연에 진입하세요');
 $('count').previousElementSibling.textContent='심연 점수';setText($('count'),Math.floor(a.score+1e-7));$('kills').previousElementSibling.textContent='처치';
 $('attack').disabled=mode!=='running';setText($('skillLabel'),doomLabel());setText($('passive'),'심연 도전 · '+(a.revived?'소생 사용 완료':'소생 1회 보유'));$('doubleJumpStatus').hidden=false;
 for(const id of ['spirit','gearInspect','whaleSkill'])$(id).disabled=true;$('bagInspect').disabled=true;
}


document.addEventListener('dumi-settings-open',()=>{if(mode==='running')show('paused')});

function mapConfig(n){return newMaps[n]?{...baseMapConfig(7),...newMaps[n]}:baseMapConfig(n)}

;
;window.DumiTreasure=(()=>{
 const names=['동전주머니','숲빛 페리도트','파도 사파이어','별빛 자수정','노을 루비','새벽 다이아몬드']
 const prices=[0,500,1000,2000,3500,5000]
 const art=names.map((_,i)=>'/assets/item-art/gem-'+i+'.webp')
 function roll(r=Math.random()){return r<.001?0:r<.003?1:r<.0045?2:r<.0054?3:r<.00585?4:r<.006?5:null}
 function credit(i,n,bp){
  const id='rareGem'+i,old=records.fieldBag?.[id]||0
  if(!Number.isSafeInteger(old)||old+n<0||old+n>999999||(records.bp||0)+bp>1e8)return false
  const copy={...records,fieldBag:{...records.fieldBag},fieldSeen:{...records.fieldSeen},bp:(records.bp||0)+bp}
  if(i)copy.fieldBag[id]=old+n
  if(!DumiRecords.save(gameStorage,copy))return false
  Object.assign(records,copy)
  const el=document.getElementById('bpCount');if(el)el.textContent=copy.bp.toLocaleString('ko-KR')
  return true
 }
 function take(i){
  if(!Number.isInteger(i)||!names[i])return
  const bp=i?0:5000+Math.floor(Math.random()*5001)
  if(!credit(i,i?1:0,bp))return
  const log=state.treasures??={}
  log[i]=(log[i]||0)+1
  return names[i]+(i?' +1':' +'+bp.toLocaleString('ko-KR')+' BP')
 }
 function sell(i,n){return !!prices[i]&&Number.isSafeInteger(n)&&n>0&&credit(i,-n,n*prices[i])}
 return {roll,take,sell,names,prices,art}
})()
;function marketSaleQuote(r,id,n,price){
 const count=r.fieldBag?.[id],bp=Number(r.bp)||0;
 if(!Number.isSafeInteger(count)||!Number.isSafeInteger(n)||n<=0||n>count||!Number.isSafeInteger(price)||price<=0||!Number.isSafeInteger(bp)||bp<0||!Number.isSafeInteger(n*price)||bp+n*price>100000000)return null;
 return {...r,bp:bp+n*price,fieldBag:{...r.fieldBag,[id]:count-n},fieldSeen:{...r.fieldSeen,[id]:true}};
}
const DumiBag=(()=>{
 // Legacy generic scrolls are intentionally excluded from the live bag.
 const titles={}
 let panel=null,lastFocus,timer,saleDismiss=null
 function collect(){return ''}
 function close(){
  if(!panel)return
  clearInterval(timer);saleDismiss?.(false);panel.close?.();panel.remove();panel=null;lastFocus?.focus?.()
 }
 function open(extra=0,merchant=false){
  if(merchant&&(mode!=='ready'||runOpen||window.DumiSave?.isBusy()||window.DumiSave?.isRestoring?.()))return;
  if(panel){close();return}
  lastFocus=document.activeElement

  const field=mode==='forest-run',live=mode==='running'||mode==='paused'
  const frame=field?document.querySelector('dialog[open] iframe'):null
  const combat=!!frame||mode==='running'
  const d=panel=document.createElement(combat?'div':'dialog')
  d.id='dyumiBag';d.setAttribute('aria-label',merchant?'거래소':'아이템 보관함')
  d.style.cssText='position:fixed;inset:0;margin:auto;padding:0;width:min(390px,94vw);max-height:94dvh;border:2px solid #c7ab64;border-radius:19px;background:linear-gradient(145deg,#174f42,#082922);color:#fff5da;box-shadow:0 15px 56px #001e2977;overflow:auto;touch-action:pan-y'
  if(combat){
   d.setAttribute('role','region')
   d.style.cssText+=';z-index:2147483646;inset:clamp(54px,20vh,150px) auto auto 12px;margin:0;width:min(310px,56vw);max-height:55dvh;pointer-events:auto'
   d.onpointerdown=e=>{if(e.pointerType==='mouse')e.preventDefault();e.stopPropagation()}
   d.onclick=()=>{if(!saleDismiss)frame?.focus()}
  }
  ;(frame?.parentElement||document.body).append(d)

  const wrap=document.createElement('div');d.append(wrap)
  const sh=wrap.attachShadow({mode:'open'})
  sh.innerHTML=`<style>
${document.getElementById('fortune-close-skin')?.textContent || ''}

  *{box-sizing:border-box;touch-action:pan-y}main{font:600 13px system-ui,sans-serif;letter-spacing:-.03em;text-align:left}
  header,nav,footer,section{display:flex;align-items:center;justify-content:space-between;gap:5px}
  header{padding:12px 16px 8px;font-size:18px}button{font:inherit;color:inherit;cursor:pointer;border:0;background:none;border-radius:9px;padding:9px 6px}
  header button{background:#ffffff18;width:33px;padding:5px}
  nav{padding:0 10px 10px}nav button{flex:1;min-width:0;font-size:clamp(10px,2.8vw,12px);white-space:nowrap;padding:9px 3px;color:#dcebe2}nav .on{background:#ffdf8c;color:#263e32}
  article{background:#fff9e9;color:#243f37;padding:12px}section{font-size:12px;margin-bottom:10px}
  .grid{display:grid;grid-template-columns:repeat(5,1fr);gap:5px;max-height:min(254px,39dvh);overflow-y:auto}
  .grid>*{position:relative;aspect-ratio:1;background:#ede5d2;border:1px solid #dbd1b9;border-radius:10px;min-width:0;padding:0}
  .grid .on{border-color:#137f70;background:#c6efdb;box-shadow:inset 0 0 0 1px #137f70}
  i,img{display:block;width:78%;height:78%;margin:auto;object-fit:contain}
  small{position:absolute;right:1px;bottom:1px;background:#152f32e6;color:white;border-radius:5px;font:bold 12px system-ui;padding:1px 4px}
  .note{margin-top:10px;font-size:12px;line-height:1.6;min-height:40px}strong{display:block;font-size:14px}
  footer{padding:12px 16px;color:#c3e7d8}footer b{color:#ffdd84;font-size:17px}
  @media(max-height:490px){.grid{max-height:29dvh;grid-template-columns:repeat(6,1fr)}header,footer{padding:5px 12px}article{padding:7px 10px}.note{margin-top:4px}nav{padding-bottom:4px}}
  main{background:transparent;box-shadow:none;padding:5px}
  header{color:#ffe6a1}header:before{content:'◆';color:#69eac4;margin-right:6px}header button{margin-left:auto}
  article{background:#0a2827;color:#fff6d5;border:1px solid #ad985c;border-radius:12px}
  .grid>*{background:linear-gradient(#28564d,#143934);border-color:#517164}
  .grid .on{background:#285e4e;border-color:#ffdc83;box-shadow:inset 0 0 8px #fadc6c55}
  .grid{max-height:25dvh}.note{color:#b6dfd3}strong{color:#ffdf91}
  footer{padding:8px;font-size:11px;flex-wrap:wrap}footer b{font-size:15px}
  @media(max-height:520px){header,nav,article,footer{padding:3px 6px}section{display:none}.grid{max-height:14vh}.note{min-height:0;margin:2px;font-size:10px}strong{font-size:11px}button{padding:4px}}
  /* Shared fortune-panel action treatment. */
  main nav{margin:3px 6px 10px;padding:4px;background:#0a2c27;border:1px solid #52786b;border-radius:11px}
  main nav button{color:#bad7c9;border:1px solid transparent;border-radius:8px}
  main nav button.on{color:#ffe7a8;background:linear-gradient(#387767,#225447);border:1px solid #8eb5a4;box-shadow:inset 0 1px #bbdcc73d}
  .bag-actions{display:flex;gap:6px;margin-top:8px}
  .bag-actions button,.sale-ok{flex:1;min-height:40px;padding:7px 8px;font:800 12px/1.25 Pretendard,system-ui,sans-serif;border:1px solid #ffe5a2;border-radius:10px;color:#16382d;background:linear-gradient(#fff6c5,#ffdc75 52%,#eaaa40);box-shadow:inset 0 -2px #b97b32,0 2px #805632;touch-action:manipulation}
  .bag-actions button.secondary{background:linear-gradient(#367766,#24564a 50%,#143b32);border-color:#8ab3a3;color:#fff2c7;box-shadow:inset 0 -2px #527e6d,0 2px #805632}
  .bag-actions button:active,.sale-ok:active{filter:brightness(.93)}
  .bag-actions button:focus-visible,.sale-ok:focus-visible{outline:2px solid #b1ffdf;outline-offset:2px}
  .sale-pop{position:fixed;inset:0;margin:auto;width:min(318px,88vw);max-width:88vw;max-height:94dvh;box-sizing:border-box;overflow:auto;border:2px solid #c7ab64;border-radius:17px;background:linear-gradient(145deg,#195345,#0b3029);color:#fff5da;padding:17px;text-align:center;font:650 13px/1.4 Pretendard,system-ui,sans-serif;box-shadow:0 15px 45px #001c1c99;overscroll-behavior:contain}
  .sale-pop:not([open]){display:none!important}
  .sale-pop::backdrop{background:#041e1abf}
  .sale-pop[open]{animation:sale-enter .22s ease-out both}
  .sale-pop h2{color:#ffe6a1;font-size:21px;letter-spacing:-.035em;margin:0 0 12px;font-weight:850}
  .sale-item{display:grid;grid-template-columns:52px minmax(0,1fr);align-items:center;gap:10px;padding:10px;background:#0a2c28;border:1px solid #688b76;border-radius:11px;text-align:left}
  .sale-item img{width:52px;height:52px;margin:0;object-fit:contain;filter:drop-shadow(0 3px 3px #001c18)}
  .sale-item strong{font-size:14px;color:#fff1c9;overflow-wrap:anywhere}
  .sale-item span{font-size:11px;color:#bedacf}
  .sale-bp{padding:12px 0;margin-top:5px;color:#c3e3d5;font-size:12px}
  .sale-bp b{display:block;font-size:26px;color:#ffdf8b;font-variant-numeric:tabular-nums;line-height:1.1;margin-top:4px}
  .sale-balance{display:flex;justify-content:space-between;gap:8px;border-top:1px solid #77968866;padding:9px 0 12px;color:#c2dbcf;font-size:12px}
  .sale-balance b{color:#ffe5a1;font-variant-numeric:tabular-nums}
  .sale-ok{width:100%;font-size:14px}
  @keyframes sale-enter{from{opacity:0;transform:scale(.97) translateY(5px)}to{opacity:1;transform:none}}
  @media(prefers-reduced-motion:reduce){.sale-pop[open]{animation:none}}
  @media(max-height:430px){.sale-pop{padding:10px}.sale-pop h2{font-size:17px;margin-bottom:7px}.sale-item{padding:5px;grid-template-columns:40px 1fr}.sale-item img{width:40px;height:40px}.sale-bp{padding:6px 0}.sale-bp b{font-size:22px}.sale-balance{padding:6px 0}.sale-ok{min-height:35px}}
  main .bag-tools{display:flex;gap:6px;margin-bottom:9px;align-items:center}
  .bag-tools input{flex:1;min-width:0;width:0;background:#08231f;border:1px solid #598778;border-radius:8px;color:#fff3c4;font:inherit;font-size:16px;padding:8px;color-scheme:dark}
  .bag-tools input::placeholder{color:#a3c7b8;font-size:13px}
  .bag-tools button{min-height:38px;color:#fee6a2;border:1px solid #967e4f;background:#164437}
  .bag-tools button[aria-pressed=true]{background:#ffe39d;color:#16392e}
  main article section{display:flex;margin:0 0 6px;color:#c2e7d5}
  .grid>div{opacity:.42}.grid button.on{background:radial-gradient(#478568,#153f35)}
  .note:not(:empty){border-top:1px solid #ffffff24;padding-top:5px}
  </style><main><header>아이템 보관함<button aria-label="닫기">×</button></header><nav></nav><article><section></section><div class="grid"></div><div class="note"></div></article><footer>보유 BP <b></b><span></span></footer></main><dialog class="sale-pop" aria-modal="true" aria-labelledby="saleHeading"><h2 id="saleHeading">판매되었습니다.</h2><div class="sale-item"><img alt=""><div><strong></strong><span></span></div></div><div class="sale-bp">획득 BP<b></b></div><div class="sale-balance">보유 BP<b></b></div><button type="button" class="sale-ok">확인</button></dialog>`
  const find=s=>sh.querySelector(s),fmt=n=>n.toLocaleString('ko-KR')
  find('header button').onclick=close
  if(merchant){find('header').firstChild.textContent='거래소';DumiMarket.bossItems();}
  const salePop=find('.sale-pop');
  function showSale(o,quantity,bp){
   if(saleDismiss)return;
   const icon=salePop.querySelector('img');icon.src=o.art||'/assets/item-art/gem-0.webp';
   salePop.querySelector('.sale-item strong').textContent=o.name;
   salePop.querySelector('.sale-item span').textContent=fmt(quantity)+'개 판매';
   salePop.querySelector('.sale-bp b').textContent='+'+fmt(bp)+' BP';
   salePop.querySelector('.sale-balance b').textContent=fmt(records.bp||0)+' BP';
   const entry=sh.activeElement;
   saleDismiss=(restore=true)=>{
    if(salePop.open){try{salePop.close()}catch{salePop.removeAttribute('open')}}
    find('main').inert=false;saleDismiss=null;
    if(restore)(entry?.isConnected?entry:find('.grid button')||find('header button'))?.focus({preventScroll:true})
   };
   salePop.querySelector('.sale-ok').onclick=()=>saleDismiss?.();
   salePop.oncancel=e=>{e.preventDefault();e.stopPropagation();saleDismiss?.()};
   find('main').inert=true;
   try{salePop.showModal()}catch{salePop.setAttribute('open','')}
   salePop.querySelector('.sale-ok').focus({preventScroll:true});
   window.DumiAudio?.play('pickup');
  }
  let items=[],current='전체',stamp='',selected,query='',byCount=false
  if(!combat){
   const tools=document.createElement('div');tools.className='bag-tools'
   tools.innerHTML='<input type="search" placeholder="아이템 이름 검색" aria-label="아이템 이름 검색"><button type="button" aria-pressed="false">수량순</button>'
   find('article').prepend(tools)
   tools.firstChild.oninput=e=>{query=e.target.value.replaceAll(' ','').toLowerCase();tab(current)}
   tools.lastChild.onclick=e=>{byCount=!byCount;e.currentTarget.setAttribute('aria-pressed',String(byCount));tab(current)}
  }
  function sync(){
   const pending=field?(frame?.contentWindow?.forestResult?.().bp??extra):live&&!state.fieldSession?(state.mobRolls||[]).reduce((a,b)=>a+b,0):0
   const gained=field?pending:live?(state.fieldSession?.bp??(pending+(state.bossPaidBP||0))):0
   find('footer b').textContent=fmt(Math.min(100000000,(records.bp||0)+(state.fieldSession?0:pending)))
   find('footer span').textContent=live||field?'전투 +'+fmt(gained)+' BP':matchMedia('(pointer:coarse)').matches?'':'I 키로 닫기'
   const scrolls=window.forestAlbum?.inventory()||[]
   const treasure=window.DumiTreasure
   const pieces=DumiGuardians.materialInventory(records)
   const plans=window.DumiImpact.inventory(records),gearMaterials=window.DumiEquipment?.inv(records)||[]
   const key=JSON.stringify([scrolls,records.fieldBag,plans,pieces.map(g=>[g.id,g.pieces])])
   if(stamp===key)return
   stamp=key;items=[...scrolls.map(o=>({...o,art:o.art||'/assets/item-art/scroll.webp'})),...plans,...gearMaterials]
   for(let j=1;j<=5;j++){
    const i='rareGem'+j,n=records.fieldBag?.[i]||0
    if(n>0)items.push({i,n,gem:j,group:'보석',name:treasure.names[j],art:treasure.art[j],desc:'개당 '+fmt(treasure.prices[j])+' BP'})
   }
   const ticketCount=records.fieldBag?.['duel-guardian-ticket']||0;if(ticketCount>0)items.push({i:'duel-guardian-ticket',n:ticketCount,group:'전리품',name:'듀엘의 수호자 입장권',art:'/assets/item-art/duel-ticket.webp',desc:'듀엘의 수호자 레이드 입장에 1장 필요 · 최종 보스 격파 시 노멀 2%, 히어로 4%, 레전드 6% 확률로 획득'});
   for(const [i,name,price,art,kind] of [['duel-guardian-ore','듀엘 수호의 원석',500000,'/assets/item-art/duel-ore.webp','ore'],['duel-guardian-spiritstone','듀엘 수호의 정령석',2000000,'/assets/item-art/duel-spirit.webp','spirit']]){
    const n=records.fieldBag?.[i]||0;if(n>0)items.push({i,n,group:'전리품',name,art,duelRelic:kind,price,desc:'판매 '+fmt(price)+' BP · 사용 시 영구 능력치 증가'})
   }
   for(const g of pieces)items.push({name:g.material,n:g.pieces,i:'guardian-piece-'+g.id,group:'전리품',desc:g.owned?g.name+(g.level>=10?' · 최대 강화 완료':' 강화 재료 · 1개로 1레벨 상승'):g.name+' 확정 소환 재료 · '+g.pieces+' / '+g.need,art:g.materialArt})
   if(!merchant)for(const o of DumiRecords.companions){
    const n=records.fieldBag?.[o.id]||0,key='spirit:'+o.id
    if(n>0)items.push({i:o.id,n,art:o.art,group:'강화',name:o.name,desc:'듐임팩터 · 강화 +'+(records.impactRanks?.[key]||0)+(records.impactPartner===key?' · 전투 소환 지정됨':' · 소환 가능'),partner:key})
   }
   if(merchant){
    const known=new Map(items.map(o=>[o.i,o]));
    for(const o of DumiMarket.items){
     const n=Number(records.fieldBag?.[o.id])||0;
     if(!n||!Number.isSafeInteger(o.price)||o.price<=0||o.id.startsWith('duel-guardian-'))continue;
     const prev=known.get(o.id);
     if(prev){if(!prev.gem){prev.marketPrice=o.price;prev.desc+=' · 개당 '+fmt(o.price)+' BP'}continue}
     const row={i:o.id,n,name:o.name,art:o.art,group:'전리품',desc:'개당 '+fmt(o.price)+' BP',marketPrice:o.price};items.push(row);known.set(o.id,row)
    }
    items=items.filter(o=>o.gem||o.duelRelic||o.marketPrice);
   }
   tab(current)
  }
  function tab(group){
   current=group
   for(const b of find('nav').children)b.classList.toggle('on',b.textContent===group)
   const list=items.filter(o=>(group==='전체'||o.group===group)&&(!query||o.name.replaceAll(' ','').toLowerCase().includes(query)))
   if(byCount)list.sort((a,b)=>b.n-a.n)
   const grid=find('.grid'),note=find('.note')
   grid.replaceChildren();grid.scrollTop=0
   find('section').textContent=group+' · '+list.length+'종 · '+fmt(list.reduce((sum,o)=>sum+Number(o.n),0))+'개'
   note.textContent=query&&!list.length?'검색 결과가 없어요. 이름이나 분류를 확인해 주세요.':merchant?(list.length?'판매할 아이템을 선택하세요.':'판매할 아이템이 없어요.'):'아직 획득한 아이템이 없어요.'
   for(const o of list){
    const b=document.createElement('button'),icon=document.createElement(o.art?'img':'i'),n=document.createElement('small')
    if(o.art)icon.src=o.art
    else{lootIcon(icon,o.i);icon.style.backgroundImage='url('+battleDropArt+')'}
    n.textContent=fmt(o.n);b.title=o.name+' × '+fmt(o.n);b.setAttribute('aria-label',o.name+' '+o.n+'개')
    if(o.hue!=null){if(!o.art){lootIcon(icon,15);icon.style.backgroundImage='url('+battleDropArt+')'}icon.style.filter='hue-rotate('+o.hue+'deg) saturate(1.12)'}b.dataset.item=o.i;b.append(icon,n);grid.append(b)
    b.onclick=()=>{
     selected=o.i;grid.querySelector('.on')?.classList.remove('on');b.classList.add('on')
     const title=document.createElement('strong');title.textContent=o.name+' × '+fmt(o.n)+(o.got?' · 이번 전투 +'+o.got:'')
     note.replaceChildren(title,document.createTextNode(o.desc))
     if(o.partner&&mode==='ready'&&!runOpen){
      const row=document.createElement('div'),btn=document.createElement('button')
      row.className='bag-actions';btn.textContent='정령 소환 · 강화'
      btn.onclick=()=>{close();DumiImpact.open(o.partner)}
      row.append(btn);note.append(row)
     }
     if(o.marketPrice){
      const row=document.createElement('div');row.className='bag-actions';
      for(const quantity of o.n>1?[1,o.n]:[1]){
       const btn=document.createElement('button'),value=quantity*o.marketPrice;
       btn.className=quantity===1&&o.n>1?'secondary':'';
       btn.textContent=(quantity===1?'1개':'전부')+' · '+fmt(value)+' BP 판매';
       btn.onclick=()=>{
        if(!btn.isConnected||saleDismiss||mode!=='ready'||runOpen||window.DumiSave?.isBusy()||window.DumiSave?.isRestoring?.())return;
        const next=marketSaleQuote(records,o.i,quantity,o.marketPrice);
        if(!next||!DumiRecords.save(gameStorage,next)){btn.textContent='보유 수량·BP 한도 또는 저장 상태 확인';return}
        Object.assign(records,next);const hud=document.getElementById('bpCount');if(hud)hud.textContent=fmt(next.bp);
        sync();showSale(o,quantity,value);
       };row.append(btn)
      }note.append(row)
     }
     if(o.duelRelic){
      const row=document.createElement('div');row.className='bag-actions';
      const sell=document.createElement('button');sell.textContent='1개 판매 · '+fmt(o.price)+' BP';sell.className='';
      sell.onclick=()=>{
       if(combat||saleDismiss||!sell.isConnected||!(records.fieldBag?.[o.i]>0)||merchant&&(mode!=='ready'||runOpen||window.DumiSave?.isBusy()||window.DumiSave?.isRestoring?.()))return;
       const before=Number(records.bp)||0;
       if(before+o.price>100000000){sell.textContent='BP 보유 한도 초과';return}
       const next={...records,fieldBag:{...records.fieldBag},bp:before+o.price};
       next.fieldBag[o.i]--;
       if(!DumiRecords.save(gameStorage,next)){sell.textContent='저장 실패';return}
       Object.assign(records,next);const hud=document.getElementById('bpCount');if(hud)hud.textContent=fmt(next.bp);
       sync();showSale(o,1,o.price);
      };
      const use=document.createElement('button');use.textContent='영구 능력치 적용';use.className='secondary';
      use.onclick=()=>{if(combat||!o.n){use.textContent='마을에서만 사용 가능';return}const next={...records,fieldBag:{...records.fieldBag}};next.fieldBag[o.i]=Math.max(0,(next.fieldBag[o.i]||0)-1);if(o.duelRelic==='ore')next.duelOreUsed=(next.duelOreUsed||0)+1;else next.duelSpiritstoneUsed=(next.duelSpiritstoneUsed||0)+1;if(!DumiRecords.save(gameStorage,next)){use.textContent='저장 실패';return}Object.assign(records,next);sync();find('section').textContent=o.name+' 사용 완료 · 영구 능력치 적용'};
      row.append(sell);if(!merchant)row.append(use);note.append(row)
     }
     if(o.gem){
      const row=document.createElement('div');row.className='bag-actions'
      for(const count of o.n>1?[1,o.n]:[1]){
       const btn=document.createElement('button'),value=window.DumiTreasure.prices[o.gem]*count
       btn.className=count===1&&o.n>1?'secondary':''
       btn.textContent=(count===1?'1개':'전부')+' · '+fmt(value)+' BP 판매'
       btn.onclick=()=>{
        if(!btn.isConnected||saleDismiss||merchant&&(mode!=='ready'||runOpen||window.DumiSave?.isBusy()||window.DumiSave?.isRestoring?.()))return
        if(!window.DumiTreasure.sell(o.gem,count)){btn.textContent='BP 한도 또는 저장 상태 확인';return}
        sync();showSale(o,count,value)
       }
       row.append(btn)
      }
      note.append(row)
     }
    }
   }
   ;(grid.querySelector('[data-item="'+selected+'"]')||grid.firstChild)?.click()
   while(grid.children.length<(combat?10:15))grid.append(document.createElement('div'))
  }
  for(const name of merchant?['전체','전리품','보석','강화']:['전체','전리품','보석','소환서','강화']){
   const b=document.createElement('button');b.textContent=name;b.onclick=()=>tab(name);find('nav').append(b)
  }
  sync();if(combat){timer=setInterval(sync,200);frame?.focus()}else{d.oncancel=e=>{e.preventDefault();close()};d.showModal()}
 }
 window.addEventListener('keydown',e=>{
  if(panel&&e.composedPath()[0]?.matches?.('input[type=search]'))return
  if(e.ctrlKey||e.altKey||e.metaKey||e.target.closest?.('input,textarea,[contenteditable=true]'))return
  if(e.code==='KeyI'||panel&&e.code==='Escape'){
   e.preventDefault();e.stopImmediatePropagation()
   if(!e.repeat){if(saleDismiss)saleDismiss();else if(panel)close();else if(mode==='forest-run')document.querySelector('dialog[open] iframe')?.contentWindow?.openFieldBag?.();else open()}
  }else if(panel&&mode!=='running'&&mode!=='forest-run')e.stopImmediatePropagation()
 },true)
 const bp=document.querySelector('.bp-hud')
 if(bp){bp.style.cursor='pointer';bp.title='아이템 보관함 (I)';bp.onclick=()=>open()}
 return {open,close,collect,titles,get active(){return !!panel}}
})()
window.DumiBag=DumiBag

