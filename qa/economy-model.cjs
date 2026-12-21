const E=require('../economy.js'),G=require('../equipment.js'),R=require('../records.js'),assert=require('node:assert/strict');
const ctx={gear:G,available:()=>true,routes:Object.fromEntries(G.rows.map(o=>[o.stage,[0,1,2].map(i=>({id:'m'+o.stage+'-'+i,name:'m'+i,art:'mob.webp'}))])),guardian:(r,id)=>({name:'boss'+id,material:'piece'+id,art:'boss.webp',owned:r.guardianRosterV2?.[id]?.summoned===true,pieces:r.guardianRosterV2?.[id]?.pieces||0}),itemInfo:id=>({name:id,art:'item.webp'}),gems:[0,500,1000,2000,3500,5000].map((price,i)=>({name:'gem'+i,price,art:'gem.webp'}))};
let seed=0xa9de32c;const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2**32);
const runs=100000,price=[50,100,200,350,500];
function saleValue(id,qty){if(/^rareGem/.test(id))return ctx.gems[+id.at(-1)].price*qty;
 if(/^drop/.test(id))return price[Math.max(0,(Number(id.slice(4))-1)%6-1)]*qty;
 return price[Number(id.at(-1))-1]*qty;
}
for(const profile of ['newly-unlocked','all-collected'])for(const mode of ['normal','premium']){
 const region=profile==='newly-unlocked'?0:7,stage=profile==='newly-unlocked'?0:40;
 let r={bp:E.cost[mode],fieldBag:{},guardianRosterV2:{},mobAlbum:{},luckPity:{}},bp=0,sale=0,fragmentCount=0,scrolls=0,guaranteed=0;const counts={};
 if(profile==='all-collected'){for(const o of G.rows)r.guardianRosterV2[o.stage]={summoned:true};for(const m of Object.values(ctx.routes).flat())r.mobAlbum[m.id]={owned:true}}
 for(let i=0;i<runs;i++){
  // Reset inventory/cash capacity every draw, but keep collection and pity state.
  // All outstanding scrolls can eventually become 2-3 fragments, never BP.
  r={...r,bp:E.cost[mode],fieldBag:{}};
  const res=E.draw(r,mode,region,stage,1,ctx,random);assert(res);const p=res.prizes[0];
  counts[p.kind]=(counts[p.kind]||0)+1;guaranteed+=Number(p.guaranteed);bp+=p.bp||0;
  for(const x of p.items||[])sale+=saleValue(x.id,x.got);
  if(p.kind==='소환서')scrolls+=p.quantity;
  if(p.kind==='일반 몬스터'&&p.duplicate)fragmentCount+=p.quantity;
  r=res.next;
 }
 // Conservative upper bound: every scroll yields 3 pieces and each 20 pieces
 // converts to three highest-price legacy materials, even when collection is new.
 const fragmentValue=(fragmentCount+scrolls*3)/20*3*500;
 const returned=(bp+sale+fragmentValue)/runs,avgBP=bp/runs,rate=returned/E.cost[mode];
 assert(rate<1);console.log(JSON.stringify({profile,mode,runs,avgBP:Math.round(avgBP),avgSale:Math.round(sale/runs),fragmentUpperBound:Math.round(fragmentValue/runs),maxReturnPct:+(rate*100).toFixed(2),guaranteed,counts}));
}
for(const stage of Array.from({length:41},(_,i)=>i)){
 const o=G.forStage(stage),r={fieldBag:{[o.material]:1000,atk1:1000,def1:1000},gearOwned:{[o.id]:true},gearRanks:{},bp:1e8};
 let upgradeBP=0,materials=0,stones=0;
 for(let lv=0;lv<10;lv++){r.gearRanks[o.id]=lv;const q=G.forgeQuote(r,o.id),fail=1-q.rate/100;const tries=1+fail+fail**2+fail**3;upgradeBP+=q.fee*tries;materials+=q.material*tries;stones+=q.needed*tries}
 for(const grade of ['easy','normal','hero','legend']){
  const g=['normal','hero','legend'].indexOf(grade),mean=i=>R.enemyBPRange(stage,i,grade).reduce((a,b)=>a+b,0)/2;
  const battleBP=Math.round(10*mean(2)+(stage===1?12:15)*mean(3)+(stage===1?15:12)*mean(4)+mean(5)+mean(8)+R.bossPayout(stage<6?R.forestBP(stage):R.bossBP(stage),grade));
  const mat=g<0?0:(37*[.08,.12,.16][g]+g*2+3),stone=g<0?0:(37*[.06,.09,.12][g]/2+g+1);
  console.log(JSON.stringify({stage,grade,battleBP,expectedPlus10BP:Math.round(upgradeBP),expectedMaterials:+materials.toFixed(1),expectedStonePoints:+stones.toFixed(1),matPerRun:+mat.toFixed(2),matchingBasicStonePerRun:+stone.toFixed(2),extraRunsForStone:g<0?null:Math.ceil(stones/stone)}));
 }
}
