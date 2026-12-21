// Native raid extensions: use standard stage player, physics, input, HUD and frame loop.
const RAID=window.DumiRaids;
const duelArt=n=>'assets/raids/duel-guardian/'+n+'.webp';
const raidArt=n=>n==='duel'?duelArt('guardian-full'):n==='duel-map'?duelArt('sanctuary-art'):n.startsWith('duel-minion-')?duelArt(n.replace('duel-','')):'assets/raids/'+n+'.webp';
const duelLayerFiles={leftRing:'left-ring',rightRing:'right-ring',body:'body',leftHand:'left-hand',rightHand:'right-hand',head:'head',core:'core'};
const duelBrokenFiles={crown:'head-broken',leftHand:'left-hand-broken',rightHand:'right-hand-broken',leftRing:'left-ring-broken',rightRing:'right-ring-broken'};
const duelFxFiles={'giant-fist':'left-hand','giant-rockfall':'fx-rockfall','machine-beam':'fx-waterfall','giant-spikes':'fx-eruption','liquid-vortex':'fx-vortex','giant-burst':'fx-crystalburst','cannon-pillar':'fx-column'};
function preloadDuelArt(){for(const n of new Set(['guardian-full','sanctuary-art','minion-1','minion-2','minion-3','fx-ring',...Object.values(duelLayerFiles),...Object.values(duelBrokenFiles),...Object.values(duelFxFiles)])){const im=new Image();im.src=duelArt(n)}}
function renderDuelArt(el){
 const art=document.createElement('div');art.className='duel-guardian-art';
 const full=new Image();full.className='duel-guardian-full';full.src=duelArt('guardian-full');full.alt='듀엘의 수호자';art.append(full);
 const layers=document.createElement('div');layers.className='duel-guardian-layers';art.append(layers);
 const loaded=Object.entries(duelLayerFiles).map(([part,file])=>{const im=new Image();im.className='duel-layer';im.dataset.part=part;im.alt='';im.src=duelArt(file);layers.append(im);return im.decode()});
 Promise.allSettled(loaded).then(results=>{if(results.every(r=>r.status==='fulfilled'))art.classList.add('duel-art-ready')});
 el.append(art);
}
function duelBreakArt(el,id){
 const part=id==='crown'?'head':id,im=el.querySelector('.duel-layer[data-part="'+part+'"]');
 if(!im||!duelBrokenFiles[id])return;
 im.src=duelArt(duelBrokenFiles[id]);
 // The crown loses only its crystal; the other destroyed parts crumble and disappear.
 const fx=new Image();fx.className='duel-break-debris';fx.alt='';fx.src=duelArt(id==='crown'?'fx-crystalburst':'fx-rockfall');
 const art=el.querySelector('.duel-guardian-art');const pos={crown:[50,15],leftHand:[17,77],rightHand:[83,77],leftRing:[16,28],rightRing:[84,28]}[id];
 fx.style.left=pos[0]+'%';fx.style.top=pos[1]+'%';art.append(fx);setTimeout(()=>fx.remove(),900);
}
const raidAtlas={"width":2048,"height":1584,"art":{"giant-rockfall":[5,5,334,428],"cannon-pillar":[347,5,321,390],"giant-fist":[676,5,411,385],"giant-stomp":[1095,5,422,373],"giant-burst":[1525,5,513,372],"giant-roots":[5,441,404,346],"gear-saw":[417,441,350,336],"liquid-vortex":[775,441,344,319],"machine-core":[1127,441,398,310],"cannon-missiles":[1533,441,329,303],"liquid-ring":[5,795,310,301],"machine-punch":[323,795,367,297],"giant-spikes":[698,795,441,285],"machine-saw":[1147,795,287,284],"liquid-drops":[1442,795,326,278],"gear-dash":[5,1104,346,267],"machine-shield":[359,1104,383,259],"liquid-splash":[750,1104,339,258],"machine-rockets":[1097,1104,319,256],"gear-wave":[1424,1104,567,222],"liquid-puddle":[5,1379,358,200],"cannon-shot":[371,1379,387,189],"liquid-wave":[766,1379,378,167],"machine-beam":[1152,1379,402,165]}};
const raidAtlasUrl='assets/raids/skill-atlas-v114.webp';
const raidPatterns={
 machine:[['동력포','beam',.18,.28,20,'machine-beam'],['회전 톱니','wheel',.08,.21,17,'machine-saw'],['기계 주먹','burst',.13,.34,18,'machine-punch'],['에메랄드 미사일','wave',.12,.27,22,'machine-rockets'],['동력 방벽','burst',.15,.32,21,'machine-shield'],['동력핵 폭발','burst',.17,.38,25,'machine-core']],
 gear:[['회전 톱니','wheel',.08,.20,12,'gear-saw'],['이중 톱니 돌진','wave',.13,.20,15,'gear-wave'],['기어 탄환','wheel',.08,.20,14,'gear-dash']],
 armor:[['중장갑 강타','burst',.12,.30,15,'machine-punch'],['충격파','wave',.12,.19,16,'gear-wave'],['동력 분출','pillar',.06,.42,16,'cannon-pillar']],
 giant:[['대지 강타','burst',.16,.32,22,'giant-fist'],['암석 낙하','rain',.08,.70,20,'giant-rockfall'],['뿌리 속박','pillar',.10,.45,18,'giant-roots'],['거인의 발구르기','burst',.16,.28,24,'giant-stomp'],['대지 균열','wave',.15,.26,21,'giant-spikes'],['협곡 붕괴','burst',.20,.45,26,'giant-burst']],
 duel:[['유적의 손','burst',.22,.34,34,'giant-fist'],['수정 파편비','rain',.11,.66,28,'giant-rockfall'],['쌍폭포 광선','beam',.16,.34,32,'machine-beam'],['대지 공명','wave',.18,.25,38,'giant-spikes'],['중력 붕괴','burst',.24,.46,42,'liquid-vortex'],['태고의 심판','burst',.28,.48,55,'giant-burst']],
 liquid:[['침식 파동','wave',.13,.20,16,'liquid-wave'],['액체 분출','pillar',.10,.38,17,'liquid-splash'],['분열 액체','rain',.09,.45,18,'liquid-drops'],['변종 회전','wheel',.09,.23,19,'liquid-ring'],['침식 웅덩이','burst',.14,.15,18,'liquid-puddle'],['변종 소용돌이','burst',.15,.37,24,'liquid-vortex']]
};
function raidSprite(el,key,d=0){
 const f=raidAtlas.art[key];if(!f)return;
 const [sx,sy,sw,sh]=f;
 el.style.backgroundImage='url("'+raidAtlasUrl+'")';
 el.style.backgroundSize=(raidAtlas.width/sw*100)+'% '+(raidAtlas.height/sh*100)+'%';
 el.style.backgroundPosition=(sx/(raidAtlas.width-sw)*100)+'% '+(sy/(raidAtlas.height-sh)*100)+'%';
 el.style.backgroundRepeat='no-repeat';
 el.style.setProperty('--raid-art-ratio',sw+'/'+sh);
 el.style.setProperty('--raid-art-facing',d<0?-1:1);
}
function raidFitArt(key,r,h,w,H){
 const f=raidAtlas.art[key];if(!f||!w||!H)return {r,h};
 const ratio=f[2]/f[3],px=Math.min(r*2*w,h*H*ratio);
 return {r:px/(2*w),h:px/ratio/H};
}
const DUEL_TERRAIN={floor:.739,platforms:[[.126,.394,.246],[.361,.514,.112],[.277,.600,.147],[.690,.514,.110],[.779,.600,.125],[.883,.394,.232]]};
const DUEL_LIMIT=1200;
function duelTerrain(a){
 const w=game.clientWidth,h=game.clientHeight;if(!w||!h||a.terrainW===w&&a.terrainH===h)return;
 const factor=Math.max(1,Math.min(1.54,w/h/(1672/941))),old=a.terrainFactor||factor;
 const mapY=y=>.5+(y-.5)*factor;
 ground=mapY(DUEL_TERRAIN.floor);a.terrainW=w;a.terrainH=h;a.terrainFactor=factor;
 game.style.setProperty('--duel-map-height',factor*100+'%');game.style.setProperty('--duel-floor-bottom',(1-ground)*100+'%');
 const pts=DUEL_TERRAIN.platforms;
 if(platforms.length!==pts.length)platforms.splice(0,platforms.length,...pts.map(([px,py,pw])=>({x:px,z:ground-mapY(py),w:pw,baseX:px,dx:0,amp:0,rate:0,sign:1})));
 else pts.forEach(([px,py,pw],i)=>Object.assign(platforms[i],{x:px,baseX:px,z:ground-mapY(py),w:pw,dx:0,amp:0}));
 if(factor!==old){z*=factor/old;for(const c of [...a.crabs,...(a.party||[])])c.z*=factor/old}
 drawPlatforms();
}
function duelSkinVitals(a){a.vitalSkins=[['hpbar','linear-gradient(90deg,#904f4b,#c38370)'],['manaFill','linear-gradient(90deg,#306e77,#7baea9)']].map(([id,color])=>{const el=$(id),value=el.style.getPropertyValue('background'),priority=el.style.getPropertyPriority('background');el.style.setProperty('background',color,'important');return {id,value,priority}})}
function duelRestoreVitals(a){for(const {id,value,priority} of a.vitalSkins||[]){const el=$(id);if(value)el.style.setProperty('background',value,priority);else el.style.removeProperty('background')}}
function duelClock(seconds){const n=Math.max(0,Math.ceil(seconds));return String(Math.floor(n/60)).padStart(2,'0')+':'+String(n%60).padStart(2,'0')}
function startNativeRaid(kind,difficulty='normal'){
 if(kind==='duel'&&!window.DumiRaidLaunchConfirmed){show('raidIntro');return}
 if(kind==='duel'&&!window.DumiRaidTicketAuthorized){popup('레이드 입장 확인이 필요합니다.','#ffe5a0');return}
 const duelPreview=kind==='duel'&&!!window.DumiRaidPreviewMode;
 if(kind==='duel'){window.DumiRaidTicketAuthorized=false;window.DumiRaidLaunchConfirmed=false;window.DumiRaidPendingStart=false;window.DumiRaidPreviewMode=false;return launchSanctuary(duelPreview)}
 if(!RAID[kind])return;const preloader=document.createElement('img');preloader.src=raidAtlasUrl;clearBoss();clearNativeAbyssObjects();$('enemies').innerHTML='';$('stageHazards').innerHTML='';$('bossNotice').hidden=true;$('bossHud').hidden=true;document.getElementById('duelRaidParts')?.remove();document.querySelectorAll('.duel-ai-player').forEach(el=>el.remove());const c=DumiCollection.byId(records.selected);
 state={...initial(),difficulty,abyssMode:true,mapStage:kind==='duel'?30:7,level:kind==='machine'?1:kind==='duel'?DumiRecords.journey(records).level:c.level||1,enhance:0};state.maxLevel=state.level;state.hp=stateHpCap(state);
 // Isolate raid from the previous story dungeon: never allow its stage boss or hidden-boss plan to spawn here.
 journey=false;stageBossWon=true;bossPlan=null;bossPlanAt=Infinity;stageBossWonAt=0;shipAt=shipStart=null;journeyPending=0;journeyNextSpawn=Infinity;journeySpawnMark=Infinity;journeyStarted=Infinity;
 abyssRun={kind,difficulty:state.difficulty,preview:duelPreview,phase:1,score:0,bossDamage:0,damageTaken:0,crabs:[],hazards:[],drops:[],nextDrop:1.4,revived:false,nextSkill:3,skill:0,crabAt:kind==='duel'?1.2:5,spawned:0,stompAt:0,transitionAt:0,completed:0,kills:0,originalPlatforms:platforms.map(p=>({...p})),originalGround:ground,nextUltimateAt:26,reverseUntil:0,reverseWarnUntil:0,nextMalfunctionAt:Infinity,liquidSpawnCount:0,liquidMutantMisses:0};
 if(typeof resetRareField==='function')resetRareField(true);resetSpirit();cam=0;runOpen=true;guardAdventure();x=.22;z=vy=0;grounded=true;airJumpUsed=false;attackDirection=1;facing=dir=0;healAt=attackAt=0;elapsed=0;immuneUntil=1.3;regionShown=-1;
 const points=kind==='duel'?[]:kind==='machine'?[[.16,.12,.15],[.35,.24,.13],[.55,.35,.13],[.77,.14,.16],[.87,.30,.12]]:[];
 platforms.splice(0,platforms.length,...points.map(([x,z,w],i)=>({x,z,w,baseX:x,dx:0,amp:kind==='duel'?0:i%2?.026:.008,rate:.8+i*.06,sign:i%2?-1:1})));drawPlatforms();
 game.classList.add('abyss-native','raid-native','raid-'+kind);document.body.classList.add('abyss-native-run');
 boss=null;rushReadyAt=0;if(kind==='machine')prepareRideArt();
 if(kind==='duel'){game.classList.remove('in-grove','in-wreck');document.querySelectorAll('.glade,.glade-status').forEach(el=>el.remove());grove=null;}else grove=openGrove(true);
 if(kind==='duel'){document.body.classList.add('duel-sanctuary-run');preloadDuelArt();regionShown=-1;raidRegion();raidMapBadge();duelTerrain(abyssRun);duelSkinVitals(abyssRun);}
 resume(true);if(kind==='duel'){duelTerrain(abyssRun);renderSceneFirstFrame();}
}

