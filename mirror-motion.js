// Mirror Labyrinth · sprite bounds and body/foot anchors in original atlas pixels.
// All poses face left. The battle renderer mirrors them with the actor.
(function(root,factory){
 const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;
 else root.DumiMirrorMotion=api;
})(typeof window==='object'?window:globalThis,function(){
'use strict';
const ids=[2,3,4,5,8];
const base=typeof document!=='undefined'?new URL('assets/mirror-motion/',document.currentScript.src):null;
const frames = {
 "2": {
  "idle": [85,17,310,393,108,391],
  "move": [468,42,386,379,143,374],
  "attack": [918,105,388,262,131,359],
  "hit": [1401,44,338,357,144,319],
  "celebrate": [32,467,373,373,178,367],
  "down": [485,565,347,271,134,268],
  "skill": [922,459,324,397,145,440],
  "special": [1345,480,401,341,155,346]
 },
 "3": {
  "idle": [42,43,364,344,126,341],
  "move": [475,74,379,314,136,311],
  "attack": [909,29,388,332,150,329],
  "hit": [1399,46,349,345,123,342],
  "celebrate": [41,488,361,345,125,342],
  "down": [462,591,401,235,152,232],
  "skill": [906,477,379,347,143,344],
  "special": [1328,532,434,234,158,231]
 },
 "4": {
  "idle": [45,22,358,369,157,366],
  "move": [468,31,374,358,164,355],
  "attack": [887,45,419,332,203,329],
  "hit": [1426,36,333,357,143,354],
  "celebrate": [52,467,360,372,155,369],
  "down": [468,523,364,313,176,310],
  "skill": [936,476,336,363,128,360],
  "special": [1346,479,405,355,188,352]
 },
 "5": {
  "idle": [31,51,373,348,148,345],
  "move": [454,81,409,305,175,302],
  "attack": [900,31,414,370,190,367],
  "hit": [1377,46,367,356,158,353],
  "celebrate": [12,479,421,365,188,362],
  "down": [454,616,422,206,171,203],
  "skill": [911,511,393,310,158,307],
  "special": [1337,465,424,352,177,349]
 },
 "8": {
  "idle": [27,36,393,346,177,343],
  "move": [455,35,408,354,194,351],
  "attack": [893,70,420,312,198,309],
  "hit": [1362,20,376,358,190,355],
  "celebrate": [23,447,395,367,183,364],
  "down": [435,576,446,237,189,234],
  "skill": [919,504,374,305,174,302],
  "special": [1328,459,430,362,192,359]
 }
};
const names=Object.keys(frames[2]);
const top=Object.fromEntries(ids.map(id=>[id,Math.max(...Object.values(frames[id]).map(f=>f[5]))]));
const beats=['idle','special','move','special'];
function cue(e,t,hazards,p){
 if(e.i===2 || e.i===4){
  if(hazards.some(o=>o.e===e && o.kind==='bolt' && o.at<=t && t<o.end && t-o.at<.24))return 'fire';
  if(e.i===2 && e.next>t && e.next-t<.28 && Math.abs(p.x-e.x)<265 && Math.abs(p.y-e.y)<100)return 'focus';
 }
 // A single cast can continue after the boss windup has ended.
 if(e.i===8){
  let state=null;
  for(const o of hazards){
   if(o.e!==e || o.end<=t)continue;
   if(o.kind==='sanctuary')return o.at-t>.77?'focus':'collapse';
   if(o.kind!=='beam')continue;
   if(t>=o.at && t-o.at<.17)return 'strike';
   if(o.at>t)state='focus';
   else if(!state)state='strike';
  }
  return state;
 }
 return null;
}
function pose(e,t,defeated=false,signal=null,reduced=false){
 if(e.hp<=0)return 'down';
 if(defeated)return 'celebrate';
 // The first blocked hit launches the reflected bolt in the same frame.
 if(e.i===4 && signal==='fire')return 'special';
 if(e.hit>t)return 'hit';
 const contact=t>=e.contactFX && t-e.contactFX<.17;
 const walking=!reduced && e.moving>.12, travel=e.travel||0;
 if(e.i===2){
  if(signal==='fire'||contact)return 'attack';
  if(signal==='focus')return 'skill';
  return reduced?'idle':beats[Math.floor(t*8+Math.abs(e.start||0))%4];
 }
 if(e.i===3){
  if(e.wind>t)return 'skill';
  if(e.rush>t)return e.rush-t>.31?'attack':'special';
  if(e.rush>0 && t-e.rush<.12)return 'skill';
  if(contact)return 'attack';
  return walking && travel%30<15?'move':'idle';
 }
 if(e.i===4){
  if(e.guard>t)return 'skill';
  if(contact)return 'attack';
  return walking && travel%48<24?'move':'idle';
 }
 if(e.i===5){
  if(e.slam>t)return e.slam-t>.69?'skill':'special';
  if(e.impact>t || contact)return 'attack';
  return walking && travel%70<35?'move':'idle';
 }
 if(e.i===8){
  if(signal==='collapse')return 'special';
  if(signal==='strike')return 'attack';
  if(signal==='focus' || e.slam>t)return 'skill';
  if(e.impact>t)return e.turn%2===0?'special':'attack';
  if(contact)return 'attack';
  return walking && travel%88<44?'move':'idle';
 }
 return 'idle';
}
function rise(e,t,name,w){
 if(e.i===3 && e.rush>t && e.wind<=t && (name==='attack'||name==='special'))
  return .105*w*Math.sin(Math.PI*(e.rush-t)/.41);
 if(e.i===5 && name==='move')return .05*w*Math.sin(Math.PI*((e.travel||0)%70)/35);
 if(e.i===5 && name==='special')return .15*w*Math.sin(Math.PI*(e.slam-t)/.69);
 return 0;
}
function accent(ctx,e,t,name,w){
 if(name!=='special' && name!=='skill' && name!=='attack')return;
 let x,y,r;
 // A pulsing rhombus of light around each gem, kept below the eyes.
 if(e.i===4 && name!=='attack'){
  const block=name==='skill';
  x=block?-.18:-.38;y=block?-.30:-.31;r=block?.10:.14;
 }else if(e.i===8){
  x=name==='special'?-.05:name==='skill'?-.07:-.04;
  y=name==='special'?-.47:name==='skill'?-.265:-.23;r=.091;
 }else return;
 ctx.save();ctx.translate(x*w,y*w);ctx.scale(w,w);
 const s=r*(1+.09*Math.sin(t*12));
 ctx.beginPath();ctx.moveTo(0,-s);ctx.lineTo(s*.79,0);ctx.lineTo(0,s);ctx.lineTo(-s*.79,0);ctx.closePath();
 ctx.fillStyle='#a5faff38';ctx.fill();ctx.strokeStyle='#d6ffffdb';ctx.lineWidth=.008;ctx.stroke();
 const u=(t*2)%1;
 ctx.clip();ctx.fillStyle='#ffffffb5';ctx.rotate(.45);ctx.fillRect(-s,s*(2.4*u-1.2),s*2,.018);
 ctx.restore();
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
  // Keep the health bar steady through wingbeats, lunges and casts.
  return top[id]*w/frames[id].idle[2];
 }
 function draw(ctx,id,name,w){
  if(!ready(id,name)||!Number.isFinite(w)||w<=0)return false;
  const [x,y,width,height,ax,ay]=frames[id][name],s=w/frames[id].idle[2];
  ctx.drawImage(sheets[id],x,y,width,height,-ax*s,-ay*s,width*s,height*s);
  return true;
 }
 return {images:Object.values(sheets),ready,height,draw};
}
return {ids,frames,names,create,pose,cue,rise,accent};
});
