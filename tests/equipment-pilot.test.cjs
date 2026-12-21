const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const gear=require('../equipment.js');
const r=()=>({bp:10000,fieldBag:{drop01:50,drop02:50,drop07:50,drop11:50,drop06:50,drop26:50,atk1:50,def1:50,atk5:2},gearOwned:{},gearSlots:{},gearRanks:{},stageTimes:{0:20,1:20,2:20,3:20,4:20,5:20}});
test('41 real transparent WebP files and unique IDs',()=>{assert.equal(gear.rows.length,41);assert.equal(new Set(gear.rows.map(x=>x.id)).size,41);for(const x of gear.rows){let b=fs.readFileSync(path.join(__dirname,'..',x.art.split('?')[0]));assert.equal(b.toString('ascii',8,12),'WEBP')}assert.equal(gear.forStage(41),null)});
test('legacy IDs and ranks are preserved; four-piece set applies only extra effects',()=>{let a=r();a.gearOwned={defense0:true,attack0:true,'sprout-wand':true,'gold-leaf-seal':true,defense5:true};a.gearRanks={defense0:8,attack0:5,defense5:9};a.gearSlots={attack:'attack0',defense:'defense0',weapon:'sprout-wand',relic:'gold-leaf-seal'};assert.equal(gear.stat(a,gear.find('defense0')),1.3);assert.deepEqual(gear.bonus(a,100),{atk:2,def:.5,hp:15,pieces:4});const b=gear.equip(a,'defense5','defense');assert.equal(b.gearRanks.defense5,9);assert.equal(a.gearSlots.defense,'defense0');assert.equal(gear.bonus(b,100).pieces,3)});
test('craft requires normal-or-higher clear, preserves old gear and costs once',()=>{let a=r();delete a.stageTimes[1];a.easyStageTimes={1:1};assert.equal(gear.craft(a,'defense0'),null);a.heroStageTimes={1:1};let b=gear.craft(a,'defense0');assert.equal(b.bp,9500);assert.equal(b.fieldBag.drop02,30);assert.equal(b.gearOwned.defense0,true);assert.equal(gear.craft(b,'defense0'),null);assert.equal(a.bp,10000)});
test('fixed 50% forge, consumes exactly one matching stone and fee, preserves rank and materials on failure',()=>{let a=r();a.gearOwned['sprout-wand']=true;const q=gear.forgeQuote(a,'sprout-wand');assert.equal(q.rate,50);assert.equal(q.stoneId,'atk1');const b=gear.forge(a,'sprout-wand',()=>.49999);assert.equal(b.rank,1);assert.equal(b.next.fieldBag.atk1,49);assert.equal(b.next.fieldBag.drop01,50);assert.equal(b.next.bp,9900);a=b.next;for(let i=0;i<4;i++){const fail=gear.forge(a,'sprout-wand',()=>.5);assert.equal(fail.success,false);assert.equal(fail.rank,1);a=fail.next}assert.equal(gear.forgeQuote(a,'sprout-wand').rate,50);assert.equal(gear.forge(a,'sprout-wand',()=>0,'def1'),null);assert.equal(gear.forge({...a,fieldBag:{}},'sprout-wand',()=>0),null);assert.equal(gear.forge({...a,bp:0},'sprout-wand',()=>0),null);const high=gear.forge(a,'sprout-wand',()=>0,'atk5');assert.equal(high.next.fieldBag.atk5,1);assert.equal(high.next.fieldBag.atk1,a.fieldBag.atk1);assert.equal(high.rank,2)});
test('no Easy or outside 41-map loot; normal material and stone; boss material guaranteed',()=>{assert.deepEqual(gear.rollLoot(0,'easy','final',()=>0),[]);assert.deepEqual(gear.rollLoot(41,'normal','mob',()=>0),[]);assert.deepEqual(gear.rollLoot(0,'normal','mob',()=>0),[['drop01',1],['atk1',1]]);assert.deepEqual(gear.rollLoot(5,'legend','final',()=>1),[['drop26',4]])});
test('boss gear and pity exactly once per eligible settlement, hunts cannot earn gear',()=>{let a=r();for(let i=0;i<9;i++){const b=gear.settle(a,0,'normal',{loot:{drop01:2},kills:10,result:'cleared'},()=>.99);a=b.next;assert.equal(a.gearOwned['sprout-wand'],undefined)}const b=gear.settle(a,0,'normal',{loot:{drop01:2},kills:10,result:'cleared'},()=>.99);assert.equal(b.next.gearOwned['sprout-wand'],true);assert.equal(b.next.gearPity[0],0);assert.deepEqual(b.items.at(-1),{gear:'sprout-wand',got:1});const c=gear.settle(b.next,0,'normal',{loot:{},kills:2,result:'cleared'},()=>0);assert.equal(c.next.fieldBag.drop01,b.next.fieldBag.drop01+3);assert.equal(gear.settle(a,0,'normal',{kills:5,result:'cleared',hunting:true},()=>0).next.gearOwned['sprout-wand'],undefined);assert.equal(gear.settle(a,0,'easy',{kills:5,result:'cleared'},()=>0).next,a);assert.equal(gear.settle(a,0,'normal',{kills:5,result:'abandoned'},()=>0).next,a)});
test('starter grant is one-time, keeps unrelated records',()=>{let a=r();a.gearOwned.defense5=true;assert.equal(gear.grantStarter(a),true);assert.equal(gear.grantStarter(a),false);assert.equal(a.gearOwned.defense5,true)});

