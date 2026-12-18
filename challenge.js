(function(root){
'use strict';
const W=1280,H=720,G=596,JG=H*.857,JGRAV=H*2.25,JUMP=H*1.04,PLAYER_W=74*root.DumiRules.actorScale,HOUR=3600000, types=['abyss','journey','catch',...Object.keys(root.DumiRaids||{})], A={...(root.DumiChallengeArt||{}),...(root.DumiAbyssArt||{})}, keynames={abyss:'심연의 듀라켄',journey:'듀미의 여행',catch:'보물 뽑기'};
const raids=root.DumiRaids||{},unitFor=k=>raids[k]?' 점':k==='abyss'?' 피해':' m';for(const [k,v] of Object.entries(raids)){keynames[k]=v.name;A[k+'Banner']='assets/raids/'+k+'-banner-v114.webp'}
A.catchBanner='assets/catch-banner.webp';A.seaLegacy=root.DumiChallengeArt?.sea;A.wreckLegacy=root.DumiChallengeArt?.wreck;
const limit=k=>k==='journey'?10:k==='catch'?5:2;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)), integer=(v,max=1e8)=>clamp(Math.floor(Number(v)||0),0,max);
function normalize(r,now=Date.now()){
 const c=r.hiddenChallenges&&typeof r.hiddenChallenges==='object'?r.hiddenChallenges:{};
 for(const k of types){const o=c[k]&&typeof c[k]==='object'?c[k]:{};c[k]={attempts:(Array.isArray(o.attempts)?o.attempts:[]).filter(x=>Number.isFinite(x)&&x<=now&&x>now-HOUR).sort((a,b)=>a-b).slice(-limit(k)),best:integer(o.best,k==='abyss'?1000:1e8),runs:integer(o.runs),clears:integer(o.clears),heroClears:integer(o.heroClears),history:(Array.isArray(o.history)?o.history:[]).filter(x=>x&&Number.isFinite(x.at)).slice(0,12)}}
 r.hiddenChallenges=c;return c;
}
function quota(r,k,now=Date.now()){const o=normalize(r,now)[k];return {left:limit(k)-o.attempts.length,wait:o.attempts.length?Math.max(0,o.attempts[0]+HOUR-now):0}}
function enter(r,k,now=Date.now()){if(!types.includes(k)||!quota(r,k,now).left)return false;normalize(r,now)[k].attempts.push(now);return true}
const DOUBLE_JUMP_M=200,PIT_START_M=300,BP_PICKUP=15,JOURNEY_ITEM_RADIUS=31,JOURNEY_GOAL=900,JOURNEY_ENEMY_DENSITY=2.25;
function journeyReward(distance){return Math.floor(integer(distance)/2)}
function journeyGapAt(x){const start=160+PIT_START_M*12,cycle=1080;if(x<start)return null;const n=Math.floor((x-start)/cycle),left=start+n*cycle,width=Math.min(320,185+n*12);return x<left+width?{left,right:left+width}:null}
function raidReward(score,clear,quit=false){score=integer(score,1e8);return {bp:Math.floor(score*.65)+Math.min(40,Math.floor(score/3))+(clear?450:0),shards:clear?6:score>=650?4:score>=400?3:score>=200?2:score>=60?1:0,tickets:quit?0:clear?4:score>=600?2:score>=200?1:0}}
function abyssReward(damage,clear,quit=false){return raidReward(integer(damage,1000),clear,quit)}
function finishRecord(r,k,score,clear,loot,now=Date.now(),difficulty='normal'){const o=normalize(r,now)[k];score=integer(score,k==='abyss'?1000:1e8);o.best=Math.max(o.best,score);o.runs++;if(clear){
 const n=21+['machine','giant','liquid','abyss'].indexOf(k);
 if(n>=21&&difficulty!=='easy')loot.relicQty=root.DumiRecords.rollRelic(r,n,root.DumiRecords.rewardMultiplier({difficulty})===2);
 o.clears++;if(n>=21&&difficulty!=='easy')DumiGrowth.drop(r,k);if(difficulty==='hero')o.heroClears++}o.history.unshift({at:now,score,clear,difficulty,relicQty:loot.relicQty||0,bp:integer(loot.bp),shards:integer(loot.shards),tickets:integer(loot.tickets),...(k==='catch'?{reward:loot.reward||'',seconds:integer(loot.seconds)}:{})});o.history=o.history.slice(0,12);}
