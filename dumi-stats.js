const DumiStats=(()=>{
 const list=[
  ['atk','공격력',1,30,'기본 공격 피해','✦'],
  ['def','방어력',.5,30,'받는 피해 감소','⬡'],
  ['hp','체력',10,30,'최대 HP','♥'],
  ['mp','마술력',10,20,'최대 MP','✧'],
  ['speed','이동 속도',1,10,'기본 이동 속도','»']
 ];
 function read(r){
  const legacy=DumiRecords.enhancement(r,'starter'),raw=r.dumiStats;
  const out={};
  for(const [id,,unit,max] of list)out[id]=Math.max(0,Math.min(max,Math.floor(+raw?.[id]||0)));
  if(!raw)out.hp=Math.ceil(legacy/2);
  out.free=Math.max(0,Math.min(Math.floor(legacy/2),raw?Math.floor(+raw.free||0):legacy));
  return out
 }
 const choices=[['hp','체력',10],['mp','MP',10],['atk','공격력',1],['def','방어력',0.5]];
 function points(r){
  const j=DumiRecords.journey(r),used={};
  let left=j.level-1;
  for(const [key] of choices){
   const n=r.levelStats?.[key];
   used[key]=Number.isInteger(n)&&n>0?Math.min(n,left):0;
   left-=used[key]
  }
  return {j,left,used}
 }
 function allocate(r,key,storage){
  const {left,used}=points(r);
  if(!left||!choices.some(([k])=>k===key))return false;
  used[key]++;
  if(!DumiRecords.save(storage,{...r,levelStats:used}))return false;
  r.levelStats=used;
  return true
 }
 function combined(r){
  const stats=read(r),{used}=points(r);
  for(const [key] of choices)stats[key]+=used[key];
  const ore=Math.max(0,Math.floor(Number(r.duelOreUsed)||0));
  const spirit=Math.max(0,Math.floor(Number(r.duelSpiritstoneUsed)||0));
  stats.atk+=ore*10+spirit*25;
  stats.def+=ore*5+spirit*15;
  stats.hp+=ore*150+spirit*300;
  stats.skillDamageBonus=spirit*5;
  return stats
 }
 function initial(r){
  const stats=combined(r),mp=100+10*stats.mp,level=DumiRecords.journey(r).level;
  return {stats,mp,maxMp:mp,hpBonus:stats.hp*10+2*(level-1),baseAtk:Math.floor((level-1)/5),baseDef:Math.floor((level-1)/5)*.5}
 }
 function spend(amount,automatic=false){
  if(!Number.isFinite(state.mp)||state.mp<amount+(automatic?30:0)){
   if(!automatic&&!(state.mpNotice>elapsed)){popup('MP 부족 · '+amount+' 필요','#95dbff');state.mpNotice=elapsed+.8}
   return false
  }
  state.mp-=amount;return true
 }
 function tick(dt){
  state.mp=Math.min(state.maxMp,Math.round((state.mp+dt*(feverSeconds()?8:4))*1e6)/1e6);
  if(elapsed<(state.nextManaUI||0))return;
  state.nextManaUI=elapsed+.1;
  const n=Math.floor(state.mp);
  setText($('manaValue'),n+'/'+state.maxMp);
  $('manaFill').style.width=n/state.maxMp*100+'%';
  for(const [id,cost,end,duration] of [['ultimateSkill',40,ultimateAt,ULTIMATE_COOLDOWN],['spirit',30,spiritCooldown,24],['healSkill',20,healAt,6],['mobileRush',10,rushReadyAt,RUSH_COOLDOWN]]){
   const el=$(id);if(el)mark(el,cost,end,duration)
  }
 }
 function mark(el,cost,end,duration){
  const label='MP '+cost;
  if(el.dataset.mana!==label)el.dataset.mana=label;
  el.classList.toggle('no-mana',state.mp<cost);
  const angle=Math.min(360,Math.max(0,Math.ceil(360*(end-elapsed)/duration)));
  if(el.dataset.wait!==String(angle)){el.dataset.wait=angle;el.style.setProperty('--wait',angle+'deg')}
 }
 return {points,allocate,choices,combined,initial,read,tick,spend,mark}
})();
