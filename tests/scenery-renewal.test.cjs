const test=require('node:test'),assert=require('node:assert/strict');
const {maps,create,enabled}=require('../scenery-renewal.js');
const fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..');
test('41 unique maps, nine priority maps, all forty-one scenery maps released',()=>{
 assert.equal(maps.length,41);assert.equal(new Set(maps.map(m=>m.name)).size,41);
 assert.deepEqual(maps.map(m=>m.id),Array.from({length:41},(_,i)=>i));
 assert.equal(maps.filter(m=>m.priority).length,9);
 assert.deepEqual(maps.filter(m=>m.assets).map(m=>m.id),[0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24,25,26,27,28,29,30,31,32,33,34,35,36,37,38,39,40]);
 assert.equal(enabled(0,null),true);assert.equal(enabled(0,'0'),false);assert.equal(enabled(7,null),true);assert.equal(enabled(7,'1'),true);assert.equal(enabled(7,'0'),false);assert.equal(enabled(8,null),true);assert.equal(enabled(8,'0'),false);assert.equal(enabled(9,null),true);assert.equal(enabled(9,'0'),false);assert.equal(enabled(10,null),true);assert.equal(enabled(10,'0'),false);assert.equal(enabled(11,null),true);assert.equal(enabled(11,'0'),false);assert.equal(enabled(12,null),true);assert.equal(enabled(12,'0'),false);assert.equal(enabled(13,null),true);assert.equal(enabled(13,'0'),false);assert.equal(enabled(14,null),true);assert.equal(enabled(14,'0'),false);assert.equal(enabled(15,null),true);assert.equal(enabled(15,'0'),false);assert.equal(enabled(16,null),true);assert.equal(enabled(16,'0'),false);assert.equal(enabled(17,null),true);assert.equal(enabled(17,'0'),false);assert.equal(enabled(18,null),true);assert.equal(enabled(18,'0'),false);assert.equal(enabled(19,null),true);assert.equal(enabled(19,'0'),false);assert.equal(enabled(20,null),true);assert.equal(enabled(20,'0'),false);assert.equal(enabled(21,null),true);assert.equal(enabled(21,'0'),false);assert.equal(enabled(22,null),true);assert.equal(enabled(22,'0'),false);assert.equal(enabled(23,null),true);assert.equal(enabled(23,'0'),false);assert.equal(enabled(24,null),true);assert.equal(enabled(24,'0'),false);assert.equal(enabled(25,null),true);assert.equal(enabled(25,'0'),false);assert.equal(enabled(26,null),true);assert.equal(enabled(26,'0'),false);assert.equal(enabled(27,null),true);assert.equal(enabled(27,'0'),false);assert.equal(enabled(28,null),true);assert.equal(enabled(28,'0'),false);assert.equal(enabled(29,null),true);assert.equal(enabled(29,'0'),false);assert.equal(enabled(30,null),true);assert.equal(enabled(30,'0'),false);assert.equal(enabled(31,null),true);assert.equal(enabled(31,'0'),false);assert.equal(enabled(32,null),true);assert.equal(enabled(32,'0'),false);assert.equal(enabled(33,null),true);assert.equal(enabled(33,'0'),false);assert.equal(enabled(34,null),true);assert.equal(enabled(34,'0'),false);assert.equal(enabled(35,null),true);assert.equal(enabled(35,'0'),false);assert.equal(enabled(36,null),true);assert.equal(enabled(36,'0'),false);assert.equal(enabled(37,null),true);assert.equal(enabled(37,'0'),false);assert.equal(enabled(38,null),true);assert.equal(enabled(38,'0'),false);assert.equal(enabled(39,null),true);assert.equal(enabled(39,'0'),false);assert.equal(enabled(40,null),true);assert.equal(enabled(40,'0'),false);assert.equal(enabled(1,'1'),true);assert.equal(enabled(1,null),true);assert.equal(enabled(1,'0'),false);assert.equal(enabled(2,null),true);assert.equal(enabled(2,'0'),false);assert.equal(enabled(3,null),true);assert.equal(enabled(3,'0'),false);assert.equal(enabled(4,null),true);assert.equal(enabled(4,'0'),false);assert.equal(enabled(5,null),true);assert.equal(enabled(5,'0'),false);assert.equal(enabled(6,null),true);assert.equal(enabled(6,'0'),false);
 for(const id of [0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24,25,26,27,28,29,30,31,32,33,34,35,36,37,38,39,40])for(const p of Object.values(maps[id].assets))assert.ok(fs.statSync(path.join(root,p)).size>0);
});
test('loading & geometry remain stable',async()=>{
 class FakeImage{constructor(){this.complete=true;this.naturalWidth=1600;this.naturalHeight=179}}
 const view=create(0,{ImageClass:FakeImage,assetBase:'https://example.test/'});
 const calls=[];const ctx=new Proxy({}, {get:(_,key)=>{if(key==='createRadialGradient')return ()=>({addColorStop(){}});return (...args)=>calls.push([key,...args])}});
 const rect={a:0,b:1000,y:584,cam:0,W:800}; const before={...rect};
 assert.equal(view.drawFloor(ctx,rect),false);assert.ok(await view.prepare());
 assert.ok(view.drawBackdrop(ctx,{W:800,H:650,cam:0,L:7000}));assert.ok(view.drawFloor(ctx,rect));assert.deepEqual(rect,before);
 const ground=calls.find(c=>c[0]==='drawImage'&&c[3]===584-142*.103);assert.ok(ground);
 view.drawAtmosphere(ctx,{W:800,H:650,cam:0,camY:0,t:0,mobile:true,reduced:false,boss:true});
 assert.ok(calls.some(c=>c[0]==='ellipse'));
});
test('missing terrain cannot partially switch to incompatible background',async()=>{
 class Broken{constructor(){this.complete=true;this.naturalWidth=1600;this.naturalHeight=179}set src(v){if(v.includes('terrain'))this.naturalWidth=0}decode(){return Promise.reject(Error('missing'))}}
 const v=create(0,{ImageClass:Broken,assetBase:'https://example.test/'});
 assert.equal(await v.prepare(),false);assert.equal(v.drawBackdrop({},{}),false);assert.equal(v.drawFloor({},{}),false);
});

