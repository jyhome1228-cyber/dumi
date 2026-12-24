'use strict';
const assert=require('node:assert/strict'), fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const root=path.resolve(__dirname,'..'), R=require('../records.js');
const village=fs.readFileSync(path.join(root,'village.js'),'utf8');
const code=village.slice(village.indexOf('const DumiDemove='),village.indexOf('// Only actionable tasks'));
const context=vm.createContext({DumiRecords:R,window:{},console});
const {D,M}=vm.runInContext(code+'\n;({D:DumiDemove,M:VillageMissions})',context);
const data=new Map(),storage={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)};
const r=R.read(storage);
assert.equal(D.maps.slice(0,11).length,11);
assert.equal(D.maps.slice(6,11).flat().length,20);
assert.equal(new Set(D.maps.slice(0,11).flat()).size,44);
assert.equal(D.delmelveQuests.length,10);
assert.ok(D.delmelveQuests.every(q=>q[0]>=0&&q[0]<=3&&q[2].length>20&&q[3].length>20));
r.villageMissions={index:10,demoveIndex:12,active:true,count:1};
assert.equal(D.available(r,6,1),false);
assert.equal(M.list(r).some(x=>x.chapter===2),false);
function finish(n,part,result='cleared'){
 const run={mapStage:n,demovePart:part,hunting:part<4,difficulty:'normal',time:12,kills:[15,21,25,32][part-1],count:1,level:1,forestLootBP:0,forestXP:R.beginForestXP(r,n,'normal')};
 M.run(r,run,part<4&&result==='cleared'?'hunt':result);R.finish(r,run,result);R.save(storage,r);
}
for(let n=0;n<6;n++)finish(n,4);
let i=0;
for(let n=6;n<11;n++){
 assert.equal(D.available(r,n,1),true);assert.equal(D.available(r,n,2),false);
 if(n<10)assert.equal(D.available(r,n+1,1),false);
 for(let part=1;part<=4;part++){
  assert.equal(D.available(r,n,part),true);
  const quest=part===1||part===3;
  if(quest){
   const row=M.list(r).find(x=>x.chapter===2);
   assert.equal(row.id,'delmelve:'+i);assert.equal(row.stage,n);assert.equal(row.part,part);assert.equal(row.count,0);
   assert.ok(M.act(r,row.id,storage));assert.equal(M.act(r,row.id,storage),false);
   assert.equal(r.villageMissions.delmelveActive,true);assert.equal(r.villageMissions.demoveIndex,12);
  }
  finish(n,part,'dead');assert.equal(D.best(r,n,part,'normal'),0);
  finish(n,part);assert.ok(D.best(r,n,part,'normal')>0);
  if(part<4)assert.equal(R.stageCleared(r,n),false);
  if(quest){
   const row=M.list(r).find(x=>x.chapter===2);
   assert.equal(row.count,1);
   const bp=r.bp;assert.ok(M.act(r,row.id,storage));assert.equal(r.bp,bp+150);
   assert.equal(M.act(r,row.id,storage),false);i++;
  }
  if(n===10&&part===3){assert.equal(M.list(r).some(x=>x.id.startsWith('story:')),false)}
 }
 assert.equal(R.stageCleared(r,n),true);
}
assert.equal(i,10);assert.equal(r.villageMissions.delmelveIndex,10);
assert.equal(M.list(r).find(x=>x.chapter).id,'terraria:0');
r.journeyXP=R.stepXP*20;assert.equal(M.list(r).some(x=>x.id.startsWith('story:')),false);
R.save(storage,r);
const saved=R.read(storage);assert.equal(saved.villageMissions.delmelveIndex,10);
assert.equal(Object.keys(saved.demoveTimes).filter(k=>Number(k.split('-')[0])>=6).length,20);
const legacy=R.read({getItem:()=>null});legacy.clearedStages=10;legacy.villageMissions={index:30,demoveIndex:12,active:false,count:0};
assert.equal(D.available(legacy,10,4),true);assert.equal(M.list(legacy).find(x=>x.chapter===2).count,1);
for(let j=0;j<10;j++){const id='delmelve:'+j;assert.ok(M.act(legacy,id,storage));assert.ok(M.act(legacy,id,storage));}
legacy.journeyXP=R.stepXP*25;assert.equal(M.list(legacy).find(x=>x.chapter).id,'terraria:0');assert.equal(legacy.villageMissions.index,30);
const child=fs.readFileSync(path.join(root,'v2/index.html'),'utf8');
assert.ok(child.includes('routeId<16&&'));assert.ok(child.includes("revision='terrariaChapter3'"));
const game=fs.readFileSync(path.join(root,'game.js'),'utf8');assert.ok(game.includes("n<16&&!DumiDemove.part(route)"));assert.ok(game.includes('CHAPTER 02 COMPLETE'));
console.log('PASS: 20 submaps, 10 NPC quests, sequential gates, defeats, reward claim, save/reload, chapter transition and legacy stage access.');