const clock=ms=>{let sec=Math.ceil(ms/1000);return String(Math.floor(sec/60)).padStart(2,'0')+':'+String(sec%60).padStart(2,'0')};
let challengeDifficulty='normal',reserving=false,bridge,dialog,view,canvas,ctx,state,frame=0,last=0,menuTimer=0,request=0,held=new Set(),images={},rankKind='abyss';
const img=(name,url)=>{let i=new Image();i.src=url;images[name]=i};for(const [k,v] of Object.entries(A))if(v)img(k,v);
function init(h){bridge=h;img('playerRight','assets/vector/dumi-0-5.svg');img('playerLeft','assets/vector/dumi-0-2.svg');img('field','assets/vector/field.svg');for(const [color,variants] of Object.entries(root.DumiCatchArt||{}))variants.forEach((svg,i)=>img('catch-'+color+'-'+i,'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg)));for(let n=0;n<3;n++){img('enemy'+n,'assets/vector/enemy-'+n+'-2.svg');img('shooter'+n,'assets/vector/shooter-'+n+'-2.svg')}if(root.DumiDuvkItems){img('shard',root.DumiDuvkItems.shard);img('ticket',root.DumiDuvkItems.ticket)}
 dialog=document.createElement('dialog');dialog.id='hiddenChallenge';dialog.setAttribute('aria-label','히든 챌린지');document.body.append(dialog);
 dialog.addEventListener('cancel',e=>{e.preventDefault();if(view==='play'){if(state?.paused)resumeChallenge();else askExit()}else close()});dialog.addEventListener('click',e=>{if(e.target===dialog&&view!=='play'){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)close()}});
 document.addEventListener('keydown',e=>{if(!dialog.open||(e.target.closest?.('dialog')&& !dialog.contains(e.target))||e.defaultPrevented)return;if(['Escape','ArrowLeft','ArrowRight','ArrowUp','ArrowDown',' ','a','d','w','r','h','A','D','W','R','H','s','S'].includes(e.key)){if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();if(!e.repeat){if(view==='play'){if(state?.paused)resumeChallenge();else askExit()}else close()}return;}if(view!=='play'||state?.paused)return;if(state?.kind==='catch')return;e.preventDefault();e.stopImmediatePropagation();const k=mapKey(e.key);if(k){held.add(k);if(!e.repeat&&['left','right'].includes(k))changeLane(k);if(k==='jump'&&!e.repeat)jump();if(state?.kind==='abyss'&&k==='down'&&!e.repeat)dropPlatform();if(k==='heal'&&!e.repeat)heal();if(k==='attack'&&!e.repeat&&state?.kind==='abyss'&&!state.paused)attack()}}},true);
 document.addEventListener('keyup',e=>{if(!dialog.open)return;const k=mapKey(e.key);if(k){held.delete(k);e.stopImmediatePropagation()}},true);
 setInterval(()=>{if(document.querySelector('[data-hc-quota]'))tickCards()},1000);root.addEventListener('blur',()=>held.clear());document.addEventListener('visibilitychange',()=>{held.clear();if(document.hidden&&view==='play'&&!state?.paused)askExit()});
}
function open(k,ranking=false){if(!bridge||!dialog||!bridge.canOpen()||dialog.open)return;dialog.showModal();if(types.includes(k)){if(ranking)rank(k);else brief(k)}else menu()}
function close(){if(reserving)return;root.DumiAudio?.setChallenge('');cancelAnimationFrame(frame);clearInterval(menuTimer);held.clear();view='';state=null;request++;if(dialog.open)dialog.close();bridge.update()}
function section(title,body){dialog.scrollTop=0;dialog.className='hc-panel';dialog.innerHTML='<header class="hc-head"><h1>'+title+'</h1><button class="hc-x" data-close aria-label="닫기">×</button></header>'+body;dialog.querySelector('[data-close]').onclick=close}
const journeyOnHold=true;
function cardsHTML(compact=false){if(!bridge)return '';const r=bridge.records(),data=normalize(r);return '<div class="hc-cards '+(compact?'hc-compact':'')+'">'+types.map(k=>'<article class="hc-card hc-'+k+'"><div class="hc-banner" style="background-image:url('+A[k+'Banner']+')"><div><small>'+(raids[k]?raids[k].tag:k==='abyss'?'극한 보스 도전':k==='catch'?'순간 포착':'무한 질주')+'</small><h2>'+keynames[k]+'</h2></div></div><div class="hc-cardbody"><p>'+(raids[k]?raids[k].description:k==='abyss'?'난파선에서 두 단계로 각성하는 듀라켄에 도전하고 전리품을 획득하세요.':k==='catch'?'눈을 깜빡이는 듀미를 찾으면 '+catchRange+' BP와 추가 랜덤 보상 1개를 획득합니다.':(journeyOnHold?'여행 코스를 정비하고 있어요. 기존 기록은 그대로 유지됩니다.':'세 지역을 달려 900m를 완주하세요.')+'')+'</p><div class="hc-loot">'+(raids[k]?'<img src="assets/raids/'+k+'-relic-v114.webp" alt="">'+raids[k].relic+' · 20%':k==='abyss'?'<img src="'+(root.DumiRelicArt?.abyss||'')+'" alt="">심연의 문장 · 20%':k==='catch'?'<img src="assets/dumi/mint0.webp" alt="">'+catchRange+' BP · 추가 랜덤 보상':'<img src="'+(root.DumiDuvkItems?.ticket||'')+'" alt="">소환권 · 듀브크 조각')+'</div><div class="hc-stat"><span>'+(k==='catch'?'누적 성공':'최고 기록')+' <b data-hc-best="'+k+'">'+(k==='catch'?data[k].clears.toLocaleString()+'회 포착':data[k].best.toLocaleString()+unitFor(k))+'</b></span><strong data-hc-quota="'+k+'"></strong></div><div class="hc-charge"><div class="hc-pips" style="grid-template-columns:repeat('+limit(k)+',1fr)">'+'<i></i>'.repeat(limit(k))+'</div><span data-hc-time="'+k+'"></span></div><div class="hc-card-actions"><button type="button" data-hc-start="'+k+'" class="hc-primary">도전하기</button><button type="button" data-hc-rank="'+k+'" class="hc-sub">'+(k==='catch'?'나의 기록':'기록 · 랭킹')+'</button></div></div></article>').join('')+'</div>'}
function tickCards(){if(!bridge)return;const r=bridge.records(),data=normalize(r);for(const k of types){const q=quota(r,k);document.querySelectorAll('[data-hc-quota="'+k+'"]').forEach(el=>{el.textContent=q.left+'/'+limit(k)+'회';const card=el.closest('.hc-card');card.querySelector('[data-hc-time]').textContent=q.wait?'다음 충전 '+clock(q.wait):'도전권 모두 충전됨';card.querySelectorAll('.hc-pips i').forEach((i,n)=>i.classList.toggle('full',n<q.left));const b=card.querySelector('[data-hc-start]');const held=journeyOnHold&&k==='journey';b.disabled=held||!q.left;b.textContent=held?'준비 중':q.left?'도전하기':'충전 대기 중';card.querySelector('[data-hc-best]').textContent=(k==='catch'?data[k].clears.toLocaleString()+'회 포착':data[k].best.toLocaleString()+unitFor(k))});}}
function bindCards(panel){panel.querySelectorAll('[data-hc-start]').forEach(b=>b.onclick=()=>dialog.open?brief(b.dataset.hcStart):open(b.dataset.hcStart));panel.querySelectorAll('[data-hc-rank]').forEach(b=>b.onclick=()=>dialog.open?rank(b.dataset.hcRank):open(b.dataset.hcRank,true));tickCards()}
function menu(){if(reserving)return;
 view='menu';clearInterval(menuTimer);
 section('히든 챌린지','<div class="hc-switch" role="group" aria-label="도전 종류"><button data-group="all">전체</button><button data-group="raid">보스전</button><button data-group="fun">여행 · 뽑기</button></div><p class="hc-refill">사용한 도전권은 각각 60분 후 충전됩니다.</p>'+cardsHTML()+'<button class="hc-sub hc-back" data-back>돌아가기</button>');
 dialog.classList.add('hc-hall');
 const descriptions={abyss:'두 번 각성하는 듀라켄을 쓰러뜨리세요.',journey:'200m부터 2단 점프로 장애물을 넘으세요.',catch:'눈을 깜빡이는 듀미를 찾아보세요.',machine:'중간 보스 둘을 거쳐 동력핵을 파괴하세요.',giant:'균열과 충격파를 피해 듀골리앗을 쓰러뜨리세요.',liquid:'액체 듀미 30마리를 처치해 보스를 깨우세요.'};
 const tabs=dialog.querySelectorAll('[data-group]');
 const cards=dialog.querySelectorAll('.hc-card');
 for(const card of cards){
  const k=card.querySelector('[data-hc-start]').dataset.hcStart;
  card.dataset.type=k==='journey'||k==='catch'?'fun':'raid';
  card.querySelector('p').textContent=descriptions[k];

 }
 function filter(group){
  for(const tab of tabs)tab.setAttribute('aria-pressed',String(tab.dataset.group===group));
  for(const card of cards)card.hidden=group!=='all'&&card.dataset.type!==group;
 }
 for(const tab of tabs)tab.onclick=()=>filter(tab.dataset.group);
 filter('all');dialog.scrollTop=0;
 dialog.querySelector('[data-back]').onclick=close;bindCards(dialog)
}
const landscapes={
 abyss:'물빛 심해를 지나면 부서진 돛대 사이로 푸른 수정이 빛나요. 난파선 아래 잠들어 있던 거대한 듀라켄이 눈을 뜹니다.',
 journey:'숲 그늘을 벗어나면 햇살이 쏟아지는 들판이 펼쳐져요. 노을 들판과 달빛 호수를 지나며 길 위에 흩어진 보물을 모아 보세요.',
 machine:'멈췄던 고대 공장의 톱니바퀴가 다시 돌아갑니다. 기계 부대를 뚫고 공장 깊숙이 숨어 있는 듀메카를 찾아가세요.',
 giant:'거대한 발소리가 울릴 때마다 협곡의 바위가 흔들려요. 땅이 갈라지기 전에 듀골리앗의 발밑을 벗어나세요.',
 liquid:'지하 동굴의 벽을 타고 낯선 액체가 흘러내려요. 밀려드는 적들을 물리치고 침식된 동굴에서 살아남으세요.',
 catch:'알록달록한 듀미들이 숲속에서 숨바꼭질을 시작했어요. 분주하게 오가는 친구들 사이에서 살짝 눈을 감는 듀미를 찾아보세요.'
};
function presentBrief(k){
 const hero=dialog.querySelector('.hc-hero'),rules=dialog.querySelector('.hc-rules');
 const title=rules.querySelector('h2');
 title.textContent=k==='journey'?'햇살 가득한 숲길':k==='abyss'?'심연의 난파선':title.textContent;
 const copy=document.createElement('div'),story=document.createElement('p');
 story.textContent=landscapes[k];copy.append(title,story);hero.append(copy);
 if(k==='catch')return;
 const labels=k==='journey'?['달리는 방법','길 위의 보물','거리별 변화']:['전투 진행','조작과 생존','도전 보상'];
 const parts=[...rules.querySelectorAll('p')];
 if(k==='abyss'){parts[1].append(document.createElement('br'),parts[2].textContent);parts[2].remove();parts.splice(2,1)}
 parts.forEach((part,i)=>{
  const card=document.createElement('section'),heading=document.createElement('b');
  heading.textContent=labels[i];card.append(heading,part);rules.append(card);
 });
}
function brief(k){if(journeyOnHold&&k==='journey')return menu();if(k==='journey'&&!images.gate)img('gate','assets/golden.webp');if(k==='catch')return catchBrief();challengeDifficulty='normal';clearInterval(menuTimer);view='brief';const r=bridge.records(),q=quota(r,k);section(keynames[k],'<div class="hc-hero" style="background-image:url('+A[k+'Banner']+')"></div><div class="hc-rules">'+(raids[k]?'<h2>'+raids[k].map+'</h2><p>'+raids[k].rules+'</p><p>목표 시간 120~180초</p><p>'+(k==='giant'||k==='liquid'?'방향키 이동 · Space 점프 · ↑↑ 돌격 · ↓↓ 땅울림 · R 공격 · F 듐 이펙트 · H 회복.':'일반 스테이지와 같은 조작 · 이동, 2단 점프, 돌격, R 공격, H 회복.')+' HP 100 · 소생 1회 · 독 없는 회복 아이템 · 보스 접촉 시 50% (기계 중간 보스 25%) 확률로 2초 기절. 필살기는 2배 피해입니다.</p><p>점수의 65% BP + 점수에 따른 추가 BP 최대 40 · 60/200/400/650점 조각 1/2/3/4개 · 200/600점 소환권 1/2장 · 성공 시 추가 450 BP, 조각 총 6개, 소환권 총 4장, 전리품 드롭 확률 20%.</p>':k==='abyss'?'<h2>햇살의 난파선 → 심연의 난파선</h2><p>노멀 HP 375 → 1,875 · 히어로 HP 563 → 2,813</p><p>먹물과 촉수를 피하고, 체력이 줄면 사과로 HP를 10 회복하세요. 체력이 가득 차도 사과를 먹습니다. 바다가 어두워지면 심연의 듀라켄과 게가 등장합니다. 심해 붕괴 때는 푸른 보호막 안으로 들어가세요.</p><p>난파선 이동 방향키 · ↑↑ 돌격 · ↓↓ 땅울림으로 먹물 제거 · Space 점프 · 공격 R · 듐 이펙트 F (보스 50 피해) · 돌격 ←← / →→ · 회복 H (+40, 30초). 고정 HP 100 · 소생 1회(HP 100 전부 회복, 3.5초 무적). 독 없이 빛(+5), 열매(+10), 숲의 기운(+20)이 해저에 나타납니다. 아이패드는 일반 스테이지의 원형 스틱을 이용하세요. 난파선에서는 위로 두 번 밀면 돌격합니다.</p><p>심연 점수(최대 1,000)의 65% BP + 점수에 따른 추가 BP 최대 40 · 60/200/400/650점 달성 시 조각 1/2/3/4개 · 200/600점 달성 시 소환권 1/2장 · 성공 시 추가 450 BP, 조각 총 6개, 소환권 총 4장, 심연의 문장 드롭 확률 20%.</p>':'<h2>달리고, 피하고, 보상을 잡아라!</h2><p>자동으로 달려요. ← → 또는 A·D로 한 칸씩 길을 바꾸고 ↑ ↓ 또는 W·S로 앞뒤 위치를 조절하세요. 900m를 완주하면 클리어하고 계속 달릴 수 있어요. Space나 화면 탭으로 발판 위에 올라갈 수 있어요. 낭떠러지는 초록 길로 피하거나 뛰어넘으세요. 적과 닿으면 즉시 종료됩니다.</p><p>BP와 듀브크 조각, 소환권은 접촉하거나 터치해 모으세요. 수정체와 재료 아이템은 가까이에서만 획득할 수 있어요. 획득한 보상은 도전 종료 후 한 번에 확인합니다.</p><p>최근 60분 동안 10회 도전할 수 있어요. 100m부터 붉게 빛나는 길로 불꽃이 날아옵니다. 옆으로 피하거나 점프하세요.</p><p>2m마다 1 BP(100m당 50 BP), BP 아이템은 개당 15 BP를 지급합니다. 200m부터 모든 듀미가 2단 점프를 사용할 수 있고, 300m부터 낭떠러지가 등장합니다. 떨어지면 도전이 종료됩니다.</p>')+'</div>'+((raids[k]||k==='abyss')?'<div class="dungeon-difficulty hc-difficulty" role="group" aria-label="던전 난이도">'+difficultyChoices(challengeDifficulty,true)+'</div>':'')+'<div class="hc-actions"><button class="hc-sub" data-back>돌아가기</button><button class="hc-primary" data-confirm '+(!q.left?'disabled':'')+'>도전 시작 · '+q.left+'/2</button></div>');presentBrief(k);dialog.querySelector('[data-back]').onclick=()=>{if(!reserving)menu()};dialog.querySelector('[data-confirm]').onclick=()=>start(k);dialog.querySelectorAll('[data-hc-difficulty]').forEach(b=>b.onclick=()=>{if(reserving)return;challengeDifficulty=b.dataset.hcDifficulty;dialog.querySelectorAll('[data-hc-difficulty]').forEach(x=>{const selected=x===b;x.classList.toggle('selected',selected);x.setAttribute('aria-pressed',String(selected))})});const tick=()=>{if(view!=='brief'||reserving)return;const now=quota(bridge.records(),k),b=dialog.querySelector('[data-confirm]');b.disabled=!now.left;b.textContent=now.left?'도전 시작 · '+now.left+'/2':'0/2 · '+clock(now.wait)+' 후 충전'};tick();menuTimer=setInterval(tick,1000)}
function rank(k){
 if(k==='catch')return catchHistory();
 clearInterval(menuTimer);view='rank';rankKind=k;
 const o=normalize(bridge.records())[k],unit=unitFor(k),combat=k==='abyss'||!!raids[k],history=o.history.slice().sort((a,b)=>b.at-a.at);
 const date=at=>new Date(at).toLocaleDateString('ko-KR',{month:'short',day:'numeric'});
 const time=at=>new Date(at).toLocaleTimeString('ko-KR',{hour:'2-digit',minute:'2-digit'});
 section(keynames[k]+' 기록','<section class="hc-rank-hero" style="background-image:linear-gradient(90deg,#102b23ee 0%,#173e32b8 50%,#15332b44 100%),url('+A[k+'Banner']+')"><div class="hc-rank-personal"><span>나의 최고 기록</span><strong>'+o.best.toLocaleString('ko-KR')+'<small>'+unit+'</small></strong></div><div class="hc-rank-metrics"><div><span>총 도전</span><b>'+o.runs.toLocaleString('ko-KR')+'<small>회</small></b></div>'+(combat?'<div><span>격파 성공</span><b>'+o.clears.toLocaleString('ko-KR')+'<small>회</small></b></div>':'')+'</div></section><div class="hc-rank-columns"><section class="hc-rank-card"><header><h2>전체 모험가 랭킹</h2><button type="button" class="hc-rank-refresh" id="hcRankRetry">새로고침</button></header><div class="hc-rank-table-head"><span>순위 · 모험가</span><span>최고 기록</span></div><div class="hc-rank-body" id="hcRankResults" aria-live="polite"></div></section><section class="hc-rank-card"><header><h2>최근 도전</h2><span class="hc-rank-count">'+history.length+'건</span></header><div class="hc-rank-table-head"><span>도전 일시</span><span>기록</span></div><div class="hc-rank-body">'+(history.length?history.map(h=>'<div class="hc-attempt-row"><div><b>'+date(h.at)+' '+time(h.at)+'</b>'+(combat?'<small>'+(h.clear?'격파 성공':'도전 종료')+'</small>':'')+'</div><div class="hc-attempt-score">'+(o.best>0&&integer(h.score)===o.best?'<span class="hc-rank-best">최고</span>':'')+'<b>'+integer(h.score).toLocaleString('ko-KR')+unit+'</b></div></div>').join(''):'<div class="hc-rank-empty">아직 도전 기록이 없습니다.</div>')+'</div></section></div><button class="hc-sub hc-back hc-rank-back" data-back>챌린지 목록으로</button>');
 dialog.classList.add('hc-rank-panel');dialog.querySelector('[data-back]').onclick=menu;
 const metric=raids[k]?'hidden'+k[0].toUpperCase()+k.slice(1):k==='abyss'?'hiddenAbyss':'hiddenJourney';
 function loadRank(){
  const token=++request,el=dialog.querySelector('#hcRankResults'),retry=dialog.querySelector('#hcRankRetry');
  if(!el||!retry)return;retry.disabled=true;el.innerHTML='<div class="hc-rank-empty">랭킹을 불러오는 중…</div>';
  const state=(title,detail)=>{el.innerHTML='';const wrap=document.createElement('div');wrap.className='hc-rank-empty';const h=document.createElement('b'),p=document.createElement('p');h.textContent=title;p.textContent=detail;wrap.append(h,p);el.append(wrap);return wrap};
  Promise.resolve().then(()=>root.DumiSave?.rankings(metric)).then(res=>{
   if(token!==request||view!=='rank')return;retry.disabled=false;
   if(!res||res.guest){const wrap=state('로그인이 필요합니다','계정으로 접속하면 전체 순위를 확인할 수 있어요.');const login=document.createElement('button');login.className='hc-sub';login.textContent='로그인';login.onclick=()=>{close();root.DumiSave?.openAccount()};wrap.append(login);return}
   if(res.error){state('랭킹을 불러오지 못했어요',res.error+' 내 도전 기록은 유지됩니다.');return}
   el.textContent='';const rows=(res.rows||[]).filter(x=>x.value>0);if(!rows.length)state('등록된 순위가 없습니다',res.publishError?'내 기록의 랭킹 등록을 완료하지 못했습니다.':'첫 번째 기록에 도전해 보세요.');
   rows.forEach((x,i)=>{const row=document.createElement('div'),num=document.createElement('span'),name=document.createElement('b'),v=document.createElement('strong');row.className='hc-rank-row'+(x.me?' hc-rank-me':'');num.className='hc-rank-position'+(i<3?' hc-rank-top'+(i+1):'');num.textContent=i+1;name.textContent=x.name+(x.me?' (나)':'');v.textContent=x.value.toLocaleString('ko-KR')+unit;row.append(num,name,v);el.append(row)});
   if(res.publishError){const note=document.createElement('p');note.className='hc-rank-warning';note.textContent='순위 조회 완료 · 내 기록 등록 대기 중';el.append(note)}
  }).catch(()=>{if(token!==request||view!=='rank')return;retry.disabled=false;state('랭킹 연결 오류','연결 상태를 확인하고 새로고침해 주세요.')});
 }
 dialog.querySelector('#hcRankRetry').onclick=loadRank;loadRank();
}
function mapKey(k){if(state?.kind==="journey"&&["ArrowUp","w","W"].includes(k))return "up";return ({ArrowLeft:'left',a:'left',A:'left',ArrowRight:'right',d:'right',D:'right',ArrowDown:'down',s:'down',S:'down',ArrowUp:'jump',w:'jump',W:'jump',' ':'jump',r:'attack',R:'attack',h:'heal',H:'heal'})[k]}
async function start(k){if(journeyOnHold&&k==='journey')return;if(view!=='brief'||reserving||!bridge.canStart())return;if(root.DumiSave?.guestTrialUsed()){close();root.DumiSave.openGuestGate();return}reserving=true;const b=dialog.querySelector('[data-confirm]');b.disabled=true;b.textContent='도전권 확인 중…';try{if(root.DumiSave?.reserveChallenge){bridge.persist();const result=await root.DumiSave.reserveChallenge(k);if(!result.ok){b.textContent=result.reason==='claimed'?'도전 횟수를 모두 사용했어요':'저장 연결 오류 · 다시 시도';if(result.record)bridge.replace(result.record);b.disabled=result.reason==='claimed';return}bridge.replace(result.record)}else{const r=bridge.records();if(!enter(r,k)||!bridge.persist()){b.textContent='도전 횟수 확인 필요';return}}}catch{b.textContent='저장 오류 · 다시 시도';b.disabled=false;return}finally{reserving=false}if(root.DumiSave?.beginGuestTrial&&!root.DumiSave.beginGuestTrial()){close();root.DumiSave.openGuestGate();return}clearInterval(menuTimer);if(raids[k]&&bridge.startRaid){view='native';state=null;held.clear();dialog.close();bridge.startRaid(k,challengeDifficulty);return}if(k==='abyss'&&bridge.startAbyss){view='native';state=null;held.clear();dialog.close();bridge.startAbyss(challengeDifficulty);return}view='play';root.DumiAudio?.setChallenge(k);held.clear();if(k==='catch'){startCatch();return}const art=bridge.character?.();if(art){img('playerRight',art.right);img('playerLeft',art.left)}state={kind:k,t:0,phase:k==='abyss'?1:0,bhp:200,hp:100,x:k==='abyss'?245:160,y:k==='abyss'?G:JG,cam:0,grounded:true,platforms:[],platformNext:450,platformIndex:0,dropUntil:0,velocity:0,vy:0,facing:1,characterStage:art?.stage||0,airJumpUsed:false,doubleUnlocked:false,endReason:"",motionAt:-1,landedAt:-1,attackAt:0,healAt:0,immune:0,slow:0,phaseAt:0,nextSkill:2.4,skillIndex:0,nextCrab:5,shots:[],hazards:[],crabs:[],obstacles:[],items:[],nextEnemy:1.4,nextItem:3.5,distance:0,loot:{bp:0,shards:0,tickets:0},damage:0,paused:false,notice:'',noticeUntil:0,ended:false};if(k==='journey'){
 state.lane=state.goal=state.lead=0;
 const c=root.DumiCollection.byId(bridge.records().selected);
 img('runnerBack',root.DumiCollection.image(c.stage,4,c.color));
 img('runnerTurn',root.DumiCollection.image(c.stage,3,c.color));
 for(let i=0;i<3;i++)img('runnerMob'+i,root.DumiCollection.image(1,0,['red','purple','cyan'][i]));
 state.best=normalize(bridge.records()).journey.best;
 if(!images.journeyMoon){img('journeySunset','assets/journey-sunset.webp');img('journeyMoon','assets/journey-moon.webp')}
 }if(k==='abyss')initAbyssArena(state);dialog.className='hc-panel hc-play'+(k==='abyss'?' hc-abyss-play':' hc-journey-play');dialog.innerHTML='<div class="hc-playhead"><div><small>히든 챌린지</small><h1>'+keynames[k]+'</h1></div><div id="hcStatus"></div><button class="hc-x" id="hcExit" aria-label="일시정지">Ⅱ</button></div><div class="hc-stage"><canvas width="'+W+'" height="'+H+'" aria-label="히든 챌린지 게임 화면"></canvas>'+(k==='abyss'?abyssHUD():'')+'<div class="hc-overlay" hidden></div></div><div class="hc-controls">'+(k==='abyss'?abyssControls():'<button data-hold="left">◀ 왼쪽</button><button data-hold="right">오른쪽 ▶</button><button data-hold="down">↓ 뒤로</button><button data-hold="up">↑ 앞으로</button><button data-hold="jump">점프</button>')+'</div>';
 canvas=dialog.querySelector('canvas');ctx=canvas.getContext('2d');if(k==='abyss'||k==='journey'){const dpr=Math.min(k==='journey'?1.5:2,Math.max(1,root.devicePixelRatio||1));canvas.width=Math.round(W*dpr);canvas.height=Math.round(H*dpr);ctx.setTransform(dpr,0,0,dpr,0,0);ctx.imageSmoothingQuality='high'}dialog.querySelector('#hcExit').onclick=askExit;canvas.addEventListener('pointerdown',pick);dialog.querySelectorAll('[data-hold]').forEach(b=>{const k=b.dataset.hold;b.addEventListener('pointerdown',e=>{e.preventDefault();b.setPointerCapture(e.pointerId);held.add(k);if(['left','right'].includes(k))changeLane(k);if(k==='jump')jump();if(state?.kind==='abyss'&&k==='down')dropPlatform();if(k==='heal')heal();if(k==='attack'&&state?.kind==='abyss'&&!state.paused)attack()});for(const ev of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(ev,()=>held.delete(k))});
 last=performance.now();state.sceneReadyAt=last+320;if(k==='journey')updateJourney(0);draw();if(k==='abyss')updateAbyssHUD();else dialog.querySelector('#hcStatus').textContent='세 갈래 숲길 · 점프';frame=requestAnimationFrame(loop)}
function askExit(){if(view!=='play'||state.ended||state.resolving)return;state.paused=true;held.clear();renderPause()}
function resumeChallenge(){
 if(view!=='play'||!state?.paused||state.ended)return;
 state.paused=false;held.clear();dialog.querySelector('.hc-overlay').hidden=true;
 last=performance.now();state.sceneReadyAt=last+140;
 dialog.querySelector('#hcExit')?.focus({preventScroll:true})
}
function renderPause(){if(view!=='play')return;const p=dialog.querySelector('.hc-overlay');p.hidden=false;p.innerHTML='<div><h2>도전 일시정지</h2><p>중도 종료해도 이번 도전 횟수는 차감됩니다.</p><button class="hc-primary" data-resume>계속하기</button><button class="hc-sub" data-end>도전 종료</button></div>';p.querySelector('[data-resume]').onclick=resumeChallenge;p.querySelector('[data-resume]').focus({preventScroll:true});if(state.completed){p.querySelector('p').textContent='900 m 완주! 지금까지의 기록과 보상을 저장할 수 있어요.';p.querySelector('[data-end]').textContent='기록 저장하고 종료'}
 p.querySelector('[data-end]').onclick=()=>{if(state.kind==='journey')state.endReason=state.completed?'900 m 완주':'중도 종료';end(false)}}
function jump(){const s=state;if(!s||s.paused||s.ended||s.sceneReadyAt&&performance.now()<s.sceneReadyAt)return;if(s.kind==='journey'){const grace=!s.grounded&&s.t<(s.edgeUntil||0);
 if(!s.grounded&&!grace&&(s.distance<DOUBLE_JUMP_M||s.airJumpUsed)){if(s.vy>0)s.jumpQueued=s.t+.115;return}
 s.jumpQueued=s.edgeUntil=0;root.DumiAudio?.play('jump');if(!s.grounded&&!grace){s.airJumpUsed=true;notice("2단 점프!",.6)}else s.airJumpUsed=false;s.grounded=false;s.support=null;s.vy=-JUMP;s.y-=2;s.motionAt=s.t;return}if(s.kind==='abyss'){if(s.phase===3||(!s.grounded&&s.airJumpUsed))return;if(!s.grounded){s.airJumpUsed=true;s.vy=-590}else{s.vy=-760;s.airJumpUsed=false}root.DumiAudio?.play('jump');s.grounded=false;s.support=null;s.y-=2;s.motionAt=s.t}}
function dropPlatform(){const s=state;if(!s||!['journey','abyss'].includes(s.kind)||s.paused||s.ended||s.sceneReadyAt&&performance.now()<s.sceneReadyAt||!s.support)return;s.support=null;s.edgeUntil=s.jumpQueued=0;s.grounded=false;s.dropUntil=s.t+.45;s.y+=5;s.vy=120;}
function heal(){const s=state;if(!s||s.kind!=='abyss'||s.paused||s.ended||s.t<s.healAt||s.hp===100||s.phase===3)return;const actual=Math.min(40,100-s.hp);s.hp+=actual;s.healAt=s.t+30;abyssFloat(s.x,s.y-78,'+'+actual,'#afffc0');root.DumiAudio?.play('pickup');s.healGlow=s.t+.7;notice('체력 회복',1.2)}
function notice(str,t=1.5){state.notice=str;state.noticeUntil=state.t+t}
function attack(){let s=state;if(!s||s.kind!=='abyss'||s.paused||s.ended||s.t<s.attackAt||s.phase===3)return;s.attackAt=s.t+.42;s.attackMotion=s.t+.14;root.DumiAudio?.play('attack');s.shots.push({x:s.x+s.facing*38,y:s.y-40,vx:s.facing*790,life:1.65,friendly:true})}
const skills=['심연의 강타','심연의 먹물탄','암흑의 먹물','심해의 소용돌이','촉수의 지배','심연의 해일'];
const ABYSS_PLATFORMS=[{x:84,y:G-128,w:200},{x:345,y:G-220,w:174},{x:616,y:G-125,w:170},{x:993,y:G-238,w:190}];
function abyssHUD(){return '<div class="abyss-hud"><div class="abyss-player"><div><b>듀미</b><span id="abyssHPText">100 / 100</span></div><div class="abyss-meter"><i id="abyssHP"></i></div></div><div class="abyss-raid"><div><small id="abyssPhase">PHASE 1 / 2</small><b id="abyssName">듀라켄</b><span id="abyssBossText">200 / 200</span></div><div class="abyss-meter"><i id="abyssBossHP"></i></div><div class="abyss-phase-pips"><i></i><i></i></div></div><div class="abyss-score"><small>심연 피해</small><b id="abyssDamage">0</b></div></div><div class="abyss-warning" id="abyssWarning" hidden><b></b><small></small></div>'}
function abyssControls(){return '<div class="abyss-action-controls"><button data-hold="attack">공격 R</button><button data-hold="heal" id="abyssHeal">회복 H</button></div><div class="abyss-move-controls"><button data-hold="left" aria-label="왼쪽 이동">◀</button><button data-hold="down" aria-label="발판 하강">↓</button><button data-hold="jump" aria-label="점프">↑ 점프</button><button data-hold="right" aria-label="오른쪽 이동">▶</button></div>'}
function initAbyssArena(s){s.platforms=ABYSS_PLATFORMS.map(p=>({...p}));s.bossX=965;s.bossFacing=-1;s.bossHitUntil=0;s.bossAttackUntil=0;s.fx=[];s.warning='';s.warningUntil=0;s.healGlow=0;s.grounded=true;s.airJumpUsed=false}
function abyssSize(s){return s.phase===1?{w:290,h:194}:{w:490,h:337}}
function abyssFloat(x,y,text,color){if(!state.fx)return;state.fx.push({x,y,text,color,at:state.t});if(state.fx.length>20)state.fx.shift()}
function updateAbyssHUD(){const s=state,p=s.phase===1?1:2,max=p===1?200:1000,find=id=>dialog.querySelector('#'+id),write=(id,t)=>{const e=find(id);if(e&&e.textContent!==String(t))e.textContent=t};write('abyssHPText',s.hp+' / 100');write('abyssBossText',s.phase===3?'각성 중':s.bhp+' / '+max);write('abyssPhase','PHASE '+p+' / 2');write('abyssName',p===1?'듀라켄':'심연의 듀라켄');write('abyssDamage',s.damage);const hp=find('abyssHP'),bhp=find('abyssBossHP');if(hp)hp.style.width=s.hp+'%';if(bhp)bhp.style.width=(s.phase===3?0:s.bhp/max*100)+'%';dialog.classList.toggle('abyss-awakened',p===2);const w=find('abyssWarning');if(w){const text=s.phase===3?'심연의 듀라켄 각성':s.t<s.warningUntil?s.warning:'';w.hidden=!text;if(text){w.querySelector('b').textContent=text;w.querySelector('small').textContent=s.phase===3?'난파선에서 전투가 이어집니다':'위험 범위를 피하세요!'}}write('hcStatus',s.phase===1?'물빛 심해':'심연의 난파선');const h=find('abyssHeal');if(h){const wait=Math.max(0,Math.ceil(s.healAt-s.t));h.textContent=wait?'회복 '+wait+'초':'회복 H';h.disabled=!!wait||s.hp===100||s.phase===3}}
function addHazard(kind,x,width,delay,life,damage,vx=0){state.hazards.push({kind,x:clamp(x,-150,W+150),width,at:state.t+delay,end:state.t+delay+life,damage,tick:0,vx})}
function skill(){const s=state,i=s.skillIndex++%6,px=s.x,dir=s.x<s.bossX?-1:1;s.warning=skills[i];s.warningUntil=s.t+1.6;s.bossAttackUntil=s.t+.6;
 if(i===0)addHazard('slam',clamp(px,100,1180),185,.95,.6,32);
 if(i===1)for(let j=0;j<3;j++)s.shots.push({x:s.bossX+dir*100,y:G-64-j*76,vx:dir*(385+j*65),life:3.6,friendly:false,ink:true,delay:s.t+.85+j*.12});
 if(i===2)addHazard('cloud',clamp(px,150,1130),290,.95,3.2,13);
 if(i===3)addHazard('vortex',clamp(px,150,1130),275,.95,3.2,15);
 if(i===4)for(let j=0;j<3;j++)addHazard('tentacles',clamp(px+(j-1)*270,85,1195),155,1.05,.85,26);
 if(i===5)addHazard('wave',dir<0?W+70:-70,220,1.15,3.3,41,dir*500);
 s.nextSkill=s.t+(s.bhp<=300?2.5:3.3)}
function bossHit(n){const s=state;if(s.phase===0||s.phase===3||s.ended)return;s.bhp=Math.max(0,s.bhp-n);s.bossHitUntil=s.t+.18;root.DumiAudio?.play('hit');abyssFloat(s.bossX,G-abyssSize(s).h+25,'−'+n,'#fff1b4');if(s.phase===2)s.damage=1000-s.bhp;if(s.bhp>0)return;if(s.phase===1){s.phase=3;s.phaseAt=s.t+2.4;s.shots=[];s.hazards=[];s.fx=[];s.warning='';s.immune=s.t+3.8;s.bossX=945;s.x=245;s.y=G;s.vy=0;s.grounded=true;s.support=null;s.airJumpUsed=false}else end(true)}
function hit(dmg,knock=0,slow=0){const s=state;if(s.t<s.immune||s.phase===3||s.ended)return;root.DumiAudio?.play('hurt');s.hp=Math.max(0,s.hp-dmg);abyssFloat(s.x,s.y-80,'−'+dmg,'#ff9b85');s.immune=s.t+.8;s.x=clamp(s.x+knock,45,W-45);s.slow=Math.max(s.slow,s.t+slow);if(!s.hp){s.endReason='체력 소진';end(false)}}
function abyssPhysics(s,dt){const d=(held.has('right')?1:0)-(held.has('left')?1:0);s.moving=!!d;if(d){s.facing=d;s.x=clamp(s.x+d*dt*(s.t<s.slow?180:355),45,W-45)}const old=s.y,was=s.grounded;s.vy+=1660*dt;s.y+=s.vy*dt;s.grounded=false;s.support=null;if(s.vy>=0){let surface=G,p=null;if(s.t>=s.dropUntil)for(const o of s.platforms){if(s.x>=o.x-10&&s.x<=o.x+o.w+10&&old<=o.y+3&&s.y>=o.y&&o.y<surface){surface=o.y;p=o}}if(old<=surface+3&&s.y>=surface){s.y=surface;s.vy=0;s.grounded=true;s.support=p;s.airJumpUsed=false;if(!was)s.landedAt=s.t}}}
function hazardHeight(kind){return ({wave:155,cloud:156,vortex:230,tentacles:235,slam:160})[kind]||160}
function updateAbyss(dt){const s=state;if(s.phase===3){if(s.t>=s.phaseAt){s.phase=2;root.DumiAudio?.setChallenge('abyss-boss');s.bhp=1000;s.phaseAt=s.t;s.nextSkill=s.t+2.3;s.nextCrab=s.t+6;s.bossFacing=-1;s.warning='';s.warningUntil=0}return}
 abyssPhysics(s,dt);if(held.has('attack'))attack();const sz=abyssSize(s),bossDir=s.x<s.bossX?-1:1;s.bossFacing=bossDir;const desired=clamp(s.x-bossDir*(s.phase===1?145:245),sz.w*.52+25,W-sz.w*.52-25);if(s.t>=s.bossAttackUntil)s.bossX+=Math.sign(desired-s.bossX)*Math.min(Math.abs(desired-s.bossX),dt*(s.phase===1?90:52));
 for(const p of s.shots){if(p.delay&&s.t<p.delay)continue;p.x+=p.vx*dt;p.life-=dt;if(p.friendly){const crab=s.crabs.find(c=>Math.abs(c.x-p.x)<37&&p.y>=(c.y??G)-62&&p.y<=(c.y??G)+5);if(crab){crab.hp-=18;if(crab.hp<=0)abyssFloat(crab.x,(crab.y??G)-60,'격파','#b6ffc8');p.life=0;continue}if(Math.abs(p.x-s.bossX)<sz.w*.43&&p.y>G-sz.h*.92&&p.y<G+4){p.life=0;bossHit(18);if(s.ended||s.phase===3)return}}else if(Math.abs(p.x-s.x)<31&&Math.abs(p.y-(s.y-34))<35){p.life=0;hit(p.ink?15:10,Math.sign(p.vx)*44,p.ink?2:0);if(s.ended)return}}
 s.shots=s.shots.filter(p=>p.life>0&&p.x>-100&&p.x<W+100);
 if(Math.abs(s.x-s.bossX)<sz.w*.35+18&&s.y>G-sz.h*.66&&s.y-54<G){const push=Math.sign(s.x-s.bossX)||-1;hit(s.phase===1?10:16,push*110);if(s.ended)return}
 if(s.phase===1)return;
 if(s.t>=s.nextSkill)skill();
 if(s.t>=s.nextCrab){const n=s.bhp<=300?3:2;for(let i=0;i<n&&s.crabs.length<9;i++)s.crabs.push({x:i%2?W+45+i*20:-45-i*20,y:G,vy:0,hp:36,fire:s.t+2+i*.5,nextJump:s.t+2.4+i*.7});s.nextCrab=s.t+(s.bhp<=300?5.2:7.5)}
 for(const c of s.crabs){const d=Math.sign(s.x-c.x);c.facing=d;c.x+=d*dt*125;if(c.y===G&&s.t>=c.nextJump&&Math.abs(c.x-s.x)<230){c.vy=-470;c.nextJump=s.t+3}c.vy+=1550*dt;c.y+=c.vy*dt;if(c.y>=G){c.y=G;c.vy=0}if(Math.abs(s.x-c.x)<42&&Math.abs(s.y-c.y)<55){hit(12,d*45);if(s.ended)return}if(s.t>c.fire){c.fire=s.t+4.5;s.shots.push({x:c.x,y:c.y-31,vx:d*320,life:2.8,friendly:false,ink:true})}}s.crabs=s.crabs.filter(c=>c.hp>0);
 for(const h of s.hazards){if(s.t<h.at)continue;if(h.kind==='wave')h.x+=dt*h.vx;let distance=Math.abs(s.x-h.x);if(h.kind==='vortex'&&distance<h.width*.7&&s.y>G-hazardHeight(h.kind))s.x=clamp(s.x+Math.sign(h.x-s.x)*dt*165,45,W-45);if(distance<h.width/2+12&&s.y>G-hazardHeight(h.kind)+18&&s.y-55<G&&s.t>=h.tick){h.tick=s.t+.95;hit(h.damage,h.kind==='slam'?Math.sign(s.x-h.x||-1)*120:0,h.kind==='cloud'?1:0);if(s.ended)return}}s.hazards=s.hazards.filter(h=>s.t<h.end)
}

// Continuous intersection between the moving item and the player's body.
// The y-coordinate of a sprite is its foot, not its center.
function journeyItemTouches(item,player,previousX,previousY){
 const ax=(item.previousX??item.x)-previousX,ay=(item.previousY??item.y)-previousY;
 const bx=item.x-player.x,by=item.y-player.y;
 const half=PLAYER_W*.45+JOURNEY_ITEM_RADIUS,top=-PLAYER_W*.86-JOURNEY_ITEM_RADIUS,bottom=JOURNEY_ITEM_RADIUS;
 let enter=0,leave=1;
 for(const [a,b,lo,hi] of [[ax,bx,-half,half],[ay,by,top,bottom]]){
  const d=b-a;if(Math.abs(d)<1e-8){if(a<lo||a>hi)return false;continue}
  const p=(lo-a)/d,q=(hi-a)/d;enter=Math.max(enter,Math.min(p,q));leave=Math.min(leave,Math.max(p,q));if(enter>leave)return false;
 }
 return true;
}
function journeyEnemyInterval(t,random=Math.random){return (Math.max(.95,2.15-t*.008)+random()*.6)/JOURNEY_ENEMY_DENSITY}
function journeyPlatformX(p,t){return p.base+(p.moving?Math.sin(t*p.rate+p.phase)*p.amp:0)}
function settleJourneyLoot(r,s,score){
 const distanceBP=journeyReward(score);s.distanceBP=distanceBP*(s.difficulty==='hero'?2:1);s.loot.bp+=distanceBP;
 if(s.difficulty==='hero')for(const key of ['bp','shards','tickets'])s.loot[key]*=2;r.bp=integer(r.bp)+s.loot.bp;r.whaleShards=integer(r.whaleShards)+s.loot.shards;r.whaleTickets=integer(r.whaleTickets)+s.loot.tickets;
 s.rareRewards=[];for(const kind of s.rareCollected||[]){let item=null;if(kind==='crystal'){s.rareRewards.push('수정체 1개 보관 · 도전 종료 후 개봉');continue}const pool=kind==='gem'?root.DumiRecords.gems:root.DumiRecords.companions;item=pool[Math.floor(Math.random()*pool.length)];root.DumiRecords.addItem(r,item.id);if(item)s.rareRewards.push(item.name+' 획득')}
}
function updateJourney(dt){
 const s=state,previousX=s.x,previousY=s.y,base=Math.min(460,245+s.t*2.2),target=base;
 // Keep the road scrolling independently. Shift the actual collision point along the lane.
 const intent=Number(held.has('up'))-Number(held.has('down')),oldLead=s.lead;
 const range=intent>0?106:intent<0?-65:0;
 const rate=intent?410:164;
 s.lead+=clamp(range-oldLead,-dt*rate,dt*rate);
 s.lane+=clamp(s.goal-s.lane,-dt*5,dt*5);
 s.velocity+=(target-s.velocity)*Math.min(1,dt*8);
 while(s.platformNext<s.cam+W+500){const n=s.platformIndex++,h=[62,80,94,70,62][n%5],w=236+(n%3)*22;s.platforms.push({lane:[-1,1,0,1,-1][n%5],base:s.platformNext,x:s.platformNext,y:JG-h,w,phase:n*.8,moving:n%2===1,amp:44+(n%3)*4,rate:1.22+(n%3)*.16});s.platformNext+=w+410+(n%3)*55}
 for(const p of s.platforms){const x=journeyPlatformX(p,s.t);if(s.support===p)s.x+=x-p.x;p.x=x}
 s.x+=s.velocity*dt+s.lead-oldLead;
 if(!s.doubleUnlocked&&s.distance>=DOUBLE_JUMP_M){s.doubleUnlocked=true;notice("2단 점프 사용 가능! 공중에서 한 번 더 점프",2.8)}if(!s.pitWarned&&s.distance>=PIT_START_M-40){s.pitWarned=true;notice("앞에 낭떠러지가 있어요! 2단 점프 준비",2.8)}
 const onSurface=s.grounded;
 if(s.support&&(Math.abs(s.lane-s.support.lane)>.46||s.x<s.support.x-35||s.x>s.support.x+s.support.w+25)){s.support=null;s.grounded=false}
 const previous=s.y,wasGrounded=s.grounded;s.vy+=JGRAV*dt;s.y+=s.vy*dt;s.grounded=false;s.support=null;
 if(s.vy>=0){let surface=trailGap(s.x,s.lane)?Infinity:JG,platform=null;for(const p of s.platforms){if(Math.abs(s.lane-p.lane)<.46&&s.x>=p.x-35&&previousX<=p.x+p.w+24&&previous<=p.y+12&&s.y>=p.y&&p.y<surface){surface=p.y;platform=p}}if((platform||previous<=surface+3)&&s.y>=surface){s.y=surface;s.vy=0;s.grounded=true;s.support=platform;s.airJumpUsed=false;if(!wasGrounded)s.landedAt=s.t}}
 if(onSurface&&!s.grounded)s.edgeUntil=s.t+.095;
 if(s.grounded&&s.t<s.jumpQueued)jump();
 if(s.best&&Math.floor(s.distance)>s.best&&!s.passedBest){s.passedBest=true;notice('최고 기록 돌파!',1.5)}
 if(s.y>H+PLAYER_W){s.endReason="낭떠러지 추락";end(false);return}
 s.cam=s.x-s.lead-160;
 s.distance=Math.max(s.distance,s.cam/12);
 if(!s.completed&&s.distance>=JOURNEY_GOAL){
  s.completed=true;s.clearedAt=s.t;
  root.DumiAudio?.play('win')
 }
 if(s.t>=s.nextEnemy){
  // Guaranteed alternating jumpers, with a little variety in jump strength and timing.
  const n=s.enemyIndex||0;s.enemyIndex=n+1;const jumping=n%3!==0;
  let x=s.cam+W+75;const gap=journeyGapAt(x);if(gap)x=gap.right+45;
  const lastEnemy=s.obstacles.at(-1);if(lastEnemy&&x-lastEnemy.x<105)x=lastEnemy.x+105;
  const nextGap=journeyGapAt(x);if(nextGap)x=nextGap.right+45;
  if(s.distance>=100&&n%4===0){
   s.obstacles.push({fire:true,lane:s.goal,x,y:JG-12,vy:0,w:40,speed:310})
  }else s.obstacles.push({lane:n%3===0?s.goal:Math.floor(Math.random()*3)-1,x,y:JG,vy:0,w:(jumping?57:52)*root.DumiRules.actorScale,kind:Math.floor(Math.random()*3),jumping,nextJump:s.t+.4+Math.random()*.5,jumpReach:390+Math.random()*100,jumpForce:H*(.85+Math.random()*.11),speed:75+Math.min(100,s.t*1.5)+Math.random()*55});
  s.nextEnemy=s.t+journeyEnemyInterval(s.t);
 }
 if(s.t>=s.nextItem){
  const roll=Math.random();let kind=roll<.05?'ticket':roll<.24?'shard':'bp';if(s.t>=(s.nextRare||15)){kind=['crystal','gem','spirit'][Math.floor(Math.random()*3)];if(kind==='crystal'&&Math.random()>=.4)kind='bp';s.nextRare=s.t+24+Math.random()*14}let x=s.cam+W+55;
  const p=s.platforms.find(p=>x>=p.x+24&&x<=p.x+p.w-24),gap=journeyGapAt(x);if(gap&&!p)x=gap.right+65;
  // Ground rewards are within reach; elevated rewards ride their platform instead of floating away.
  const y=p?p.y-36:JG-35;s.items.push({lane:p?.lane??Math.floor(Math.random()*3)-1,x,y,kind,platform:p||null,offset:p?x-p.x:0});s.nextItem=s.t+3.8+Math.random()*6.5
 }
 for(let i=s.items.length-1;i>=0;i--){
  const o=s.items[i];o.previousX=o.x;o.previousY=o.y;if(o.platform){o.x=o.platform.x+o.offset;o.y=o.platform.y-36}
  if(Math.abs(o.lane-s.lane)<.43&&journeyItemTouches(o,s,previousX,previousY))collectJourneyItem(i)
 }
 for(const e of s.obstacles){e.x-=e.speed*dt;if(!e.fire){if(e.jumping&&e.vy===0&&e.y>=JG-1&&s.t>=e.nextJump&&e.x-s.x<e.jumpReach&&e.x>s.x-90){e.vy=-e.jumpForce;e.nextJump=s.t+1.4+Math.random()*.9}const old=e.y;e.vy+=JGRAV*dt;e.y+=e.vy*dt;let floor=trailGap(e.x,e.lane)?Infinity:JG;if(e.vy>=0&&e.jumping)for(const p of s.platforms)if(p.lane===e.lane&&e.x>p.x&&e.x<p.x+p.w&&old<=p.y+2&&e.y>=p.y)floor=Math.min(floor,p.y);if(e.vy>=0&&old<=floor+3&&e.y>=floor){e.y=floor;e.vy=0}if(e.jumping&&e.vy===0&&e.y<JG-1&&s.t>=e.nextJump&&e.x-s.x<e.jumpReach&&e.x>s.x-90){e.vy=-e.jumpForce;e.nextJump=s.t+1.6+Math.random()*.9}}
 const plTop=s.y-PLAYER_W*.72,enemyTop=e.y-e.w*.72;if(Math.abs(e.lane-s.lane)<.36&&Math.abs(e.x-s.x)<(e.w+PLAYER_W)*.54&&plTop<e.y-7&&s.y-7>enemyTop){s.endReason=e.fire?"불꽃에 맞았어요":"적과 충돌";end(false);return}}
 s.obstacles=s.obstacles.filter(e=>e.x>s.cam-100&&e.y<H+100);s.items=s.items.filter(i=>i.x>s.cam-55);s.platforms=s.platforms.filter(p=>p.x+p.w>s.cam-150)
}
function pick(e){if(view!=='play'||state.kind!=='journey'||state.paused||state.ended)return;const rect=canvas.getBoundingClientRect(),x=(e.clientX-rect.left)/rect.width*W,y=(e.clientY-rect.top)/rect.height*H;const s=state,i=s.items.findIndex(o=>o.screen&&Math.hypot(x-o.screen.x,y-o.screen.y)<Math.max(27,50*o.screen.k));if(i<0){jump();return}if(['crystal','gem','spirit'].includes(s.items[i].kind)&&Math.hypot((s.items[i].lane-s.lane)*258,s.items[i].x-s.x,s.items[i].y-(s.y-PLAYER_W*.5))>125)return;collectJourneyItem(i)}
function collectJourneyItem(i){const s=state;if(!s||s.ended||s.paused||!s.items[i])return;const item=s.items.splice(i,1)[0];root.DumiAudio?.play('pickup');if(item.kind==='bp')s.loot.bp+=BP_PICKUP;else if(item.kind==='shard')s.loot.shards++;else if(item.kind==='ticket')s.loot.tickets++;else if(['crystal','gem','spirit'].includes(item.kind)){(s.rareCollected||(s.rareCollected=[])).push(item.kind);if(item.kind==='crystal'){root.DumiCollection.queueCrystals(bridge.records());bridge.persist()}}s.collected=(s.collected||0)+1}
function drawImg(name,x,y,w,h){if(!images[name]&&['crystal','gem','spirit'].includes(name)){const img=new Image();img.src=name==='crystal'?'assets/crystal.webp':name==='gem'?root.DumiRecords.gems[2].art:root.DumiRecords.companions[1].art;images[name]=img}let i=images[name];if(i?.complete&&i.naturalWidth){ctx.drawImage(i,x,y,w,h);return true}return false}
function sprite(name,x,y,w,h,flip=false){ctx.save();ctx.translate(x,y);if(flip)ctx.scale(-1,1);drawImg(name,-w/2,-h,w,h);ctx.restore()}
function bar(x,y,w,h,p,color){ctx.fillStyle='#10222be0';ctx.fillRect(x,y,w,h);ctx.fillStyle=color;ctx.fillRect(x+2,y+2,Math.max(0,(w-4)*p),h-4)}
function txt(t,x,y,size=24,color='#fff'){ctx.font='800 '+size+'px system-ui,sans-serif';ctx.fillStyle=color;ctx.textAlign='center';ctx.shadowColor='#071e1b';ctx.shadowBlur=5;ctx.fillText(t,x,y);ctx.shadowBlur=0}
const journeyScenes=['gate','journeySunset','journeyMoon'];
const journeyNames=['햇살 숲길','노을 들판','달빛 호수'];
function trailShape(color,...pts){
 ctx.beginPath();ctx.moveTo(pts[0],pts[1]);
 for(let i=2;i<pts.length;i+=2)ctx.lineTo(pts[i],pts[i+1]);
 ctx.closePath();ctx.fillStyle=color;ctx.fill()
}
function trailBox(x,y,w,h,color,r=8){
 ctx.fillStyle=color;ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fill()
}
function drawStone(p,cam){
 const x=p.x-cam,y=p.y,w=p.w;
 if(x>W+20||x+w< -20)return;
 const c=p.moving?['#553719','#b56a2b','#ffdc77','#ffefb1']:['#24483e','#52816b','#9acc65','#e0ff98'];
 // Top plane straddles the exact landing height.
 trailShape(c[0],x-4,y+4,x+w+4,y+4,x+w-5,y+30,x+w-15,y+35,x+10,y+32);
 for(let i=0;i<4;i++)trailBox(x+3+i*(w-5)/4,y+9,(w-5)/4-2,17-i%2*3,c[1],4);
 trailShape(c[2],x+9,y-9,x+w-9,y-9,x+w+3,y+6,x-3,y+6);
 trailBox(x-3,y+4,w+6,6,c[3],3);
 if(p.moving){
  const dir=Math.sign(Math.cos(p.rate*state.t+p.phase))||1;
  for(const d of [-9,9]){
   const m=x+w/2+d;
   trailShape('#774221',m-dir*6,y-7,m+dir*6,y,m-dir*6,y+6)
  }
 }
}
// One projection for the runner, landing shadows, pickups and pointer targets.
function projectTrail(s,x,lane,height=0,bend){
 const d=x-s.x+s.lead,k=500/(500+Math.max(-200,d));
 return {x:640+(lane*258-35*s.lane)*k+35*s.lane+bend*(1-k),y:100+(470-height)*k,k}
}
function trailGap(x,lane){
 const gap=journeyGapAt(x);
 if(!gap)return false;
 const safe=[-1,1,0,1,-1,0][Math.round((gap.left-160-12*PIT_START_M)/1080)%6];
 return Math.abs(lane-safe)>.5
}
function changeLane(key){
 const s=state;
 if(s?.kind!=='journey'||s.paused||s.ended)return;
 s.goal=clamp(s.goal+(key==='left'?-1:1),-1,1)
}
function oval(x,y,w,h,color){
 ctx.fillStyle=color;ctx.beginPath();ctx.ellipse(x,y,w,h,0,0,Math.PI*2);ctx.fill()
}
function softShade(x,y,w,alpha=.5){
 ctx.save();ctx.translate(x,y);ctx.scale(1,.29);
 const g=ctx.createRadialGradient(0,0,0,0,0,w);
 g.addColorStop(0,'rgba(12,24,23,'+alpha+')');g.addColorStop(1,'rgba(12,24,23,0)');
 oval(0,0,w,w,g);ctx.restore()
}
function fireflies(t){
 ctx.save();
 for(let i=1;i<=38;i++){
  const x=(i*367+28*Math.sin(t*.7+i))%W,y=(i*193+60*Math.cos(i+t*.38))%H;
  ctx.globalAlpha=.34+.32*Math.sin(i+t*1.8);
  oval(x,y,6,6,'#fff99b47');oval(x,y,2,2,'#ffffca')
 }
 ctx.restore()
}
function drawTrail(s){
 const zone=Math.floor(s.distance/300),n=zone%3,blend=Math.min(1,s.distance%300/24);
 const sky=i=>drawImg(journeyScenes[i],0,0,W,H)||drawImg('forest',0,0,W,H);
 if(zone&&blend<1){sky((n+2)%3);ctx.globalAlpha=blend}
 sky(n);ctx.globalAlpha=1;
 const bend=Math.sin((s.x-s.lead)/750)*42,P=(x,l,h)=>projectTrail(s,x,l,h,bend);
 function strip(x,z,a,b,h,color,top=h){
  const u=P(x,a,h),v=P(x,b,h),w=P(z,b,top),q=P(z,a,top);
  trailShape(color,u.x,u.y,v.x,v.y,w.x,w.y,q.x,q.y)
 }
 const near=s.x-s.lead-145,far=s.x-s.lead+1560;
 const palettes=[['#65411c','#b78448','#ffeb9c','#ffe4a3'],['#6e362e','#b66647','#ffca78','#ffd589'],['#192550','#43558b','#abdfef','#98e8ff']];
 const [dark,base,light,spark]=palettes[n];
 // Broken stone causeway with brass inlays. The continuous grass remains visible at its edges.
 strip(near,far,-1.54,1.54,0,dark);
 for(let i=Math.floor(far/104);i>=Math.floor(near/104);i--){
  const a=i*104,b=a+104;
  for(let j=-1;j<=1;j++){
   strip(a+2,b,j-.494,j+.494,0,[['#cfab65','#cba35f'],['#cf8757','#cb8255'],['#6682b0','#607da9']][n][i%2?1:0]);
   strip(a+2,a+6,j-.49,j+.49,0,light+'aa');
   const off=Math.sin(i*39+j*73)*.26;
   strip(a+30,a+36,j+off-.068,j+off+.068,0,light+'45');
   for(let q=0;q<(a-s.x<420?2:0);q++){
    const f=P(a+15+q*32,j+Math.sin(i*35+j*763+q*258)*.41);
    oval(f.x,f.y,(4+q*5)*f.k,2*f.k,dark+'38')
   }
  }
  for(const edge of [-1.51,1.51])strip(a+1,b,edge-.025,edge+.025,0,light);
 }
 for(let x=160+12*PIT_START_M+1080*Math.max(0,Math.floor((near-160-12*PIT_START_M)/1080));x<far;x+=1080){
  const end=journeyGapAt(x).right;
  if(end<near)continue;
  for(let j=-1;j<=1;j++){
   if(trailGap(x,j)){
    strip(x,end,j-.5,j+.5,0,'#171124');
    strip(end,end,j-.5,j+.5,0,'#482937',-40);
    strip(x-10,x,j-.5,j+.5,0,'#ff835e');
    for(let k=-2;k<=2;k++)strip(x-31,x-16,j+k*.18-.052,j+k*.18+.052,0,'#ffcf78')
   }else{
    strip(x,end,j-.48,j+.48,0,'#31915a');
    for(let k=0;k<3;k++){
     const a=x+24+k*54,b=P(a,j-.18),c=P(a+38,j),d=P(a,j+.18);
     trailShape('#e0ffb5',b.x,b.y,c.x,c.y,d.x,d.y,c.x,c.y+8*c.k)
    }
   }
  }
 }
 const haze=ctx.createLinearGradient(0,196,0,320);
 haze.addColorStop(0,light+'cc');haze.addColorStop(1,light+'00');
 strip(near,far,-1.54,1.54,0,haze);
 const shade=ctx.createLinearGradient(0,0,W,0);
 shade.addColorStop(0,'#061d3299');shade.addColorStop(.36,'#0f171700');shade.addColorStop(.64,'#0f171700');shade.addColorStop(1,'#061d3299');
 ctx.fillStyle=shade;ctx.fillRect(0,0,W,H);
 const scene=[];
 for(let i=Math.floor(near/195);i*195<far;i++)for(const side of [-1,1]){
  const x=i*195,p=P(x,side*1.65);
  scene.push({x,paint(){
   const r=p.k;softShade(p.x,p.y,54*r);
   ctx.save();ctx.translate(p.x,p.y);ctx.scale(r,r);
   trailBox(-13,-64,26,64,dark,5);trailBox(-18,-62,36,7,light,3);
   oval(0,-84,33,33,spark+'3b');oval(0,-84,15,20,spark);oval(-3,-87,7,12,'#fffbe2');
   for(let k=0;k<7;k++){ctx.rotate(.36);oval(-24,2,21,7,k%2?'#396955':'#729d58')}
   ctx.restore()
  }})
 }
 for(const p of s.platforms){
  if(p.x+p.w<near)continue;
  const h=JG-p.y,l=p.lane;
  scene.push({x:s.support===p?s.x+1:p.x,paint(){
   strip(p.x,p.x+p.w,l-.4,l+.4,0,'#1b13265a');
   const edge=p.moving?'#9b5518':'#2d644c';
   strip(p.x,p.x,l-.4,l+.4,h,edge,h-17);
   for(const side of [-1,1]){
    const u=P(p.x,l+side*.4,h),v=P(p.x+p.w,l+side*.4,h),r=P(p.x,l+side*.4,h-17),t=P(p.x+p.w,l+side*.4,h-17);
    trailShape(edge,u.x,u.y,v.x,v.y,t.x,t.y,r.x,r.y)
   }
   strip(p.x,p.x+p.w,l-.4,l+.4,h,p.moving?'#ffd669':'#8ac48c');
   strip(p.x,p.x,l-.4,l+.4,h,'#fdf3c4',h-6);
   for(const offset of [.28,.57]){
    const x=p.x+p.w*offset,a=P(x,l-.14,h),b=P(x+34,l,h),c=P(x,l+.14,h);
    trailShape(edge,a.x,a.y,b.x,b.y,c.x,c.y,b.x,b.y+8*b.k)
   }
  }})
 }
 for(const o of s.items){
  const p=P(o.x,o.lane,JG-o.y+20+6*Math.sin(s.t*4));o.screen=p;
  scene.push({x:o.x,paint(){
   ctx.save();ctx.translate(p.x,p.y);ctx.scale(p.k,p.k);
   oval(0,0,57,57,'#ffef8452');oval(0,0,41,41,'#885521');oval(0,-4,41,41,'#ffe797');oval(0,-4,34,34,'#d4891e');
   if(o.kind==='bp'||!drawImg(o.kind,-27,-30,54,54))txt(o.kind==='bp'?'BP':'✦',0,6,30,'#fffbc9');
   ctx.restore()
  }})
 }
 for(const e of [...s.obstacles,s]){
  const self=e===s,p=P(e.x,e.lane,JG-e.y),w=(self?116:91)*p.k;
  const g=P(e.x,e.lane,e===s&&s.support?JG-s.support.y:0);
  if(!trailGap(e.x,e.lane)||self&&s.support)softShade(g.x,g.y,w*.8,.68);
  if(e.fire){
   if(e.x<s.x-65)continue;
   if(e.x>s.x){
    strip(s.x-30,e.x,e.lane-.32,e.lane+.32,0,'#e635315e');
    scene.push({x:near-1,paint(){
    const warn=P(s.x+145,e.lane,165);
    oval(warn.x,warn.y,18,18,'#aa271a');txt('!',warn.x,warn.y+9,26,'#fff6c9')
    }})
   }
   scene.push({x:e.x,paint(){
    for(let j=6;j>=0;j--){
     const f=P(e.x+j*23,e.lane,33+Math.sin(s.t*13+j)*3),r=(25-j*3)*f.k;
     oval(f.x,f.y,r*1.55,r*1.55,'#ff582957');oval(f.x,f.y,r,r,'#fc5723')
     oval(f.x,f.y,r*.72,r*.72,'#ffc332');if(!j)oval(f.x,f.y,r*.44,r*.44,'#fffbd7')
    }
   }});
   continue
  }
  if(!self){
   oval(g.x,g.y,w*.47,6*p.k,'#ff5b37bd');
   if(e.x>s.x&&e.x-s.x<410&&Math.abs(s.lane-e.lane)<.48){
    const y=p.y-w*1.13-10;
    oval(p.x,y,16*p.k,16*p.k,'#b13329');txt('!',p.x,y+9*p.k,25*p.k,'#fff3cf')
   }
  }
  else if(s.grounded)for(let i=0;i<7;i++){const a=(i/7+s.t*2)%1;oval(g.x+Math.sin(i*19)*34,g.y+a*73,6*(1-a),4*(1-a),'#fff3acbb')}
  scene.push({x:e.x,paint(){
   const turn=self?s.goal-s.lane:0;
   ctx.save();if(!self&&e.x<s.x-45)ctx.globalAlpha=clamp(1+(e.x-s.x+45)/54,0,1);ctx.translate(p.x,p.y);if(turn>.06)ctx.scale(-1,1);
   movingSprite(self?(Math.abs(turn)>.06?'runnerTurn':'runnerBack'):'runnerMob'+e.kind,0,0,w,e.vy,e.vy===0,s.t+(self?0:e.kind),self?Math.max(0,1-(s.t-Math.max(s.motionAt,s.landedAt))/.12):0);
   ctx.restore()
  }})
 }
 scene.sort((a,b)=>b.x-a.x);for(const o of scene)o.paint();
 fireflies(s.t);journeyHud(s);
 if(s.completed&&s.t-s.clearedAt<2.1){
  ctx.save();ctx.globalAlpha=Math.min(1,(2.1-s.t+s.clearedAt)*3);
  trailBox(390,99,500,97,'#07332ff5',20);
  txt('클리어!',640,144,41,'#ffdf87');txt('900 m 완주 · 계속 달려 기록에 도전하세요',640,178,22,'#f3ffe6');
  ctx.restore()
 }
 trailBox(534,20,212,61,'#102b28ed',20);txt(Math.floor(s.distance)+' m',640,62,39,'#ffe8a3')
}
function journeyHud(s){
 const d=Math.floor(s.distance),index=Math.floor(d/300)%3;
 const goal=d<200?200:d<300?300:300*(1+Math.floor(d/300));
 const from=d<200?0:d<300?200:goal-300;
 const label=d<200?'2단 점프':goal===JOURNEY_GOAL?'클리어':journeyNames[(index+1)%3];
 if(canvas.clientWidth<600){
  trailBox(16,15,390,69,'#092d29eb',15);
  txt((s.completed?'완주':goal===JOURNEY_GOAL?'클리어':journeyNames[index])+' · '+(goal-d)+'m 남음',211,61,32,'#fff4bd');
  trailBox(843,15,421,69,'#092d29eb',15);
  txt('수집 '+(s.collected||0)+'개 · 거리 '+journeyReward(d)+' BP',1053,61,33,'#fff4bd');
  if(s.t<s.noticeUntil&&!(s.completed&&s.t-s.clearedAt<2.1)){trailBox(210,103,860,65,'#112c29ed',15);txt(s.notice,640,147,35,'#fff6b4')}
  return
 }
 trailBox(22,20,365,89,'#092d29df',17);
 txt(journeyNames[index],111,62,26,'#fff4bd');
 txt(label+'까지 '+(goal-d)+' m',278,62,20);
 trailBox(43,80,321,9,'#ffffff33');
 trailBox(43,80,Math.max(2,321*(d-from)/(goal-from)),9,'#a7f893');
 trailBox(W-335,20,313,89,'#092d29df',17);
 txt('수집 '+(s.collected||0)+'개   ·   거리 '+journeyReward(d)*(s.difficulty==='hero'?2:1)+' BP',W-179,58,23);
 txt(s.completed?'900 m 클리어 · 기록 도전 중':s.best&&d>s.best?'최고 기록 경신 중':s.best?'최고 기록 '+s.best+' m':'첫 기록에 도전 중',W-179,88,20,'#ffe3a3');
 if(s.t<s.noticeUntil&&!(s.completed&&s.t-s.clearedAt<2.1)){
  trailBox(W/2-275,135,550,55,'#112c29dc',17);txt(s.notice,W/2,171,25,'#fff6b4')
 }
}
function shadowAt(x,y,w,gap=0){ctx.save();ctx.globalAlpha=Math.max(.08,.28-gap/850);ctx.fillStyle='#1d4126';ctx.beginPath();ctx.ellipse(x,y+2,w*.39,Math.max(3,w*.082),0,0,Math.PI*2);ctx.fill();ctx.restore()}
function movingSprite(name,x,y,w,vy,grounded,t,pulse=0,moving=true){const i=images[name];if(!i?.complete||!i.naturalWidth)return;const h=w*(i.naturalHeight/i.naturalWidth);let sx=1,sy=1,angle=0,bob=0;if(pulse>0){sx=1+.18*pulse;sy=1-.24*pulse}else if(!grounded){sx=vy<0?.9:1.05;sy=vy<0?1.12:.95;angle=(vy<0?-5:5)*Math.PI/180}else if(moving){const phase=(1-Math.cos(t*Math.PI/.22))/2;bob=-4*phase;angle=phase*2*Math.PI/180}ctx.save();ctx.translate(x,y+bob);ctx.rotate(angle);ctx.scale(sx,sy);ctx.shadowColor='#244b2640';ctx.shadowBlur=3;ctx.shadowOffsetY=2;ctx.drawImage(i,-w/2,-h,w,h);ctx.restore()}
function drawAbyssBackground(s){const sea=s.phase===1,key=sea?'sea':'wreck',i=images[key];if(i?.complete&&i.naturalWidth){const sy=Math.round(i.naturalHeight*(sea?594:604)/720);ctx.drawImage(i,0,0,i.naturalWidth,sy,0,0,W,G);ctx.drawImage(i,0,sy,i.naturalWidth,i.naturalHeight-sy,0,G,W,H-G)}else drawImg(sea?'seaLegacy':'wreckLegacy',0,0,W,H)}
function abyssSprite(name,fallback,x,y,w,h,flip=false){const i=images[name];if(i?.complete&&i.naturalWidth){const hh=w*i.naturalHeight/i.naturalWidth;sprite(name,x,y,w,hh,flip)}else sprite(fallback,x,y,w,h,flip)}
function abyssPlatform(p){drawStone(p,0)}
function dangerRect(h){const x=h.x-h.width/2,ht=hazardHeight(h.kind);ctx.save();ctx.fillStyle='#ff684b35';ctx.strokeStyle='#f9b17d';ctx.lineWidth=2;ctx.setLineDash([9,6]);ctx.fillRect(x,G-ht,h.width,ht);ctx.strokeRect(x,G-ht,h.width,ht);ctx.setLineDash([]);ctx.fillStyle='#ff82588c';ctx.fillRect(x,G-5,h.width,5);ctx.restore()}
function drawAbyssArena(s){for(const p of s.platforms)abyssPlatform(p);
 for(const h of s.hazards)if(s.t<h.at){if(h.kind==='wave'){ctx.save();ctx.fillStyle='#f4784c55';ctx.fillRect(h.vx<0?W-105:0,G-155,105,155);ctx.fillStyle='#fee39a';ctx.font='bold 42px sans-serif';ctx.fillText(h.vx<0?'◀':'▶',h.vx<0?W-65:65,G-70);ctx.restore()}else dangerRect(h)}
 if(s.phase!==3){const sz=abyssSize(s),prefix=s.phase===1?'normal':'abyss',name=prefix+'Left',pulse=s.t<s.bossHitUntil?1:0;shadowAt(s.bossX,G,sz.w);ctx.save();ctx.translate(s.bossX,G+2);const attack=s.t<s.bossAttackUntil;ctx.scale(1+(attack?.035:0),attack?.96:1);if(pulse)ctx.filter='brightness(1.3)';abyssSprite(name,prefix,0,0,sz.w,sz.h,s.bossFacing>0);ctx.restore()}
 else{ctx.fillStyle='#091c31b0';ctx.fillRect(0,0,W,H);const f=clamp((s.phaseAt-s.t)/2.4,0,1);ctx.save();ctx.globalAlpha=1-f*.55;ctx.shadowColor='#71c8fe';ctx.shadowBlur=24;abyssSprite('abyssFront','abyss',W*.72,G,435,280);ctx.restore()}
 for(const h of s.hazards){if(s.t<h.at)continue;ctx.save();ctx.globalAlpha=h.kind==='cloud'?.88:1;const ht=hazardHeight(h.kind);sprite(h.kind,h.x,G+2,h.width,ht,h.kind==='wave'&&h.vx<0);ctx.restore()}
 for(const c of s.crabs){shadowAt(c.x,G,70,G-c.y);abyssSprite('crabLeft','crab',c.x,c.y+2,87,68,c.facing>0)}
 for(const p of s.shots){if(p.delay&&s.t<p.delay){ctx.save();ctx.fillStyle='#d6e6ff';ctx.globalAlpha=.48;ctx.fillRect(p.vx<0?0:p.x,p.y-2,p.vx<0?p.x:W-p.x,3);ctx.restore();continue}if(p.friendly){ctx.save();ctx.shadowColor='#d5ff8c';ctx.shadowBlur=15;ctx.fillStyle='#dfef8b';ctx.beginPath();ctx.ellipse(p.x,p.y,13,9,0,0,Math.PI*2);ctx.fill();ctx.fillStyle='#faffdf';ctx.beginPath();ctx.arc(p.x+Math.sign(p.vx)*3,p.y-1,5,0,Math.PI*2);ctx.fill();ctx.restore()}else sprite('ink',p.x,p.y+11,65,22,p.vx<0)}
}
function drawAbyssFX(s){s.fx=s.fx.filter(f=>s.t-f.at<.8);for(const f of s.fx){const d=s.t-f.at;ctx.save();ctx.globalAlpha=Math.min(1,(.8-d)*3);txt(f.text,f.x,f.y-d*55,26,f.color);ctx.restore()}}
function draw(){const s=state;ctx.clearRect(0,0,W,H);ctx.fillStyle='#183c35';ctx.fillRect(0,0,W,H);if(s.kind==='journey')return drawTrail(s);
 drawAbyssBackground(s);drawAbyssArena(s);
 ctx.save();if(s.t<s.immune&&Math.floor(s.t*16)%2)ctx.globalAlpha=.45;{let floor=G;for(const p of s.platforms)if(s.x>=p.x&&s.x<=p.x+p.w&&s.y<=p.y+2)floor=Math.min(floor,p.y);shadowAt(s.x,floor,PLAYER_W,floor-s.y);const pulse=Math.max(0,1-(s.t-Math.max(s.motionAt,s.landedAt))/.12);movingSprite(s.facing===1?'playerRight':'playerLeft',s.x,s.y,PLAYER_W,s.vy,s.grounded,s.t,pulse,s.moving);if(s.t<s.healGlow){ctx.strokeStyle='#a9ffb6';ctx.lineWidth=3;ctx.beginPath();ctx.ellipse(s.x,s.y-25,47,58,0,0,Math.PI*2);ctx.stroke()}if(s.t<s.attackMotion){ctx.strokeStyle='#eaffab';ctx.lineWidth=4;ctx.beginPath();ctx.arc(s.x+s.facing*26,s.y-38,27,s.facing>0?-1.2:Math.PI-1.2,s.facing>0?1.2:Math.PI+1.2);ctx.stroke()}}ctx.restore();drawAbyssFX(s);if(s.t<s.noticeUntil)txt(s.notice,W/2,190,26,'#fff6b4');
}
function loop(now){if(view!=='play'||!state||state.ended)return;if(state.kind==='catch'){catchLoop(now);return}let dt=Math.min(state.kind==="journey" ? .09 : .035,Math.max(0,(now-last)/1000));if(now-last>250){held.clear();dt=0}last=now;let s=state;if(s.sceneReadyAt&&now<s.sceneReadyAt){frame=requestAnimationFrame(loop);return}if(s.sceneReadyAt){s.sceneReadyAt=0;held.clear();frame=requestAnimationFrame(loop);return}if(!s.paused){if(s.kind==='abyss'){s.t+=dt;updateAbyss(dt)}else {const steps=Math.max(1,Math.ceil(dt*90));for(let i=0;i<steps&&!s.ended;i++){s.t+=dt/steps;updateJourney(dt/steps)}}if(s.ended)return;draw();let status=dialog.querySelector('#hcStatus');if(s.kind==='abyss')updateAbyssHUD();else {const label=(held.has('down')?'뒤로':held.has('up')?'앞으로':'자동 달리기')+' · '+(s.distance>=DOUBLE_JUMP_M?(s.airJumpUsed?'착지 대기':'2단 점프'):'점프');if(status.textContent!==label)status.textContent=label}}frame=requestAnimationFrame(loop)}
function resultReward(label,art,value,note=''){return '<div class="hc-result-reward '+(!value?'hc-no-reward':'')+'">'+(art?'<img src="'+art+'" alt="">':'')+'<div><span>'+label+'</span><b>+'+Number(value||0).toLocaleString('ko-KR')+'</b>'+(note?'<small>'+note+'</small>':'')+'</div></div>'}
function resultHero(k,clear,score,best,previousBest,reason,breakdown){
 const abyss=k==='abyss',unit=k==='machine'?' 점':raids[k]?' / '+raids[k].max.toLocaleString():abyss?' / 1,000':' m',record=score>previousBest;
 return '<div class="hc-result-hero" style="background-image:url('+A[k+'Banner']+')"><div class="hc-result-score"><div class="hc-result-name">'+keynames[k]+(state?.difficulty?' · '+difficultyName(state.difficulty):'')+'</div><span>'+(raids[k]?'도전 점수':abyss?'심연 점수':'달린 거리')+'</span><strong>'+score.toLocaleString('ko-KR')+'<small>'+unit+'</small></strong><div class="hc-result-best">최고 기록 '+best.toLocaleString('ko-KR')+unitFor(k)+(record?' <b>신기록!</b>':'')+'</div><div class="hc-result-status '+(clear?'success':'')+'">'+(clear?(reason||'도전 성공'):reason==='중도 종료'?reason:'도전 실패'+(reason?' · '+reason:''))+'</div>'+ (k==='machine'&&breakdown?'<div class="hc-score-breakdown">보스 +'+integer(breakdown.bossDamage).toLocaleString('ko-KR')+' · 잡몹 +'+integer(breakdown.minionPoints).toLocaleString('ko-KR')+' · 피격 −'+integer(breakdown.damageTaken).toLocaleString('ko-KR')+'</div>':'')+'</div></div>'
}
function end(clear,winPlayed=false){const s=state;if(!s||s.ended)return;if(s.kind==='catch'){finishCatch(clear);return}
 if(s.kind==='journey'&&s.completed){clear=true;winPlayed=true;s.endReason='900 m 완주 · '+(s.endReason==='900 m 완주'?'기록 저장':s.endReason||'기록 도전 종료')}
 root.DumiAudio?.setChallenge('');if(!clear||!winPlayed)root.DumiAudio?.play(clear?'win':'lose');s.ended=true;cancelAnimationFrame(frame);held.clear();let r=bridge.records(),score=s.kind==='abyss'||raids[s.kind]?s.damage:Math.floor(s.distance);if(s.kind==='abyss'||raids[s.kind]){s.loot=raids[s.kind]?raidReward(score,clear,/중도|포기/.test(s.endReason||'')):abyssReward(score,clear,/중도|포기/.test(s.endReason||''));
 const scale=root.DumiRecords.rewardMultiplier(s);
 s.loot.bp=s.difficulty==='easy'?Math.floor(s.loot.bp/2):s.loot.bp*scale;
 if(s.difficulty==='easy'){s.loot.shards=s.loot.tickets=s.loot.relicQty=0;s.rareRewards=[]}
 else{s.loot.shards*=scale;s.loot.tickets*=scale;}
 r.bp=integer(r.bp)+s.loot.bp;r.whaleShards=integer(r.whaleShards)+s.loot.shards;r.whaleTickets=integer(r.whaleTickets)+s.loot.tickets}else settleJourneyLoot(r,s,score);const previousBest=normalize(r)[s.kind].best;finishRecord(r,s.kind,score,clear,s.loot,Date.now(),s.difficulty);bridge.persist();let k=s.kind;view='result';section(k==='journey'?(clear?'클리어!':'실패!'):(clear?'도전 성공!':s.endReason==='중도 종료'?'도전 종료':'도전 실패'),resultHero(k,clear,score,normalize(r)[k].best,previousBest,s.endReason,s.breakdown)+(clear&&s.difficulty!=='easy'&&k!=='journey'?DumiGuardians.reward(r,k,true):'')+
 '<section class="hc-result-loot"><div class="hc-result-subhead"><h2>획득 보상</h2><span>남은 도전 '+quota(r,k).left+'/'+limit(k)+'회</span></div>'+
 (k==='journey'&&s.collected?'<button class="hc-primary hc-reveal-button" data-reveal>수집 보상 한 번에 열기 · '+s.collected+'개</button>':'')+
 '<div class="hc-result-rewards" '+(k==='journey'&&s.collected?'data-journey-rewards hidden':'')+'>'+
 resultReward('BP','assets/vector/xp.svg',s.loot.bp,k==='journey'?'거리 '+s.distanceBP+' · 수집 '+(s.loot.bp-s.distanceBP):'')+
 (s.difficulty==='easy'?'<div>이지 · 아이템 보상 없음</div>':resultReward('듀브크 조각',root.DumiDuvkItems?.shard,s.loot.shards)+resultReward('소환권',root.DumiDuvkItems?.ticket,s.loot.tickets))+((s.rareRewards||s.breakdown?.rareRewards)?.length?'<div class="hc-field-rewards">'+(s.rareRewards||s.breakdown.rareRewards).map(v=>'<b>'+v+'</b>').join('')+'</div>':'')+'</div>'+
 (s.loot.relicQty&&raids[k]?'<div class="hc-clear-relic"><img src="assets/raids/'+k+'-relic-v114.webp" alt=""><b>'+raids[k].relic+' +'+s.loot.relicQty+' · 누적 '+root.DumiRecords.relicTotal(r,21+['machine','giant','liquid'].indexOf(k))+'개</b></div>':s.loot.relicQty&&k==='abyss'?'<div class="hc-clear-relic"><img src="'+root.DumiRelicArt?.abyss+'" alt=""><b>심연의 문장 +'+s.loot.relicQty+'</b></div>':'')+'</section>'+
 (root.DumiCollection.pendingCrystals(r)?'<section class="hc-crystal-claim"><button class="hc-primary crystal-claim-button" data-crystal-batch><img src="assets/crystal.webp" alt=""><span>수정체 '+root.DumiCollection.pendingCrystals(r)+'개 모두 개봉</span></button><div data-crystal-results></div></section>':'')+(root.DumiSave?.guestTrialCard()||'')+'<div class="hc-actions hc-result-actions"><button class="hc-sub" data-rank>랭킹 보기</button><button class="hc-primary" data-menu>챌린지 목록</button></div>');dialog.classList.add('hc-result-panel');DumiGuardians.bindBonds(dialog);dialog.querySelector('[data-crystal-batch]')?.addEventListener('click',e=>{const button=e.currentTarget;if(button.disabled||root.DumiSave?.isBusy()||!root.DumiCollection.pendingCrystals(r))return;button.disabled=true;const before={bp:r.bp,pendingCrystals:r.pendingCrystals,owned:{...r.owned},crystalsOpened:r.crystalsOpened||0,crystalsAlive:r.crystalsAlive||0,lifeDust:r.lifeDust||0,rescueMisses:r.rescueMisses||0};const batch=root.DumiCollection.openStoredCrystals(r);if(!bridge.persist()){Object.assign(r,before);button.disabled=false;return}button.hidden=true;dialog.querySelector('[data-crystal-results]').innerHTML='수정체 '+batch.opened+'개 · +'+batch.bp+' BP';prism.challenge(dialog,batch)});dialog.querySelector('[data-reveal]')?.addEventListener('click',e=>{e.currentTarget.hidden=true;const rewards=dialog.querySelector('[data-journey-rewards]');rewards.hidden=false;rewards.classList.add('hc-reward-revealed');root.DumiAudio?.play('pickup')},{once:true});dialog.querySelector('[data-guest-signup]')?.addEventListener('click',()=>{close();root.DumiSave.openGuestGate(true)});dialog.querySelector('[data-guest-login]')?.addEventListener('click',()=>{close();root.DumiSave.openGuestGate()});dialog.querySelector('[data-menu]').onclick=()=>{if(root.DumiSave?.guestTrialUsed()){close();root.DumiSave.openGuestGate()}else menu()};dialog.querySelector('[data-rank]').onclick=()=>rank(k)}
const CATCH_MIN_BP=500,CATCH_MAX_BP=1000;
const catchRange=CATCH_MIN_BP+'~'+CATCH_MAX_BP.toLocaleString('ko-KR');
const catchRewards=[
 {kind:'bp',chance:34,count:100,label:'추가 100 BP'},
 {kind:'bp',chance:20,count:150,label:'추가 150 BP'},
 {kind:'bp',chance:10,count:300,label:'추가 300 BP'},
 {kind:'ticket',chance:15,count:2,label:'듀브크 소환권 2장'},
 {kind:'crystal',chance:4,count:2,label:'듀미의 수정체 2개'},
 {kind:'spirit',chance:6,count:1,label:'정령 아이템 1개'},
 {kind:'gem',chance:6,count:1,label:'원석 아이템 1개'},
 {kind:'bp',chance:5,count:500,label:'추가 500 BP'}
];
function catchChoice(random=Math.random){let n=random()*100;for(const row of catchRewards){if(n<row.chance)return row;n-=row.chance}return catchRewards.at(-1)}
function catchReward(r,random=Math.random){const row=catchChoice(random),baseBP=CATCH_MIN_BP+Math.floor(random()*(CATCH_MAX_BP-CATCH_MIN_BP+1));let label=row.label,art='',bp=baseBP,tickets=0,crystals=0;const list=root.DumiRecords;
 if(row.kind==='bp'){bp+=row.count;art='assets/vector/xp.svg'}
 else if(row.kind==='ticket'){tickets=row.count;r.whaleTickets=integer(r.whaleTickets)+tickets;art=root.DumiDuvkItems?.ticket||''}
 else if(row.kind==='crystal'){crystals=row.count;root.DumiCollection.queueCrystals(r,crystals);art='assets/crystal.webp'}

 else if(row.kind==='spirit'){const pool=list.companions,c=pool[Math.min(pool.length-1,Math.floor(random()*pool.length))];list.addItem(r,c.id,row.count);label=c.name+' '+row.count+'개';art=c.art}
 else if(row.kind==='gem'){const pool=list.gems,g=pool[Math.min(pool.length-1,Math.floor(random()*pool.length))];list.addItem(r,g.id,row.count);label=g.name+' '+row.count+'개';art=g.art}
 r.bp=integer(r.bp)+bp;
 return {reward:row.kind==='bp'?bp.toLocaleString('ko-KR')+' BP':baseBP.toLocaleString('ko-KR')+' BP + '+label,bonusLabel:label,kind:row.kind,art,bp,baseBP,tickets,crystals,shards:0}
}
function catchRewardHTML(loot){return '<div class="hc-catch-reward-grid"><div class="hc-catch-prize hc-catch-base"><img src="assets/vector/xp.svg" alt=""><div><small>기본 보상</small><strong>+'+loot.baseBP.toLocaleString('ko-KR')+' BP</strong></div></div><div class="hc-catch-prize '+(loot.kind==='bp'?'':'rare')+'">'+(loot.art?'<img src="'+loot.art+'" alt="">':'')+'<div><small>추가 랜덤 보상</small><strong>'+loot.bonusLabel+'</strong></div></div></div><div class="hc-catch-total"><span>총 획득 BP</span><b>+'+loot.bp.toLocaleString('ko-KR')+' BP</b></div>'+(loot.crystals?'<p class="hc-catch-crystal-note">수정체가 보관함에 지급됐어요. 메인에서 개봉할 수 있습니다.</p>':'')}
function catchBrief(){if(!images.meadow)img('meadow','assets/dew.webp');clearInterval(menuTimer);view='brief';section(keynames.catch,'<div class="hc-hero" style="background-image:url('+A.catchBanner+')"></div><div class="hc-rules"><h2>눈을 깜빡이는 듀미를 찾아라!</h2><p>형형색색의 듀미들이 숲을 돌아다닙니다. 눈을 감는 듀미를 정확히 클릭하거나 터치하면 성공합니다. 눈 감는 시간은 PC 0.5초, 터치 기기 0.4초입니다. 잘못 터치하면 기회가 1회 줄어들며, 3회 오답 또는 45초 경과 시 실패합니다.</p><p>성공 시 기본 '+catchRange+' BP와 랜덤 보상 1개를 함께 받습니다. 사용한 도전권은 60분 뒤 1회씩 충전됩니다.</p><div class="hc-catch-quota"><div><span>남은 도전권</span><strong data-catch-left>5/5회</strong></div><div><span>다음 충전</span><strong data-catch-recharge>모두 충전됨</strong></div><div><span>플레이 제한 시간</span><strong>00:45</strong></div></div><details class="hc-catch-odds"><summary>추가 보상 확률 확인</summary>'+catchRewards.map(row=>'<div><span>'+row.label+'</span><b>'+row.chance+'%</b></div>').join('')+'</details></div><div class="hc-actions"><button class="hc-sub" data-back>돌아가기</button><button class="hc-primary" data-confirm>도전 시작</button></div>');presentBrief('catch');dialog.querySelector('[data-back]').onclick=menu;dialog.querySelector('[data-confirm]').onclick=()=>start('catch');const tick=()=>{if(view!=='brief'||reserving)return;const q=quota(bridge.records(),'catch'),b=dialog.querySelector('[data-confirm]');dialog.querySelector('[data-catch-left]').textContent=q.left+'/5회';dialog.querySelector('[data-catch-recharge]').textContent=q.wait?clock(q.wait):'모두 충전됨';b.disabled=!q.left;b.textContent=q.left?'도전 시작':'충전 대기 중'};tick();menuTimer=setInterval(tick,1000)}
function catchHistory(){clearInterval(menuTimer);view='rank';const o=normalize(bridge.records()).catch;section('보물 뽑기 기록','<div class="hc-record"><div>성공 <b>'+o.clears+'회</b></div><span>도전 '+o.runs+'회</span></div><h2>최근 도전</h2><div class="hc-ranking" id="catchHistory">'+(o.history.length?'':'아직 도전 기록이 없습니다.')+'</div><button class="hc-sub hc-back" data-back>돌아가기</button>');const target=dialog.querySelector('#catchHistory');for(const h of o.history){const row=document.createElement('div'),date=document.createElement('span'),score=document.createElement('b');date.textContent=new Date(h.at).toLocaleString('ko-KR');score.textContent=h.clear?(h.reward||'포착 성공'):'실패';row.append(date,score);target.append(row)}dialog.querySelector('[data-back]').onclick=menu}
const CATCH_TIME=45,BLINK_SECONDS=.5,TOUCH_BLINK_SECONDS=.4;
function catchBlinkDuration(){const n=root.navigator||{};return (/iPad|iPhone|Android/i.test(n.userAgent||'')||(n.platform==='MacIntel'&&n.maxTouchPoints>1)||(n.maxTouchPoints>0&&root.matchMedia?.('(pointer: coarse)')?.matches))?TOUCH_BLINK_SECONDS:BLINK_SECONDS}
function startCatch(){const colors=Object.keys(root.DumiCatchArt||{}),n=24;state={kind:'catch',t:0,paused:false,ended:false,blinkSeconds:catchBlinkDuration(),misses:0,blinkIndex:-1,blinkEnd:0,nextBlink:1.5,shownIndex:-1,creatures:Array.from({length:n},(_,i)=>({color:colors[i%colors.length],col:i%6,row:Math.floor(i/6),phase:Math.random()*Math.PI*2,speed:.65+Math.random()*.8}))};dialog.className='hc-panel hc-play hc-catch-play';dialog.innerHTML='<div class="hc-playhead"><div><small>히든 챌린지</small><h1>보물 뽑기</h1></div><div id="hcStatus" class="hc-catch-status" aria-live="off"><span>남은 기회 <b id="catchMisses">3/3</b></span><span>남은 시간 <b id="catchTime">00:45</b></span></div><button class="hc-x" id="hcExit" aria-label="일시정지">Ⅱ</button></div><div class="hc-stage"><canvas width="'+W+'" height="'+H+'" aria-label="눈 깜빡이는 듀미를 찾아 터치하세요"></canvas><div class="hc-overlay" hidden></div></div><div class="hc-catch-guide">눈을 감은 듀미를 클릭하거나 터치하세요 · 오답 3회 시 종료</div>';canvas=dialog.querySelector('canvas');ctx=canvas.getContext('2d');dialog.querySelector('#hcExit').onclick=askExit;canvas.addEventListener('pointerdown',e=>{if(e.button>0||!e.isPrimary)return;e.preventDefault();const b=canvas.getBoundingClientRect();catchHit((e.clientX-b.left)*(state.boardW||W)/b.width,(e.clientY-b.top)*H/b.height)});resizeMeadow();
 last=performance.now();drawCatch();frame=requestAnimationFrame(loop)}
function resizeMeadow(){
 const width=root.matchMedia('(max-width:600px) and (orientation:portrait)').matches?512:W;
 if(state.boardW===width)return;
 state.boardW=width;
 const scale=clamp(root.devicePixelRatio||1,1,1.5);
 canvas.width=Math.round(width*scale);canvas.height=Math.round(H*scale);
 ctx.setTransform(scale,0,0,scale,0,0);
 canvas.style.aspectRatio=width+'/'+H
}
// Rows are staggered on the meadow. Keep face centres apart even at full stride.
function catchPosition(c,t){
 const step=c.phase+t*c.speed;
 if(state.boardW<W){
  const i=c.row*6+c.col,row=Math.floor(i/4),z=row+.08*Math.cos(step*.87),k=1/(1.37-.074*z);
  const x=256+(i%4-1.5)*(89+31*k)+Math.sin(step)*10*k+(row%2?5:-5);
  const foot=149+91*z+3*z*z,w=89*k,hop=7*k*Math.max(0,Math.sin(step*2.5));
  return {x,y:foot-.43*w-hop,foot,w,hop,lean:.045*Math.cos(step)}
 }
 const row=c.row;
 const z=row+.13*Math.cos(step*.87);
 const k=1/(1.44-z*.14);
 const y=209+119*row+21*row*(row-1)/2+90*(z-row);
 const x=640+(c.col-2.5)*(143+54*k)+Math.sin(step)*23*k+(row%2?12:-12);
 const w=98*k,hop=11*k*Math.pow(Math.max(0,Math.sin(step*2.5)),2);
 return {x,y:y-.43*w-hop,foot:y,w,hop,lean:.052*Math.cos(step)}
}
function meadow(s){
 const t=s.resolving?s.press.at:s.t;
 ctx.save();ctx.translate((s.boardW-W)/2,0);if(!drawImg('meadow',0,0,W,H))drawImg('forest',0,0,W,H);
 const shade=ctx.createRadialGradient(640,360,230,640,360,740);
 shade.addColorStop(0,'#ffe9790d');shade.addColorStop(1,'#04262796');
 ctx.fillStyle=shade;ctx.fillRect(0,0,W,H);
 ctx.restore();s.order=s.creatures.map((c,i)=>{
  c.shown=catchPosition(c,t);return i
 }).sort((a,b)=>s.creatures[a].shown.foot-s.creatures[b].shown.foot);
 for(const i of s.order){
  const c=s.creatures[i],p=c.shown,w=p.w;
  softShade(p.x,p.foot,w*.68,.72-p.hop*.015);
  const selected=s.resolving&&s.resolveClear&&i===s.shownIndex;
  const pop=selected?Math.sin((s.t-t)*9):0;
  ctx.save();ctx.translate(p.x,p.y-21*pop);ctx.rotate(p.lean);
  if(selected){ctx.scale(1+pop*.15,1+pop*.15);oval(0,0,w*.58,w*.58,'#fff39180')}
  drawImg('catch-'+c.color+'-'+(i===s.shownIndex?1:0),-w/2,-w*.455,w,w*.91);
  ctx.restore()
 }
 fireflies(t)
}
function catchHit(x,y){const s=state;if(!s||s.kind!=='catch'||s.paused||s.ended||s.resolving)return false;let index=-1;
 for(let j=s.order.length-1;j>=0;j--){
  const i=s.order[j],p=s.creatures[i].shown,dx=x-p.x,dy=y-p.y;
  const a=Math.cos(p.lean),b=Math.sin(p.lean);
  if(Math.hypot((dx*a+dy*b)/.54,(dy*a-dx*b)/.51)<=p.w*1.12){index=i;break}
 }
 const correct=index>=0&&index===s.shownIndex;
s.press={x,y,at:s.t,correct,index};if(correct){root.DumiAudio?.play('pickup');s.resolving=true;s.resolveClear=true;s.resolveUntil=s.t+.32;return true}
root.DumiAudio?.play('miss');s.misses++;s.flashUntil=s.t+.48;s.flashMessage=index<0?'앗! 듀미를 놓쳤어요.':'앗! 아직 눈을 뜨고 있어요.';if(s.misses>=3){s.reason='오답 3회';s.resolving=true;s.resolveClear=false;s.resolveUntil=s.t+.4}return false}
function catchLoop(now){const s=state;const delta=now-last,dt=delta>250?0:Math.max(0,Math.min(.25,delta/1000));last=now;if(!s.paused){s.t+=dt;if(s.resolving){if(s.t>=s.resolveUntil){finishCatch(s.resolveClear);return}drawCatch();frame=requestAnimationFrame(loop);return}if(s.t>=CATCH_TIME){s.reason='시간 초과';finishCatch(false);return}if(s.blinkIndex>=0&&s.t>=s.blinkEnd)s.blinkIndex=-1;if(s.blinkIndex<0&&s.t>=s.nextBlink){s.blinkIndex=Math.floor(Math.random()*s.creatures.length);s.blinkEnd=s.t+(s.blinkSeconds||BLINK_SECONDS);s.nextBlink=s.blinkEnd+1.1+Math.random()*1.3}drawCatch()}frame=requestAnimationFrame(loop)}
function drawCatchPress(s){const p=s.press;if(!p)return;const age=s.t-p.at;if(age<0||age>.46)return;const progress=age/.46,color=p.correct?'#f7d96e':'#f47977';ctx.save();ctx.globalAlpha=1-progress*.82;ctx.lineWidth=5;ctx.strokeStyle=color;ctx.fillStyle=p.correct?'#395f35':'#823c37';ctx.beginPath();ctx.arc(p.x,p.y,24+progress*48,0,Math.PI*2);ctx.stroke();ctx.globalAlpha=1-progress*.65;ctx.lineWidth=3;ctx.strokeStyle='#fff8df';ctx.beginPath();ctx.arc(p.x,p.y,Math.max(12,32-progress*18),0,Math.PI*2);ctx.fill();ctx.stroke();ctx.lineWidth=5;ctx.lineCap='round';ctx.strokeStyle=color;ctx.beginPath();if(p.correct){ctx.moveTo(p.x-10,p.y);ctx.lineTo(p.x-3,p.y+7);ctx.lineTo(p.x+11,p.y-8)}else{ctx.moveTo(p.x-8,p.y-8);ctx.lineTo(p.x+8,p.y+8);ctx.moveTo(p.x+8,p.y-8);ctx.lineTo(p.x-8,p.y+8)}ctx.stroke();ctx.restore()}
function drawCatch(){resizeMeadow();const s=state;ctx.clearRect(0,0,W,H);ctx.fillStyle='#c9e7ca';ctx.fillRect(0,0,W,H);if(!s.resolving)s.shownIndex=s.blinkIndex;meadow(s);if(s.flashUntil>s.t){ctx.fillStyle='#712d29a8';ctx.fillRect(0,0,W,60);txt(s.flashMessage||'다시 찾아보세요!',s.boardW/2,40,26,'#fff0d6')}else if(s.resolving&&s.resolveClear){ctx.fillStyle='#245c3dd9';ctx.fillRect(0,0,W,60);txt('포착 성공!',s.boardW/2,40,26,'#fff0be')}drawCatchPress(s);const seconds=Math.max(0,Math.ceil(CATCH_TIME-(s.resolving?s.press.at:s.t))),timer=dialog.querySelector('#catchTime'),misses=dialog.querySelector('#catchMisses');misses.textContent=(3-s.misses)+'/3';misses.classList.toggle('miss-flash',s.flashUntil>s.t);timer.textContent='00:'+String(seconds).padStart(2,'0');timer.classList.toggle('urgent',seconds<=10)}
function finishCatch(clear){const s=state;if(!s||s.ended)return;root.DumiAudio?.setChallenge('');root.DumiAudio?.play(clear?'win':'lose');s.ended=true;cancelAnimationFrame(frame);held.clear();const r=bridge.records(),loot=clear?catchReward(r):{bp:0,tickets:0,shards:0,reward:''};loot.seconds=Math.ceil(s.resolving?s.press.at:s.t);finishRecord(r,'catch',clear?1:0,clear,loot);bridge.persist();view='result';section(clear?'듀미 포착 성공!':'도전 종료','<div class="hc-hero" style="background-image:url('+A.catchBanner+')"></div><div class="hc-catch-result"><h2>'+(clear?'포착 보상 획득!':s.reason||'도전 종료')+'</h2>'+(clear?catchRewardHTML(loot):'<p>다음 도전에서 눈을 깜빡이는 듀미를 찾아보세요.</p>')+'<p>남은 도전 '+quota(r,'catch').left+'/5회</p></div>'+(root.DumiSave?.guestTrialCard()||'')+'<div class="hc-actions"><button class="hc-primary" data-menu>챌린지 목록</button><button class="hc-sub" data-rank>나의 기록</button></div>');dialog.querySelector('[data-guest-signup]')?.addEventListener('click',()=>{close();root.DumiSave.openGuestGate(true)});dialog.querySelector('[data-guest-login]')?.addEventListener('click',()=>{close();root.DumiSave.openGuestGate()});dialog.querySelector('[data-menu]').onclick=()=>{if(root.DumiSave?.guestTrialUsed()){close();root.DumiSave.openGuestGate()}else menu()};dialog.querySelector('[data-rank]').onclick=catchHistory;dialog.classList.add('hc-result-panel','hc-catch-result-panel')}
function completeNativeAbyss(score,clear,reason,rareRewards=[],difficulty='normal'){if(view!=='native')return;state={kind:'abyss',difficulty,damage:score,ended:false,endReason:reason,rareRewards};view='play';dialog.showModal();end(clear,true)}
function completeNativeRaid(kind,score,clear,reason,breakdown){if(view!=='native'||!raids[kind])return;state={kind,difficulty:breakdown?.difficulty,damage:integer(score,kind==='machine'?1e8:raids[kind].max),ended:false,endReason:reason,breakdown};view='play';dialog.showModal();end(clear,true)}
root.DumiChallenge={completeNativeRaid,completeNativeAbyss,init,open,cardsHTML,bindCards,active:()=>!!dialog?.open,normalize,quota,enter,abyssReward,raidReward,journeyReward,journeyGapAt,finishRecord,catchReward,catchChoice,catchHit};
})(window);
