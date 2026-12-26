const test=require('node:test');
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const vm=require('node:vm');
const field=readFileSync('v2/index.html','utf8');
function scene(opts={}){
 const ctx=vm.createContext({t:4,hazards:[],routeId:0,gold:false,frost:false,sunset:false,sea:false,dew:false,brook:false,
  clamp:(v,min,max)=>Math.min(max,Math.max(min,v)),...opts});
 const extract=(from,to)=>{
  const start=field.indexOf(from),end=field.indexOf(to,start+1);
  assert.ok(start>=0&&end>start,from);
  return field.slice(start,end);
 };
 vm.runInContext(extract('const bossContactRadius=67','function sunsetFight(')+
  extract('function hazardRadius(','function activeEdges(')+
  ['moonTick','goldTick','fireTick','waterTick','tickGarden'].map(fn=>extract('function '+fn+'(','\nfunction ')).join('\n'),ctx);
 return ctx;
}
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,a+' ≠ '+b);
test('Telegraphs follow the current windup and block incidental contact until the dash',()=>{
 const world=scene(),e={i:8,slam:5.05,next:5.1,lunge:true};
 world.updateBossTiming(e,0);
 assert.equal(world.bossProgress(e),0);
 world.t=4.525;near(world.bossProgress(e),.5);
 assert.equal(world.bossCanTouch(e),false);
 world.t=5.05;assert.ok(world.bossCanTouch(e));
 e.slam=0;world.updateBossTiming(e,5.05);
 assert.equal(world.bossCanTouch(e),false);near(e.next,5.61);
 world.t=5.62;assert.ok(world.bossCanTouch(e));
});
test('The time boss indicates the next numbered impact instead of the last',()=>{
 const e={i:8,skill:0,slam:5.87,next:7.4};
 const world=scene({routeId:12,hazards:[{e,number:1,start:4,at:5},{e,number:2,start:4.43,at:5.43}]});
 world.updateBossTiming(e,0);world.t=4.9;near(world.bossProgress(e),.9);
 world.t=5.02;near(world.bossProgress(e),.59);
});
test('Recovery starts after the second shock wave, lingering fields or the returning wave',()=>{
 for(const [kind,brook,at,end,opens] of [['sound',false,4.76,5.02,5.54],['wave',true,4,5.6,5.6],['wave',false,4.88,6.43,5.66],['storm',false,4,5.3,5.3]]){
  const e={i:8,slam:0,next:4.2},world=scene({brook,hazards:[{e,kind,at,end},{e:{},kind:'storm',at:6,end:11}]});
  world.updateBossTiming(e,4);near(e.counterAt,opens);near(e.recoverUntil,opens+.56);near(e.next,e.recoverUntil);
 }
});
test('The linked rush does not advertise a counter between strikes',()=>{
 const world=scene({routeId:18}),e={i:8,slam:0,next:4.18,skill:2};
 world.updateBossTiming(e,4);
 near(e.next,4.18);assert.equal(e.counterAt,0);
});
test('Both sides of the warning match the damage boundary, including inverted safe zones',()=>{
 for(const [fn,flags,o,radius] of [
  ['goldTick',{gold:true},{kind:'fire'},66],['goldTick',{frost:true},{kind:'ice'},66],
  ['tickGarden',{},{kind:'pollen'},68],['waterTick',{dew:true},{kind:'wave'},62],
  ['waterTick',{sea:true},{kind:'eddy'},100],['moonTick',{},{kind:'clock',r:74},74],
  ['moonTick',{},{kind:'sanctuary',r:88},88],['fireTick',{},{kind:'steam',r:101},101]
 ]){
  let hits=0;
  const ctx=scene({...flags,incomingFrom:()=>1,receiveHit:()=>hits++});
  const hazard={x:1000,y:584,h:130,e:{i:8,hp:30},at:4,end:5,...o};
  ctx.hazards=[hazard];assert.equal(ctx.hazardRadius(hazard),radius);
  for(const side of [-1,1])for(const offset of [-1,1]){
   ctx.p={x:1000+side*(radius+offset),y:584,hit:0,dash:0};hits=0;
   ctx.t=3.99;ctx[fn](.012);assert.equal(hits,0);
   ctx.t=4;ctx[fn](.012);assert.equal(hits,Number(o.kind==='sanctuary'?offset>0:offset<0),o.kind);
  }
 }
});
