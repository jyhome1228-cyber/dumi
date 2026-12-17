/* Dumi Life original procedural soundtrack and sound design. No external audio. */
(function(root){
'use strict';
const doc=root.document, key='dumi-audio-muted-v1';
let muted=false, preference='auto', musicLevel=52, effectsLevel=100, previewTrack='';
const settingsKey='dumi-audio-settings-v1';
try{muted=root.localStorage.getItem(key)==='1';const saved=JSON.parse(root.localStorage.getItem(settingsKey)||'{}');if(typeof saved.track==='string')preference=saved.track;if(Number.isFinite(saved.music))musicLevel=Math.min(100,Math.max(0,saved.music));if(Number.isFinite(saved.effects))effectsLevel=Math.min(100,Math.max(0,saved.effects))}catch{}
function saveSettings(){try{root.localStorage.setItem(settingsKey,JSON.stringify({track:preference,music:musicLevel,effects:effectsLevel}))}catch{}}
function applyLevels(){if(!ctx)return;music.gain.setTargetAtTime(.65*musicLevel/100,ctx.currentTime,.025);sfx.gain.setTargetAtTime(.65*effectsLevel/100,ctx.currentTime,.025)}
let ctx,master,music,trackBus,sfx,clock,noise,activeTrack='',step=0,next=0,mainMode='ready',challenge='',encounter='',mapStage=1,boss=false,pendingResume=false;
const last={}, voices=new Set(), fadingBuses=[];
const splash=doc?.getElementById('bootSplash');let bootPending=!!splash&&!splash.hidden&&!muted&&effectsLevel>0,bootMusicAt=0;
const hz=n=>440*Math.pow(2,(n-69)/12);
const tracks={
  lobby:{bpm:105,base:[48,45,41,43,48,45,41,43],chords:[[60,64,67,71],[57,60,64,67],[53,57,60,64],[55,59,62,67]],melody:[[72,76,79,76,74,72,69,67],[69,72,76,74,72,69,67,64],[65,69,72,76,74,72,69,65],[67,71,74,79,76,74,71,67],[72,74,76,79,81,79,76,72],[69,72,76,79,76,74,72,69],[77,76,72,69,72,69,65,69],[74,71,67,71,74,76,72,0]]},
  forest:{bpm:132,base:[48,43,45,41,48,43,41,43],chords:[[60,64,67,72],[55,59,62,67],[57,60,64,69],[53,57,60,65],[60,64,67,72],[55,59,62,67],[53,57,60,65],[55,59,62,67]],melody:[[72,76,79,0,76,74,72,67],[71,74,79,81,79,74,71,67],[69,72,76,79,76,72,69,0],[77,76,72,69,65,69,72,74],[76,79,84,79,76,74,72,76],[74,79,81,79,74,71,67,71],[72,77,81,77,72,69,65,69],[74,71,67,71,76,74,72,0]]},
  boss:{bpm:148,base:[45,45,41,43,45,45,41,44],chords:[[57,60,64,69],[57,60,64,67],[53,57,60,65],[55,59,62,67],[57,60,64,69],[57,60,64,67],[53,57,60,65],[56,59,64,68]],melody:[[69,72,76,77,76,72,69,0],[69,76,77,81,79,76,72,69],[65,69,72,77,76,72,69,65],[67,71,74,79,77,74,71,67],[81,79,76,72,76,77,79,81],[84,81,79,76,72,76,79,0],[77,76,72,69,72,77,76,72],[71,68,64,68,71,76,69,0]]},
  journey:{bpm:150,base:[50,45,47,43,50,45,43,45],chords:[[62,66,69,74],[57,61,64,69],[59,62,66,71],[55,59,62,67],[62,66,69,74],[57,61,64,69],[55,59,62,67],[57,61,64,69]],melody:[[74,78,81,78,83,81,78,74],[73,76,81,0,76,73,69,73],[71,74,78,83,81,78,74,71],[79,78,74,71,67,71,74,76],[78,81,86,81,78,76,74,78],[76,81,85,81,76,73,69,73],[74,79,83,79,74,71,67,71],[76,73,69,73,76,81,74,0]]},
  catch:{bpm:118,base:[60,55,57,53,60,55,53,55],chords:[[60,64,67,72],[55,59,62,67],[57,60,64,69],[53,57,60,65]],melody:[[84,0,79,76,0,79,81,0],[79,83,0,86,83,0,79,0],[81,0,76,72,76,0,79,81],[77,81,84,0,81,77,72,0],[84,79,0,76,79,81,0,84],[83,79,86,0,83,79,74,0],[81,77,84,81,77,0,72,77],[79,83,86,83,79,76,84,0]]}
};
// Original, map-specific loops: each recipe has its own key, tempo, harmony and motif.
tracks.abyss={bpm:88,timbre:'bell',base:[45,45,41,40,45,43,41,40],chords:[[57,60,64,69],[57,60,64,67],[53,57,60,65],[52,56,59,64]],melody:[[57,0,60,0,64,0,63,0],[60,0,57,0,55,0,52,0],[53,0,57,0,60,0,57,0],[56,0,59,0,64,0,56,0],[57,0,64,0,67,0,64,0],[55,0,62,0,65,0,62,0],[53,0,60,0,65,0,60,0],[56,0,59,0,52,0,57,0]]};
tracks['abyss-boss']={bpm:124,timbre:'dark',battle:true,base:[38,38,34,33,38,41,34,33],chords:[[50,53,57,62],[50,53,56,60],[46,50,53,58],[45,49,52,57],[50,53,57,62],[53,56,60,65],[46,50,53,58],[45,49,52,57]],melody:[[62,0,65,62,69,68,65,62],[62,64,65,68,65,64,62,0],[58,62,65,62,70,65,62,58],[61,64,69,68,64,61,57,0],[62,65,69,74,72,69,65,62],[65,68,72,75,72,68,65,0],[70,65,62,58,62,65,68,65],[64,61,57,61,64,69,62,0]]};
const mapThemes=[
 [60,120,'wood',[0,4,5,3,0,4,3,4],[0,2,4,2,1,2,0,-1]],
 [60,132,'wood',[0,4,5,3,0,4,3,4],[0,2,4,-1,2,1,0,4]],
 [62,124,'bell',[0,3,5,4,0,3,1,4],[2,4,7,4,2,-1,1,0]],
 [65,136,'pluck',[0,5,3,4,0,5,1,4],[4,2,0,2,4,5,4,2]],
 [60,116,'flute',[0,3,5,4,0,5,3,4],[4,3,2,-1,0,2,3,4]],
 [57,110,'bell',[0,5,3,4,0,5,1,4],[0,-1,4,2,5,4,2,-1]],
 [62,122,'bell',[0,3,4,5,0,3,1,4],[7,-1,4,2,4,7,6,-1]],
 [65,126,'marimba',[0,3,5,4,0,1,3,4],[0,2,-1,4,5,4,-1,2]],
 [57,144,'pluck',[0,3,4,0,5,3,4,4],[0,0,2,4,-1,5,4,2]],
 [67,140,'flute',[0,4,3,5,0,3,1,4],[0,2,4,7,6,4,2,-1]],
 [64,130,'bell',[0,5,3,4,0,3,5,4],[4,7,6,4,2,-1,4,7]],
 [60,134,'marimba',[0,3,4,0,5,3,1,4],[0,4,2,0,-1,2,4,5]],
 [62,128,'pluck',[0,5,4,3,0,5,3,4],[0,2,1,4,2,-1,1,0]],
 [65,118,'bell',[0,4,1,3,0,5,3,4],[4,-1,7,4,2,4,7,-1]],
 [62,138,'flute',[0,1,3,4,0,5,1,4],[7,4,2,4,-1,0,2,4]],
 [57,122,'wood',[0,3,5,4,0,3,1,4],[0,-1,2,4,2,1,0,-1]],
 [60,146,'pluck',[0,4,5,3,0,5,3,4],[0,4,4,2,5,4,2,0]],
 [65,116,'marimba',[0,3,1,4,0,3,5,4],[2,0,2,4,-1,5,4,2]],
 [62,142,'wood',[0,5,3,4,0,5,1,4],[4,2,4,7,4,2,-1,0]],
 [67,132,'flute',[0,3,4,5,0,1,3,4],[2,4,7,-1,9,7,4,2]],
 [64,148,'pluck',[0,3,5,4,0,4,3,4],[0,2,4,2,7,4,6,4]]
];
const scale=[0,2,4,5,7,9,11];
function makeMap(theme,battle=false){
 const [key,bpm,timbre,progression,motif]=theme;
 const note=(degree,oct=0)=>key+scale[((degree%7)+7)%7]+12*(Math.floor(degree/7)+oct);
 const chord=d=>[note(d),note(d+2),note(d+4),note(d+7)];
 const melody=progression.map((d,bar)=>motif.map((m,i)=>{
   if(m<0)return 0;
   const variation=bar===4?2:bar===6?1:0;
   let degree=(m+variation+d)%10;
   if(i===0||i===4)degree=d+[0,2,4][(m+bar)%3];
   if(bar===7&&i>=5)degree=[4,6,7][i-5];
   return note(degree,1);
 }));
 return {bpm:bpm+(battle?12:0),timbre, battle,base:progression.map(d=>note(d,-1)),chords:progression.map(chord),melody};
}
for(let i=0;i<mapThemes.length;i++){tracks['map-'+i]=makeMap(mapThemes[i]);const [k,b,t,pr]=mapThemes[i];tracks['map-'+i+'-boss']=makeMap([k-2,b,'dark',pr,[0,4,2,5,7,5,4,1]],true)}
const mapNames=['초보자의 숲','성장의 숲','이슬의 숲','황금빛 숲','노을의 숲','달빛의 숲','서리의 설산','물빛 심해','불꽃의 협곡','구름의 왕국','별빛의 성역','환각의 버섯숲','시간의 사막','거울의 미궁','무중력의 균열','태초의 어둠','영원의 불꽃','대지의 신전','폭풍의 황야','천공의 제단','뇌명의 성전'];
const newRaids={machine:[45,112,'dark',[0,0,3,5,0,6,5,3],[0,2,4,2,7,4,2,1]],giant:[50,92,'warm',[0,3,5,4,0,3,6,4],[0,4,7,9,7,4,2,0]],liquid:[47,118,'bell',[0,5,3,6,0,3,5,4],[0,3,5,8,7,5,3,1]]};
for(const [k,t] of Object.entries(newRaids)){tracks[k]=makeMap(t);tracks[k+'-boss']=makeMap([t[0]-2,t[1],'dark',t[3],t[4]],true)}
tracks['machine-final']={...makeMap([43,148,'dark',[0,5,0,6,0,3,5,6],[0,4,7,9,7,3,1,4]],true),battle:true};
tracks.ship=makeMap([49,123,'bell',[0,5,3,6,0,5,2,6],[0,7,2,9,4,8,2,1]],true);
const options=[['auto','지역에 따라 자동 변경'],['lobby','메인 테마'],...mapNames.map((n,i)=>['map-'+i,n]),['journey','듀미의 여행'],['catch','듀미 뽑기'],['boss','보스 전투'],['abyss','심연의 듀라켄'],['abyss-boss','심연의 난파선'],['machine','고대 기계공장'],['machine-boss','기계의 반란 · 보스'],['machine-final','듀메카 · 최종 전투'],['ship','우주선 습격'],['giant','거인의 협곡'],['giant-boss','거대 듀미 · 보스'],['liquid','침식된 지하동굴'],['liquid-boss','변종 액체 듀미 · 보스']];
if(!options.some(o=>o[0]===preference))preference='auto';
function updateButton(){const b=doc?.getElementById('audioToggle');if(b){b.title='게임 설정';b.setAttribute('aria-label','게임 설정');b.setAttribute('aria-haspopup','dialog')}const direct=doc?.getElementById('soundMute');if(direct){direct.classList.toggle('is-muted',muted);direct.title=muted?'소리 켜기':'소리 끄기';direct.setAttribute('aria-label',direct.title);direct.setAttribute('aria-pressed',String(muted));direct.querySelector('span').textContent=muted?'음소거':'소리 켜짐'}const m=doc?.getElementById('settingsMute');if(m){m.textContent=muted?'소리 켜기':'소리 끄기';m.setAttribute('aria-pressed',String(muted))}}
function openSettings(){const d=doc?.getElementById('gameSettings');if(!d||d.open)return;doc.dispatchEvent(new Event('dumi-settings-open'));const sel=doc.getElementById('settingsTrack');sel.value=preference;syncTrackPicker();closeTrackPicker();updateButton();d.showModal();unlock()}
// Native selects can cover the game and scroll the page on Safari. Keep the
// stored select value but use a bounded, keyboard-accessible in-game list.
let trackChoices=[];
function syncTrackPicker(){
 const title=doc?.getElementById('settingsTrackName');
 if(title)title.textContent=options.find(row=>row[0]===preference)?.[1]||options[0][1];
 for(const option of trackChoices){const selected=option.dataset.track===preference;option.setAttribute('aria-selected',String(selected));option.tabIndex=selected?0:-1;}
}
function closeTrackPicker(focus=false){
 const list=doc?.getElementById('settingsTrackList'),toggle=doc?.getElementById('settingsTrackToggle');
 if(!list||!toggle)return;list.hidden=true;toggle.setAttribute('aria-expanded','false');if(focus)toggle.focus();
}
function bindTrackPicker(sel){
 const list=doc.getElementById('settingsTrackList'),toggle=doc.getElementById('settingsTrackToggle');
 if(!list||!toggle)return;trackChoices=[];
 for(const [i,[v,n]] of options.entries()){
  if(i===0||i===2||i===23){const heading=doc.createElement('div');heading.className='settings-track-group';heading.setAttribute('role','presentation');heading.textContent=i===0?'기본':i===2?'일반 스테이지':'히든 챌린지 · 보스';list.append(heading)}
  const option=doc.createElement('button');option.type='button';option.className='settings-track-option';option.dataset.track=v;option.setAttribute('role','option');
  const label=doc.createElement('span');label.textContent=n;option.append(label);
  const mark=doc.createElement('span');mark.className='settings-track-check';mark.textContent='✓';mark.setAttribute('aria-hidden','true');option.append(mark);
  option.addEventListener('click',()=>{sel.value=v;sel.dispatchEvent(new Event('change'));closeTrackPicker(true)});list.append(option);trackChoices.push(option);
 }
 const open=()=>{list.hidden=false;toggle.setAttribute('aria-expanded','true');syncTrackPicker();const item=trackChoices.find(q=>q.dataset.track===preference)||trackChoices[0];item.focus({preventScroll:true});list.scrollTop=Math.max(0,item.offsetTop-list.clientHeight/2+item.offsetHeight/2)};
 toggle.addEventListener('click',()=>{if(list.hidden)open();else closeTrackPicker(true)});
 toggle.addEventListener('keydown',e=>{if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();e.stopPropagation();open()}});
 list.addEventListener('keydown',e=>{const i=trackChoices.indexOf(e.target);if(e.key==='Escape'){e.preventDefault();e.stopPropagation();closeTrackPicker(true);return}
 const next=e.key==='ArrowDown'?Math.min(trackChoices.length-1,i+1):e.key==='ArrowUp'?Math.max(0,i-1):e.key==='Home'?0:e.key==='End'?trackChoices.length-1:-1;
 if(next<0)return;e.preventDefault();e.stopPropagation();trackChoices[next].focus({preventScroll:true});const item=trackChoices[next];if(item.offsetTop<list.scrollTop)list.scrollTop=item.offsetTop;else if(item.offsetTop+item.offsetHeight>list.scrollTop+list.clientHeight)list.scrollTop=item.offsetTop+item.offsetHeight-list.clientHeight;
 });
 syncTrackPicker();
}
function bindSettings(){const d=doc.getElementById('gameSettings');if(!d)return;const sel=doc.getElementById('settingsTrack'), preview=doc.getElementById('settingsPreview');for(const [v,n] of options){const opt=doc.createElement('option');opt.value=v;opt.textContent=n;sel.append(opt)}
const stopPreview=()=>{previewTrack='';preview.textContent='미리 듣기';preview.setAttribute('aria-pressed','false');tick()};
sel.value=preference;sel.addEventListener('change',()=>{preference=sel.value;saveSettings();syncTrackPicker();stopPreview();unlock()});bindTrackPicker(sel);
preview.addEventListener('click',()=>{if(previewTrack){stopPreview();return}if(muted)toggle();previewTrack=preference==='auto'?automaticScene():preference;preview.textContent='미리 듣기 종료';preview.setAttribute('aria-pressed','true');if(musicLevel===0){musicLevel=52;doc.getElementById('settingsMusic').value=52;doc.getElementById('settingsMusicValue').textContent='52%';applyLevels();saveSettings()}unlock();tick()});
for(const [id,read,write] of [['settingsMusic',()=>musicLevel,v=>musicLevel=v],['settingsEffects',()=>effectsLevel,v=>effectsLevel=v]]){const input=doc.getElementById(id),out=doc.getElementById(id+'Value');input.value=read();out.textContent=read()+'%';input.addEventListener('input',()=>{write(Number(input.value));out.textContent=input.value+'%';applyLevels();saveSettings()});input.addEventListener('change',()=>{unlock();if(id==='settingsEffects')play('pickup')})}
doc.getElementById('settingsMute').addEventListener('click',toggle);doc.getElementById('settingsClose').addEventListener('click',()=>d.close());doc.getElementById('settingsDone').addEventListener('click',()=>d.close());d.addEventListener('close',()=>{closeTrackPicker();stopPreview()})}
function setup(){if(ctx)return true;const C=root.AudioContext||root.webkitAudioContext;if(!C)return false;try{ctx=new C();master=ctx.createGain();music=ctx.createGain();sfx=ctx.createGain();const compressor=ctx.createDynamicsCompressor();compressor.threshold.value=-15;compressor.ratio.value=4;master.gain.value=muted?0:.65;music.gain.value=.65*musicLevel/100;sfx.gain.value=.65*effectsLevel/100;music.connect(master);sfx.connect(master);master.connect(compressor);compressor.connect(ctx.destination);noise=ctx.createBuffer(1,Math.floor(ctx.sampleRate*.25),ctx.sampleRate);const arr=noise.getChannelData(0);let x=12345;for(let i=0;i<arr.length;i++){x=(1664525*x+1013904223)>>>0;arr[i]=(x/4294967296)*2-1}ctx.onstatechange=()=>{if(ctx.state==='running'){next=ctx.currentTime+.055;tick()}};clock=root.setInterval(tick,45);return true}catch{return false}}
function unlock(){if(muted||doc?.hidden||!setup()||pendingResume)return;if(ctx.state==='running'){tick();return}pendingResume=true;try{const p=ctx.resume();Promise.resolve(p).then(()=>{next=ctx.currentTime+.055;tick()}).catch(()=>{}).finally(()=>pendingResume=false)}catch{pendingResume=false}}
function cleanup(node,...nodes){voices.add(node);node.onended=()=>{voices.delete(node);try{node.disconnect();for(const n of nodes)n?.disconnect()}catch{}}}
function tone(note,t,d,v,type='triangle',dest=trackBus||music,cut=0){if(!note||!ctx)return;const o=ctx.createOscillator(),g=ctx.createGain();o.type=type;o.frequency.value=hz(note);g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(v,t+.009);g.gain.exponentialRampToValueAtTime(.0001,t+Math.max(.04,d));o.connect(g);if(cut){const f=ctx.createBiquadFilter();f.type='lowpass';f.frequency.value=cut;g.connect(f);f.connect(dest);cleanup(o,g,f)}else{g.connect(dest);cleanup(o,g)}o.start(t);o.stop(t+d+.025)}
function drum(t,snare=false,v=.045){const g=ctx.createGain();g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.0001,t+(snare?.11:.16));g.connect(trackBus||music);if(snare){const b=ctx.createBufferSource(),f=ctx.createBiquadFilter();b.buffer=noise;f.type='highpass';f.frequency.value=2000;b.connect(f);f.connect(g);cleanup(b,g,f);b.start(t);b.stop(t+.13)}else{const o=ctx.createOscillator();o.frequency.setValueAtTime(105,t);o.frequency.exponentialRampToValueAtTime(42,t+.14);o.connect(g);cleanup(o,g);o.start(t);o.stop(t+.18)}}
function automaticScene(){if(challenge)return challenge;if(mainMode==='running'||mainMode==='paused')return boss?'map-'+mapStage+'-boss':encounter==='ship'?'ship':'map-'+mapStage;return 'lobby'}
function desired(){if(doc?.hidden)return '';return previewTrack||(preference==='auto'?automaticScene():preference)}
function lead(note,t,unit,i,tr,soft){
 if(!note)return;
 const style=tr.timbre||'wood',d=unit*(i===7?1.05:.86);
 if(style==='bell'){tone(note,t,d*1.3,.087,'sine');tone(note+12,t,.12,.023,'sine');tone(note+19,t,.065,.008,'sine')}
 else if(style==='marimba'){tone(note,t,d*.76,.12,'sine');tone(note+12,t,.055,.023,'triangle',trackBus||music,2200)}
 else if(style==='flute'){tone(note,t,d,.102,'sine');tone(note,t,d*.94,.028,'triangle',trackBus||music,2500);if(i%2===0)tone(note+12,t,.10,.012,'sine')}
 else if(style==='dark'){tone(note,t,d,.092,'triangle',trackBus||music,1050);tone(note-12,t,d*.95,.035,'sine');if(i%2===0)tone(note+12,t,.09,.009,'sine')}
 else if(style==='pluck'){tone(note,t,d*.72,.095,'triangle',trackBus||music,2800);tone(note+12,t,.075,.014,'sine')}
 else {tone(note,t,d,soft?.105:.115,'triangle',trackBus||music,soft?2400:3300);if(i%2===0)tone(note+12,t+.012,unit*.38,.017,'sine')}
}
function tick(){if(!ctx||ctx.state!=='running'||muted||doc?.hidden)return;const target=desired();if(!target)return;const now=ctx.currentTime;if(bootPending){bootPending=false;if(effectsLevel>0){bootChime(now+.018);bootMusicAt=now+.64}}if(now<bootMusicAt)return;for(let j=fadingBuses.length-1;j>=0;j--){if(now>=fadingBuses[j].until){fadingBuses[j].bus.disconnect();fadingBuses.splice(j,1)}}if(activeTrack!==target){const descent=activeTrack==='abyss'&&target==='abyss-boss',fade=descent?1.7:.70;if(trackBus){trackBus.gain.cancelScheduledValues(now);trackBus.gain.setTargetAtTime(.0001,now,fade/4);fadingBuses.push({bus:trackBus,until:now+fade+1})}trackBus=ctx.createGain();trackBus.gain.setValueAtTime(activeTrack?.0001:1,now);trackBus.gain.setTargetAtTime(1,now,fade/4);trackBus.connect(music);activeTrack=target;step=0;next=now+.05}if(next<now-.15)next=now+.03;const tr=tracks[target]||tracks.lobby,unit=60/tr.bpm/2;let guard=0;while(next<now+.14&&guard++<8){const bar=Math.floor(step/8)%8,i=step%8,c=tr.chords[bar%tr.chords.length],m=tr.melody[bar][i],bass=tr.base[bar];const t=next,soft=target==='lobby',battle=tr.battle||target==='boss',gentle=tr.timbre==='bell'||tr.timbre==='flute';lead(m,t,unit,i,tr,soft);tone(c[i%c.length],t,unit*.78,gentle?.038:.05,'sine');if(i%2===0)tone(bass-(i===4?0:12),t,unit*1.8,battle?.12:.075,'triangle',trackBus||music,850);if(i===0||i===4){for(const n of c.slice(0,3))tone(n-12,t,unit*2.4,.016,'sine')}if(!soft&&(i===0||i===4))drum(t,false,battle?.11:gentle?.035:.065);if(!soft&&(i===2||i===6))drum(t,true,battle?.048:gentle?.015:.032);if(!soft&&i%2===1)tone(91,t,unit*.19,.008,'sine');step++;next+=unit}}
// Original Dumi logo signature: a rounded rising glide followed by a tiny bell sparkle.
function bootChime(t){
 const o=ctx.createOscillator(),g=ctx.createGain(),f=ctx.createBiquadFilter();
 o.type='triangle';o.frequency.setValueAtTime(392,t);o.frequency.exponentialRampToValueAtTime(660,t+.115);o.frequency.exponentialRampToValueAtTime(523.25,t+.23);
 f.type='lowpass';f.frequency.value=1850;g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(.16,t+.025);g.gain.exponentialRampToValueAtTime(.0001,t+.28);
 o.connect(f);f.connect(g);g.connect(sfx);cleanup(o,f,g);o.start(t);o.stop(t+.30);
 tone(84,t+.13,.40,.105,'sine',sfx);tone(88,t+.22,.34,.075,'sine',sfx);tone(91,t+.25,.33,.037,'sine',sfx);tone(96,t+.30,.25,.018,'sine',sfx);
}
function du(t,high=1){const o=ctx.createOscillator(),g=ctx.createGain(),f=ctx.createBiquadFilter(),f2=ctx.createBiquadFilter();o.type='sawtooth';o.frequency.setValueAtTime(490*high,t);o.frequency.exponentialRampToValueAtTime(295*high,t+.13);f.type='bandpass';f.Q.value=2.7;f.frequency.setValueAtTime(1450,t);f.frequency.exponentialRampToValueAtTime(540,t+.10);f2.type='lowpass';f2.frequency.value=1900;g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(.25,t+.011);g.gain.exponentialRampToValueAtTime(.0001,t+.17);o.connect(f);f.connect(f2);f2.connect(g);g.connect(sfx);cleanup(o,g,f,f2);o.start(t);o.stop(t+.19);tone(72,t+.009,.12,.035,'sine',sfx)}
function play(k){if(muted||!ctx||ctx.state!=='running'||doc?.hidden)return;const t=ctx.currentTime+.008;if(t-(last[k]||-999)<({attack:.12,hit:.10,pickup:.09,hurt:.20,jump:.10,slam:.16}[k]||.15))return;last[k]=t;const seq=(ns,vol=.1,spacing=.075)=>ns.forEach((n,i)=>tone(n,t+i*spacing,.23,vol,'triangle',sfx));switch(k){
 case 'prism-open':seq([67,74,79,83,86],.063,.115);tone(91,t+.73,.68,.06,'sine',sfx);break;
 case 'prism-rescue':seq([72,76,79,84,91],.103,.086);break;
 case 'prism-rare':seq([72,79,83,86,91,95,98],.086,.092);tone(79,t+.54,.9,.076,'sine',sfx);break;
 case 'prism-quiet':seq([79,74,72],.064,.15);break;
 case 'impact-heavy':tone(35,t,.17,.16,'triangle',sfx);tone(49,t+.025,.11,.115,'triangle',sfx);tone(79,t,.045,.045,'sine',sfx);break;
 case 'impact-light':tone(50,t,.092,.09,'triangle',sfx);tone(81,t,.042,.042,'triangle',sfx);break;
 case 'attack':du(t);du(t+.095,1.13);break;case 'hit':du(t,.82);tone(52,t,.11,.1,'triangle',sfx);break;case 'jump':tone(69,t,.12,.08,'sine',sfx);tone(76,t+.055,.13,.08,'sine',sfx);break;case 'slam':tone(37,t,.22,.17,'triangle',sfx);du(t+.025,.65);break;case 'pickup':seq([79,84,88],.08,.055);break;case 'hurt':seq([63,56],.12,.045);break;case 'level':seq([72,76,79,84],.125,.09);break;case 'win':seq([72,76,79,84,88],.13,.11);break;case 'lose':seq([69,65,60],.09,.12);break;case 'boss-arrival':seq([45,52,57,60],.09,.16);tone(34,t,.6,.12,'triangle',sfx);break;case 'final-arrival':tone(33,t,.95,.17,'triangle',sfx);tone(40,t+.14,.8,.12,'triangle',sfx);seq([45,52,57,64,69],.10,.14);break;case 'boss-phase':seq([48,55,60,67],.10,.10);break;case 'machine-break':tone(37,t,.31,.14,'triangle',sfx);du(t+.05,.65);du(t+.28,.48);tone(48,t+.49,.4,.07,'sine',sfx);break;case 'boss-fall':tone(31,t,.75,.16,'triangle',sfx);du(t+.14,.62);du(t+.34,.48);seq([60,55,48],.08,.19);break;case 'ship-arrival':tone(46,t,.9,.08,'sine',sfx);seq([72,78,73,79],.075,.18);break;case 'ship-beam':seq([67,74,81,88],.075,.085);break;case 'descent':tone(45,t,1.3,.12,'sine',sfx);tone(38,t+.28,1.5,.12,'sine',sfx);tone(62,t+.65,.9,.045,'sine',sfx);break;case 'miss':seq([61,57],.085,.065);break;case 'summon':seq([60,67,72,79],.1,.06);break;case 'rush':tone(48,t,.24,.1,'triangle',sfx);du(t,1.2);break;default:seq([72,79],.06,.045)}}
