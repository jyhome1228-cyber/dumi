(function(root){
 const colors=[{id:'green',name:'초록',hex:'#35a66e'},{id:'blue',name:'파랑',hex:'#4688d8'},{id:'yellow',name:'노랑',hex:'#e5bb40'},{id:'red',name:'빨강',hex:'#dc5365'},{id:'orange',name:'주황',hex:'#ed9247'},{id:'purple',name:'보라',hex:'#9870cc'},{id:'pink',name:'분홍',hex:'#e587b2'},{id:'cyan',name:'하늘',hex:'#44bfc9'},{id:'black',name:'검정',hex:'#303740'},{id:'white',name:'하양',hex:'#e9efef'}];
 const names=['듀미','듀듀미','듀듀듀미','튜미'],levels=[1,3,6,10],hp=[80,100,120,140],skills=['듐 1발','듐 2발','듐 3발','사방 듐 12발'],weights=[50,30,20,10];
 const all=names.flatMap((name,stage)=>colors.map(c=>({id:c.id+'-'+stage,color:c.id,hex:c.hex,stage,name:c.name+'을 품은 '+name,short:name,level:levels[stage],hp:hp[stage],skill:skills[stage],rare:stage===3&&(c.id==='black'||c.id==='white')})));
 // Korean color particles: 초록/파랑/노랑/빨강/주황/분홍/검정/하양 have a final consonant, 보라/하늘 differ.
 all.forEach(c=>{const label=colors.find(x=>x.id===c.color).name;c.name=label+(c.color==='purple'?'를':'을')+' 품은 '+c.short});
 const hidden=[['rainbow','무지개를','#b0a3f9','purple'],['cosmos','우주를','#6558ba','purple'],['pearl','진주를','#eed8dc','white'],['crystal','수정을','#58d6dd','cyan'],['gold','황금을','#efb52f','yellow'],['aurora','오로라를','#78cfee','blue']].map(([key,label,hex,minion])=>({id:'hidden-'+key,key,color:'hidden-'+key,hex,minion,stage:3,name:label+' 품은 튜미',short:'튜미',level:10,hp:140,skill:skills[3],rare:true,hidden:true}));
 all.push(...hidden);
 function bossPlan(r=Math.random,lastId=null){if(r()>=.20)return null;const pool=hidden.filter(c=>c.id!==lastId);return {id:pool[Math.min(pool.length-1,Math.floor(r()*pool.length))].id,at:35+r()*40}}
 function shipPlan(r=Math.random){return r()<.65?18+r()*20:null}
 function captureHidden(records,id){const c=hidden.find(c=>c.id===id);if(!c)return null;const duplicate=!!records.owned[id];records.owned[id]=Math.min(999999,(records.owned[id]||0)+1);return {...c,duplicate,count:records.owned[id]}}
 const starter={id:'starter',color:'green',name:'기본 듀미',short:'듀미',stage:0,level:1,hp:80,skill:skills[0]};
 const byId=id=>all.find(c=>c.id===id)||starter;
 function normalize(records){let own=records.owned&&typeof records.owned==='object'?records.owned:{};records.owned={};for(const c of all){let n=Math.floor(Number(own[c.id])||0);if(n>0)records.owned[c.id]=Math.min(n,999999)}if(records.selected!=='starter'&&!records.owned[records.selected])records.selected='starter';return records}
 function roll(r=Math.random){let n=r()*110,stage=0;while(stage<3&&n>=weights[stage])n-=weights[stage++];let color;if(stage===3){let v=r();color=v<.02?colors[8]:v<.04?colors[9]:colors[Math.min(7,Math.floor((v-.04)/.96*8))]}else color=colors[Math.min(9,Math.floor(r()*10))];return byId(color.id+'-'+stage)}
 function rescue(records,r=Math.random){const c=roll(r);let duplicate=!!records.owned[c.id];records.owned[c.id]=Math.min(999999,(records.owned[c.id]||0)+1);return {...c,duplicate,count:records.owned[c.id]}}
 function select(records,id){if(id==='starter'||(all.some(c=>c.id===id)&&records.owned[id])){records.selected=id;return true}return false}
 function image(stage,angle,color='green',hurt=false){if(color.startsWith('hidden-')){if(stage===3)return 'assets/boss/'+color.slice(7)+'-'+angle+'.svg';if(stage===0)return 'assets/boss/'+color.slice(7)+'-minion-'+angle+'.svg';color=byId(color).minion||'green'}return 'assets/vector/'+((color==='green'||hurt)?'dumi-':'collection/'+color+'-')+stage+'-'+angle+(hurt?'-hit':'')+'.svg'}
 function lifePlan(r=Math.random){return r()<.30?8+r()*12:null} function crystalPlan(r=Math.random){return r()<.2?12+r()*24:null} function chance(r){return 40+15*Math.min(4,Math.max(0,Math.floor(Number(r.rescueMisses)||0)))}
 function saveDumi(r,random,forceNew){
  let c=roll(random);
  if(r.owned[c.id]&&(forceNew||random()<.5)){
   const fresh=all.filter(o=>!o.hidden&&!r.owned[o.id]);
   if(fresh.length)c=fresh[Math.floor(random()*fresh.length)]
  }
  const duplicate=!!r.owned[c.id];
  r.owned[c.id]=Math.min(999999,(r.owned[c.id]||0)+1);
  return {...c,duplicate,count:r.owned[c.id]}
 }
 function exchangeDust(r,random=Math.random){
  if(!(r.lifeDust>=5))return null;
  r.lifeDust-=5;return saveDumi(r,random,true)
 }
 function melt(records,r=Math.random){
  records.crystalsOpened=(Number(records.crystalsOpened)||0)+1;
  const odds=chance(records);
  if(odds===100||r()<odds/100){
   records.rescueMisses=0;
   records.crystalsAlive=(Number(records.crystalsAlive)||0)+1;
   return saveDumi(records,r,odds===100)
  }
  records.rescueMisses=(odds-40)/15+1;
  records.lifeDust=Math.min(999999,(Number(records.lifeDust)||0)+1);return null
 }
 function pendingCrystals(r){return Math.max(0,Math.min(999999,Math.floor(Number(r.pendingCrystals)||0)))}
 function queueCrystals(r,count=1){r.pendingCrystals=Math.min(999999,pendingCrystals(r)+Math.max(0,Math.floor(Number(count)||0)));return r.pendingCrystals}
 function openStoredCrystals(r,random=Math.random){const opened=pendingCrystals(r),counts=new Map();let alive=0;r.pendingCrystals=0;for(let i=0;i<opened;i++){const c=melt(r,random);if(c){alive++;const prior=counts.get(c.id);counts.set(c.id,{...c,duplicate:prior?.duplicate??c.duplicate,quantity:(prior?.quantity||0)+1})}}return {opened,alive,nextChance:chance(r),dust:r.lifeDust||0,failed:opened-alive,items:[...counts.values()]}}
 function crystalBatchHTML(batch){return '<div class="crystal-batch-result"><div class="crystal-batch-stats"><div><span>개봉</span><b>'+batch.opened.toLocaleString('ko-KR')+'개</b></div><div class="crystal-alive"><span>구출 성공</span><b>'+batch.alive.toLocaleString('ko-KR')+'마리</b></div><div class="crystal-failed"><span>구출 실패</span><b>'+batch.failed.toLocaleString('ko-KR')+'개</b></div></div>'+(batch.items.length?'<h2 class="crystal-batch-label">구출한 듀미</h2><div class="crystal-batch-grid">'+batch.items.map(c=>'<div class="crystal-batch-item"><img src="'+image(c.stage,1,c.color)+'" alt=""><div><b>'+c.name+'</b><small>총 '+c.count.toLocaleString('ko-KR')+'마리 보유</small></div><strong>×'+c.quantity.toLocaleString('ko-KR')+'</strong></div>').join('')+'</div>':'<p class="crystal-batch-empty">생명의 가루 +'+batch.failed+' · 다음 구출 '+batch.nextChance+'%</p>')+'</div>'}

 const api={chance,exchangeDust,pendingCrystals,queueCrystals,openStoredCrystals,crystalBatchHTML,hidden,bossPlan,shipPlan,captureHidden,lifePlan,crystalPlan,melt,colors,all,starter,byId,normalize,roll,rescue,select,image,levels,hp,skills};if(typeof module!=='undefined')module.exports=api;else root.DumiCollection=api
})(typeof window!=='undefined'?window:this)
