/* STAGE 6–10: draft encounter engine. Not loaded by the live game.
   Renderer contract: arena coordinates are normalized, time in seconds.
   Host must apply hit cooldown, collision, movement and save transactions.
   Activation requires final art + arena integration + playtest. */
(function(root){
'use strict';
const attack=(name,kind,damage,warning,params={})=>({name,kind,damage,warning,...params});
const stages=[
 {id:6,name:'서리의 설산',boss:'듀미엘',asset:'dumiel',hp:600,scale:2.1,density:1.70,tint:'#ccecfb',interval:2.8,field:{iceFriction:.88,snowEvery:18,snowDuration:5},attacks:[
 attack('빙결창','fan',15,1.0,{count:5,speed:.38,spread:55}),
 attack('서리 폭발','zones',20,1.1,{zones:3,radius:.08}),
 attack('빙하 파동','groundWave',20,.95,{jumpable:true,speed:.48}),
 attack('빙결 장막','slowZone',10,1.15,{duration:2.2,radius:.15,slow:.65})]},
 {id:7,name:'물빛 심해',boss:'듀라켄',asset:'duraken',hp:650,scale:2.2,density:1.76,tint:'#79cfea',interval:2.65,field:{gravity:.72,current:.035,bubbleEvery:15,bubbleHeal:10},attacks:[
 attack('심해 촉수','columns',20,.95,{count:3,width:.12}),
 attack('소용돌이','pullZone',10,1.05,{radius:.2,duration:2,pull:.10}),
 attack('물빛 포탄','fan',15,.9,{count:5,speed:.35,spread:85}),
 attack('심해 해일','groundWave',25,1.15,{jumpable:true,speed:.42})]},
 {id:8,name:'불꽃의 협곡',boss:'듀레인',asset:'durein',hp:700,scale:2.4,density:1.82,tint:'#f8b398',interval:2.5,field:{flameEvery:9,eruptionEvery:22,warning:1.4},attacks:[
 attack('용암 분출','columns',25,1.1,{count:3,width:.1}),
 attack('화염 낙하','rain',20,1.0,{count:6,radius:.055}),
 attack('화산 돌진','dash',25,.95,{speed:.72}),
 attack('불꽃 파동','groundWave',25,.9,{jumpable:true,speed:.55})]},
 {id:9,name:'구름의 왕국',boss:'듀엘',asset:'duel',hp:750,scale:2.3,density:1.88,tint:'#d9ebff',interval:2.4,field:{gustEvery:12,gustDuration:3,gust:.085,cloudJump:true,airborneEnemies:true},attacks:[
 attack('천공 깃털','fan',15,.85,{count:7,speed:.42,spread:95}),
 attack('폭풍 회오리','movingZone',20,1.05,{radius:.09,speed:.17,duration:3}),
 attack('구름 강습','dive',25,1.05,{radius:.12}),
 attack('천공 번개','columns',25,.9,{count:4,width:.08})]},
 {id:10,name:'별빛의 성역',boss:'더듀미',asset:'thedumi',hp:850,scale:2.8,density:1.95,tint:'#cebef3',interval:2.25,field:{shiftEvery:18,choices:[6,7,8,9],maxConcurrent:1},attacks:[
 attack('별빛 폭격','rain',25,1.05,{count:8,radius:.06}),
 attack('성역의 광선','sweep',30,1.2,{width:.085,speed:.34}),
 attack('차원 파동','groundWave',25,.9,{jumpable:true,speed:.58}),
 attack('원소의 심판','elementCycle',30,1.2,{elements:['ice','water','fire','wind'],zones:3,radius:.09}),
 attack('별자리 결계','zones',25,1.1,{zones:4,radius:.075})]}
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
const api={ready:false,stages,byStage,phaseFor,stats,createBoss,hit,step};
if(typeof module!=='undefined')module.exports=api;else root.DumiExpansion=api;
})(typeof window!=='undefined'?window:this);
