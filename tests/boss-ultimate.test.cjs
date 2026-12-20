const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const read=f=>fs.readFileSync(f,'utf8'),g=read('guardians.js'),v=read('v2/index.html');
test('every guardian has a distinct ultimate name and valid configuration',()=>{
 const ctx=vm.createContext({DumiGrowth:{read:()=>({owned:true,level:10,bond:0})},DumiExpansion:{byStage:id=>({boss:'boss'+id})},newMaps:Object.fromEntries(Array.from({length:10},(_,i)=>[21+i,{boss:'boss'+(21+i)}])),fieldBossArt:()=> 'assets/guardians/test.webp',window:{}});
 vm.runInContext(g+'\nthis.api=DumiGuardians;',ctx);
 const names=new Set;
 for(let id=0;id<=30;id++){
  const q=ctx.api.ultimate(ctx.api.info({},id));
  assert.ok(q.name&&!names.has(q.name));names.add(q.name);
  assert.ok(q.range<=750&&q.mult<=15&&q.cooldown>=20&&q.cooldown<=40&&q.targets<=8);
 }
 assert.equal(ctx.api.current({summonBoss:'unknown'}),null);
});
test('F is manual, old area attack auto-casts, and ultimate respects cooldown, MP and enemy eligibility',()=>{
 const fn=v.slice(v.indexOf('function castUltimate(){'),v.indexOf('function paintUltimate(){'));
 const foes=[{hp:100,i:2,x:10,y:0},{hp:100,i:8,x:20,y:0},{hp:100,i:3,x:900,y:0}];
 const ctx=vm.createContext({ultimate:{name:'ice',type:'ice',range:600,targets:5,cost:35,cooldown:30,mult:6,color:'#aabbcc'},t:1,ultimateAt:0,ultimateFx:null,paused:false,foes,endless:false,allFoesDefeated:()=>false,p:{x:0,y:0,hp:100},maxHP:100,eligible:e=>e.i!==8&&e.hp>0,mp:100,spend:n=>{if(ctx.mp<n)return false;ctx.mp-=n;return true},fx:[],linked:false,basicPower:10,atk:0,bookAtk:0,form:0,pulse:()=>{},hitFoe:(e,d)=>e.hp-=d});
 vm.runInContext(fn,ctx);ctx.castUltimate();
 assert.equal(ctx.mp,65);assert.equal(foes[0].hp,40);assert.equal(foes[0].bound,3);assert.equal(foes[1].hp,100);assert.equal(foes[2].hp,100);ctx.castUltimate();assert.equal(ctx.mp,65);
 assert.match(v,/if\(k==='KeyF'\)return castUltimate\(\)/);
 assert.match(v,/if\(autoArea&&p.hp>0.*castArea\(\)/);
 assert.match(read('game.js'),/ultimate:JSON.stringify\(DumiGuardians.ultimate\(DumiGuardians.current\(records\)\)\)/);
});