function duelPartsUI(a){
 let ui=document.getElementById('duelRaidParts');if(ui)ui.remove();
 ui=document.createElement('div');ui.id='duelRaidParts';ui.className='duel-raid-parts';
 ui.innerHTML='<header>수호자의 봉인 부위</header><div class="duel-part-grid"></div><div class="duel-core-state">외부 봉인을 파괴하면 핵이 노출됩니다.</div>';
 $('bossHud').append(ui);a.partUI=ui;

 const labels={crown:'왕관',leftHand:'왼손',rightHand:'오른손',leftRing:'왼쪽 유적 링',rightRing:'오른쪽 유적 링',core:'중앙 코어'};
 for(const id of [...a.partOrder,'core']){
  const b=document.createElement('div');b.className='duel-part';b.dataset.part=id;
  b.innerHTML='<b>'+labels[id]+'</b><span class="bar"><i></i></span><small></small>';ui.querySelector('.duel-part-grid').append(b)
 }
 duelSyncParts(a)
}
function duelSyncParts(a){
 if(!a.partUI)return;
 for(const [id,hp] of Object.entries(a.parts)){
  const el=a.partUI.querySelector('[data-part="'+id+'"]');if(!el)continue;
  const max=a.partMax?.[id]||1;
  el.classList.toggle('broken',hp<=0);if(boss?.el){const cls='duel-part-'+id+'-broken';if(hp<=0&&!boss.el.classList.contains(cls))duelBreakArt(boss.el,id);boss.el.classList.toggle(cls,hp<=0)}el.querySelector('i').style.width=Math.max(0,hp/max*100)+'%';el.querySelector('small').textContent=hp<=0?'파괴 완료':Math.ceil(hp).toLocaleString('ko-KR')
 }
 const exposed=a.partOrder.every(id=>a.parts[id]<=0);a.coreExposed=exposed;
 boss?.el?.classList.toggle('duel-core-exposed',exposed);a.partUI.querySelector('.duel-core-state').textContent=exposed?'✦ 중앙 코어 노출! 코어를 공격하세요.':'외부 봉인을 파괴하면 핵이 노출됩니다.'
}
function duelDamage(a,amount){
 if(!a||!boss)return 0;
 const active=a.partOrder.find(id=>a.parts[id]>0);
 if(active){const dealt=Math.min(amount,a.parts[active]);a.parts[active]-=dealt;boss.hp=Math.max(0,boss.hp-dealt);duelSyncParts(a);return dealt}
 if(!a.coreExposed)return 0;
 const core=Math.min(amount,a.parts.core);a.parts.core-=core;boss.hp=Math.max(0,boss.hp-core);duelSyncParts(a);return core
}
function duelPartyHitFx(target){
 const fx=document.createElement('i');fx.className='duel-ai-hit-fx';fx.style.backgroundImage='url('+duelArt('fx-crystalburst')+')';
 fx.style.left=(target.x*100)+'%';fx.style.bottom=((1-ground+(target.z||0)+.055)*100)+'%';
 game.append(fx);setTimeout(()=>fx.remove(),420);
}
function duelTickParty(a,dt,w,h){
 if(!a.party){
  a.party=[];
  const makeNick=()=>Array.from({length:7+Math.floor(Math.random()*2)},()=> 'abcdefghijklmnopqrstuvwxyz0123456789'[Math.floor(Math.random()*36)]).join('');
  const starts=[-.11,.11,.22];
  for(let i=0;i<3;i++){
   const el=document.createElement('div'),nickname=window.DumiRaidRecruitNames?.[i]||makeNick(),im=document.createElement('img');
   el.className='duel-ai-player';el.dataset.role='대원 '+(i+1);el.setAttribute('aria-label','동료 '+nickname);im.src=sprite.src;im.alt='';el.append(im);
   game.append(el);
   const home=Math.max(.08,Math.min(.9,x+starts[i]));
   a.party.push({el,role:i,nickname,home,x:home,z:0,vx:0,vy:0,facing:1,slot:i+9,grounded:true,support:null,jumpTarget:null,nextJump:elapsed+1.1+i*.55,nextAttack:elapsed+1.2+i*.35,hp:100});
  }
 }
 const actors=a.party,others=[...actors.map(c=>({c,x:c.x})),{c:{z},x}];
 for(let i=0;i<actors.length;i++){
  const p=actors[i];
  const living=[...a.crabs].filter(c=>c.hp>0);
  let target=null;
  if(living.length){
   target=living.sort((u,v)=>Math.hypot(u.x-p.x,(u.z-p.z)*.7)-Math.hypot(v.x-p.x,(v.z-p.z)*.7))[0];
  }else if(boss)target=boss;
  const targetX=target?Math.max(.08,Math.min(.92,target.x+[-.075,.09,.15][i])):Math.max(.08,Math.min(.9,x+[-.12,.12,.24][i]));
  const targetZ=target?(target.z||0):0;
  raidAdvanceMachine(p,dt,targetX,others,targetZ);
  p.el.style.left='0';p.el.style.bottom=((1-ground)*100)+'%';
  p.el.style.transform='translate3d('+(p.x*w).toFixed(2)+'px,'+(-p.z*h).toFixed(2)+'px,0) translateX(-50%)';
  const im=p.el.firstElementChild;if(im.src!==sprite.src)im.src=sprite.src;p.el.style.width=player.offsetWidth+'px';p.el.style.height=player.offsetHeight+'px';
  p.el.style.zIndex='8';p.el.style.opacity='.98';
  if(p.el.dataset.facing!==String(p.facing)){p.el.dataset.facing=String(p.facing);p.el.style.setProperty('--abyss-facing',p.facing<0?1:-1)}
  if(target&&elapsed>=p.nextAttack){
   const close=Math.abs(target.x-p.x)<(target===boss?.24:.145)&&Math.abs((target.z||0)-p.z)<.18;
   if(close){
    p.nextAttack=elapsed+(i===0?1.45:i===1?1.7:1.95);
    duelPartyHitFx(target);
    if(target===boss&&boss){
     const amount=[220,180,150][i]*(1+Math.max(0,collectionAttackBonus(records))*.008);
     raidDamageBoss(amount);
     a.aiDamage=(a.aiDamage||0)+amount;
    }else if(a.crabs.includes(target)){
     raidMinionHit(target,[1.8,1.5,1.3][i]);
    }
   }
  }
 }
}
function duelCleanup(a){a?.party?.forEach(p=>p.el.remove());a?.partUI?.remove();document.getElementById('duelRaidParts')?.remove()}

