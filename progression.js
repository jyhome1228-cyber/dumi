(function(root){
'use strict';
const num=(v)=>Math.max(0,Math.min(100000000,Math.floor(Number(v)||0)));
const day=(now=new Date())=>new Date(now.getTime()+32400000).toISOString().slice(0,10);
const missions=[
 {id:'m-kills',name:'숲의 수호자',desc:'일반 몬스터 30마리 처치',key:'kills',goal:30,bp:150,tickets:0},
 {id:'m-boss',name:'보스 사냥',desc:'보스 1마리 격파',key:'bosses',goal:1,bp:300,tickets:1},
 {id:'m-items',name:'숲의 보물',desc:'아이템 20개 수집',key:'items',goal:20,bp:150,tickets:0}
];
const achievements=[
 {id:'a-start',name:'새로운 모험가',desc:'모험 1회 완료',key:'runs',goal:1,bp:200,tickets:1},
 {id:'a-kills',name:'숲의 수호자',desc:'일반 몬스터 누적 300마리 처치',key:'kills',goal:300,bp:600,tickets:2},
 {id:'a-boss',name:'보스 토벌자',desc:'보스 누적 10마리 격파',key:'bosses',goal:10,bp:900,tickets:3},
 {id:'a-items',name:'보물 탐험가',desc:'아이템 누적 500개 수집',key:'items',goal:500,bp:800,tickets:2},
 {id:'a-clears',name:'숲의 전설',desc:'모험 누적 30회 성공',key:'clears',goal:30,bp:1500,tickets:5}
];
const collection=[{goal:5,bp:200,tickets:1},{goal:10,bp:400,tickets:2},{goal:20,bp:800,tickets:3},{goal:30,bp:1200,tickets:5},{goal:40,bp:1800,tickets:8},{goal:46,bp:3000,tickets:10}].map(x=>({...x,id:'c-'+x.goal,name:'듀미 '+x.goal+'종 수집',desc:'도감 수집 보상'}));
function normalize(r,now=new Date()){
 const old=r.progression||{},d=day(now),recent=Array.isArray(r.runs)?r.runs:[],tot=old.total||{};
 const oldBoss=Object.values(r.bossDefeats||{}).reduce((n,v)=>n+num(v),0);
 const total={kills:num(tot.kills??recent.reduce((n,x)=>n+num(x.kills),0)),items:num(tot.items??recent.reduce((n,x)=>n+num(x.count),0)),bosses:num(tot.bosses??oldBoss),runs:Math.max(num(tot.runs),num(r.totalRuns)),clears:Math.max(num(tot.clears),num(r.clears))};
 const daily=old.day===d?old.daily||{}:{};
 const claimed=Array.isArray(old.claimed)?old.claimed.filter(id=>[...achievements,...collection].some(x=>x.id===id)):[];
 r.progression={welcome:old.welcome===true,day:d,daily:{kills:num(daily.kills),bosses:num(daily.bosses),items:num(daily.items)},dailyClaimed:old.day===d&&Array.isArray(old.dailyClaimed)?old.dailyClaimed.filter(id=>missions.some(x=>x.id===id)):[],total,claimed,title:achievements.some(x=>x.id===old.title&&claimed.includes(x.id))?old.title:''};
 return r.progression;
}
function grant(r,bp,tickets){r.bp=num(num(r.bp)+bp);r.whaleTickets=num(num(r.whaleTickets)+tickets)}
function welcome(r){const p=normalize(r);if(p.welcome)return false;p.welcome=true;grant(r,300,3);return true}
function record(r,s,result,now=new Date()){const p=normalize(r,now);if(result==='abandoned')return;const bosses=num(s.bossKills),kills=Math.max(0,num(s.kills)-bosses),items=num(s.count);for(const [key,n] of Object.entries({kills,items,bosses})){p.daily[key]=num(p.daily[key]+n);p.total[key]=num(p.total[key]+n)}// Record before records.finish; normalize will reconcile lifetime counts.
p.total.runs=num(p.total.runs+1);if(result==='cleared')p.total.clears=num(p.total.clears+1)}
function entries(r,tab='missions',now=new Date()){const p=normalize(r,now),list=tab==='achievements'?achievements:tab==='collection'?collection:missions;return list.map(x=>{const value=tab==='collection'?Object.keys(r.owned||{}).filter(k=>num(r.owned[k])>0).length:tab==='achievements'?p.total[x.key]:p.daily[x.key];const claimed=(tab==='missions'?p.dailyClaimed:p.claimed).includes(x.id);return {...x,value:num(value),claimed,ready:!claimed&&value>=x.goal,equipped:p.title===x.id}})}
function available(r,id,now=new Date()){return ['missions','achievements','collection'].some(tab=>entries(r,tab,now).some(x=>x.id===id&&x.ready))}
function claim(r,id,now=new Date()){const tab=id.startsWith('m-')?'missions':id.startsWith('a-')?'achievements':'collection',x=entries(r,tab,now).find(x=>x.id===id);if(!x?.ready)return false;const p=r.progression;(tab==='missions'?p.dailyClaimed:p.claimed).push(id);if(tab==='achievements'&&!p.title)p.title=id;grant(r,x.bp,x.tickets);return true}
function equip(r,id){const p=normalize(r);if(!achievements.some(x=>x.id===id&&p.claimed.includes(id)))return false;p.title=p.title===id?'':id;return true}
function title(r){const p=normalize(r);return achievements.find(x=>x.id===p.title)?.name||''}
root.DumiProgress={normalize,welcome,record,entries,available,claim,equip,title};
})(typeof window!=='undefined'?window:globalThis);
