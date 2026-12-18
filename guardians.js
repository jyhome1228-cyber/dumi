// Ownership follows the existing boss ledger. Only the active slot is additional save data.
const DumiGuardians=(()=>{
 const catalog=new Map([
  ['6',['서리 숨결','ice']],['7',['파도 고리','burst']],['8',['용암탄','strike']],
  ['9',['구름의 축복','heal']],['10',['별빛 사슬','chain']],['11',['포자 구름','burst']],
  ['12',['시간 정지','ice']],['13',['거울 섬광','chain']],['14',['중력장','burst']],
  ['15',['어둠의 쐐기','strike']],['16',['불사조의 온기','heal']],['17',['대지의 파동','burst']],
  ['18',['서리 송곳니','ice']],['19',['천공의 축복','heal']],['20',['뇌명 연쇄','chain']],
  ['abyss',['심해의 소용돌이','burst','심연의 듀라켄','#71dbff']],
  ['machine',['동력포','strike','듀메카','#67fbc8']],
  ['giant',['암석 봉인','ice','듀골리앗','#b6e999']],
  ['liquid',['침식 전류','chain','변종 액체 듀미','#ff9aea']]
 ]);
 function info(r,key){
  const id=String(key),row=catalog.get(id);if(!row)return null;
  const [skill,type,hiddenName,color]=row,c=hiddenName?null:DumiExpansion.byStage(+id);
  const wins=Math.max(0,Math.floor(Number(c?r.bossDefeats?.[id]:r.hiddenChallenges?.[id]?.clears)||0));
  const rank=wins>=7?3:wins>=3?2:wins?1:0;
  const power=({strike:24,heal:9,ice:14,burst:11,chain:10})[type]+Math.max(0,rank-1)*3;
  const desc={strike:'단일 대상 피해 '+power,heal:'피해 '+power+' · 체력 4 회복',ice:'피해 '+power+' · 일반 적 1초 빙결',burst:'주변 최대 4마리에게 피해 '+power,chain:'최대 3마리에게 연쇄 피해 '+power}[type];
  return {id,name:c?.boss||hiddenName,color:c?.tint||color,skill,type,rank,wins,power,desc,
   art:c?bossArt(+id):id==='abyss'?window.DumiAbyssArt?.abyssFront||window.DumiChallengeArt?.abyss:'assets/raids/'+id+'.webp'}
 }
 function current(r){
  const g=info(r,r.guardianId);return g?.rank?g:null
 }
 function toggle(id){
  const g=info(records,id);
  if(!g?.rank||window.DumiSave?.isBusy()||runOpen)return false;
  const prev=records.guardianId;
  records.guardianId=current(records)?.id===g.id?null:g.id;
  if(!DumiRecords.save(gameStorage,records)){records.guardianId=prev;return false}
  window.DumiAudio?.play('gift-pick');return true
 }
 function progress(g){
  return g.rank===3?'최고 단계':g.rank?'다음 단계까지 '+((g.rank===1?3:7)-g.wins)+'회':'첫 격파 시 합류'
 }
 function action(r,g){
  const selected=current(r)?.id===g.id;
  return '<button class="guardian-select '+(selected?'secondary':'primary')+'" data-guardian="'+g.id+'" aria-pressed="'+selected+'">'+(selected?'동행 해제':'동행하기')+'</button>'
 }
 function card(r,id){
  const g=info(r,id);
  return '<div class="guardian-card"><strong>'+g.skill+(g.rank?' · '+g.rank+'단계':'')+'</strong><span>'+g.desc+'</span><small>'+progress(g)+'</small>'+(g.rank?action(r,g):'')+'</div>'
 }
 function header(r){
  const g=current(r);
  return '<div class="guardian-banner"><b>'+(g?g.name+' 동행 중 · '+g.skill:'함께할 수호자를 선택하세요')+'</b><span>던전 1~20에서 한 마리가 5초마다 지원해요. 1·3·7회 격파 시 성장해요.</span></div>'
 }
 function reward(r,id,hidden=false){
  const g=info(r,id);if(!g?.rank)return '';
  const title=g.wins===1?'새 수호자 합류':[3,7].includes(g.wins)?'수호자 성장':'수호자 기록';
  return '<div class="guardian-reward"><img src="'+(g.art||'assets/crystal.webp')+'" alt=""><div><small>'+title+' · '+g.rank+'단계</small><b>'+g.name+' · '+g.skill+'</b><span>'+g.desc+'</span><span>'+(hidden?'보스 도감에서 동행 선택':progress(g))+'</span></div>'+(hidden?'':action(r,g))+'</div>'
 }
 function bind(panel,refresh){
  panel.querySelectorAll('[data-guardian]').forEach(btn=>btn.onclick=()=>{
   if(!toggle(btn.dataset.guardian)){btn.textContent='잠시 후 다시 시도';return}
   if(refresh)refresh();
   else btn.outerHTML=action(records,info(records,btn.dataset.guardian));
   if(!refresh)bind(panel)
  })
 }
 function summon({me,node,paint,targets,dist,land,strike,calm}){
  const g=current(records);if(!g)return null;
  const el=node('guardian-pet'),pet={u:me.u-65,v:me.v-30,el};
  el.style.setProperty('--aura',g.color);el.setAttribute('aria-label',g.name+' 동행');
  const img=document.createElement('img');img.alt='';img.onerror=()=>{img.onerror=null;img.src='assets/crystal.webp'};
  img.src=g.art||'assets/crystal.webp';el.append(img);paint(pet);
  let next=2,side=-1;
  const flights=[];
  function fire(to,from,delay){
   const orb=node('guardian-orb');orb.hidden=true;orb.style.setProperty('--aura',g.color);
   flights.push({to,u:from.u,v:from.v,at:elapsed+delay,orb})
  }
  return dt=>{
   if(me.u<110)side=1;else if(me.u>180)side=-1;
   const a=1-Math.exp(-10*dt);
   pet.u+=(me.u+side*62-pet.u)*a;pet.v+=(me.v-28-pet.v)*a;
   paint(pet);
   const valid=q=>q.hp>0&&elapsed>=(q.introUntil||0)&&elapsed>=(q.rebirthUntil||0);
   if(elapsed>=next){
    const list=targets().filter(q=>valid(q)&&dist(me,q)<580&&land.clear(me.u,me.v,q.u,q.v)).sort((a,b)=>Number(!!b.big)-Number(!!a.big)||dist(me,a)-dist(me,b));
    const first=list[0];next=elapsed+(first?5:.25);
    if(first){
     el.dataset.casts=String((+el.dataset.casts||0)+1);
     if(!calm)img.animate([{scale:1},{scale:1.18},{scale:1}],{duration:380});
     fire(first,pet,0);
     if(g.type==='heal'){const gain=healHP(state,4);if(gain)popup(g.skill+' +'+gain,'#adffce')}
     if(g.type==='burst'||g.type==='chain'){
      const chain=g.type==='chain';let origin=first;
      for(let j=1;j<(chain?3:4);j++){
       const q=list.slice(1).find(t=>dist(origin,t)<(chain?240:148)&&land.clear(origin.u,origin.v,t.u,t.v));
       if(!q)break;
       fire(q,origin,chain?j*.3:.3);list.splice(list.indexOf(q),1);if(chain)origin=q
      }
     }
    }
   }
   for(let i=flights.length-1;i>=0;i--){
    const {to,u,v,at,orb}=flights[i],t=Math.min(1,(elapsed-at)/.3);
    if(t<0)continue;
    if(!valid(to)||t>=1){
     orb.remove();flights.splice(i,1);
     if(valid(to)&&targets().includes(to)){
      if(!to.big&&g.type==='ice')to.stunnedUntil=Math.max(to.stunnedUntil||0,elapsed+1);
      strike(to,g.power,'skillKill',false,Math.atan2(to.v-v,to.u-u));
      if(mode!=='running')return
     }
     continue
    }
    orb.hidden=false;
    const x=u+(to.u-u)*t,y=v+(to.v-v)*t;
    orb.style.transform='translate3d('+x+'px,'+(y-52-40*Math.sin(Math.PI*t))+'px,0)';
    orb.style.zIndex=Math.round(y)+5
   }
  }
 }
 return {info,current,card,header,reward,bind,summon}
})();
