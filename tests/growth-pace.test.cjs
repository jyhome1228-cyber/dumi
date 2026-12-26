const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const R=require('../records.js'),field=fs.readFileSync('v2/index.html','utf8');
const grade=['easy','normal','hero','legend'],at=level=>({journeyXP:(level-1)*R.stepXP});
const ledger=(r,stage,g,part)=>R.routeXP(R.beginForestXP(r,stage,g),part);
test('XP preview agrees with settlement across every map, grade and level',()=>{
 for(let level=1;level<=60;level++)for(let n=0;n<41;n++)for(const g of grade)for(let part=1;part<=4;part++){
  const r=at(level),step=ledger(r,n,g,part),kills=[15,21,25,32][part-1];
  const preview=R.forestXPTarget(step,kills,part===4);
  const full=R.clearXP(r,n,g),prior=Math.round(full*.55);
  assert.equal(step.full,prior);
  if(part<4||level<=20)assert.equal(preview,part===4?prior:Math.floor(prior*kills/50));
  assert.equal(R.settleForestXP(r,step,kills,part===4?'cleared':'hunt').gain,preview);
  assert.equal(r.journeyXP,step.start+preview);
 }
});
test('Final region, level 59 reaches 60 in 80, 55, 30 or 24 wins with no other XP',()=>{
 for(const [i,g] of grade.entries()){
  const r=at(59),target=[80,55,30,24][i];
  for(let n=1;n<=target;n++){
   const step=ledger(r,40,g,4);
   R.settleForestXP(r,step,32,'cleared');
   assert.equal(R.journey(r).level,n===target?60:59);
  }
  assert.equal(R.journey(r).pct,'MAX');
 }
});
test('Partial kills keep their old amount, level-up cannot reprice a run, and the last XP is paid once',()=>{
 for(const result of ['dead','abandoned','cleared'])for(const target of [20,21,40,60]){
  const storage={setItem(){},getItem(){return null}},r=R.read(storage);
  r.journeyXP=(target-1)*R.stepXP-1;
  const step=ledger(r,12,'normal',4),base=step.start;
  const max=59*R.stepXP-base,cleared=Math.min(max,step.clear);
  for(let k=1;k<=32;k++){
   R.forestKillXP(r,step,k,storage);
   assert.equal(R.forestKillXP(r,step,k,storage),0);
  }
  const kills=Math.min(max,Math.floor(step.full*32/50));
  assert.equal(r.journeyXP-base,kills);
  const settled=R.settleForestXP(r,step,32,result);
  assert.equal(settled.gain,result==='cleared'?cleared:kills);
  assert.equal(r.journeyXP-base,settled.gain);
 }
});
test('The first expansion boss does not introduce a 55 percent HP cliff, other regions stay unchanged',()=>{
 const hp=vm.runInNewContext(fs.readFileSync('regions.js','utf8')+'\nforestFinalHP');
 assert.deepEqual([5,6,7,8,9].map(n=>hp(n,'normal')),[580,698,833,999,1202]);
 for(const g of grade)for(let n=6;n<=9;n++)assert.ok(hp(n,g)/hp(n-1,g)<1.36);
});
test('Forest protection revives once at level 20, never at 21 or in free play',()=>{
 for(const [heroLv,endless,expected] of [[20,false,true],[21,false,false],[20,true,false]]){
  const ctx=vm.createContext({heroLv,endless,clearedAt:null,t:2,p:{hp:100,hit:0,dir:1},shield:0,maxHP:100,
   visit:null,linked:false,receivedDamage:[],pulse(){},setTimeout(){},battleSound(){},
   document:{createElement:()=>({setAttribute(){}}),body:{append(){}}}});
  vm.runInContext(field.slice(field.indexOf('let forestProtectionAvailable='),field.indexOf("let scorePhase=")),ctx);
  ctx.receiveHit(100);
  assert.equal(ctx.p.hp,expected?50:0);
  if(expected){
   ctx.t+=2.4;ctx.receiveHit(100);assert.equal(ctx.p.hp,50);
   ctx.t+=.2;ctx.receiveHit(100);assert.equal(ctx.p.hp,0);
  }
 }
});
