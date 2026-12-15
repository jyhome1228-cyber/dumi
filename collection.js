(function(root){
 const colors=[{id:'green',name:'초록',hex:'#35a66e'},{id:'blue',name:'파랑',hex:'#4688d8'},{id:'yellow',name:'노랑',hex:'#e5bb40'},{id:'red',name:'빨강',hex:'#dc5365'},{id:'orange',name:'주황',hex:'#ed9247'},{id:'purple',name:'보라',hex:'#9870cc'},{id:'pink',name:'분홍',hex:'#e587b2'},{id:'cyan',name:'하늘',hex:'#44bfc9'},{id:'black',name:'검정',hex:'#303740'},{id:'white',name:'하양',hex:'#e9efef'}];
 const names=['듀미','듀듀미','듀듀듀미','튜미'],levels=[1,3,6,10],hp=[80,100,120,140],skills=['점프 밟기','듐','듐','양방향 듐'],weights=[50,30,20,10];
 const all=names.flatMap((name,stage)=>colors.map(c=>({id:c.id+'-'+stage,color:c.id,hex:c.hex,stage,name:c.name+'을 품은 '+name,short:name,level:levels[stage],hp:hp[stage],skill:skills[stage],rare:stage===3&&(c.id==='black'||c.id==='white')})));
 // Korean color particles: 초록/파랑/노랑/빨강/주황/분홍/검정/하양 have a final consonant, 보라/하늘 differ.
 all.forEach(c=>{const label=colors.find(x=>x.id===c.color).name;c.name=label+(c.color==='purple'?'를':'을')+' 품은 '+c.short});
 const hidden=[['rainbow','무지개를','#b0a3f9','purple'],['cosmos','우주를','#6558ba','purple'],['pearl','진주를','#eed8dc','white'],['crystal','수정을','#58d6dd','cyan'],['gold','황금을','#efb52f','yellow'],['aurora','오로라를','#78cfee','blue']].map(([key,label,hex,minion])=>({id:'hidden-'+key,key,color:'hidden-'+key,hex,minion,stage:3,name:label+' 품은 튜미',short:'튜미',level:10,hp:140,skill:skills[3],rare:true,hidden:true}));
 all.push(...hidden);
 function bossPlan(r=Math.random){return r()<.23?{id:hidden[Math.min(5,Math.floor(r()*6))].id,at:22+r()*25}:null}
 function shipPlan(r=Math.random){return r()<.18?25+r()*35:null}
 function captureHidden(records,id){const c=hidden.find(c=>c.id===id);if(!c)return null;const duplicate=!!records.owned[id];records.owned[id]=Math.min(999999,(records.owned[id]||0)+1);return {...c,duplicate,count:records.owned[id]}}
 const starter={id:'starter',color:'green',name:'기본 듀미',short:'듀미',stage:0,level:1,hp:80,skill:skills[0]};
 const byId=id=>all.find(c=>c.id===id)||starter;
 function normalize(records){let own=records.owned&&typeof records.owned==='object'?records.owned:{};records.owned={};for(const c of all){let n=Math.floor(Number(own[c.id])||0);if(n>0)records.owned[c.id]=Math.min(n,999999)}if(records.selected!=='starter'&&!records.owned[records.selected])records.selected='starter';return records}
 function roll(r=Math.random){let n=r()*110,stage=0;while(stage<3&&n>=weights[stage])n-=weights[stage++];let color;if(stage===3){let v=r();color=v<.02?colors[8]:v<.04?colors[9]:colors[Math.min(7,Math.floor((v-.04)/.96*8))]}else color=colors[Math.min(9,Math.floor(r()*10))];return byId(color.id+'-'+stage)}
 function rescue(records,r=Math.random){const c=roll(r);let duplicate=!!records.owned[c.id];records.owned[c.id]=Math.min(999999,(records.owned[c.id]||0)+1);return {...c,duplicate,count:records.owned[c.id]}}
 function select(records,id){if(id==='starter'||(all.some(c=>c.id===id)&&records.owned[id])){records.selected=id;return true}return false}
 function image(stage,angle,color='green',hurt=false){if(color.startsWith('hidden-')){if(stage===3)return 'assets/boss/'+color.slice(7)+'-'+angle+'.svg';if(stage===0)return 'assets/boss/'+color.slice(7)+'-minion-'+angle+'.svg';color=byId(color).minion||'green'}return 'assets/vector/'+((color==='green'||hurt)?'dumi-':'collection/'+color+'-')+stage+'-'+angle+(hurt?'-hit':'')+'.svg'}
 function lifePlan(r=Math.random){return r()<.10?15+r()*30:null} function crystalPlan(r=Math.random){return r()<.2?12+r()*24:null} function melt(records,r=Math.random){records.crystalsOpened=(Number(records.crystalsOpened)||0)+1;if(r()<.4){const c=rescue(records,r);records.crystalsAlive=(Number(records.crystalsAlive)||0)+1;return c}return null} const api={hidden,bossPlan,shipPlan,captureHidden,lifePlan,crystalPlan,melt,colors,all,starter,byId,normalize,roll,rescue,select,image,levels,hp,skills};if(typeof module!=='undefined')module.exports=api;else root.DumiCollection=api
})(typeof window!=='undefined'?window:this)
