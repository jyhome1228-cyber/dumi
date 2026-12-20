const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const source=fs.readFileSync(process.env.DUMI_VILLAGE||path.join(__dirname,'../village.js'),'utf8');
const pure=source.slice(source.indexOf(' const advancedRates='),source.indexOf(' function luckyDraw(){'));
const pool=[{id:'mob1',name:'테스트',art:'mob.webp'}],numbers=[0,500,1000,2000,3500,5000];
const mock={pool,window:{DumiTreasure:{names:['','보석1','보석2','보석3','보석4','보석5'],prices:numbers,art:numbers.map(n=>'gem'+n+'.webp')}},DumiRecords:{addItem(r,id,n){r.fieldBag[id]=(r.fieldBag[id]||0)+n}},DumiGuardians:{drawBoss:()=> 'boss:1',info:()=>({name:'보스',art:'boss.webp'})},DumiGrowth:{duplicateText:n=>String(n)},rewardDuplicateMonster(r){r.bp+=20000;return 20000},duplicateNote:n=>String(n)};
vm.createContext(mock);vm.runInContext(pure+'\nthis.roll=rollAdvanced;this.rates=advancedRates;this.bp=advancedBP;',mock);
const fresh=()=>({bp:50000,fieldBag:{},mobAlbum:{}});
const run=(values,r=fresh())=>{let i=0;return [mock.roll(r,()=>values[i++]??0),r]};
const counts={};for(let i=0;i<10000;i++){const [p]=run([(i+.5)/10000]);counts[p.kind]=(counts[p.kind]||0)+1}
assert.deepEqual(counts,{'원석':100,'보스':1000,'일반 몬스터':2000,'소환서':3000,'BP':3400,'희귀 보석':500});
assert.equal(run([0])[1].fieldBag['duel-guardian-ore'],1);
assert.equal(run([.4])[1].mobAlbum.mob1.tries,5);
assert.equal(run([.96])[1].fieldBag.rareGem1,5);
for(const [band,x,min,max] of [[0,0,20000,35000],[.70,0,35001,50000],[.95,0,75000,100000]]){
 assert.equal(run([.7,band,x])[1].bp-50000,min);
 assert.equal(run([.7,band,.999999])[1].bp-50000,max)
}
console.log('Premium probability distribution, payout bands, quantities: pass');
