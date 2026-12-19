const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const read=f=>fs.readFileSync(f,'utf8');
test('each difficulty always renders two record lines and preserves an empty record slot',()=>{
 const source=read('game.js'),fn=source.slice(source.indexOf('function atlasRecordSummary('),source.indexOf('function difficultyChoices('));
 const ctx=vm.createContext({});vm.runInContext(fn,ctx);
 for(const best of [undefined,0,49,123,3600]){
  const html=ctx.atlasRecordSummary('클리어 경험치 +27.84%',best);
  assert.equal((html.match(/class="atlas-best"/g)||[]).length,2);
  assert.match(html,/최단 기록/);
  if(!best)assert.match(html,/아직 기록 없음/);
 }
 assert.match(ctx.atlasRecordSummary('EXP',49),/0분 49초/);
 const css=read('game/index.html');
 assert.match(css,/atlas-records\{[^}]*height:48px;min-height:48px;max-height:48px/);
 assert.match(css,/atlas-detail \.atlas-meta\{[^}]*height:clamp\(102px,13vh,120px\)/);
 assert.match(css,/atlas-compact\):has\(\.region-sheet\)\{height:min\(760px,94dvh\)/);
});
test('town notices count actual actionable tasks and clear after consumption',()=>{
 const source=read('village.js'),fn=source.slice(source.indexOf('function townMenuAlerts('),source.indexOf('function mountStreet('));
 let points=2,guardians=[{pieces:5,need:5,owned:false,attempts:0},{pieces:1,need:6,owned:true,level:2,attempts:0},{pieces:0,need:6,attempts:1}];
 const ctx=vm.createContext({DumiStats:{points:()=>({left:points})},DumiGuardians:{info:(_,id)=>guardians[id]}});vm.runInContext(fn,ctx);
 const first=ctx.townMenuAlerts({},{scrolls:2,exchanges:1});
 assert.equal(first.stats.n,2);assert.equal(first.draw.n,3);assert.equal(first.bosses.n,3);assert.equal(first.album.n,1);
 points=0;guardians=[];const second=ctx.townMenuAlerts({});
 for(const action of Object.values(second))assert.equal(action.n,0);
 assert.ok(!('luck' in first));assert.match(source,/menu-notice\[hidden\]\{display:none!important\}/);
 assert.match(source,/\.menu-notice\{position:absolute/);
 assert.match(source,/function mark\(\)\{\s*refreshMenuNotices\(\)/);
});
