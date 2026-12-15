const a=require('node:assert/strict'), E=require('./stage-expansion.js');
a.equal(E.ready,false);a.equal(E.byStage(5),null);a.equal(E.stages.length,5);
for(const s of E.stages){
 const b=E.createBoss(s.id),balance=E.stats(s);a.ok(balance.hits>=60);
 a.equal(E.step(b,0).length,0);
 let e=E.step(b,2.5,.8)[0];a.equal(e.type,'telegraph');a.equal(e.target,.8);
 a.equal(E.step(b,e.at-.01).length,0);
 a.equal(E.step(b,e.at)[0].type,'cast');
 let phaseSeen=new Set([b.phase]);
 for(let i=0;i<balance.hits;i++){const r=E.hit(b);a.equal(r.damage,10);a.equal(r.defeated,i===balance.hits-1);phaseSeen.add(b.phase)}
 a.equal(b.hp,0);a.equal(phaseSeen.size,3);a.equal(E.step(b,1000).length,0);a.equal(E.hit(b).damage,0);
 const c=E.createBoss(s.id);while(c.phase<3)E.hit(c);
 let attacks=new Set(), now=3;
 for(let i=0;i<s.attacks.length;i++){const t=E.step(c,now)[0];a.equal(t.type,'telegraph');attacks.add(t.attack.name);E.step(c,t.at);now=c.nextAt+.01}
 a.equal(attacks.size,s.attacks.length);
 console.log(s.id,s.boss,JSON.stringify(balance),attacks.size+' patterns');
}
console.log('All draft encounter tests passed');
