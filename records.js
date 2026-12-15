(function(root){
 const KEY='dumi-adventure-records-v1';
 const empty=()=>({version:1,discovered:[0],highest:1,runs:[],totalRuns:0,clears:0,bestTime:0,bestKills:0,bestDrops:0,bestClear:0});
 function read(storage){let v=empty();try{let raw=JSON.parse(storage.getItem(KEY)||'null');if(raw&&raw.version===1){Object.assign(v,raw);v.discovered=[...new Set([0,...(Array.isArray(raw.discovered)?raw.discovered.filter(n=>Number.isInteger(n)&&n>=0&&n<4):[])])];v.runs=Array.isArray(raw.runs)?raw.runs.slice(0,30):[];}v.bestDrops=Math.max(v.bestDrops,Number(storage.getItem('dumi-drops-best'))||0);let old=Number(storage.getItem('dumi-clear-best'))||0;if(old)v.bestClear=v.bestClear?Math.min(v.bestClear,old):old;}catch{}return v}
 function save(storage,records){try{storage.setItem(KEY,JSON.stringify(records));return true}catch{return false}}
 function discover(records,level,index){let changed=level>records.highest||!records.discovered.includes(index);records.highest=Math.max(level,records.highest);for(let i=0;i<=index;i++)if(!records.discovered.includes(i))records.discovered.push(i);return changed}
 function finish(records,s,result,now=new Date()){let run={date:now.toISOString(),result,level:s.maxLevel||s.level,time:Math.max(0,Math.floor(s.time)),kills:s.kills,count:s.count};records.runs.unshift(run);records.runs=records.runs.slice(0,30);records.totalRuns++;records.bestTime=Math.max(records.bestTime,run.time);records.bestKills=Math.max(records.bestKills,run.kills);records.bestDrops=Math.max(records.bestDrops,run.count);if(result==='cleared'){records.clears++;records.bestClear=records.bestClear?Math.min(records.bestClear,Math.max(1,run.time)):Math.max(1,run.time)}return run}
 function turnStep(current,target){let diff=(target-current+8)%8;if(diff===0)return current;return (current+(diff<=4?1:7))%8}
 const api={read,save,discover,finish,turnStep};if(typeof module!=='undefined')module.exports=api;else root.DumiRecords=api;
})(typeof window!=='undefined'?window:this)
