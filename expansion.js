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
const byStage=n=>stages.find(s=>s.id===Number(n))||null;
// The original total HP is divided into three individually displayed health bars.
const phaseCaps=max=>{const base=Math.floor(max/30)*10;let rest=max-base*3;return Array.from({length:3},()=>{let add=Math.min(10,rest);rest-=add;return base+add})};
function phaseStatus(hp,max){const caps=phaseCaps(max),left=Math.max(0,Math.min(max,hp));let remaining=max;for(let i=0;i<3;i++){const after=remaining-caps[i];if(left>after||i===2)return {phase:i+1,max:caps[i],current:Math.max(0,left-after),caps};remaining=after}}
const phaseFor=(hp,max)=>phaseStatus(hp,max).phase;
const stats=(s,accuracy=.7,cooldown=1.15)=>{if(!s||!(accuracy>0&&accuracy<=1)||!(cooldown>0))throw Error('invalid balance');let hits=Math.ceil(s.hp/10);return {hits,idealSeconds:+((hits-1)*cooldown).toFixed(1),expectedSeconds:+((hits/accuracy-1)*cooldown).toFixed(1)}};
function createBoss(id,now=0){const s=byStage(id);if(!s)throw Error('unknown stage');return {stage:id,hp:s.hp,maxHP:s.hp,phase:1,sequence:0,active:null,nextAt:now+2.5,defeated:false}}
function hit(b,source='doom'){
 if(b.defeated)return {damage:0,defeated:true};
 if(!['doom','stomp','slam','nova'].includes(source))return {damage:0,defeated:false};
 const before=b.hp,beforePhase=b.phase;b.hp=Math.max(0,b.hp-10);b.phase=phaseFor(b.hp,b.maxHP);b.defeated=b.hp===0;
 if(b.defeated)b.active=null;
 return {damage:before-b.hp,defeated:b.defeated,phase:b.phase,phaseChanged:beforePhase!==b.phase};
}
function step(b,now,position=.5){
 if(b.defeated)return [];
 const s=byStage(b.stage);
 if(b.active&&now>=b.active.at){const active=b.active;b.active=null;b.nextAt=now+Math.max(.9,s.interval-(b.phase-1)*.2);return [{type:'cast',...active}]}
 if(!b.active&&now>=b.nextAt){
  const count=b.phase===1?3:b.phase===2?Math.min(4,s.attacks.length):s.attacks.length;
  const a=s.attacks[b.sequence++%count];
  const p=Math.max(.08,Math.min(.92,Number.isFinite(position)?position:.5));
  const element=a.elements?a.elements[Math.floor((b.sequence-1)/count)%a.elements.length]:undefined;
  b.active={attack:a,target:p,element,at:now+a.warning};return [{type:'telegraph',...b.active}];
 }
 return [];
}
const api={ready:true,stages,byStage,phaseFor,phaseStatus,phaseCaps,stats,createBoss,hit,step};
if(typeof module!=='undefined')module.exports=api;else root.DumiExpansion=api;
})(typeof window!=='undefined'?window:this);
