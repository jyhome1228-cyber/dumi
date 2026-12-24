const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const game=fs.readFileSync('game.js','utf8');
test('164-map atlas counts individual adventures without counting future maps',()=>{
 const c={window:{}};c.window=c;vm.createContext(c);vm.runInContext(fs.readFileSync('records.js','utf8'),c);
 assert.equal(c.DumiRecords.clearedCount({}),0);
 assert.equal(c.DumiRecords.clearedCount({easyStageTimes:{0:33}}),1);
 assert.equal(c.DumiRecords.clearedCount({stageTimes:Object.fromEntries(Array.from({length:42},(_,i)=>[i,10]))}),41);
 assert.match(game,/\/ 164 모험 완료<\/b><progress max="164"/);
});
test('result BP is saved immediately but the visible balance is held until reveal/skip',()=>{
 const hud={textContent:'1,000'}, records={bp:1000}, run={};
 const c=vm.createContext({records,run,$:()=>hud,setText:(el,s)=>el.textContent=s});
 vm.runInContext(game.slice(game.indexOf('let resultBalanceHold=null;'),game.indexOf('function releaseResultBalance(run)')+game.slice(game.indexOf('function releaseResultBalance(run)')).indexOf('\n')+1),c);
 c.beginResultBalance(run);records.bp=1213;c.showBPBalance();assert.equal(hud.textContent,'1,000');
 c.beginResultBalance(run);c.showBPBalance();assert.equal(hud.textContent,'1,000');
 c.releaseResultBalance({});assert.equal(hud.textContent,'1,000');
 c.releaseResultBalance(run);assert.equal(hud.textContent,'1,213');
 assert.match(game,/function finish\(\)\{[\s\S]*?releaseResultBalance\(run\)/);
 assert.match(game,/if\(end&&!practice&&!free&&r\)beginResultBalance\(state\)/);
});
