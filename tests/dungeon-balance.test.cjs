const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const R=require('../records.js');
const ctx=vm.createContext({DumiRecords:R});
vm.runInContext(fs.readFileSync('regions.js','utf8')+'\nthis.B={forestFinalHP,forestMidHP,forestMobScale,forestEnemyArmor,forestIncomingDamage};',ctx);
vm.runInContext(fs.readFileSync('dumi-stats.js','utf8')+'\nthis.S=DumiStats;',ctx);
const B=ctx.B,S=ctx.S,grades=['easy','normal','hero','legend'];
const v=fs.readFileSync('v2/index.html','utf8');
vm.runInContext(v.slice(v.indexOf('function dungeonMobHP('),v.indexOf('function spawn(')),ctx);
test('41 stages: mobs, midbosses and final bosses have rising HP and every difficulty differs',()=>{
 for(const grade of grades)for(let n=0;n<=40;n++){
  const f=B.forestFinalHP(n,grade),m=B.forestMidHP(n,grade);
  assert.ok(f>m);
  if(n){assert.ok(f>B.forestFinalHP(n-1,grade));assert.ok(m>B.forestMidHP(n-1,grade));assert.ok(B.forestMobScale(n)>B.forestMobScale(n-1));}
  for(const i of [2,3,4])if(n)assert.ok(ctx.dungeonMobHP(i,B.forestMobScale(n),grade)>=ctx.dungeonMobHP(i,B.forestMobScale(n-1),grade));
  const prev=grades[grades.indexOf(grade)-1];
  if(prev){assert.ok(f>B.forestFinalHP(n,prev));assert.ok(m>B.forestMidHP(n,prev));}
 }
});
test('actual damage rises with stage and difficulty, defense decreases damage, health safety cap remains',()=>{
 for(const i of [2,3,4,5,8])for(const grade of grades)for(let n=0;n<=40;n++){
  const damage=B.forestIncomingDamage(9,grade,4,n,i,500);
  if(n)assert.ok(damage>=B.forestIncomingDamage(9,grade,4,n-1,i,500));
  if(n===40)assert.ok(damage>B.forestIncomingDamage(9,grade,4,0,i,500));
  assert.ok(B.forestIncomingDamage(9,grade,25,n,i,500)<=damage);
  assert.ok(B.forestIncomingDamage(9,grade,1e9,n,i,500)>0);
  const prev=grades[grades.indexOf(grade)-1];if(prev)assert.ok(damage>B.forestIncomingDamage(9,prev,4,n,i,500));
  assert.ok(B.forestIncomingDamage(100,grade,0,n,i,80)<80);
  assert.ok(B.forestEnemyArmor(n,i,grade)>=0&&B.forestEnemyArmor(n,i,grade)<=.17);
 }
 assert.match(v,/forestIncomingDamage\(points\*\(kind<5&&demovePart===3\?1\.15:kind<5&&demovePart===4\?1\.2:1\),difficulty,def,routeId,kind,maxHP\)/);
 assert.match(v,/forestEnemyArmor\(routeId,e.i,difficulty\)/);
});
test('each difficulty and stage gives more BP, and spawn/settlement use the same payout',()=>{
 for(const grade of grades)for(let n=0;n<=40;n++)for(const i of [2,5,8]){
  const [lo,hi]=R.enemyBPRange(n,i,grade);
  assert.equal(R.enemyBP(n,i,grade,()=>0),lo);
  assert.equal(R.enemyBP(n,i,grade,()=>.999999),hi);
  if(n)assert.ok(hi>R.enemyBPRange(n-1,i,grade)[1]);
  const prev=grades[grades.indexOf(grade)-1];if(prev)assert.ok(lo>R.enemyBPRange(n,i,prev)[0]);
 }
 assert.match(v,/DumiRecords.enemyBP\(routeId,e.i,difficulty\)/);
 assert.match(fs.readFileSync('game.js','utf8'),/r.kills\*DumiRecords.enemyBPRange\(forestId,8,state.difficulty\)\[1\]\+clearBP/);
});
test('natural player growth and allocated points both improve stats without consuming extra points',()=>{
 const a=S.initial({journeyXP:0}),r={journeyXP:39*R.stepXP,levelStats:{hp:3,atk:2,def:2,mp:1}},b=S.initial(r);
 assert.equal(a.hpBonus,0);assert.equal(b.hpBonus,108);assert.equal(b.baseAtk,7);assert.equal(b.baseDef,3.5);assert.equal(b.maxMp,110);
 assert.equal(b.stats.atk,2);assert.equal(b.stats.def,2);assert.equal(S.points(r).left,31);
});
