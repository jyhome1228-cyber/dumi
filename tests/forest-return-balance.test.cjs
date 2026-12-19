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
 game:{classList:{contains:()=>true}},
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
assert.deepEqual(grades.map(g=>[2,3,4].map(i=>balance(i,1,g))),[[26,37,51],[30,44,60],[48,70,96],[72,106,144]]);
for(let stage=0;stage<=30;stage++){
 const scale=1.1**stage;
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
console.log('PASS: 31 stage curves, 3 tiers, 4 distinct difficulty levels');

 
// Low difficulty still has real contact damage even with very high defense.
const damageCode=field.slice(field.indexOf('function dungeonIncomingDamage('),field.indexOf('function incomingFrom(source,points)'));
const incoming=vm.runInNewContext(damageCode+'\ndungeonIncomingDamage');
assert.deepEqual(grades.map(g=>incoming(4,g,0,false)),[4,5,10,20]);
assert.deepEqual(grades.map(g=>incoming(4,g,999,false)),[2,3,5,10]);
assert.deepEqual(grades.map(g=>incoming(9,g,999,true)),[5,7,13,25]);
assert(incoming(9,'easy',0,true)<incoming(9,'normal',0,true));
assert(field.includes('mp+(endless?4:3.2)*dt'));
assert(field.includes("difficulty==='easy'?.5:1"),'easy BP multiplier is unchanged');
console.log('PASS: damage pressure, defense floors, MP policy and easy rewards');

// The follow camera cannot expose a flat black ground rectangle on mobile.
const floorCode=field.slice(field.indexOf('function floor([a,b,y])'),field.indexOf('const names=lava?'));
for(const stoneDeck of [false,true]){
 for(const mobileBattle of [false,true]){
  let fills=0,tiles=0;
  const ctx=vm.createContext({
   terrain:{width:1536},stoneDeck,mobileBattle,cam:0,W:480,ancient:null,whaleGarden:false,
   c:{createLinearGradient:()=>({addColorStop(){}}),fillRect(){fills++},save(){},restore(){},translate(){},scale(){}},
   tile(){tiles++}
  });
  vm.runInContext(floorCode+'\nfloor([0,6000,584])',ctx);
  assert(tiles>0,'terrain art is still drawn');
  assert.equal(fills,mobileBattle?0:1,'flat base rectangle must never be drawn on mobile');
 }
}
console.log('PASS: mobile terrain keeps art without opaque ground strip');
