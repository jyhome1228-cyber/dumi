const assert=require('node:assert/strict'),{test}=require('node:test'),fs=require('node:fs'),path=require('node:path');
const api=require('../steam-motion.js'),root=path.resolve(__dirname,'..');
test('all five Steam Factory enemies have eight poses, valid anchors and transparent WebP atlases',()=>{
 assert.deepEqual(api.ids,[2,3,4,5,8]);assert.equal(api.names.length,8);
 for(const id of api.ids){
  assert.deepEqual(Object.keys(api.frames[id]),api.names.map(n=>id===2&&n==='jump'?'land':n));
  for(const [x,y,w,h,ax,ay,face] of Object.values(api.frames[id])){
   assert.ok(x>=0&&y>=0&&w>0&&h>0&&x+w<=2560&&y+h<=1280);assert.ok(ax>=0&&ax<=w&&ay>=0&&ay<=h+6&&[-1,0,1].includes(face));
  }
  for(const f of [id+'.webp','motion-'+id+'.webp']){
   const bytes=fs.readFileSync(path.join(root,'v2/steam/renewal',f));
   assert.equal(bytes.toString('ascii',0,4),'RIFF');assert.equal(bytes.toString('ascii',8,12),'WEBP');
  }
 }
});
test('animation pose follows existing machine combat state and priority',()=>{
 const t=10,b={hp:100,i:2};
 for(const [state,defeated,expected] of [
  [{},false,'idle'],[{moving:.7},false,'move'],[{i:3,slam:10.5},false,'jump'],
  [{hit:11,moving:1},false,'hit'],[{impact:11},false,'attack'],[{impact:10.08},false,'land'],[{contactFX:9.9},false,'attack'],
  [{slam:11},false,'skill'],[{i:3,slam:10.2},false,'skill'],[{contactFX:11},false,'idle'],
  [{},true,'celebrate'],[{hp:0},true,'down'],
 ])assert.equal(api.pose({...b,...state},t,defeated),expected);
});
test('stage 32 art is scoped and other maps retain their assets and static fallback',()=>{
 const v=fs.readFileSync(path.join(root,'v2/index.html'),'utf8'),r=fs.readFileSync(path.join(root,'regions.js'),'utf8');
 assert.match(v,/routeId===32\?window\.DumiSteamMotion/);
 assert.ok(r.includes('v2/steam/renewal/8.webp'));assert.ok(r.includes('v2/heart/8.webp'));assert.ok(r.includes('v2/clock/renewal/8.webp'));
 assert.ok(v.includes('else if(machine||moss)sprite(e.i,0,0,w)'));
 assert.ok(v.includes('if(!painted)sprite'));assert.ok(v.includes('routeId!==31&&routeId!==32&&routeId!==34'));
});
