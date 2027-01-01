// Eternal Fire · sprite bounds and body/hover anchors in original atlas pixels.
// All poses face left. The battle renderer mirrors them with the actor.
(function(root,factory){
 const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;
 else root.DumiFireMotion=api;
})(typeof window==='object'?window:globalThis,function(){
'use strict';
const ids=[2,3,4,5,8];
const base=typeof document!=='undefined'?new URL('assets/fire-motion/',document.currentScript.src):null;
const frames = {
 "2": {
  "idle": [86,23,325,402,148,398],
  "move": [480,32,387,366,169,390],
  "attack": [928,47,391,353,174,386],
  "hit": [1405,33,304,350,157,373],
  "celebrate": [35,455,382,404,191,365],
  "down": [502,480,326,371,144,371],
  "skill": [966,482,296,341,135,348],
  "special": [1356,442,398,423,214,362]
 },
 "3": {
  "idle": [70,34,307,370,146,365],
  "move": [466,41,392,361,178,368],
  "attack": [916,27,397,367,176,369],
  "hit": [1352,38,403,344,197,328],
  "celebrate": [17,476,413,356,194,345],
  "down": [447,556,433,240,177,235],
  "skill": [932,469,352,355,156,376],
  "special": [1365,536,396,233,179,292]
 },
 "4": {
  "idle": [55,34,358,367,154,364],
  "move": [467,61,395,333,180,330],
  "attack": [905,30,402,317,185,313],
  "hit": [1379,28,340,380,178,377],
  "celebrate": [70,477,328,355,149,351],
  "down": [451,590,419,234,181,230],
  "skill": [919,503,380,330,174,327],
  "special": [1355,461,393,370,171,365]
 },
 "5": {
  "idle": [52,44,355,335,164,331],
  "move": [465,44,389,339,179,336],
  "attack": [899,62,404,314,186,311],
  "hit": [1356,29,393,352,192,349],
  "celebrate": [44,480,372,353,170,350],
  "down": [452,592,422,228,182,225],
  "skill": [931,462,355,374,164,371],
  "special": [1332,553,416,229,197,231]
 },
 "8": {
  "idle": [30,16,399,399,185,394],
  "move": [468,74,396,333,177,380],
  "attack": [913,37,394,371,190,368],
  "hit": [1344,83,415,323,184,307],
  "celebrate": [40,453,378,419,179,371],
  "down": [454,569,421,229,178,225],
  "skill": [910,488,379,345,175,365],
  "special": [1339,462,422,410,192,369]
 }
};
const names=Object.keys(frames[2]);
const top=Object.fromEntries(ids.map(id=>[id,Math.max(...Object.values(frames[id]).map(f=>f[5]))]));
// Cast timings come from the same counters and projectiles used by the battle.
function cue(e,t,hazards,p){
 if(e.i===2){
  if(hazards.some(o=>o.e===e&&o.kind==='bolt'&&o.at<=t&&t-o.at<.22))return 'bolt';
  if(e.next>t&&e.next-t<.32&&Math.abs(e.x-p.x)<265&&Math.abs(e.y-p.y)<100)return 'gather';
 }
 if(e.i===3&&Math.abs(p.y-e.y)<48&&!(p.hit>t)){
  const d=Math.abs(p.x-e.x);
  if(d<53)return 'dive';
  if(d<89)return 'lift';
 }
 if(e.i===8&&e.skill===0&&hazards.some(o=>o.e===e&&o.kind==='beam'&&t>=o.at&&t<o.end))return 'pillar';
 return null;
}
function pose(e,t,defeated=false,signal=null,reduced=false){
 if(e.hp<=0)return 'down';
 if(defeated)return 'celebrate';
 if(e.i===8&&t-e.rebornAt<.78&&t>=e.rebornAt){
  if(reduced)return 'special';
  return t-e.rebornAt<.16?'down':t-e.rebornAt<.29?'skill':'special';
 }
 if(e.hit>t)return 'hit';
 const contact=t>=e.contactFX&&t-e.contactFX<.2;
 const moving=!reduced&&e.moving>.12,travel=e.travel||0;
 const left=e.slam-t;
 switch(e.i){
  case 2:
   if(signal==='bolt')return 'attack';
   if(signal==='gather')return 'skill';
   if(contact)return 'special';
   return reduced||Math.sin(t*12+(e.start||0))<0?'idle':'move';
  case 3:
   if(contact)return 'attack';
   if(signal==='lift')return 'skill';
   if(signal==='dive')return 'special';
   if(reduced)return 'idle';
   return Math.sin(t*(moving?13:8)+(e.start||0))>0?'move':'idle';
  case 4:
   if(e.wind>t)return 'skill';
   if(e.rush>t)return e.rush-t>.295?'special':'attack';
   if(e.rush>0&&t-e.rush<.115)return 'skill';
   if(contact)return 'attack';
   return moving&&travel%52<25?'move':'idle';
  case 5:
   if(left>0){
    if(e.skill===1)return left>.38?'attack':'special';
    return left>.78?'move':'skill';
   }
   if(e.impact>t||contact)return 'attack';
   return moving&&travel%90<47?'move':'idle';
  case 8:
   if(t-e.healedAt<.43&&t>=e.healedAt)return 'special';
   if(signal==='pillar')return 'attack';
   if(left>0){
    if(e.skill===2)return e.regen>0?'skill':'move';
    if(e.skill===1&&left<.46)return 'special';
    return left>.7?'move':'skill';
   }
   if(e.impact>t)return e.skill===2?'move':'attack';
   if(contact)return 'attack';
   return reduced||Math.sin(t*6+(e.start||0))<0?'idle':'move';
 }
 return 'idle';
}
function rise(e,t,name,w){
 if(e.i===4&&e.rush>t&&e.wind<=t&&(name==='special'||name==='attack'))
  return w*.135*Math.sin(Math.PI*(e.rush-t)/.41);
 if(e.i===5&&name==='special')return w*.053*Math.sin(Math.PI*(e.slam-t)/.38);
 if(e.i===8){
  if(name==='down')return -(e.lift||0);
  if(name==='special'&&t-e.rebornAt<.78)return w*.098*Math.sin(Math.PI*(t-e.rebornAt-.29)/.49);
  if(name==='skill'&&e.regen>0)return w*.04*Math.sin(Math.PI*(e.slam-t)/.92);
 }
 return 0;
}
// Keep the distant eye luminous on the narrowest three-quarter profiles.
// Positions are bound to the illustrated face in each crop, including the fall.
const farEye={attack:[81,115,.39],hit:[195,48,.68],down:[89,140,-.56],celebrate:[137,102,.33],special:[173,90,.12]};
function eye(ctx,name,x,y,s){
 const f=farEye[name];if(!f)return;
 ctx.save();ctx.beginPath();ctx.ellipse(x+f[0]*s,y+f[1]*s,3.55*s,7.25*s,f[2],0,Math.PI*2);
 ctx.fillStyle='#fffefa';ctx.fill();ctx.restore();
}
function accent(ctx,e,t,name,w){
 if(name!=='skill'&&name!=='special')return;
 if(e.i===3||e.i===4)return;
 ctx.save();ctx.scale(w/frames[e.i].idle[2],w/frames[e.i].idle[2]);
 const open=name==='special';
 if(e.i===8){
  // Inward sparks during regeneration, outward feathers for the release.
  ctx.translate(-3,-189);
  for(let j=0;j<12;j++){
   const a=j*Math.PI/6+t*(open?.56:-.55);
   const u=(j*.38197+t*(open?1.86:1.27))%1;
   const radius=open?174+u*70:221-u*65;
   const x=Math.cos(a)*radius,y=Math.sin(a)*radius*.85;
   if(x<30&&x>-126&&y<-18&&y>-137)continue;
   ctx.save();ctx.translate(x,y);ctx.rotate(a);
   ctx.globalAlpha*=Math.sin(u*Math.PI);
   ctx.fillStyle=j%2?'#fffcd2':'#ffc444';
   ctx.beginPath();ctx.moveTo(-11,0);ctx.quadraticCurveTo(3,-6,13,0);ctx.quadraticCurveTo(-1,4,-11,0);ctx.fill();
   ctx.restore();
  }
 }else if(e.i===5){
  if(!open)for(const [x,y] of [[-132,-254],[-52,-227]]){
   ctx.beginPath();ctx.arc(x,y,29+4*Math.sin(12*t),0,Math.PI*2);
   ctx.lineWidth=3;ctx.strokeStyle='#ffde87cb';ctx.stroke();
  }
 }else if(!open){
  ctx.translate(-59,-181);ctx.rotate(t*2.8);
  ctx.fillStyle='#fff9bc';
  for(let j=0;j<4;j++){
   ctx.rotate(Math.PI*.5);ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(-6,10);ctx.lineTo(0,38);ctx.lineTo(6,10);ctx.closePath();ctx.fill();
  }
 }
 ctx.restore();
}
// Fire curls inside each active damage column. Warning marks remain engine-owned.
function pillars(ctx,hazards,t,reduced,fx,cam,w){
 for(const o of hazards){
  if(o.kind!=='beam'||o.e.hp<=0||t<o.at||t>=o.end||o.x+o.r<cam||o.x-o.r>cam+w)continue;
  column(ctx,o,t-o.at,reduced,fx);
 }
}
function column(ctx,o,age,reduced,fx){
 const {x,r,h,e}=o,y=o.floorY??o.y??584;
 const u=reduced?.48:Math.min(1,age/(o.end-o.at));
 ctx.save();ctx.translate(x,y);ctx.scale(r,h);
 ctx.globalAlpha*=reduced?.75:Math.min(1,.7+4*u,1.28-u);

 const g=ctx.createLinearGradient(-1,0,1,0);
 for(const [n,c] of [[0,'#ff6e2108'],[.22,'#ff420084'],[.5,'#ffcd5cdd'],[.78,'#ff420084'],[1,'#ff6e2108']])g.addColorStop(n,c);
 ctx.fillStyle=g;ctx.fillRect(-1,-1,2,1);
 for(const d of [-1,1,0]){
  const a=d*.53,w=d?.35:.51,tip=d?-.54-.16*Math.sin(6*u+d):-.99;
  const bend=.15*Math.sin(11*u+d);
  const flame=ctx.createLinearGradient(0,0,0,tip);
  flame.addColorStop(0,'#fffbde');flame.addColorStop(.48,d?'#ff9421':'#ffe854');
  flame.addColorStop(1,d?'#ff352d':'#ff8526');
  ctx.fillStyle=flame;ctx.beginPath();ctx.moveTo(a-w,0);
  ctx.bezierCurveTo(a-w-.1,tip*.32,a+w+bend,tip*.61,a+bend,tip);
  ctx.bezierCurveTo(a+w+bend,tip*.81,a+w-.21,tip*.36,a+w,0);
  ctx.closePath();ctx.fill();
 }
 ctx.fillStyle='#fffbdc';
 for(let j=0;j<7;j++){
  const v=(u+j*.31)%1,px=(j%2?-1:1)*(.49+.13*(j%4));
  ctx.beginPath();ctx.moveTo(px,-v);ctx.lineTo(px-.065,.062-v);ctx.lineTo(px+.05,.047-v);ctx.fill();
 }
 ctx.restore();
 if(fx?.ready())fx.stamp(ctx,fx.resolve(e.i,o.kind,e.skill),x,y,r*1.97,r*1.97,.92,0,true);
}
function create(){
 const sheets=Object.fromEntries(ids.map((id,index)=>{
  const im=new Image();
  im.decoding='async';
  im.src=new URL('motion-'+(index+1)+'.webp',base).href;
  return [id,im];
 }));
 function ready(id,name){
  const f=frames[id]?.[name], im=sheets[id];
  return !!(f && im?.naturalWidth>=f[0]+f[2] && im.naturalHeight>=f[1]+f[3]);
 }
 function height(id,name,w){
  if(!ready(id,name))return null;
  // Keep the health bar steady through wingbeats, charges and casts.
  return top[id]*w/frames[id].idle[2];
 }
 function draw(ctx,id,name,w){
  if(!ready(id,name)||!Number.isFinite(w)||w<=0)return false;
  const [x,y,width,height,ax,ay]=frames[id][name],s=w/frames[id].idle[2];
  ctx.drawImage(sheets[id],x,y,width,height,-ax*s,-ay*s,width*s,height*s);
  if(id===8)eye(ctx,name,-ax*s,-ay*s,s);
  return true;
 }
 return {images:Object.values(sheets),ready,height,draw};
}
return {ids,frames,names,create,pose,cue,rise,accent,pillars};
});
