// Desert of Time · sprite bounds and body/foot anchors in original atlas pixels.
// All poses face left. The battle renderer mirrors them with the actor.
(function(root,factory){
 const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;
 else root.DumiDesertMotion=api;
})(typeof window==='object'?window:globalThis,function(){
'use strict';
const ids=[2,3,4,5,8];
const base=typeof document!=='undefined'?new URL('assets/desert-motion/',document.currentScript.src):null;
const frames = {
 "2": {
  "idle": [52,14,332,390,177,387],
  "move": [482,14,364,387,200,384],
  "attack": [950,6,315,391,184,388],
  "hit": [1397,7,316,389,177,386],
  "celebrate": [13,446,387,370,207,367],
  "down": [443,535,412,305,220,302],
  "skill": [914,484,371,361,197,358],
  "special": [1356,479,405,345,193,342]
 },
 "3": {
  "idle": [84,16,285,400,141,397],
  "move": [454,77,411,308,186,305],
  "attack": [888,75,432,334,266,331],
  "hit": [1388,15,327,401,148,398],
  "celebrate": [59,444,327,427,160,424],
  "down": [449,676,417,175,211,172],
  "skill": [931,456,375,413,154,410],
  "special": [1345,577,391,274,224,271]
 },
 "4": {
  "idle": [30,41,380,348,199,345],
  "move": [447,72,429,317,232,314],
  "attack": [909,58,405,328,209,325],
  "hit": [1359,35,384,352,205,349],
  "celebrate": [44,473,355,363,178,360],
  "down": [453,665,421,168,212,165],
  "skill": [911,463,380,380,177,377],
  "special": [1338,537,406,299,232,296]
 },
 "5": {
  "idle": [61,41,360,364,130,361],
  "move": [458,69,413,326,166,323],
  "attack": [919,43,377,333,181,330],
  "hit": [1369,66,340,326,159,323],
  "celebrate": [52,473,361,363,128,360],
  "down": [437,612,439,215,174,212],
  "skill": [907,514,390,314,160,311],
  "special": [1334,473,427,353,170,350]
 },
 "8": {
  "idle": [28,27,398,378,196,375],
  "move": [477,27,396,372,193,369],
  "attack": [902,30,427,375,203,372],
  "hit": [1359,42,392,363,196,360],
  "celebrate": [7,472,423,373,204,370],
  "down": [463,523,406,309,196,306],
  "skill": [907,471,398,370,190,367],
  "special": [1335,468,430,375,227,372]
 }
};
const names=Object.keys(frames[2]);
const top=Object.fromEntries(ids.map(id=>[id,Math.max(...Object.values(frames[id]).map(f=>f[5]))]));
// Read the live markers. In particular, the three clock strikes can overlap in time.
function cue(e,t,hazards,p){
 if(e.i===8 && !e.skill && e.slam>t){
  return hazards.some(o=>o.e===e && o.number && t>=o.at && t<o.end)?'strike':null;
 }
 if(e.i!==3 && e.i!==4)return null;
 const bolt=hazards.find(o=>o.e===e && o.kind==='bolt' && t>=o.at && t-o.at<.37);
 if(bolt)return t-bolt.at<.21?'fire':'release';
 if(e.next>t && e.next-t<.31 && Math.abs(p.x-e.x)<265 && Math.abs(p.y-e.y)<100)return 'prepare';
 return null;
}
function pose(e,t,defeated=false,signal=null,reduced=false){
 if(e.hp<=0)return 'down';
 if(defeated)return 'celebrate';
 if(e.hit>t)return 'hit';
 const contact=t>=e.contactFX && t-e.contactFX<.17;
 const walking=!reduced && e.moving>.12, travel=e.travel||0;
 if(e.i===2){
  // On this map the scarab only travels during its rush. Plant a foot before lowering the horns.
  if(!reduced && e.wind-t>.33)return 'move';
  if(e.rush>t)return e.wind>t?'skill':'special';
  if(contact || (e.rush>0 && t-e.rush<.16))return 'attack';
  if(!reduced && e.rush>0 && t-e.rush<.34)return 'move';
  return walking && travel%34<17?'move':'idle';
 }
 if(e.i===3 || e.i===4){
  if(signal==='fire')return 'attack';
  if(signal==='release')return 'special';
  if(signal==='prepare')return 'skill';
  if(contact)return e.i===4?'special':'attack';
  const stride=e.i===3?36:42;
  return walking && travel%stride<stride*.48?'move':'idle';
 }
 if(e.i===5){
  if(e.slam>t)return e.skill && e.slam-t<.60?'special':'skill';
  if(e.impact>t)return e.skill?'special':'attack';
  if(contact)return 'attack';
  return walking && travel%68<35?'move':'idle';
 }
 if(e.i===8){
  if(e.slam>t){
   if(e.skill)return e.slam-t<.62?'special':'skill';
   return signal==='strike'?'attack':'skill';
  }
  if(e.impact>t)return e.skill?'special':'attack';
  if(contact)return 'attack';
  return walking && travel%80<40?'move':'idle';
 }
 return 'idle';
}
function rise(e,t,name,w){
 if(e.i===2 && name==='special')return .042*w*Math.sin(Math.PI*(e.rush-t)/.41);
 if(e.i===5 && name==='move')return .045*w*Math.sin(Math.PI*((e.travel||0)%68)/35);
 if(e.i===5 && name==='attack' && e.impact>t)return .13*w*Math.sin(Math.PI*(e.impact-t)/.32);
 return 0;
}
// Hand-drawn poses remain legible under the sand arcs and the hourglass dial.
function accent(ctx,e,t,name,w){
 if(e.i!==5 && e.i!==8)return;
 if(name!=='skill' && name!=='special' && name!=='attack')return;
 if(!(e.slam>t || e.impact>t))return;
 ctx.save();
 ctx.scale(w,w);
 if(e.i===5){
  const storm=name==='special', pop=e.impact>t;
  const phase=pop?1-(e.impact-t)/.32:1-(e.slam-t);
  ctx.globalAlpha*=pop?1-phase:Math.min(1,phase*3);
  for(let k=0;k<12;k++){
   const u=(phase*1.5+k*.39)%1, side=k%2?1:-1;
   const x=side*(storm?.44:.27)*u, y=-u*(1-u)*(storm?.64:.26)+(pop&&!storm?.13*Math.sin(Math.PI*phase):0);
   ctx.fillStyle=k%3?'#ffc452':'#fff1b9';
   ctx.beginPath();ctx.ellipse(x,y,.015,.005,-side*.42,0,2*Math.PI);ctx.fill();
  }
 }else{
  // Local coordinates follow the hourglass or the open palm, including mirrored casts.
  const palm=name==='special', strike=name==='attack';
  const q=e.slam>t?Math.min(1,1-(e.slam-t)/(e.skill?1.16:1.87)):1;
  ctx.translate(palm?-.424:strike?.012:-.052,palm?-.54:strike?-.30:-.305);
  const r=palm?.174:.116;
  ctx.globalAlpha*=e.impact>t?(e.impact-t)/.32:Math.min(1,q*5);
  ctx.lineWidth=.005;ctx.strokeStyle=palm?'#79fff1':'#ffdb77';
  ctx.beginPath();ctx.arc(0,0,r,0,2*Math.PI);ctx.stroke();
  ctx.rotate(q*2*Math.PI);
  ctx.fillStyle='#fff5cb';
  for(let j=0;j<12;j++){
   ctx.fillRect(-.004,-r,.008,j%3?.014:.027);
   ctx.rotate(Math.PI/6);
  }
  ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(0,-r*.74);ctx.stroke();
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
  // Keep the health bar steady through strides, lunges and casts.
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
