const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
process.chdir(path.resolve(__dirname,'..'));

const game=fs.readFileSync('game.js','utf8');
const field=fs.readFileSync('v2/index.html','utf8');

// Use the actual viewport helper with mocked Safari viewport changes.
const layoutCode=game.slice(game.indexOf('let lobbyViewportTimers='),game.indexOf('function syncBattleReadout('));
const style={},pending=new Map();
let id=0,scrolls=0;
const win={visualViewport:{height:620,scale:1},innerHeight:440,scrollX:0,scrollY:10,scrollTo(){this.scrollX=this.scrollY=0;scrolls++}};
const context=vm.createContext({
 window:win,mode:'ready',touchDevice:true,
 game:{classList:{contains:()=>true}}, $:()=>({classList:{contains:()=>false}}),
 document:{body:{style:{setProperty:(k,v)=>style[k]=v}},querySelector:()=>({getBoundingClientRect:()=>({height:76})}),documentElement:{clientHeight:440}},
 requestAnimationFrame:f=>f(),setTimeout:(f,d)=>{pending.set(++id,f);return id},clearTimeout:k=>pending.delete(k)
});
vm.runInContext(layoutCode+'\nrefreshLobbyViewport()',context);
assert.equal(style['--dumi-visible-height'],'620px');
assert.equal(style['--dumi-lobby-head'],'76px');
assert.equal(scrolls,1);
context.mode='forest-run';win.visualViewport.height=350;
vm.runInContext('syncLobbyViewport()',context);
assert.equal(style['--dumi-visible-height'],'620px','battle viewport must not replace town height');
context.mode='ready';win.visualViewport.height=680;
vm.runInContext('refreshLobbyViewport()',context);
assert.equal(style['--dumi-visible-height'],'680px');
win.visualViewport.height=710;
for(const callback of pending.values())callback();
assert.equal(style['--dumi-visible-height'],'710px','late Safari viewport changes must be measured');
win.visualViewport.scale=1.5;win.visualViewport.height=400;
vm.runInContext('syncLobbyViewport()',context);
assert.equal(style['--dumi-visible-height'],'710px','do not relayout on pinch zoom');
console.log('PASS: viewport return, delayed resize, battle and zoom guards');