test('Flame Canyon uses its own ember atmosphere and reduced motion respects preferences',async()=>{
 class FakeImage{constructor(){this.complete=true;this.naturalWidth=2100;this.naturalHeight=700}}
 const view=create(8,{ImageClass:FakeImage,assetBase:'https://example.test/'});assert.ok(await view.prepare());
 const calls=[];const ctx=new Proxy({}, {get:(_,key)=>{if(key==='createRadialGradient')return ()=>({addColorStop(){}});return (...args)=>calls.push([key,...args])}});
 view.drawAtmosphere(ctx,{W:800,H:650,cam:0,t:1,mobile:true,reduced:false,boss:true});assert.equal(calls.filter(c=>c[0]==='ellipse').length,8);
 calls.length=0;view.drawAtmosphere(ctx,{W:800,H:650,cam:0,t:1,mobile:true,reduced:true,boss:true});assert.equal(calls.filter(c=>c[0]==='ellipse').length,0);
});

test('Kingdom of Clouds uses a lightweight mobile mist layer',async()=>{
 class FakeImage{constructor(){this.complete=true;this.naturalWidth=2100;this.naturalHeight=700}}
 const view=create(9,{ImageClass:FakeImage,assetBase:'https://example.test/'});assert.ok(await view.prepare());
 const calls=[];const ctx=new Proxy({}, {get:(_,key)=>{if(key==='createRadialGradient')return ()=>({addColorStop(){}});return (...args)=>calls.push([key,...args])}});
 view.drawAtmosphere(ctx,{W:800,H:650,cam:0,t:1,mobile:true,reduced:false,boss:false});assert.equal(calls.filter(c=>c[0]==='translate').length,3);
 calls.length=0;view.drawAtmosphere(ctx,{W:800,H:650,cam:0,t:1,mobile:true,reduced:true,boss:false});assert.equal(calls.filter(c=>c[0]==='translate').length,0);
});

test('Starlight Sanctuary has reduced-motion conscious stardust',async()=>{
 class FakeImage{constructor(){this.complete=true;this.naturalWidth=2100;this.naturalHeight=700}}
 const view=create(10,{ImageClass:FakeImage,assetBase:'https://example.test/'});assert.ok(await view.prepare());
 const calls=[];const ctx=new Proxy({}, {get:(_,key)=>{if(key==='createRadialGradient')return ()=>({addColorStop(){}});return (...args)=>calls.push([key,...args])}});
 view.drawAtmosphere(ctx,{W:800,H:650,cam:0,t:1,mobile:true,reduced:false,boss:true});assert.equal(calls.filter(c=>c[0]==='arc').length,8);
 calls.length=0;view.drawAtmosphere(ctx,{W:800,H:650,cam:0,t:1,mobile:true,reduced:true,boss:true});assert.equal(calls.filter(c=>c[0]==='arc').length,0);
});

