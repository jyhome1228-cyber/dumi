const assert=require('node:assert/strict'),{test}=require('node:test'),fs=require('node:fs'),path=require('node:path');
const api=require('../sea-motion.js'),root=path.resolve(__dirname,'..');
test('all five sea creatures have eight valid atlas poses',()=>{
 assert.deepEqual(api.ids,[2,3,4,5,8]);assert.equal(api.names.length,8);
 for(const id of api.ids){
  assert.deepEqual(Object.keys(api.frames[id]),api.names);
  for(const [x,y,w,h,ax,ay,face] of Object.values(api.frames[id]))assert.ok(x>=0&&y>=0&&w>0&&h>0&&x+w<=1536&&y+h<=864&&ax>=0&&ax<=w&&ay>=0&&ay<=h+6&&[-1,0,1].includes(face));
  for(const name of ['motion-'+(api.ids.indexOf(id)+1)+'.webp']){
   const b=fs.readFileSync(path.join(root,'assets/sea-motion-v2',name));assert.equal(b.toString('ascii',0,4),'RIFF');assert.equal(b.toString('ascii',8,12),'WEBP');
  }
 }
});
test('sea animation follows existing cast, rush, impact and boss state without modifying AI',()=>{
 const t=10,b={hp:100,i:2};
 for(const [state,defeated,name] of [
  [{lift:25},false,'idle'],[{moving:.7},false,'move'],[{cast:10.55},false,'skill'],[{cast:9.9},false,'attack'],
  [{i:4,rush:11,wind:10.2},false,'skill'],[{i:4,rush:11,wind:9.9},false,'attack'],
  [{hit:11,cast:9.9},false,'hit'],[{impact:11},false,'attack'],
  [{i:5,slam:10.5,skill:1},false,'skill'],[{i:8,slam:10.5,skill:2},false,'skill'],[{i:8,impact:11,skill:2},false,'special'],
  [{i:8,slam:11,skill:1},false,'skill'],[{},true,'celebrate'],[{hp:0},true,'down']
 ])assert.equal(api.pose({...b,...state},t,defeated),name);
});
test('only stage 7 uses the new art, with static fallback and preserved neighbouring assets',()=>{
 const v=fs.readFileSync(path.join(root,'v2/index.html'),'utf8'),r=fs.readFileSync(path.join(root,'regions.js'),'utf8');
 assert.match(v,/routeId===7\?window\.DumiSeaMotion/);
 assert.ok(v.includes("routeId===7?'sea/renewal/'+i+'.webp'"));assert.ok(v.includes('else if(routeId===7)sprite(e.i,0,0,w)'));
 assert.ok(r.includes("n===7?'v2/sea/renewal/8.webp'"));assert.ok(r.includes('v2/lava/renewal/8.webp'));assert.ok(r.includes('v2/steam/renewal/8.webp'));
});