// Verify each kind of ordinary mob on every stage, across all difficulties.
const balanceCode=field.slice(field.indexOf('function dungeonMobHP('),field.indexOf('function spawn(x,f,i)'));
const balance=vm.runInNewContext(balanceCode+'\ndungeonMobHP');
const grades=['easy','normal','hero','legend'];
assert.deepEqual(grades.map(g=>[2,3,4].map(i=>balance(i,1,g))),[[20,23,26],[26,30,34],[47,54,61],[109,126,143]]);
for(let stage=0;stage<=40;stage++){
 const scale=1.1**Math.min(stage,20)*1.065**Math.max(0,stage-20);
 for(const i of [2,3,4]){
  const hp=grades.map(g=>balance(i,scale,g));
  assert(hp.every((n,index)=>!index||n>hp[index-1]));
  assert(hp[1]>Math.round((i+1)*6*scale));
 }
 for(const grade of grades){
  assert(balance(2,scale,grade)<balance(3,scale,grade));
  assert(balance(3,scale,grade)<balance(4,scale,grade));
 }
}
console.log('PASS: 41 stage curves, 3 tiers, 4 distinct difficulty levels');
// Verify actual shared HP and after-critical budgets, including overlevelled builds.
const regional=fs.readFileSync('regions.js','utf8');
const curves=vm.runInNewContext(regional+'\n;({forestFinalHP,forestMidHP,forestHitFraction,forestHitCap})');
const {forestFinalHP:finalHP,forestMidHP:midHP,forestHitCap:hitCap}=curves;
const stage=2,lv=5,scale=1.1**stage;
const hp=[2,3,4].map(i=>balance(i,scale,'normal'));
// Level 5 with four attack points; criticals and collection bonuses never bypass the ceiling.
assert.deepEqual(hp.map((n,i)=>Math.ceil(n/Math.min(14,hitCap(n,i+2,'normal',false,lv,stage)))),[3,3,3]);
assert.deepEqual(hp.map((n,i)=>Math.ceil(n/hitCap(n,i+2,'normal',false,lv,stage))),[2,3,3]);
assert(hp.every((n,i)=>hitCap(n,i+2,'normal',true,lv,stage)<n),'F cannot one-shot normal mobs');
for(let n=0;n<=40;n++){
 const mid=grades.map(g=>midHP(n,g)),final=grades.map(g=>finalHP(n,g));
 assert(mid.every((v,i)=>!i||v>mid[i-1]),'mid boss grades must differ');
 assert(final.every((v,i)=>!i||v>final[i-1]),'final boss grades must differ');
}
const boss=finalHP(stage,'normal');
assert(Math.ceil(boss/hitCap(boss,8,'normal',false,lv,stage))>=19,'final boss requires approximately 20 basic volleys even with stacked attack');
assert(Math.ceil(boss/hitCap(boss,8,'normal',true,lv,stage))>=10,'F has a distinct full-cast ceiling');
for(const grade of ['hero','legend']){
 for(const hits of [1,2,4,6]){
  const h=finalHP(stage,grade),budget=hitCap(h,8,grade,true,60,stage,hits);
  assert(budget*hits<=Math.ceil(h*curves.forestHitFraction(8,grade,true,60,stage)));
 }
 assert.equal(hitCap(boss,8,grade,false,5,stage),hitCap(boss,8,grade,false,60,stage),'hard grades do not lose their caps when overlevelled');
}
assert(hitCap(boss,8,'normal',false,30,stage)>hitCap(boss,8,'normal',false,lv,stage),'normal retains meaningful growth');
assert(field.includes('signature&&!visit?Math.min(cap,raw):raw'),'signature critical damage is subject to the final cap');
console.log('PASS: Lv.5 stage 2 mobs, boss cast budgets, all 41 boss curves and evolved builds');


 
// Low difficulty still has real contact damage even with very high defense.
const incoming=vm.runInNewContext(regional+'\nforestIncomingDamage');
for(let stage=0;stage<=40;stage++)for(const grade of grades)for(const kind of [2,5,8]){const normal=incoming(9,grade,0,stage,kind,100);const defended=incoming(9,grade,999,stage,kind,100);assert(defended>0&&defended<=normal&&normal<100);}
assert(incoming(9,'easy',0,0,8)<incoming(9,'normal',0,0,8));
assert(field.includes('mp+(endless?4:3.2)*regenTime'));
assert(field.includes('DumiRecords.enemyBP(routeId,e.i,difficulty)'),'shared payout formula');
console.log('PASS: damage pressure, defense floors, MP policy and easy rewards');

// The follow camera cannot expose a flat black ground rectangle on mobile.
const floorCode=field.slice(field.indexOf('function floor([a,b,y])'),field.indexOf('const names=lava?'));
for(const stoneDeck of [false,true]){
 for(const mobileBattle of [false,true]){
  let fills=0,tiles=0;
  const ctx=vm.createContext({
   visit:null,visitFade:null,sceneryPreview:null,machine:false,terrain:{width:1536},stoneDeck,mobileBattle,cam:0,W:480,ancient:null,whaleGarden:false,
   c:{createLinearGradient:()=>({addColorStop(){}}),fillRect(){fills++},save(){},restore(){},translate(){},scale(){}},
   tile(){tiles++}
  });
  vm.runInContext(floorCode+'\nfloor([0,6000,584])',ctx);
  assert(tiles>0,'terrain art is still drawn');
  assert.equal(fills,mobileBattle?0:1,'flat base rectangle must never be drawn on mobile');
 }
}
console.log('PASS: mobile terrain keeps art without opaque ground strip');
