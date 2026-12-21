const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const read=f=>fs.readFileSync(f,'utf8');
const engine=read('v2/index.html'), parent=read('game.js');
const ctx=vm.createContext({});
vm.runInContext(engine.slice(engine.indexOf('function remainingFoes('),engine.indexOf('let clearSlowUntil=')),ctx);
test('all living monsters, mid-bosses, and summoned foes must be defeated before hunt-route victory',()=>{
 const foes=[{hp:2},{hp:4},{hp:0},{hp:0,summoned:true}];
 assert.equal(ctx.remainingFoes(foes),2);
 assert.equal(ctx.allFoesDefeated(foes),false);
 foes[0].hp=0; assert.equal(ctx.allFoesDefeated(foes),false);
 foes[1].hp=0; foes[3].hp=1;assert.equal(ctx.allFoesDefeated(foes),false);
 foes[3].hp=0;assert.equal(ctx.allFoesDefeated(foes),true);
 assert.equal(ctx.allFoesDefeated(foes,true),false);
 assert.equal(ctx.allFoesDefeated([]),false);
 assert.match(engine,/won:dungeonComplete\(\)&&paused/);
 assert.match(engine,/huntOnly\?allFoesDefeated\(foes\):finalBoss.hp<=0/);
 assert.doesNotMatch(engine,/count\s*>=\s*huntGoal/);
});
test('all dungeon variants have a matching displayed and actual initial monster total',()=>{
 const spawnLoop=engine.slice(engine.indexOf('for(let j=0;j<4;j++){',engine.indexOf('function spawn(x,f,i)')),engine.indexOf('const arena=[5000,L,584]'));
 const total=Number(parent.match(/const FOREST_HUNT_TOTAL=(\d+)/)[1]);
 for(let stage=0;stage<41;stage++){
  const foes=[],floors=[[0,6000,584]];
  vm.runInNewContext(spawnLoop,{foes,floors,spawn:(...args)=>foes.push(args),moon:stage===5,sunset:stage===4,gold:stage===3,dew:stage===2,bloom:stage===1,zone:stage>=6,machine:stage>=31&&stage<=35,routeId:stage,huntOnly:true,L:6000});
  assert.equal(foes.length,total);
 }
 assert.match(parent,/FOREST_HUNT_TOTAL\+'마리 전부 처치'/);
});
test('successful hunting results always omit the unrelated next-region recommendation',()=>{
 assert.match(read('hub.js'),/if\(won&&state.hunting\)return/);
 assert.match(parent,/state.hunting\?'Boss Challenge':'Next Dungeon'/);
});
