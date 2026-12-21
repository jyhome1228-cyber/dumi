const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const read=name=>fs.readFileSync(name,'utf8');
test('all four careers present their actual dungeon skills and select the current form',()=>{
 const code=read('game.js').split('const careerLore=')[1].split('function mintStages()')[0];
 const ctx={records:{},DumiRecords:{forms:['듀미','듀듀미','튜미','듀미크'],journey:()=>({form:1})},jobSprites:['a','b','c','d']};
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
test('monster summon uses only its own scroll; result links remain usable',()=>{
 const v=read('village.js'),g=read('game.js');
 assert.doesNotMatch(v,/summonPayment|payment-label|balance\(choice\)/);
 const economy=require('../economy.js');
 const r={bp:1000,mobAlbum:{a:{tries:1},b:{tries:5}}};
 const outcome=economy.summon(r,{id:'a'},{},()=>.99);
 assert.equal(outcome.next.mobAlbum.a.tries,0);assert.equal(outcome.next.mobAlbum.b.tries,5);assert.equal(outcome.next.bp,1000);assert.equal(r.mobAlbum.a.tries,1);
 assert.equal(economy.summon(outcome.next,{id:'a'},{},()=>0),null);
 assert.match(v,/const ready=g\?!g.owned&&g.pieces>=g.need:!!m&&a.tries>0/);
 assert.match(v,/pool.filter\(m=>read\(m\).tries>0\)/);
 assert.match(g,/class="fn-actions"/);for(const label of ['Return to Town','Retry','Boss Challenge','Next Dungeon'])assert.ok(g.includes(label));
 for(const id of ['dialogRecords','dialogCollection','dialogHelp','resultNextStage'])assert.ok(g.includes('id="'+id+'"'));
});