test('Illusion Mushroom Forest uses drifting spores and respects reduced motion',async()=>{
 class FakeImage{constructor(){this.complete=true;this.naturalWidth=2100;this.naturalHeight=700}}
 const view=create(11,{ImageClass:FakeImage,assetBase:'https://example.test/'});assert.ok(await view.prepare());
 const calls=[];const ctx=new Proxy({}, {get:(_,key)=>{if(key==='createRadialGradient')return ()=>({addColorStop(){}});return (...args)=>calls.push([key,...args])}});
 view.drawAtmosphere(ctx,{W:800,H:650,cam:0,t:1,mobile:true,reduced:false,boss:true});assert.equal(calls.filter(c=>c[0]==='ellipse').length,8);
 calls.length=0;view.drawAtmosphere(ctx,{W:800,H:650,cam:0,t:1,mobile:true,reduced:true,boss:true});assert.equal(calls.filter(c=>c[0]==='ellipse').length,0);
});

test('Desert of Time uses windblown sand and respects reduced motion',async()=>{
 class FakeImage{constructor(){this.complete=true;this.naturalWidth=2100;this.naturalHeight=700}}
 const view=create(12,{ImageClass:FakeImage,assetBase:'https://example.test/'});assert.ok(await view.prepare());
 const calls=[];const ctx=new Proxy({}, {get:(_,key)=>{if(key==='createRadialGradient')return ()=>({addColorStop(){}});return (...args)=>calls.push([key,...args])}});
 view.drawAtmosphere(ctx,{W:800,H:650,cam:0,t:1,mobile:true,reduced:false,boss:true});assert.equal(calls.filter(c=>c[0]==='ellipse').length,8);
 calls.length=0;view.drawAtmosphere(ctx,{W:800,H:650,cam:0,t:1,mobile:true,reduced:true,boss:true});assert.equal(calls.filter(c=>c[0]==='ellipse').length,0);
});

test('Mirror Labyrinth uses subtle crystal glints and respects reduced motion',async()=>{
 class FakeImage{constructor(){this.complete=true;this.naturalWidth=2100;this.naturalHeight=700}}
 const view=create(13,{ImageClass:FakeImage,assetBase:'https://example.test/'});assert.ok(await view.prepare());
 const calls=[];const ctx=new Proxy({}, {get:(_,key)=>{if(key==='createRadialGradient')return ()=>({addColorStop(){}});return (...args)=>calls.push([key,...args])}});
 view.drawAtmosphere(ctx,{W:800,H:650,cam:0,t:1,mobile:true,reduced:false,boss:true});assert.equal(calls.filter(c=>c[0]==='closePath').length,6);
 calls.length=0;view.drawAtmosphere(ctx,{W:800,H:650,cam:0,t:1,mobile:true,reduced:true,boss:true});assert.equal(calls.filter(c=>c[0]==='closePath').length,0);
});

test('Zero Gravity Rift uses floating rock fragments and respects reduced motion',async()=>{
 class FakeImage{constructor(){this.complete=true;this.naturalWidth=2100;this.naturalHeight=700}}
 const view=create(14,{ImageClass:FakeImage,assetBase:'https://example.test/'});assert.ok(await view.prepare());
 const calls=[];const ctx=new Proxy({}, {get:(_,key)=>{if(key==='createRadialGradient')return ()=>({addColorStop(){}});return (...args)=>calls.push([key,...args])}});
 view.drawAtmosphere(ctx,{W:800,H:650,cam:0,t:1,mobile:true,reduced:false,boss:true});assert.equal(calls.filter(c=>c[0]==='rotate').length,6);
 calls.length=0;view.drawAtmosphere(ctx,{W:800,H:650,cam:0,t:1,mobile:true,reduced:true,boss:true});assert.equal(calls.filter(c=>c[0]==='rotate').length,0);
});

test('Primordial Darkness has muted particles with reduced motion support',async()=>{
 class FakeImage{constructor(){this.complete=true;this.naturalWidth=2100;this.naturalHeight=700}}
 const view=create(15,{ImageClass:FakeImage,assetBase:'https://example.test/'});assert.ok(await view.prepare());
 const calls=[];const ctx=new Proxy({}, {get:(_,key)=>{if(key==='createRadialGradient')return ()=>({addColorStop(){}});return (...args)=>calls.push([key,...args])}});
 view.drawAtmosphere(ctx,{W:800,H:650,cam:0,t:1,mobile:true,reduced:false,boss:true});assert.equal(calls.filter(c=>c[0]==='arc').length,6);
 calls.length=0;view.drawAtmosphere(ctx,{W:800,H:650,cam:0,t:1,mobile:true,reduced:true,boss:true});assert.equal(calls.filter(c=>c[0]==='arc').length,0);
});

