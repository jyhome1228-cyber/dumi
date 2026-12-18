(function(root){
'use strict';
const num=(v)=>Math.max(0,Math.min(100000000,Math.floor(Number(v)||0)));
const day=(now=new Date())=>new Date(now.getTime()+32400000).toISOString().slice(0,10);
const missions=[
 {id:'m-kills',name:'숲의 수호자',desc:'일반 몬스터 30마리 처치',key:'kills',goal:30},
 {id:'m-boss',name:'보스 사냥',desc:'보스 1마리 격파',key:'bosses',goal:1},
 {id:'m-items',name:'숲의 보물',desc:'아이템 20개 수집',key:'items',goal:20}
];
const weekly=[
 {id:'w-kills',name:'마을 순찰대',desc:'일반 몬스터 150마리 처치',key:'kills',goal:150},
 {id:'w-boss',name:'보스 추적자',desc:'보스 5마리 격파',key:'bosses',goal:5},
 {id:'w-clears',name:'꾸준한 모험가',desc:'모험 5회 클리어',key:'clears',goal:5}
];
function week(d){
 const date=new Date(d+'T00:00:00Z');
 date.setUTCDate(date.getUTCDate()-(date.getUTCDay()+6)%7);
 return date.toISOString().slice(0,10)
}
// A date-seeded deck keeps previews and transaction retries identical across devices.
function rewards(period,long){
 let seed=2166136261;
 for(const c of (long?'weekly':'daily')+period)seed=Math.imul(seed^c.charCodeAt(0),16777619);
 function roll(n){
  seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;
  return Math.floor((seed>>>0)*n/4294967296)
 }
 const bp=long?800+200*roll(3):200+50*roll(3);
 const tier=long?(roll(100)<15?4:3):(roll(100)<25?2:1);
 // Five sets of six field items. Exclude boss trophies and equipment.
 const itemId='drop'+String(roll(5)*6+tier+2).padStart(2,'0');
 const deck=[{bp,tickets:0},{bp:long?500:100,tickets:long?3:1},{bp:long?300:0,tickets:0,itemId,quantity:tier===1?2:1}];
 for(let i=2;i>0;i--){const j=roll(i+1);[deck[i],deck[j]]=[deck[j],deck[i]]}
 return deck
}
const achievements=[
 {id:'a-start',name:'새로운 모험가',desc:'모험 1회 완료',key:'runs',goal:1,bp:200,tickets:1},
 {id:'a-kills',name:'숲의 수호자',desc:'일반 몬스터 누적 300마리 처치',key:'kills',goal:300,bp:600,tickets:2},
 {id:'a-boss',name:'보스 토벌자',desc:'보스 누적 10마리 격파',key:'bosses',goal:10,bp:900,tickets:3},
 {id:'a-items',name:'보물 탐험가',desc:'아이템 누적 500개 수집',key:'items',goal:500,bp:800,tickets:2},
 {id:'a-clears',name:'숲의 전설',desc:'모험 누적 30회 성공',key:'clears',goal:30,bp:1500,tickets:5}
];
const collection=[{goal:5,bp:200,tickets:1},{goal:10,bp:400,tickets:2},{goal:20,bp:800,tickets:3},{goal:30,bp:1200,tickets:5},{goal:40,bp:1800,tickets:8},{goal:46,bp:3000,tickets:10}].map(x=>({...x,id:'c-'+x.goal,name:'모험 성장 '+x.goal+'단계',desc:'듀미 성장 보상'}));
function normalize(r,now=new Date()){
 const old=r.progression||{},d=day(now),recent=Array.isArray(r.runs)?r.runs:[],tot=old.total||{};
 const oldBoss=Object.values(r.bossDefeats||{}).reduce((n,v)=>n+num(v),0);
 const total={kills:num(tot.kills??recent.reduce((n,x)=>n+num(x.kills),0)),items:num(tot.items??recent.reduce((n,x)=>n+num(x.count),0)),bosses:num(tot.bosses??oldBoss),runs:Math.max(num(tot.runs),num(r.totalRuns)),clears:Math.max(num(tot.clears),num(r.clears))};
 const daily=old.day===d?old.daily||{}:{};
 const monday=week(d),sameWeek=old.week===monday;
 const counts=sameWeek?old.weekly||{}:!old.week&&old.day>=monday&&old.day<=d?old.daily||{}:{};
 const claimed=Array.isArray(old.claimed)?old.claimed.filter(id=>[...achievements,...collection].some(x=>x.id===id)):[];
 r.progression={welcome:old.welcome===true,day:d,week:monday,
 weekly:{kills:num(counts.kills),bosses:num(counts.bosses),clears:num(counts.clears)},
 weeklyClaimed:sameWeek&&Array.isArray(old.weeklyClaimed)?old.weeklyClaimed.filter(id=>weekly.some(x=>x.id===id)):[],
 daily:{kills:num(daily.kills),bosses:num(daily.bosses),items:num(daily.items)},dailyClaimed:old.day===d&&Array.isArray(old.dailyClaimed)?old.dailyClaimed.filter(id=>missions.some(x=>x.id===id)):[],total,claimed,title:achievements.some(x=>x.id===old.title&&claimed.includes(x.id))?old.title:''};
 return r.progression;
}
function grant(r,bp,tickets){r.bp=num(num(r.bp)+bp);r.whaleTickets=num(num(r.whaleTickets)+tickets)}
function welcome(r){const p=normalize(r);if(p.welcome)return false;p.welcome=true;grant(r,300,3);return true}
function record(r,s,result,now=new Date()){const p=normalize(r,now);if(result==='abandoned')return;const bosses=num(s.bossKills),kills=Math.max(0,num(s.kills)-bosses),items=num(s.count);for(const [key,n] of Object.entries({kills,items,bosses})){p.daily[key]=num(p.daily[key]+n);p.total[key]=num(p.total[key]+n)}// Record before records.finish; normalize will reconcile lifetime counts.
p.weekly.kills=num(p.weekly.kills+kills);
 p.weekly.bosses=num(p.weekly.bosses+bosses);
 if(result==='cleared')p.weekly.clears=num(p.weekly.clears+1);
 p.total.runs=num(p.total.runs+1);if(result==='cleared')p.total.clears=num(p.total.clears+1)}
function entries(r,tab='missions',now=new Date()){
 const p=normalize(r,now),long=tab==='weekly';
 const list=long?weekly:tab==='achievements'?achievements:tab==='collection'?collection:missions;
 const period=long?p.week:tab==='missions'?p.day:null;
 const deck=period?rewards(period,long):[];
 const claimedIds=long?p.weeklyClaimed:period?p.dailyClaimed:p.claimed;
 const stats=long?p.weekly:period?p.daily:p.total;
 return list.map((x,i)=>{
  const value=tab==='collection'?Math.max(num(r.legacyGrowth),num(r.clears)+num(r.growthCredit)):stats[x.key];
  const claimed=claimedIds.includes(x.id);
  return {...x,...deck[i],value:num(value),claimed,ready:!claimed&&value>=x.goal,equipped:p.title===x.id}
 })
}
function findReward(r,id,now){
 const tab=id.startsWith('w-')?'weekly':id.startsWith('m-')?'missions':id.startsWith('a-')?'achievements':'collection';
 return entries(r,tab,now).find(x=>x.id===id&&x.ready)
}
function available(r,id,now=new Date()){return !!findReward(r,id,now)}
function claim(r,id,now=new Date()){
 const x=findReward(r,id,now);if(!x)return false;
 const p=r.progression;
 if(x.itemId)root.DumiRecords.addItem(r,x.itemId,x.quantity);
 (id.startsWith('w-')?p.weeklyClaimed:id.startsWith('m-')?p.dailyClaimed:p.claimed).push(id);
 if(id.startsWith('a-')&&!p.title)p.title=id;
 grant(r,x.bp,x.tickets);return true
}
function equip(r,id){const p=normalize(r);if(!achievements.some(x=>x.id===id&&p.claimed.includes(id)))return false;p.title=p.title===id?'':id;return true}
function title(r){const p=normalize(r);return achievements.find(x=>x.id===p.title)?.name||''}
function readyCount(r,now=new Date()){
 const p=r.progression;
 if(!p)return 0;
 const d=day(now),monday=week(d);
 const count=(list,stats,ids)=>list.filter(x=>stats?.[x.key]>=x.goal&&!ids?.includes(x.id)).length;
 const daily=p.day===d?count(missions,p.daily,p.dailyClaimed):0;
 const stats=p.week===monday?p.weekly:!p.week&&p.day>=monday&&p.day<=d?p.daily:null;
 return daily+count(weekly,stats,p.weeklyClaimed)
}
root.DumiProgress={readyCount,day,normalize,welcome,record,entries,available,claim,equip,title};
})(typeof window!=='undefined'?window:globalThis);
