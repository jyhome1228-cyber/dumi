// Storm Wilds · sprite bounds and body/hover anchors in original atlas pixels.
// All poses face left. The battle renderer mirrors them with the actor.
(function(root,factory){
 const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;
 else root.DumiStormMotion=api;
})(typeof window==='object'?window:globalThis,function(){
'use strict';
const ids=[2,3,4,5,8];
const base=typeof document!=='undefined'?new URL('assets/storm-motion/',document.currentScript.src):null;
const frames = {
 "2": {
  "idle": [23,45,412,352,187,347],
  "move": [461,91,408,332,207,293],
  "attack": [907,86,403,305,227,294],
  "hit": [1388,51,367,368,180,315],
  "celebrate": [24,469,397,383,188,316],
  "down": [456,572,413,253,177,250],
  "skill": [951,504,297,338,155,287],
  "special": [1353,510,406,282,157,356]
 },
 "3": {
  "idle": [42,90,380,287,183,284],
  "move": [484,75,383,263,183,260],
  "attack": [905,117,399,250,199,247],
  "hit": [1397,55,353,322,164,319],
  "celebrate": [62,499,359,323,174,320],
  "down": [468,604,399,218,188,215],
  "skill": [920,497,362,324,183,321],
  "special": [1330,505,429,253,215,250]
 },
 "4": {
  "idle": [16,46,407,343,221,340],
  "move": [466,41,399,347,216,344],
  "attack": [897,80,420,310,223,307],
  "hit": [1384,30,367,373,207,370],
  "celebrate": [24,473,396,359,217,356],
  "down": [455,587,409,242,213,239],
  "skill": [897,512,420,312,221,309],
  "special": [1343,503,411,310,209,307]
 },
 "5": {
  "idle": [31,48,405,339,198,336],
  "move": [469,49,395,337,191,334],
  "attack": [915,76,395,306,198,303],
  "hit": [1381,16,371,380,195,377],
  "celebrate": [50,463,375,383,187,380],
  "down": [460,608,421,231,204,228],
  "skill": [942,448,366,403,181,400],
  "special": [1345,542,411,253,211,250]
 },
 "8": {
  "idle": [28,47,417,346,195,343],
  "move": [454,48,422,346,198,343],
  "attack": [882,70,445,312,212,309],
  "hit": [1345,50,417,346,192,343],
  "celebrate": [9,480,438,361,211,358],
  "down": [454,566,424,269,197,266],
  "skill": [901,463,420,381,187,378],
  "special": [1334,519,432,266,217,263]
 }
};
const names=Object.keys(frames[2]);
const top=Object.fromEntries(ids.map(id=>[id,Math.max(...Object.values(frames[id]).map(f=>f[5]))]));
// Read cast timestamps directly, including the second gust after slam resets.
function cue(e,t,hazards,p){
 if(e.i===2){
  for(const o of hazards){
   if(o.e===e&&o.kind==='bolt'&&t>=o.at&&t-o.at<.42)
    return t-o.at<.21?'throw':'release';
  }
  if(e.next>t&&e.next-t<.34&&Math.abs(e.x-p.x)<265&&Math.abs(e.y-p.y)<100)return 'charge';
 }
 if(e.i===3&&Math.abs(e.y-p.y)<40&&!(p.hit>t)&&Math.abs(e.x-p.x)<42)return 'crouch';
 if(e.i===8){
  let gathering=false;
  for(const o of hazards){
   if(o.e!==e||t>=o.end)continue;
   if(o.kind==='ring'&&t>=o.at&&t-o.at<.28)return 'cut';
   if(o.kind==='sound'&&o.at>t&&o.at-t<.49)gathering=true;
  }
  if(gathering)return 'lift';
 }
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
   if(signal==='throw'||contact)return 'attack';
   if(signal==='charge')return 'skill';
   if(signal==='release')return 'special';
   return !reduced&&Math.sin(12*t+e.start)<0?'move':'idle';
  case 3:
   if(contact)return 'attack';
   if(age>=.2&&age<.52)return 'special';
   if(signal==='crouch')return 'skill';
   return moving&&travel%16<7?'move':'idle';
  case 4:
   if(e.wind>t)return 'skill';
   if(e.rush>t)return 'special';
   if((e.rush>0&&t-e.rush<.18)||contact)return 'attack';
   return moving&&travel%48<22?'move':'idle';
  case 5:
  case 8:
   if(left>0&&e.charging)return left>.38?'attack':'special';
   if(signal==='cut')return 'attack';
   if(signal==='lift')return 'skill';
   if(left>0)return left>(e.i===5?.73:.63)?'move':'skill';
   if(e.impact>t||contact)return 'attack';
   return moving&&travel%(e.i===5?102:128)<(e.i===5?44:59)?'move':'idle';
 }
 return 'idle';
}
// A locked dash keeps its direction even if the player dodges past the actor.
function flip(e,t){
 return e.charging&&e.slam>t&&(e.to-e.from)*e.dir<0;
}
function spacing(e,p,w){
 if(e.i!==3||Math.abs(e.y-p.y)>90)return 0;
 const d=(p.x-e.x)*e.dir;
 if(d<0||d>93)return 0;
 return -e.dir*Math.min(w*.44,44)*Math.min(1,d/24,(93-d)/62);
}
function rise(e,t,name,w){
 if(e.i===2&&(name==='idle'||name==='move'))return w*.026*Math.cos(12*t+e.start);
 if(e.i===3&&name==='move')return w*.055*Math.sin(Math.PI*(e.travel%16)/7);
 if(name!=='special')return 0;
 if(e.i===3)return w*.089*Math.sin(Math.PI*(t-e.contactFX-.2)/.32);
 if(e.i===4)return w*.054*Math.abs(Math.sin(2*Math.PI*(e.rush-t)/.41));
 if(e.i>=5)return w*(e.i===8?.135:.065)*Math.sin(Math.PI*(e.slam-t)/.38);
 return 0;
}
function glint(c,x,y,r){
 c.fillStyle='#eaffff';c.beginPath();c.moveTo(x,y-r);
 for(let j=1;j<8;j++){
  const a=j*Math.PI/4,l=j%2?r*.22:r;
  c.lineTo(x+l*Math.sin(a),y-l*Math.cos(a));
 }
 c.closePath();c.fill();
}
// A tapered brushstroke for the curling air at the back of a stride.
function streak(c,x,y,len,bend,width,ink){
 c.fillStyle=ink;c.beginPath();c.moveTo(x,y);
 c.quadraticCurveTo(x+len*.45,y+bend,x+len,y-width);
 c.quadraticCurveTo(x+len*.52,y+bend+width*2,x,y);c.fill();
}
function accent(c,e,t,name,w){
 if(name==='down'||name==='hit'||name==='celebrate')return;
 const s=w/frames[e.i].idle[2],pulse=15+6*Math.sin(t*22);
 c.save();c.scale(s,s);
 if(name==='special'){
  for(let j=0;j<3;j++){
   const u=(t*3.8+j*.31)%1;
   c.globalAlpha=.87*Math.sin(u*Math.PI);
   streak(c,92+u*90,-38-j*45,136+57*u,14-j*14,6-j,'#bdffff');
  }
 }else if(name==='skill'){
  if(e.i===2)glint(c,-8,-230,pulse);
  if(e.i===4)glint(c,90,-187,pulse);
  if(e.i===5)glint(c,-23,-341,pulse);
  if(e.i===8)glint(c,-44,-267,pulse);
  if(e.i>=5){
   for(let j=0;j<5;j++){
    c.save();
    const u=(t*1.8+j*.2)%1;
    c.globalAlpha*=.9*Math.sin(u*Math.PI);
    c.scale(j%2?1:-1,1);
    streak(c,105+u*54,-14-u*159,110-68*u,26,6,'#a7edff');
    c.restore();
   }
  }
 }else if(e.i>=5&&name==='attack'&&e.charging&&e.slam>t){
  if(e.i===8)glint(c,-19,-177,pulse);
  else glint(c,-77,-134,pulse);
 }
 c.restore();
}
// Draw wind behind the creatures. The engine draws danger markers in front.
function wind(c,hazards,t,reduced,fx,cam,w){
 if(!fx?.ready())return;
 for(const o of hazards){
  const age=t-o.at;
  if(age<0||o.e.hp<=0||t>=o.end||o.x+o.r<cam||o.x-o.r>cam+w)continue;
  if(o.kind!=='ring'&&o.kind!=='dive')continue;
  const y=o.floorY??o.y??584,r=o.r,h=o.h;
  c.save();c.translate(o.x,y);
  if(o.kind==='ring'){
   c.scale(-Math.sign(o.v)||1,1);
   fx.rise(c,fx.resolve(o.e.i,'ring',o.e.skill),0,0,2*r,h*1.12,age,o.end-t,reduced);
   if(!reduced)for(let j=0;j<3;j++){
    const u=(age*4+j/3)%1;
    c.globalAlpha=Math.sin(u*Math.PI)*Math.min(1,8*(o.end-t));
    streak(c,-r*.75+u*r,-7-j*17,1.66*r,-11+j*7,2.4,'#bdffff');
   }
  }else{
   const u=reduced?.54:age/(o.end-o.at);
   for(let j=0;j<2;j++){
    c.scale(-1,1);
    fx.stamp(c,fx.resolve(o.e.i,'dive',o.e.skill),r*(.52+u*.38),0,r*1.05,h*.95,1-u*u,0,true);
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
return {ids,frames,names,create,pose,cue,spacing,rise,accent,wind,flip};
});