function raidMapBadge(){
 document.getElementById('raidMapBadge')?.remove();
 const el=document.createElement('div');el.id='raidMapBadge';el.className='raid-map-badge';
 el.innerHTML='<div class="duel-hud-heading"><small>듀엘의 성역 · '+(abyssRun.preview?'연습 입장':'레전드')+'</small><b>듀엘의 수호자</b></div><div class="duel-hud-objective"><span>성역의 파편체 처치</span><strong>0 / 30</strong><div class="duel-progress"><i></i></div></div><div class="duel-hud-timing"><small>남은 시간</small><b>20:00</b></div><button type="button" class="duel-pause-button" aria-label="일시정지">Ⅱ</button>';
 el.querySelector('button').onclick=()=>{if(mode==='running')show('paused')};
 game.append(el);abyssRun.mapBadge=el;
 const intro=document.createElement('div');intro.className='duel-sanctuary-intro';intro.innerHTML='<small>듀엘의 성역</small><strong>수호자의 봉인</strong><span>파편체를 물리치고 중앙 제단을 개방하세요</span>';game.append(intro);setTimeout(()=>intro.remove(),3200);

}
function raidRegion(){const a=abyssRun;if(regionShown==='raid-'+a.kind)return;regionShown='raid-'+a.kind;const el=$('regionSky');el.hidden=false;el.className='region-sky abyss-sky raid-sky';el.style.backgroundImage='url("'+raidArt(a.kind+'-map')+'")';el.innerHTML='';el.style.removeProperty('--abyss-dim');el.style.removeProperty('--abyss-descent');}
function raidSpawnBoss(id,hp){
 const a=abyssRun;hp=raidMaxHP(hp);const names={gear:'듀기어',armor:'듀아머',machine:'듀메카',giant:'듀골리앗',liquid:'변종 액체 듀미',duel:'듀엘의 수호자'};
 const el=document.createElement('div');el.className='hidden-boss abyss-native-boss raid-boss raid-boss-'+id+' abyss-emerging';if(id==='duel'){renderDuelArt(el)}else{const im=document.createElement('img');im.src=raidArt(id);im.alt=names[id];el.append(im)}$('enemies').append(el);
 boss={id,c:{name:names[id],hex:RAID[a.kind].color},el,x:a.kind==='machine'?(a.bossSpawnX??.75):a.kind==='duel'?.62:.75,z:0,hp,max:hp,d:-1,introUntil:elapsed+1.3,contactStunChance:id==='gear'||id==='armor'?.25:.5};if(id==='duel'){a.partMax={crown:hp*.12,leftHand:hp*.18,rightHand:hp*.18,leftRing:hp*.15,rightRing:hp*.15,core:hp*.22};a.parts={...a.partMax};a.partOrder=['crown','leftHand','rightHand','leftRing','rightRing'];a.coreExposed=false;duelPartsUI(a);}a.nextSkill=elapsed+2.5;a.nextUltimateAt=elapsed+24+Math.random()*8;a.skill=0;a.stompAt=0;if(a.kind==='machine')a.nextMalfunctionAt=elapsed+8+Math.random()*3;game.classList.add('boss-active');$('bossHud').hidden=false;game.style.setProperty('--boss-tint',RAID[a.kind].color);raidBossPosition();raidBossHP();window.DumiAudio?.setChallenge(id==='machine'?'machine-final':a.kind+'-boss');DumiEncounter.entrance(boss,boss.x,ground,id==='machine'||id==='giant'||id==='liquid'||id==='duel');bossMessage((id==='machine'?'최종 보스 · ':id==='gear'||id==='armor'?'중간 보스 · ':'')+names[id]+' 등장','HP '+hp.toLocaleString()+' · 위험 범위를 피하세요!',2.6);immuneUntil=Math.max(immuneUntil,elapsed+1.6);
}
function raidBossPosition(){if(grove||!boss)return;const b=boss;b.el.style.left='0';b.el.style.bottom=(1-ground)*100+'%';b.el.style.transform='translate3d('+b.x*game.clientWidth+'px,'+(-b.z*game.clientHeight)+'px,0) translateX(-50%)';if(b.renderedFacing!==b.d){b.renderedFacing=b.d;b.el.style.setProperty('--abyss-facing',b.d<0?1:-1)}}
function raidBossHP(){if(!boss)return;const a=abyssRun,b=boss,phase=a.kind==='machine'?a.completed+1:b.hp>b.max*.7?1:b.hp>b.max*.3?2:3;a.phase=phase;if(a.kind==='duel'){const active=a.partOrder?.find(id=>a.parts[id]>0),labels={crown:'왕관',leftHand:'왼손',rightHand:'오른손',leftRing:'왼쪽 링',rightRing:'오른쪽 링'};$('bossKind').textContent='수호신';$('bossName').textContent=b.c.name;$('bossHealth').textContent=Math.ceil(b.hp).toLocaleString('ko-KR')+' / '+b.max.toLocaleString('ko-KR');$('bossPhases').hidden=true;const bar=$('bossBar');bar.classList.remove('boss-layers');if(bar.childElementCount)bar.replaceChildren();bar.style.width=Math.max(0,b.hp/b.max*100)+'%';bar.style.setProperty('--left',b.hp/b.max);if(a.partUI)a.partUI.querySelectorAll('.duel-part').forEach(el=>el.classList.toggle('active',el.dataset.part===(active||'core')));return}$('bossKind').textContent='RAID BOSS';$('bossName').textContent=b.c.name;$('bossPhases').hidden=false;$('bossPhaseLabel').textContent='PHASE '+phase+' / 3';for(let i=1;i<=3;i++){let e=$('bossPhase'+i);e.hidden=false;e.className=i<phase?'done':i===phase?'active':'pending';e.textContent=i<phase?'✓':String(i)}$('bossHealth').textContent=Math.ceil(b.hp)+' / '+b.max;paintBossRows($('bossBar'),b.hp/b.max)}
// Raw directional input is transformed once; simulation time pauses with the game.
function raidControlDirection(d,a=abyssRun,now=elapsed){return a?.kind==='machine'&&now<(a.reverseUntil||0)?-d:d}
function raidTickMalfunction(a,b){
 if(a.kind!=='machine')return;
 if(a.reverseWarnUntil&&elapsed>=a.reverseWarnUntil){
  a.reverseWarnUntil=0;a.reverseUntil=elapsed+5;a.nextMalfunctionAt=a.reverseUntil+15+Math.random()*7;
  rushTapAt=-Infinity;rushTapDir=0;finishRush(false);target=null;
  bossMessage('시스템 오작동!','5초 동안 좌우 이동과 돌격 방향이 반대입니다.',2.2);
 }else if(b&&elapsed>=a.nextMalfunctionAt&&elapsed>=a.reverseUntil&&!a.reverseWarnUntil&&elapsed>=(b.stunnedUntil||0)){
  a.reverseWarnUntil=elapsed+1.4;
  bossMessage('오작동 예고','곧 좌우 조작이 반전됩니다!',1.4);
 }
}
function raidAdvanceMachine(c,dt,playerX,others,playerZ){
 const speed=.20*(c.speedFactor||1),now=elapsed;
 if(c.support)c.x+=c.support.dx||0;
 const grounded=c.grounded!==false;
 const chase=playerX+Math.sin(c.slot*2.399+now*.48)*.14;
 let goal=Math.max(.07,Math.min(.93,chase*.76+c.home*.24));
 // Seek the next accessible platform when the player is above, with independent jump timing.
 const climb=playerZ>c.z+.045;
 const steps=climb?platforms.filter(p=>p.z>c.z+.025&&p.z-c.z<.265&&Math.abs(p.x-c.x)<.30&&p.z<=playerZ+.075):[];
 const step=c.grounded===false?c.jumpTarget:steps.sort((a,b)=>Math.abs(a.x-c.x)+Math.abs(a.x-playerX)*.55-(Math.abs(b.x-c.x)+Math.abs(b.x-playerX)*.55))[0];
 if(step)goal=step.x;
 if(c.support&&step&&now<(c.nextJump||0))goal=Math.max(c.support.x-c.support.w*.38,Math.min(c.support.x+c.support.w*.38,goal));
 let desired=Math.max(-speed,Math.min(speed,(goal-c.x)*3.8));
 for(const o of others){if(o.c===c||Math.abs((o.c?.z||0)-c.z)>.10)continue;const dx=c.x-o.x;if(Math.abs(dx)<.089)desired+=(Math.sign(dx)||((c.slot%2)*2-1))*(.089-Math.abs(dx))*2.2}
 desired=Math.max(-speed,Math.min(speed,desired));
 c.vx=(c.vx||0)+(desired-(c.vx||0))*(1-Math.exp(-dt*6));
 c.x=Math.max(.06,Math.min(.94,c.x+c.vx*dt));
 if(Math.abs(c.vx)>.012)c.facing=c.vx<0?-1:1;
 if(c.support&&step&&now<(c.nextJump||0))c.x=Math.max(c.support.x-c.support.w*.43,Math.min(c.support.x+c.support.w*.43,c.x));
 if(c.support&&Math.abs(c.x-c.support.x)>c.support.w/2+.012){c.support=null;c.grounded=false;c.vy=0}
 if(grounded&&c.grounded!==false&&now>=(c.nextJump||0)&&(step&&Math.abs(step.x-c.x)<.17||!climb&&Math.abs(c.x-playerX)<.26&&c.slot%3!==1)){
  c.support=null;c.grounded=false;c.jumpTarget=step||null;c.vy=step?1.24:.82;c.nextJump=now+1.45+c.slot*.09+Math.random()*.8;
 }
 if(c.grounded===false){
  const old=c.z;c.vy=(c.vy||0)-2.65*dt;const next=old+c.vy*dt;
  let landing=null;if(c.vy<=0)for(const p of platforms){if(Math.abs(p.x-c.x)<p.w/2+.012&&old>=p.z-.002&&next<=p.z&&(!landing||p.z>landing.z))landing=p}
  if(landing||next<=0){c.z=landing?landing.z:0;c.support=landing;c.grounded=true;c.jumpTarget=null;c.vy=0}else c.z=next;
 }
 return c.facing||1;
}
// Fixed patrol lanes, independent phases and inertial movement avoid pursuit pile-ups.
function raidAdvanceMinion(c,dt,playerX,others,liquid){
 if(abyssRun.kind==='duel'){const lane=[-.13,.14,-.23,.23,-.32,.32][c.slot]||0;return raidAdvanceMachine(c,dt,Math.max(.08,Math.min(.92,playerX+lane)),others,c.type===0?z:0)}
 if(!liquid)return raidAdvanceMachine(c,dt,playerX,others,z);
 const center=c.home??c.x,range=liquid?.044:.042,phase=(elapsed-c.spawnAt)*(c.speedFactor||1)*.95+c.offset;
 const target=center+Math.sin(phase)*range+Math.max(-.012,Math.min(.012,(playerX-center)*.035));
 let desired=Math.max(-.12,Math.min(.12,(target-c.x)*3.2));
 c.vx=(c.vx||0)+(desired-(c.vx||0))*(1-Math.exp(-dt*7));
 c.x=Math.max(.067,Math.min(.933,c.x+c.vx*dt));
 if(Math.abs(c.vx)>.014)c.facing=c.vx<0?-1:1;
 const hop=((elapsed-c.spawnAt)*.40+c.offset/6.28)%1;
 c.z=liquid?Math.sin(Math.PI*hop)**2*.115:0;
 return c.facing||1;
}
function raidRenderMinion(c,w,h){if(grove)return;
 c.el.style.transform='translate3d('+(c.x*w).toFixed(3)+'px,'+(-c.z*h).toFixed(3)+'px,0) translateX(-50%)';
 if(c.renderedFacing!==c.facing){c.renderedFacing=c.facing;c.el.style.setProperty('--abyss-facing',c.facing<0?1:-1)}
}
function raidMinionHealth(c){
 if(!c.hpEl)return;
 if(abyssRun?.kind==='duel'){
  if(!c.hpEl.firstElementChild){c.hpEl.classList.add('duel-minion-meter');c.hpEl.innerHTML='<i></i>'}
  c.hpEl.firstElementChild.style.width=Math.max(0,Math.min(100,c.hp/c.maxHp*100))+'%';
  c.hpEl.classList.toggle('low',c.hp/c.maxHp<.3);c.hpEl.setAttribute('aria-label','남은 체력 '+Math.ceil(c.hp)+' / '+c.maxHp);return
 }
 c.hpEl.innerHTML=Array.from({length:c.maxHp},(_,i)=>'<i class="'+(i<c.hp?(c.hp<=Math.max(2,Math.floor(c.maxHp*.3))?'low':'full'):'empty')+'"></i>').join('')+'<b>'+Math.max(0,c.hp)+'</b>';
 c.hpEl.setAttribute('aria-label','남은 체력 '+Math.max(0,c.hp)+' / '+c.maxHp);
}
function raidChooseLiquidMutant(a,rng=Math.random){
 const spawned=a.liquidSpawnCount||0;a.liquidSpawnCount=spawned+1;
 if(spawned<5||a.crabs.some(c=>c.mutant)||a.kills>=RAID.liquid.killGoal-2)return false;
 const misses=(a.liquidMutantMisses||0)+1;
 if(misses>=8||rng()<.12){a.liquidMutantMisses=0;return true}
 a.liquidMutantMisses=misses;return false;
}
function raidSpawnMinion(i=0){
 const a=abyssRun,liquid=a.kind==='liquid',cap=a.kind==='duel'?6:liquid?6:8;
 if(a.crabs.length>=cap||a.kind==='duel'&&(a.spawned||0)>=30||liquid&&a.kills+a.crabs.length>=RAID.liquid.killGoal)return;
 const slots=Array.from({length:cap},(_,j)=>j).filter(j=>!a.crabs.some(c=>c.slot===j));
 const mutant=liquid&&raidChooseLiquidMutant(a),slot=slots[i%slots.length],xx=a.kind==='duel'?[.12,.88,.32,.68,.22,.78][slot]:(slot+.5)/cap,el=document.createElement('div'),im=document.createElement('img'),hpEl=document.createElement('div');
 el.className='abyss-native-crab raid-minion'+(liquid?' liquid-minion':'')+(mutant?' liquid-mutant':'')+(a.kind==='duel'?' duel-minion-type-'+(i%3+1):'');im.src=raidArt(a.kind==='duel'?'duel-minion-'+(i%3+1):liquid?'liquid':'cannon');im.alt=a.kind==='duel'?['수호 파편체','유적 수호 골렘','수호 결계체'][i%3]:mutant?'푸른 변종 액체 듀미':liquid?'액체 듀미':'듀캐논';hpEl.className='raid-minion-hp';el.append(im,hpEl);$('enemies').append(el);if(a.kind==='duel')monsterCaption(el,['수호 파편체','유적 수호 골렘','수호 결계체'][i%3]);
 const maxHp=heroHP(a.kind==='duel'?[10,16,12][i%3]:mutant?10:liquid?5:2),c={el,hpEl,mutant,slot,type:i%3,home:xx,x:xx,z:0,hp:maxHp,maxHp,fire:elapsed+2+Math.random()*4,spawnAt:elapsed,offset:Math.random()*6.28,hitAt:0,vx:0,facing:xx<x?1:-1,speedFactor:.82+Math.random()*.36,grounded:true,vy:0,support:null,nextJump:elapsed+.6+slot*.19};
 a.crabs.push(c);if(a.kind==='duel')a.spawned=(a.spawned||0)+1;el.style.left='0';el.style.bottom=(1-ground)*100+'%';raidMinionHealth(c);raidRenderMinion(c,game.clientWidth,game.clientHeight);
}
function raidBody(c,w,h){
 const liquid=abyssRun.kind==='liquid';
 if(abyssRun.kind==='duel'&&c.el.offsetWidth&&c.el.offsetHeight)return {ew:c.el.offsetWidth,eh:c.el.offsetHeight};
 const wr=c.id?(c.id==='duel'?Math.min(.66,game.clientHeight*.94/w):c.id==='giant'?Math.min(.43,game.clientHeight*.72/w):c.id==='liquid'?.21:['gear','armor'].includes(c.id)?.18:.25):liquid?.1224:.061;
 const ratio=c.id?({duel:760/700,giant:433/544,liquid:475/557,gear:374/548,armor:435/512,machine:410/556}[c.id]||.8):liquid?475/557:430/536;
 return {ew:wr*w,eh:wr*w*ratio};
}
function raidXP(n){state.xp=(state.xp||0)+n;while(state.level<10&&state.xp>=requirement(state.level)){state.xp-=requirement(state.level);state.level++;state.maxLevel=Math.max(state.maxLevel||1,state.level);state.hp=Math.min(100,state.hp+8);popup('Lv.'+state.level+' 성장!','#e8ffab');window.DumiAudio?.play('level')}}
function raidChainPulse(c){
 const fx=document.createElement('div');fx.className='raid-chain-pulse';
 fx.style.left=c.x*100+'%';fx.style.bottom=(1-ground+c.z)*100+'%';game.append(fx);setTimeout(()=>fx.remove(),650);
}
function raidMinionHit(c,points=1,chain=false){
 const a=abyssRun;if(!a||!a.crabs.includes(c))return false;
 c.hp=Math.max(0,Math.round((c.hp-points-(!chain&&points===1?collectionAttackBonus(records)/10:0))*10)/10);raidMinionHealth(c);window.DumiAudio?.play('hit');
 c.el.classList.add('raid-hit');clearTimeout(c.hurtTimer);c.hurtTimer=setTimeout(()=>c.el.classList.remove('raid-hit'),150);
 if(c.hp>0)return true;
 a.crabs.splice(a.crabs.indexOf(c),1);c.el.classList.add('raid-minion-dead');setTimeout(()=>c.el.remove(),180);
 a.kills++;state.kills++;if(a.kind==='machine'){a.score+=10;raidXP(42)}if(a.kind==='duel'){a.score+=10;raidXP(30)}if(a.kind==='liquid'){
  a.score=Math.floor(Math.min(a.kills,RAID.liquid.killGoal)*RAID.liquid.minionScore/RAID.liquid.killGoal);
  if(c.mutant&&!chain){
   // The two closest remaining ordinary monsters are removed once, through the normal kill accounting.
   const nearby=a.crabs.filter(t=>!t.mutant).sort((u,v)=>Math.hypot(u.x-c.x,(u.z-c.z)*.6)-Math.hypot(v.x-c.x,(v.z-c.z)*.6)).slice(0,2);
   raidChainPulse(c);for(const t of nearby){raidChainPulse(t);raidMinionHit(t,t.hp,true)}
   popup(nearby.length?'변종 연쇄 폭발! +'+nearby.length+'마리':'변종 격파!','#9cefff');
  }
 }return true;
}
function raidDamageBoss(points){const a=abyssRun,b=boss;if(!a||!b||points<=0||elapsed<(b.introUntil||0))return;if(a.kind==='duel'){const damage=duelDamage(a,points);b.el.classList.add('boss-hurt');clearTimeout(b.hurtTimer);b.hurtTimer=setTimeout(()=>b.el.classList.remove('boss-hurt'),220);window.DumiAudio?.play('hit');const scored=damage/(rewardScale()===2?1.5:1);a.score+=scored;a.bossDamage=(a.bossDamage||0)+scored;raidBossHP();if(b.hp<=0){DumiEncounter.defeat(b,b.x,ground,true);boss=null;$('bossHud').hidden=true;duelCleanup(a);finishNativeAbyss(true,RAID.duel.name+' 성공!')}return}const damage=Math.min(b.hp,points);b.hp-=damage;const scored=damage/(rewardScale()===2?1.5:1);a.score+=scored;a.bossDamage=(a.bossDamage||0)+scored;window.DumiAudio?.play('hit');b.el.classList.remove('boss-hurt');b.el.classList.add('boss-hurt');clearTimeout(b.hurtTimer);b.hurtTimer=setTimeout(()=>b.el.classList.remove('boss-hurt'),270);bossPuff(b.x,raidBody(b,game.clientWidth,game.clientHeight).eh/game.clientHeight*.45,b.c.hex);raidBossHP();if(b.hp>0)return;
 const mid=a.kind==='machine'&&a.completed<2;DumiEncounter.defeat(b,b.x,ground,!mid);boss=null;$('bossHud').hidden=true;if(a.kind==='duel'){duelCleanup(a);finishNativeAbyss(true,RAID.duel.name+' 성공!');return}if(mid){a.bossSpawnX=Math.max(.12,Math.min(.88,b.x));a.machineTransitionUntil=elapsed+2.0;a.reverseWarnUntil=a.reverseUntil=0;a.nextMalfunctionAt=Infinity;for(const q of a.hazards)q.el.remove();a.hazards=[];for(const q of shots)q.el.remove();shots=[];a.completed++;raidXP(60);a.crabAt=a.machineTransitionUntil+1;a.nextDrop=a.machineTransitionUntil+.5;game.classList.add('encounter-transition');immuneUntil=Math.max(immuneUntil,a.machineTransitionUntil+.2);bossMessage(b.c.name+' 격파!','동력핵 붕괴 · 다음 기계 보스 준비',2);return}finishNativeAbyss(true,RAID[a.kind].name+' 성공!')}
