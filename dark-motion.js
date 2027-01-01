// Primordial Darkness · sprite bounds and body/hover anchors in original atlas pixels.
// All poses face left. The battle renderer mirrors them with the actor.
(function(root,factory){
 const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;
 else root.DumiDarkMotion=api;
})(typeof window==='object'?window:globalThis,function(){
'use strict';
const ids=[2,3,4,5,8];
const base=typeof document!=='undefined'?new URL('assets/dark-motion/',document.currentScript.src):null;
const frames = {
 "2": {
  "idle": [32,48,422,327,205,327],
  "move": [491,77,355,335,172,283],
  "attack": [911,121,393,236,151,274],
  "hit": [1339,48,392,360,182,306],
  "celebrate": [25,504,408,299,191,279],
  "down": [475,569,388,212,177,209],
  "skill": [914,496,314,318,158,289],
  "special": [1272,531,493,235,244,251]
 },
 "3": {
  "idle": [45,85,371,302,149,298],
  "move": [474,79,389,302,157,298],
  "attack": [903,40,412,310,184,307],
  "hit": [1360,102,397,284,164,282],
  "celebrate": [62,499,357,326,140,323],
  "down": [453,618,422,204,179,201],
  "skill": [916,526,363,291,164,288],
  "special": [1336,556,422,248,164,245]
 },
 "4": {
  "idle": [31,72,392,303,174,300],
  "move": [475,72,397,304,167,301],
  "attack": [903,127,414,236,194,233],
  "hit": [1390,44,355,348,172,345],
  "celebrate": [79,461,324,396,151,393],
  "down": [461,576,408,225,176,222],
  "skill": [901,521,406,286,188,283],
  "special": [1341,531,416,261,177,258]
 },
 "5": {
  "idle": [30,21,396,395,191,392],
  "move": [449,35,425,360,179,374],
  "attack": [917,37,373,380,181,377],
  "hit": [1346,41,401,362,208,369],
  "celebrate": [24,465,394,399,183,396],
  "down": [487,525,351,331,161,328],
  "skill": [913,463,377,407,182,404],
  "special": [1364,458,374,413,186,396]
 },
 "8": {
  "idle": [28,46,387,363,192,360],
  "move": [459,45,393,371,194,368],
  "attack": [884,70,452,338,225,335],
  "hit": [1365,43,392,368,198,365],
  "celebrate": [7,479,427,367,210,364],
  "down": [465,583,400,263,185,260],
  "skill": [899,456,416,394,207,391],
  "special": [1336,452,429,396,211,393]
 }
};
const names=Object.keys(frames[2]);
const top=Object.fromEntries(ids.map(id=>[id,Math.max(...Object.values(frames[id]).map(f=>f[5]))]));
const wings=['idle','special','move','special'];
// One timeline for the painted attacks and their damage markers.
function cue(e,t,hazards,p){
 if(e.i===2){
  if(hazards.some(o=>o.e===e&&o.kind==='bolt'&&o.at<=t&&t-o.at<.21))return 'fire';
  if(e.next>t && e.next-t<.31 && Math.abs(p.x-e.x)<265 && Math.abs(p.y-e.y)<100)return 'gather';
 }
 if(e.i===3 && Math.abs(p.y-e.y)<40 && Math.abs(p.x-e.x)<41 && !(p.hit>t))return 'stalk';
 if(e.i===5 || e.i===8){
  let pending=false;
  for(const o of hazards){
   if(o.e!==e || o.end<=t)continue;
   if(o.kind==='sanctuary')return o.at-t>.99?'gather':o.at>t?'eclipse':'strike';
   if(o.kind!=='beam' && o.kind!=='wave')continue;
   if(t>=o.at && t-o.at<(e.skill===1?.145:.28))return 'strike';
   if(o.at>t)pending=true;
  }
  if(pending)return 'gather';
 }
 return null;
}
function pose(e,t,defeated=false,signal=null,reduced=false){
 if(e.hp<=0)return 'down';
 if(defeated)return 'celebrate';
 if(e.hit>t)return 'hit';
 const contact=t>=e.contactFX&&t-e.contactFX<.19;
 const moving=!reduced&&e.moving>.12,travel=e.travel||0;
 switch(e.i){
  case 2:
   if(signal==='fire'||contact)return 'attack';
   if(signal==='gather')return 'skill';
   return reduced?'idle':wings[Math.floor(t*9+Math.abs(e.start||0))%4];
  case 3:
   if(contact)return 'attack';
   if(signal==='stalk')return 'skill';
   if(!moving)return 'idle';
   if(e.moving>.30 && travel%33>=23)return 'special';
   return travel%33<11?'idle':'move';
  case 4:
   if(e.wind>t)return 'skill';
   if(e.rush>t)return e.rush-t>.30?'attack':'special';
   if(contact || (e.rush>0&&t-e.rush<.11))return 'attack';
   return moving&&travel%48<24?'move':'idle';
  case 5:
   if(signal==='strike')return 'attack';
   if(signal==='gather'||e.slam>t)return e.skill===1?'special':'skill';
   if(e.impact>t||contact)return 'attack';
   return moving&&travel%94<51?'move':'idle';
  case 8:
   if(signal==='strike')return 'attack';
   if(signal==='eclipse')return 'special';
   if(signal==='gather'||e.slam>t){
    if(e.skill===1 && e.slam-t>.48)return 'move';
    return 'skill';
   }
   if(e.impact>t||contact)return 'attack';
   return moving&&travel%102<52?'move':'idle';
 }
 return 'idle';
}
function flip(e,t,name){
 if(e.i!==5 || name!=='special' || e.skill!==1)return false;
 const elapsed=t-(e.slam||e.impact-.32);
 return elapsed>=.14&&elapsed<.38;
}
function rise(e,t,name,w){
 if(e.i===3 && name==='special')return w*.079*Math.sin(Math.PI*((e.travel||0)%33-23)/10);
 if(e.i===3 && name==='attack')return w*.19*Math.sin(Math.PI*(t-e.contactFX)/.19);
 if(e.i===4 && e.rush>t && e.wind<=t && (name==='special'||name==='attack'))
  return .082*w*Math.sin(Math.PI*(e.rush-t)/.41);
 if(e.i===5){
  if(e.slam>t && (name==='skill'||name==='special'))return w*.087*Math.sin(Math.PI*(e.slam-t)/1.08);
  if(e.impact>t && name==='attack' && !e.skill)return -(e.lift||0)*Math.pow((e.impact-t)/.32,2);
 }
 return 0;
}
function accent(ctx,e,t,name,w){
 if(name!=='skill' && name!=='special')return;
 if(e.i!==8 && e.i!==5)return;
 ctx.save();ctx.scale(w/frames[e.i].idle[2],w/frames[e.i].idle[2]);
 if(e.i===8){
  // Ring segments stay on the eclipse, above the eyes even during the wind-up.
  const nova=name==='special',radius=nova?89:50;
  ctx.translate(1,nova?-284:-319);
  ctx.rotate(t*(nova?-3.1:1.8));
  for(let i=0;i<3;i++){
   ctx.rotate(2*Math.PI/3);ctx.beginPath();ctx.arc(0,0,radius-2,0,1.12);
   ctx.lineWidth=3;ctx.strokeStyle='#ffe8cce6';ctx.stroke();
   const r=radius*(1-((t*1.7+i/3)%1)*.82);
   ctx.beginPath();ctx.arc(r,0,3,0,2*Math.PI);ctx.fillStyle='#ffadc7';ctx.fill();
  }
 }else{
  // Light gathers on the raised knuckles only.
  const points=name==='skill'?[[-124,-309],[128,-305]]:[[-119,-328]];
  for(const [x,y] of points){
   ctx.beginPath();ctx.arc(x,y,37+12*Math.sin(t*9),0,Math.PI*2);
   ctx.lineWidth=2.3;ctx.strokeStyle='#ff9ec495';ctx.stroke();
  }
 }
 ctx.restore();
}
// Replace the repeated tile inside active beams only. Keep the engine's radius,
// exact duration, floor marker and damage checks for each individual column.
function column(ctx,o,age,reduced,fx){
 const {x,r,h,e}=o,y=o.floorY??o.y??584;
 const fall=e.i===5,ray=!fall&&e.skill===1;
 const u=reduced?.52:Math.min(1,age/(o.end-o.at));
 const hot=ray?'#ff4888':fall?'#ea83ff':'#b181ff';
 const rim=ray?'#ffacc0':fall?'#ecb8ff':'#ccb5ff';
 const deep=ray?'#861444':fall?'#682587':'#48248b';
 ctx.save();ctx.translate(x,y);ctx.scale(r,h);
 ctx.globalAlpha*=reduced?.8:Math.min(1,.72+5*u,1.25-u);
 if(Math.abs(e.x-x)<r*1.6)ctx.globalAlpha*=.57;
 const g=ctx.createLinearGradient(-1,0,1,0);
 for(const [n,c] of [[0,hot+'08'],[.18,hot+'4a'],[.41,hot+'c4'],[.5,'#fff5ff'],[.59,hot+'c4'],[.82,hot+'4a'],[1,hot+'08']])g.addColorStop(n,c);
 ctx.fillStyle=g;ctx.fillRect(-1,-1,2,1);
 function triangle(ax,ay,bx,by,cx,cy,color){
  ctx.fillStyle=color;ctx.beginPath();ctx.moveTo(ax,ay);ctx.lineTo(bx,by);ctx.lineTo(cx,cy);ctx.closePath();ctx.fill();
 }
 if(!ray&&!fall){
  // Faceted shadow spires growing from the floor.
  for(const d of [-1,1,0]){
   const cx=d*.52,hw=d?.34:.46,tip=-(d?.51:.98)*(.71+.29*Math.sin(Math.min(1,u*2)*Math.PI/2));
   triangle(cx-hw,0,cx+.19*d,tip,cx+hw,0,rim);
   triangle(cx-hw+.05,0,cx+.19*d,tip+.04,cx+.08,0,deep);
   triangle(cx+.08,0,cx+.19*d,tip+.04,cx+hw-.04,0,hot);
   triangle(cx-hw+.05,0,cx+.05,tip*.46,cx+.08,0,'#281851d1');
   triangle(cx+.19*d,tip,cx-.01,tip*.42,cx+.055,tip*.52,'#faf2ff');
  }
 }else{
  // Red ribbons fall in sequence. The mid-boss instead drops a violet shard.
  const s=fall?.045:.095+.07*Math.sin(u*Math.PI);
  ctx.fillStyle='#fff5f8';ctx.fillRect(-s,-1,2*s,1);
  for(let j=0;j<7;j++){
   const v=(u*1.22+j*.313)%1,px=(j%2?-1:1)*(.28+.105*(j%5));
   triangle(px,-1+v,px-.065,-1+v-.16,px+.065,-1+v-.16,rim);
  }
  if(fall){
   const p=Math.min(1,u*1.5),tip=-.75*(1-p*p);
   triangle(-.56,tip-.14,0,tip-.32,0,tip,'#7431ba');
   triangle(.56,tip-.14,0,tip-.32,0,tip,'#ffbdff');
   triangle(-.22,tip-.15,0,tip-.21,0,tip,'#fff6ff');
  }else for(const d of [-1,1]){
   ctx.fillStyle=rim;ctx.fillRect(d*.73,-1,.024,1);
   for(let j=0;j<4;j++){
    const z=(u+j*.25)%1;
    triangle(d*.74,-1+z,d*.26,-1.075+z,d*.74,-1.012+z,'#ffd8efb5');
   }
  }
 }
 ctx.restore();
 if(fx?.ready())fx.stamp(ctx,fx.resolve(e.i,o.kind,e.skill),x,y,r*1.97,r*1.97,.93,0,true);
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
  return true;
 }
 return {images:Object.values(sheets),ready,height,draw};
}
return {ids,frames,names,create,pose,cue,rise,accent,flip,column};
});
