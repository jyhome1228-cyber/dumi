const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),S=require('../combat-audio.js');
test('each stage and monster archetype has a stable distinct voice with boss register',()=>{
 const set=new Set();
 for(let stage=0;stage<41;stage++)for(const index of [2,3,4,5,8]){
  const p=S.profile(stage,index);assert.ok(p.pitch>100&&p.pitch<1200&&p.tail>0);
  assert.equal(p.boss,index>=5);set.add(JSON.stringify(p));
 }
 assert.equal(set.size,205);assert.notEqual(S.profile(0,2).pitch,S.profile(0,3).pitch);
 assert.equal(S.profile(31,8).element,'metal');
 assert.equal(S.profile(0,8,'winter').element,'ice');
});
test('all combat sounds schedule bounded voices and dedupe rapid events',()=>{
 const nodes=[];const ap={value:0,setValueAtTime(v,t){assert.ok(Number.isFinite(v)&&Number.isFinite(t))},linearRampToValueAtTime(v,t){assert.ok(v>0&&v<1&&Number.isFinite(t))},exponentialRampToValueAtTime(v,t){assert.ok(v>0&&Number.isFinite(t))}};
 const node=()=>({gain:{...ap},frequency:{...ap},Q:{value:0},connect(){},disconnect(){},start(t){assert.ok(Number.isFinite(t))},stop(t){assert.ok(Number.isFinite(t));nodes.push(this)}});
 const ctx={currentTime:0,state:'running',createOscillator:node,createGain:node,createBiquadFilter:node,createBufferSource:node};
 const mixer=S.create({ctx,output:node(),noise:{}});
 for(const kind of ['hit','dead','attack','enemy','ultimate','area','heal','hurt','slam']){
  ctx.currentTime+=1;assert.equal(mixer.play(kind,{stage:31,index:8,theme:3,form:2}),true);
  assert.equal(mixer.play(kind,{stage:31,index:8}),false);
  nodes.splice(0).forEach(n=>n.onended());assert.equal(mixer.size(),0)
 }
 ctx.currentTime+=1;
 for(const dt of [0,.084,.096]){
  ctx.currentTime+=dt;
  assert.equal(mixer.play('hit',{stage:0,index:2,form:3}),true);
  assert.equal(mixer.play('hit',{stage:0,index:3,form:3}),false);
  nodes.splice(0).forEach(n=>n.onended());
 }
 ctx.currentTime+=1;for(const kind of ['hit','dead','attack','enemy','ultimate','area','heal','hurt','slam'])mixer.play(kind);
 assert.ok(mixer.size()<=14);ctx.state='suspended';assert.equal(mixer.play('heal'),false);
});
test('battle events and parent mixer are wired without bypassing sound settings',()=>{
 const v=fs.readFileSync('v2/index.html','utf8'),a=fs.readFileSync('audio.js','utf8'),h=fs.readFileSync('game/index.html','utf8');
 assert.match(v,/battleSound\(e.hp\?'hit':'dead',e\)/);
 for(const kind of ['attack','enemy','ultimate','area','heal','hurt','slam'])assert.ok(v.includes("battleSound('"+kind+"'"));
 assert.match(a,/if\(muted\|\|!effectsLevel\|\|doc\?\.hidden\)return false/);
 assert.match(h,/combat-audio\.js\?v=[^"']+["'][^>]*><\/script>[\s\S]*?src="audio\.js\?v=/);
});
