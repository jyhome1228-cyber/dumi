const assert=require('node:assert/strict'),{test}=require('node:test'),fs=require('node:fs'),path=require('node:path');
const api=require('../lava-motion.js'),root=path.resolve(__dirname,'..');
test('all five original Flame Canyon enemies have eight transparent atlas poses',()=>{
 assert.deepEqual(api.ids,[2,3,4,5,8]);assert.equal(api.names.length,8);
 for(const id of api.ids){
  assert.deepEqual(Object.keys(api.frames[id]),api.names);
  for(const [x,y,w,h,ax,ay,face] of Object.values(api.frames[id])){
   assert.ok(x>=0&&y>=0&&w>0&&h>0&&x+w<=1536&&y+h<=864);assert.ok(ax>=0&&ax<=w&&ay>=0&&ay<=h+6&&[-1,0,1].includes(face));
  }
  for(const f of ['motion-'+(api.ids.indexOf(id)+1)+'.webp']){
   const bytes=fs.readFileSync(path.join(root,'assets/lava-motion-v2',f));
   assert.equal(bytes.toString('ascii',0,4),'RIFF');assert.equal(bytes.toString('ascii',8,12),'WEBP');
  }
 }
});
test('poses follow existing combat timestamps with clear priorities',()=>{
 const t=10,base={hp:100,i:2};
 for(const [state,defeated,expected] of [
  [{},false,'idle'],[{moving:.7},false,'move'],[{moving:.7,lift:26},false,'move'],[{leap:11},false,'move'],
  [{hit:11,moving:1},false,'hit'],[{impact:11},false,'attack'],[{contactFX:9.9},false,'attack'],
  [{wind:11,rush:12},false,'skill'],[{rush:11},false,'attack'],[{slam:12},false,'skill'],[{i:5,slam:12,skill:1,lift:100},false,'skill'],[{i:5,impact:11,skill:1},false,'special'],[{i:5,lift:31},false,'idle'],[{cast:9.9},false,'attack'],
  [{},true,'celebrate'],[{hp:0},true,'down'],
 ])assert.equal(api.pose({...base,...state},t,defeated),expected);
});
test('only stage 8 uses Flame Canyon motion and scenery stays separate',()=>{
 const v=fs.readFileSync(path.join(root,'v2/index.html'),'utf8'),r=fs.readFileSync(path.join(root,'regions.js'),'utf8');
 assert.match(v,/routeId===8\?window\.DumiLavaMotion/);
 assert.ok(r.includes('v2/lava/renewal/8.webp'));assert.ok(r.includes('v2/teator37/8.webp'));assert.ok(v.includes('else if(routeId===8)sprite(e.i,0,0,w)'));
 assert.ok(r.includes('"bg": "v2/bloom/forest.webp"'));
 assert.ok(v.includes('if(!painted)sprite'));
});
