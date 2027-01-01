// Earth Temple · sprite bounds and body/hover anchors in original atlas pixels.
// All poses face left. The battle renderer mirrors them with the actor.
(function(root,factory){
 const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;
 else root.DumiEarthMotion=api;
})(typeof window==='object'?window:globalThis,function(){
'use strict';
const ids=[2,3,4,5,8];
const base=typeof document!=='undefined'?new URL('assets/earth-motion/',document.currentScript.src):null;
const frames = {
 "2": {
  "idle": [42,18,367,393,182,389],
  "move": [455,19,412,396,192,361],
  "attack": [894,19,420,392,243,391],
  "hit": [1378,38,370,359,191,322],
  "celebrate": [11,461,419,375,219,330],
  "down": [462,509,397,326,198,321],
  "skill": [944,461,316,384,156,395],
  "special": [1330,458,430,395,217,363]
 },
 "3": {
  "idle": [30,80,400,285,193,282],
  "move": [468,72,405,297,201,293],
  "attack": [893,89,430,277,212,274],
  "hit": [1401,41,347,337,172,334],
  "celebrate": [32,479,392,349,190,346],
  "down": [451,590,434,224,219,221],
  "skill": [915,514,406,303,199,300],
  "special": [1371,512,371,314,180,311]
 },
 "4": {
  "idle": [23,79,400,298,211,295],
  "move": [477,74,387,303,201,300],
  "attack": [906,86,421,280,222,277],
  "hit": [1419,7,306,388,161,385],
  "celebrate": [57,477,357,345,173,342],
  "down": [453,578,407,233,215,230],
  "skill": [914,517,407,293,213,290],
  "special": [1356,482,402,324,211,321]
 },
 "5": {
  "idle": [31,20,386,377,185,374],
  "move": [467,20,405,379,198,374],
  "attack": [896,72,425,325,220,322],
  "hit": [1357,37,401,357,190,354],
  "celebrate": [34,453,393,404,199,401],
  "down": [448,529,430,317,197,314],
  "skill": [918,449,370,403,183,400],
  "special": [1303,490,455,356,242,353]
 },
 "8": {
  "idle": [13,25,424,362,218,359],
  "move": [457,23,424,359,224,356],
  "attack": [892,54,450,327,211,324],
  "hit": [1375,30,388,349,209,346],
  "celebrate": [28,471,406,362,214,359],
  "down": [447,528,451,308,225,305],
  "skill": [905,466,396,364,207,361],
  "special": [1349,514,412,336,199,333]
 }
};
const names=Object.keys(frames[2]);
const top=Object.fromEntries(ids.map(id=>[id,Math.max(...Object.values(frames[id]).map(f=>f[5]))]));
// Read the actual cast and contact markers. Never advance combat from a draw.
function cue(e,t,hazards,p){
 if(e.i===2){
  if(hazards.some(o=>o.e===e&&o.kind==='bolt'&&o.at<=t&&t-o.at<.22))return 'throw';
  if(hazards.some(o=>o.e===e&&o.kind==='bolt'&&t-o.at>=.22&&t-o.at<.4))return 'release';
  if(e.next>t&&e.next-t<.35&&Math.abs(e.x-p.x)<265&&Math.abs(e.y-p.y)<100)return 'charge';
 }
 if(e.i===3&&Math.abs(e.y-p.y)<40&&!(p.hit>t)&&Math.abs(e.x-p.x)<42)return 'crouch';
 if(e.i===8){
  // The second pair of waves is generated after the cast timer is cleared.
  let ready=false;
  for(const o of hazards){
   if(o.e!==e||t>=o.end)continue;
   if(o.kind==='ring'&&t>=o.at&&t-o.at<.29)return 'stomp';
   if(o.kind==='sound'&&o.at>t&&o.at-t<.46)ready=true;
   if(o.kind==='star'&&o.at<=t)return 'stomp';
  }
  if(ready)return 'lift';
 }
 return null;
}
function pose(e,t,defeated=false,signal=null,reduced=false){
 if(e.hp<=0)return 'down';
 if(defeated)return 'celebrate';
 if(e.i===8&&e.guard>t)return 'special';
 if(e.hit>t)return 'hit';
 const moving=!reduced&&e.moving>.12,travel=e.travel||0;
 const contact=t>=e.contactFX&&t-e.contactFX<.2,left=e.slam-t;
 switch(e.i){
  case 2:
   if(signal==='throw'||contact)return 'attack';
   if(signal==='charge')return 'skill';
   if(signal==='release')return 'special';
   return moving&&travel%91<42?'move':'idle';
  case 3:
   if(contact)return 'attack';
   if(t-e.contactFX>=.2&&t-e.contactFX<.54)return 'special';
   if(signal==='crouch')return 'skill';
   return moving&&travel%17<8?'move':'idle';
  case 4:
   if(e.wind>t)return 'skill';
   if(e.rush>t)return e.rush-t>.30||e.rush-t<.09?'special':'attack';
   if(e.rush>0&&t-e.rush<.13)return 'skill';
   if(contact)return 'attack';
   return moving&&travel%42<21?'move':'idle';
  case 5:
   if(left>0){
    if(e.charging)return left>.38?'attack':'special';
    return left>.74?'move':'skill';
   }
   if(e.impact>t||contact)return 'attack';
   return moving&&travel%105<49?'move':'idle';
  case 8:
   if(signal==='stomp')return 'attack';
   if(signal==='lift')return 'skill';
   if(left>0&&e.skill!==1)return left>.65?'move':'skill';
   if((e.impact>t&&e.skill!==1)||contact)return 'attack';
   return moving&&travel%154<64?'move':'idle';
 }
 return 'idle';
}
// The pangolin attacks with its front claw and the tortoise with its front foot.
// Let these lead the contact while the face stays clear of the hero.
function spacing(e,p,w){
 if(e.i!==3&&e.i!==8)return 0;
 const d=(p.x-e.x)*e.dir,reach=e.i===3?30:82;
 if(d<=0||d>=reach+76||Math.abs(e.y-p.y)>100)return 0;
 const inset=e.i===3?Math.min(w*.41,40):Math.min(w*.2,47);
 return -e.dir*inset*Math.min(1,d/24,(reach+76-d)/76);
}
function rise(e,t,name,w){
 if(e.i===4&&e.rush>t&&e.wind<=t&&(name==='attack'||name==='special'))
  return w*.08*Math.abs(Math.sin(2*Math.PI*(e.rush-t)/.41));
 if(e.i===5&&name==='special')return w*.05*Math.sin(Math.PI*(e.slam-t)/.38);
 return 0;
}
// Faceted stone flints for the windup, shield break and landing.
function chip(c,x,y,size,a,jade){
 c.save();c.translate(x,y);c.rotate(a);c.scale(size,size);
 c.fillStyle=jade?'#167666':'#6c4835';
 c.beginPath();c.moveTo(-1,.2);c.lineTo(-.4,-.95);c.lineTo(.75,-.63);c.lineTo(.9,.33);c.lineTo(0,1);c.closePath();c.fill();
 c.fillStyle=jade?'#84ffcf':'#e7b97a';
 c.beginPath();c.moveTo(-1,.2);c.lineTo(-.4,-.95);c.lineTo(.75,-.63);c.lineTo(.21,.14);c.closePath();c.fill();
 c.restore();
}
function glint(c,x,y,r){
 c.save();c.translate(x,y);c.fillStyle='#fffbd2';c.beginPath();
 for(let j=0;j<8;j++){
  const a=j*Math.PI/4,l=j%2?r*.25:r;
  c.lineTo(l*Math.cos(a),l*Math.sin(a));
 }
 c.closePath();c.fill();c.restore();
}
function accent(c,e,t,name,w){
 if(name==='down'||name==='celebrate')return;
 const s=w/frames[e.i].idle[2];
 c.save();c.scale(s,s);
 if(e.i===2){
  if(name==='skill')glint(c,-32,-109,16+10*Math.sin(t*22));
  if(name==='attack')glint(c,-29,-110,22);
  if(name==='special')glint(c,-39,-114,17);
 }
 if(e.i===4&&name==='skill')glint(c,-171,-117,14+9*Math.cos(t*27));
 if(e.i===8&&name==='special'){
  // The jade seal tracks the stepped temple, clear of the eye socket.
  c.translate(21,-244);
  for(let j=0;j<3;j++){
   c.rotate(2*Math.PI/3);c.beginPath();c.arc(0,0,57+4*Math.sin(t*8),t*2,t*2+1.36);
   c.lineWidth=3;c.strokeStyle='#acffbfdb';c.stroke();
  }
  glint(c,0,0,14+6*Math.sin(t*10));
 }else if(e.i===8&&t-e.guardBreakAt<.44){
  const u=(t-e.guardBreakAt)/.44;c.globalAlpha*=1-u*u;
  for(let j=0;j<9;j++){
   const a=2*Math.PI*j/9,d=46+82*u;
   chip(c,25+d*Math.cos(a),-240+d*Math.sin(a)+u*u*87,10-5*u,j+4*u,true);
  }
 }else if(e.i>=5&&name==='skill'){
  for(let j=0;j<8;j++){
   const u=(t*1.4+j*.357)%1,x=(j%2?-1:1)*(154+(j*23)%69);
   c.globalAlpha=Math.sin(Math.PI*u);
   chip(c,x,-8-u*(e.i===5?140:87),5+j%4,j+u*3,false);
  }
 }else if(e.i>=5&&name==='attack'&&e.impact>t){
  const u=Math.max(0,1-(e.impact-t)/.32);
  for(let j=0;j<8;j++){
   const x=(j%2?-1:1)*(87+u*(80+j*7));
   chip(c,x,-4-4*u*(1-u)*(42+7*j),9*(1-u),u*5+j,false);
  }
 }
 c.restore();
}
// Each falling rock follows its own warning time. Draw the approach behind
// actors and keep the changes to the floor and the hazard edges in front.
function rocks(c,hazards,t,reduced,fx,cam,w){
 if(!fx?.ready())return;
 for(const o of hazards){
  if(o.e.hp<=0||t>=o.end||o.x+o.r<cam||o.x-o.r>cam+w)continue;
  // Moving wave crests start under the boss. Only the ground boundaries
  // should be painted over its face and front feet.
  if(o.kind==='ring'&&t>=o.at){
   const age=t-o.at,dir=Math.sign(o.v),y=o.floorY??o.y??584;
   fx.rise(c,fx.resolve(o.e.i,'ring',o.e.skill),o.x,y,o.r*2,o.h*1.12,age,o.end-t,reduced);
   if(!reduced)for(let j=0;j<3;j++){
    const u=(age*3+j/3)%1;
    chip(c,o.x-dir*u*o.r,y-5-u*(1-u)*o.h*1.5,5*(1-u),3*u+j,false);
   }
   continue;
  }
  if(o.kind!=='star'||o.at<=t||o.at-t>.92)continue;
  const u=1-(o.at-t)/.92,y=o.floorY??o.y??584;
  const dy=reduced?118:38+320*(1-u*u),r=o.r;
  fx.stamp(c,fx.resolve(8,'rock',2),o.x,y-dy,r*1.82,r*1.82,reduced?.84:Math.min(1,u*6),reduced?0:1.09+u*.55);
 }
}
function impact(c,o,age,reduced,fx){
 const {r,x}=o,y=o.floorY??o.y??584,u=reduced?.43:Math.min(1,age/(o.end-o.at));
 c.save();c.translate(x,y-3);
 c.globalAlpha*=Math.min(1,1.42-u);
 if(fx?.ready())fx.stamp(c,fx.resolve(8,'rock',2),0,0,1.7*r,1.5*r,.93,0,true);
 for(let j=0;j<9;j++){
  const dx=((j%2)?1:-1)*r*(.2+.78*u)*(1-.045*j),dy=-4-4*u*(1-u)*r*(.53+(j%4)*.27);
  chip(c,dx,dy,(1.3-u)*(4+j%5),j+u*5,false);
 }
 c.restore();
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
return {ids,frames,names,create,pose,cue,spacing,rise,accent,rocks,impact};
});
