const {test}=require('node:test'),assert=require('node:assert/strict'),R=require('../records.js'),G=require('../equipment.js'),E=require('../economy.js'),fs=require('node:fs'),vm=require('node:vm');
const game=fs.readFileSync('game.js','utf8'),now=new Date('2026-12-21T03:00:00Z');
const storage={getItem(){return null},setItem(){}};
const fresh=(bp=10000)=>({...R.read(storage),bp,journeyXP:59*R.stepXP,gearOwned:{'sprout-wand':true},gearRanks:{'sprout-wand':3},fieldBag:{drop01:20}});
test('existing wealth, items, gear and date claims persist; new gift amounts apply only once',()=>{
 const r=fresh(98123),bag=r.fieldBag.drop01,gear=JSON.stringify(r.gearOwned),rank=JSON.stringify(r.gearRanks);
 assert(R.claimDaily(r,now));assert.equal(r.bp,98623);assert(!R.claimDaily(r,now));
 R.addOnline(r,7200,now); // addOnline intentionally limits a single tick; simulate elapsed minutes.
 r.onlineSeconds=7200;for(let i=0;i<4;i++)assert(R.claimOnline(r,now));assert(!R.claimOnline(r,now));
 assert.equal(r.bp,99623);assert.equal(r.fieldBag.drop01,bag);assert.equal(r.fieldBag.atk1,1);assert.equal(r.fieldBag.def1,1);assert.equal(JSON.stringify(r.gearOwned),gear);assert.equal(JSON.stringify(r.gearRanks),rank);
 const stored=R.read({getItem:()=>JSON.stringify(r)});assert.equal(stored.bp,r.bp);assert(!R.claimDaily(stored,now));assert(!R.claimOnline(stored,now));
});
test('duel amounts, no opening-wave farm, partial capped, no retroactive debit',()=>{
 assert.deepEqual(R.duelBP,{easy:10000,normal:18000,hero:35000,legend:55000});
 for(const [grade,bp] of Object.entries(R.duelBP)){assert.equal(R.raidBP(grade,true,30,1),bp);assert.equal(R.raidBP(grade,false,29,1),0);assert.equal(R.raidBP(grade,false,30,0),0);assert.equal(R.raidBP(grade,false,30,.5),Math.floor(bp*.075));assert.equal(R.raidBP(grade,false,30,2),Math.floor(bp*.15))}
 assert.equal(R.creditBP({bp:99999999},1000),1);
});
test('41 map × 4 difficulties: economy remains ordered and prices stay reachable; event reward scales and never changes gear tables',()=>{
 assert.equal(E.cost.normal,1000);assert.equal(E.cost.premium,10000);
 let lo=Infinity,hi=0;
 for(let stage=0;stage<41;stage++){
  let previous=0;const gear=G.forStage(stage);assert(gear&&gear.craftBP>=500&&gear.craftBP<=7000);
  for(const grade of ['easy','normal','hero','legend']){
   const [a,b]=R.enemyBPRange(stage,2,grade),[c,d]=R.enemyBPRange(stage,5,grade),expected=Math.round(37*(a+b)/2+2*(c+d)/2+R.bossPayout(stage<6?R.forestBP(stage):R.bossBP(stage),grade));
   assert(expected>=previous);previous=expected;
   if(grade==='normal'){lo=Math.min(lo,expected);hi=Math.max(hi,expected);assert(expected>gear.craftBP/2)}
  }
 }
 for(const [level,range] of [[1,[1500,3000]],[19,[1500,3000]],[20,[3000,6000]],[39,[3000,6000]],[40,[5000,10000]],[60,[5000,10000]]]){assert.deepEqual(R.eventBPRange(level),range);assert.equal(R.eventBP(level,()=>0),range[0]);assert.equal(R.eventBP(level,()=>.999999),range[1])}
 console.log('all-map normal payout model',lo,hi);
});
function eventHarness(kind,{practice=false,grade='normal',level=60,bp=10000,random=.2,fail=false}={}){
 const records=fresh(bp),frame={},DumiRecords={...R,eventBP:level=>R.eventBP(level,()=>random),save(){return !fail;}},math=Object.create(Math);math.random=()=>random;
 const ctx={DumiRecords,DumiEquipment:G,records,frame,current:frame,practice,visitPaid:false,done:false,fieldReady:true,runOpen:true,mode:'forest-run',visitKind:kind,visitLevel:level,state:{difficulty:grade},forestId:0,gameStorage:storage,window:{DumiEquipment:G},Math:math,Date:class extends Date{static now(){return now.getTime()}},$:()=>({})};
 vm.createContext(ctx);vm.runInContext(game.slice(game.indexOf('if(visitKind)current.visitGift='),game.indexOf('if(!free&&!practice)current.forestKillXP')),ctx);return {records,frame};
}
test('elder payout credits actual BP and two matching stones once; easy, practice and failed save cannot grant gear',()=>{
 const {records,frame}=eventHarness('elder',{level:1,random:0});assert.equal(frame.visitGift(),1500);assert.equal(records.bp,11500);assert.equal(records.fieldBag.atk1,2);assert.equal(frame.visitGift(),0);assert.equal(records.fieldBag.atk1,2);
 for(const opts of [{grade:'easy'},{practice:true},{fail:true}]){const a=eventHarness('elder',opts);a.frame.visitGift();assert.equal(a.records.fieldBag.atk1,undefined);if(opts.practice||opts.fail)assert.equal(a.records.bp,10000)}
});
test('winter payout uses a single coin plan, saves after animation only, never pays twice',()=>{
 const {records,frame}=eventHarness('winter',{random:0,level:20});const plan=frame.winterGift(false);assert.equal(plan.bp,3000);assert.equal(plan.coins.reduce((a,b)=>a+b,0),3000);assert(plan.coins.length>=20&&plan.coins.length<=30);assert.equal(records.bp,10000);assert.equal(records.fieldBag.rareGem1,undefined);
 const receipt=frame.winterGift(true);assert.equal(receipt.bp,3000);assert.equal(records.bp,13000);assert.equal(records.fieldBag.rareGem1,1);assert.equal(frame.winterGift(true),receipt);assert.equal(records.bp,13000);
 const cap=eventHarness('winter',{bp:99999995,random:0});const p=cap.frame.winterGift(false);assert.equal(p.bp,5);assert.equal(p.coins.reduce((a,b)=>a+b,0),5);assert.equal(cap.frame.winterGift(true).bp,5);
 for(const opts of [{practice:true},{fail:true},{grade:'easy'}]){const a=eventHarness('winter',{...opts,random:0});a.frame.winterGift(false);a.frame.winterGift(true);assert.equal(a.records.fieldBag.rareGem1,undefined);if(opts.practice||opts.fail)assert.equal(a.records.bp,10000)}
});
test('legacy hidden raid retains score but caps BP, no abandoned BP; monster forging quote remains integral',()=>{
 const text=fs.readFileSync('challenge.js','utf8'),ctx={integer:(v,max=1e8)=>Math.max(0,Math.min(max,Math.floor(v)))};vm.createContext(ctx);vm.runInContext(text.slice(text.indexOf('function raidReward('),text.indexOf('function abyssReward(')),ctx);
 assert.equal(ctx.raidReward(1e8,true).bp,2500);assert.equal(ctx.raidReward(1e8,false).bp,500);assert.equal(ctx.raidReward(1e8,false,true).bp,0);
 for(const [lv,fee] of [[0,500],[3,1000],[6,2000],[9,3500]]){assert.equal(R.impactBP(false,lv),fee);assert.equal(R.impactBP(true,lv),fee*1.5)}
});
test('seasonal boss defeat may clear pending casts mid-skill iteration without crashing',()=>{
 const v=fs.readFileSync('v2/index.html','utf8'),source=v.slice(v.indexOf('function skillTick(dt)'),v.indexOf('let lastSkillHud='));
 const ctx={casts:[{end:0,e:{},power:1,slot:0},{end:0,e:{},power:1,slot:0}],t:1,shieldEnd:0,shield:0,regenEnd:0,tickUltimate(){},eligible:()=>true,basicHits:1};ctx.hitFoe=()=>{ctx.casts.length=0};
 vm.createContext(ctx);vm.runInContext(source+'\nskillTick(.012)',ctx);assert.equal(ctx.casts.length,0);
});