test('every map: exact material, all difficulties, cap, no hunt/failure gear, duplicate conversion',()=>{
 for(const o of gear.rows){
  const a={...r(),fieldBag:{},gearOwned:{},gearRanks:{},gearPity:{}};
  assert.equal(gear.forStage(o.stage),o);assert.match(o.material,/^drop(?:0[1-9]|[12][0-9]|30)$/);
  for(const [d,mid,final,points,rate] of [['normal',1,2,1,.05],['hero',2,3,2,.10],['legend',3,4,3,.15]]){
   assert.deepEqual(gear.rollLoot(o.stage,d,'mid',()=>1),[[o.material,mid]]);
   assert.deepEqual(gear.rollLoot(o.stage,d,'final',()=>1),[[o.material,final]]);
   const loot={[o.material]:mid+final,atk1:1};
   let b=gear.settle(a,o.stage,d,{loot,kills:10,result:'cleared'},()=>rate+.00001);
   assert.equal(b.next.gearPity[o.stage],points);assert.equal(b.next.fieldBag[o.material],mid+final);
   assert.equal(b.next.gearOwned[o.id],undefined);
   b=gear.settle(a,o.stage,d,{loot,kills:10,result:'cleared'},()=>rate-.00001);
   assert.equal(b.next.gearOwned[o.id],true);assert.equal(b.next.gearPity[o.stage],0);
   b.next.gearRanks[o.id]=8;
   const dup=gear.settle(b.next,o.stage,d,{loot:{},kills:5,result:'cleared'},()=>0);
   assert.equal(dup.next.gearRanks[o.id],8);assert.equal(dup.next.fieldBag[o.material],mid+final+3);
   const pity=gear.settle({...a,gearPity:{[o.stage]:10-points}},o.stage,d,{loot:{},kills:5,result:'cleared'},()=>.99);
   assert.equal(pity.next.gearOwned[o.id],true);
   for(const [result,hunting] of [['dead',false],['cleared',true],['abandoned',false]]){
    const c=gear.settle(a,o.stage,d,{loot,kills:10,result,hunting},()=>0);
    assert.equal(c.next.gearOwned[o.id],undefined);assert.equal(c.next.gearPity[o.stage],undefined);
   }
  }
  assert.deepEqual(gear.rollLoot(o.stage,'easy','final',()=>0),[]);
  assert.equal(gear.settle(a,o.stage,'easy',{loot:{[o.material]:4},kills:10,result:'cleared'},()=>0).next,a);
 }
});
test('all 41 craft, equip, +10 success, failure preservation and three-failure safety; no material/BP leakage',()=>{
 for(const o of gear.rows){
  let a={bp:1000000,fieldBag:{[o.material]:1000,atk1:1000,def1:1000},gearOwned:{},gearSlots:{},gearRanks:{},stageTimes:{[o.stage]:50}};
  assert.equal(gear.craft({...a,stageTimes:{},easyStageTimes:{[o.stage]:50}},o.id),null);
  assert.equal(gear.craft({...a,bp:o.craftBP-1},o.id),null);
  let b=gear.craft(a,o.id);assert.equal(b.bp,a.bp-o.craftBP);assert.equal(b.fieldBag[o.material],980);assert.equal(gear.craft(b,o.id),null);
  b=gear.equip(b,o.id);assert.equal(b.gearSlots[o.slot],o.id);
  for(let i=0;i<10;i++){
   const q=gear.forgeQuote(b,o.id);assert(q.combination&&q.fee>0);
   if(i===3){for(let j=0;j<3;j++){const failed=gear.forge(b,o.id,()=>.999);assert.equal(failed.success,false);assert.equal(failed.rank,3);b=failed.next}assert.equal(gear.forgeQuote(b,o.id).rate,50)}
   const q2=gear.forgeQuote(b,o.id),done=gear.forge(b,o.id,()=>0);
   assert.equal(done.rank,i+1);assert.equal(done.next.bp,b.bp-q2.fee);b=done.next;
  }
  assert.equal(gear.forge(b,o.id),null);assert.equal(gear.equip(b,o.id).gearSlots[o.slot],'');
 }
});
test('legacy stat formula remains identical for all 12 IDs at every rank, mixed regions never stack',()=>{
 const ids=['defense0','defense1','gear3','gear4','gear5','defense5','attack0','attack1','gear0','gear1','gear2','attack5'];
 for(let i=0;i<12;i++){const o=gear.find(ids[i]),tier=i%6;assert(o.legacy);for(let rank=0;rank<=10;rank++)assert.equal(gear.stat({gearRanks:{[o.id]:rank}},o),+([.5,1,2,4,7,10][tier]+rank*[.1,.1,.2,.4,.7,1][tier]).toFixed(1))}
 for(let region=0;region<8;region++){
  const a={gearOwned:{},gearSlots:{},gearRanks:{}};
  for(const slot of Object.keys(gear.slots)){const o=gear.rows.find(x=>x.region===region&&x.slot===slot);a.gearOwned[o.id]=true;a.gearSlots[slot]=o.id}
  assert.equal(gear.setStatus(a).pieces,4);const b=gear.bonus(a,200);assert.equal(b.hp,gear.find(a.gearSlots.relic).value+10);assert.equal(b.def,(region>=6?gear.find(a.gearSlots.defense).value:0)+.5)
 }
 const a={gearOwned:{'frost-wand':true,'cloud-compass':true,'steam-helmet':true,'power-necklace':true},gearSlots:{weapon:'frost-wand',relic:'cloud-compass',defense:'steam-helmet',attack:'power-necklace'}};
 assert.equal(gear.setStatus(a).pieces,2);assert.equal(gear.bonus(a,100).hp,25);assert.equal(gear.bonus(a,100).atk,13);assert.equal(gear.bonus(a,100).def,11);
});
test('all maps final clear grants matching stones and only hunting/failed runs get picked loot',()=>{
 for(const o of gear.rows)for(const [d,amount] of [['easy',0],['normal',1],['hero',2],['legend',3]]){
  const stone=o.slot==='weapon'||o.slot==='attack'?'atk1':'def1';
  for(const [result,hunting,expected] of [['cleared',false,amount],['cleared',true,0],['dead',false,0],['abandoned',false,0]]){
   const x=gear.settle({bp:1000,fieldBag:{}},o.stage,d,{loot:{},kills:39,result,hunting},()=>.99);
   assert.equal(x.next.fieldBag[stone]||0,expected);assert.equal(x.next.bp,1000);
  }
 }
});
test('all 41 equipment rates drop to 30% on the attempt to +7 and above',()=>{
 for(const o of gear.rows)for(let lv=0;lv<10;lv++){
  const a={...r(),bp:100000,gearOwned:{[o.id]:true},gearRanks:{[o.id]:lv}};
  const chance=lv<6?.5:.3,q=gear.forgeQuote(a,o.id);
  assert.equal(q.rate,chance*100);
  const failure=gear.forge(a,o.id,()=>chance);
  assert.equal(failure.rank,lv);assert.equal(failure.next.bp,a.bp-q.fee);
  assert.equal(failure.next.fieldBag[q.stoneId],a.fieldBag[q.stoneId]-1);
  assert.equal(gear.forge(a,o.id,()=>chance-.00001).rank,lv+1);
 }
});
