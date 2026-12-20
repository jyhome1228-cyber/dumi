const assert=require('node:assert/strict');
const test=require('node:test');
const fs=require('node:fs');
const vm=require('node:vm');
const ids=[...Array.from({length:41},(_,n)=>String(n)),'abyss','machine','giant','liquid'];
const ctx=vm.createContext({
 DumiGrowth:{read:(r,id)=>({owned:false,bond:0,pieces:r.pieces?.[id]||0,need:8})},
 DumiExpansion:{byStage:id=>({boss:'boss'+id})},
 newMaps:Object.fromEntries(ids.map(id=>[id,{boss:'boss'+id}])),
 fieldBossArt:id=>'assets/bosses/'+id+'.webp',window:{}
});
vm.runInContext(fs.readFileSync('guardians.js','utf8')+'\nthis.api=DumiGuardians;',ctx);
test('every guardian material resolves to a dedicated item image, never a portrait',()=>{
 const paths=new Set();
 for(const id of ids){
  const g=ctx.api.info({},id);
  assert.ok(g.material);
  assert.notEqual(g.materialArt,g.art);
  assert.ok(!paths.has(g.materialArt));paths.add(g.materialArt);
  if(g.materialArt.includes('guardian-materials'))assert.ok(fs.existsSync(g.materialArt),g.materialArt);
 }
 assert.equal(paths.size,45);
 assert.equal(ctx.api.info({},17).materialArt,'assets/rewards/17.webp');
});
test('inventory includes newly added regions and hidden guardian pieces, omits zero quantities',()=>{
 const list=ctx.api.materialInventory({pieces:{0:1,17:3,36:1,40:2,abyss:1,machine:0}});
 assert.deepEqual(Array.from(list,g=>g.id).sort(),['0','17','36','40','abyss'].sort());
 assert.equal(list.find(g=>g.id==='17').pieces,3);
 const game=fs.readFileSync('game.js','utf8');
 assert.match(game,/DumiGuardians.materialInventory\(records\)/);
 assert.match(game,/guardian-piece-.*art:g\.materialArt/);
});