function raidHazard(p,xx,d=0,ultimate=false){
 const [name,art,r,h,base,key]=p,el=document.createElement('div');el.className='abyss-native-hazard raid-hazard warning raid-fx-'+art+(ultimate?' ultimate-hazard':'');
 const isDuel=abyssRun?.kind==='duel';
 if(isDuel){const fx=new Image();fx.className='duel-raid-skill-art';fx.alt='';fx.src=duelArt(duelFxFiles[key]||'fx-ring');el.classList.add('raid-custom','duel-illustrated-fx');el.append(fx);if(art==='burst'&&key==='giant-fist')fx.classList.add('duel-fist-fx')}
 const fit=isDuel?{r,h}:raidFitArt(key,r,h,game.clientWidth,game.clientHeight);
 if(key&&!isDuel){const v=document.createElement('span');v.className='raid-skill-art';raidSprite(v,key,d);el.classList.add('raid-custom');el.append(v)}
 $('stageHazards').append(el);const warn=ultimate?2:1;const q={el,art,key,x:xx,r:fit.r,h:fit.h,d,ultimate,damage:base*(ultimate?2:1),activate:elapsed+warn,until:elapsed+warn+(art==='wave'||art==='wheel'?2.4:1.1),live:false};aRaidHazardPosition(q);abyssRun.hazards.push(q);
}
function aRaidHazardPosition(q){q.el.style.left=q.x*100+'%';q.el.style.bottom=(1-ground)*100+'%';q.el.style.width=q.r*200+'%';q.el.style.height=q.h*100+'%'}
// Sweep across the complete movement segment rather than testing only its endpoint.
function raidSegmentHit(x0,y0,x1,y1,l,r,t,b){
 let lo=0,hi=1;
 for(const [p,d,min,max] of [[x0,x1-x0,l,r],[y0,y1-y0,t,b]]){if(Math.abs(d)<1e-9){if(p<min||p>max)return null;continue}const a=(min-p)/d,z=(max-p)/d;lo=Math.max(lo,Math.min(a,z));hi=Math.min(hi,Math.max(a,z));if(lo>hi)return null}
 return lo;
}
function raidShotHit(q,c,w,h){
 const {ew,eh}=raidBody(c,w,h),r=ew/w*.48+.012,base=ground-c.z;
 return raidSegmentHit(q.oldX,q.oldY,q.x,q.y,c.x-r,c.x+r,base-eh/h-.025,base+.025);
}
function raidShots(dt,w,h){
 for(const q of [...shots]){
  if(!abyssRun||abyssRun.clearPending||!shots.includes(q))break;
  q.oldX=q.x;q.oldY=q.y;q.x+=q.d*dt*(q.kind==='leaf'?1.26:.53);q.y+=(q.vertical||0)*dt;q.life-=dt;q.el.style.left=q.x*100+'%';q.el.style.top=q.y*100+'%';
  let gone=false;
  if(q.kind==='leaf'){
   const targets=[...abyssRun.crabs,...(boss?[boss]:[])].map(c=>({c,t:raidShotHit(q,c,w,h)})).filter(v=>v.t!==null).sort((a,b)=>a.t-b.t);
   if(targets.length){gone=true;const c=targets[0].c;if(c===boss)raidDamageBoss(12+(abyssRun.kind==='duel'?playerAttackBonus():collectionAttackBonus(records)));else raidMinionHit(c,abyssRun.kind==='duel'?Math.max(1.1,1+playerAttackBonus()/12):1)}
  }else if(raidSegmentHit(q.oldX,q.oldY,q.x,q.y,x-player.offsetWidth/w*.48-.012,x+player.offsetWidth/w*.48+.012,ground-z-player.offsetHeight/h-.025,ground-z+.025)!==null){gone=true;nativeAbyssHurt(q.damage||8)}
  if(gone||q.life<=0||q.x<-.15||q.x>1.15||q.y<-.1||q.y>1.05){q.el.remove();const ix=shots.indexOf(q);if(ix>=0)shots.splice(ix,1)}
 }
}
function raidFirePlayer(up=false){
 if(grove&&abyssRun?.kind)return grove.attack(up);
 const a=abyssRun;if(!a?.kind||mode!=='running'||playerStunned()||rushMove||elapsed<attackAt||a.transitionAt||a.machineTransitionUntil||a.clearPending)return false;
 const w=game.clientWidth,h=game.clientHeight,yy=ground-z-player.offsetHeight/h*.52;
 // Aim at a nearby enemy above the player on touch and desktop; U always fires straight up.
 const overhead=[...a.crabs,...(boss?[boss]:[])].map(c=>({c,cy:ground-c.z-raidBody(c,w,h).eh/h*.5})).filter(v=>v.cy<yy-.045&&Math.abs(v.c.x-x)<.16).sort((a,b)=>Math.hypot(a.c.x-x,a.cy-yy)-Math.hypot(b.c.x-x,b.cy-yy))[0];
 let dx=attackDirection,dy=0;
 if(up){dx=0;dy=-1.4}else if(overhead){const vx=(overhead.c.x-x)*w,vy=(overhead.cy-yy)*h,len=Math.hypot(vx,vy)||1;dx=vx/len;dy=vy/len*1.26*w/h}
 window.DumiAudio?.play('attack');motion='fire';motionUntil=elapsed+.18;dir=attackDirection<0?2:6;backJump=false;
 sideVolley(dx,dy,.57);
 return true;
}
function raidSlam(wide=false){const a=abyssRun;if(!a?.kind)return 0;let defeated=0;const victims=wide?groundShockTargets(a.crabs,0,x):[...a.crabs];for(const c of victims){let {ew,eh}=raidBody(c,game.clientWidth,game.clientHeight);if(wide||Math.abs(c.x-x)<ew/game.clientWidth*.5+.10&&z>=c.z-.04&&z<=c.z+eh/game.clientHeight+.10&&elapsed>=c.hitAt){c.hitAt=elapsed+.45;const count=a.kills;raidMinionHit(c,wide?c.hp:1,wide);defeated+=a.kills-count}}return defeated}
function raidUltimate(){
 const a=abyssRun;if(!a||mode!=='running'||state.hp<=0||playerStunned()||elapsed<ultimateAt||a.clearPending||a.transitionAt)return false;
 const victims=a.crabs.filter(c=>Math.abs(c.x-x)<=.35&&Math.abs((c.z||0)-z)<=.48).sort((a,b)=>Math.abs(a.x-x)-Math.abs(b.x-x)).slice(0,ULTIMATE_TARGET_LIMIT),b=boss&&boss.x>=-.08&&boss.x<=1.08?boss:null;
 if(!b&&!victims.length){popup('공격 범위에 적이 없어요.','#fff0bd');return false}
 ultimateAt=elapsed+ULTIMATE_COOLDOWN;
 const fx=document.createElement('div');fx.style.left=x*100+'%';
 if(a.kind==='duel'){
  fx.className='duel-ultimate-art';fx.style.bottom=(1-ground+z)*100+'%';
  for(const key of ['fx-ring','fx-crystalburst']){const im=new Image();im.src=duelArt(key);im.alt='';im.className=key;fx.append(im)}
 }else{fx.className='ultimate-fx';fx.style.top=(ground-z-player.offsetHeight/game.clientHeight*.5)*100+'%';fx.innerHTML='<i></i><i></i><i></i><em></em>'+Array.from({length:12},(_,i)=>'<u style="--ray:'+i*30+'deg"></u>').join('')+'<strong>듐 이펙트!</strong>'}
 game.append(fx);setTimeout(()=>fx.remove(),1050);
 for(const c of victims){if(a.kind)raidMinionHit(c,c.hp);else{const i=a.crabs.indexOf(c);if(i>=0){c.el.remove();a.crabs.splice(i,1);state.kills++}}}if(b&&boss===b)nativeAbyssDamage(ULTIMATE_DAMAGE);if(a.kind!=='duel')popup('듐 이펙트'+(victims.length?' · '+victims.length+'마리 처치':'')+(b?' · 보스 50 피해':'')+'!','#fff2ae');ui();return true;
}
// All bosses share one head/ground-slam gate. Only a safe ground landing outside the body re-arms it.
function raidUpdateStompLock(b,w,playerX,isGrounded,pw,bw,floorZ=0,now=Infinity){
 if(b.stompLocked&&isGrounded&&floorZ<=.006&&now>=(b.stompReadyAt||0)&&Math.abs(playerX-b.x)*w>pw*.5+bw*.5+12)b.stompLocked=false;
}
function raidTryStomp(b,a,prevFoot,foot,enemyTop,falling,now){
 if(!falling||b.stompLocked||now<(b.stompReadyAt||0)||foot<=prevFoot+.05||prevFoot>enemyTop+5||foot<enemyTop-2)return false;
 b.stompLocked=true;b.stompReadyAt=now+1.35;return true;
}
function bossSafeLanding(b,w,bw){raidUpdateStompLock(b,w,x,grounded,player.offsetWidth,bw,z,elapsed)}
function bossStompRecoil(b,w,bw,topZ){
 if(playerStunned())return;
 const left=b.stageConfig?4.36:player.offsetWidth/(2*w)+.01,right=b.stageConfig?5.24:1-player.offsetWidth/(2*w)-.01;
 const reach=(bw+player.offsetWidth)/(2*w)+.035,lo=Math.max(left,b.x-reach),hi=Math.min(right,b.x+reach);
 const canL=b.x-lo>=reach-.012,canR=hi-b.x>=reach-.012;
 const dest=canL&&canR?(Math.abs(x-lo)<=Math.abs(x-hi)?lo:hi):canL?lo:canR?hi:(b.x-left>right-b.x?left:right);
 b.stompPush={from:x,to:dest,start:elapsed,end:elapsed+.36};target=null;finishRush(false);
 grounded=false;slamArmed=false;slamActive=false;airJumpUsed=true;player.classList.remove('slamming');
 z=Math.min(ground-player.offsetHeight/game.clientHeight-.04,Math.max(z,topZ+.006));vy=.22;
}
function bossStompAttack(b,w,bw,topZ,points,slam=false){
 if(!b||mode!=='running'||playerStunned())return false;
 const valid=!b.stompLocked&&elapsed>=(b.stompReadyAt||0);
 if(valid){b.stompLocked=true;b.stompReadyAt=elapsed+1.35;bossStompRecoil(b,w,bw,topZ);damageBoss(points,'stomp');return true}
 // No automatic bounce or free damage while above the same boss.
 if(!slam){bossContactHit(b,'bossAttack',b.id==='giant'?16:12);if(mode==='running'&&boss===b&&!playerStunned()&&elapsed>=(b.stompWarnAt||0)){b.stompWarnAt=elapsed+1.2;popup('보스 반격! 바닥에 착지하세요.','#ffe6a1');bossStompRecoil(b,w,bw,topZ)}}
 return false;
}
function bossStompPush(){
 const b=boss,q=b?.stompPush;if(!q)return false;
 if(playerStunned()){b.stompPush=null;return false}
 const t=Math.min(1,Math.max(0,(elapsed-q.start)/(q.end-q.start)));x=q.from+(q.to-q.from)*(1-(1-t)**3);target=null;if(t>=1)b.stompPush=null;return true;
}
function updateNativeRaid(dt,w,h,prevFoot,slammed){
 const a=abyssRun;if(!a)return;if(a.kind==='duel'){duelTerrain(a);if(elapsed>=DUEL_LIMIT){finishNativeAbyss(false,'제한 시간 종료');return}if(regionShown!=='raid-duel')raidRegion();}if(a.musicAt&&elapsed>=a.musicAt){a.musicAt=0;window.DumiAudio?.setChallenge(a.kind+'-boss')}if(bossNoticeUntil&&elapsed>=bossNoticeUntil){$('bossNotice').hidden=true;bossNoticeUntil=0}
 if(a.machineTransitionUntil){if(elapsed<a.machineTransitionUntil)return;a.machineTransitionUntil=0;game.classList.remove('encounter-transition','boss-active','encounter-final');window.DumiAudio?.setChallenge('machine')}
 updateNativeAbyssDrops(a,dt,w,h);
 if(a.kind==='duel'&&a.mapBadge){const hud=a.mapBadge;setText(hud.querySelector('.duel-hud-objective span'),boss?'수호자의 봉인 파괴':'성역의 파편체 처치');setText(hud.querySelector('.duel-hud-objective strong'),boss?(a.partOrder.filter(id=>a.parts[id]<=0).length+' / 5'):(a.kills+' / 30'));hud.querySelector('.duel-progress i').style.width=(boss?a.partOrder.filter(id=>a.parts[id]<=0).length/5:a.kills/30)*100+'%';setText(hud.querySelector('.duel-hud-timing b'),duelClock(DUEL_LIMIT-elapsed));setText($('level'),a.preview?'연습 입장':'레이드 파티');setText($('hp'),Math.ceil(state.hp)+' / '+Math.ceil(stateHpCap(state)))} ;
 if(a.kind==='duel'){duelTickParty(a,dt,w,h);if(!boss&&a.kills>=30&&(a.spawned||0)>=30){clearNativeAbyssObjects();raidSpawnBoss('duel',78000*3)}else if(!boss&&elapsed>=a.crabAt&&(a.spawned||0)<30){for(let j=0;j<2;j++)raidSpawnMinion(a.spawned||0);a.crabAt=elapsed+2.2}}
 if(a.kind==='machine'){const levels=[5,8,10],ids=['gear','armor','machine'];if(!boss&&state.level>=levels[a.completed]){for(let i=a.crabs.length;i<8;i++)raidSpawnMinion(i);raidSpawnBoss(ids[a.completed],a.completed<2?200:800);a.crabAt=elapsed+4}else if(elapsed>=a.crabAt){raidSpawnMinion(a.kills);raidSpawnMinion(a.kills+1);a.crabAt=elapsed+3.5}raidTickMalfunction(a,boss)}
 if(a.kind==='liquid'&&!boss){if(a.kills>=RAID.liquid.killGoal){clearNativeAbyssObjects();raidSpawnBoss('liquid',300)}else if(elapsed>=a.crabAt){raidSpawnMinion(a.kills);raidSpawnMinion(a.kills+1);a.crabAt=elapsed+5}}
 const minions=a.crabs.map(c=>({c,x:c.x,...raidBody(c,w,h)}));const pw=player.offsetWidth,ph=player.offsetHeight;
 for(const {c,ew,eh} of minions){if(!a.crabs.includes(c))continue;const liquid=a.kind==='liquid',d=raidAdvanceMinion(c,dt,x,minions,liquid);raidRenderMinion(c,w,h);if(liquid&&elapsed>=c.fire){c.fire=elapsed+5+Math.random()*3;if(shots.filter(q=>q.kind!=='leaf').length<8){const sy=ground-c.z-eh/h*.55,dx=(x-c.x)*w,dy=(ground-z-ph/h*.5-sy)*h,len=Math.hypot(dx,dy)||1;projectile('bossPoison',c.x,sy,dx/len,1,dy/len*.53*w/h);const q=shots.at(-1);q.damage=7;q.el.src='data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';q.el.classList.add('raid-liquid-shot');raidSprite(q.el,'liquid-drops',dx)}}else if(!liquid&&elapsed>=c.fire){const n=(c.fireCount||0)%3;c.fireCount=(c.fireCount||0)+1;if(n===2){raidHazard([a.kind==='duel'?'수정 낙하':'동력 낙하','pillar',.045,.30,7,a.kind==='duel'?'giant-rockfall':'cannon-pillar'],Math.max(.05,Math.min(.95,x)),0,false)}else{const sy=ground-c.z-eh/h*.5,dx=(x-c.x)*w,dy=(ground-z-ph/h*.5-sy)*h,len=Math.hypot(dx,dy)||1;projectile('bossPoison',c.x,sy,dx/len,1,dy/len*.53*w/h);const shot=shots.at(-1);shot.damage=7;shot.el.src='data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';if(a.kind==='duel'){shot.el.classList.add('duel-crystal-shot');shot.el.src=duelArt('core')}else{shot.el.classList.add('raid-cannon-shot');raidSprite(shot.el,n===0?'cannon-shot':'cannon-missiles',dx)}}c.fire=elapsed+4+Math.random()*2}
 const contact=enemyCollision({dx:(c.x-x)*w,pw,ew:ew,prevFoot,foot:(ground-z)*h,enemyTop:(ground-c.z)*h-eh*.9,playerTop:(ground-z)*h-ph,ground:(ground-c.z)*h,descending:vy<=0});
 if(!playerStunned()&&(contact==='stomp'&&(ground-z)*h>prevFoot+.05||contact==='side'&&rushTravel())&&elapsed>=c.hitAt&&!slammed){c.hitAt=elapsed+.45;raidMinionHit(c);if(contact==='stomp'){z=Math.max(z,c.z+eh/h*.9);vy=.65;grounded=false}}else if(contact==='side'&&!rushTravel())nativeAbyssHurt(liquid?7:9);if(!abyssRun)return;
 }
 const b=boss;if(b&&elapsed>=(b.introUntil||0)){
 const speed=b.id==='duel'?.025:b.id==='giant'?.035:b.id==='liquid'?.23:.115,delta=x-b.x,desired=elapsed<(b.stunnedUntil||0)?0:Math.sign(delta)*Math.min(speed,Math.max(0,Math.abs(delta)-.065)*2.1);
 b.vx=(b.vx||0)+(desired-(b.vx||0))*(1-Math.exp(-dt*7));b.x=Math.max(b.id==='duel'?.42:b.id==='giant'?.26:.12,Math.min(b.id==='duel'?.68:b.id==='giant'?.74:.88,b.x+b.vx*dt));if(Math.abs(b.vx)>.018)b.d=b.vx<0?-1:1;
 b.z=0;raidBossPosition();
 const {ew,eh}=raidBody(b,w,h),bossTop=(ground-b.z)*h-eh*.82,foot=(ground-z)*h;
 bossSafeLanding(b,w,Math.max(ew,b.el.offsetWidth||0));
 const contact=enemyCollision({dx:(b.x-x)*w,pw,ew:ew*.8,prevFoot,foot,enemyTop:bossTop,playerTop:foot-ph,ground:(ground-b.z)*h,descending:foot>prevFoot+.05});
 if(contact!=='side')b.contactStunRolled=false;
 if(contact==='stomp'&&!slammed&&foot>prevFoot+.05){bossStompAttack(b,w,Math.max(ew,b.el.offsetWidth||0),b.z+eh/h*.82,16)}else if(contact==='side'&&!rushTravel())bossContactHit(b,'bossAttack',b.id==='giant'?16:12);if(!abyssRun||a.clearPending)return;
 if(boss===b&&elapsed>=a.nextSkill&&elapsed>=(b.stunnedUntil||0)){const list=raidPatterns[b.id],ultimate=elapsed>=a.nextUltimateAt,p=ultimate?list.at(-1):list[a.skill++%list.length];if(ultimate)a.nextUltimateAt=elapsed+27+Math.random()*10;bossMessage((ultimate?'필살기 · ':'')+p[0],ultimate?'2배 피해! 위험 범위를 피하세요.':'위험 범위를 피하세요!',ultimate?3:2);b.el.classList.add('boss-aiming');const d=p[1]==='wave'||p[1]==='wheel'?b.d:0;if(d)raidHazard(p,b.x,d,ultimate);else if(p[1]==='rain')for(const offset of [-.22,0,.22])raidHazard(p,Math.max(.07,Math.min(.93,x+offset)),0,ultimate);else raidHazard(p,Math.max(.1,Math.min(.9,x)),0,ultimate);a.nextSkill=elapsed+(ultimate?5.5:4.3)-(a.phase-1)*.3}
 }
 for(let i=a.hazards.length-1;i>=0;i--){const q=a.hazards[i];if(elapsed>=q.until){q.el.remove();a.hazards.splice(i,1);continue}if(elapsed>=q.activate){if(!q.live){q.live=true;q.el.classList.remove('warning');boss?.el.classList.remove('boss-aiming')}if(q.d){q.x+=q.d*dt*.35;aRaidHazardPosition(q)}if(Math.abs(q.x-x)<q.r+player.offsetWidth/w*.2&&z<q.h){nativeAbyssHurt(q.damage);if(!abyssRun)return}}}
 raidShots(dt,w,h)
}
function raidUI(){const a=abyssRun;const reversed=a.kind==='machine'&&elapsed<a.reverseUntil,warn=a.kind==='machine'&&elapsed<a.reverseWarnUntil,chapter=$('chapter');if(reversed||warn)chapter.classList.add('raid-malfunction');else chapter.classList.remove('raid-malfunction');setText(chapter,reversed?'⚠ 오작동 · 좌우 반전 '+Math.ceil(a.reverseUntil-elapsed)+'초':warn?'⚠ 오작동 예고 · 좌우 반전':'히든 챌린지 · '+RAID[a.kind].map);setText($('goal'),a.machineTransitionUntil?'동력핵 붕괴 · 다음 보스 준비':boss?boss.c.name+'을 물리치세요':a.kind==='machine'?'Lv.'+[5,8,10][a.completed]+'까지 성장하세요':a.kind==='duel'?(!boss?'수호 파편체 처치 '+a.kills+' / 30 · 출현 '+(a.spawned||0)+'/30':'듀엘의 수호자 부위 파괴 · 코어 공략'):'액체 듀미 처치 '+a.kills+' / '+RAID.liquid.killGoal);$('count').previousElementSibling.textContent='도전 점수';setText($('count'),Math.max(0,Math.floor(a.score)));$('kills').previousElementSibling.textContent='처치';$('attack').disabled=mode!=='running'||playerStunned();setText($('skillLabel'),doomLabel());setText($('passive'),(a.revived?'소생 사용 완료':'소생 1회 보유')+' · '+(a.kind==='machine'?'Lv.'+state.level:RAID[a.kind].name));$('doubleJumpStatus').hidden=false;if(machineMount()){updateWhaleUI();if(a.machineTransitionUntil||playerStunned())$('whaleSkill').disabled=true}else{$('whaleSkill').disabled=mode!=='running'||playerStunned()||elapsed<attackAt;const blueAim=a.kind==='liquid'&&!boss;setText($('whaleLabel'),blueAim?'푸른 변종 우선':grove?'보스 조준':'↑ 위로 공격');$('whaleSkill').classList.add('raid-up-skill');$('whaleSkill').title=blueAim?'푸른 변종 우선 조준 · U':grove?'보스 우선 조준 · U':'위로 공격 · U · 듐과 재사용 시간 공유'}$('bagInspect').disabled=true;}

