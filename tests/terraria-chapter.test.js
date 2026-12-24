'use strict';
const assert=require('node:assert/strict'), fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const root=path.resolve(__dirname,'..'), R=require('../records.js');
const village=fs.readFileSync(path.join(root,'village.js'),'utf8');
const code=village.slice(village.indexOf('const DumiDemove='),village.indexOf('// Only actionable tasks'));
const context=vm.createContext({DumiRecords:R,window:{},console});
const {D,M}=vm.runInContext(code+'\n;({D:DumiDemove,M:VillageMissions})',context);
const data=new Map(),storage={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)};
const r=R.read(storage);
assert.equal(D.maps.slice(0,16).length,16);
assert.equal(D.maps.slice(11,16).flat().length,20);
assert.equal(new Set(D.maps.slice(0,16).flat()).size,64);
assert.equal(D.terrariaQuests.length,10);
assert.ok(D.terrariaQuests.every(q=>q[0]>=0&&q[0]<=3&&q[2].length>20&&q[3].length>20));
r.villageMissions={index:20,demoveIndex:12,delmelveIndex:10,active:true,count:1};
assert.equal(D.available(r,11,1),false);
assert.equal(M.list(r).some(x=>x.chapter===3),false);
function finish(n,part,result='cleared'){
 const run={mapStage:n,demovePart:part,hunting:part<4,difficulty:'normal',time:12,kills:[15,21,25,32][part-1],count:1,level:1,forestLootBP:0,forestXP:R.beginForestXP(r,n,'normal')};
 M.run(r,run,part<4&&result==='cleared'?'hunt':result);R.finish(r,run,result);R.save(storage,r);
}
for(let n=0;n<11;n++)finish(n,4);
r.journeyXP=R.stepXP*20;
let i=0;
for(let n=11;n<16;n++){
 assert.equal(D.available(r,n,1),true);assert.equal(D.available(r,n,2),false);
 if(n<15)assert.equal(D.available(r,n+1,1),false);
 for(let part=1;part<=4;part++){
  assert.equal(D.available(r,n,part),true);
  const quest=part===1||part===3;
  if(quest){
   const row=M.list(r).find(x=>x.chapter===3);
   assert.equal(row.id,'terraria:'+i);assert.equal(row.stage,n);assert.equal(row.part,part);assert.equal(row.count,0);
   assert.ok(M.act(r,row.id,storage));assert.equal(M.act(r,row.id,storage),false);
   assert.equal(r.villageMissions.terrariaActive,true);
   assert.equal(r.villageMissions.demoveIndex,12);assert.equal(r.villageMissions.delmelveIndex,10);
  }
  finish(n,part,'dead');assert.equal(D.best(r,n,part,'normal'),0);
  finish(n,part);assert.ok(D.best(r,n,part,'normal')>0);
  if(part<4)assert.equal(R.stageCleared(r,n),false);
  if(quest){
   const row=M.list(r).find(x=>x.chapter===3);
   assert.equal(row.count,1);
   const bp=r.bp;assert.ok(M.act(r,row.id,storage));assert.equal(r.bp,bp+150);
   assert.equal(M.act(r,row.id,storage),false);i++;
  }
  if(n===15&&part===3){assert.equal(M.list(r).some(x=>x.id.startsWith('story:')),false)}
 }
 assert.equal(R.stageCleared(r,n),true);
}
assert.equal(i,10);assert.equal(r.villageMissions.terrariaIndex,10);
assert.equal(M.list(r).find(x=>x.chapter).id,'moharn:0');assert.equal(M.list(r).some(x=>x.id.startsWith('story:')),false);
R.save(storage,r);
const saved=R.read(storage);assert.equal(saved.villageMissions.terrariaIndex,10);
assert.equal(Object.keys(saved.demoveTimes).filter(k=>Number(k.split('-')[0])>=11).length,20);
const legacy=R.read({getItem:()=>null});legacy.clearedStages=15;legacy.journeyXP=R.stepXP*25;legacy.villageMissions={index:40,demoveIndex:12,delmelveIndex:10,active:false,count:0};
assert.equal(D.available(legacy,15,4),true);assert.equal(M.list(legacy).find(x=>x.chapter===3).count,1);
for(let j=0;j<10;j++){const id='terraria:'+j;assert.ok(M.act(legacy,id,storage));assert.ok(M.act(legacy,id,storage));}
assert.equal(M.list(legacy).find(x=>x.chapter).id,'moharn:0');assert.equal(legacy.villageMissions.index,40);
const child=fs.readFileSync(path.join(root,'v2/index.html'),'utf8');
assert.ok(child.includes('routeId<26&&'));assert.ok(child.includes("revision='aureliaChapter5'"));
assert.ok(child.includes('kind<5&&demovePart===3?1.15:kind<5&&demovePart===4?1.2:1'));
const game=fs.readFileSync(path.join(root,'game.js'),'utf8');assert.ok(game.includes("n<26&&!DumiDemove.part(route)"));assert.ok(game.includes('CHAPTER 03 COMPLETE'));
console.log('PASS: 20 submaps, 10 NPC quests, sequential gates, defeats, reward claim, save/reload, chapter transition and legacy stage access.');
