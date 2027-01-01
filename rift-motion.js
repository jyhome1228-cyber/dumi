// Zero Gravity Rift · sprite bounds and body/hover anchors in original atlas pixels.
// All poses face left. The battle renderer mirrors them with the actor.
(function(root,factory){
 const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;
 else root.DumiRiftMotion=api;
})(typeof window==='object'?window:globalThis,function(){
'use strict';
const ids=[2,3,4,5,8];
const base=typeof document!=='undefined'?new URL('assets/rift-motion/',document.currentScript.src):null;
const frames = {
 "2": {
  "idle": [38,43,370,353,171,345],
  "move": [465,92,398,256,153,314],
  "attack": [913,56,384,328,192,326],
  "hit": [1371,39,367,352,205,343],
  "celebrate": [27,474,394,348,193,343],
  "down": [486,562,357,236,160,234],
  "skill": [947,471,311,382,142,378],
  "special": [1344,509,408,302,177,324]
 },
 "3": {
  "idle": [58,16,326,395,143,391],
  "move": [460,63,404,297,143,379],
  "attack": [910,58,382,337,191,354],
  "hit": [1368,16,376,368,221,354],
  "celebrate": [48,467,351,356,175,351],
  "down": [509,556,311,271,149,268],
  "skill": [981,492,280,338,138,333],
  "special": [1356,452,388,414,193,410]
 },
 "4": {
  "idle": [49,55,372,314,164,311],
  "move": [474,88,392,283,163,280],
  "attack": [904,99,399,247,194,249],
  "hit": [1395,46,333,340,176,335],
  "celebrate": [71,457,332,368,172,365],
  "down": [462,551,396,251,181,249],
  "skill": [907,532,390,271,170,268],
  "special": [1343,527,414,254,191,252]
 },
 "5": {
  "idle": [43,67,403,294,172,291],
  "move": [467,139,430,191,176,241],
  "attack": [948,18,373,396,158,392],
  "hit": [1376,89,298,317,168,315],
  "celebrate": [21,469,414,301,190,296],
  "down": [494,553,377,278,165,275],
  "skill": [905,492,379,348,177,345],
  "special": [1335,468,419,341,191,337]
 },
 "8": {
  "idle": [35,33,367,370,183,367],
  "move": [498,45,347,349,171,353],
  "attack": [905,32,406,373,203,368],
  "hit": [1360,33,372,352,185,348],
  "celebrate": [12,456,419,399,209,393],
  "down": [499,515,336,329,167,326],
  "skill": [919,459,376,397,188,393],
  "special": [1343,470,419,384,209,381]
 }
};
const names=Object.keys(frames[2]);
const top=Object.fromEntries(ids.map(id=>[id,Math.max(...Object.values(frames[id]).map(f=>f[5]))]));
// Read existing combat timers. Never start a second timer in the renderer.
function cue(e,t,hazards,p){
 if(e.i===2){
  // A bolt can be removed immediately on contact.
  const since=t-(e.next-2.8);
  if(hazards.some(o=>o.e===e && o.kind==='bolt' && t>=o.at && t-o.at<.22))return 'fire';
  if(since>=0 && since<.22)return 'fire';
  if(e.next>t && e.next-t<.4 && Math.abs(p.x-e.x)<265 && Math.abs(p.y-e.y)<100)
   return e.next-t>.15?'focus':'spin';
 }
 if(e.i===3 || e.i===8){
  for(const o of hazards){
   if(o.e!==e || o.end<=t)continue;
   if(o.kind==='gravity')return o.at>t?'focus':t-o.at<.45?'extend':'release';
   if(o.kind==='hole')return 'hole';
   if(o.kind==='reverse')return o.at>t?'invert':'release';
  }
 }
 return null;
}
function pose(e,t,defeated=false,signal=null,reduced=false){
 if(e.hp<=0)return 'down';
 if(defeated)return 'celebrate';
 if(e.hit>t)return 'hit';
 const contact=t>=e.contactFX && t-e.contactFX<.17;
 const moving=!reduced && e.moving>.12;
 const phase=t*3+(e.start||0);
 switch(e.i){
  case 2:
   if(signal==='fire'||contact)return 'attack';
   if(signal==='spin')return 'special';
   if(signal==='focus')return 'skill';
   return moving && Math.sin(phase)<.3?'move':'idle';
  case 3:
   if(signal==='focus')return 'skill';
   if(signal==='extend')return 'special';
   if(signal==='release'||contact)return 'attack';
   return moving && Math.cos(phase)>.05?'move':'idle';
  case 4:
   if(e.wind>t)return 'skill';
   if(e.rush>t)return e.rush-t>.28?'attack':'special';
   if(e.rush>0 && t-e.rush<.12)return 'attack';
   if(contact)return 'attack';
   return moving && (e.travel||0)%46<23?'move':'idle';
  case 5:
   if(e.slam>t)return e.slam-t>.19?'skill':'attack';
   if(e.impact>t)return 'special';
   if(contact)return 'attack';
   return moving && Math.cos(phase)<.2?'move':'idle';
  case 8:
   if(signal==='hole')return 'special';
   if(signal==='invert')return 'skill';
   if(signal==='release'||e.impact>t||contact)return 'attack';
   if(e.slam>t)return e.turn%2===0?'special':'skill';
   return moving && Math.sin(phase)<-.15?'move':'idle';
 }
 return 'idle';
}
function rise(e,t,name,w){
 if(e.i===4 && e.rush>t && e.wind<=t && (name==='attack'||name==='special'))
  return -.065*w*Math.sin(Math.PI*(e.rush-t)/.41);
 if(e.i===5 && e.slam>t && (name==='skill'||name==='attack')){
  const u=(e.slam-t)/.95;
  return .115*w*Math.sin(Math.PI*u);
 }
 if(e.i===8 && e.slam>t && name==='skill')return .064*w*Math.sin(Math.PI*(e.slam-t)/1.35);
 return 0;
}
// The orbit follows the painted belly, below the eye mask in either direction.
function accent(ctx,e,t,name,w){
 if(e.i!==8 || (name!=='skill' && name!=='special'))return;
 const hole=name==='special';
 ctx.save();
 ctx.scale(w/367,w/367);
 if(hole){
  ctx.translate(-3,-137);
  ctx.rotate(-.13);
  ctx.scale(1,.43);
  ctx.rotate(-t*4.2);
  for(let arm=0;arm<3;arm++){
   ctx.rotate(Math.PI*2/3);
   ctx.beginPath();
   ctx.arc(0,0,46+7*Math.sin(t*6),0,1.43);
   ctx.strokeStyle='#ffdcffce';ctx.lineWidth=3;ctx.stroke();
   ctx.beginPath();ctx.arc(79,0,4.5,0,Math.PI*2);ctx.fillStyle='#ffe3ff';ctx.fill();
  }
 }else{
  for(const d of [-1,1]){
   for(let j=0;j<3;j++){
    const u=(t*1.18+j/3)%1;
    const x=d*(121+47*Math.sin(u*Math.PI)),y=-44-224*u;
    ctx.globalAlpha=Math.sin(Math.PI*u);
    ctx.beginPath();ctx.moveTo(x,y+15);ctx.lineTo(x,y-10);
    ctx.lineWidth=3;ctx.strokeStyle='#b4faff';ctx.stroke();
    ctx.beginPath();ctx.arc(x,y-10,4,0,Math.PI*2);ctx.fillStyle='#fff4bf';ctx.fill();
   }
  }
 }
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
  // Keep the health bar steady through fin strokes, charges and casts.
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
