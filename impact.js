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
  return a
 }
 function companion(){
  const m=list().find(x=>x.key===records.impactPartner)
  if(!m)return null
  const lv=records.impactRanks?.[m.key]||0
  return {...m,lv,scale:lv===10?1.6:1+.05*lv,duration:10+(lv>=9?2:lv>=5?1:0)}
 }
 function cost(m,lv){return (lv<3?500:lv<6?1500:lv<9?3000:5000)*(m.boss?2:1)}
 function open(){
  if(mode!=='ready'||document.getElementById('impactForge'))return
  const d=document.createElement('dialog');d.id='impactForge'
  const all=list();let m=null,k=null,busy=false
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
}  </style><header><b style="font-size:21px">듐임팩터</b><span></span><button aria-label="닫기">✕</button></header><div class="layout"><section class="pick"></section><section class="focus"></section><section class="plans"></section></div><output role="status"></output><small>강화할 때 도안 1장과 BP를 사용해요. 실패해도 강화 단계는 유지돼요.</small><details><summary>도안 획득과 전투 소환 안내</summary>지정한 몬스터는 25초마다 10초간 함께 싸워요. +5부터 11초, +9부터 12초 동안 유지돼요.<br>같은 도안 5장은 한 단계 높은 도안으로 합성할 수 있어요.<br>보스 한 마리당 도안 30% · 도안별 비율 40 / 30 / 18 / 9 / 3% · 이지 제외</details>`
  const el=q=>d.querySelector(q)
  function save(delta){
   if(window.DumiSave?.isBusy()||!DumiRecords.save(gameStorage,{...records,...delta}))return false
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
   el('.tools strong').textContent=mon?'몬스터 고르기':'보유 도안 고르기'
   el('.tools button').onclick=()=>draw()
   const cards=el('.cards')
   function render(filter=0){
    cards.replaceChildren()
    const choices=mon?all.filter(x=>!filter||!!x.boss===(filter===2)):rates.filter(r=>records.impactPlans?.[r]>0)
    for(const x of choices){
     const b=document.createElement('button')
     b.innerHTML='<small></small><img alt=""><b></b><span></span>'
     b.querySelector('img').src=mon?x.art:icon(x)
     b.querySelector('small').textContent=mon?(x.boss?'보스':'일반 몬스터'):(grades[rates.indexOf(x)]+' 도안')
     b.querySelector('b').textContent=mon?x.name:'성공률 '+x+'%'
     b.querySelector('span').textContent=mon?'+'+(records.impactRanks?.[x.key]||0)+(records.impactPartner===x.key?' · 소환 중':''):'보유 '+records.impactPlans[x]+'장'
     if(!mon)b.style.color=colors[rates.indexOf(x)]
     b.setAttribute('aria-pressed',mon?m===x:k===x)
     b.onclick=()=>{if(mon)m=x;else k=x;draw();el(mon?'.monster':'.plan').focus()}
     cards.append(b)
    }
    if(!choices.length)cards.innerHTML='<p>'+(mon?'수집한 대상이 없어요. 도감에서 먼저 수집해 주세요.':'보유한 도안이 없어요. 노멀 이상 던전에서 보스를 처치해 보세요.')+'</p>'
    cards.scrollTop=0
   }
   if(mon)['전체','일반 몬스터','보스'].forEach((name,i)=>{
    const b=document.createElement('button');b.textContent=name;b.setAttribute('aria-pressed',!i)
    b.onclick=()=>{for(const a of el('.filters').children)a.setAttribute('aria-pressed',a===b);render(i)}
    el('.filters').append(b)
   })
   render();d.scrollTop=0;el('.tools button').focus()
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
   slot('.pick','monster','몬스터 고르기',m?.art,m?m.name+' +'+lv:'몬스터 선택',()=>choose(true))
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
   const atk=n=>n>=10?60:n*5
   el('.focus').innerHTML='<b>'+(m?'강화 +'+lv+(lv<10?' → +'+(lv+1):'')+'　·　소환 공격력 +'+atk(lv)+'%'+(lv<10?' → +'+atk(lv+1)+'%':''):'수집한 몬스터와 보유 도안을 골라 주세요.')+'</b><strong>'+(k?'성공 확률 '+k+'%':'도안 미선택')+'</strong><button class="gold" disabled>강화하기</button>'
   if(m){
    const btn=el('.gold')
    btn.textContent=lv>=10?'최대 강화':(records.bp<price?'BP 부족':'강화 시도')+' · '+price.toLocaleString()+' BP'
    btn.disabled=lv>=10||!k||!plans[k]||records.bp<price
    btn.onclick=()=>{
     if(busy||btn.disabled)return
     busy=true;d.classList.add('busy');el('.layout').inert=true;el('output').textContent='도안의 힘을 모으는 중…'
     setTimeout(()=>{
      busy=false;d.classList.remove('busy');el('.layout').inert=false
      if(records.bp<price||!records.impactPlans?.[k]||(records.impactRanks?.[m.key]||0)!==lv)return draw('보유 정보를 다시 확인해 주세요.')
      const win=Math.random()*100<k
      const q=JSON.parse(JSON.stringify(records.villageMissions||{index:0,active:false,count:0}))
      const tmp={...records,villageMissions:q};VillageMissions.list(tmp)
      for(const period of [q.day,q.week])period.forges=(period.forges||0)+1
      const ok=save({bp:records.bp-price,impactPlans:{...records.impactPlans,[k]:records.impactPlans[k]-1},impactRanks:{...records.impactRanks,[m.key]:lv+Number(win)},villageMissions:q})
      draw(!ok?'저장하지 못했어요. 다시 시도해 주세요.':win?'✦ 강화 성공!  +'+(lv+1):'강화 실패 · 기존 단계 유지')
      if(ok&&win){window.DumiAudio?.play('pickup');el('.ring').animate([{filter:'brightness(3)',transform:'scale(1.15)'},{}],650)}
     },2000)
    }
   }
   el('output').textContent=note
  }
  d.oncancel=e=>{if(busy||picking)e.preventDefault();if(picking)draw()};d.onkeydown=e=>e.stopPropagation();el('header button').onclick=()=>{if(!busy)d.close()};d.onclose=()=>d.remove()
  document.body.append(d);draw();d.showModal()
 }
 function icon(k,id=state?.mapStage){
  if(k)return '/assets/item-art/plan-'+k+'.webp';
  const art=DumiGuardians.materialArt(id);
  return art?'/'+art:'/assets/item-art/gem-1.webp'
 }
 return {icon,inventory,take,material:id=>DumiGuardians.info(records,id)?.material||"수호자 조각",open,roll,settle,companion,colors,rates,cost}
})()
