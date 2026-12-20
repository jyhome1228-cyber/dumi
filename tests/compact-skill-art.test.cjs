const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const U=require('../guardian-ultimates.js');
test('large skill paintings are compacted proportionally, especially on mobile',()=>{
 for(const size of [16,32,64,72])assert.equal(U.artScale(size,size,true),1);
 for(const size of [90,120,160,186,255,600]){
  const desktop=size*U.artScale(size,size,false),mobile=size*U.artScale(size,size,true);
  assert.ok(desktop<=144&&mobile<=112&&mobile<desktop&&desktop<size);
 }
 assert.equal(U.artScale(160,80,true),U.artScale(80,160,true));
 const v=fs.readFileSync('v2/index.html','utf8');
 assert.match(v,/DumiUltimates.paint\(c,ultimateFx,t,window.MonsterArt,ultimateArt,reduced,mobileBattle\)/);
 assert.match(v,/sigil\(x,y,r,1,id\)/);
});
test('mobile audio activation queues the first deliberate skill until resume and does not replay it twice',async()=>{
 const a=fs.readFileSync('audio.js','utf8'),v=fs.readFileSync('v2/index.html','utf8');
 const unlock=a.slice(a.indexOf('function unlock(event)'),a.indexOf('function cleanup('));
 const combat=a.slice(a.indexOf('function flushCombat()'),a.indexOf('function play(k)'));
 let resolveResume,primes=0,resumes=0;const played=[],duck=[];
 const ctx={state:'suspended',currentTime:1,sampleRate:48000,destination:{},createBuffer:()=>({}),createBufferSource:()=>({connect(){},start(){primes++},disconnect(){}}),resume(){resumes++;return new Promise(r=>resolveResume=r)}};
 const sandbox=vm.createContext({ctx,root:{navigator:{}},doc:{hidden:false,documentElement:{dataset:{}}},
  muted:false,effectsLevel:100,touchAudio:true,hasActivated:false,mainMode:'running',resumePending:false,resumeAttempt:0,lastResumeAt:0,next:0,combatCount:0,setup:()=>true,
  composerSong:()=>'',desired:()=>'',failedAt:new Map(),tick(){},publishState(){},pendingCombat:null,combatMixer:null,sfx:{},noise:{},cleanup(){},
  musicDuck:{gain:{cancelScheduledValues(){},setTargetAtTime(...args){duck.push(args)}}},
  DumiCombatSfx:{create:()=>({play(kind){played.push(kind);return true}})}});
 vm.runInContext(unlock+combat,sandbox);
 sandbox.unlock({isTrusted:true,type:'pointerdown',pointerType:'touch'});
 assert.equal(resumes,0);
 sandbox.unlock({isTrusted:true,type:'touchend'});
 assert.equal(primes,1);assert.equal(resumes,1);
 assert.equal(sandbox.combat('ultimate',{stage:0}),false);
 assert.equal(played.length,0);assert.equal(resumes,1);
 ctx.state='running';resolveResume();await new Promise(setImmediate);
 assert.deepEqual(played,['ultimate']);assert.equal(sandbox.doc.documentElement.dataset.combatSfxLast,'ultimate');
 sandbox.flushCombat();assert.equal(played.length,1);assert.equal(duck[0][0],.76);assert.equal(duck[1][0],1);
 sandbox.muted=true;assert.equal(sandbox.combat('heal'),false);
 assert.match(v,/\['pointerdown','pointerup','touchend','click','keydown'\]/);
 assert.match(v,/audio.unlock\(e\)/);
});
