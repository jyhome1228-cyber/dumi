const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const R=require('../records.js'), grades=['easy','normal','hero','legend'];
const at=level=>({journeyXP:(level-1)*R.stepXP});
test('every one of 41 stages and four difficulties has increasing experience through level 59',()=>{
 for(let lv=1;lv<=59;lv++){
  const r=at(lv);
  for(let stage=0;stage<=40;stage++){
   let last=0;
   for(const grade of grades){
    const xp=R.clearXP(r,stage,grade);
    assert.ok(xp>last,`Lv.${lv} stage ${stage} ${grade} must increase`);
    if(stage)assert.ok(xp>R.clearXP(r,stage-1,grade));
    last=xp;
   }
  }
 }
 for(const grade of grades)assert.equal(R.clearXP(at(60),40,grade),0);
});
test('late game retains intended pace at final stage and pays less for old maps',()=>{
 for(const [grade,runs] of [['normal',55],['hero',30],['legend',24]]){
  assert.ok(Math.abs(R.stepXP/R.clearXP(at(59),40,grade)-runs)<.01);
  assert.ok(R.clearXP(at(59),0,grade)<R.clearXP(at(59),40,grade)/2);
 }
});
test('entry XP quote matches per-kill and completion ledger without double-paying or changing at level-up',()=>{
 const storage={setItem(){},getItem(){return null}},r=R.read(storage);r.journeyXP=R.stepXP-10;
 const expected=R.clearXP(r,5,'legend'),ledger=R.beginForestXP(r,5,'legend');
 assert.equal(ledger.full,expected);
 const start=r.journeyXP;
 let paid=0;
 for(let kill=1;kill<=37;kill++)paid+=R.forestKillXP(r,ledger,kill,storage);
 assert.ok(R.journey(r).level>1);
 assert.equal(paid,Math.floor(expected*37/50));
 assert.equal(R.forestKillXP(r,ledger,37,storage),0);
 const settled=R.settleForestXP(r,ledger,37,'cleared');
 assert.equal(settled.gain,expected);assert.equal(r.journeyXP-start,expected);
 const hunt=R.beginForestXP(r,5,'legend'),before=r.journeyXP;
 for(let kill=1;kill<=37;kill++)R.forestKillXP(r,hunt,kill,storage);
 const result=R.settleForestXP(r,hunt,37,'hunt');
 assert.equal(result.gain,Math.floor(hunt.full*37/50));assert.equal(r.journeyXP-before,result.gain);
 const game=fs.readFileSync('game.js','utf8');
 assert.match(game,/value\*FOREST_HUNT_TOTAL\/50/);
 assert.match(game,/beginForestXP\(records,forestId,state.difficulty\)/);
});