test('Eternal Flame has golden ember effects with reduced motion support',async()=>{
 class FakeImage{constructor(){this.complete=true;this.naturalWidth=2100;this.naturalHeight=700}}
 const view=create(16,{ImageClass:FakeImage,assetBase:'https://example.test/'});assert.ok(await view.prepare());
 const calls=[];const ctx=new Proxy({}, {get:(_,key)=>{if(key==='createRadialGradient')return ()=>({addColorStop(){}});return (...args)=>calls.push([key,...args])}});
 view.drawAtmosphere(ctx,{W:800,H:650,cam:0,t:1,mobile:true,reduced:false,boss:true});assert.equal(calls.filter(c=>c[0]==='ellipse').length,8);
 calls.length=0;view.drawAtmosphere(ctx,{W:800,H:650,cam:0,t:1,mobile:true,reduced:true,boss:true});assert.equal(calls.filter(c=>c[0]==='ellipse').length,0);
});

test('Temple of Earth uses muted dust and reduced motion support',async()=>{
 class FakeImage{constructor(){this.complete=true;this.naturalWidth=2100;this.naturalHeight=700}}
 const view=create(17,{ImageClass:FakeImage,assetBase:'https://example.test/'});assert.ok(await view.prepare());
 const calls=[];const ctx=new Proxy({}, {get:(_,key)=>{if(key==='createRadialGradient')return ()=>({addColorStop(){}});return (...args)=>calls.push([key,...args])}});
 view.drawAtmosphere(ctx,{W:800,H:650,cam:0,t:1,mobile:true,reduced:false,boss:true});assert.equal(calls.filter(c=>c[0]==='ellipse').length,7);
 calls.length=0;view.drawAtmosphere(ctx,{W:800,H:650,cam:0,t:1,mobile:true,reduced:true,boss:true});assert.equal(calls.filter(c=>c[0]==='ellipse').length,0);
});

test('Storm Wilds uses lightweight wind streaks and reduced motion support',async()=>{
 class FakeImage{constructor(){this.complete=true;this.naturalWidth=2100;this.naturalHeight=700}}
 const view=create(18,{ImageClass:FakeImage,assetBase:'https://example.test/'});assert.ok(await view.prepare());
 const calls=[];const ctx=new Proxy({}, {get:(_,key)=>{if(key==='createRadialGradient')return ()=>({addColorStop(){}});return (...args)=>calls.push([key,...args])}});
 view.drawAtmosphere(ctx,{W:800,H:650,cam:0,t:1,mobile:true,reduced:false,boss:true});assert.equal(calls.filter(c=>c[0]==='stroke').length,8);
 calls.length=0;view.drawAtmosphere(ctx,{W:800,H:650,cam:0,t:1,mobile:true,reduced:true,boss:true});assert.equal(calls.filter(c=>c[0]==='stroke').length,0);
});

test('Celestial Altar uses gentle sunlight motes and reduced motion support',async()=>{
 class FakeImage{constructor(){this.complete=true;this.naturalWidth=2100;this.naturalHeight=700}}
 const view=create(19,{ImageClass:FakeImage,assetBase:'https://example.test/'});assert.ok(await view.prepare());
 const calls=[];const ctx=new Proxy({}, {get:(_,key)=>{if(key==='createRadialGradient')return ()=>({addColorStop(){}});return (...args)=>calls.push([key,...args])}});
 view.drawAtmosphere(ctx,{W:800,H:650,cam:0,t:1,mobile:true,reduced:false,boss:true});assert.equal(calls.filter(c=>c[0]==='arc').length,7);
 calls.length=0;view.drawAtmosphere(ctx,{W:800,H:650,cam:0,t:1,mobile:true,reduced:true,boss:true});assert.equal(calls.filter(c=>c[0]==='arc').length,0);
});

test('Temple of Thunder uses gentle electric motes and reduced motion support',async()=>{
 class FakeImage{constructor(){this.complete=true;this.naturalWidth=2100;this.naturalHeight=700}}
 const view=create(20,{ImageClass:FakeImage,assetBase:'https://example.test/'});assert.ok(await view.prepare());
 const calls=[];const ctx=new Proxy({}, {get:(_,key)=>{if(key==='createRadialGradient')return ()=>({addColorStop(){}});return (...args)=>calls.push([key,...args])}});
 view.drawAtmosphere(ctx,{W:800,H:650,cam:0,t:1,mobile:true,reduced:false,boss:true});assert.equal(calls.filter(c=>c[0]==='arc').length,6);
 calls.length=0;view.drawAtmosphere(ctx,{W:800,H:650,cam:0,t:1,mobile:true,reduced:true,boss:true});assert.equal(calls.filter(c=>c[0]==='arc').length,0);
});

