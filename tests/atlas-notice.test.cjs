const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const read=f=>fs.readFileSync(f,'utf8');
test('each route reserves identical goal, reward and record slots, including an empty record',()=>{
 const source=read('game.js'),fn=source.slice(source.indexOf('function atlasRecordSummary('),source.indexOf('function difficultyChoices('));
 const ctx=vm.createContext({});vm.runInContext(fn,ctx);
 for(const best of [undefined,0,49,123,3600])for(const info of [false,true]){
  const html=ctx.atlasRecordSummary('경험치 · BP',best,info?'듀포레온 격파':'일반 몬스터 20마리 처치',info);
  for(const slot of ['atlas-goal','atlas-time','atlas-reward'])assert.match(html,new RegExp('class="'+slot+'"'));
  assert.match(html,/최단 기록/);
  assert.equal(html.includes('id="atlasInfo"'),info);
  if(!best)assert.match(html,/아직 기록 없음/);
 }
 assert.match(ctx.atlasRecordSummary('EXP',49,'보스 격파'),/0분 49초/);
 const css=read('game/index.html');
 assert.match(css,/height:77px!important;min-height:77px!important;max-height:77px!important/);
 assert.match(css,/height:66px!important;min-height:66px!important;max-height:66px!important/);
 assert.match(css,/atlas-compact\):has\(\.region-sheet\)\{height:min\(760px,94dvh\)/);
 assert.match(source,/startAdventure\(n,go,route\)/);
 assert.match(source,/route-choice[^\n]+atlas-scene/);
 assert.match(source,/scene.dataset.route!==route/);
});
test('town notices count actual actionable tasks and clear after consumption',()=>{
 const source=read('village.js'),fn=source.slice(source.indexOf('function townMenuAlerts('),source.indexOf('function mountStreet('));
 let points=2,guardians=[{pieces:5,need:5,owned:false,attempts:0},{pieces:1,need:6,owned:true,level:2,attempts:0},{pieces:0,need:6,attempts:1}];
 const ctx=vm.createContext({DumiStats:{points:()=>({left:points})},DumiGuardians:{info:(_,id)=>guardians[id],bookActions:()=>guardians.filter(g=>g.owned?g.level<10&&g.pieces>0:g.pieces>=g.need||g.attempts>0)}});vm.runInContext(fn,ctx);
 const first=ctx.townMenuAlerts({},{scrolls:2,exchanges:1});
 assert.equal(first.stats.n,2);assert.equal(first.draw.n,3);assert.equal(first.bosses.n,3);assert.equal(first.album.n,1);
 points=0;guardians=[];const second=ctx.townMenuAlerts({});
 for(const action of Object.values(second))assert.equal(action.n,0);
 assert.ok(!('luck' in first));assert.match(source,/menu-notice\[hidden\]\{display:none!important\}/);
 assert.match(source,/\.menu-notice\{position:absolute/);
 assert.match(source,/function mark\(\)\{\s*refreshMenuNotices\(\)/);
});
test('four routes require previous adventures, across difficulty grades',()=>{
 const source=read('game.js'),village=read('village.js'),fn=source.slice(source.indexOf('function huntCleared('),source.indexOf('function openRouteAtlas('));
 const R=require('../records.js'),ctx=vm.createContext({DumiRecords:R,window:{DumiSave:{developerDungeonAccess:()=>false}}});
 vm.runInContext(village.slice(village.indexOf('const DumiDemove='),village.indexOf('const VillageMissions='))+'\n'+fn,ctx);
 const D=vm.runInContext('DumiDemove',ctx),r=R.read({getItem:()=>null});r.journeyXP=59*R.stepXP;r.demoveTimes={};
 for(let n=0;n<=40;n++){
  for(let p=1;p<=4;p++){
   assert.equal(ctx.bossRouteLocked(r,n,'part'+p),false);
   if(p<4)assert.equal(ctx.bossRouteLocked(r,n,'part'+(p+1)),true);
   if(n<40)assert.equal(ctx.bossRouteLocked(r,n+1,'part1'),true);
   r.demoveTimes[n+'-'+p+'-hero']=30;
   assert.equal(D.cleared(r,n,p),true);
  }
  if(n<40&&n<5)r.clearedStages=n;
 }
 assert.match(source,/if\(bossRouteLocked\(records,n,route\)\)\{openRouteAtlas/);
 assert.match(source,/if\(!free&&bossRouteLocked\(records,records.selectedStage/);
 assert.match(source,/go.disabled=!can\|\|locked/);
 assert.match(source,/startAdventure\(0,null,DumiDemove.route\(DumiDemove.next\(records,0\)\)\)/);
 assert.match(source,/tip.hidden=!bossLocked/);
});
