const test=require('node:test');
const assert=require('node:assert/strict');
const R=require('../records.js');
function storage(){let raw=null,writes=0;return {getItem:()=>raw,setItem:(k,v)=>{raw=v;writes++},snapshot:()=>JSON.parse(raw),get writes(){return writes}}}
for(const [name,change] of [
 ['BP draw',r=>{r.bp=784}],
 ['boss draw',r=>{r.bp=375;r.guardianRosterV2={2:{summoned:true,wild:false}}}],
 ['normal monster',r=>{r.bp=375;r.mobAlbum={mob:{owned:true,tries:0}}}],
 ['scroll',r=>{r.bp=375;r.mobAlbum={mob:{owned:false,tries:1}}}],
 ['duplicate BP',r=>{r.bp=2375}],
 ['failed summon',r=>{r.mobAlbum={mob:{owned:false,tries:0}}}],
 ['equipment rank',r=>{r.bp=1275;r.gearRanks={helmet:2}}]
]){
 test(name+' is durable but not live until reveal',()=>{
  const db=storage(),live={version:1,bp:1375,mobAlbum:{mob:{owned:false,tries:1}},guardianRosterV2:{},gearRanks:{helmet:1}};
  assert.equal(R.save(db,live),true);
  const before=JSON.stringify(live),next=JSON.parse(before);change(next);
  const publish=R.stageReward(db,live,next);
  assert.equal(typeof publish,'function');assert.equal(R.rewardPending(),true);
  assert.equal(JSON.stringify(live),before,'HUD/collection must still see old values');
  assert.equal(db.snapshot().bp,next.bp,'reload must recover the committed outcome');
  assert.deepEqual(db.snapshot().mobAlbum,next.mobAlbum);
  assert.deepEqual(db.snapshot().guardianRosterV2,next.guardianRosterV2);
  assert.deepEqual(db.snapshot().gearRanks,next.gearRanks);
  assert.equal(R.stageReward(db,live,next),null,'double-click cannot roll twice');
  assert.equal(R.save(db,live),false,'stale autosave cannot undo the draw');
  assert.equal(db.writes,2);
  assert.equal(publish(),true);
  assert.equal(R.rewardPending(),false);
  for(const k of ['bp','mobAlbum','guardianRosterV2','gearRanks'])assert.deepEqual(live[k],next[k]);
  assert.equal(publish(),false,'duplicate completion is harmless');
  assert.equal(db.writes,2);
  assert.equal(R.save(db,live),true);
 });
}
test('storage failure leaves no reward or lock',()=>{
 const live={bp:1000};const db={setItem(){throw Error('quota')}};
 assert.equal(R.stageReward(db,live,{bp:500}),null);
 assert.equal(live.bp,1000);assert.equal(R.rewardPending(),false);
});
