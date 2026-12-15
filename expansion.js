/* STAGE 6–10: draft encounter engine. Not loaded by the live game.
   Renderer contract: arena coordinates are normalized, time in seconds.
   Host must apply hit cooldown, collision, movement and save transactions.
   Activation requires final art + arena integration + playtest. */
(function(root){
'use strict';
const attack=(name,kind,damage,warning,params={})=>({name,kind,damage,warning,...params});
const stages=[
 {id:6,name:'서리의 설산',boss:'듀미엘',asset:'dumiel',hp:600,scale:2.1,density:1.70,tint:'#ccecfb',interval:3.6,motion:{speed:.155,hop:.13,step:3.8,air:.88,dash:.44,hover:0},field:{iceFriction:.88,snowEvery:18,snowDuration:5},attacks:[
 attack('왕관의 빙결탄','crown',13,1.15,{count:3,speed:.44,spread:.12}),
 attack('빙결창','fan',10,1.35,{count:5,speed:.38,spread:55}),
 attack('서리 폭발','zones',12,1.45,{zones:3,radius:.08}),
 attack('빙하 파동','groundWave',20,.95,{jumpable:true,speed:.48}),
 attack('빙결 장막','slowZone',8,1.5,{duration:2.2,radius:.15,slow:.65})]},
 {id:7,name:'물빛 심해',boss:'듀라켄',asset:'duraken',hp:610,scale:2.2,density:1.76,tint:'#79cfea',interval:3.45,motion:{speed:.18,hop:.18,step:3.5,air:1.02,dash:.48,hover:.025},field:{gravity:.72,current:.035,bubbleEvery:15,bubbleHeal:10},attacks:[
 attack('산호 왕관의 물방울','crown',12,1.1,{count:4,speed:.40,spread:.15}),
 attack('심해 촉수','columns',20,.95,{count:3,width:.12}),
 attack('소용돌이','pullZone',8,1.4,{radius:.2,duration:2,pull:.10}),
 attack('물빛 포탄','fan',15,.9,{count:5,speed:.35,spread:85}),
 attack('심해 해일','groundWave',15,1.5,{jumpable:true,speed:.42})]},
 {id:8,name:'불꽃의 협곡',boss:'듀레인',asset:'durein',hp:630,scale:2.4,density:1.82,tint:'#f8b398',interval:3.25,motion:{speed:.19,hop:.16,step:3.3,air:.78,dash:.66,hover:0},field:{flameEvery:9,eruptionEvery:22,warning:1.4},attacks:[
 attack('화산 뿔의 불꽃','crown',16,1.15,{count:4,speed:.52,spread:.13}),
 attack('용암 분출','columns',15,1.45,{count:3,width:.1}),
 attack('화염 낙하','rain',12,1.35,{count:6,radius:.055}),
 attack('화산 돌진','dash',25,.95,{speed:.72}),
 attack('불꽃 파동','groundWave',25,.9,{jumpable:true,speed:.55})]},
 {id:9,name:'구름의 왕국',boss:'듀엘',asset:'duel',hp:660,scale:2.3,density:1.88,tint:'#d9ebff',interval:3.1,motion:{speed:.21,hop:.23,step:3.15,air:1.12,dash:.56,hover:.065},field:{gustEvery:12,gustDuration:3,gust:.085,cloudJump:true,airborneEnemies:true},attacks:[
 attack('천공의 날개탄','crown',15,1.1,{count:5,speed:.47,spread:.13}),
 attack('천공 깃털','fan',15,.85,{count:7,speed:.42,spread:95}),
 attack('폭풍 회오리','movingZone',12,1.4,{radius:.09,speed:.17,duration:3}),
 attack('구름 강습','dive',15,1.4,{radius:.12}),
 attack('천공 번개','columns',25,.9,{count:4,width:.08})]},
 {id:10,name:'별빛의 성역',boss:'더듀미',asset:'thedumi',hp:700,scale:2.8,density:1.95,tint:'#cebef3',interval:2.95,motion:{speed:.225,hop:.20,step:2.95,air:.90,dash:.60,hover:.015},field:{shiftEvery:18,choices:[6,7,8,9],maxConcurrent:1},attacks:[
 attack('별빛 왕관의 유성','crown',18,1.15,{count:5,speed:.53,spread:.12}),
 attack('별빛 폭격','rain',15,1.4,{count:8,radius:.06}),
 attack('성역의 광선','sweep',18,1.55,{width:.085,speed:.34}),
 attack('차원 파동','groundWave',25,.9,{jumpable:true,speed:.58}),
 attack('원소의 심판','elementCycle',18,1.55,{elements:['ice','water','fire','wind'],zones:3,radius:.09}),
 attack('별자리 결계','zones',15,1.45,{zones:4,radius:.075})]}
];
const byStage=n=>stages.find(s=>s.id===Number(n))||null;
const phaseFor=(hp,max)=>hp<=max*.30?3:hp<=max*.65?2:1;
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
  const count=b.phase===1?2:b.phase===2?Math.min(3,s.attacks.length):s.attacks.length;
  const a=s.attacks[b.sequence++%count];
  const p=Math.max(.08,Math.min(.92,Number.isFinite(position)?position:.5));
  const element=a.elements?a.elements[Math.floor((b.sequence-1)/count)%a.elements.length]:undefined;
  b.active={attack:a,target:p,element,at:now+a.warning};return [{type:'telegraph',...b.active}];
 }
 return [];
}
const api={ready:true,stages,byStage,phaseFor,stats,createBoss,hit,step};
if(typeof module!=='undefined')module.exports=api;else root.DumiExpansion=api;
})(typeof window!=='undefined'?window:this);
