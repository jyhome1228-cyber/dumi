// Mist Strait · sprite bounds and body/hover anchors in original atlas pixels.
// All poses face left. The battle renderer mirrors them with the actor.
(function(root,factory){
 const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;
 else root.DumiMistMotion=api;
})(typeof window==='object'?window:globalThis,function(){
'use strict';
const ids=[2,3,4,5,8];
const base=typeof document!=='undefined'?new URL('assets/mist-motion/',document.currentScript.src):null;
const frames = {
 "2": {
  "idle": [57,17,335,392,166,390],
  "move": [468,34,367,365,154,365],
  "attack": [900,53,412,323,218,328],
  "hit": [1358,26,387,386,200,381],
  "celebrate": [21,454,412,414,203,407],
  "down": [469,560,397,283,187,280],
  "skill": [932,467,321,369,159,366],
  "special": [1323,459,444,400,220,396]
 },
 "3": {
  "idle": [93,9,297,426,133,423],
  "move": [517,5,301,415,137,414],
  "attack": [928,76,376,293,168,293],
  "hit": [1416,14,295,408,124,405],
  "celebrate": [91,451,316,425,138,423],
  "down": [479,564,380,256,174,253],
  "skill": [973,465,291,373,133,371],
  "special": [1329,473,421,351,172,349]
 },
 "4": {
  "idle": [52,24,342,356,161,358],
  "move": [467,36,395,371,160,377],
  "attack": [906,115,405,202,145,265],
  "hit": [1373,9,348,394,163,392],
  "celebrate": [49,453,351,424,159,406],
  "down": [452,550,413,249,204,247],
  "skill": [941,496,328,311,160,316],
  "special": [1338,453,413,409,192,383]
 },
 "5": {
  "idle": [26,68,414,303,181,300],
  "move": [475,63,378,322,168,319],
  "attack": [887,114,421,264,189,261],
  "hit": [1346,78,400,294,171,290],
  "celebrate": [49,509,380,296,169,293],
  "down": [437,631,436,174,201,171],
  "skill": [917,495,391,330,163,327],
  "special": [1343,462,403,375,164,372]
 },
 "8": {
  "idle": [39,36,382,362,139,359],
  "move": [462,47,408,329,170,330],
  "attack": [901,49,406,345,182,342],
  "hit": [1358,29,390,367,151,364],
  "celebrate": [37,472,390,368,149,365],
  "down": [449,543,427,288,177,285],
  "skill": [904,461,407,390,166,387],
  "special": [1343,481,409,359,176,356]
 }
};
const names=Object.keys(frames[2]);
const top=Object.fromEntries(ids.map(id=>[id,Math.max(...Object.values(frames[id]).map(f=>f[5]))]));
// Read combat state only. Keep charge, release and recovery on the game clock.
function cue(e,t,hazards,p){
 if(e.i<=3&&p&&Math.abs(p.x-e.x)<64&&Math.abs(p.y-e.y)<52&&(!p.hit||p.hit-t<.2))return 'ready';
 if(e.i===5&&e.skill===0&&!(e.slam>t)&&hazards.some(o=>o.e===e&&o.kind==='drop'&&o.end>t))return 'pearls';
 if(e.i===8&&!(e.slam>t)){
  if(e.skill===1&&hazards.some(o=>o.e===e&&o.kind==='jet'&&o.at+.25>t))return 'strike';
  if(e.skill===2&&hazards.some(o=>o.e===e&&o.kind==='eddy'&&o.end>t))return 'swirl';
 }
 return null;
}
function pose(e,t,defeated=false,signal=null,reduced=false){
 if(e.hp<=0)return 'down';
 if(defeated)return 'celebrate';
 if(e.hit>t)return 'hit';
 const moving=!reduced&&e.moving>.12,travel=e.travel||0;
 const age=t-e.contactFX,contact=age>=0&&age<.18,left=e.slam-t;
 switch(e.i){
  case 2:
  case 3:
   if(contact)return 'attack';
   if(age>=.18&&age<.44)return 'special';
   if(signal==='ready')return 'skill';
   if(e.i===2)return !reduced&&e.lift>13?'move':'idle';
   return moving&&travel%34<17?'move':'idle';
  case 4:
   if(e.wind>t)return 'skill';
   if(e.rush>t||contact)return 'attack';
   if(e.rush>0&&t-e.rush<.30)return 'special';
   return moving&&travel%58<29?'move':'idle';
  case 5:
   if(left>0){
    if(e.skill===1)return left>.71?'celebrate':left>.4?'move':'special';
    return left>.73?'idle':'skill';
   }
   if(e.impact>t||signal==='pearls'||contact)return 'attack';
   return moving&&travel%68<32?'move':'idle';
  case 8:
   if(left>0){
    if(e.skill===0)return left>.52?'idle':'celebrate';
    if(e.skill===1)return left>.68?'celebrate':'skill';
    return left>.49?'idle':'special';
   }
   if(signal==='swirl')return 'special';
   if(e.impact>t||signal==='strike'||contact)return 'attack';
   return moving&&travel%79<40?'move':'idle';
 }
 return 'idle';
}
function flip(e,t){
 return e.i===5&&e.skill===1&&e.slam>t&&(e.to-e.origin)*e.dir<0;
}
// Smoothly fit the apex of the seal's dive without changing the hit position.
function diveWidth(e,w,room){
 if(e.i!==5||e.skill!==1||!e.slam||!(e.lift>0))return w;
 const peak=Math.max(.32*w,Math.min(w,(room-187)/.97));
 const u=Math.max(0,Math.min(1,(e.lift-18)/157));
 return w-(w-peak)*u;
}
function spacing(e,p,w){
 if(e.i>=5||Math.abs(e.y-p.y)>82)return 0;
 const d=(p.x-e.x)*e.dir;
 if(d<0||d>98)return 0;
 return -e.dir*Math.min(w*(e.i===4?.33:.26),37)*Math.min(1,d/27,(98-d)/66);
}
function rise(e,t,name,w){
 if(e.i===4&&name==='attack'&&e.rush>t)return 4*Math.sin(Math.PI*Math.min(1,(e.rush-t)/.41));
 if(e.i===3&&name==='move')return w*.072*Math.max(0,Math.sin(Math.PI*((e.travel||0)%34)/17));
 if(e.i===8&&name==='move')return w*.038*Math.max(0,Math.sin(Math.PI*((e.travel||0)%79)/40));
 return 0;
}
function glint(c,x,y,r){
 c.fillStyle='#fffce6';c.beginPath();c.moveTo(x,y-r);
 for(let j=1;j<8;j++){
  const a=j*Math.PI/4,l=j%2?r*.22:r;
  c.lineTo(x+l*Math.sin(a),y-l*Math.cos(a));
 }
 c.closePath();c.fill();
}
function bubble(c,x,y,r){
 c.beginPath();c.arc(x,y,r,0,Math.PI*2);
 c.strokeStyle='#9cefffcb';c.lineWidth=r*.15;c.stroke();
 c.fillStyle='#74ebff44';c.fill();
 c.beginPath();c.arc(x-r*.27,y-r*.39,r*.22,0,Math.PI*2);
 c.fillStyle='#fffdfa';c.fill();
}
// Positions are relative to each pose's anchor, in sheet pixels.
function accent(c,e,t,name,w){
 if(name==='down'||name==='hit')return;
 const s=w/frames[e.i].idle[2],pulse=15+6*Math.sin(t*13);
 c.save();c.scale(s,s);
 if(e.i===2){
  if(name==='skill')glint(c,48,-327,pulse+7);
  if(name==='attack')glint(c,-20,-95,pulse);
  if(name==='special')glint(c,16,-325,pulse);
 }else if(e.i===3){
  if(name==='skill')glint(c,0,-253,pulse+9);
  if(name==='attack')glint(c,-156,-78,pulse+9);
  if(name==='special')glint(c,10,-128,pulse);
 }else if(e.i===4){
  if(name==='skill')glint(c,-65,-248,pulse+11);
  if(name==='special')glint(c,0,-105,pulse);
  if(name==='attack'&&e.rush>t){
   const alpha=c.globalAlpha;
   for(let j=0;j<3;j++){
    const u=(t*3+j/3)%1;
    c.globalAlpha=alpha*(1-u);
    bubble(c,219+120*u,-106-35*j-25*u,11+3*j);
   }
  }
 }else if(e.i===5){
  if(name==='skill')glint(c,-111,-157,pulse+8);
  if(name==='attack'&&e.skill===0)glint(c,-80,-31,pulse);
  if(name==='special')glint(c,-41,-137,pulse);
 }else if(e.i===8){
  if(name==='skill')glint(c,-58,-265,pulse+7);
  if(name==='special')glint(c,-57,-39,pulse+7);
  if(name==='attack')glint(c,-29,-70,pulse);
  if(name==='celebrate'&&e.slam>t)glint(c,-66,-196,pulse);
 }
 if(e.i!==4&&(name==='move'||name==='special'||name==='skill')){
  const alpha=c.globalAlpha;
  for(let j=0;j<3;j++){
   const u=(t*1.15+j/3+e.start*.061)%1;
   c.globalAlpha=alpha*Math.sin(u*Math.PI)*.84;
   bubble(c,154+79*u+14*Math.sin(7*u+2*j),-77-174*u,6+j*2);
  }
 }
 c.restore();
}
// Water behind the actors, warning and active bounds in front. Reuse the ocean
// artwork with the same centers and radii as the simulation.
function tide(c,hazards,t,reduced,fx,cam,w,radius){
 if(!fx?.ready())return;
 for(const o of hazards){
  const age=t-o.at,left=o.end-t,x=o.x,k=o.kind,r=radius(o);
  if(!o.e.hp||left<=0||age<-.9||k==='bolt'||x+r<cam||x-r>cam+w)continue;
  c.save();c.translate(x,o.y);
  const u=Math.max(0,1+age/.9);
  if(age<0){
   if(k==='drop'){
    const y=reduced?-64:-315+286*u*u;
    fx.stamp(c,4,0,y,82,82,.72+.28*u,Math.PI/2);
   }else if(k==='wave'){
    c.scale(o.dir||1,1);fx.stamp(c,5,0,-25,92,74,.44+.52*u);
   }else if(k==='splash'){
    fx.stamp(c,2,0,-20,68+22*u,60,.43+.47*u);
   }else if(k==='jet'){
    fx.stamp(c,6,0,-7,78,78,.35+.48*u,0,true);
   }else if(k==='eddy')fx.stamp(c,15,0,-21,99+54*u,67,.39+.56*u);
  }else{
   const fade=Math.min(1,left*14);
   if(k==='eddy'){
    c.save();c.scale(1,.48);
    fx.stamp(c,15,0,-64,2*r,2*r,fade);
    if(!reduced){
     c.strokeStyle='#cedfff';c.lineWidth=3;
     for(let j=0;j<3;j++){
      const a=j*2.094-age*5;
      c.beginPath();c.ellipse(0,-56,r*.88,47,0,a,a+.96);c.stroke();
     }
    }
    c.restore();
   }else if(k==='wave'){
    c.scale(o.dir||1,1);fx.rise(c,5,0,0,r*2,85,age,left,reduced);
   }else if(k==='jet'){
    const reach=reduced?1:Math.min(1,.68+age*6);
    c.save();c.scale(1,1.35*reach);fx.stamp(c,6,0,0,r*2,96,fade,0,true);c.restore();
    fx.stamp(c,2,0,0,r*1.7,43,fade,0,true);
   }else fx.rise(c,2,0,0,r*2,k==='splash'?82:55,age,left,reduced);
   if(!reduced)for(let j=0;j<4;j++){
    const v=(2*age+j*.24)%1;
    c.globalAlpha=fade*(1-v);
    bubble(c,(j%2?1:-1)*r*(.52+.46*v),-7-(k==='jet'?133:54)*v,2+3*v);
   }
  }
  c.restore();
 }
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
  // Keep the health bar steady through strides, charges and casts.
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
return {ids,frames,names,create,pose,cue,spacing,rise,accent,tide,flip,diveWidth};
});
