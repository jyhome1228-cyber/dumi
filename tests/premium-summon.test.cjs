const test=require('node:test'),assert=require('node:assert/strict'),E=require('../economy.js'),G=require('../equipment.js'),R=require('../records.js');
const routes=Object.fromEntries(G.rows.map(o=>[o.stage,Array.from({length:3},(_,i)=>({id:'m'+o.stage+'-'+i,name:'몬스터 '+o.stage+'-'+i,art:'mob.webp'}))]));
const gems=[0,500,1000,2000,3500,5000].map((price,i)=>({name:'보석 '+i,price,art:'gem.webp'}));
const ctx={gear:G,available:(r,n)=>!r.locked||n<2,routes,guardian:(r,id)=>({name:'보스 '+id,art:'boss.webp',material:'전리품 '+id,owned:r.guardianRosterV2?.[id]?.summoned===true,pieces:r.guardianRosterV2?.[id]?.pieces||0}),itemInfo:id=>({name:id,art:'item.webp'}),gems};
const fresh=()=>({bp:1000000,fieldBag:{},mobAlbum:{},guardianRosterV2:{},gearOwned:{},gearRanks:{},gearPity:{}});
const RNG=(...v)=>()=>v.shift()??.25;
test('both exact base distributions total 100%; every outcome pays a defined prize',()=>{
 for(const mode of ['normal','premium']){
  const seen={};for(let i=0;i<10000;i++){const result=E.draw(fresh(),mode,0,0,1,ctx,RNG((i+.5)/10000));const p=result.prizes[0];seen[p.kind]=(seen[p.kind]||0)+1;assert(p.name&&p.art&&p.note)}
  assert.deepEqual(seen,Object.fromEntries(E.rates[mode].map(([k,,p])=>[k,p*100])));
 }
});
test('normal five-pack compounds in a draft, preserves all legacy state and rejects low BP/locked region',()=>{
 const r=fresh();r.gearRanks={defense5:8};r.gearOwned={defense5:true};r.bp=5000;
 const copy=JSON.stringify(r),x=E.draw(r,'normal',0,0,5,ctx,()=>.9);
 assert.equal(x.spent,5000);assert.equal(x.prizes.length,5);assert.equal(x.next.bp,4200);assert.equal(x.next.gearRanks.defense5,8);assert.equal(JSON.stringify(r),copy);assert.equal(E.draw({...r,bp:4999},'normal',0,0,5,ctx),null);assert.equal(E.draw({...r,locked:true},'normal',7,40,1,ctx),null);assert.equal(E.draw({...r,locked:true},'normal',0,5,1,ctx),null);assert.equal(E.draw(r,'premium',0,0,5,ctx),null);
});
test('region pools use only eligible map bosses and unique eligible monsters; targets do not change collection pool',()=>{
 const r={...fresh(),locked:true};for(const rand of [0,.99]){
  const b=E.draw(r,'normal',0,0,1,ctx,RNG(0,rand));assert(Object.keys(b.next.guardianRosterV2).every(id=>+id<2));
  const m=E.draw(r,'normal',0,1,1,ctx,RNG(.03,rand));assert(Object.keys(m.next.mobAlbum).every(id=>/^m[01]-/.test(id)));
 }
});
test('all 41 targets reward same-region selected recipe material or correct stone type; premium gives usable basic and higher stones',()=>{
 for(const o of G.rows){
  const normal=E.draw(fresh(),'normal',o.region,o.stage,1,ctx,RNG(.6,0,.99));assert.equal(normal.next.fieldBag[o.material],3);
  const stone=o.slot==='weapon'||o.slot==='attack'?'atk':'def';
  const a=E.draw(fresh(),'normal',o.region,o.stage,1,ctx,RNG(.6,.99,.5));assert.equal(a.next.fieldBag[stone+'1'],2);
  const b=E.draw(fresh(),'premium',o.region,o.stage,1,ctx,RNG(.7,0,.99));assert.equal(b.next.fieldBag[o.material],10);
  const c=E.draw(fresh(),'premium',o.region,o.stage,1,ctx,RNG(.7,.99,.99,.99));assert(c.next.fieldBag[stone+'1']>=2);assert.equal(Object.entries(c.next.fieldBag).reduce((n,[k,v])=>n+Number(k.at(-1))*v,0),10);
 }
});
test('normal/premium pity separate by region; guaranteed prefers unowned and simultaneous counter carries',()=>{
 let r=fresh();r.luckPity={0:{boss:99,mob:19,premium:9},1:{boss:12,mob:8,premium:3}};r.guardianRosterV2={'0':{summoned:true,pieces:7,xp:800}};
 let b=E.draw(r,'normal',0,0,1,ctx,RNG(.99));assert(b.prizes[0].guaranteed);assert.notEqual(b.prizes[0].name,'보스 0');assert.deepEqual(E.pity(b.next,0),{boss:0,mob:19,premium:9});
 let c=E.draw(b.next,'normal',0,1,1,ctx,RNG(.99));assert.equal(c.prizes[0].kind,'일반 몬스터');assert(c.prizes[0].guaranteed);assert.deepEqual(E.pity(c.next,0),{boss:1,mob:0,premium:9});assert.deepEqual(E.pity(c.next,1),{boss:12,mob:8,premium:3});
 let d=E.draw(c.next,'premium',0,0,1,ctx,RNG(.99));assert.equal(d.prizes[0].kind,'보스');assert(d.prizes[0].guaranteed);assert.deepEqual(E.pity(d.next,0),{boss:1,mob:0,premium:0});
});
test('all-collected duplicates and summon failures have no BP faucet; fragments exchange safely',()=>{
 let r=fresh();r.guardianRosterV2={'0':{summoned:true,xp:700,pieces:5}};r.mobAlbum={'m0-0':{owned:true,tries:3,pieces:18}};
 let b=E.draw(r,'normal',0,0,1,ctx,RNG(0,0));assert.equal(b.next.bp,r.bp-1000);assert.equal(b.next.guardianRosterV2[0].pieces,7);assert.equal(b.next.guardianRosterV2[0].xp,700);
 let m=E.draw(r,'normal',0,0,1,ctx,RNG(.03,0));assert.equal(m.next.mobAlbum['m0-0'].pieces,21);assert.equal(m.next.bp,r.bp-1000);
 const mob=routes[0][0],f=E.summon(r,mob,{},()=>.99);assert.equal(f.next.mobAlbum[mob.id].pieces,20);assert.equal(f.next.mobAlbum[mob.id].tries,2);assert.equal(f.next.bp,r.bp);
 const x=E.summon(f.next,mob,{exchange:true,material:'drop01'});assert.equal(x.next.mobAlbum[mob.id].pieces,0);assert.equal(x.next.fieldBag.drop01,3);assert.equal(x.next.bp,r.bp);
 assert.equal(E.summon(x.next,mob,{exchange:true,material:'drop01'}),null);
 const newR={...r,mobAlbum:{[mob.id]:{owned:false,pieces:20,tries:0}}};const owned=E.summon(newR,mob,{exchange:true});assert(owned.next.mobAlbum[mob.id].owned);assert.equal(owned.next.mobAlbum[mob.id].pieces,0);
});
test('premium cannot award raid-exclusive ores; no price band is a positive BP loop',()=>{
 for(let i=0;i<10000;i++){const r=E.draw(fresh(),'premium',7,40,1,ctx,RNG((i+.5)/10000,.999,.999,.999));assert(!r.next.fieldBag['duel-guardian-ore']);assert(r.next.bp<=990000+6000);assert((r.prizes[0].bp||0)+(r.prizes[0].sale||0)<=10000)}
});
test('mutation-free staged reveal, reload persistence, single publish',()=>{
 const r=fresh(),before=JSON.stringify(r),x=E.draw(r,'normal',0,0,5,ctx,()=>.6);let raw,writes=0;const storage={setItem(k,v){raw=v;writes++},getItem(){return raw}};
 const publish=R.stageReward(storage,r,x.next);assert.equal(JSON.stringify(r),before);assert.equal(JSON.parse(raw).bp,x.next.bp);assert.equal(JSON.parse(raw).fieldBag.drop01,x.next.fieldBag.drop01);assert.equal(R.stageReward(storage,r,x.next),null);assert(publish());assert.equal(publish(),false);assert.equal(writes,1);
});
