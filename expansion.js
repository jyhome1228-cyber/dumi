/* STAGE 6–10: draft encounter engine. Not loaded by the live game.
   Renderer contract: arena coordinates are normalized, time in seconds.
   Host must apply hit cooldown, collision, movement and save transactions.
   Activation requires final art + arena integration + playtest. */
(function(root){
'use strict';
const attack=(name,kind,damage,warning,params={})=>({name,kind,damage,warning,...params});
const stages=[
 {id:6,name:'서리의 설산',boss:'듀미엘',asset:'dumiel',hp:600,scale:2.1,density:1.70,tint:'#ccecfb',interval:3.6,motion:{speed:.155,hop:.13,step:3.8,air:.88,dash:.44,hover:0},field:{iceFriction:.88,snowEvery:18,snowDuration:5},attacks:[
 attack('얼음 화살','crown',13,1.15,{art:0,count:3,speed:.44,spread:.12}),
 attack('빙결 가시','zones',14,1.2,{art:1,zones:3,radius:.065}),
 attack('서리 충격파','groundWave',17,1.1,{art:2,speed:.44}),
 attack('눈보라','slowZone',9,1.3,{art:3,radius:.13,duration:2.4}),
 attack('빙하 폭발','burst',23,1.65,{art:4,zones:2,radius:.12})]},
 {id:7,name:'물빛 심해',boss:'듀라켄',asset:'duraken',hp:610,scale:2.2,density:1.76,tint:'#79cfea',interval:3.45,motion:{speed:.18,hop:.18,step:3.5,air:1.02,dash:.48,hover:.025},field:{gravity:.72,current:.035,bubbleEvery:15,bubbleHeal:10},attacks:[
 attack('물의 구체','crown',12,1.1,{art:0,count:4,speed:.40,spread:.15}),
 attack('심해의 촉수','columns',17,1.2,{art:1,count:3,width:.12}),
 attack('해일','groundWave',17,1.2,{art:2,speed:.40}),
 attack('소용돌이','pullZone',9,1.4,{art:3,radius:.15,duration:2.5}),
 attack('심해 분출','burst',24,1.7,{art:4,zones:2,radius:.12})]},
 {id:8,name:'불꽃의 협곡',boss:'듀레인',asset:'durein',hp:630,scale:2.4,density:1.82,tint:'#f8b398',interval:3.25,motion:{speed:.19,hop:.16,step:3.3,air:.78,dash:.66,hover:0},field:{flameEvery:9,eruptionEvery:22,warning:1.4},attacks:[
 attack('화염구','crown',16,1.15,{art:0,count:4,speed:.52,spread:.13}),
 attack('용암 낙석','rain',13,1.3,{art:1,count:5,radius:.048}),
 attack('화염 충격파','groundWave',19,1.05,{art:2,speed:.50}),
 attack('불기둥','columns',14,1.3,{art:3,count:2,width:.13,duration:2.2}),
 attack('화산 대폭발','burst',25,1.75,{art:4,zones:3,radius:.105})]},
 {id:9,name:'구름의 왕국',boss:'듀엘',asset:'duel',hp:660,scale:2.3,density:1.88,tint:'#d9ebff',interval:3.1,motion:{speed:.21,hop:.23,step:3.15,air:1.12,dash:.56,hover:.065},field:{gustEvery:12,gustDuration:3,gust:.085,cloudJump:true,airborneEnemies:true},attacks:[
 attack('초승달 칼날','crown',15,1.1,{art:0,count:4,speed:.47,spread:.13}),
 attack('바람 가르기','fan',14,1.0,{art:1,count:5,speed:.48}),
 attack('회오리바람','movingZone',13,1.3,{art:2,radius:.095,duration:3}),
 attack('깃털 폭격','rain',14,1.3,{art:3,count:6,radius:.045}),
 attack('천공의 폭풍','burst',26,1.7,{art:4,zones:3,radius:.11})]},
 {id:10,name:'별빛의 성역',boss:'더듀미',asset:'thedumi',hp:700,scale:2.8,density:1.95,tint:'#cebef3',interval:2.95,motion:{speed:.225,hop:.20,step:2.95,air:.90,dash:.60,hover:.015},field:{shiftEvery:18,choices:[6,7,8,9],maxConcurrent:1},attacks:[
 attack('별빛 탄환','crown',18,1.15,{art:0,count:5,speed:.53,spread:.12}),
 attack('무지개 폭격','rain',15,1.3,{art:1,count:6,radius:.05}),
 attack('태초의 파동','groundWave',20,1.1,{art:2,speed:.54}),
 attack('심판의 광선','sweep',18,1.55,{art:3,width:.085,speed:.34}),
 attack('창세의 폭발','burst',28,1.8,{art:4,zones:3,radius:.12})]}
];
stages.push(...[{"id":11,"name":"환각의 버섯숲","boss":"듀미코","asset":"rift11","hp":710,"scale":2.35,"density":2.0,"tint":"#a98ac7","interval":3.15,"motion":{"speed":0.21,"hop":0.19,"step":3.1,"air":0.95,"dash":0.55,"hover":0},"field":{},"attacks":[{"name":"포자 탄환","kind":"crown","damage":16.0,"warning":1.1,"count":4,"speed":0.47,"spread":0.13},{"name":"환각 구역","kind":"slowZone","damage":14.0,"warning":1.3,"radius":0.13,"duration":2.4},{"name":"버섯 파동","kind":"groundWave","damage":18.0,"warning":1.15,"speed":0.48},{"name":"포자 회오리","kind":"movingZone","damage":20.0,"warning":1.3,"radius":0.1,"duration":2.7},{"name":"환각 폭발","kind":"burst","damage":27.0,"warning":1.8,"zones":3,"radius":0.105}]},{"id":12,"name":"시간의 사막","boss":"듀크로노","asset":"rift12","hp":730,"scale":2.43,"density":2.06,"tint":"#d5ab66","interval":3.09,"motion":{"speed":0.218,"hop":0.2,"step":3.02,"air":0.95,"dash":0.5700000000000001,"hover":0},"field":{},"attacks":[{"name":"시간의 화살","kind":"crown","damage":16.5,"warning":1.1,"count":4,"speed":0.47,"spread":0.13},{"name":"모래 낙하","kind":"rain","damage":14.5,"warning":1.3,"count":5,"radius":0.045},{"name":"시간 정지 지대","kind":"slowZone","damage":18.5,"warning":1.15,"radius":0.13,"duration":2.4},{"name":"시계 광선","kind":"sweep","damage":20.5,"warning":1.3,"width":0.085},{"name":"시간 붕괴","kind":"burst","damage":27.5,"warning":1.8,"zones":3,"radius":0.105}]},{"id":13,"name":"거울의 미궁","boss":"듀미러","asset":"rift13","hp":750,"scale":2.5100000000000002,"density":2.12,"tint":"#a8b6d7","interval":3.03,"motion":{"speed":0.22599999999999998,"hop":0.21,"step":2.94,"air":0.95,"dash":0.5900000000000001,"hover":0},"field":{},"attacks":[{"name":"반사 탄환","kind":"crown","damage":17.0,"warning":1.1,"count":4,"speed":0.47,"spread":0.13},{"name":"거울 칼날","kind":"fan","damage":15.0,"warning":1.3,"count":5,"speed":0.45},{"name":"결정 파동","kind":"groundWave","damage":19.0,"warning":1.15,"speed":0.48},{"name":"반사 광선","kind":"sweep","damage":21.0,"warning":1.3,"width":0.085},{"name":"거울 붕괴","kind":"burst","damage":28.0,"warning":1.8,"zones":3,"radius":0.105}]},{"id":14,"name":"무중력의 균열","boss":"듀비온","asset":"rift14","hp":770,"scale":2.59,"density":2.18,"tint":"#7497d2","interval":2.9699999999999998,"motion":{"speed":0.23399999999999999,"hop":0.22,"step":2.8600000000000003,"air":0.95,"dash":0.6100000000000001,"hover":0.05},"field":{},"attacks":[{"name":"중력 탄환","kind":"crown","damage":17.5,"warning":1.1,"count":4,"speed":0.47,"spread":0.13},{"name":"공간 낙석","kind":"rain","damage":15.5,"warning":1.3,"count":5,"radius":0.045},{"name":"중력장","kind":"pullZone","damage":19.5,"warning":1.15,"radius":0.15,"duration":2.5},{"name":"공간 돌진","kind":"dash","damage":21.5,"warning":1.3},{"name":"균열 폭발","kind":"burst","damage":28.5,"warning":1.8,"zones":3,"radius":0.105}]},{"id":15,"name":"태초의 어둠","boss":"듀카오스","asset":"rift15","hp":800,"scale":2.67,"density":2.24,"tint":"#9272c7","interval":2.91,"motion":{"speed":0.242,"hop":0.23,"step":2.7800000000000002,"air":0.95,"dash":0.63,"hover":0},"field":{},"attacks":[{"name":"암흑 탄환","kind":"crown","damage":18.0,"warning":1.1,"count":4,"speed":0.47,"spread":0.13},{"name":"그림자 기둥","kind":"columns","damage":16.0,"warning":1.3,"count":3,"width":0.12},{"name":"태초의 파동","kind":"groundWave","damage":20.0,"warning":1.15,"speed":0.48},{"name":"심연 광선","kind":"sweep","damage":22.0,"warning":1.3,"width":0.085},{"name":"혼돈 폭발","kind":"burst","damage":29.0,"warning":1.8,"zones":3,"radius":0.105}]}]);
stages.push(...[{"id":16,"name":"영원의 불꽃","boss":"듀피닉스","asset":"duphoenix","hp":840,"scale":2.35,"density":2.4,"tint":"#f0a06b","interval":2.65,"motion":{"speed":0.22,"hop":0.24,"step":2.75,"air":1.04,"dash":0.62,"hover":0.045},"field":{},"attacks":[{"name":"화염구","kind":"crown","damage":19,"warning":1.1,"count":5,"speed":0.53,"spread":0.13,"art":2},{"name":"화염 폭발","kind":"burst","damage":24,"warning":1.3,"zones":3,"radius":0.1,"art":0},{"name":"불꽃의 재생","kind":"regen","damage":0,"warning":1.3,"heal":45,"art":1},{"name":"화염 깃털","kind":"rain","damage":18,"warning":1.25,"count":5,"radius":0.05,"art":2},{"name":"불멸의 폭발","kind":"burst","damage":30,"warning":1.6,"zones":4,"radius":0.1,"art":0}]},{"id":17,"name":"대지의 신전","boss":"듀타이탄","asset":"dutitan","hp":880,"scale":2.65,"density":2.45,"tint":"#c0af74","interval":2.85,"motion":{"speed":0.16,"hop":0.11,"step":3.12,"air":0.8,"dash":0.48,"hover":0},"field":{},"attacks":[{"name":"대지의 지진","kind":"groundWave","damage":22,"warning":1.2,"speed":0.48,"art":0},{"name":"암석 충격파","kind":"columns","damage":22,"warning":1.3,"count":3,"width":0.11,"art":2},{"name":"절대 방어","kind":"guard","damage":0,"warning":1.1,"duration":3,"art":1},{"name":"지각 붕괴","kind":"zones","damage":25,"warning":1.3,"zones":3,"radius":0.1,"art":0},{"name":"대지의 분노","kind":"burst","damage":30,"warning":1.65,"zones":4,"radius":0.11,"art":2}]},{"id":18,"name":"폭풍의 황야","boss":"듀펜리르","asset":"dufenrir","hp":920,"scale":2.35,"density":2.5,"tint":"#9ab2ac","interval":2.55,"motion":{"speed":0.26,"hop":0.19,"step":2.45,"air":0.86,"dash":0.86,"hover":0},"field":{},"attacks":[{"name":"폭풍 연속 돌진","kind":"multiDash","damage":22,"warning":1.2,"art":0},{"name":"추적 바람칼","kind":"dash","damage":22,"warning":1.15,"art":1},{"name":"폭풍의 포효","kind":"slowZone","damage":18,"warning":1.3,"radius":0.15,"duration":2.5,"art":2},{"name":"폭풍의 발톱","kind":"fan","damage":19,"warning":1.1,"count":5,"speed":0.53,"art":1},{"name":"야수의 폭주","kind":"multiDash","damage":28,"warning":1.35,"art":0}]},{"id":19,"name":"천공의 제단","boss":"듀그리폰","asset":"dugriffon","hp":960,"scale":2.35,"density":2.55,"tint":"#a8c8df","interval":2.45,"motion":{"speed":0.25,"hop":0.28,"step":2.65,"air":1.12,"dash":0.72,"hover":0.075},"field":{},"attacks":[{"name":"황금 회오리","kind":"movingZone","damage":20,"warning":1.3,"radius":0.12,"duration":3,"art":0},{"name":"천공의 급강하","kind":"dive","damage":25,"warning":1.2,"art":1},{"name":"깃털 폭격","kind":"rain","damage":20,"warning":1.3,"count":6,"radius":0.05,"art":1},{"name":"천공의 회오리","kind":"pullZone","damage":20,"warning":1.4,"radius":0.14,"duration":2.7,"art":0},{"name":"신성한 심판","kind":"burst","damage":31,"warning":1.7,"zones":4,"radius":0.115,"art":2}]},{"id":20,"name":"뇌명의 성전","boss":"듀라이오","asset":"duraio","hp":1000,"scale":2.35,"density":2.6,"tint":"#d5c488","interval":2.35,"motion":{"speed":0.28,"hop":0.22,"step":2.4,"air":0.84,"dash":0.82,"hover":0.01},"field":{},"attacks":[{"name":"연쇄 번개","kind":"chain","damage":23,"warning":1.25,"zones":3,"width":0.09,"shock":2,"art":0},{"name":"감전 폭발","kind":"zones","damage":20,"warning":1.2,"zones":2,"radius":0.1,"shock":2.5,"art":1},{"name":"뇌전 순간이동","kind":"teleport","damage":24,"warning":1.35,"radius":0.12,"shock":1.5,"art":2},{"name":"뇌광 탄환","kind":"crown","damage":22,"warning":1.1,"count":5,"speed":0.58,"spread":0.12,"shock":1.2,"art":0},{"name":"뇌명의 심판","kind":"chain","damage":32,"warning":1.65,"zones":4,"width":0.1,"shock":2.5,"art":1}]}]);
// The fifth attack is a rare ultimate; its base damage remains available to the UI.
for(const s of stages)s.attacks.at(-1).ultimate=true;
const byStage=n=>stages.find(s=>s.id===Number(n))||null;
// The original total HP is divided into three individually displayed health bars.
const phaseCaps=max=>{const base=Math.floor(max/30)*10;let rest=max-base*3;return Array.from({length:3},()=>{let add=Math.min(10,rest);rest-=add;return base+add})};
function phaseStatus(hp,max){const caps=phaseCaps(max),left=Math.max(0,Math.min(max,hp));let remaining=max;for(let i=0;i<3;i++){const after=remaining-caps[i];if(left>after||i===2)return {phase:i+1,max:caps[i],current:Math.max(0,left-after),caps};remaining=after}}
const phaseFor=(hp,max)=>phaseStatus(hp,max).phase;
const stats=(s,accuracy=.7,cooldown=1.15)=>{if(!s||!(accuracy>0&&accuracy<=1)||!(cooldown>0))throw Error('invalid balance');let hits=Math.ceil(s.hp/10);return {hits,idealSeconds:+((hits-1)*cooldown).toFixed(1),expectedSeconds:+((hits/accuracy-1)*cooldown).toFixed(1)}};
function createBoss(id,now=0,random=Math.random){const s=byStage(id);if(!s)throw Error('unknown stage');return {stage:id,hp:s.hp,maxHP:s.hp,phase:1,sequence:0,active:null,nextAt:now+2.5,nextUltimateAt:now+24+random()*10,defeated:false}}
function hit(b,source='doom'){
 if(b.defeated)return {damage:0,defeated:true};
 if(!['doom','stomp','slam','nova'].includes(source))return {damage:0,defeated:false};
 const before=b.hp,beforePhase=b.phase;b.hp=Math.max(0,b.hp-10);b.phase=phaseFor(b.hp,b.maxHP);b.defeated=b.hp===0;
 if(b.defeated)b.active=null;
 return {damage:before-b.hp,defeated:b.defeated,phase:b.phase,phaseChanged:beforePhase!==b.phase};
}
function step(b,now,position=.5,random=Math.random){
 if(b.defeated)return [];
 const s=byStage(b.stage);
 if(b.active&&now>=b.active.at){
  const active=b.active;
  b.active=null;
  // Keep Hero recovery decreasing across the stage 11 and 17 transitions.
  const interval=b.hero&&s.id>10?Math.min(s.interval,2.95-(s.id-10)*.05):s.interval;
  // Halve the cast cycle without cutting the warning players use to dodge.
  const rest=Math.max(b.hero?1.08:1.15,(interval-(b.phase-1)*.2)*(b.tempo||1));
  b.nextAt=now+Math.max(.24,(rest-active.attack.warning)/2);
  return [{type:'cast',...active}];
 }
 if(!b.active&&now>=b.nextAt){
  const count=b.phase===1&&!b.hero?3:Math.min(4,s.attacks.length-1);
  const ultimate=now>=b.nextUltimateAt,base=ultimate?s.attacks.at(-1):s.attacks[b.sequence++%count];
  const a=ultimate?{...base,damage:base.damage*2,warning:Math.max(2.1,base.warning),ultimate:true}:base;
  if(ultimate){
   const reduction=b.hero?Math.min(11,Math.max(0,s.id-9))*.5:0;
   b.nextUltimateAt=now+a.warning+(28+random()*10-reduction)*(b.tempo||1)/2;
  }
  const p=Math.max(.08,Math.min(.92,Number.isFinite(position)?position:.5));
  const element=a.elements?a.elements[Math.floor((b.sequence-1)/count)%a.elements.length]:undefined;
  b.active={attack:a,target:p,element,at:now+a.warning};return [{type:'telegraph',...b.active}];
 }
 return [];
}
const api={ready:true,stages,byStage,phaseFor,phaseStatus,phaseCaps,stats,createBoss,hit,step};
if(typeof module!=='undefined')module.exports=api;else root.DumiExpansion=api;
})(typeof window!=='undefined'?window:this);
