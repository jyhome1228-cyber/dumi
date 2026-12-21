const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const game=fs.readFileSync('game.js','utf8'),village=fs.readFileSync('village.js','utf8');
const source=game.slice(game.indexOf('let pendingTownLevelUp='),game.indexOf('function recordRun(result)'));
function harness(){
 let now=0;const ctx={performance:{now:()=>now}};vm.createContext(ctx);vm.runInContext(source,ctx);
 return {ctx,tick(n){now=n}};
}
test('only genuine level advances trigger a one-time town celebration',()=>{
 const {ctx,tick}=harness();
 ctx.queueTownLevelUp({previous:5,level:5});assert.equal(ctx.hasTownLevelUp(),false);
 ctx.queueTownLevelUp({previous:5,level:6,name:'듀미'});
 assert.equal(ctx.hasTownLevelUp(),true);const j=ctx.takeTownLevelUp();
 assert.equal(j.previous,5);assert.equal(j.level,6);assert.equal(ctx.takeTownLevelUp(),null);
 tick(2401);assert.equal(ctx.hasTownLevelUp(),false);
});
test('continuous dungeon runs combine level changes and retain evolution',()=>{
 const {ctx}=harness();ctx.queueTownLevelUp({previous:19,level:20,name:'듀듀미',evolved:true});
 ctx.queueTownLevelUp({previous:20,level:21,name:'듀듀미'});
 const j=ctx.takeTownLevelUp();assert.equal(j.previous,19);assert.equal(j.level,21);assert.equal(j.evolved,true);
});
test('settlement queues before town reset and waits for visible town, defers quest dialogs',()=>{
 assert.match(game,/DumiRecords.finish\(records,state,result\);[^\n]*queueTownLevelUp\(state.journeyReward\)/);
 assert.match(village,/if\(can\(\)&&!document.hidden&&party.hasLevelUp/);
 assert.match(village,/townLevelReadyAt \|\|= now\+350/);
 assert.match(village,/party.hasLevelUp\?\.\(\)\|\|!can\(\)/);
 assert.match(game,/refresh:\(\)=>\{pendingTownLevelUp=null;townLevelUpUntil=0/);
});
