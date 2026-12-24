const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const api=require('../scrap-motion.js');
const root=path.resolve(__dirname,'..');
test('stage 31 provides eight source poses for each of five monsters',()=>{
 assert.deepEqual(api.ids,[2,3,4,5,8]);assert.equal(api.names.length,8);
 for(const id of api.ids){
  assert.deepEqual(Object.keys(api.frames[id]),api.names);
  for(const [sx,sy,w,h,ax,ay,facing] of Object.values(api.frames[id])){
   assert.ok(sx>=0&&sy>=0&&sx+w<=2304&&sy+h<=1152);
   assert.ok(w>0&&h>0&&ax>0&&ax<w&&ay>0&&ay<h+12);
   assert.ok([-1,0,1].includes(facing));
  }
  for(const f of [id+'.webp','motion-'+id+'.webp']){
   const bytes=fs.readFileSync(path.join(root,'v2/scrap/renewal',f));
   assert.equal(bytes.toString('ascii',0,4),'RIFF');assert.equal(bytes.toString('ascii',8,12),'WEBP');
  }
 }
});
test('selected poses follow combat timestamps with clear priorities',()=>{
 const e={i:3,hp:100,hit:0,impact:0,slam:0,moving:0,lift:0},t=10;
 const check=(patch,name,defeated=false)=>assert.equal(api.pose({...e,...patch},t,defeated),name);
 check({},'idle');check({moving:.8},'move');check({slam:10.5},'skill');check({slam:10.5,lift:15},'jump');
 check({impact:10.25},'attack');check({contactFX:9.9},'attack');check({hit:10.1,impact:10.25},'hit');
 check({hp:0,hit:11},'down');check({},'celebrate',true);check({hp:0},'down',true);
});
test('renewal stays scoped to the first machine forest and retains a static fallback',()=>{
 const v=fs.readFileSync(path.join(root,'v2/index.html'),'utf8');
 assert.match(v,/routeId===31\?window\.DumiScrapMotion/);
 assert.match(v,/if\(scrapMotion\?\.draw\(c,e\.i/);
 assert.match(v,/if\(!painted\)sprite/);
 const r=fs.readFileSync(path.join(root,'regions.js'),'utf8');
 assert.match(r,/v2\/scrap\/renewal\/8\.webp/);
 assert.match(r,/v2\/steam\/renewal\/8\.webp/);
 assert.match(r,/v2\/assembly\/8\.webp/);
});
