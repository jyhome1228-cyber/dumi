const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const src=fs.readFileSync(require.resolve('../impact.js'),'utf8'),battle=fs.readFileSync(require.resolve('../v2/index.html'),'utf8');
test('collected assigned summon uses shared damage, rank and durations in the actual battle aid function',()=>{
 const boss={owned:true,name:'듀포레온',art:'/boss.webp'},records={impactPartner:'boss:0',impactRanks:{'boss:0':1}};
 const c={window:{forestAlbum:{ownedMobs:()=>[]}},records,DumiRecords:{journey:()=>({level:60})},DumiGuardians:{info:(r,n)=>n===0?boss:null}};
 vm.createContext(c);vm.runInContext(src,c);
 const I=c.window.DumiImpact;
 assert.equal(I.summonStats(true,0,60).damage,64);assert.equal(I.companion().damage,67);
 assert.equal(I.summonStats(true,5,60).duration,11);assert.equal(I.summonStats(true,9,60).duration,12);assert.equal(I.summonStats(true,10,60).damage,102);
 assert.equal(I.summonStats(false,0,1).damage,12);assert.equal(I.summonStats(true,0,20).damage,32);
 const enemy={x:10,y:0};let hits=[];Object.assign(c,{ally:I.companion(),t:1,allyAt:0,beam:null,foes:[enemy],p:{x:0,y:0},eligible:()=>true,hitFoe:(e,damage,scaled)=>hits.push([damage,scaled])});
 vm.runInContext(battle.slice(battle.indexOf('function aid(){'),battle.indexOf('const prizeImages'))+';aid();aid()',c);
 assert.deepEqual(hits,[[67,true]]);c.t=10;vm.runInContext('aid()',c);assert.equal(hits.length,1);
 c.t=26;vm.runInContext('aid()',c);assert.equal(hits.length,2);
 records.impactPartner=null;assert.equal(I.companion(),null);
});
test('both seasonal boss death sprites sink without nonuniform scaling',()=>{
 const fragment=battle.slice(battle.indexOf('function visitDraw(e){'),battle.indexOf(' if(!e.hp||hiddenScene',battle.indexOf('function visitDraw(e){')));
 for(const elderVisit of [true,false]){
  const calls=[];const c={elderVisit,sanctuary:false,t:.625,reduced:false,visitArt:[null,null,null,{width:100,height:100}],visitorWidth:()=>100,clamp:(x,a,b)=>Math.min(b,Math.max(a,x)),oval:()=>{},groveSprite:i=>i,c:{save(){},restore(){},beginPath(){},rect(){},clip(){},translate:(...a)=>calls.push(['translate',...a]),scale:(...a)=>calls.push(['scale',...a]),drawImage:(...a)=>calls.push(['draw',...a])},e:{hp:0,visit:3,fell:0,x:100,y:500,dir:1}};
  vm.createContext(c);vm.runInContext(fragment+'}\nvisitDraw(e)',c);
  assert.deepEqual(calls[0],['translate',100,550]);assert.deepEqual(calls[1],['scale',-1,1]);assert.equal(calls[2].at(-1),100);
 }
});
