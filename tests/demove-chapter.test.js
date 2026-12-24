'use strict';
const assert=require('node:assert/strict'), fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const root=path.resolve(__dirname,'..'), R=require('../records.js');
const village=fs.readFileSync(path.join(root,'village.js'),'utf8');
const code=village.slice(village.indexOf('const DumiDemove='),village.indexOf('// Only actionable tasks'));
const context=vm.createContext({DumiRecords:R,window:{},console});
const {D,M}=vm.runInContext(code+'\n;({D:DumiDemove,M:VillageMissions})',context);
const data=new Map(),storage={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)};
const r=R.read(storage);
assert.equal(D.maps.slice(0,6).length,6);assert.equal(D.maps.slice(0,6).flat().length,24);
assert.equal(new Set(D.maps.slice(0,6).flat()).size,24);assert.equal(D.quests.length,12);
assert.ok(D.quests.every(q=>q[2].length>20&&q[3].length>20));
assert.ok(M.ensureFirst(r,storage));assert.equal(r.firstForestQuest,'chapter1');
function finish(n,part,result='cleared'){
 const run={mapStage:n,demovePart:part,hunting:part<4,difficulty:'normal',time:12,kills:[15,21,25,32][part-1],count:1,level:1,forestLootBP:0,forestXP:R.beginForestXP(r,n,'normal')};
 M.run(r,run,part<4&&result==='cleared'?'hunt':result);R.finish(r,run,result);R.save(storage,r);
}
let i=0;
for(let n=0;n<6;n++){
 assert.equal(D.available(r,n,1),true,'part 1');assert.equal(D.available(r,n,2),false,'part 2 locked');
 if(n<5)assert.equal(D.available(r,n+1,1),false,'next region locked');
 for(let part=1;part<=4;part++){
  assert.equal(D.available(r,n,part),true);
  const quest=part===1||part===3;
  if(quest){const row=M.list(r).find(x=>x.chapter);assert.equal(row.id,'demove:'+i);assert.equal(row.stage,n);assert.equal(row.part,part);assert.equal(row.count,0);assert.ok(M.act(r,row.id,storage));assert.equal(M.act(r,row.id,storage),false,'no reward before completion');}
  finish(n,part,'dead');assert.equal(D.best(r,n,part,'normal'),0,'defeat never counts');
  finish(n,part);assert.ok(D.best(r,n,part,'normal')>0);
  if(part<4)assert.equal(R.stageCleared(r,n),false);
  if(quest){const row=M.list(r).find(x=>x.chapter);assert.equal(row.count,1);assert.ok(M.act(r,row.id,storage));assert.equal(M.act(r,row.id,storage),false,'duplicate reward blocked');i++;}
 }
 assert.equal(R.stageCleared(r,n),true);
}
assert.equal(i,12);assert.equal(r.villageMissions.demoveIndex,12);assert.equal(M.list(r).find(x=>x.chapter).id,'delmelve:0');
const saved=R.read(storage);assert.equal(saved.villageMissions.demoveIndex,12);assert.equal(Object.keys(saved.demoveTimes).length,24);
const migrated=R.read({getItem:()=>null});migrated.stageTimes={0:12};assert.equal(D.available(migrated,0,4),true);assert.equal(D.available(migrated,1,1),true);
const child=fs.readFileSync(path.join(root,'v2/index.html'),'utf8');
assert.match(child,/hasMid=demovePart\?demovePart===2\|\|demovePart===4/);
assert.match(child,/hasFinal=demovePart\?demovePart===4/);
assert.match(child,/count=\[15,20,25,30\]\[demovePart-1\]/);
assert.match(child,/huntOnly\|\|demovePart\?allFoesDefeated/);
console.log('PASS: 24 submaps, 12 story quests, prerequisite progression, failed/successful runs, claim idempotence, save/reload, legacy access, encounter config.');
