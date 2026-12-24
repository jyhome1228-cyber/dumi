const test=require('node:test'),assert=require('node:assert/strict');
const {maps,create}=require('../scenery-renewal.js');
const fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..');
test('41 unique maps and nine priority maps, only pilot active',()=>{
 assert.equal(maps.length,41); assert.equal(new Set(maps.map(m=>m.name)).size,41);
 assert.deepEqual(maps.map(m=>m.id),Array.from({length:41},(_,i)=>i));
 assert.equal(maps.filter(m=>m.priority).length,9);
 assert.deepEqual(maps.filter(m=>m.assets).map(m=>m.id),[7]);
 for(const p of Object.values(maps[7].assets))assert.ok(fs.statSync(path.join(root,p)).size>0);
});
test('opt-in asset loading and no geometry mutation',async()=>{
 class FakeImage{constructor(){this.complete=true;this.naturalWidth=2172;this.naturalHeight=724}}
 assert.equal(create(8,{ImageClass:FakeImage,assetBase:'https://example.test/'}),null);
 const view=create(7,{ImageClass:FakeImage,assetBase:'https://example.test/'});
 const calls=[];const ctx=new Proxy({}, {get:(_,key)=> (...args)=>calls.push([key,...args])});
 const rect={a:0,b:1000,y:584,cam:0,W:800}; const before={...rect};
 assert.equal(view.drawFloor(ctx,rect),false);assert.ok(await view.prepare());
 assert.ok(view.drawBackdrop(ctx,{W:800,H:650,cam:0,L:7000}));
 assert.ok(view.drawFloor(ctx,rect));assert.deepEqual(rect,before);
 assert.ok(calls.some(c=>c[0]==='drawImage'&&c[3]===581));
});
test('failed images remain on legacy visuals',async()=>{
 class Broken{constructor(){this.complete=true;this.naturalWidth=0;this.naturalHeight=0}decode(){return Promise.reject(Error('missing'))}}
 const v=create(7,{ImageClass:Broken,assetBase:'https://example.test/'});
 assert.equal(await v.prepare(),false);
 assert.equal(v.drawBackdrop({},{}),false);
 assert.equal(v.drawFloor({},{}),false);
});
