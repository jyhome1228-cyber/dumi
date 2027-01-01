// High Altar · sprite bounds and body/hover anchors in original atlas pixels.
// All poses face left. The battle renderer mirrors them with the actor.
(function(root,factory){
 const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;
 else root.DumiAltarMotion=api;
})(typeof window==='object'?window:globalThis,function(){
'use strict';
const ids=[2,3,4,5,8];
const base=typeof document!=='undefined'?new URL('assets/altar-motion/',document.currentScript.src):null;
const frames = {
 "2": {
  "idle": [34,35,375,368,183,357],
  "move": [468,50,395,345,181,342],
  "attack": [912,51,387,307,181,348],
  "hit": [1343,39,385,335,195,312],
  "celebrate": [25,481,399,360,188,311],
  "down": [455,555,417,263,198,260],
  "skill": [947,486,311,351,153,361],
  "special": [1342,512,408,282,121,342]
 },
 "3": {
  "idle": [29,27,391,382,157,379],
  "move": [496,27,361,373,142,370],
  "attack": [912,55,403,343,183,340],
  "hit": [1370,17,379,380,160,377],
  "celebrate": [31,460,393,389,151,386],
  "down": [447,627,423,212,192,209],
  "skill": [915,482,383,354,167,351],
  "special": [1346,461,410,381,153,378]
 },
 "4": {
  "idle": [45,18,376,370,173,364],
  "move": [465,41,406,358,175,357],
  "attack": [909,43,411,353,193,349],
  "hit": [1405,19,344,384,160,372],
  "celebrate": [27,468,385,377,167,374],
  "down": [474,551,382,279,174,276],
  "skill": [924,457,355,385,159,379],
  "special": [1335,519,431,257,212,287]
 },
 "5": {
  "idle": [45,47,385,339,187,336],
  "move": [485,47,384,343,188,340],
  "attack": [906,67,410,321,204,318],
  "hit": [1380,23,362,373,183,370],
  "celebrate": [31,477,404,360,196,357],
  "down": [461,592,396,218,200,215],
  "skill": [909,461,404,376,180,373],
  "special": [1338,500,417,282,211,279]
 },
 "8": {
  "idle": [15,58,417,324,205,321],
  "move": [473,73,386,309,188,306],
  "attack": [907,12,400,379,198,376],
  "hit": [1354,52,406,338,195,335],
  "celebrate": [12,480,421,362,209,359],
  "down": [449,603,432,231,218,228],
  "skill": [893,462,430,370,207,367],
  "special": [1339,470,423,394,191,391]
 }
};
const names=Object.keys(frames[2]);
const top=Object.fromEntries(ids.map(id=>[id,Math.max(...Object.values(frames[id]).map(f=>f[5]))]));
// Pose selection reads enemy timers only. The existing altarFight owns movement,
// wave timing, feather order and the refuge boundary.
function cue(e,t,hazards,p){
 if(e.i===2){
  for(const o of hazards){
   if(o.e===e&&o.kind==='bolt'&&t>=o.at&&t-o.at<.42)
    return t-o.at<.22?'cast':'glide';
  }
  if(e.next>t&&e.next-t<.35&&Math.abs(e.x-p.x)<265&&Math.abs(e.y-p.y)<100)return 'gather';
 }
 if(e.i===3&&!(p.hit>t)&&Math.abs(e.x-p.x)<43&&Math.abs(e.y-p.y)<40)return 'bow';
 if(e.i===8&&e.skill===1&&e.impact>0&&e.impact+.16>t&&
    hazards.some(o=>o.e===e&&o.kind==='beam'&&o.at<=t&&t<o.end))return 'volley';
 return null;
}
function pose(e,t,defeated=false,signal=null,reduced=false){
 if(e.hp<=0)return 'down';
 if(defeated)return 'celebrate';
 if(e.hit>t)return 'hit';
 const moving=!reduced&&e.moving>.12,travel=e.travel||0;
 const age=t-e.contactFX,contact=age>=0&&age<.2,left=e.slam-t;
 switch(e.i){
  case 2:
   if(signal==='cast'||contact)return 'attack';
   if(signal==='gather')return 'skill';
   if(signal==='glide')return 'special';
   return !reduced&&Math.sin(t*11+e.start)<0?'move':'idle';
  case 3:
   if(contact)return 'attack';
   if(age>=.2&&age<.56)return 'special';
   if(signal==='bow')return 'skill';
   return moving&&travel%15<7?'move':'idle';
  case 4:
   if(e.wind>t)return 'skill';
   if(e.rush>t)return 'special';
   if((e.rush>0&&t-e.rush<.2)||contact)return 'attack';
   return !reduced&&Math.sin(t*8+e.start)<0?'move':'idle';
  case 5:
   if(left>0){
    if(e.skill===1)return left>.497?'attack':'special';
    return left>.73?'move':'skill';
   }
   if(e.impact>t||contact)return 'attack';
   return moving&&travel%109<51?'move':'idle';
  case 8:
   if(left>0){
    if(e.skill===0)return left>.456?'skill':'special';
    if(e.skill===1)return left>.66?'move':'skill';
    if(e.skill===2)return left>.57?'attack':'skill';
    if(e.skill===3)return left>.77?'idle':'skill';
   }
   if(e.impact>t||signal==='volley'||contact)return 'attack';
   return moving&&travel%124<54?'move':'idle';
 }
 return 'idle';
}
function flip(e,t){
 return e.slam>t&&((e.i===5&&e.skill===1)||(e.i===8&&e.skill===0))&&(e.to-e.from)*e.dir<0;
}
function spacing(e,p,w){
 // The peacock's neck extends down past its feet when pecking.
 if(e.i!==3||Math.abs(e.y-p.y)>90)return 0;
 const d=(p.x-e.x)*e.dir;
 if(d<0||d>109)return 0;
 return -e.dir*Math.min(w*.52,52)*Math.min(1,d/25,(109-d)/78);
}
function rise(e,t,name,w){
 if((e.i===2||e.i===4)&&(name==='idle'||name==='move'))
  return w*.022*Math.cos((e.i===2?11:8)*t+e.start);
 if(e.i===3&&name==='special')return w*.104*Math.sin(Math.PI*(t-e.contactFX-.2)/.36);
 if(e.i===4&&name==='special')return w*.048*Math.sin(Math.PI*(e.rush-t)/.41);
 if(e.i===5&&name==='special')return w*.095*Math.sin(Math.PI*(e.slam-t)/.497);
 if(e.i===8&&name==='skill'&&e.skill>0){
  const d=[0,.66,.57,.77][e.skill],u=Math.min(1,Math.max(0,(e.slam-t)/d));
  return w*[0,.055,.028,.127][e.skill]*Math.sin(Math.PI*u);
 }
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
// Local accents are attached to gems, wing tips and hooves in atlas coordinates.
function accent(c,e,t,name,w){
 if(name==='down'||name==='hit'||name==='celebrate')return;
 const s=w/frames[e.i].idle[2],pulse=16+6*Math.sin(t*20);
 c.save();c.scale(s,s);
 if(name==='special'&&e.i>=4){
  const dive=e.i===8;
  if(dive){c.translate(30,-188);c.rotate(-.72)}
  for(let j=0;j<3;j++){
   const u=(t*3.6+j*.31)%1;
   c.globalAlpha*=Math.sin(u*Math.PI);
   const x=80+j*13+u*115,y=-20-j*51;
   c.fillStyle='#fff0a6';c.beginPath();c.moveTo(x,y);
   c.quadraticCurveTo(x+70,y-14,x+157,y-5);
   c.quadraticCurveTo(x+69,y-5,x,y);c.fill();
   glint(c,x+52,y,8);c.globalAlpha=1;
  }
 }else if(e.i===2){
  if(name==='skill')glint(c,-21,-130,pulse+5);
  if(name==='attack')glint(c,-29,-132,pulse);
 }else if(e.i===3&&name==='skill'){
  glint(c,129,-202,pulse);
 }else if(e.i===4&&name==='skill'){
  glint(c,-74,-217,pulse);
 }else if(e.i===5&&name==='skill'){
  glint(c,-45,-247,pulse);
  for(let j=0;j<2;j++){
   const u=(t*2+j*.5)%1;c.globalAlpha=1-u;
   c.lineWidth=5;c.strokeStyle='#ffec96';c.beginPath();
   c.ellipse(-99,-199,117+65*u,26+27*u,-.32,1.9,4.55);c.stroke();
  }
 }else if(e.i===8&&name==='skill'){
  glint(c,-33,-188,pulse);
  if(e.skill===1){
   for(let j=0;j<4;j++)glint(c,(j%2?-1:1)*(120+20*j),-245-j*17,9+7*Math.sin(t*16+j));
  }else if(e.skill===2){
   for(let j=0;j<3;j++){
    c.lineWidth=4;c.strokeStyle='#ffe780';c.beginPath();
    c.ellipse(0,-35-27*j,150+26*j,24,-.12,5*t+j*2,5*t+j*2+3.3);c.stroke();
   }
  }else if(e.skill===3){
   c.strokeStyle='#ffec99';c.lineWidth=3.6;c.beginPath();
   c.ellipse(-20,-357,78,13,0,0,Math.PI*2);c.stroke();
   for(let j=0;j<4;j++)glint(c,74*(j-1.5),-370+12*Math.cos(t*6+j),10);
  }
 }
 c.restore();
}
// Leave all active edges and sanctuary labels in front of the actors.
// Painted wave crests, descending feathers and light shafts pass behind them.
function radiance(c,hazards,t,reduced,fx,cam,w){
 if(!fx?.ready())return;
 for(const o of hazards){
  const age=t-o.at,left=o.end-t,x=o.x,r=o.r,h=o.h,y=o.floorY??o.y??584;
  if(o.e.hp<=0||left<=0)continue;
  if(o.kind==='sanctuary'&&age>=0){
   for(let j=0;j<6;j++){
    const px=cam+(j+.5)*w/6,room=Math.abs(px-x)-r;
    if(room>19)fx.rise(c,13,px,y,Math.min(room*2-4,174,w/6),164,age,left,reduced);
   }
   continue;
  }
  if(x+r<cam||x-r>cam+w)continue;
  if(o.kind==='beam'){
   if(age<-.69)continue;
   if(age<0){
    const u=reduced?.38:1+age/.69;
    fx.stamp(c,10,x,y-48-(h-18)*(1-u*u),89,89,Math.min(.92,u*7),Math.PI/2);
   }else{
    c.save();c.translate(x,y);
    c.globalAlpha*=Math.min(1,left*9);
    const g=c.createLinearGradient(-r,0,r,0);
    g.addColorStop(0,'#ffd26a00');g.addColorStop(.5,'#fff1aebd');g.addColorStop(1,'#ffd26a00');
    c.fillStyle=g;c.fillRect(-r,-h,2*r,h);
    fx.stamp(c,10,0,-46,92,92,1,Math.PI/2);
    glint(c,0,-9,reduced?14:27*left/.26);c.restore();
   }
   continue;
  }
  if(age<0)continue;
  if(o.kind==='ring'){
   c.save();c.translate(x,y);c.scale(Math.sign(o.v)||1,1);
   fx.rise(c,o.e.i===5?11:12,0,0,2*r,h*1.19,age,left,reduced);
   if(!reduced)glint(c,22*Math.sin(16*age),-17-9*Math.sin(10*age),5*Math.min(1,left*9));
   c.restore();
  }else if(o.kind==='dive'){
   c.save();c.translate(x,y);
   const u=reduced?.67:Math.min(1,age/.26);
   for(let j=0;j<2;j++){
    c.scale(-1,1);
    fx.stamp(c,11,r*(.51+.39*u),0,r*1.04,h*.76,1-u*u,0,true);
   }
   c.restore();
  }
 }
}
// Full-size at takeoff and landing. On short viewports use the available
// headroom for perspective at the 200-unit crest, without changing e.lift.
function flightWidth(e,w,room){
 if(e.i!==8||e.skill!==0||!(e.lift>0))return w;
 const peak=Math.min(w,Math.max(.315*w,room-222));
 return w-(w-peak)*Math.min(1,e.lift/200);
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
return {ids,frames,names,create,pose,cue,spacing,rise,accent,radiance,flip,flightWidth};
});
