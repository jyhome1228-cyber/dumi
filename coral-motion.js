// Coral Shoals · sprite bounds and body/hover anchors in original atlas pixels.
// All poses face left. The battle renderer mirrors them with the actor.
(function(root,factory){
 const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;
 else root.DumiCoralMotion=api;
})(typeof window==='object'?window:globalThis,function(){
'use strict';
const ids=[2,3,4,5,8];
const base=typeof document!=='undefined'?new URL('assets/coral-motion/',document.currentScript.src):null;
const frames = {
 "2": {
  "idle": [33,29,402,365,177,360],
  "move": [456,63,401,323,154,355],
  "attack": [901,13,415,409,191,376],
  "hit": [1392,33,350,382,155,355],
  "celebrate": [60,459,328,383,156,354],
  "down": [463,539,404,292,177,286],
  "skill": [940,493,331,331,153,327],
  "special": [1329,484,421,357,200,355]
 },
 "3": {
  "idle": [24,63,405,299,213,298],
  "move": [457,75,415,291,188,296],
  "attack": [890,126,442,243,251,257],
  "hit": [1387,17,353,382,165,361],
  "celebrate": [55,457,361,361,176,339],
  "down": [445,596,437,228,213,224],
  "skill": [948,443,335,397,166,370],
  "special": [1341,506,394,321,217,304]
 },
 "4": {
  "idle": [43,14,340,378,167,372],
  "move": [462,14,373,374,196,367],
  "attack": [878,31,446,361,270,351],
  "hit": [1391,27,363,355,178,349],
  "celebrate": [42,460,360,382,176,375],
  "down": [449,528,406,313,211,307],
  "skill": [898,465,406,372,225,363],
  "special": [1394,478,334,361,160,355]
 },
 "5": {
  "idle": [52,14,348,381,175,374],
  "move": [458,31,391,326,168,366],
  "attack": [887,9,395,399,201,390],
  "hit": [1328,13,412,409,203,391],
  "celebrate": [40,442,345,419,164,397],
  "down": [432,525,442,306,202,301],
  "skill": [885,442,360,404,176,379],
  "special": [1359,502,369,332,181,326]
 },
 "8": {
  "idle": [18,72,418,313,204,335],
  "move": [469,49,396,335,177,386],
  "attack": [886,58,471,309,202,376],
  "hit": [1374,26,379,347,191,344],
  "celebrate": [13,462,428,360,209,358],
  "down": [430,553,479,265,220,213],
  "skill": [916,472,375,353,185,360],
  "special": [1347,461,413,388,213,389]
 }
};
const names=Object.keys(frames[2]);
const top=Object.fromEntries(ids.map(id=>[id,Math.max(...Object.values(frames[id]).map(f=>f[5]))]));
// Read timers from waterFight and waterTick. Pose selection never advances combat.
function cue(e,t,hazards,p){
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
   if(e.cast>t)return 'skill';
   if((e.cast>0&&t-e.cast<.22)||contact)return 'attack';
   if(e.cast>0&&t-e.cast<.52)return 'special';
   return moving&&Math.sin(t*(e.i===2?6:4.4)+e.start)<0?'move':'idle';
  case 4:
   if(e.wind>t)return e.wind-t>.17?'special':'skill';
   if(e.rush>t||contact)return 'attack';
   if(e.rush>0&&t-e.rush<.23)return 'special';
   return moving&&travel%44<21?'move':'idle';
  case 5:
   if(left>0){
    if(e.skill===1)return left>.59?'skill':left>.40?'move':'special';
    return left>.66?'idle':'skill';
   }
   if(e.impact>t||signal==='pearls'||contact)return 'attack';
   return moving&&Math.sin(t*4+e.start)<0?'move':'idle';
  case 8:
   if(left>0){
    if(e.skill===0)return left>.55?'move':'skill';
    if(e.skill===1)return left>.42?'skill':'celebrate';
    return left>.33?'skill':'special';
   }
   if(signal==='swirl')return 'special';
   if(e.impact>t||signal==='strike'||contact)return 'attack';
   return !reduced&&Math.sin(t*(moving?4:2.5)+e.start)<-.3?'move':'idle';
 }
 return 'idle';
}
function flip(e,t){
 return e.i===5&&e.skill===1&&e.slam>t&&(e.to-e.origin)*e.dir<0;
}
// Keep the dive crest below the viewport edge in short landscape layouts.
function diveWidth(e,w,room){
 if(e.i!==5||e.skill!==1||!e.slam||!(e.lift>0))return w;
 const peak=Math.max(.48*w,Math.min(w,(room-196)*.91));
 const eased=w-(w-peak)*Math.max(0,Math.min(1,(e.lift-35)/145));
 return Math.min(eased,Math.max(.29*w,(room-e.lift-9)/1.19));
}
function spacing(e,p,w){
 if(e.i>=5||Math.abs(e.y-p.y)>82)return 0;
 const d=(p.x-e.x)*e.dir;
 if(d<0||d>98)return 0;
 return -e.dir*Math.min(w*(e.i===4?.39:.28),40)*Math.min(1,d/27,(98-d)/66);
}
function rise(e,t,name,w){
 if(e.i===8){
  if(name==='special')return w*(.045+.025*Math.cos(t*6));
  if(name==='skill')return w*(.065+.024*Math.sin(t*5));
  return w*(.024+.018*Math.sin(t*2.6+e.start));
 }
 if(e.i===4&&name==='attack'&&e.rush>t)return 3.5*Math.sin(Math.PI*Math.min(1,(e.rush-t)/.41));
 if(e.i===3&&name==='skill')return w*.046*Math.sin(Math.PI*(e.cast-t)/.55);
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
// Glints follow the painted lamp, gold star and crown pearls in atlas pixels.
function accent(c,e,t,name,w){
 if(name==='down'||name==='hit')return;
 const s=w/frames[e.i].idle[2],pulse=15+6*Math.sin(t*17);
 c.save();c.scale(s,s);
 if(e.i===2){
  if(name==='skill')glint(c,-64,-178,pulse);
  if(name==='attack')for(let j=-1;j<=1;j++)glint(c,-25+j*38,-86+j*5,pulse*.84);
 }else if(e.i===3){
  if(name==='skill')glint(c,-86,-310,pulse+10);
  if(name==='attack')glint(c,-196,-156,pulse+8);
  if(name==='special')glint(c,-162,-91,pulse);
 }else if(e.i===4){
  if(name==='special')glint(c,34,-252,pulse);
  if(name==='skill'){glint(c,-207,-105,pulse);glint(c,-66,-123,pulse)}
  if(name==='attack'&&e.rush>t)for(let j=0;j<3;j++){
   const u=(t*3+j*.32)%1;
   bubble(c,103+138*u,-24-14*j-50*u,(1-u)*13+2);
  }
 }else if(e.i===5){
  if(name==='skill')glint(c,66,-260,pulse+10);
  if(name==='attack'&&e.skill===0)glint(c,39,-231,pulse+7);
  if(name==='special')glint(c,12,-189,pulse);
 }else if(e.i===8){
  if(name==='skill')glint(c,-5,-275,pulse+11);
  if(name==='special')glint(c,-28,-285,pulse+10);
  if(name==='attack')glint(c,-18,-210,pulse);
  if(name==='celebrate'&&e.slam>t)glint(c,18,-274,pulse+8);
 }
 if(e.i!==4&&(name==='move'||name==='special'||name==='skill')){
  const alpha=c.globalAlpha;
  for(let j=0;j<3;j++){
   const u=(t*1.24+j/3+e.start*.061)%1;
   c.globalAlpha=alpha*Math.sin(u*Math.PI)*.84;
   bubble(c,146+62*u+15*Math.sin(7*u+2*j),-70-180*u,6+j*2);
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
    fx.stamp(c,0,0,y,82,82,.72+.28*u,Math.PI/2);
   }else if(k==='wave'){
    c.scale(o.dir||1,1);fx.stamp(c,2,0,-25,92,74,.44+.52*u);
   }else if(k==='splash'){
    fx.stamp(c,3,0,-20,68+22*u,60,.43+.47*u);
   }else if(k==='jet'){
    fx.stamp(c,14,0,-7,78,78,.35+.48*u,0,true);
   }else if(k==='eddy')fx.stamp(c,12,0,-21,99+54*u,67,.39+.56*u);
  }else{
   const fade=Math.min(1,left*14);
   if(k==='eddy'){
    c.save();c.scale(1,.48);
    fx.stamp(c,12,0,-64,2*r,2*r,fade);
    if(!reduced){
     c.strokeStyle='#aafff5';c.lineWidth=3;
     for(let j=0;j<3;j++){
      const a=j*2.094-age*5;
      c.beginPath();c.ellipse(0,-56,r*.88,47,0,a,a+.96);c.stroke();
     }
    }
    c.restore();
   }else if(k==='wave'){
    c.scale(o.dir||1,1);fx.rise(c,2,0,0,r*2,86,age,left,reduced);
   }else if(k==='jet'){
    const reach=reduced?1:Math.min(1,.68+age*6);
    c.save();c.scale(1,1.42*reach);fx.stamp(c,14,0,0,r*2,96,fade,0,true);c.restore();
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
// The three pearl trails share one firing point. Mask only the face where
// the trails overlap it, retaining each projectile's center and angle.
const eyes={
 2:{idle:[104,212],move:[79,224],attack:[142,207],hit:[133,144],celebrate:[124,131],skill:[84,209],special:[109,212]},
 3:{idle:[145,188],move:[131,181],attack:[201,147],hit:[122,200],celebrate:[121,197],skill:[107,181],special:[171,164]}
};
function clipBolt(c,o,t,p,w,reduced){
 const e=o.e;
 if(!eyes[e.i]||Math.abs(o.x-e.x)>w+30)return;
 const name=pose(e,t,p.hp<=0,null,reduced),face=eyes[e.i][name];
 if(!face)return;
 const f=frames[e.i][name],s=w/frames[e.i].idle[2];
 const x=e.x+spacing(e,p,w)+e.dir*(f[4]-face[0])*s-o.x;
 const y=e.y-(e.lift||0)+(face[1]-f[5])*s-o.y;
 if(Math.abs(x)>30+56*s||Math.abs(y)>30+43*s)return;
 c.beginPath();c.rect(-40,-40,80,80);c.moveTo(x+56*s,y);
 c.ellipse(x,y,56*s,43*s,0,0,2*Math.PI);c.clip('evenodd');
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
return {ids,frames,names,create,pose,cue,spacing,rise,accent,tide,flip,diveWidth,clipBolt};
});
