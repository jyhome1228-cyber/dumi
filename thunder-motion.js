// Thunder Hall · sprite bounds and body/hover anchors in original atlas pixels.
// All poses face left. The battle renderer mirrors them with the actor.
(function(root,factory){
 const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;
 else root.DumiThunderMotion=api;
})(typeof window==='object'?window:globalThis,function(){
'use strict';
const ids=[2,3,4,5,8];
const base=typeof document!=='undefined'?new URL('assets/thunder-motion/',document.currentScript.src):null;
const frames = {
 "2": {
  "idle": [34,36,385,347,185,310],
  "move": [464,84,400,254,144,282],
  "attack": [921,33,386,376,176,317],
  "hit": [1400,45,350,341,167,274],
  "celebrate": [51,466,357,349,162,277],
  "down": [453,576,420,188,201,180],
  "skill": [931,511,339,321,154,282],
  "special": [1345,519,404,269,169,295]
 },
 "3": {
  "idle": [59,14,331,387,160,383],
  "move": [469,28,384,362,154,357],
  "attack": [872,91,454,298,290,295],
  "hit": [1392,26,369,363,171,359],
  "celebrate": [48,437,325,421,158,417],
  "down": [474,587,356,250,172,247],
  "skill": [896,469,397,378,181,374],
  "special": [1332,470,421,380,274,376]
 },
 "4": {
  "idle": [27,20,398,379,190,375],
  "move": [461,31,402,368,188,364],
  "attack": [910,47,401,350,197,344],
  "hit": [1364,14,385,390,181,386],
  "celebrate": [32,451,376,402,189,398],
  "down": [435,545,448,268,206,264],
  "skill": [914,447,396,412,188,407],
  "special": [1330,495,423,346,205,337]
 },
 "5": {
  "idle": [38,42,391,349,185,345],
  "move": [484,41,387,354,185,350],
  "attack": [917,77,407,279,199,275],
  "hit": [1391,22,345,390,171,386],
  "celebrate": [50,461,376,401,174,396],
  "down": [451,583,427,235,193,231],
  "skill": [903,500,408,317,194,313],
  "special": [1353,469,389,385,190,366]
 },
 "8": {
  "idle": [29,29,402,374,181,370],
  "move": [479,29,389,371,177,367],
  "attack": [905,70,411,328,194,319],
  "hit": [1400,16,362,386,168,382],
  "celebrate": [25,465,396,385,193,380],
  "down": [446,540,427,308,185,303],
  "skill": [920,445,356,407,194,402],
  "special": [1339,490,426,278,213,274]
 }
};
const names=Object.keys(frames[2]);
const top=Object.fromEntries(ids.map(id=>[id,Math.max(...Object.values(frames[id]).map(f=>f[5]))]));
// Read combat state only. The existing attack timers and hazards remain authoritative.
function cue(e,t,hazards,p){
 if(e.i===2||e.i===3){
  // The two shots share a cooldown. A hit may remove the first bolt early.
  let latest;
  for(const o of hazards){
   if(o.e===e&&o.kind==='bolt'&&t>=o.at&&t-o.at<.43&&(!latest||o.at>latest.at))latest=o;
  }
  if(latest){
   const age=t-latest.at;
   if(e.i===2)return age<.23?'cast':'glide';
   if(e.next-latest.at<2.48)return age<.23?'second':null;
   if(age<.24)return age<.17?'cast':'gather';
  }
  if(e.next>t&&e.next-t<.35&&Math.abs(e.x-p.x)<265&&Math.abs(e.y-p.y)<100)return 'gather';
 }
 if(e.i===8&&e.skill===1&&!(e.slam>t)){
  for(const o of hazards){
   if(o.e===e&&o.order===4&&o.end>t)return o.at>t?'channel':'finish';
  }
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
   if(signal==='gather')return 'skill';
   if(signal==='glide')return 'special';
   if(signal==='cast'||contact)return 'attack';
   return !reduced&&Math.sin(t*6+e.start)<0?'move':'idle';
  case 3:
   if(signal==='second')return 'special';
   if(signal==='gather')return 'skill';
   if(signal==='cast'||contact)return 'attack';
   return moving&&travel%17<8?'move':'idle';
  case 4:
   if(e.wind>t)return 'skill';
   if((e.wind>0&&t-e.wind<.22)||contact)return 'attack';
   if(e.wind>0&&t-e.wind<.5)return 'special';
   return moving&&travel%60<28?'move':'idle';
  case 5:
   if(left>0){
    if(e.skill===0)return left>.38?'skill':'attack';
    return left>.52?'skill':'celebrate';
   }
   if(e.impact>t)return 'special';
   if(contact)return 'attack';
   return moving&&travel%94<46?'move':'idle';
  case 8:
   if(left>0){
    if(e.skill===0)return left>.56?'move':left>.22?'skill':'special';
    if(e.skill===1)return left>.45?'move':'skill';
    return left>.71?'idle':'skill';
   }
   if(signal==='channel')return 'skill';
   if(signal==='finish'||e.impact>t||contact)return 'attack';
   return moving&&travel%122<54?'move':'idle';
 }
 return 'idle';
}
function flip(e,t){
 return (e.i===5||e.i===8)&&e.skill===0&&e.slam>t&&(e.to-e.from)*e.dir<0;
}
function spacing(e,p,w){
 if((e.i!==3&&e.i!==4)||Math.abs(e.y-p.y)>90)return 0;
 const d=(p.x-e.x)*e.dir;
 if(d<0||d>103)return 0;
 return -e.dir*Math.min(w*(e.i===3?.5:.3),46)*Math.min(1,d/25,(103-d)/74);
}
function rise(e,t,name,w){
 if(e.i===2&&(name==='move'||name==='idle'))return .026*w*Math.cos(t*6+e.start);
 if(e.i===5&&name==='attack'&&e.slam>t)return w*.07*Math.sin(Math.PI*(e.slam-t)/.38);
 if(e.i===8&&name==='special')return w*.12*Math.sin(Math.PI*(e.slam-t)/.22);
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
function arc(c,x,y,dx,dy,width,phase){
 const n=Math.hypot(dx,dy)||1;
 c.beginPath();c.moveTo(x,y);
 for(let j=1;j<9;j++){
  const bend=width*1.9*Math.sin(j*2.4+phase);
  c.lineTo(x+dx*j/9-dy*bend/n,y+dy*j/9+dx*bend/n);
 }
 c.lineTo(x+dx,y+dy);
 c.strokeStyle='#ffb433aa';c.lineWidth=width*2.3;c.stroke();
 c.strokeStyle='#fffbd9';c.lineWidth=width;c.stroke();
}
// Extra light is placed on the metal, clear of the black mask.
function accent(c,e,t,name,w){
 if(name==='down'||name==='hit'||name==='celebrate')return;
 const s=w/frames[e.i].idle[2],phase=Math.floor(t*12),pulse=15+6*Math.sin(t*18);
 c.save();c.scale(s,s);c.lineJoin='round';
 if(e.i===2){
  if(name==='skill')glint(c,-9,-59,pulse+6);
  if(name==='attack')glint(c,-40,-52,pulse+8);
 }else if(e.i===3){
  if(name==='skill')glint(c,-57,-269,pulse);
  if(name==='attack')glint(c,-200,-200,pulse);
  if(name==='special')glint(c,-182,-318,pulse);
 }else if(e.i===4){
  if(name==='skill'){
   arc(c,-96,-375,188,5,4,phase);
   glint(c,-106,-374,pulse);glint(c,96,-369,pulse);
  }
 }else if(e.i===5){
  if(name==='skill')arc(c,-118,-186,92,-85,4,phase);
  if(name==='attack'&&e.slam>t){
   arc(c,27,-172,242,32,4,phase);
   arc(c,74,-110,252,22,2.5,phase+2);
  }
 }else if(e.i===8){
  if(name==='skill'){
   const chain=e.skill===1;
   arc(c,-114,-374,226,0,chain?4:2.7,phase);
   glint(c,-115,-374,pulse);glint(c,114,-374,pulse);
   if(chain)for(let j=0;j<4;j++){
    const left=e.slam>0?e.slam-t:e.impact-t-.32;
    if(left+j*.28>-.07)glint(c,(j-1.5)*49,-421,11);
   }
  }else if(name==='special'){
   for(let j=0;j<3;j++)arc(c,26+j*35,-159+35*j,237,4,3,phase+j);
  }
 }
 c.restore();
}
// Paint a single continuous discharge. Only the impact touches the stones.
function discharge(c,x,y,r,h,age,left,reduced,fx){
 const phase=reduced?0:Math.floor(age*15);
 c.save();c.translate(x,y);c.lineJoin='round';c.globalAlpha*=Math.min(1,left*12);
 const glow=c.createLinearGradient(-r,0,r,0);
 glow.addColorStop(0,'#8592ff00');glow.addColorStop(.5,'#99dfffad');glow.addColorStop(1,'#8592ff00');
 c.fillStyle=glow;c.fillRect(-r,-h,r*2,h);
 c.beginPath();c.moveTo(0,0);
 for(let j=1;j<=22;j++){
  const dx=.23*r*Math.sin(j*41.7+phase+x*.19),dy=-h*j/22;
  c.lineTo(dx,dy);
  if(j%5===3&&!reduced){
   const side=(j%2?1:-1)*r;
   c.lineTo(dx+side*.36,dy+18);c.lineTo(dx+side*.29,dy+27);
   c.lineTo(side*.86,dy+44);c.moveTo(dx,dy);
  }
 }
 c.strokeStyle='#7473ffa1';c.lineWidth=13;c.stroke();
 c.strokeStyle='#78e6fa';c.lineWidth=5;c.stroke();
 c.strokeStyle='#ffffff';c.lineWidth=2.5;c.stroke();
 fx.rise(c,15,0,0,r*2,r*2,age,left,reduced);
 if(!reduced)glint(c,0,-10,24*left/.23);
 c.restore();
}
function blink(c,o,z,reduced){
 if(reduced)return;
 c.save();c.translate(o.x,o.y);c.globalAlpha*=1-z;
 c.strokeStyle=o.color;c.lineWidth=4*(1-z)+1;
 const w=o.r*(.22+z*.75);
 c.beginPath();c.ellipse(0,0,w,w*.28,-.32,0,Math.PI*2);c.stroke();
 glint(c,-w*.95,w*.31,18);glint(c,w*.95,-w*.31,13);
 c.restore();
}
// Run this pass before the actors. The normal warning sigils and live hit edges
// are still drawn in front. The same hazard radii drive both layers.
function thunder(c,hazards,t,reduced,fx,cam,w){
 if(!fx?.ready())return;
 for(const o of hazards){
  const age=t-o.at,left=o.end-t,x=o.x,r=o.r,h=o.h,y=o.floorY??o.y??584;
  if(o.e.hp<=0||left<=0||x+r<cam||x-r>cam+w)continue;
  if(o.kind==='lightning'&&o.e.i===8){
   if(age<-.43)continue;
   if(age<0){
    if(reduced)continue;
    const u=1+age/.43;
    c.save();c.globalAlpha*=u*.72;
    arc(c,x,y-h,0,(h-38)*u*u,1.6,Math.floor(t*12)+x);
    glint(c,x,y-h+(h-38)*u*u,10);c.restore();
   }else{
    discharge(c,x,y,r,h,age,left,reduced,fx);
   }
  }else if(age>=0&&(o.kind==='lightning'||o.kind==='ring'||o.kind==='dive')){
   c.save();c.translate(x,y);c.scale(Math.sign(o.v)||1,1);
   fx.rise(c,9,0,0,2*r,h*1.12,age,left,reduced);
   if(!reduced){
    c.globalAlpha*=Math.min(1,left*9);
    arc(c,-r,-6,2*r,0,2.8,Math.floor(t*13));
   }
   c.restore();
  }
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
return {ids,frames,names,create,pose,cue,spacing,rise,accent,thunder,blink,flip};
});
