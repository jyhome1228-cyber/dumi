// Sunset Forest · sprite bounds and body/foot anchors in original atlas pixels.
// All poses face left. The battle renderer mirrors them with the actor.
(function(root,factory){
 const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;
 else root.DumiSunsetMotion=api;
})(typeof window==='object'?window:globalThis,function(){
'use strict';
const ids=[2,3,4,5,8];
const base=typeof document!=='undefined'?new URL('assets/sunset-motion/',document.currentScript.src):null;
const frames = {
 "2": {
  "idle": [49,52,359,325,160,320],
  "move": [551,30,261,378,99,330],
  "attack": [929,85,363,282,106,304],
  "hit": [1372,53,343,353,135,283],
  "celebrate": [58,478,345,355,150,337],
  "down": [446,613,412,183,164,180],
  "skill": [927,553,335,249,117,247],
  "special": [1328,504,409,295,104,305]
 },
 "3": {
  "idle": [38,59,378,315,172,312],
  "move": [486,64,368,311,177,308],
  "attack": [894,35,409,353,194,350],
  "hit": [1356,43,379,335,173,332],
  "celebrate": [92,490,302,331,129,328],
  "down": [448,635,421,174,194,171],
  "skill": [925,514,354,294,160,291],
  "special": [1339,521,418,240,178,237]
 },
 "4": {
  "idle": [42,67,380,315,190,312],
  "move": [469,66,394,320,198,317],
  "attack": [896,81,425,309,218,306],
  "hit": [1383,51,371,342,180,339],
  "celebrate": [50,470,362,344,186,341],
  "down": [444,566,440,249,222,246],
  "skill": [933,541,345,270,172,267],
  "special": [1392,499,316,323,158,320]
 },
 "5": {
  "idle": [51,31,366,364,165,361],
  "move": [473,32,389,369,188,366],
  "attack": [895,82,410,310,207,307],
  "hit": [1357,51,402,344,177,341],
  "celebrate": [47,468,372,376,158,373],
  "down": [432,570,432,273,192,270],
  "skill": [896,479,400,366,189,363],
  "special": [1356,462,386,340,181,337]
 },
 "8": {
  "idle": [30,65,408,309,173,306],
  "move": [474,50,405,331,183,328],
  "attack": [893,94,426,279,235,276],
  "hit": [1366,78,372,296,170,293],
  "celebrate": [26,460,403,372,195,369],
  "down": [447,593,426,208,201,205],
  "skill": [904,534,399,284,179,281],
  "special": [1348,464,407,383,149,380]
 }
};
const support = [159,161,163,162,161,159,157,154,156,160,160,157,155,158,157,159,159,156,156,156,151,151,155,157,156,150,149,150,152,155,157,157];
const names=Object.keys(frames[2]);
function pose(e,t,defeated=false,shot=false,reduced=false){
 if(e.hp<=0)return 'down';
 if(defeated)return 'celebrate';
 if(e.hit>t)return 'hit';
 const contact=t>=e.contactFX && t-e.contactFX<.16;
 if(e.i===2){
  if(shot)return shot==='release'?'attack':'special';
  if(contact)return 'attack';
  if(e.next>t && e.next-t<.15)return 'skill';
  return !reduced && Math.sin(t*16+(e.start||0))>.12?'move':'idle';
 }
 if(e.i===3 && e.leap>t){
  const left=e.leap-t;
  return left>.52?'skill':left>.10?'special':'attack';
 }
 if(e.i===3 && t>=e.leap && t-e.leap<.14 && e.leap>0)return 'attack';
 if(e.i===4 && e.rush>t)return e.wind>t?'skill':'special';
 if(e.i===4 && e.rush>0 && t>=e.rush && t-e.rush<.13)return 'attack';
 if(e.i>=5){
  const dive=e.i===5?e.skill===1:e.skill===2;
  if(e.slam>t){
   const left=e.slam-t;
   if(dive){
    if(e.i===5)return left>.80?'skill':'special';
    return left>.73?'skill':left>.44?'move':'special';
   }
   return 'skill';
  }
  if(e.impact>t){
   if(dive)return 'skill'; // landing
   return e.i===8 && e.skill===1?'move':'attack';
  }
 }
 if(contact)return 'attack';
 if(reduced || !(e.moving>.12 || e.walk>.20))return 'idle';
 return Math.sin(e.stride||0)>0?'move':'idle';
}

// The rolled shell is slightly asymmetric. Interpolate its ground radius
// at 32 angles so it turns around its center without sinking into the floor.
function roll(ctx,w,remaining){
 const u=Math.max(0,Math.min(1,1-remaining/.41));
 const phase=(1-Math.cos(Math.PI*u))*.5;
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
  return ready(id,name)?frames[id][name][5]*w/frames[id].idle[2]:null;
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
