const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const read=name=>fs.readFileSync(name,'utf8');
test('all four careers present their actual dungeon skills and select the current form',()=>{
 const code=read('game.js').split('const careerLore=')[1].split('function mintStages()')[0];
 const ctx={DumiRecords:{forms:['듀미','듀듀미','튜미','듀미크']},jobSprites:['a','b','c','d']};
 vm.createContext(ctx);vm.runInContext('const careerLore='+code,ctx);
 const forest=read('v2/index.html');
 for(let i=0;i<4;i++){
  const detail=ctx.careerDetail(i);
  for(const m of detail.matchAll(/<strong>(.*?)<\/strong>/g))assert.ok(forest.includes(m[1]),m[1]);
 }
 const html=ctx.jobGuide({form:1,level:25,pct:'22%',name:'듀듀미'});
 assert.match(html,/data-career="1" aria-pressed="true"/);
 assert.match(html,/15레벨 남음/);
});
test('arrival waits for actual auth or guest entry before showing, and blocks overlapping tutorial',()=>{
 const village=read('village.js'),account=read('account.js'),tutorial=read('tutorial.js');
 assert.match(account,/hasEntered:\(\)=>!!current\|\|guestActive/);
 assert.match(village,/!window.DumiSave\?\.hasEntered\?\.\(\)/);
 assert.match(village,/document.body.append\(cover\)/);
 assert.match(tutorial,/!window.__dumiTownEntered\|\|window.__dumiTownArriving/);
});
test('summon payment remains available only for a selected eligible monster; result links remain usable',()=>{
 const v=read('village.js'),g=read('game.js');
 assert.match(v,/\!g&&m\?'<label class="payment-label"/);
 assert.match(v,/balance\(i\)>0\?'<option/);
 assert.match(v,/if\(\!\(a.tries>0\)\|\|!balance\(choice\)\)return/);
 assert.match(g,/<details class="result-more">/);
 for(const id of ['dialogRecords','dialogCollection','dialogHelp','resultBossBook','resultNextStage'])assert.ok(g.includes('id="'+id+'"'));
});
