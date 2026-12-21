const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const icons=require('../skill-icons.js'),U=require('../guardian-ultimates.js');
test('all guardian skills have distinct icon tiles and twenty-second cooldowns',()=>{
 const tiles=U.ids.map(id=>icons.tile(0,1,id));
 assert.equal(new Set(tiles.map(q=>q.url+':'+q.x+','+q.y)).size,45);
 assert.ok(tiles.every(q=>q.x>=0&&q.x<q.cols&&q.y>=0&&q.y<q.rows&&fs.existsSync(q.url.split("?")[0])));for(let id=36;id<=40;id++)assert.match(icons.tile(0,1,id).url,new RegExp("teator"+id+"/8.webp"));
 for(const id of U.ids)assert.equal(U.get(id).cooldown,20);
 for(let f=0;f<4;f++)for(let j=0;j<4;j++)assert.deepEqual([icons.tile(f,j).x,icons.tile(f,j).y],[j,f]);
 assert.equal(icons.tile(0,1,'invalid').cols,4);
});
test('grounded idle MP recovers at twice walking rate, not in air or during dash',()=>{
 const v=fs.readFileSync('v2/index.html','utf8'),snippet=v.slice(v.indexOf(' const idleMp='),v.indexOf(' if(wasAir&&p.floor)'));
 function run(p,dx,endless=false,mp=10,stationaryMPSeconds=0){const ctx=vm.createContext({p,dx,endless,mp,maxMP:120,dt:1,t:10,stationaryMPSeconds});vm.runInContext(snippet,ctx);return ctx.mp}
 const standing={floor:[0,100,500],dash:0,rush:0,diving:false,still:0};
 assert.equal(run(standing,0),16.4);assert.equal(run(standing,1),13.2);
 assert.equal(run({...standing,floor:null},0),13.2);
 assert.equal(run({...standing,dash:11},0),13.2);
 assert.equal(run(standing,0,true),18);assert.equal(run(standing,0,false,10,3),22.8);assert.equal(run(standing,0,false,119),120);
});
