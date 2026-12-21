const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const regional=fs.readFileSync('regions.js','utf8'),field=fs.readFileSync('v2/index.html','utf8'),game=fs.readFileSync('game.js','utf8');
const context=vm.createContext({});
vm.runInContext(regional+'\nthis.B={forestFinalHP,forestMidHP,forestMobScale,forestIncomingDamage};',context);
vm.runInContext(field.slice(field.indexOf('function dungeonMobHP('),field.indexOf('function spawn(x,f,i)')),context);
const B=context.B;
test('Legend health is 150% of previous curves on every map; three other grades unchanged',()=>{
 const old=vm.createContext({});
 const region=regional.replace('4.2*(1+1.6*frostCurve)','2.8*(1+1.6*frostCurve)').replace('hero:1.85,legend:4.2','hero:1.85,legend:2.8');
 vm.runInContext(region+'\nthis.B={forestFinalHP,forestMidHP,forestMobScale};',old);
 vm.runInContext(field.slice(field.indexOf('function dungeonMobHP('),field.indexOf('function spawn(x,f,i)')).replace('hero:1.8,legend:4.2','hero:1.8,legend:2.8'),old);
 for(let n=0;n<=40;n++)for(const grade of ['easy','normal','hero','legend']){
  const m=grade==='legend'?1.5:1;
  for(const key of ['forestFinalHP','forestMidHP'])assert.ok(Math.abs(B[key](n,grade)-old.B[key](n,grade)*m)<=1.25);
  for(const i of [2,3,4])assert.ok(Math.abs(context.dungeonMobHP(i,B.forestMobScale(n),grade,n)-old.dungeonMobHP(i,B.forestMobScale(n),grade,n)*m)<=1.25);
 }
});
test('Legend damage increases by 50% before the existing single-hit survival cap',()=>{
 const old=vm.runInNewContext(regional.replace("*(grade==='legend'?1.5:1)",'')+'\nforestIncomingDamage');
 for(let n=0;n<=40;n++)for(const i of [2,3,4,5,8])for(const grade of ['easy','normal','hero','legend']){
  const base=old(9,grade,10,n,i),now=B.forestIncomingDamage(9,grade,10,n,i);
  assert.ok(Math.abs(now-base*(grade==='legend'?1.5:1))<=1.25);
  assert.ok(B.forestIncomingDamage(1000,grade,10,n,i,100)<100);
 }
});
test('field monster and pickup wording is consistent',()=>{
 for(const file of ['game.js','challenge.js','raid-config.js','v2/index.html'])assert.doesNotMatch(fs.readFileSync(file,'utf8'),/잡몹|대박!/);
 assert.match(field,/tag\.textContent=got\?'획득!'/);
 assert.match(game,/heroHP=hp=>Math\.ceil\(hp\*\(state\.difficulty==='legend'\?2\.25/);
});