test('Coral-lit Shoals uses lightweight bubbles and reduced motion support',async()=>{
 class FakeImage{constructor(){this.complete=true;this.naturalWidth=2100;this.naturalHeight=700}}
 const view=create(21,{ImageClass:FakeImage,assetBase:'https://example.test/'});assert.ok(await view.prepare());
 const calls=[];const ctx=new Proxy({}, {get:(_,key)=>{if(key==='createRadialGradient')return ()=>({addColorStop(){}});return (...args)=>calls.push([key,...args])}});
 view.drawAtmosphere(ctx,{W:800,H:650,cam:0,t:1,mobile:true,reduced:false,boss:true});assert.equal(calls.filter(c=>c[0]==='arc').length,7);
 calls.length=0;view.drawAtmosphere(ctx,{W:800,H:650,cam:0,t:1,mobile:true,reduced:true,boss:true});assert.equal(calls.filter(c=>c[0]==='arc').length,0);
});

test('Mistwater Strait supports lightweight currents and reduced motion',async()=>{
 class FakeImage{constructor(){this.complete=true;this.naturalWidth=2100;this.naturalHeight=700}}
 const view=create(22,{ImageClass:FakeImage,assetBase:'https://example.test/'});assert.ok(await view.prepare());
 const calls=[];const ctx=new Proxy({}, {get:(_,key)=>{if(key==='createRadialGradient')return ()=>({addColorStop(){}});return (...args)=>calls.push([key,...args])}});
 view.drawAtmosphere(ctx,{W:800,H:650,cam:0,t:1,mobile:true,reduced:false,boss:true});assert.equal(calls.filter(c=>c[0]==='quadraticCurveTo').length,6);
 calls.length=0;view.drawAtmosphere(ctx,{W:800,H:650,cam:0,t:1,mobile:true,reduced:true,boss:true});assert.equal(calls.filter(c=>c[0]==='quadraticCurveTo').length,0);
});

test('Sunken Harbor supports lightweight drifting particles and reduced motion',async()=>{
 class FakeImage{constructor(){this.complete=true;this.naturalWidth=2100;this.naturalHeight=700}}
 const view=create(23,{ImageClass:FakeImage,assetBase:'https://example.test/'});assert.ok(await view.prepare());
 const calls=[];const ctx=new Proxy({}, {get:(_,key)=>{if(key==='createRadialGradient')return ()=>({addColorStop(){}});return (...args)=>calls.push([key,...args])}});
 view.drawAtmosphere(ctx,{W:800,H:650,cam:0,t:1,mobile:true,reduced:false,boss:true});assert.equal(calls.filter(c=>c[0]==='arc').length,7);
 calls.length=0;view.drawAtmosphere(ctx,{W:800,H:650,cam:0,t:1,mobile:true,reduced:true,boss:true});assert.equal(calls.filter(c=>c[0]==='arc').length,0);
});

test('Glacial Trench supports lightweight ice crystals and reduced motion',async()=>{
 class FakeImage{constructor(){this.complete=true;this.naturalWidth=2100;this.naturalHeight=700}}
 const view=create(24,{ImageClass:FakeImage,assetBase:'https://example.test/'});assert.ok(await view.prepare());
 const calls=[];const ctx=new Proxy({}, {get:(_,key)=>{if(key==='createRadialGradient')return ()=>({addColorStop(){}});return (...args)=>calls.push([key,...args])}});
 view.drawAtmosphere(ctx,{W:800,H:650,cam:0,t:1,mobile:true,reduced:false,boss:true});assert.equal(calls.filter(c=>c[0]==='closePath').length,7);
 calls.length=0;view.drawAtmosphere(ctx,{W:800,H:650,cam:0,t:1,mobile:true,reduced:true,boss:true});assert.equal(calls.filter(c=>c[0]==='closePath').length,0);
});

test('Abyssal Shipwreck supports lightweight luminous motes and reduced motion',async()=>{
 class FakeImage{constructor(){this.complete=true;this.naturalWidth=2100;this.naturalHeight=700}}
 const view=create(25,{ImageClass:FakeImage,assetBase:'https://example.test/'});assert.ok(await view.prepare());
 const calls=[];const ctx=new Proxy({}, {get:(_,key)=>{if(key==='createRadialGradient')return ()=>({addColorStop(){}});return (...args)=>calls.push([key,...args])}});
 view.drawAtmosphere(ctx,{W:800,H:650,cam:0,t:1,mobile:true,reduced:false,boss:true});assert.equal(calls.filter(c=>c[0]==='arc').length,7);
 calls.length=0;view.drawAtmosphere(ctx,{W:800,H:650,cam:0,t:1,mobile:true,reduced:true,boss:true});assert.equal(calls.filter(c=>c[0]==='arc').length,0);
});

