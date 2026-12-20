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
 function settle(r,s){
  const loot=s.impactLoot||{},id=s.mapStage
  if(s.difficulty==='easy'||s.fieldSession)return
  if(loot[0]){
   const row=(r.guardianRosterV2??={})[id]??={}
   row.pieces=(Number(row.pieces)||0)+loot[0]
  }
  const plans=r.impactPlans??={}
  for(const k of rates)if(loot[k])plans[k]=(plans[k]||0)+loot[k]
 }
 function list(){
  const a=window.forestAlbum.ownedMobs().map(m=>({key:'mob:'+m.id,name:m.name,art:m.art}))
  for(let n=0;n<=30;n++){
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
  const all=list();let m=all.find(x=>x.key===records.impactPartner)||all[0],k=rates.find(x=>records.impactPlans?.[x])||10,busy=false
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
  @media(max-width:710px){#impactForge .layout{grid-template-columns:1fr}#impactForge .ring{width:108px}#impactForge img{width:95px;height:88px}#impactForge .plans{grid-template-columns:repeat(3,1fr)}}
  </style><header><b style="font-size:21px">듐임펙터</b><span></span><button aria-label="닫기">✕</button></header><div class="layout"><section class="pick"></section><section class="focus"></section><section class="plans"></section></div><output role="status"></output><small>도안과 BP는 시도할 때마다 소모돼요. 실패해도 강화 단계는 유지돼요. 같은 도안 5장은 한 단계 높은 도안으로 합성할 수 있어요.<br>보스 한 마리당 도안 30% · 도안별 비율 40 / 30 / 18 / 9 / 3% · 이지 제외</small>`
  const el=q=>d.querySelector(q)
  function save(delta){
   if(window.DumiSave?.isBusy()||!DumiRecords.save(gameStorage,{...records,...delta}))return false
   Object.assign(records,delta)
   const b=document.getElementById('bpCount');if(b)b.textContent=records.bp.toLocaleString()
   return true
  }
  function draw(note=''){
   el('header span').textContent=records.bp.toLocaleString()+' BP'
   const plans=records.impactPlans||{},lv=records.impactRanks?.[m?.key]||0,price=m?cost(m,lv):0
   el('.pick').innerHTML='<b>수집한 몬스터</b><select aria-label="강화 대상"></select><button class="equip">전투 소환 지정</button><small>지정한 한 마리가 던전에서 25초마다 10초간 함께 싸워요. +5부터 11초, +9부터 12초 동안 유지돼요.</small>'
   const sel=el('select')
   for(const x of all)sel.add(new Option((x.boss?'보스 · ':'')+x.name+' +'+(records.impactRanks?.[x.key]||0),x.key,false,x===m))
   sel.onchange=()=>{m=all[sel.selectedIndex];draw()}
   const eq=el('.equip');eq.disabled=!m
   const equipped=m&&records.impactPartner===m.key
   if(equipped)eq.textContent='소환 지정 해제'
   eq.onclick=()=>draw(save({impactPartner:equipped?null:m.key})?'소환 설정을 저장했어요.':'저장 실패')
   el('.focus').innerHTML=m?'<div class="ring"><img alt=""></div><b></b><small>소환 공격력 +'+(lv===10?60:lv*5)+'%'+(lv<10?' → +'+(lv===9?60:5*(lv+1))+'%':'')+'</small><strong>성공 확률 '+k+'%</strong><button class="gold">'+(lv>=10?'최대 강화':'강화하기 · '+price.toLocaleString()+' BP')+'</button>':'몬스터나 보스를 먼저 수집해 주세요.'
   if(m){
    el('.focus img').src=m.art;el('.focus b').textContent=m.name+' +'+lv+(lv<10?' → +'+(lv+1):'')
    const btn=el('.gold');if(lv<10&&!plans[k])btn.textContent=k+'% 도안 부족';else if(lv<10&&records.bp<price)btn.textContent='BP 부족 · '+price.toLocaleString();btn.disabled=lv>=10||!plans[k]||records.bp<price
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
   el('.plans').innerHTML=''
   for(const [i,r] of rates.entries()){
    const b=document.createElement('button');b.style.color=colors[i];b.textContent=['일반','고급','희귀','영웅','전설'][i]+' '+r+'% 도안　× '+(plans[r]||0);b.setAttribute('aria-pressed',r===k);b.onclick=()=>{k=r;draw()};el('.plans').append(b)
   }
   if(k<90){
    const b=document.createElement('button');b.textContent=k+'% 5장 → '+(k+20)+'% 합성';b.disabled=!(plans[k]>=5)
    b.onclick=()=>{if(records.impactPlans===plans&&plans[k]>=5)draw(save({impactPlans:{...plans,[k]:plans[k]-5,[k+20]:(plans[k+20]||0)+1}})?'도안 합성 완료':'저장 실패')};el('.plans').append(b)
   }
   el('output').textContent=note
  }
  d.oncancel=e=>{if(busy)e.preventDefault()};d.onkeydown=e=>e.stopPropagation();el('header button').onclick=()=>{if(!busy)d.close()};d.onclose=()=>d.remove()
  document.body.append(d);draw();d.showModal()
 }
 function icon(k){
  const color=k?colors[rates.indexOf(k)]:'#b6a3ff'
  const path=k?'<path d="M13 8H50L45 55H8Z" fill="#ffeac0"/><path d="M13 9H52M8 55H46" stroke-width="7" stroke-linecap="round"/><path d="M29 17L41 30L29 45L17 30Z"/><path fill="#fff" stroke="none" d="M29 21L31 28L38 30L31 32L29 39L27 32L20 30L27 28Z"/>':'<path d="M32 3L52 28L32 60L12 28Z"/><path d="M32 3L24 28L32 60L40 28Z" fill="#eee5ff"/><path d="M12 28H52"/>'
  return 'data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><g fill="'+color+'" stroke="#3c3454" stroke-width="2">'+path+'</g></svg>')
 }
 return {icon,material:id=>DumiGuardians.info(records,id)?.material||"수호자 조각",open,roll,settle,companion,colors,rates,cost}
})()
