// Mushroom Forest · sprite bounds and body/foot anchors in original atlas pixels.
// All poses face left. The battle renderer mirrors them with the actor.
(function(root,factory){
 const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;
 else root.DumiMushroomMotion=api;
})(typeof window==='object'?window:globalThis,function(){
'use strict';
const ids=[2,3,4,5,8];
const base=typeof document!=='undefined'?new URL('assets/mushroom-motion/',document.currentScript.src):null;
const frames = {
 "2": {
  "idle": [25,58,408,290,204,288],
  "move": [460,119,415,236,201,217],
  "attack": [931,118,383,243,149,222],
  "hit": [1356,60,391,297,185,257],
  "celebrate": [53,478,351,321,165,293],
  "down": [490,566,350,224,170,221],
  "skill": [933,530,335,254,165,236],
  "special": [1388,506,328,338,153,245]
 },
 "3": {
  "idle": [28,52,390,350,195,347],
  "move": [462,31,409,351,186,348],
  "attack": [901,55,410,345,215,342],
  "hit": [1368,37,385,362,197,359],
  "celebrate": [38,475,367,361,181,358],
  "down": [453,560,422,269,210,266],
  "skill": [915,463,382,374,188,371],
  "special": [1343,523,393,313,196,310]
 },
 "4": {
  "idle": [40,63,383,329,205,326],
  "move": [471,84,396,302,209,299],
  "attack": [940,16,361,390,190,387],
  "hit": [1389,42,352,355,191,352],
  "celebrate": [59,458,339,391,186,388],
  "down": [444,547,427,273,228,270],
  "skill": [903,538,404,285,213,282],
  "special": [1327,529,447,291,212,288]
 },
 "5": {
  "idle": [17,26,414,379,217,376],
  "move": [448,38,430,361,242,358],
  "attack": [888,25,434,392,251,375],
  "hit": [1346,29,418,377,214,374],
  "celebrate": [39,456,390,391,206,388],
  "down": [448,478,429,358,235,355],
  "skill": [924,469,396,378,205,375],
  "special": [1377,468,375,380,178,377]
 },
 "8": {
  "idle": [29,28,390,373,195,370],
  "move": [490,17,363,382,180,379],
  "attack": [900,22,397,377,199,374],
  "hit": [1363,39,355,348,194,345],
  "celebrate": [44,451,360,405,178,402],
  "down": [447,576,411,277,210,274],
  "skill": [897,492,396,362,198,359],
  "special": [1355,451,389,374,195,371]
 }
};
const names=Object.keys(frames[2]);
const flap=['idle','move','special','move'];
const top=Object.fromEntries(ids.map(id=>[id,Math.max(...Object.values(frames[id]).map(f=>f[5]))]));
function pose(e,t,defeated=false,shot=false,reduced=false){
 if(e.hp<=0)return 'down';
 if(defeated)return 'celebrate';
 if(e.hit>t)return 'hit';
 const contact=t>=e.contactFX && t-e.contactFX<.16;
 const walking=!reduced && e.moving>.12, travel=e.travel||0;
 if(e.i===2 || e.i===3){
  if(shot==='fire' || contact)return 'attack';
  if(shot==='release')return e.i===2?'move':'special';
  if(e.next>t && e.next-t<(e.i===2?.23:.33))return 'skill';
  if(e.i===2)return reduced?'idle':flap[Math.floor(t*9+(e.start||0))%4];
  if(!walking)return 'idle';
  const step=travel%50;
  return step<10?'special':step<35?'move':'idle';
 }
 if(e.i===4){
  if(e.rush>t)return e.wind>t?'skill':'special';
  if(contact || (e.rush>0 && t-e.rush<.16))return 'attack';
 }
 if(e.i===5){
  // Guard starts immediately and outlasts the cast by 640 ms.
  if(e.guard>t)return 'special';
  if(e.slam>t)return 'skill';
  if(e.impact>t || contact)return 'attack';
  return walking && travel%58<29?'move':'idle';
 }
 if(e.i===8){
  if(e.slam>t){
   if(!e.skill && e.slam-t<.56)return 'special';
   return 'skill';
  }
  if(e.impact>t)return e.skill?'attack':'special';
  if(contact)return 'attack';
 }
 return walking && Math.sin(travel*(e.i===4?.17:.105))>0?'move':'idle';
}
// Small offsets inside the sprite only. Combat anchors and projectile paths stay fixed.
function rise(e,t,name,w){
 if(e.i===2 && name==='special')return Math.max(0,.23*w-(e.lift||0));
 if(e.i===3 && name==='move')return .075*w*Math.sin(Math.PI*((e.travel||0)%50-10)/25);
 if(e.i===8 && name==='special'){
  const elapsed=e.slam>t?.56-(e.slam-t):.88-(e.impact-t);
  return .078*w*Math.sin(Math.PI*elapsed/.88);
 }
 return 0;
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
  // Keep the health bar steady through wingbeats, strides and casts.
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
return {ids,frames,names,create,pose,rise};
});
