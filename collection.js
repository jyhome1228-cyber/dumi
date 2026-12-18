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
 function captureHidden(r,id){return hidden.find(c=>c.id===id)||null}
 const starter={id:'starter',color:'green',name:'듀미',short:'듀미',stage:0,level:1,hp:80,skill:skills[0]};
 const byId=id=>all.find(c=>c.id===id)||starter;
 function growth(r){return Math.min(46,Math.max(Number(r.legacyGrowth)||0,(Number(r.clears)||0)+(Number(r.growthCredit)||0)))}
 function normalize(r){
  const old=r.owned||{},levels=r.enhancements||{};
  const prior=all.filter(c=>Number(old[c.id])>0);
  if(!r.singleDumi||prior.length){
   const sets=[0,1,2,3,'hidden'].filter(k=>all.filter(c=>k==='hidden'?c.hidden:!c.hidden&&c.stage===k).every(c=>old[c.id]>0)).length;
   r.legacyGrowth=Math.max(Number(r.legacyGrowth)||0,prior.length);
   r.growthCredit=Math.max(Number(r.growthCredit)||0,r.legacyGrowth-(Number(r.clears)||0));
   r.legacyAttack=Math.max(Number(r.legacyAttack)||0,sets*5);
   r.legacyDumi={...r.legacyDumi,...old};
   r.legacyDumiLevels={...r.legacyDumiLevels,...levels};
   r.enhancements={starter:Math.min(10,Math.max(0,Number(levels.starter)||0,...prior.map(c=>Number(levels[c.id])||0)))};
   r.singleDumi=true
  }
  if(!/^[0-5]$/.test(String(r.forestStarter??''))){
   const id=String(Math.floor(Math.random()*6));
   r.forestStarter=id;r.summonBoss=id;
   r.guardianRosterV2={...r.guardianRosterV2,[id]:{xp:0,bond:0,...r.guardianRosterV2?.[id],wild:false,egg:false}};
  }
  r.owned={};r.selected='starter';return r
 }


 function select(r,id){r.selected='starter';return id==='starter'}
 function image(stage,angle,color='green',hurt=false){if(color==='green')return 'assets/dumi/leaf'+stage+(angle===5?'-right':angle===3||angle===4?'-r':'')+'.webp';if(color.startsWith('hidden-')){if(stage===3&&hidden.some(c=>c.color===color))return 'assets/guardians/tumi-'+color.slice(7)+'-v1.webp';if(stage===3)return 'assets/boss/'+color.slice(7)+'-'+angle+'.svg';if(stage===0)return 'assets/boss/'+color.slice(7)+'-minion-'+angle+'.svg';color=byId(color).minion||'green'}return 'assets/vector/'+((color==='green'||hurt)?'dumi-':'collection/'+color+'-')+stage+'-'+angle+(hurt?'-hit':'')+'.svg'}
 function lifePlan(r=Math.random){return r()<.30?8+r()*12:null} function crystalPlan(r=Math.random){return r()<.2?12+r()*24:null}

























 function pendingCrystals(r){return Math.max(0,Math.min(999999,Math.floor(Number(r.pendingCrystals)||0)))}
 function queueCrystals(r,count=1){r.pendingCrystals=Math.min(999999,pendingCrystals(r)+Math.max(0,Math.floor(Number(count)||0)));return r.pendingCrystals}
 function exchangeDust(r){if(!(r.lifeDust>=5))return false;r.lifeDust-=5;r.bp=(Number(r.bp)||0)+250;return true}
 function openStoredCrystals(r){const opened=pendingCrystals(r),bp=opened*50;r.pendingCrystals=0;r.crystalsOpened=(Number(r.crystalsOpened)||0)+opened;r.bp=(Number(r.bp)||0)+bp;return {opened,bp,items:[]}}


 const api={growth,exchangeDust,pendingCrystals,queueCrystals,openStoredCrystals,hidden,bossPlan,shipPlan,captureHidden,lifePlan,crystalPlan,all:hidden,starter,byId,normalize,select,image,levels,hp,skills};if(typeof module!=='undefined')module.exports=api;else root.DumiCollection=api
})(typeof window!=='undefined'?window:this)
