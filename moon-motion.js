// Moonlight Forest · sprite bounds and body/foot anchors in original atlas pixels.
// All poses face left. The battle renderer mirrors them with the actor.
(function(root,factory){
 const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;
 else root.DumiMoonMotion=api;
})(typeof window==='object'?window:globalThis,function(){
'use strict';
const ids=[2,3,4,5,8];
const base=typeof document!=='undefined'?new URL('assets/moon-motion/',document.currentScript.src):null;
const frames = {
 "2": {
  "idle": [23,17,391,377,163,372],
  "move": [506,11,326,373,126,358],
  "attack": [937,95,372,264,114,330],
  "hit": [1370,39,380,359,169,309],
  "celebrate": [34,445,370,372,156,357],
  "down": [466,560,394,220,147,217],
  "skill": [941,580,330,214,132,291],
  "special": [1339,458,419,352,135,358]
 },
 "3": {
  "idle": [42,53,378,352,164,349],
  "move": [517,3,319,413,142,410],
  "attack": [910,71,382,347,179,344],
  "hit": [1352,17,410,404,163,401],
  "celebrate": [68,459,353,383,141,380],
  "down": [465,628,402,216,170,213],
  "skill": [925,598,360,246,160,243],
  "special": [1350,487,404,331,198,328]
 },
 "4": {
  "idle": [30,23,397,380,188,377],
  "move": [465,24,406,379,202,376],
  "attack": [893,46,431,336,229,333],
  "hit": [1361,15,396,375,186,372],
  "celebrate": [41,461,382,386,186,383],
  "down": [444,556,434,267,222,264],
  "skill": [916,486,392,344,197,341],
  "special": [1380,479,344,372,172,369]
 },
 "5": {
  "idle": [16,35,414,349,197,350],
  "move": [468,25,394,345,179,368],
  "attack": [900,49,416,337,192,348],
  "hit": [1388,30,320,353,155,342],
  "celebrate": [13,475,420,329,196,341],
  "down": [448,601,433,207,195,204],
  "skill": [940,474,322,359,151,365],
  "special": [1373,485,379,335,128,333]
 },
 "8": {
  "idle": [28,37,397,352,172,349],
  "move": [471,41,400,346,176,343],
  "attack": [899,109,423,276,212,273],
  "hit": [1383,17,358,375,169,372],
  "celebrate": [46,454,370,377,171,374],
  "down": [451,627,424,194,188,191],
  "skill": [892,554,430,268,216,265],
  "special": [1377,450,369,382,174,379]
 }
};
const support = [184,186,186,184,181,180,176,172,170,163,157,152,151,163,173,180,184,186,185,182,175,167,162,167,170,172,178,182,183,185,184,184];
const names=Object.keys(frames[2]);
function pose(e,t,defeated=false,shot=false,reduced=false){
 if(e.hp<=0)return 'down';
 if(defeated)return 'celebrate';
 if(e.hit>t)return 'hit';
 const contact=t>=e.contactFX && t-e.contactFX<.16;
 if(e.i===2){
  if(shot)return shot==='release'?'attack':'special';
  if(contact)return 'attack';
  if(e.next>t && e.next-t<.17)return 'skill';
  return !reduced && Math.sin(t*15+(e.start||0))>.1?'move':'idle';
 }
 if(e.i===3){
  // Match fieldLift's 1.2 second hop. The second half is grounded.
  const phase=(t+(e.start||0)*.013)%1.2;
  if(contact)return 'attack';
  if((e.lift||0)>1){
   if(phase<.15)return 'move';
   return phase<.48?'special':'attack';
  }
  if(!reduced && phase>=1.04)return 'skill';
  return !reduced && phase>=.48 && phase<.7?'attack':'idle';
 }
 if(e.i===4){
  if(e.rush>t)return e.wind>t?'skill':'special';
  if(contact || (e.rush>0 && t-e.rush<.14))return 'attack';
 }
 if(e.i===5){
  if(e.slam>t){
   const left=e.slam-t;
   if(e.skill===1)return left>.46?'move':'special';
   return 'skill';
  }
  if(e.impact>t)return e.skill===1?'skill':'attack';
  if(contact)return 'attack';
  return !reduced && Math.sin(t*10+(e.start||0))>0?'move':'idle';
 }
 if(e.i===8){
  if(e.slam>t){
   if(e.skill===2 && e.slam-t<.42)return 'special';
   if(e.skill===1 && e.slam-t<.40)return 'celebrate';
   return 'skill';
  }
  if(e.impact>t)return e.skill===2?'special':'attack';
  if(contact)return 'attack';
 }
 return !reduced && e.moving>.12 && Math.sin((e.travel||0)*.11)>0?'move':'idle';
}
// The crescent on the curled back is slightly asymmetric. Interpolate its ground radius
// at 32 angles so it turns around its center without sinking into the floor.
function roll(ctx,w,remaining){
 const u=Math.max(0,Math.min(1,1-remaining/.41));
 const phase=u; // Moon charges use constant speed.
 const n=phase*support.length, k=Math.floor(n), f=n-k;
 const r=support[k%support.length]*(1-f)+support[(k+1)%support.length]*f;
 const scale=w/frames[4].idle[2], cell=frames[4].special;
 ctx.translate(0,-r*scale);
 ctx.rotate(-2*Math.PI*phase);
 ctx.translate(0,(cell[5]-cell[3]/2)*scale);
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
  // Keep the health bar steady through wingbeats, hops and the roll.
  const top=id===2?372:id===3?410:id===4?383:frames[id][name][5];
  return top*w/frames[id].idle[2];
 }
 function draw(ctx,id,name,w){
  if(!ready(id,name)||!Number.isFinite(w)||w<=0)return false;
  const [x,y,width,height,ax,ay]=frames[id][name],s=w/frames[id].idle[2];
  ctx.drawImage(sheets[id],x,y,width,height,-ax*s,-ay*s,width*s,height*s);
  return true;
 }
 return {images:Object.values(sheets),ready,height,draw};
}
return {ids,frames,names,create,pose,roll};
});
