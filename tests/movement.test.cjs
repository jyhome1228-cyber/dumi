// Exercise movement with the actual platform generator, steering, collision and gravity.
// No renderer, timers, save or combat RNG. The browser test also checks actual pickups.
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const {resolve}=require('node:path');
const read=file=>readFileSync(resolve(__dirname,'..',file),'utf8');
const field=read('v2/index.html');
function section(from,to){
 const a=field.indexOf(from),b=field.indexOf(to,a+1);
 assert.ok(a>=0&&b>a,'Missing field logic '+from);
 return field.slice(a,b);
}

const createField=new Function(read('regions.js')+'\n'+`
return (routeId,demovePart)=>{
 let t=1,paused=false,hiddenScene=null,askingExit=false,visit=null,endless=false,ready=true;
 let joyPointer=null,joyX=0,autoHunt=false,clearedAt=null,downAt=-1,lastRight=-Infinity,haste=0;
 const keys=new Set(),mapTag={},loot=[],reach=165;
 const huntOnly=demovePart<4,zone=newMaps[routeId],machine=routeId>=31&&routeId<=35;
 const base=zone?.base??routeId,moon=base===5,sunset=base===4,gold=base===3,dew=base===2,bloom=!!base;
 const L=6000,floors=[[0,L,584]],foes=[],p={hp:100,dash:0};
 const spawn=(x,f,i)=>foes.push({x,f,i,hp:1,y:f[2]});
 const eligible=e=>e.hp>0&&(e!==finalBoss||!mid.hp),giant=()=>false,syncAuto=()=>{};
 ${section('for(let j=0;j<4;j++){\n let a=j*1250','let reviveAt=0')}
 ${section('function setHunt(enabled){','for(const button of [huntDesktop,huntAuto])')}
 ${section('function dropPlatform(){','function press(k){')}
 ${section('let huntTarget=null,huntCheckAt=0','const hazards=[]')}
 ${section('function canStrike(e,width,height){','function ultimateTargets')}
 function tick(dt){
  t+=dt;
  ${section(' huntDirection=huntTick()',' if(p.rush>t){')}
  ${section(' const wasAir=!p.floor',' const idleMp=')}
 }
 mid.hp=0;
 function reset(f,x){
  setHunt(false);foes.length=0;loot.length=0;keys.clear();
  Object.assign(p,{x,y:f[2],v:0,jumps:0,floor:f,drop:0,slow:0});
 }
 function approach(f,side,slow,item,fromGround){
  reset(fromGround?floors[0]:f,(f[0]+f[1])/2);
  p.slow=slow?t+30:0;
  const edge=side<0?f[0]:f[1],y=f[2];
  const drop={x:edge,dx:side*87,y,i:16,prize:0};
  const foe={x:edge-side*30,y,f,hp:1,i:3};
  if(item)loot.push(drop);else foes.push(foe);
  setHunt(true);
  let reversals=0,lastDir=0;
  for(let i=0;i<700;i++){
   tick(.012);
   if(lastDir&&huntDirection&&lastDir!==huntDirection)reversals++;
   if(huntDirection)lastDir=huntDirection;
   if(item?Math.hypot(p.x-drop.x-drop.dx,p.y-y)<=113:canStrike(foe,reach,110))return reversals;
  }
  return Infinity;
 }
 return {floors,approach,reset,p,keys,tick,dropPlatform,tryFieldJump};
}`)();

test('Leaving a platform consumes the ground jump until landing',()=>{
 const {floors,p,reset,keys,tick,dropPlatform,tryFieldJump}=createField(0,1);
 for(const mode of ['jump','drop','walk']){
  reset(floors[1],floors[1][0]+1);
  if(mode==='jump')assert.ok(tryFieldJump());
  if(mode==='drop')dropPlatform();
  if(mode==='walk')keys.add('ArrowLeft');
  for(let i=0;i<18;i++)tick(.012);
  keys.clear();
  assert.equal(p.floor,null,mode);
  assert.equal(p.jumps,1,mode);
  assert.ok(tryFieldJump(),mode);
  tick(.012);
  const velocity=p.v;
  assert.equal(tryFieldJump(),false,mode);
  assert.equal(p.v,velocity);
  for(let i=0;i<140;i++)tick(.012);
  assert.ok(p.floor,mode);
  assert.equal(p.jumps,0);
 }
});

test('Reach enemies and items at both ends of every ledge, with and without slow',()=>{
 for(let map=0;map<41;map++)for(let part=1;part<=4;part++){
  const {floors,approach}=createField(map,part);
  assert.ok(floors.length>1);
  for(const f of floors.slice(1))for(const fromGround of [false,true])for(const side of [-1,1])for(const slow of [false,true])for(const item of [false,true]){
   const reversals=approach(f,side,slow,item,fromGround);
   assert.ok(reversals<=4,JSON.stringify({map,part,f,side,slow,item,fromGround,reversals}));
  }
 }
});