test('Whales Garden supports lightweight pearl bubbles and reduced motion',async()=>{
 class FakeImage{constructor(){this.complete=true;this.naturalWidth=2100;this.naturalHeight=700}}
 const view=create(26,{ImageClass:FakeImage,assetBase:'https://example.test/'});assert.ok(await view.prepare());
 const calls=[];const ctx=new Proxy({}, {get:(_,key)=>{if(key==='createRadialGradient')return ()=>({addColorStop(){}});return (...args)=>calls.push([key,...args])}});
 view.drawAtmosphere(ctx,{W:800,H:650,cam:0,t:1,mobile:true,reduced:false,boss:true});assert.equal(calls.filter(c=>c[0]==='arc').length,7);
 calls.length=0;view.drawAtmosphere(ctx,{W:800,H:650,cam:0,t:1,mobile:true,reduced:true,boss:true});assert.equal(calls.filter(c=>c[0]==='arc').length,0);
});

test('Backward-Flowing Brook supports rising droplets and reduced motion',async()=>{
 class FakeImage{constructor(){this.complete=true;this.naturalWidth=2100;this.naturalHeight=700}}
 const view=create(27,{ImageClass:FakeImage,assetBase:'https://example.test/'});assert.ok(await view.prepare());
 const calls=[];const ctx=new Proxy({}, {get:(_,key)=>{if(key==='createRadialGradient')return ()=>({addColorStop(){}});return (...args)=>calls.push([key,...args])}});
 view.drawAtmosphere(ctx,{W:800,H:650,cam:0,t:1,mobile:true,reduced:false,boss:true});assert.equal(calls.filter(c=>c[0]==='ellipse').length,7);
 calls.length=0;view.drawAtmosphere(ctx,{W:800,H:650,cam:0,t:1,mobile:true,reduced:true,boss:true});assert.equal(calls.filter(c=>c[0]==='ellipse').length,0);
});

test('Stilled Noon holds sunlight motes in place and supports reduced motion',async()=>{
 class FakeImage{constructor(){this.complete=true;this.naturalWidth=2100;this.naturalHeight=700}}
 const view=create(28,{ImageClass:FakeImage,assetBase:'https://example.test/'});assert.ok(await view.prepare());
 const calls=[];const ctx=new Proxy({}, {get:(_,key)=>{if(key==='createRadialGradient')return ()=>({addColorStop(){}});return (...args)=>calls.push([key,...args])}});
 view.drawAtmosphere(ctx,{W:800,H:650,cam:0,t:1,mobile:true,reduced:false,boss:true});assert.equal(calls.filter(c=>c[0]==='ellipse').length,7);
 calls.length=0;view.drawAtmosphere(ctx,{W:800,H:650,cam:0,t:1,mobile:true,reduced:true,boss:true});assert.equal(calls.filter(c=>c[0]==='ellipse').length,0);
});

test('Yesterdays Sunset supports drifting autumn leaves and reduced motion',async()=>{
 class FakeImage{constructor(){this.complete=true;this.naturalWidth=2100;this.naturalHeight=700}}
 const view=create(29,{ImageClass:FakeImage,assetBase:'https://example.test/'});assert.ok(await view.prepare());
 const calls=[];const ctx=new Proxy({}, {get:(_,key)=>{if(key==='createRadialGradient')return ()=>({addColorStop(){}});return (...args)=>calls.push([key,...args])}});
 view.drawAtmosphere(ctx,{W:800,H:650,cam:0,t:1,mobile:true,reduced:false,boss:true});assert.equal(calls.filter(c=>c[0]==='ellipse').length,7);
 calls.length=0;view.drawAtmosphere(ctx,{W:800,H:650,cam:0,t:1,mobile:true,reduced:true,boss:true});assert.equal(calls.filter(c=>c[0]==='ellipse').length,0);
});

test('Eternal Ancient Tree supports golden motes and reduced motion',async()=>{
 class FakeImage{constructor(){this.complete=true;this.naturalWidth=2100;this.naturalHeight=700}}
 const view=create(30,{ImageClass:FakeImage,assetBase:'https://example.test/'});assert.ok(await view.prepare());
 const calls=[];const ctx=new Proxy({}, {get:(_,key)=>{if(key==='createRadialGradient')return ()=>({addColorStop(){}});return (...args)=>calls.push([key,...args])}});
 view.drawAtmosphere(ctx,{W:800,H:650,cam:0,t:1,mobile:true,reduced:false,boss:true});assert.equal(calls.filter(c=>c[0]==='arc').length,7);
 calls.length=0;view.drawAtmosphere(ctx,{W:800,H:650,cam:0,t:1,mobile:true,reduced:true,boss:true});assert.equal(calls.filter(c=>c[0]==='arc').length,0);
});