function setMode(m){mainMode=m;if(m==='ready'){boss=false;encounter=''}tick()}
function setMap(n){const id=Number(n);mapStage=Number.isInteger(id)&&id>=0&&id<=20?id:1;tick()}
function setBoss(b){boss=!!b;tick()}
function setChallenge(c){challenge=c||'';tick()}
function setEncounter(c){encounter=c||'';tick()}
function toggle(){muted=!muted;if(muted)bootPending=false;try{root.localStorage.setItem(key,muted?'1':'0')}catch{}if(ctx){master.gain.cancelScheduledValues(ctx.currentTime);master.gain.setTargetAtTime(muted?0:.65,ctx.currentTime,.025);next=ctx.currentTime+.04}if(!muted)unlock();updateButton()}
if(doc){for(const e of ['pointerdown','touchend','click','keydown'])doc.addEventListener(e,unlock,{capture:true,passive:true});doc.addEventListener('visibilitychange',()=>{if(!ctx)return;if(doc.hidden){ctx.suspend().catch(()=>{})}else{unlock()}});doc.getElementById('audioToggle')?.addEventListener('click',openSettings);doc.getElementById('soundMute')?.addEventListener('click',toggle);bindSettings();updateButton()}
if(bootPending&&!doc?.hidden&&setup()){if(ctx.state==='running')tick();else try{Promise.resolve(ctx.resume()).then(tick).catch(()=>{})}catch{}}
root.DumiAudio={play,setMode,setMap,setBoss,setChallenge,setEncounter,unlock,toggle,openSettings,muted:()=>muted,scene:()=>desired(),contextState:()=>ctx?.state||'idle'};
})(window);
