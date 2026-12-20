(function(root){
 // Apply the combat difficulty increase once, before the single-hit safety cap.
 const incomingDamage=amount=>amount*1.5;
 const types=[
 {id:'xp',name:'경험치',weight:40,label:'경험치 +10',color:'#eac85e'},
 {id:'poison',name:'독',weight:20,label:'체력 −10',color:'#8d60bf'},
 {id:'light',name:'빛',weight:14,label:'체력 +5',color:'#ffed9a'},
 {id:'forest',name:'숲의 기운',weight:12,label:'4가지 효과 · 각 25%',color:'#72ecb1'},
 {id:'berry',name:'열매',weight:14,label:'체력 +10',color:'#df614c'}];
 const names=['듀미','듀듀미','듀듀듀미','튜미'],CLEAR_LEVEL=12,MAX_HP=80,HIT_COOLDOWN=2;
 function stage(level){return level>=10?3:level>=6?2:level>=3?1:0}
 function maxHP(level,enhance=0){return [80,100,120,140][stage(level)]+5*Math.max(0,Math.min(10,Math.floor(Number(enhance)||0)))} function stateHpCap(s){return Math.max(s.abyssMode?100+(s.hpBonus||0):s.hpBonus!=null?maxHP(s.level)+s.hpBonus:maxHP(s.level,s.enhance),s.revivedHpFloor||0)} function reviveHP(s){s.revivedHpFloor=100;s.hp=100;return s.hp} function healHP(s,amount=40){const gain=Math.max(0,Math.min(amount,stateHpCap(s)-s.hp));s.hp=Math.round((s.hp+gain)*10)/10;return Math.round(gain*10)/10} function requirement(level){return level<3?65:level<6?91:level<10?117:143}
 function addXp(s,n){s.xp+=n;while(s.level<CLEAR_LEVEL&&s.xp>=requirement(s.level)){s.xp-=requirement(s.level);s.level++}if(s.level>=CLEAR_LEVEL){s.level=CLEAR_LEVEL;s.xp=0}}
 function effect(s,id,r=Math.random,protectDamage=false,damage=10,trait="",groveBattle=false){let hp=0,lvl=0,xp=0;switch(id){case'xp':xp=10;break;case'poison':hp=-10;break;case'light':hp=5;break;case'forest':switch(Math.floor(r()*4)){case 0:lvl=1;break;case 1:lvl=-1;break;case 2:hp=-20;break;default:hp=20}break;case'berry':hp=10;break;case'stomp':xp=15;break;case'enemy':hp=-20;break;case'shot':hp=-10;break;case'bossAttack':hp=-Math.max(0,damage);break;case'blast':xp=10;hp=2;break;case'poisonKill':case'skillKill':xp=10;break}
 // Shorten the growth phase without changing boss combat, challenges or free hunting.
 if(groveBattle&&!s.fieldSession&&s.mapStage>=1&&s.mapStage<=20&&s.level<(s.mapStage>=6?10:CLEAR_LEVEL)&&xp>0){
  const forest=s.mapStage<6,late=s.difficulty==='legend'?55:s.difficulty==='hero'?42:32;
  const bonus=forest?1.55:s.mapStage<=8?1.5:1.3;
  // Boost earned XP if growth runs long. No passive XP or forced transition.
  xp=Math.round(xp*(bonus+Math.max(0,Math.min(.85,((s.time||0)-(forest?26:late))*.04))))
 }
 if(trait==="yellow"&&xp>0)xp=Math.round(xp*1.1);if(trait==="pink"&&hp>0&&["berry","light","forest"].includes(id))hp+=3;if(protectDamage&&hp<0)hp=0;if(s.mapStage===0){if(hp<0)hp=Math.ceil(hp*(groveBattle?.75:.5));if(xp>0)xp*=2}if(s.difficulty==="easy"&&hp<0&&["enemy","shot","bossAttack"].includes(id))hp*=.5;if(s.difficulty==="legend"&&hp<0&&["enemy","shot","bossAttack"].includes(id))hp*=4;if(hp<0&&["enemy","shot","bossAttack"].includes(id)&&((s.defenseBonus||0)>0))hp=-Math.max(1,-hp-(s.defenseBonus||0));if(groveBattle&&hp<0&&["enemy","shot","bossAttack"].includes(id))hp*=1.5;if(hp<0&&["enemy","shot","bossAttack"].includes(id))hp=-incomingDamage(-hp*.9);
 if(groveBattle&&hp<0&&['enemy','shot','bossAttack'].includes(id)&&s.mapStage>=1&&s.mapStage<=20&&!s.fieldSession){
  const fraction={easy:.24,normal:.32,hero:.4,legend:.55}[s.difficulty]||.32;
  hp=Math.max(hp,-Math.ceil(stateHpCap(s)*fraction))
 }
 let old=s.level,oldMax=stateHpCap(s);s.hp=Math.min(oldMax,Math.max(0,s.hp+hp));s.level=Math.min(CLEAR_LEVEL,Math.max(1,s.level+lvl));if(lvl<0&&s.level<old)s.xp=Math.min(s.xp,requirement(s.level)-1);if(xp>0)addXp(s,xp);else if(s.level>=CLEAR_LEVEL)s.xp=0;let cap=stateHpCap(s);if(s.hp>0&&cap>oldMax)s.hp+=cap-oldMax;s.hp=Math.round(Math.min(cap,s.hp)*10)/10;hp=Math.round(hp*10)/10;return {hp,lvl:s.level-old,xp,label:hp?'체력 '+(hp>0?'+':'−')+Math.abs(hp):s.level!==old?'레벨 '+(s.level>old?'UP!':'DOWN!'):lvl<0?'최저 레벨 유지':xp?'경험치 +'+xp:'변화 없음'}}
 function pick(r=Math.random){let v=r()*100;for(const t of types){v-=t.weight;if(v<0)return t.id}return'berry'}
 function enemyCollision({dx,pw,ew,prevFoot,foot,enemyTop,playerTop,ground,descending}){
  if(Math.abs(dx)>(pw*.33+ew*.38))return 'none';
  if(descending&&prevFoot<=enemyTop+5&&foot>=enemyTop-2&&playerTop<enemyTop)return 'stomp';
  if(foot>enemyTop+8&&playerTop<ground-4)return 'side';
  return 'none'
 }
 const maps=[
 {name:'성장의 숲',density:.85,fire:.84,tint:'#ffffff'},
 {name:'이슬의 숲',density:1.02,fire:.91,tint:'#d5eefc'},
 {name:'황금빛 숲',density:1.20,fire:.98,tint:'#fbe6b5'},
 {name:'노을의 숲',density:1.43,fire:1.06,tint:'#f5d4d7'},
 {name:'달빛의 숲',density:1.65,fire:1.15,tint:'#d6d0f2'}];
 maps.push({name:'서리의 설산',density:1.70,fire:1.19,tint:'#ccecfb'},{name:'물빛 심해',density:1.76,fire:1.23,tint:'#79cfea'},{name:'불꽃의 협곡',density:1.82,fire:1.27,tint:'#f8b398'},{name:'구름의 왕국',density:1.88,fire:1.31,tint:'#d9ebff'},{name:'별빛의 성역',density:1.95,fire:1.35,tint:'#cebef3'});maps.push({"name": "환각의 버섯숲", "density": 2.0, "fire": 1.38, "tint": "#a98ac7"},{"name": "시간의 사막", "density": 2.06, "fire": 1.42, "tint": "#d5ab66"},{"name": "거울의 미궁", "density": 2.12, "fire": 1.46, "tint": "#a8b6d7"},{"name": "무중력의 균열", "density": 2.18, "fire": 1.5, "tint": "#7497d2"},{"name": "태초의 어둠", "density": 2.24, "fire": 1.54, "tint": "#9272c7"});maps.push(...[{"name":"영원의 불꽃","density":2.4,"fire":1.58,"tint":"#f0a06b"},{"name":"대지의 신전","density":2.45,"fire":1.6,"tint":"#c0af74"},{"name":"폭풍의 황야","density":2.5,"fire":1.64,"tint":"#9ab2ac"},{"name":"천공의 제단","density":2.55,"fire":1.68,"tint":"#a8c8df"},{"name":"뇌명의 성전","density":2.6,"fire":1.72,"tint":"#d5c488"}]);const easyMap={name:'초보자의 숲',density:.40,fire:.50,tint:'#eef8d2'};const mapConfig=n=>n===0?easyMap:maps[Math.max(0,Math.min(19,(Number(n)||1)-1))]||maps[0];
 const WORLD=5.6,HOUSE=5.15; function canClear(level,x,journey){return journey&&level>=CLEAR_LEVEL&&Math.abs(x-HOUSE)<=.18} function patrolDirection(x,d,min,max){return x>=max&&d>0?-1:x<=min&&d<0?1:d} function enemyLimit(level,journey,mapStage=1){return Math.ceil((journey?36:level>=3?24:15)*mapConfig(mapStage).density)} function enemyDelay(level,journey,elapsed,r=Math.random,mapStage=1){return (journey?1.2+r()*.85:(Math.max(2.4,7.4-elapsed*.032)+r()*1.6)/(level>=3?2:1))/3/mapConfig(mapStage).density} const api={incomingDamage,actorScale:.56,maps,mapConfig,maxHP,stateHpCap,reviveHP,healHP,enemyLimit,enemyDelay,MAX_HP,HIT_COOLDOWN,patrolDirection,WORLD,HOUSE,canClear,types,names,stage,requirement,addXp,effect,pick,enemyCollision,CLEAR_LEVEL};if(typeof module!=='undefined')module.exports=api;else root.DumiRules=api;
})(typeof window!=='undefined'?window:this)