test('Scrap-Iron Forest supports lightweight sparks and reduced motion',async()=>{
 class FakeImage{constructor(){this.complete=true;this.naturalWidth=2100;this.naturalHeight=700}}
 const view=create(31,{ImageClass:FakeImage,assetBase:'https://example.test/'});assert.ok(await view.prepare());
 const calls=[];const ctx=new Proxy({}, {get:(_,key)=>{if(key==='createRadialGradient')return ()=>({addColorStop(){}});return (...args)=>calls.push([key,...args])}});
 view.drawAtmosphere(ctx,{W:800,H:650,cam:0,t:1,mobile:true,reduced:false,boss:true});assert.equal(calls.filter(c=>c[0]==='lineTo').length,7);
 calls.length=0;view.drawAtmosphere(ctx,{W:800,H:650,cam:0,t:1,mobile:true,reduced:true,boss:true});assert.equal(calls.filter(c=>c[0]==='lineTo').length,0);
});

test('Steamworks Factory supports lightweight steam and reduced motion',async()=>{
 class FakeImage{constructor(){this.complete=true;this.naturalWidth=2100;this.naturalHeight=700}}
 const view=create(32,{ImageClass:FakeImage,assetBase:'https://example.test/'});assert.ok(await view.prepare());
 const calls=[];const ctx=new Proxy({}, {get:(_,key)=>{if(key==='createRadialGradient')return ()=>({addColorStop(){}});return (...args)=>calls.push([key,...args])}});
 view.drawAtmosphere(ctx,{W:800,H:650,cam:0,t:1,mobile:true,reduced:false,boss:true});assert.equal(calls.filter(c=>c[0]==='ellipse').length,5);
 calls.length=0;view.drawAtmosphere(ctx,{W:800,H:650,cam:0,t:1,mobile:true,reduced:true,boss:true});assert.equal(calls.filter(c=>c[0]==='ellipse').length,0);
});

test('Forgotten Assembly Workshop supports lightweight dust and reduced motion',async()=>{
 class FakeImage{constructor(){this.complete=true;this.naturalWidth=2100;this.naturalHeight=700}}
 const view=create(33,{ImageClass:FakeImage,assetBase:'https://example.test/'});assert.ok(await view.prepare());
 const calls=[];const ctx=new Proxy({}, {get:(_,key)=>{if(key==='createRadialGradient')return ()=>({addColorStop(){}});return (...args)=>calls.push([key,...args])}});
 view.drawAtmosphere(ctx,{W:800,H:650,cam:0,t:1,mobile:true,reduced:false,boss:true});assert.equal(calls.filter(c=>c[0]==='arc').length,7);
 calls.length=0;view.drawAtmosphere(ctx,{W:800,H:650,cam:0,t:1,mobile:true,reduced:true,boss:true});assert.equal(calls.filter(c=>c[0]==='arc').length,0);
});

test('Stopped Clocktower supports frozen moonlight motes and reduced motion',async()=>{
 class FakeImage{constructor(){this.complete=true;this.naturalWidth=2100;this.naturalHeight=700}}
 const view=create(34,{ImageClass:FakeImage,assetBase:'https://example.test/'});assert.ok(await view.prepare());
 const calls=[];const ctx=new Proxy({}, {get:(_,key)=>{if(key==='createRadialGradient')return ()=>({addColorStop(){}});return (...args)=>calls.push([key,...args])}});
 view.drawAtmosphere(ctx,{W:800,H:650,cam:0,t:1,mobile:true,reduced:false,boss:true});assert.equal(calls.filter(c=>c[0]==='arc').length,7);
 calls.length=0;view.drawAtmosphere(ctx,{W:800,H:650,cam:0,t:1,mobile:true,reduced:true,boss:true});assert.equal(calls.filter(c=>c[0]==='arc').length,0);
});

test('Heart of Mechanidium supports lightweight electric sparks and reduced motion',async()=>{
 class FakeImage{constructor(){this.complete=true;this.naturalWidth=2100;this.naturalHeight=700}}
 const view=create(35,{ImageClass:FakeImage,assetBase:'https://example.test/'});assert.ok(await view.prepare());
 const calls=[];const ctx=new Proxy({}, {get:(_,key)=>{if(key==='createRadialGradient')return ()=>({addColorStop(){}});return (...args)=>calls.push([key,...args])}});
 view.drawAtmosphere(ctx,{W:800,H:650,cam:0,t:1,mobile:true,reduced:false,boss:true});assert.equal(calls.filter(c=>c[0]==='stroke').length,6);
 calls.length=0;view.drawAtmosphere(ctx,{W:800,H:650,cam:0,t:1,mobile:true,reduced:true,boss:true});assert.equal(calls.filter(c=>c[0]==='stroke').length,0);
});

