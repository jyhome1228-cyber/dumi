'use strict';
const assert=require('node:assert/strict'), fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const root=path.resolve(__dirname,'..'), R=require('../records.js');
const village=fs.readFileSync(path.join(root,'village.js'),'utf8');
const code=village.slice(village.indexOf('const DumiDemove='),village.indexOf('// Only actionable tasks'));
const context=vm.createContext({DumiRecords:R,window:{},console});
const {D,M}=vm.runInContext(code+'\n;({D:DumiDemove,M:VillageMissions})',context);
const data=new Map(),storage={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)};
const r=R.read(storage);
assert.equal(D.maps.slice(0,36).length,36);
assert.equal(D.maps.slice(31,36).flat().length,20);
assert.equal(new Set(D.maps.slice(0,36).flat()).size,144);
assert.equal(D.dugnesQuests.length,10);
assert.ok(D.dugnesQuests.every(q=>q[0]>=0&&q[0]<=3&&q[2].length>20&&q[3].length>20));
r.villageMissions={index:60,demoveIndex:12,delmelveIndex:10,terrariaIndex:10,moharnIndex:10,aureliaIndex:10,tethernIndex:10,active:true,count:1};
assert.equal(D.available(r,31,1),false);
assert.equal(M.list(r).some(x=>x.chapter===7),false);
function finish(n,part,result='cleared'){
 const run={mapStage:n,demovePart:part,hunting:part<4,difficulty:'normal',time:12,kills:[15,21,25,32][part-1],count:1,level:1,forestLootBP:0,forestXP:R.beginForestXP(r,n,'normal')};
 M.run(r,run,part<4&&result==='cleared'?'hunt':result);R.finish(r,run,result);R.save(storage,r);
}
for(let n=0;n<31;n++)finish(n,4);
r.journeyXP=R.stepXP*45;
let i=0;
for(let n=31;n<36;n++){
 assert.equal(D.available(r,n,1),true);assert.equal(D.available(r,n,2),false);
 if(n<35)assert.equal(D.available(r,n+1,1),false);
 for(let part=1;part<=4;part++){
  assert.equal(D.available(r,n,part),true);
  const quest=part===1||part===3;
  if(quest){
   const row=M.list(r).find(x=>x.chapter===7);
   assert.equal(row.id,'dugnes:'+i);assert.equal(row.stage,n);assert.equal(row.part,part);assert.equal(row.count,0);
   assert.ok(M.act(r,row.id,storage));assert.equal(M.act(r,row.id,storage),false);
   assert.equal(r.villageMissions.dugnesActive,true);
   assert.equal(r.villageMissions.demoveIndex,12);assert.equal(r.villageMissions.delmelveIndex,10);assert.equal(r.villageMissions.terrariaIndex,10);assert.equal(r.villageMissions.moharnIndex,10);assert.equal(r.villageMissions.aureliaIndex,10);assert.equal(r.villageMissions.tethernIndex,10);
  }
  finish(n,part,'dead');assert.equal(D.best(r,n,part,'normal'),0);
  finish(n,part);assert.ok(D.best(r,n,part,'normal')>0);
  if(part<4)assert.equal(R.stageCleared(r,n),false);
  if(quest){
   const row=M.list(r).find(x=>x.chapter===7);
   assert.equal(row.count,1);
   const bp=r.bp;assert.ok(M.act(r,row.id,storage));assert.equal(r.bp,bp+150);
   assert.equal(M.act(r,row.id,storage),false);i++;
  }
  if(n===35&&part===3){assert.equal(M.list(r).some(x=>x.id.startsWith('story:')),false)}
 }
 assert.equal(R.stageCleared(r,n),true);
}
assert.equal(i,10);assert.equal(r.villageMissions.dugnesIndex,10);
assert.equal(M.list(r).find(x=>x.chapter).id,'teator:0');assert.equal(M.list(r).some(x=>x.id.startsWith('story:')),false);
R.save(storage,r);
const saved=R.read(storage);assert.equal(saved.villageMissions.dugnesIndex,10);assert.equal(R.stageCleared(saved,35),true);
assert.equal(Object.keys(saved.demoveTimes).filter(k=>Number(k.split('-')[0])>=31).length,20);
const legacy=R.read({getItem:()=>null});legacy.clearedStages=20;legacy.stageTimes={21:12,22:12,23:12,24:12,25:12,26:12,27:12,28:12,29:12,30:12,31:12,32:12,33:12,34:12,35:12};legacy.journeyXP=R.stepXP*50;legacy.villageMissions={index:74,demoveIndex:12,delmelveIndex:10,terrariaIndex:10,moharnIndex:10,aureliaIndex:10,tethernIndex:10,active:false,count:0};
assert.equal(D.available(legacy,35,4),true);assert.equal(M.list(legacy).find(x=>x.chapter===7).count,1);
for(let j=0;j<10;j++){const id='dugnes:'+j;assert.ok(M.act(legacy,id,storage));assert.ok(M.act(legacy,id,storage));}
assert.equal(M.list(legacy).find(x=>x.chapter).id,'teator:0');assert.equal(legacy.villageMissions.index,74);
const child=fs.readFileSync(path.join(root,'v2/index.html'),'utf8');
assert.ok(child.includes('routeId<41&&'));assert.ok(child.includes("revision='teatorChapter8'"));
assert.ok(child.includes('kind<5&&demovePart===3?1.15:kind<5&&demovePart===4?1.2:1'));
const game=fs.readFileSync(path.join(root,'game.js'),'utf8');assert.ok(game.includes("n<41&&!DumiDemove.part(route)"));assert.ok(game.includes('CHAPTER 07 COMPLETE'));
// Execute encounter construction from the actual battle frame with synthetic floors and spawn targets.
const encounter=child.slice(child.indexOf('if(demovePart){const count=[15,20,25,30]'),child.indexOf('let reviveAt=0'));
for(let routeId=31;routeId<=35;routeId++)for(let demovePart=1;demovePart<=4;demovePart++){
 const ctx={routeId,demovePart,huntOnly:demovePart<4,L:6200,foes:Array.from({length:37},(_,i)=>({id:i,i:2})),mapTag:{},spawn(x,f,i){ctx.foes.push({x,f,i})}};
 const out=vm.runInNewContext(encounter+';({field:foes.filter(e=>e.i<5).length,mid:foes.filter(e=>e.i===5).length,final:foes.filter(e=>e.i===8).length,total:huntGoal})',ctx);
 assert.equal(out.field,[15,20,25,30][demovePart-1]);
 assert.equal(out.mid,Number(demovePart===2||demovePart===4));
 assert.equal(out.final,Number(demovePart===4));assert.equal(out.total,out.field+out.mid+out.final);
}
console.log('PASS: 20 submaps, 10 NPC quests, sequential gates, defeats, reward claim, save/reload, chapter transition, legacy stage access and battle encounter counts.');
