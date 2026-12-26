const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const game=fs.readFileSync('game.js','utf8'),wardrobe=fs.readFileSync('wardrobe.js','utf8'),village=fs.readFileSync('village.js','utf8');
test('merchant quote preserves original inventory, rejects bad quantities and BP overflow',()=>{
 const ctx=vm.createContext({});
 vm.runInContext(game.slice(game.indexOf('function marketSaleQuote('),game.indexOf('const DumiBag=')),ctx);
 const r={bp:100,fieldBag:{drop01:3},fieldSeen:{}};
 const next=ctx.marketSaleQuote(r,'drop01',2,50);
 assert.equal(next.bp,200);assert.equal(next.fieldBag.drop01,1);assert.equal(r.bp,100);assert.equal(r.fieldBag.drop01,3);
 for(const n of [0,-1,4,1.5])assert.equal(ctx.marketSaleQuote(r,'drop01',n,50),null);
 assert.equal(ctx.marketSaleQuote(r,'missing',1,50),null);
 assert.equal(ctx.marketSaleQuote({...r,bp:99999999},'drop01',1,50),null);
});
test('merchant NPC dialogue keeps sales action and quest lamp; wearing gear no longer modifies character artwork',()=>{
 assert.match(village,/\[\.875,'거래소','듀로'/);assert.match(village,/DumiBag\.open\(0,true\)/);assert.match(village,/el\.onclick=\(\)=>openNpcQuest\(i\)/);assert.match(village,/data-merchant/);assert.match(village,/data-service/);
 const ctx=vm.createContext({});vm.runInContext(wardrobe+'\nthis.api=Wardrobe;',ctx);
 let removed=false;const base={worn:{remove(){removed=true}}};ctx.api.dress(base);assert.ok(removed);assert.equal(base.worn,null);assert.equal(ctx.api.worn(),null);
});
