const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const read=f=>fs.readFileSync(f,'utf8');
test('middle and final bosses pursue an attacker without returning to spawn',()=>{
 const s=read('v2/index.html'),mid={i:5,hp:30,x:2600,f:[2220,2900,584]},boss={i:8,hp:100,x:5560,f:[5000,6000,584]};
 const c=vm.createContext({mid,finalBoss:boss,L:6000});
 vm.runInContext(s.slice(s.indexOf('function alertBoss('),s.indexOf('function hitFoe(')),c);
 c.alertBoss(mid);c.alertBoss(boss);assert.equal(mid.aggro,true);assert.equal(boss.aggro,true);assert.equal(mid.f[0],0);assert.equal(mid.f[1],2920);assert.equal(boss.f[0],0);assert.equal(boss.f[1],6000);
 for(const e of [mid,boss]){
  const start=e.x;for(let i=0;i<120;i++)e.x+=c.bossChase(e,100,.016);
  assert.ok(e.x<start-250);assert.equal(e.dir,-1);
  assert.ok(c.bossChase(e,e.x+500,.016)>0);assert.equal(c.bossChase(e,e.x+20,.016),0);
 }
 assert.match(s,/alertBoss\(e\);/);assert.match(s,/boss&&e.aggro/);assert.match(s,/e\.x\+bossChase\(e,p\.x,dt\)/);
});
test('removed legacy scrolls do not enter the live bag, actual rewards remain visible',()=>{
 const g=read('game.js'),bag=g.slice(g.indexOf('const DumiBag='),g.indexOf('window.DumiBag=DumiBag'));
 assert.doesNotMatch(bag,/새잎 소환서|해골 소환서|왕관 소환서|forestItems|whaleTickets/);
 assert.match(bag,/forestAlbum\?\.inventory/);assert.match(bag,/DumiEquipment\?\.inv\(records\)/);assert.ok(require("../equipment.js").inv({fieldBag:{drop01:2}}).some(o=>o.i==="drop01"&&o.n===2));assert.match(bag,/guardian-piece-/);
 assert.doesNotMatch(g.slice(g.indexOf('function settleForestItems'),g.indexOf('let pendingTownLevelUp')),/records\.forestItems/);
});
test('mission board includes village quests and account missions, and first guidance teaches colors',()=>{
 const v=read('village.js'),t=read('tutorial.js');
 assert.match(v,/journal.onclick=.*missionBoard/);assert.match(v,/VillageMissions.list\(records\)/);
 for(const phrase of ['모험 퀘스트','일일 미션','주간 미션','수락 가능','보상 받기','수령 완료','DumiProgress.entries(records,tab)'])assert.ok(v.includes(phrase),phrase);
 for(const phrase of ['초록 · 새 퀘스트','회색 · 진행 중','금색 · 보상 받기']){assert.ok(v.includes(phrase));assert.ok(t.includes(phrase))}
});
