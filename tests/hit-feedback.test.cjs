const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
process.chdir(path.resolve(__dirname,'..'));

const audio=fs.readFileSync('audio.js','utf8');
const field=fs.readFileSync('v2/index.html','utf8');
const script=audio.slice(audio.indexOf('/* Mobile hit feedback:'),audio.indexOf('})(window);',audio.indexOf('/* Mobile hit feedback:'))+'})(window);'.length);
function setup({userAgent='Android',vibration=true,saved=null}={}){
 let time=0,flashes=0;const vibrations=[],storage=new Map();
 if(saved!==null)storage.set('dumi-hit-feedback-v1',saved);
 const input={addEventListener(_type,f){this.change=f}},caption={};
 const navigator={userAgent,maxTouchPoints:userAgent==='Desktop'?0:5};
 if(vibration)navigator.vibrate=ms=>{vibrations.push(ms);return true};
 const document={hidden:false,getElementById:id=>id==='settingsHitFeedback'?input:caption,addEventListener(){}};
 const root={navigator,document,localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)},performance:{now:()=>time},matchMedia:()=>({matches:false}),addEventListener(){}};
 vm.runInNewContext(script,{window:root});
 return {root,feedback:root.DumiHitFeedback,input,caption,storage,vibrations,target:{animate(){flashes++}},advance:ms=>time+=ms,flashes:()=>flashes};
}
const android=setup();
assert.equal(android.input.checked,true);
android.feedback.hit(android.target);
assert.deepEqual(android.vibrations,[18]);assert.equal(android.flashes(),0);
android.advance(100);android.feedback.hit(android.target);assert.deepEqual(android.vibrations,[18]);
android.advance(150);android.feedback.hit(android.target);assert.deepEqual(android.vibrations,[18,18]);
android.input.checked=false;android.input.change();assert.equal(android.storage.get('dumi-hit-feedback-v1'),'0');
android.advance(300);android.feedback.hit(android.target);assert.deepEqual(android.vibrations,[18,18,0]);
assert.equal(setup({saved:'0'}).feedback.enabled(),false);
const ios=setup({userAgent:'iPhone',vibration:false});
ios.feedback.hit(ios.target);assert.equal(ios.flashes(),1);assert.match(ios.caption.textContent,/진동 미지원/);
ios.feedback.setEnabled(false);ios.advance(500);ios.feedback.hit(ios.target);assert.equal(ios.flashes(),1);
const desktop=setup({userAgent:'Desktop',vibration:false});desktop.feedback.hit(desktop.target);assert.equal(desktop.flashes(),0);
console.log('PASS: short pulses, throttling, saved switch, mobile-only visual fallback');

// Run the exact battle damage function: actual loss triggers feedback, a full shield does not.
const damage=field.slice(field.indexOf('function receiveHit('),field.indexOf('let scorePhase='));
let hits=0;
const context=vm.createContext({p:{hp:100},shield:12,clearedAt:null,battleSound:()=>{},t:1,forestProtectionUntil:-Infinity,receivedDamage:[],linked:true,mobileBattle:true,parent:{DumiHitFeedback:{hit(){hits++}}},$:()=>({})});
vm.runInContext(damage+'\nreceiveHit(10)',context);assert.equal(context.p.hp,100);assert.equal(hits,0);assert.equal(context.p.hurtAt,undefined);assert.equal(context.receivedDamage.length,0);
context.p.x=40;vm.runInContext('receiveHit(8,{x:10})',context);assert.equal(context.p.hp,94);assert.equal(context.p.hurtLoss,6);assert.equal(context.p.hurtDir,1);assert.equal(hits,1);
context.mobileBattle=false;vm.runInContext('receiveHit(8,{x:80})',context);assert.equal(context.p.hurtDir,-1);assert.equal(hits,1);
console.log('PASS: shielded hits and desktop do not vibrate');