window.startNativeRaid=startNativeRaid;

// Sanctuary-only pause and settlement: keep old challenge dialogs out of this dungeon.
function duelPause(confirmExit=false){
 const a=abyssRun,overlay=$('overlay');$('dialog').replaceChildren();game.querySelector('.duel-sanctuary-intro')?.remove();
 let panel=$('duelPauseDialog');if(!panel){panel=document.createElement('section');panel.id='duelPauseDialog';panel.className='duel-sanctuary-pause';panel.setAttribute('role','dialog');panel.setAttribute('aria-labelledby','duelPauseTitle');overlay.append(panel)}
 const stats='<div class="duel-pause-stats"><div><span>남은 시간</span><b>'+duelClock(DUEL_LIMIT-elapsed)+'</b></div><div><span>파편체 처치</span><b>'+a.kills+' / 30</b></div><div><span>파괴한 봉인</span><b>'+((a.partOrder||[]).filter(id=>a.parts[id]<=0).length)+' / 5</b></div></div>';
 panel.innerHTML='<div class="duel-pause-art"></div><div class="duel-pause-content"><small>듀엘의 성역</small><h1 id="duelPauseTitle">'+(confirmExit?'레이드를 종료할까요?':'레이드 일시정지')+'</h1>'+stats+(confirmExit?'<p class="duel-exit-note">'+(a.preview?'연습 입장은 보상이 지급되지 않습니다.':'입장권은 반환되지 않으며 진행도에 따라 보상을 정산합니다.')+'</p><div class="duel-pause-actions"><button class="duel-primary" type="button" data-duel-back>돌아가기</button><button type="button" data-duel-confirm>종료하기</button></div>':'<button type="button" class="duel-primary" data-duel-resume>전투 계속하기</button><div class="duel-pause-actions"><button type="button" data-duel-settings>게임 설정</button><button type="button" data-duel-exit>레이드 종료</button></div>')+'</div>';
 if(confirmExit){panel.querySelector('[data-duel-back]').onclick=()=>duelPause();panel.querySelector('[data-duel-confirm]').onclick=()=>{if(abyssRun===a)finishNativeAbyss(false,'중도 종료')}}
 else{panel.querySelector('[data-duel-resume]').onclick=()=>resume();panel.querySelector('[data-duel-settings]').onclick=()=>window.DumiAudio?.openSettings();panel.querySelector('[data-duel-exit]').onclick=()=>duelPause(true)}
}
function duelShowResult(a,clear,reason){
 const d=document.createElement('dialog');d.className='duel-sanctuary-result';d.setAttribute('aria-labelledby','duelResultTitle');
 const broken=(a.partOrder||[]).filter(id=>a.parts[id]<=0).length;
 d.innerHTML='<div class="duel-result-art"><img src="'+duelArt('guardian-full')+'" alt=""></div><section class="duel-result-body"><small>듀엘의 성역 · '+(a.preview?'연습 입장':'레전드')+'</small><h1 id="duelResultTitle">'+(clear?'RAID CLEAR':'RAID FAILED')+'</h1><p class="duel-result-reason"></p><div class="duel-pause-stats"><div><span>전투 시간</span><b>'+duelClock(a.finishedAt)+'</b></div><div><span>파편체 처치</span><b>'+a.kills+' / 30</b></div><div><span>파괴한 봉인</span><b>'+broken+' / 5</b></div></div><div class="duel-result-rewards"><span>'+(a.preview?'연습 입장 · 보상 없음':'획득 BP')+'</span><b>'+(a.preview?'—':(a.rewardBP||0).toLocaleString('ko-KR')+' BP')+'</b><div class="duel-rare-rewards"></div></div><button class="duel-primary" type="button">마을로 돌아가기</button></section>';
 d.querySelector('.duel-result-reason').textContent=reason;
 for(const name of a.rareRewards||[]){const el=document.createElement('span');el.textContent=name+' × 1';d.querySelector('.duel-rare-rewards').append(el)}
 const close=()=>{d.close();d.remove()};d.querySelector('button').onclick=close;d.addEventListener('cancel',e=>{e.preventDefault();close()});document.body.append(d);d.showModal();
}