test('Moss Garden supports lightweight forest motes and reduced motion',async()=>{
 class FakeImage{constructor(){this.complete=true;this.naturalWidth=2100;this.naturalHeight=700}}
 const view=create(36,{ImageClass:FakeImage,assetBase:'https://example.test/'});assert.ok(await view.prepare());
 const calls=[];const ctx=new Proxy({}, {get:(_,key)=>{if(key==='createRadialGradient')return ()=>({addColorStop(){}});return (...args)=>calls.push([key,...args])}});
 view.drawAtmosphere(ctx,{W:800,H:650,cam:0,t:1,mobile:true,reduced:false,boss:true});assert.equal(calls.filter(c=>c[0]==='arc').length,7);
 calls.length=0;view.drawAtmosphere(ctx,{W:800,H:650,cam:0,t:1,mobile:true,reduced:true,boss:true});assert.equal(calls.filter(c=>c[0]==='arc').length,0);
});

test('Sleeping Ruins supports lightweight ancient motes and reduced motion',async()=>{
 class FakeImage{constructor(){this.complete=true;this.naturalWidth=2100;this.naturalHeight=700}}
 const view=create(37,{ImageClass:FakeImage,assetBase:'https://example.test/'});assert.ok(await view.prepare());
 const calls=[];const ctx=new Proxy({}, {get:(_,key)=>{if(key==='createRadialGradient')return ()=>({addColorStop(){}});return (...args)=>calls.push([key,...args])}});
 view.drawAtmosphere(ctx,{W:800,H:650,cam:0,t:1,mobile:true,reduced:false,boss:true});assert.equal(calls.filter(c=>c[0]==='arc').length,7);
 calls.length=0;view.drawAtmosphere(ctx,{W:800,H:650,cam:0,t:1,mobile:true,reduced:true,boss:true});assert.equal(calls.filter(c=>c[0]==='arc').length,0);
});

test('Spore Abyss supports lightweight luminous spores and reduced motion',async()=>{
 class FakeImage{constructor(){this.complete=true;this.naturalWidth=2100;this.naturalHeight=700}}
 const view=create(38,{ImageClass:FakeImage,assetBase:'https://example.test/'});assert.ok(await view.prepare());
 const calls=[];const ctx=new Proxy({}, {get:(_,key)=>{if(key==='createRadialGradient')return ()=>({addColorStop(){}});return (...args)=>calls.push([key,...args])}});
 view.drawAtmosphere(ctx,{W:800,H:650,cam:0,t:1,mobile:true,reduced:false,boss:true});assert.equal(calls.filter(c=>c[0]==='arc').length,8);
 calls.length=0;view.drawAtmosphere(ctx,{W:800,H:650,cam:0,t:1,mobile:true,reduced:true,boss:true});assert.equal(calls.filter(c=>c[0]==='arc').length,0);
});

test('Giants Roots supports lightweight life-energy motes and reduced motion',async()=>{
 class FakeImage{constructor(){this.complete=true;this.naturalWidth=2100;this.naturalHeight=700}}
 const view=create(39,{ImageClass:FakeImage,assetBase:'https://example.test/'});assert.ok(await view.prepare());
 const calls=[];const ctx=new Proxy({}, {get:(_,key)=>{if(key==='createRadialGradient')return ()=>({addColorStop(){}});return (...args)=>calls.push([key,...args])}});
 view.drawAtmosphere(ctx,{W:800,H:650,cam:0,t:1,mobile:true,reduced:false,boss:true});assert.equal(calls.filter(c=>c[0]==='arc').length,7);
 calls.length=0;view.drawAtmosphere(ctx,{W:800,H:650,cam:0,t:1,mobile:true,reduced:true,boss:true});assert.equal(calls.filter(c=>c[0]==='arc').length,0);
});

test('Primordial Life Stone supports lightweight life-energy motes and reduced motion',async()=>{
 class FakeImage{constructor(){this.complete=true;this.naturalWidth=2100;this.naturalHeight=700}}
 const view=create(40,{ImageClass:FakeImage,assetBase:'https://example.test/'});assert.ok(await view.prepare());
 const calls=[];const ctx=new Proxy({}, {get:(_,key)=>{if(key==='createRadialGradient')return ()=>({addColorStop(){}});return (...args)=>calls.push([key,...args])}});
 view.drawAtmosphere(ctx,{W:800,H:650,cam:0,t:1,mobile:true,reduced:false,boss:true});assert.equal(calls.filter(c=>c[0]==='arc').length,8);
 calls.length=0;view.drawAtmosphere(ctx,{W:800,H:650,cam:0,t:1,mobile:true,reduced:true,boss:true});assert.equal(calls.filter(c=>c[0]==='arc').length,0);
});
