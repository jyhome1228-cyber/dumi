/* BP-only luck draws. One draft/settlement for all prizes, with no duplicate BP faucet. */
(function(root){
 'use strict';
 const cost={normal:1000,premium:10000},cap=100000000,max=999999;
 const rates={
  normal:[['보스','보스',1],['일반 몬스터','몬스터',5],['소환서','소환서',35],['강화 재료','강화 재료',35],['BP','BP',24]],
  premium:[['보스','보스',10],['일반 몬스터','몬스터',20],['소환서','소환서',30],['강화 재료','강화 재료',24],['희귀 보석','보석',10],['BP','BP',6]]
 };
 const n=(v,limit=max)=>Math.max(0,Math.min(limit,Math.floor(Number(v)||0)));
 const choose=(a,random)=>a[Math.min(a.length-1,Math.floor(random()*a.length))];
 const range=(lo,hi,random)=>lo+Math.min(hi-lo,Math.floor(random()*(hi-lo+1)));
 const format=v=>v.toLocaleString('ko-KR');
 function draft(r){return {...r,fieldBag:{...r.fieldBag},fieldSeen:{...r.fieldSeen},mobAlbum:{...r.mobAlbum},guardianRosterV2:{...r.guardianRosterV2},luckPity:{...r.luckPity}}}
 function add(r,id,amount){const before=n(r.fieldBag[id]);const got=Math.min(max-before,amount);r.fieldBag[id]=before+got;if(got)r.fieldSeen[id]=true;return got}
 function eligible(r,ctx,region){return ctx.gear.rows.filter(o=>o.region===region&&ctx.available(r,o.stage))}
 function pity(r,region){const p=r.luckPity?.[region];return {boss:n(p?.boss,99),mob:n(p?.mob,19),premium:n(p?.premium,9)}}
 function monsterEntry(r,id){const x=r.mobAlbum?.[id];return {...x,owned:x?.owned===true,pieces:n(x?.pieces),tries:n(x?.tries)}}
 function monsterGrant(r,m,scrolls=0){
  const a=monsterEntry(r,m.id),dup=a.owned;let gained=0;
  if(scrolls){gained=Math.min(scrolls,max-a.tries);a.tries+=gained}
  else if(dup){gained=Math.min(3,max-a.pieces);a.pieces+=gained}
  else a.owned=true;
  r.mobAlbum[m.id]=a;
  return scrolls?{kind:'소환서',name:m.name+' 소환서 ×'+gained,art:'/assets/item-art/scroll.webp',note:gained?'소환대에서 사용 가능':'소환서 보유 한도',quantity:gained}
   :{kind:'일반 몬스터',name:m.name,art:m.art,note:dup?'중복 · 몬스터 조각 +'+gained:'몬스터 도감 신규 등록',duplicate:dup,quantity:gained,pieces:a.pieces};
 }
 function bossGrant(r,id,ctx){
  const g=ctx.guardian(r,id);if(!g)throw Error('Unknown guardian '+id);
  const entry={...r.guardianRosterV2[id]};let gained=0;
  if(g.owned){gained=Math.min(2,max-n(g.pieces));entry.pieces=n(g.pieces)+gained}
  else Object.assign(entry,{wild:false,summoned:true,egg:false,xp:0,bond:0,awake:false});
  r.guardianRosterV2[id]=entry;
  return {kind:'보스',name:g.name,art:g.art,note:g.owned?'중복 · '+g.material+' +'+gained:'보스 도감 신규 등록',duplicate:!!g.owned,quantity:gained,pieces:n(entry.pieces)};
 }
 function itemPrize(r,id,amount,ctx){const got=add(r,id,amount),x=ctx.itemInfo(id);return {kind:'강화 재료',name:x.name+' ×'+got,art:x.art,note:got?'장비 제작·강화에 사용':'재료 보유 한도',items:[{id,got}]}}
 function materialPrize(r,gear,mode,ctx,random){
  const advanced=mode==='premium',stone=gear.slot==='weapon'||gear.slot==='attack'?'atk':'def';
  if(random()<.5)return itemPrize(r,gear.material,advanced?range(5,10,random):range(1,3,random),ctx);
  if(!advanced)return itemPrize(r,stone+'1',range(1,3,random),ctx);
  // Include basic stones so exact-value low-rank recipes remain usable. Higher stones
  // are capped at 3 points; the package always gives 5–10 total points.
  const points=range(5,10,random),tier=range(2,3,random),higher=Math.floor((points-2)/tier),basic=points-higher*tier;
  const x=itemPrize(r,stone+tier,higher,ctx),y=itemPrize(r,stone+'1',basic,ctx);
  return {...x,name:'강화석 꾸러미',note:ctx.itemInfo(stone+tier).name+' ×'+x.items[0].got+' · '+ctx.itemInfo(stone+'1').name+' ×'+y.items[0].got,items:[...x.items,...y.items]};
 }
 function roll(r,mode,region,gear,stages,mobs,ctx,random){
  const p=pity(r,region),advanced=mode==='premium';let guaranteed=false,kind;
  if((advanced?p.premium:p.boss)>=(advanced?9:99)){kind='보스';guaranteed=true}
  else if(!advanced&&p.mob>=19){kind='일반 몬스터';guaranteed=true}
  else{let value=random()*100;kind=rates[mode].find((x,i)=> (value-=x[2])<0||i===rates[mode].length-1)[0]}
  let prize;
  if(kind==='보스'){
   const ids=stages.map(o=>String(o.stage)),missing=guaranteed?ids.filter(id=>!ctx.guardian(r,id)?.owned):[];
   prize=bossGrant(r,choose(missing.length?missing:ids,random),ctx)
  }else if(kind==='일반 몬스터'||kind==='소환서'){
   const missing=kind==='일반 몬스터'&&guaranteed?mobs.filter(m=>!monsterEntry(r,m.id).owned):[];
   prize=monsterGrant(r,choose(missing.length?missing:mobs,random),kind==='소환서'?(advanced?5:1):0)
  }else if(kind==='강화 재료')prize=materialPrize(r,gear,mode,ctx,random);
  else if(kind==='희귀 보석'){
   const i=range(1,5,random),id='rareGem'+i,got=add(r,id,2),x=ctx.gems[i];prize={kind,name:x.name+' ×'+got,art:x.art,note:'판매 시 '+format(x.price*got)+' BP',items:[{id,got}],sale:x.price*got,held:r.fieldBag[id]}
  }else{
   const amount=advanced?range(2000,6000,random):range(300,900,random),actual=Math.min(cap-r.bp,amount);r.bp+=actual;
   prize={kind:'BP',name:'+'+format(actual)+' BP',art:'/assets/item-art/gem-0.webp',note:'보유 BP에 추가',bp:actual};
  }
  if(advanced)p.premium=kind==='보스'?0:Math.min(9,p.premium+1);
  else{p.boss=kind==='보스'?0:Math.min(99,p.boss+1);p.mob=kind==='일반 몬스터'?0:Math.min(19,p.mob+1)}
  r.luckPity[region]=p;
  return {...prize,guaranteed};
 }
 function draw(r,mode,region,stage,count,ctx,random=Math.random){
  if(!Object.hasOwn(cost,mode)||!Number.isInteger(region)||!Number.isInteger(stage)||!([1,5].includes(count))||(mode==='premium'&&count!==1)||!Number.isSafeInteger(r.bp)||r.bp>cap||r.bp<cost[mode]*count)return null;
  const stages=eligible(r,ctx,region),gear=stages.find(o=>o.stage===stage);
  const mobs=[...new Map(stages.flatMap(o=>ctx.routes[o.stage]||[]).map(m=>[m.id,m])).values()];
  if(!gear||!mobs.length)return null;
  const next=draft(r);next.bp-=cost[mode]*count;
  const prizes=[];for(let i=0;i<count;i++)prizes.push(roll(next,mode,region,gear,stages,mobs,ctx,random));
  return {next,prizes,spent:cost[mode]*count};
 }
 function summon(r,m,{exchange=false,material=null}={},random=Math.random){
  const a=monsterEntry(r,m.id),next=draft(r),duplicate=a.owned;
  if(exchange){
   if(a.pieces<20||duplicate&&(!material||n(next.fieldBag[material])>max-3))return null;
   a.pieces-=20;
   if(duplicate){const got=add(next,material,3);next.mobAlbum[m.id]=a;return {next,win:true,duplicate,exchange:true,material,got}}
   a.owned=true;next.mobAlbum[m.id]=a;return {next,win:true,duplicate:false,exchange:true}
  }
  if(!a.tries)return null;
  a.tries--;const win=random()<.3;
  let gained=0;
  if(win&&!duplicate)a.owned=true;
  else{gained=Math.min(max-a.pieces,win?3:2);a.pieces+=gained}
  next.mobAlbum[m.id]=a;
  return {next,win,duplicate,exchange:false,gained};
 }
 const api={cost,rates,pity,eligible,draw,summon,monsterEntry};
 if(typeof module!=='undefined')module.exports=api;root.DumiEconomy=api;
})(typeof window!=='undefined'?window:globalThis);
