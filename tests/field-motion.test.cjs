const {test}=require('node:test');
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const vm=require('node:vm');
const html=readFileSync(require('node:path').join(__dirname,'../v2/index.html'),'utf8');
function source(start,end){
 const a=html.indexOf(start),b=html.indexOf(end,a+1);
 assert.ok(a>=0&&b>a,start);
 return html.slice(a,b);
}
function scene(){
 const floors=[[0,6000,584],[270,925,411],[660,1260,242]];
 const p={x:820,y:584,v:0,dir:1,floor:floors[0],swing:-1};
 const context=vm.createContext({floors,p,interval:.25,reduced:false,maxHP:200,t:4,clamp:(v,l,h)=>Math.max(l,Math.min(v,h))});
 vm.runInContext(source('function heroGround(){','function hero(){'),context);
 return context;
}
test('The shadow stays on the nearest supporting platform throughout flight',()=>{
 const {floors,p,heroGround}=scene();
 assert.equal(heroGround(),floors[0]);
 p.floor=null;
 for(const [x,y,deck] of [[820,142,2],[820,260,1],[820,420,0],[200,250,0],[1000,180,2]]){
  Object.assign(p,{x,y});assert.equal(heroGround(),floors[deck]);
 }
});
test('Attack draws back, follows through and returns without moving the collision point',()=>{
 const c=scene();
 for(const facing of [-1,1]){
  Object.assign(c.p,{swing:4,release:.048,follow:.1,facing,combo:2});
  c.t=4.024;assert.ok(c.heroPose().x*facing<0);
  c.t=4.1;assert.ok(c.heroPose().x*facing>0);
  c.t=4.26;assert.equal(Math.abs(c.heroPose().x),0);
  assert.equal(c.p.x,820);assert.equal(c.p.y,584);
 }
});
test('Hard landings and heavy hits have more recoil, reduced motion keeps a stationary cue',()=>{
 const c=scene();
 Object.assign(c.p,{land:3.95,landingForce:.4});const soft=c.heroPose().sy;
 c.p.landingForce=1.4;assert.ok(c.heroPose().sy<soft);
 Object.assign(c.p,{hurtDir:-1,hurtLoss:3,hurtAt:3.945});
 const light=c.heroPose();c.p.hurtLoss=40;const heavy=c.heroPose();
 assert.ok(heavy.x<light.x&&light.x<0);
 c.reduced=true;const still=c.heroPose();
 assert.ok(still.hurt>0);assert.equal(still.x,0);assert.equal(still.y,0);
 assert.equal(still.tilt,0);assert.equal(still.sy,1);
 c.t=4.28;assert.equal(c.heroPose().hurt,0);
});
test('A volley has one release cue and only live targets receive a hit on arrival',()=>{
 const events=[],live={hp:10},gone={hp:0};
 const c=vm.createContext({casts:[live,gone].map((e,i)=>({e,slot:0,at:.048,end:.108,launch:i===0})),shieldEnd:0,shield:0,regenEnd:0,
  tickUltimate(){},basicHits:3,eligible:e=>e.hp>0,battleSound:k=>events.push(k),hitFoe:e=>events.push(e)});
 vm.runInContext(source('function skillTick(dt)','let lastSkillHud='),c);
 for(const [time,n] of [[.036,0],[.048,1],[.06,1],[.108,2],[.12,2]]){
  c.t=time;c.skillTick(.012);assert.equal(events.length,n);
 }
 assert.deepEqual(events,['attack',live]);assert.equal(c.casts.length,0);
});
test('Signature art is underneath enemies, warnings, player and damage readouts',()=>{
 const draw=source('function draw(){bars.length=0','const chief=');
 const layer=draw.indexOf('paintUltimate()');
 assert.ok(layer>draw.indexOf('floor(f)'));
 for(const marker of ['creature(e)','fieldSpells(','paintedAttacks()','hero()','drawReceivedDamage()'])assert.ok(draw.indexOf(marker)>layer,marker);
 assert.equal(layer,draw.lastIndexOf('paintUltimate()'));
});
