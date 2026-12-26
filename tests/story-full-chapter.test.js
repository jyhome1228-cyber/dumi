'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const R=require('../records.js'),E=require('../equipment.js');
const code=fs.readFileSync('village.js','utf8');
const context=vm.createContext({DumiRecords:R,window:{DumiEquipment:E},console});
const {D,M}=vm.runInContext(code.slice(code.indexOf('const DumiDemove='),code.indexOf('// Only actionable tasks'))+'\n;({D:DumiDemove,M:VillageMissions})',context);
test('all 82 real equipment rewards, BP/EXP and NPC priorities persist exactly once',()=>{
 const cache=new Map(),storage={getItem:k=>cache.get(k)||null,setItem:(k,v)=>cache.set(k,v)},r=R.read(storage);
 r.journeyXP=48*R.stepXP;r.firstForestQuest='claimed';
 let claims=0,bpTotal=0,xpTotal=0,materials=0;
 for(let n=0;n<41;n++)for(let p=1;p<=4;p++){
  assert.ok(D.available(r,n,p));if(p<4)assert.equal(D.available(r,n,p+1),false);
  assert.equal(D.prerequisite(r,n,p),'');
  if(p<4)assert.equal(D.prerequisite(r,n,p+1),D.code(n,p));
  if(p===4&&n<40)assert.equal(D.prerequisite(r,n+1,1),D.code(n,4));
  assert.equal(D.chapterGate(r),p===4&&n>0&&n%5===0?n:-1);
  const isQuest=p===1||p===3;
  if(isQuest){
   const row=M.list(r).find(x=>x.chapter);
   assert.equal(row.stage,n);assert.equal(row.part,p);assert.equal(row.count,0);
   assert.ok(row.speech.length>20&&row.completion.length>20);
   assert.equal(row.items.length,2);
   for(const [id,count] of row.items){assert.ok(E.itemInfo(id).name);assert.equal(count,1)}
   const recurring={owner:row.owner,id:'daily',active:true,count:5,goal:1};
   assert.equal(M.indicator([recurring,...M.list(r)],row.owner).task.id,row.id);
   assert.equal(M.indicator([recurring,...M.list(r)],row.owner).status,'new');
   const before=r.bp;assert.ok(M.act(r,row.id,storage));assert.equal(r.bp,before);assert.equal(M.act(r,row.id,storage),false);
  }
  const run={mapStage:n,demovePart:p,hunting:p<4,difficulty:'normal',time:15,kills:[15,21,25,32][p-1],count:0,level:49,forestLootBP:0,forestXP:R.beginForestXP(r,n,'normal')};
  M.run(r,run,p<4?'hunt':'cleared');R.finish(r,run,'cleared');assert.ok(R.save(storage,r));
  if(isQuest){
   const row=M.list(r).find(x=>x.chapter),before={bp:r.bp,xp:R.journey(r).total,bag:{...r.fieldBag}};
   assert.equal(row.count,1);assert.equal(M.indicator(M.list(r),row.owner).status,'complete');
   assert.ok(M.act(r,row.id,storage));assert.equal(r.bp,before.bp+row.bp);assert.equal(R.journey(r).total,before.xp+row.xp);
   for(const [id,count] of row.items){assert.equal(r.fieldBag[id],(before.bag[id]||0)+count);materials+=count}
   const saved=R.read(storage);assert.equal(saved.bp,r.bp);assert.equal(saved.journeyXP,r.journeyXP);assert.equal(M.act(r,row.id,storage),false);
   bpTotal+=row.bp;xpTotal+=row.xp;claims++;
  }
 }
 assert.equal(claims,82);assert.equal(materials,164);assert.equal(bpTotal,12250);
 assert.ok(xpTotal>0);assert.equal(Object.keys(r.demoveTimes).length,164);
 assert.equal(D.chapterGate(r),-1);assert.equal(D.storyComplete(r),true);assert.ok(D.finishEnding(r,storage));assert.equal(R.read(storage).storyEndingSeen,true);
 console.log(JSON.stringify({claims,bpTotal,xpTotal,materials,submaps:164}));
});
test('prohibited UI term absent from game source',()=>{
 for(const file of ['game.js','village.js','guardians.js','game/index.html','v2/index.html'])assert.doesNotMatch(fs.readFileSync(file,'utf8'),new RegExp(String.fromCharCode(54644,44552)));
});

test('level requirement remains explicit on the intended map rather than silently redirecting',()=>{
 const game=fs.readFileSync('game.js','utf8'),i=game.indexOf('function stageLockText('),ctx=vm.createContext({DumiRecords:R,records:{journeyXP:13*R.stepXP}});
 vm.runInContext(game.slice(i,game.indexOf('function renderStages(',i)),ctx);
 assert.equal(ctx.stageLockText(26),'현재 Lv.14 · Lv.15부터 입장 가능');
 assert.ok(code.includes("if(!DumiRecords.stageAvailable(records,stage)){if(talk.open)talk.close();return openRouteAtlas(stage,x.difficulty||'normal',false,DumiDemove.target(records,stage,x.part))}"));
});

test('three town level boundaries, quest routing and saved choice are safe for legacy profiles',()=>{
 const r={journeyXP:0};
 const chapters=Array.from({length:8},(_,i)=>({chapter:i===0?true:i+1,id:'chapter:'+i}));
 assert.deepEqual(chapters.map(x=>M.preferredTown(x)),[0,0,0,0,1,1,2,2]);
 for(const [level,expected] of [[1,0],[19,0],[20,1],[39,1],[40,2],[60,2]]){
  r.journeyXP=(level-1)*R.stepXP;
  assert.equal(M.highestTown(r),expected);
  for(const row of chapters)assert.equal(M.townOf(r,row),Math.min(expected,M.preferredTown(row)));
  for(const row of [{id:'growth:0',guide:true},{id:'growth:2',guide:true},{id:'growth:4',guide:true},{id:'day1'},{id:'week1'},{id:'week8',gearMission:true}]){
   assert.equal(M.townOf(r,row),Math.min(expected,M.preferredTown(row)));
  }
  r.villageTown=2;assert.equal(M.currentTown(r),expected===2?2:0);
 }
 r.villageTown=1;assert.equal(M.currentTown(r),1);r.villageTown=99;assert.equal(M.currentTown(r),0);
 const counts=[12,10,10,10,10,10,10,10].reduce((a,n,i)=>(a[M.preferredTown(chapters[i])]+=n,a),[0,0,0]);
 assert.deepEqual(counts,[42,20,20]);
});
