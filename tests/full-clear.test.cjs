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
 assert.match(engine,/\(huntOnly\|\|demovePart\?allFoesDefeated\(foes\):finalBoss.hp<=0\)/);
 assert.doesNotMatch(engine,/count\s*>=\s*huntGoal/);
});
test('all 164 variants match their field, mid-boss and final-boss encounter counts',()=>{
 const spawnLoop=engine.slice(engine.indexOf('for(let j=0;j<4;j++){',engine.indexOf('function spawn(x,f,i)')),engine.indexOf('let reviveAt=0'));
 for(let stage=0;stage<41;stage++)for(let part=1;part<=4;part++){
  const foes=[],floors=[[0,6200,584]],ctx={foes,floors,spawn:(x,f,i)=>foes.push({x,f,i}),moon:stage===5,sunset:stage===4,gold:stage===3,dew:stage===2,bloom:stage===1,zone:stage>=6,machine:stage>=31&&stage<=35,routeId:stage,demovePart:part,huntOnly:part<4,L:6200,mapTag:{}};
  const total=vm.runInNewContext(spawnLoop+';huntGoal',ctx);
  assert.equal(foes.filter(e=>e.i<5).length,[15,20,25,30][part-1]);
  assert.equal(foes.filter(e=>e.i===5).length,Number(part===2||part===4));
  assert.equal(foes.filter(e=>e.i===8).length,Number(part===4));
  assert.equal(total,foes.length);
 }
 assert.match(parent,/DumiDemove.counts\[part-1\]/);
});
test('successful hunting results always omit the unrelated next-region recommendation',()=>{
 assert.match(read('hub.js'),/if\(won&&state.hunting\)return/);
 assert.match(parent,/state.demovePart&&state.demovePart<4\?'다음 모험'/);
});
