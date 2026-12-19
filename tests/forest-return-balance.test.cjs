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
assert.deepEqual(grades.map(g=>[2,3,4].map(i=>balance(i,1,g))),[[21,31,42],[30,44,60],[48,70,96],[72,106,144]]);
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
