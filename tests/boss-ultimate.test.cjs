const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const U=require('../guardian-ultimates.js'),read=f=>fs.readFileSync(f,'utf8'),g=read('guardians.js'),v=read('v2/index.html');
test('all 41 public and four legacy bosses have distinct signature art and safe configuration',()=>{
 const ctx=vm.createContext({DumiUltimates:U,DumiGrowth:{read:()=>({owned:true,level:10,bond:0})},DumiExpansion:{byStage:id=>({boss:'boss'+id})},newMaps:Object.fromEntries(Array.from({length:20},(_,i)=>[21+i,{boss:'boss'+(21+i)}])),fieldBossArt:()=> 'assets/guardians/test.webp',window:{}});
 vm.runInContext(g+'\nthis.api=DumiGuardians;',ctx);
 const effects=new Set();
 for(const id of U.ids){
  const q=ctx.api.ultimate(ctx.api.info({},id));assert.ok(q.name&&!effects.has(q.effect));effects.add(q.effect);
  assert.ok(q.range<=750&&q.mult<=15&&q.cooldown===20&&q.targets<=8&&q.hits<=4);
 }
 assert.equal(effects.size,45);assert.equal(ctx.api.current({summonBoss:'unknown'}),null);
});
test('F schedules hits, respects cooldown, MP, target range and mid-boss gate; auto area stays automatic',()=>{
 const fn=v.slice(v.indexOf('function castUltimate(){'),v.indexOf('function paintUltimate(){'));
 const foes=[{hp:100,max:100,i:2,x:10,y:0},{hp:100,max:100,i:8,x:20,y:0},{hp:100,max:100,i:3,x:900,y:0}];
 const ctx=vm.createContext({DumiUltimates:U,ultimate:U.build({id:'6',level:1}),ultimateQueue:[],t:1,ultimateAt:0,ultimateFx:null,paused:false,foes,visit:null,endless:false,allFoesDefeated:()=>false,p:{x:0,y:0,hp:100},maxHP:100,eligible:e=>e.i!==8&&e.hp>0,mp:100,spend:n=>{if(ctx.mp<n)return false;ctx.mp-=n;return true},fx:[],battleSound:()=>{},linked:false,basicPower:10,atk:0,bookAtk:0,form:0,difficulty:'normal',hitFoe:(e,d,scaled,cap)=>e.hp-=Math.min(d,cap)});
 vm.runInContext(v.slice(v.indexOf("function ultimateTargets("),v.indexOf("function eligible("))+fn,ctx);ctx.castUltimate();
 assert.equal(ctx.mp,65);assert.equal(foes[0].hp,100);ctx.t=1.4;ctx.tickUltimate();assert.ok(foes[0].hp<100);assert.ok(foes[0].bound>ctx.t);ctx.t=3;ctx.tickUltimate();assert.equal(foes[0].hp,50);assert.equal(foes[1].hp,100);assert.equal(foes[2].hp,100);ctx.castUltimate();assert.equal(ctx.mp,65);
 assert.match(v,/if\(k==='KeyF'\)return castUltimate\(\)/);assert.match(v,/if\(autoArea&&p.hp>0.*castArea\(\)/);
 assert.match(v,/signature&&!visit\?Math.min\(cap,raw\):raw/);assert.match(v,/hitFoe\(q.e,q.raw,true,q.cap,1,true\)/);
 assert.match(read('game.js'),/ultimate:JSON.stringify\(DumiGuardians.ultimate\(DumiGuardians.current\(records\)\)\)/);
});
test('damage budget never exceeds difficulty caps even at max hero power and critical rolls',()=>{
 let samples=0;
 for(const id of U.ids)for(const level of [1,5,10])for(const hp of [30,360,1600,8000,22000])for(const attack of [10,35,250,1000])for(const form of [0,1,2,3])for(const difficulty of ['easy','normal','hero','legend']){
  const u=U.build({id,level}),d=U.damage(u,{max:hp,boss:true,difficulty,attack,form}),caps=U.slices(d.cap,u.hits),raw=U.slices(d.raw,u.hits);
  const critTotal=raw.reduce((sum,v,i)=>sum+Math.min(2*v,caps[i]),0);
  assert.ok(d.raw<=d.cap);assert.ok(critTotal<=d.cap);assert.equal(caps.reduce((a,b)=>a+b,0),d.cap);
  assert.ok(d.cap<=Math.max(1,Math.floor(hp*{easy:.17,normal:.105,hero:.052,legend:.031}[difficulty])));
  assert.ok(U.delays(u).every(t=>t<u.duration));samples++;
 }
 assert.equal(samples,43200);
});
test('canvas choreography for every effect renders valid geometry and uses existing skill art',()=>{
 const noop=()=>{};let draws=0;
 const c={globalAlpha:1,save:noop,restore:noop,beginPath:noop,stroke:noop,translate:noop,rotate:noop,moveTo:noop,lineTo:noop,ellipse:(...a)=>assert.ok(a.slice(0,4).every(Number.isFinite)),drawImage:(...a)=>{assert.ok(a.slice(1).every(Number.isFinite));draws++}};
 const art={shot:(c,i,x,y,a,w)=>{assert.ok([i,x,y,a,w].every(Number.isFinite));draws++},rise:(c,i,x,y,w,h)=>{assert.ok([i,x,y,w,h].every(Number.isFinite));draws++}};
 for(const id of U.ids){const u=U.build({id,level:1}),before=draws;for(const fraction of [.1,.4,.7,.92])U.paint(c,{u,at:0,x:0,y:500,dir:1,targets:[{x:300,y:480},{x:420,y:460}]},fraction*u.duration,art,{naturalWidth:180,naturalHeight:120});assert.ok(draws>before,id)}
});
