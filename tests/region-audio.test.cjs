const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const input=process.env.DUMI_AUDIO||path.join(__dirname,'../audio.js'),src=fs.readFileSync(input,'utf8');
const i=src.lastIndexOf('})(window);');
const insert=`root._audioTest={composerSong,realmFor,automaticScene,stageMusic,realmArrival,options,
config:(m,id,p)=>{mainMode=m;mapStage=id;phase=p;challenge='';boss=false},
simulateRotation:()=>{lobbyIndex=0;mainMode='ready';phase='field';challenge='';preference='auto';previewTrack='';ctx={state:'running',currentTime:30};currentSong={id:'km-0',startedAt:0,duration:30};victoryPrefetched=true;getRecording=()=>new Promise(()=>{});tick();return [automaticScene(),requestedSong]},
cue:(id,next)=>{mapStage=id;mainMode='running';phase='field';ctx={state:'running',currentTime:0};musicDuck={gain:{cancelScheduledValues(){},setTargetAtTime(){}}};let notes=[];tone=(...x)=>notes.push(x[0]);tick=()=>{};setPhase(next);return notes}
};`;
const root={navigator:{},localStorage:{getItem:()=>null},addEventListener(){},setInterval(){}};vm.runInNewContext(src.slice(0,i)+insert+src.slice(i),{window:root,Event:class{}});
const t=root._audioTest;
assert.equal(t.stageMusic.length,41);
assert.equal(t.options.filter(o=>/^map-\d+$/.test(o[0])).length,41);
assert.deepEqual(Array.from(t.stageMusic.slice(31)),['machine-31','machine-32','machine-33','machine-34','machine-35','moss-36','moss-37','moss-38','moss-39','moss-40']);
for(let id=0;id<=40;id++){
 t.config('running',id,'field');assert.equal(t.automaticScene(),'map-'+id);assert.equal(t.composerSong(t.automaticScene()),t.stageMusic[id]);
 t.config('running',id,'boss');assert.equal(t.automaticScene(),'map-'+id+'-boss');assert(t.composerSong(t.automaticScene()));
 t.config('running',id,'mid');assert.equal(t.automaticScene(),'map-'+id+'-mid');
}
assert.equal(new Set([1,6,11,16,21,26,31,36].map(n=>t.composerSong('map-'+n+'-boss'))).size,8)
assert.equal(t.composerSong('lobby-1'),'km-0');assert.equal(t.composerSong('lobby-2'),'village-2');
assert.equal(new Set([1,6,11,16,21,26,31,36].map(n=>JSON.stringify(t.realmArrival[t.realmFor(n)]))).size,8);
assert.deepEqual(Array.from(t.simulateRotation()),['lobby-2','village-2']);
console.log('41 stage routes, 10 new tracks, 8 distinct regional boss scores/entrance motifs, village rotation: PASS');
