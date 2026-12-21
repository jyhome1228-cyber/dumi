const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm')
const src=fs.readFileSync(require('node:path').join(__dirname,'../v2/index.html'),'utf8')
const slice=(a,b)=>src.slice(src.indexOf(a),src.indexOf(b,src.indexOf(a)))
const context=vm.createContext({console})
vm.runInContext(`
let autoHunt=false,ready=true,paused=false,askingExit=false,hiddenScene=null,visit=null,endless=false,clearedAt=null,t=1,joyPointer=null;
let L=6000,reach=100,mid={hp:1},floors=[[0,L,584]],p={x:100,y:584,hp:100,floor:floors[0],jumps:0},foes=[],loot=[];
const giant=e=>e.visit===3;const finalBoss={hp:100,x:5500,y:584,f:floors[0]},clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),has=()=>false,eligible=e=>e.hp>0&&(e!==finalBoss||mid.hp<=0);
let syncCount=0;const syncAuto=()=>syncCount++;const dropPlatform=()=>{p.floor=null;p.v=160};
const huntDesktop={},huntAuto={};
`+slice('function setHunt(enabled){','for(const button of [huntDesktop,huntAuto])')+slice('let huntTarget=null,huntCheckAt=0','const clamp=(v,a,b)')+`
this.api={setHunt,stopHunt,huntTick,get:()=>autoHunt,reset:()=>{p.x=100;p.y=584;p.hp=100;p.floor=floors[0];p.jumps=0;foes=[];loot=[];mid.hp=1;clearedAt=null;setHunt(false);t+=1},foes:(a)=>foes=a,loot:(a)=>loot=a,clear:()=>{mid.hp=0;clearedAt=t},p,finalBoss,floors}
`,context)
const a=context.api;
assert.equal(a.huntTick(),0)
a.setHunt(true);a.foes([{hp:10,x:400,y:584,f:a.floors[0]}]);assert.equal(a.huntTick(),1)
a.stopHunt();assert.equal(a.huntTick(),0)
a.reset();a.setHunt(true);a.foes([a.finalBoss]);assert.equal(a.huntTick(),0)
a.reset();a.setHunt(true);a.foes([{hp:10,x:140,y:425,f:[100,300,425]}]);a.huntTick();assert.equal(a.p.jumps,1)
a.reset();a.setHunt(true);a.clear();a.loot([{i:5,prize:0,x:400,y:584,dx:0}]);assert.equal(a.huntTick(),1)
a.loot([]);a.huntTick();assert.equal(a.get(),false)
a.reset();a.p.hp=0;a.setHunt(true);assert.equal(a.get(),false)
assert.match(src,/autoHunt&&near&&joyPointer===null/)
assert.match(src,/id="huntDesktop"/)
assert.match(src,/stopHunt\(\);joyPointer=e.pointerId/)
assert.match(src,/autoHunt&&ultimate&&p.hp>0/)
console.log('Auto hunt: off/on, desktop chase, mid-boss gate, jumping, loot chase, clear stop, zero HP guard, UI/manual stop and ultimate hooks passed')
