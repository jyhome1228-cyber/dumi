// Dungeon loot and the village workshop
window.DumiImpact=(()=>{
 const rates=[10,30,50,70,90],colors=['#ccd5dd','#80eba7','#61cfff','#db9cff','#ffd461']
 function roll(boss,mid,random=Math.random){
  const out=[]
  if(random()<(boss?.30:mid?.15:.01))out.push(0)
  if((boss||mid)&&random()<.30){
   const x=random()
   out.push(x<.4?10:x<.7?30:x<.88?50:x<.97?70:90)
  }
  return out
 }
 function credit(r,id,rate,n=1){
  if(!Number.isSafeInteger(n)||n<=0||n>999999||!Number.isInteger(id)||id<0||id>40||!(rate===0||rates.includes(rate)))return false;
  const next={...r,guardianRosterV2:{...r.guardianRosterV2},impactPlans:{...r.impactPlans}};
  const row={...next.guardianRosterV2[id]},old=Number(rate?next.impactPlans[rate]:row.pieces)||0;
  if(old+n>999999)return false;
  if(rate)next.impactPlans[rate]=old+n;else{row.pieces=old+n;next.guardianRosterV2[id]=row}
  if(!DumiRecords.save(gameStorage,next))return false;
  Object.assign(r,next);return true
 }
 function take(rate,id){
  if(mode!=='forest-run'||!runOpen||state.fieldSession||state.difficulty==='easy'||state.mapStage!==Number(id))return false;
  if(!credit(records,Number(id),Number(rate)))return false;
  const log=state.impactLoot??={};log[rate]=(log[rate]||0)+1;return true
 }
 function settle(r,s,reported={}){
  if(s.difficulty==='easy'||s.fieldSession)return;
  const log=s.impactLoot??={};
  // Compatibility with already-open clients; new clients save every pickup.
  for(const k of [0,...rates]){
   const n=Number(reported[k]);if(!Number.isSafeInteger(n)||n<=0||n>999999)continue;
   const delta=n-(log[k]||0);
   if(delta>0&&credit(r,Number(s.mapStage),k,delta))log[k]=n;
  }
 }
 function inventory(r){
  return rates.filter(k=>Number(r.impactPlans?.[k])>0).map(k=>({i:'impact-plan-'+k,n:Number(r.impactPlans[k]),name:'듐임팩터의 도안 '+k+'%',group:'강화',desc:'듐임팩터 강화 성공률 '+k+'% · 도안 1장 사용',art:icon(k)}));
 }
 function list(){
  const a=window.forestAlbum.ownedMobs().map(m=>({key:'mob:'+m.id,name:m.name,art:m.art}))
  for(let n=0;n<=40;n++){
   const g=DumiGuardians.info(records,n)
   if(g?.owned)a.push({key:'boss:'+n,boss:true,name:g.name,art:g.art})
  }
  for(const o of DumiRecords.companions){
   if(Number(records.fieldBag?.[o.id])>0)a.push({...o,key:'spirit:'+o.id,spirit:true})
  }
  return a
 }
 function summonStats(boss,rank,level){
  const lv=Math.max(0,Math.min(10,Math.trunc(Number(rank)||0))),scale=lv===10?1.6:1+.05*lv;
  const base=(boss?16:12)*(level>=60?4:level>=40?3:level>=20?2:1);
  return {lv,scale,bonus:lv===10?60:lv*5,damage:Math.round(base*scale),duration:10+(lv>=9?2:lv>=5?1:0),period:25,interval:1.6};
 }
 function companion(){
  const m=list().find(x=>x.key===records.impactPartner)
  if(!m)return null
  const lv=records.impactRanks?.[m.key]||0
  return {...m,...summonStats(m.boss,lv,DumiRecords.journey(records).level)}
 }
 function cost(m,lv){return DumiRecords.impactBP(m.boss,lv)}
 function open(preferred){
  if(mode!=='ready'||document.getElementById('impactForge'))return
  const d=document.createElement('dialog');d.id='impactForge'
  const all=list();let m=all.find(x=>x.key===preferred)||all.find(x=>x.key===records.impactPartner)||null,k=null,busy=false,result=null
  d.innerHTML=`<style>
  #impactForge{box-sizing:border-box;width:min(890px,96vw);max-height:94dvh;overflow:auto;background:radial-gradient(ellipse at 50% 40%,#225c52,#092b29 74%);color:#fff2cc;border:2px solid #cda961;border-radius:19px;padding:18px;font:600 14px/1.55 system-ui;color-scheme:dark}
  #impactForge::backdrop{background:#031813bd;backdrop-filter:blur(5px)}
  #impactForge :is(button,select){font:inherit;color:inherit;background:#113632;border:1px solid #64877b;padding:9px;border-radius:9px;cursor:pointer}
  #impactForge :disabled{opacity:.45;cursor:default}
  #impactForge .layout{display:grid;grid-template-columns:1fr 1.35fr 1fr;gap:16px;margin:15px 0}
  #impactForge header{display:flex;align-items:center;justify-content:space-between;border-bottom:1px solid #b89c68;padding-bottom:10px}
  #impactForge section{display:grid;gap:6px;align-content:start}
  #impactForge .focus{text-align:center}
  #impactForge .ring{margin:auto;width:155px;aspect-ratio:1;display:grid;place-items:center;position:relative;background:radial-gradient(#79eaca55,transparent 69%)}
  #impactForge .ring:before{content:'✦';position:absolute;inset:2px;border:4px double #ebcc7d;border-radius:50%;color:#ffd987;box-shadow:0 0 20px #4ef2c548}
  #impactForge.busy .ring:before{animation:forgeSpin 1s linear infinite}
  @keyframes forgeSpin{to{transform:rotate(360deg);box-shadow:0 0 45px #fff4a4}}
  #impactForge img{width:128px;height:116px;object-fit:contain}
  #impactForge .gold{background:linear-gradient(#ffebaa,#e7aa46);color:#19382c;border-color:#ffe7a3}
  #impactForge [aria-pressed=true]{background:#285e52;border-color:#ffe59b}
  #impactForge output{display:block;text-align:center;color:#ffdc82;min-height:24px}
  #impactForge small{color:#beded4;font-size:13px}
#impactForge .layout{grid-template-columns:1fr 1fr;gap:14px 34px;position:relative}
#impactForge .layout:has(.slot):before{content:'✦';position:absolute;left:50%;top:34%;transform:translate(-50%,-50%);color:#ffdb81;font-size:25px}
#impactForge .slot{display:grid;justify-items:center;background:radial-gradient(ellipse,#266452,#0a302b 82%);border-color:#ac9762;padding:12px;font-size:17px}
#impactForge .slot:hover,#impactForge .cards button:hover{border-color:#ffe991;background-color:#225f51;box-shadow:inset 0 0 18px #fee18624}
#impactForge .ring{font-size:34px;color:#fae19f;margin:8px auto}
#impactForge .ring:before{font-size:13px}
#impactForge .plans small,#impactForge .pick small{text-align:center;align-self:center;line-height:40px}
#impactForge .focus,#impactForge .shelf,#impactForge .cards p{grid-column:1/-1}
#impactForge .focus{padding:14px;border-block:1px solid #cdbc8259;justify-items:center}
#impactForge .focus strong{color:#ffdc82;font-size:18px}
#impactForge .gold{width:min(420px,100%);font-weight:800}
#impactForge .tools,#impactForge .filters{display:flex;gap:8px;align-items:center;margin-bottom:10px}
#impactForge .cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(124px,1fr));gap:9px;max-height:51dvh;overflow:auto}
#impactForge .cards button{display:grid;justify-items:center;gap:4px;min-width:0}
#impactForge .cards img{width:100%;height:92px}
#impactForge .cards span{color:#ffde90}
#impactForge .shelf{min-width:0}
#impactForge .cards p{text-align:center;padding:40px 0}
#impactForge details{color:#beded4;font-size:13px}
#impactForge summary{cursor:pointer}
@media(max-width:710px),(max-height:550px){
#impactForge{padding:10px;font-size:12px}
#impactForge .layout{gap:8px 18px;margin:8px 0}
#impactForge .slot{font-size:13px;padding:5px}
#impactForge .ring{width:86px;margin:4px auto}
#impactForge .ring img{width:74px;height:74px}
#impactForge .plans small,#impactForge .pick small{line-height:1.5}
#impactForge .focus{padding:6px;gap:3px}
#impactForge .layout:has(.slot):before{font-size:15px}
#impactForge .cards{grid-template-columns:repeat(auto-fit,minmax(105px,1fr))}
}
  /* Shared forest workshop surfaces and a separate, explicit result dialog. */
  #impactForge{--forge-edge:#d8ba77;--forge-gold:#ffdf95;width:min(760px,96vw);padding:clamp(14px,2.1vw,24px);background:linear-gradient(145deg,#18483d,#0b2e29 70%);border:2px solid var(--forge-edge);box-shadow:inset 0 0 0 4px #0c3029,inset 0 0 0 5px #977d4d,0 18px 55px #001e1a99;font-family:Pretendard,system-ui,"Apple SD Gothic Neo","Malgun Gothic",sans-serif}
  #impactForge .layout{gap:12px 24px;margin:16px 0}
  #impactForge .slot{gap:4px;min-height:0;padding:12px;background:radial-gradient(ellipse at 50% 47%,#347e6550,transparent 60%),linear-gradient(#204f43,#0b2c28);border:1px solid #b7a16a;border-radius:12px}
  #impactForge .slot[aria-pressed=true]{border-color:#f5d786}
  #impactForge .ring{width:clamp(90px,18vmin,138px);margin:6px auto}
  #impactForge .ring img{width:85%;height:85%;object-fit:contain;filter:drop-shadow(0 5px 6px #001b1790)}
  #impactForge .pick>button:not(.slot),#impactForge .plans>button:not(.slot){min-height:42px;background:linear-gradient(#2c6154,#153c33);border-color:#73978a;font-weight:750}
  #impactForge .focus{padding:12px 0;gap:12px;border:0}
  #impactForge .forge-metrics{width:100%;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;text-align:left}
  #impactForge .forge-metrics>div{padding:11px 10px;background:#0a2b27;border:1px solid #507c70;border-radius:9px;display:grid;gap:4px;min-width:0}
  #impactForge .forge-metrics small{font-size:12px;color:#b4d6ca}
  #impactForge .forge-metrics b{font-size:16px;color:#ffe3a4;white-space:normal;overflow-wrap:anywhere}
  #impactForge .forge-metrics em{font-style:normal;color:#95e8c1}
  #impactForge .gold{width:100%;min-height:46px;box-shadow:inset 0 1px #fff3cb,0 3px #8d643c}
  #impactForge output:empty{display:none}
  #impactForge output{margin:0 0 10px;font-size:13px}
  #impactForge>small{display:block;line-height:1.5}
  #impactResult{box-sizing:border-box;position:fixed;inset:0;margin:auto;width:min(440px,94vw);max-height:94dvh;overflow:auto;padding:20px;z-index:10000;background:linear-gradient(145deg,#204d40,#082b27 75%);border:2px solid #dbba76;border-radius:18px;box-shadow:inset 0 0 0 4px #10362c,inset 0 0 0 5px #997f50,0 14px 50px #00150fc9;color:#fff0cb;font:600 14px/1.5 Pretendard,system-ui,"Apple SD Gothic Neo","Malgun Gothic",sans-serif;text-align:center}
  #impactResult::backdrop{background:#001a17b8}
  #impactResult[open]{animation:impactResultIn .32s cubic-bezier(.19,1,.32,1) both}
  #impactResult .result-title{margin:0;color:#ffe5a1;font-size:clamp(23px,5vw,30px);letter-spacing:-.035em}
  #impactResult .result-art{position:relative;isolation:isolate;display:grid;place-items:center;height:clamp(108px,25vmin,164px);border:1px solid #c5a96e;border-radius:10px;margin:12px 0 8px;overflow:hidden;background:radial-gradient(ellipse at 50% 60%,#e5bc6655,#3c79634d 37%,#0a2825 75%)}
  #impactResult .result-art:before{content:"";position:absolute;z-index:-1;width:122px;aspect-ratio:1;border:2px solid #ffdd87;border-radius:50%;box-shadow:0 0 22px #e0cf7a77;opacity:.8}
  #impactResult .result-art img{width:min(73%,230px);height:94%;object-fit:contain;filter:drop-shadow(0 5px 8px #001913)}
  #impactResult[data-result=success] .result-art img{animation:impactReveal .7s cubic-bezier(.16,1,.3,1) both}
  #impactResult[data-result=success] .result-art:after{content:"";position:absolute;inset:-70%;pointer-events:none;background:conic-gradient(from 30deg,transparent 0 15%,#ffe3a124 18%,transparent 23% 39%,#ffe3a129 42%,transparent 47% 70%,#ffe3a126 74%,transparent 80%);animation:impactRays 1s ease-out both;z-index:-2}
  #impactResult[data-result=failure] .result-art{background:radial-gradient(ellipse,#41655855,#0a2825 78%);border-color:#648579}
  #impactResult[data-result=failure] .result-art:before{border-color:#779888;box-shadow:none;opacity:.6}
  #impactResult[data-result=failure] .result-art img{filter:saturate(.65) brightness(.82) drop-shadow(0 5px 8px #001913)}
  #impactResult[data-result=failure] .result-title{color:#efc5a7}
  #impactResult .result-name{font-size:17px;color:#fff2d3;margin:0 0 10px}
  #impactResult .result-values{display:grid;grid-template-columns:1fr 1fr;gap:8px;text-align:left}
  #impactResult .result-values>div{display:grid;gap:2px;padding:10px;background:#0b2c28;border:1px solid #557e6e;border-radius:8px}
  #impactResult small{color:#b7d5c9;font-size:12px}
  #impactResult .result-values b{font-size:17px;color:#ffe5a6}
  #impactResult .result-spent{display:flex;justify-content:space-between;align-items:center;gap:8px;margin:10px 0;color:#bdd7cc;font-size:12px;padding:8px 0;border-block:1px solid #56796b}
  #impactResult .result-spent b{color:#ffe0a1}
  #impactResult .result-note{color:#c9e5d7;font-size:13px;margin:8px 0 12px}
  #impactResult .result-close{display:block;width:100%;min-height:44px;border:1px solid #ffe6a3;border-radius:9px;background:linear-gradient(#fff0b5,#e8b352);color:#18392f;font:inherit;font-weight:800;font-size:15px;cursor:pointer;box-shadow:inset 0 1px #fff7dc,0 3px #88623b}
  #impactResult .result-close:focus-visible{outline:2px solid #fff5cc;outline-offset:3px}
  html body :is(#impactForge,#impactResult)[open]{border:2px solid #d8ba77!important;box-shadow:inset 0 0 0 4px #10362c,inset 0 0 0 5px #997f50,0 14px 50px #00150fc9!important}
  html body #impactResult[open] .result-title{color:#ffe5a1}
  html body #impactResult[open][data-result=failure] .result-title{color:#efc5a7}
  html body #impactResult[open] .result-close{color:#18392f}
  @keyframes impactResultIn{from{opacity:0;transform:translateY(12px) scale(.97)}to{opacity:1;transform:none}}
  @keyframes impactReveal{from{transform:scale(.84);opacity:.35;filter:brightness(1.7)}to{transform:none;opacity:1;filter:drop-shadow(0 5px 8px #001913)}}
  @keyframes impactRays{from{transform:rotate(-22deg) scale(.7);opacity:0}to{transform:rotate(18deg) scale(1);opacity:1}}
  @media(max-width:520px),(max-height:510px){#impactForge{padding:12px}#impactForge .layout{gap:8px 14px;margin:10px 0}#impactForge .slot{padding:7px}#impactForge .ring{width:84px}#impactForge .forge-metrics{gap:5px}#impactForge .forge-metrics>div{padding:8px 6px}#impactForge .forge-metrics b{font-size:13px}#impactForge .forge-metrics small{font-size:11px}#impactResult{padding:14px}#impactResult .result-art{margin:8px 0;height:clamp(86px,26vmin,138px)}#impactResult .result-values>div{padding:7px}#impactResult .result-values b{font-size:15px}}
  @media(max-height:510px) and (min-width:540px){#impactResult[open]{display:grid;grid-template-columns:140px minmax(0,1fr);gap:6px 12px;width:min(570px,94vw);padding:12px}#impactResult .result-title{grid-column:1/-1;font-size:22px}#impactResult .result-art{grid-row:2/5;height:auto;min-height:108px;margin:0}#impactResult .result-art:before{width:88px}#impactResult .result-art img{width:100%;height:108px}#impactResult .result-name,#impactResult .result-spent,#impactResult .result-note{margin:0}#impactResult .result-values{gap:6px}#impactResult .result-spent{padding:4px 0}#impactResult .result-note,#impactResult .result-close{grid-column:1/-1}#impactResult .result-close{min-height:40px}}
  html body #impactResult[open] .result-art{height:clamp(120px,26vmin,190px);min-height:0;background:radial-gradient(ellipse,#3f7151,#0a2825 76%)}
  html body #impactResult[open] .result-art img{position:absolute!important;inset:0!important;box-sizing:border-box;width:100%!important;height:100%!important;min-height:0!important;max-height:100%!important;max-width:100%!important;padding:7px;object-fit:contain!important}
  #impactResult .result-values>div{min-width:0;background:#082b27;color:#fff0cc}
  #impactResult .result-equip{width:100%;min-height:44px;margin:0 0 10px;border:1px solid #a9c5a2;border-radius:8px;background:#255749;color:#f8edc3;font:inherit;font-weight:750;cursor:pointer}
  #impactResult .result-equip[hidden]{display:none!important}
  #impactForge .summon-explain{color:#bfe6d4;text-align:center}
  @media(max-width:520px){#impactForge .forge-metrics{grid-template-columns:repeat(2,minmax(0,1fr))}}
  @media(max-height:510px) and (min-width:540px){html body #impactResult[open] .result-art{height:auto;min-height:112px}#impactResult .result-equip{grid-column:1/-1;margin-bottom:0}}
  @media(prefers-reduced-motion:reduce){#impactResult,#impactResult .result-art img,#impactResult .result-art:after,#impactForge.busy .ring:before{animation:none!important}}
  @media(min-width:521px) and (max-height:800px){
   #impactForge .slot{padding:6px}
   #impactForge .pick .slot small,#impactForge .plans .slot small{line-height:1.5}
   #impactForge .ring{width:94px;margin:3px auto}
   #impactForge .layout{gap:6px 20px;margin:8px 0}
   #impactForge .forge-metrics>div{padding:6px 9px}
   #impactForge .focus{padding:5px 0;gap:7px}
  }
  @media(min-width:680px) and (max-height:510px){
   #impactForge .layout:has(.slot){grid-template-columns:1fr 1fr 2.7fr}
   #impactForge .layout:has(.slot):before{display:none}
   #impactForge .focus{grid-column:3}
   #impactForge .forge-metrics b{font-size:12px}
   #impactForge .forge-metrics small{font-size:10px}
   #impactForge .summon-explain{font-size:10px}
  }
  #impactForge .partner-track{display:flex;align-items:center;gap:10px;width:100%;font-size:13px;color:#ffdf93}
  #impactForge .partner-track progress{flex:1;min-width:20px;height:9px;accent-color:#80e8b3}
  #impactForge .filters button{flex:1;white-space:nowrap;min-height:40px;padding:4px}
  #impactForge .cards button{background:radial-gradient(ellipse,#28604e,#0b3229);border-color:#568574}
  #impactForge .cards button[aria-pressed=true]{border-color:#ffdc8b;box-shadow:inset 0 0 12px #efbe6338}
  @media(max-width:500px){#impactForge .cards{grid-template-columns:repeat(2,minmax(0,1fr))}#impactForge .partner-track{font-size:11px;gap:5px}#impactForge .filters{gap:4px}}
  </style><header><b style="font-size:21px">듐임팩터</b><span></span><button aria-label="닫기">✕</button></header><div class="layout"><section class="pick"></section><section class="focus"></section><section class="plans"></section></div><output role="status"></output><small>강화 시 도안 1장과 BP 소모 · 실패 시 단계 유지</small><details><summary>도안 획득과 전투 소환 안내</summary>지정한 동료는 일반 던전에서 25초마다 10초간 함께 싸워요. 소환 공격은 플레이어 기본 공격 및 수호자 궁극기와 별개이며, 모험 레벨과 강화 단계에 따라 피해량이 증가해요. +5부터 11초, +9부터 12초 동안 유지돼요.<br>같은 도안 5장은 한 단계 높은 도안으로 합성할 수 있어요.<br>보스 한 마리당 도안 30% · 도안별 비율 40 / 30 / 18 / 9 / 3% · 이지 제외</details>`
  const el=q=>d.querySelector(q)
  function save(delta){
   if(runOpen||mode!=='ready'||window.DumiSave?.isBusy()||DumiRecords.rewardPending()||!DumiRecords.save(gameStorage,{...records,...delta}))return false
   Object.assign(records,delta)
   const b=document.getElementById('bpCount');if(b)b.textContent=records.bp.toLocaleString()
   return true
  }
  const grades=['일반','고급','희귀','영웅','전설']
  const grade=r=>grades[rates.indexOf(r)]+' '+r+'% 도안'
  const layout=el('.layout')
  let picking=false
  function choose(mon){
   picking=true
   layout.innerHTML='<div class="shelf"><div class="tools"><button>‹ 돌아가기</button><strong></strong></div><div class="filters"></div><div class="cards"></div></div>'
   el('output').textContent=''
   el('.tools strong').textContent=mon?'소환 동료 선택':'보유 도안 고르기'
   el('.tools button').onclick=()=>draw()
   const cards=el('.cards')
   function render(filter=0){
    cards.replaceChildren()
    const choices=mon?all.filter(x=>!filter||filter===(x.spirit?3:x.boss?2:1)):rates.filter(r=>records.impactPlans?.[r]>0)
    for(const x of choices){
     const b=document.createElement('button')
     b.innerHTML='<small></small><img alt=""><b></b><span></span>'
     b.querySelector('img').src=mon?x.art:icon(x)
     b.querySelector('small').textContent=mon?(x.spirit?'정령 · '+records.fieldBag[x.id]+'개':x.boss?'보스':'필드 몬스터'):(grades[rates.indexOf(x)]+' 도안')
     b.querySelector('b').textContent=mon?x.name:'성공률 '+x+'%'
     b.querySelector('span').textContent=mon?'+'+(records.impactRanks?.[x.key]||0)+(records.impactPartner===x.key?' · 지정됨':''):'보유 '+records.impactPlans[x]+'장'
     if(!mon)b.style.color=colors[rates.indexOf(x)]
     b.setAttribute('aria-pressed',mon?m===x:k===x)
     b.onclick=()=>{if(mon)m=x;else k=x;draw();el(mon?'.monster':'.plan').focus()}
     cards.append(b)
    }
    if(!choices.length)cards.innerHTML='<p>'+(mon?(filter===3?'보유한 정령이 없어요. 모험에서 정령을 획득해 보세요.':'도감에 동료를 먼저 등록해 주세요.'):'보유한 도안이 없어요. 노멀 이상 던전에서 보스를 처치해 보세요.')+'</p>'
    cards.scrollTop=0
   }
   if(mon)['전체','몬스터','보스','정령'].forEach((name,i)=>{
    const b=document.createElement('button');b.textContent=name;b.setAttribute('aria-pressed',!i)
    b.onclick=()=>{for(const a of el('.filters').children)a.setAttribute('aria-pressed',a===b);render(i)}
    el('.filters').append(b)
   })
   render();d.scrollTop=0;el('.tools button').focus()
  }
  const stats=(mon,n)=>summonStats(mon.boss,n,DumiRecords.journey(records).level)
  const change=(a,b,suffix='')=>a+suffix+(a===b?'':' → '+b+suffix)
  function showResult(mon,rate,lv,price,win){
   if(!d.open)return
   result=document.createElement('dialog');result.id='impactResult';result.dataset.result=win?'success':'failure';result.setAttribute('aria-labelledby','impactResultTitle')
   const after=lv+Number(win)
   result.innerHTML='<h2 class="result-title" id="impactResultTitle"></h2><div class="result-art"><img alt=""></div><h3 class="result-name"></h3><div class="result-values"><div><small>강화 단계</small><b data-rank></b></div><div><small>공격력 보너스</small><b data-attack></b></div><div><small>1회 기본 피해량</small><b data-damage></b></div><div><small>소환 지속 시간</small><b data-duration></b></div></div><div class="result-spent"><span data-plan></span><b data-bp></b></div><p class="result-note" role="status"></p><button type="button" class="result-equip">전투 소환 지정</button><button type="button" class="result-close" autofocus>확인</button>'
   const q=sel=>result.querySelector(sel)
   q('.result-title').textContent=win?'강화 성공!':'강화 실패'
   q('.result-art img').src=mon.art;q('.result-name').textContent=mon.name
   q('[data-rank]').textContent='+'+lv+' → +'+after
   const beforeStats=stats(mon,lv),afterStats=stats(mon,after)
   q('[data-attack]').textContent=change('+'+beforeStats.bonus,'+'+afterStats.bonus,'%')
   q('[data-damage]').textContent=change(beforeStats.damage,afterStats.damage)
   q('[data-duration]').textContent=change(beforeStats.duration,afterStats.duration,'초')
   q('[data-plan]').textContent=grade(rate)+' · 남은 도안 '+records.impactPlans[rate]+'장'
   q('[data-bp]').textContent='−'+price.toLocaleString('ko-KR')+' BP'
   const status=(error='')=>{const active=records.impactPartner===mon.key;q('.result-note').textContent=(error?error+' · ':'')+(win?'강화 완료':'강화 단계 유지')+' · '+(active?'소환 지정됨 · 다음 던전 전투에 적용':'미지정 · 전투 소환 지정 시 적용')+' · 피해량은 적 방어 적용 전 기준';q('.result-equip').hidden=active};status()
   q('.result-equip').onclick=()=>{if(save({impactPartner:mon.key})){draw('전투 소환 지정 완료');status()}else status('저장 실패')}
   const modal=result
   modal.querySelector('.result-close').onclick=()=>modal.close()
   modal.onkeydown=e=>e.stopPropagation()
   modal.onclose=()=>{modal.remove();result=null;if(d.open){const next=el('.gold');(next&&!next.disabled?next:el('.plan'))?.focus({preventScroll:true})}}
   document.body.append(modal);modal.showModal()
   window.DumiAudio?.play(win?'forge-win':'forge-loss')
  }
  function draw(note=''){
   picking=false
   layout.innerHTML='<section class="pick"></section><section class="plans"></section><section class="focus"></section>'
   el('header span').textContent=records.bp.toLocaleString()+' BP'
   const plans=records.impactPlans||{},lv=records.impactRanks?.[m?.key]||0,price=m?cost(m,lv):0
   if(!plans[k])k=null
   function slot(q,cls,title,art,label,fn){
    el(q).innerHTML='<button class="slot '+cls+'"><small>'+title+'</small><div class="ring">'+(art?'<img alt="">':'＋')+'</div><b></b></button>'
    const b=el(q+' button')
    if(art)b.querySelector('img').src=art
    b.querySelector('b').textContent=label;b.onclick=fn
   }
   slot('.pick','monster',m?.spirit?'정령 · 보유 '+records.fieldBag[m.id]+'개':'소환 동료',m?.art,m?m.name+' +'+lv:'동료 선택',()=>choose(true))
   slot('.plans','plan','도안 고르기',k?icon(k):null,k?grade(k)+' · '+plans[k]+'장':'도안 선택',()=>choose(false))
   if(k)el('.plan b').style.color=colors[rates.indexOf(k)]
   const eq=document.createElement('button');eq.textContent='전투 소환 지정';eq.disabled=!m;el('.pick').append(eq)
   const equipped=m&&records.impactPartner===m.key
   if(equipped)eq.textContent='소환 지정 해제'
   eq.onclick=()=>draw(save({impactPartner:equipped?null:m.key})?'소환 설정을 저장했어요.':'저장 실패')
   if(k&&k<90){
    const b=document.createElement('button');b.textContent=k+'% 5장 → '+(k+20)+'% 합성';b.disabled=!(plans[k]>=5)
    b.onclick=()=>{if(records.impactPlans===plans&&plans[k]>=5){
     if(!save({impactPlans:{...plans,[k]:plans[k]-5,[k+20]:(plans[k+20]||0)+1}}))return draw('저장 실패')
     k+=20;draw('도안 합성 완료 · 새 도안을 넣었어요.')
    }};el('.plans').append(b)
   }else el('.plans').insertAdjacentHTML('beforeend','<small>'+(k?'최상급 도안':'같은 도안 5장으로 상위 도안 합성')+'</small>')
   const a=m?stats(m,lv):null,b=m?stats(m,Math.min(10,lv+1)):null;
   const rank=m?change('+'+lv,'+'+b.lv):'—',attack=m?change('+'+a.bonus,'+'+b.bonus,'%'):'—'
   el('.focus').innerHTML='<div class="forge-metrics"><div><small>강화 단계</small><b>'+rank+'</b></div><div><small>공격력 보너스</small><b>'+attack+'</b></div><div><small>1회 기본 피해량</small><b>'+(m?change(a.damage,b.damage):'—')+'</b></div><div><small>소환 지속 시간</small><b>'+(m?change(a.duration,b.duration,'초'):'—')+'</b></div><div><small>성공 확률</small><b>'+ (k?k+'%':'도안 선택')+'</b></div><div><small>전투 소환</small><b>'+(equipped?'지정됨':'미지정')+'</b></div></div><small class="summon-explain">Lv.'+DumiRecords.journey(records).level+' 기준 · 25초 주기 / 1.6초당 공격 1회 · 적 방어 적용 전 피해량</small><button class="gold" disabled>강화하기</button>'
   if(m){
    const meter=document.createElement('div');meter.className='partner-track'
    meter.innerHTML='<span>'+m.name+' · 강화 진행'+'</span><progress max="10" value="'+lv+'" aria-label="동료 강화 단계"></progress><b>'+(lv===10?'최대 강화':lv+' / 10')+'</b>'
    el('.focus').prepend(meter)
    if(m.spirit)el('output').setAttribute('aria-live','polite')
    const btn=el('.gold')
    btn.textContent=lv>=10?'최대 강화':(records.bp<price?'BP 부족':'강화 시도')+' · '+price.toLocaleString()+' BP'
    btn.disabled=lv>=10||!k||!plans[k]||records.bp<price
    btn.onclick=()=>{
     if(busy||result?.open||btn.disabled)return
     const mon=m,rate=k;busy=true;d.classList.add('busy');el('.layout').inert=true;el('output').textContent='도안의 힘을 모으는 중…';window.DumiAudio?.play('forge-charge')
     setTimeout(()=>{
      busy=false;d.classList.remove('busy');el('.layout').inert=false
      if(!d.open)return;
      if(records.bp<price||!records.impactPlans?.[rate]||(records.impactRanks?.[mon.key]||0)!==lv)return draw('보유 정보를 다시 확인해 주세요.')
      const win=Math.random()*100<rate
      const q=JSON.parse(JSON.stringify(records.villageMissions||{index:0,active:false,count:0}))
      const tmp={...records,villageMissions:q};VillageMissions.list(tmp)
      for(const period of [q.day,q.week])period.forges=(period.forges||0)+1
      const ok=save({bp:records.bp-price,impactPlans:{...records.impactPlans,[rate]:records.impactPlans[rate]-1},impactRanks:{...records.impactRanks,[mon.key]:lv+Number(win)},villageMissions:q})
      draw(ok?'':'저장하지 못했어요. 다시 시도해 주세요.')
      if(ok)showResult(mon,rate,lv,price,win)
     },1150)
    }
   }
   el('output').textContent=note||(m?.spirit?'정령은 소모되지 않아요. 모두 판매하면 소환이 중단돼요.':'')
  }
  d.oncancel=e=>{if(busy||picking)e.preventDefault();if(picking)draw()};d.onkeydown=e=>e.stopPropagation();el('header button').onclick=()=>{if(!busy)d.close()};d.onclose=()=>{if(result?.open)result.close();d.remove()}
  document.body.append(d);draw();d.showModal()
  if(preferred==='spirits'){choose(true);el('.filters button:last-child').click()}
 }
 function icon(k,id=state?.mapStage){
  if(k)return '/assets/item-art/plan-'+k+'.webp';
  const art=DumiGuardians.materialArt(id);
  return art?'/'+art:'/assets/item-art/gem-1.webp'
 }
 return {icon,inventory,take,material:id=>DumiGuardians.info(records,id)?.material||"수호자 조각",open,roll,settle,companion,summonStats,colors,rates,cost}
})()
