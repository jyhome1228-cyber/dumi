/* Dumi Life: licensed, locally bundled composer soundtrack; original procedural sound effects retained. See assets/music/credits.html. */
/* Mobile hit feedback: native vibration where supported, a short visual cue otherwise. */
(function(root){
 'use strict';
 const doc=root.document,key='dumi-hit-feedback-v1';
 let enabled=true,last=-Infinity;
 try{enabled=root.localStorage.getItem(key)!=='0'}catch{}
 const mobile=()=>/iPhone|iPad|iPod|Android/i.test(root.navigator?.userAgent||'')||(root.navigator?.maxTouchPoints>0&&!!root.matchMedia?.('(any-pointer:coarse)').matches);
 const supportsVibration=()=>typeof root.navigator?.vibrate==='function';
 function sync(){
  const input=doc?.getElementById('settingsHitFeedback'),caption=doc?.getElementById('settingsHitFeedbackHint');
  if(input)input.checked=enabled;
  if(caption)caption.textContent=!mobile()?'모바일 전투에서만 적용':supportsVibration()?'체력이 감소할 때 짧게 진동':'진동 미지원 · 짧은 피격 테두리 효과로 대체';
 }
 function setEnabled(value){
  enabled=!!value;
  try{root.localStorage.setItem(key,enabled?'1':'0')}catch{}
  if(!enabled&&mobile()&&supportsVibration())try{root.navigator.vibrate(0)}catch{}
  sync()
 }
 function hit(target){
  if(!enabled||!mobile()||doc?.hidden)return false;
  const now=root.performance.now();
  if(now-last<200)return false;
  last=now;
  if(supportsVibration()){
   try{if(root.navigator.vibrate(18))return true}catch{}
  }
  // iOS Safari has no general vibration API. Do not synthesize switch interactions.
  // Keep the optional fallback non-moving and subtle, separate from the low-HP warning.
  try{target?.animate?.([{opacity:.46},{opacity:0}],{duration:115,easing:'ease-out'})}catch{}
  return false
 }
 const input=doc?.getElementById('settingsHitFeedback');
 input?.addEventListener('change',()=>setEnabled(input.checked));
 doc?.addEventListener('dumi-settings-open',sync);
 root.addEventListener?.('storage',event=>{if(event.key===key){enabled=event.newValue!=='0';sync()}});
 root.DumiHitFeedback={hit,setEnabled,enabled:()=>enabled,supportsVibration};
 sync();
})(window);
(function(root){
'use strict';
const doc=root.document, key='dumi-audio-muted-v1';
let muted=false, preference='auto', musicLevel=52, effectsLevel=100, previewTrack='';
const settingsKey='dumi-audio-settings-v1';
try{muted=root.localStorage.getItem(key)==='1';const saved=JSON.parse(root.localStorage.getItem(settingsKey)||'{}');if(typeof saved.track==='string')preference=saved.track;if(Number.isFinite(saved.music))musicLevel=Math.min(100,Math.max(0,saved.music));if(Number.isFinite(saved.effects))effectsLevel=Math.min(100,Math.max(0,saved.effects))}catch{}
function saveSettings(){try{root.localStorage.setItem(settingsKey,JSON.stringify({music:musicLevel,effects:effectsLevel,track:preference}))}catch{}}
const MIX_MUSIC=.48,MIX_EFFECTS=.72;
function applyLevels(){if(!ctx)return;music.gain.setTargetAtTime(MIX_MUSIC*musicLevel/100,ctx.currentTime,.025);sfx.gain.setTargetAtTime(MIX_EFFECTS*effectsLevel/100,ctx.currentTime,.025)}
let ctx,master,music,musicDuck,trackBus,sfx,clock,noise,combatMixer,pendingCombat,combatCount=0,activeTrack='',step=0,next=0,mainMode='ready',challenge='',encounter='',mapStage=1,boss=false,resumeAttempt=0,resumePending=false,lastResumeAt=0,hasActivated=false;
const last={}, voices=new Set();
const touchAudio=/iPhone|iPad|iPod|Android/i.test(root.navigator?.userAgent||'')||(root.navigator?.maxTouchPoints>0&&!!root.matchMedia?.('(any-pointer:coarse)').matches);
const splash=doc?.getElementById('bootSplash');let bootPending=!!splash&&!splash.hidden&&!muted&&effectsLevel>0,bootMusicAt=0;
const hz=n=>440*Math.pow(2,(n-69)/12);
const mapNames=['초보자의 숲','성장의 숲','이슬의 숲','황금빛 숲','노을의 숲','달빛의 숲','서리의 설산','물빛 심해','불꽃의 협곡','구름의 왕국','별빛의 성역','환각의 버섯숲','시간의 사막','거울의 미궁','무중력의 균열','태초의 어둠','영원의 불꽃','대지의 신전','폭풍의 황야','천공의 제단','뇌명의 성전','산호빛 여울','물안개 해협','침몰한 항구','빙하 해구','심연의 난파선','고래의 정원','거꾸로 흐르는 개울','멈춰 선 정오','어제의 노을','영원의 고목','고철의 숲','증기의 공장','잊혀진 조립소','멈춰버린 시계탑','기계듐의 심장','이끼의 정원','잠들어 있는 유적','포자의 심연','거인의 뿌리','태고의 생명석'];
const options=[['auto','메인 테마 · 지역 자동 전환'],['lobby','마을 2곡 · 던전 자동 전환'],['lobby-1','마을 · 숲속의 아침'],['lobby-2','마을 · 온천 마을의 선율'],...mapNames.map((n,i)=>['map-'+i,n]),['journey','듀미의 여행'],['catch','듀미 뽑기'],['mid','중간보스'],['boss','최종보스'],...[[0,'더듀므'],[6,'더멜브'],[11,'테라리아'],[16,'모하른'],[21,'오렐리아'],[26,'테더른'],[31,'듀그네스'],[36,'테어토르']].map(([id,name])=>['map-'+id+'-boss',name+' · 보스']),['danger','보스 위기 구간'],['abyss','심연의 듀라켄'],['abyss-boss','심연의 난파선'],['machine','고대 기계공장'],['machine-boss','기계의 반란 · 보스'],['machine-final','듀메카 · 최종 전투'],['ship','우주선 습격'],['giant','거인의 협곡'],['giant-boss','거대 듀미 · 보스'],['liquid','침식된 지하동굴'],['liquid-boss','변종 액체 듀미 · 보스']];
if(!options.some(o=>o[0]===preference))preference='auto';
function updateButton(){syncSoundPanel();const b=doc?.getElementById('audioToggle');if(b){b.title='게임 설정';b.setAttribute('aria-label','게임 설정');b.setAttribute('aria-haspopup','dialog')}const direct=doc?.getElementById('soundMute');if(direct){direct.classList.toggle('is-muted',muted);const needsPlay=ctx?.state!=='running';direct.title=muted?'소리 켜기':needsPlay?'소리 재생':'소리 끄기';direct.setAttribute('aria-label',direct.title);direct.setAttribute('aria-pressed',String(muted));const label=direct.querySelector('span');if(label)label.textContent=muted?'음소거':needsPlay?'소리 재생':'소리 켜짐'}const m=doc?.getElementById('settingsMute');if(m){m.textContent=muted?'소리 켜기':'소리 끄기';m.setAttribute('aria-pressed',String(muted))}}
function openSettings(){const d=doc?.getElementById('gameSettings');if(!d||d.open)return;doc.dispatchEvent(new Event('dumi-settings-open'));const sel=doc.getElementById('settingsTrack');sel.value=preference;syncTrackPicker();closeTrackPicker();updateButton();d.showModal();d.querySelector(".settings-body").scrollTop=0;unlock()}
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
  if(i===0||i===4||i===mapNames.length+4){const heading=doc.createElement('div');heading.className='settings-track-group';heading.setAttribute('role','presentation');heading.textContent=i===0?'기본':i===4?'일반 스테이지':'특별 전투 · 보스';list.append(heading)}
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
function clearPreview(){
 previewTrack='';
 const button=doc?.getElementById('settingsPreview');
 if(button){button.textContent='미리 듣기';button.setAttribute('aria-pressed','false')}
}
function syncSoundPanel(){
 const state=doc?.getElementById('soundState');
 if(!state)return;
 const status=musicState();
 state.textContent=muted?'음소거 중':!musicLevel&&!effectsLevel?'모든 음량 0%':!musicLevel?'배경음악 꺼짐':status==='blocked'?'소리 재생 대기':status==='retry'?'배경음악 연결 대기':status==='loading'?'배경음악 준비 중':!effectsLevel?'효과음 꺼짐':'재생 중';
 doc.getElementById('settingsPreview').disabled=muted||!musicLevel;
 doc.getElementById('tryEffect').disabled=muted||!effectsLevel;
}
function bindPanel(d){
 const get=id=>doc.getElementById(id),body=d.querySelector('.settings-body');
 const tabs=d.querySelectorAll('#settingsNav button');
 for(const tab of tabs)tab.onclick=()=>{
  closeTrackPicker();clearPreview();
  for(const b of tabs){
   b.setAttribute('aria-pressed',String(tab===b));
   get(b.dataset.page+'Page').hidden=b!==tab
  }
  body.dataset.section=tab.dataset.page;body.scrollTop=0
 };
 for(const id of ['missionNotice','giftNoticeSwitch','growthNotice']){
  const input=get(id),key='dumi.'+id;
  try{input.checked=root.localStorage.getItem(key)!=='0'}catch{}
  input.onchange=()=>{try{root.localStorage.setItem(key,input.checked?'1':'0')}catch{}}
 }
 const shake=()=>get('shakeAmount').textContent=Math.round(100*get('impactScale').value)+'%';
 get('impactScale').addEventListener('input',shake);
 doc.addEventListener('dumi-settings-open',shake);
 get('tryEffect').onclick=e=>{unlock(e);play('pickup')};
 d.addEventListener('keydown',e=>e.stopPropagation());
 d.addEventListener('cancel',e=>{if(!get('settingsTrackList').hidden){e.preventDefault();closeTrackPicker(true)}})
}

function bindSettings(){const d=doc.getElementById('gameSettings');if(!d)return;const sel=doc.getElementById('settingsTrack'), preview=doc.getElementById('settingsPreview');for(const [v,n] of options){const opt=doc.createElement('option');opt.value=v;opt.textContent=n;sel.append(opt)}
bindPanel(d);const stopPreview=()=>{clearPreview();tick()};
sel.value=preference;sel.addEventListener('change',()=>{stopVictory();preference=sel.value;saveSettings();syncTrackPicker();stopPreview();unlock()});bindTrackPicker(sel);
preview.addEventListener('click',()=>{if(previewTrack){stopPreview();return}stopVictory();if(muted||!musicLevel)return;previewTrack=['auto','lobby'].includes(preference)?automaticScene():preference;preview.textContent='듣기 종료';preview.setAttribute('aria-pressed','true');unlock();tick()});
for(const [id,read,write] of [['settingsMusic',()=>musicLevel,v=>musicLevel=v],['settingsEffects',()=>effectsLevel,v=>effectsLevel=v]]){const input=doc.getElementById(id),out=doc.getElementById(id+'Value');input.value=read();out.textContent=read()+'%';input.addEventListener('input',()=>{write(Number(input.value));out.textContent=input.value+'%';if(!musicLevel)clearPreview();applyLevels();saveSettings();syncSoundPanel();publishState()});input.addEventListener('change',()=>{unlock();if(id==='settingsEffects')play('pickup')})}
doc.getElementById('settingsMute').addEventListener('click',toggle);doc.getElementById('settingsClose').addEventListener('click',()=>d.close());doc.getElementById('settingsDone').addEventListener('click',()=>d.close());d.addEventListener('close',()=>{closeTrackPicker();stopPreview()})}
function setup(){if(ctx)return true;const C=root.AudioContext||root.webkitAudioContext;if(!C)return false;try{ctx=new C();master=ctx.createGain();music=ctx.createGain();musicDuck=ctx.createGain();sfx=ctx.createGain();const compressor=ctx.createDynamicsCompressor();compressor.threshold.value=-15;compressor.ratio.value=4;master.gain.value=muted?0:.65;music.gain.value=MIX_MUSIC*musicLevel/100;sfx.gain.value=MIX_EFFECTS*effectsLevel/100;musicDuck.gain.value=1;music.connect(musicDuck);musicDuck.connect(master);sfx.connect(master);master.connect(compressor);compressor.connect(ctx.destination);noise=ctx.createBuffer(1,Math.floor(ctx.sampleRate*.25),ctx.sampleRate);const arr=noise.getChannelData(0);let x=12345;for(let i=0;i<arr.length;i++){x=(1664525*x+1013904223)>>>0;arr[i]=(x/4294967296)*2-1}ctx.onstatechange=()=>{if(ctx.state==='running'){resumePending=false;next=ctx.currentTime+.055;tick();flushCombat()}publishState()};clock=root.setInterval(tick,45);return true}catch{return false}}
// A touch pointerdown does not necessarily grant Safari an audio gesture.
 // Never let an earlier unresolved resume() prevent a real touchend/click retry.
 function unlock(event){
  if(event?.isTrusted&&event.type==='pointerdown'&&event.pointerType!=='mouse')return;
  const gesture=!!event?.isTrusted||!!root.navigator?.userActivation?.isActive;
  if(gesture)hasActivated=true;
  if(muted||doc?.hidden)return;
  if(touchAudio&&!hasActivated&&!gesture)return;
  if(!setup())return;
  if(gesture){
   // Retry a failed track on demand, without waiting for the normal cooldown.
   const id=composerSong(desired());
   if(failedAt.has(id)&&Date.now()-failedAt.get(id)>1000)failedAt.delete(id);
  }
  if(ctx.state==='running'){tick();publishState();return}
  const now=Date.now();
  if(!gesture&&resumePending&&now-lastResumeAt<1800)return;
  resumePending=true;lastResumeAt=now;
  const attempt=++resumeAttempt;
  const done=()=>{if(attempt===resumeAttempt)resumePending=false;next=ctx.currentTime+.055;tick();flushCombat();publishState()};
  try{
   // Prime the output synchronously during the actual gesture on iOS, not in
   // a timer or after fetching/decoding a recording.
   if(gesture&&touchAudio){
    try{const silent=ctx.createBufferSource();silent.buffer=ctx.createBuffer(1,1,ctx.sampleRate);silent.connect(ctx.destination);silent.onended=()=>silent.disconnect();silent.start(0)}catch{}
   }
   Promise.resolve(ctx.resume()).then(done,()=>{if(attempt===resumeAttempt)resumePending=false;publishState()});
  }catch{if(attempt===resumeAttempt)resumePending=false;publishState()}
 }
function cleanup(node,...nodes){voices.add(node);node.onended=()=>{voices.delete(node);try{node.disconnect();for(const n of nodes)n?.disconnect()}catch{}}}
function tone(note,t,d,v,type='triangle',dest=trackBus||music,cut=0){if(!note||!ctx)return;const o=ctx.createOscillator(),g=ctx.createGain();o.type=type;o.frequency.value=hz(note);g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(v,t+.009);g.gain.exponentialRampToValueAtTime(.0001,t+Math.max(.04,d));o.connect(g);if(cut){const f=ctx.createBiquadFilter();f.type='lowpass';f.frequency.value=cut;g.connect(f);f.connect(dest);cleanup(o,g,f)}else{g.connect(dest);cleanup(o,g)}o.start(t);o.stop(t+d+.025)}
function drum(t,snare=false,v=.045){const g=ctx.createGain();g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.0001,t+(snare?.11:.16));g.connect(trackBus||music);if(snare){const b=ctx.createBufferSource(),f=ctx.createBiquadFilter();b.buffer=noise;f.type='highpass';f.frequency.value=2000;b.connect(f);f.connect(g);cleanup(b,g,f);b.start(t);b.stop(t+.13)}else{const o=ctx.createOscillator();o.frequency.setValueAtTime(105,t);o.frequency.exponentialRampToValueAtTime(42,t+.14);o.connect(g);cleanup(o,g);o.start(t);o.stop(t+.18)}}
let lobbyIndex=0;
const realmFor=n=>Math.max(0,Math.min(7,n===0?0:Math.ceil(n/5)-1));
function automaticScene(){
 if(challenge)return challenge;
 if(mainMode==='running'||mainMode==='paused'){
  if(['duel','duel-boss','duel-victory','duel-defeat'].includes(encounter))return encounter;
  if(phase==='winter')return 'winter';
  if(phase==='mid'||phase==='boss'||phase==='danger')return 'map-'+mapStage+'-'+phase;
  return boss?'map-'+mapStage+'-boss':encounter==='ship'?'ship':'map-'+mapStage;
 }
 return 'lobby-'+(lobbyIndex+1)
}
function desired(){if(doc?.hidden)return '';return previewTrack||(['auto','lobby'].includes(preference)?automaticScene():preference)}

/* Composer tracks are loaded lazily from our own origin. Only a few decoded
   buffers are kept in memory. Scene changes invalidate pending starts. Only one target recording
   may be connected, even while waiting for a slow download. */
let phase='field';
const stageMusic=['km-1','village','forest','km-2','melancholy','paradise','km-2','km-5','vulcan','sky','last-journey','km-3','road','towers','paradise','dark','km-4','knight','road','last-journey','km-4','km-5','melancholy','km-5','sky','paradise','km-6','laugo','waltz','km-5','km-6','machine-31','machine-32','machine-33','machine-34','machine-35','moss-36','moss-37','moss-38','moss-39','moss-40'];
// The existing licensed score is reused for the different regional combat themes.
const realmMusic=[
 {mid:'battle',boss:'km-7',danger:'km-7'},
 {mid:'km-4',boss:'vulcan',danger:'vulcan'},
 {mid:'towers',boss:'dark',danger:'dark'},
 {mid:'battle',boss:'knight',danger:'knight'},
 {mid:'melancholy',boss:'km-5',danger:'km-5'},
 {mid:'km-3',boss:'last-journey',danger:'last-journey'},
 {mid:'mechanical',boss:'towers',danger:'knight'},
 {mid:'road',boss:'km-4',danger:'km-4'}
];
const sceneMusic={lobby:'km-0','lobby-1':'km-0','lobby-2':'village-2',duel:'moss-39','duel-boss':'km-7','duel-victory':'sky','duel-defeat':'km-5',mid:'battle',danger:'mechanical',forest:'forest',journey:'laugo',catch:'waltz',boss:'km-7',abyss:'melancholy','abyss-boss':'dark',machine:'mechanical','machine-boss':'towers','machine-final':'knight',ship:'towers',giant:'road','giant-boss':'battle',liquid:'paradise','liquid-boss':'dark'};
const decoded=new Map(),loading=new Map(),failedAt=new Map();
let currentSong=null,requestedSong='',requestToken=0,victoryPrefetched=false;
function winterCarol(){
 const rate=22050,beat=.29,buf=ctx.createBuffer(1,Math.round(rate*beat*64),rate),out=buf.getChannelData(0)
 const notes=[76,76,76,0,76,76,76,0,76,79,72,74,76,0,0,0,77,77,77,77,77,76,76,76,76,74,74,76,74,0,79,0,76,76,76,0,76,76,76,0,76,79,72,74,76,0,0,0,77,77,77,77,77,76,76,76,79,79,77,74,72,0,0,0]
 function chime(at,n,gain){
  const w=2*Math.PI*440*2**((n-69)/12)/rate,start=Math.round(at*beat*rate)
  for(let j=0;j<rate;j++){
   const a=j*w
   out[(start+j)%out.length]+=gain*Math.min(1,j/90)*Math.exp(-6*j/rate)*(Math.sin(a)+.27*Math.sin(a*2)+.12*Math.sin(a*3.01))
  }
 }
 notes.forEach((n,i)=>{if(n)chime(i,n,.21);if(!(i%2))chime(i,[48,48,53,55,48,48,53,55][i>>3]+(i%4?7:0),.13)})
 return buf
}
function composerSong(scene){
 if(scene==='winter')return 'winter';
 const match=/^map-(\d+)(?:-(mid|boss|danger))?$/.exec(scene);
 if(match){const id=Number(match[1]),phase=match[2];if(phase)return id===35&&phase!=='mid'?'knight':realmMusic[realmFor(id)][phase];return stageMusic[id]||'forest'}
 return sceneMusic[scene]||'battle';
}
function playableSong(scene){
 const preferred=composerSong(scene),fallback=/(?:boss|danger|mid)$/.test(scene)?['km-7','battle','forest']:['forest','battle'];
 return [...new Set([preferred,...fallback])].find(id=>!failedAt.has(id)||Date.now()-failedAt.get(id)>=30000)||'';
}
function remember(id,buffer){
 decoded.delete(id);decoded.set(id,buffer);
 while(decoded.size>3){let victim=[...decoded.keys()].find(k=>k!=='victory'&&k!==currentSong?.id);if(!victim)break;decoded.delete(victim)}
 return buffer;
}
function getRecording(id){
 if(decoded.has(id))return Promise.resolve(remember(id,decoded.get(id)));
 if(id==='winter')return Promise.resolve(remember(id,winterCarol()));
 if(loading.has(id))return loading.get(id);
 const pending=root.fetch('assets/music/'+encodeURIComponent(id)+'.mp3'+(/^(village-2|machine-3[1-5]|moss-(?:3[6-9]|40))$/.test(id)?'?v=cc0-20261220':'')).then(r=>{if(!r.ok)throw Error('Audio HTTP '+r.status);return r.arrayBuffer()}).then(bytes=>ctx.decodeAudioData(bytes)).then(buffer=>{failedAt.delete(id);return remember(id,buffer)}).catch(error=>{failedAt.set(id,Date.now());throw error}).finally(()=>loading.delete(id));
 loading.set(id,pending);return pending;
}
function stopRecording(fade=false){
 if(requestedSong){requestedSong='';requestToken++}
 if(!currentSong)return;
 const {source,gain}=currentSong;
 currentSong=null;activeTrack='';
 source.onended=null;
 if(fade&&ctx.state==='running'&&source.loop){
  const now=ctx.currentTime;
  gain.gain.cancelScheduledValues(now);gain.gain.setValueAtTime(gain.gain.value,now);gain.gain.linearRampToValueAtTime(0,now+.65);
  source.onended=()=>{source.disconnect();gain.disconnect()};
  source.stop(now+.68);return
 }
 source.disconnect();gain.disconnect();
 try{source.stop()}catch{}
}
function stopVictory(){
 if(currentSong?.id==='victory')stopRecording()
}
function beginRecording(id,buffer){
 stopRecording(true);
 const now=ctx.currentTime,source=ctx.createBufferSource(),gain=ctx.createGain();
 source.buffer=buffer;source.loop=true;
 gain.gain.setValueAtTime(0,now);gain.gain.linearRampToValueAtTime(1,now+.65);
 source.connect(gain);gain.connect(music);source.start(now);
 currentSong={id,source,gain,startedAt:now,duration:buffer.duration}
}
function tick(){
 if(!ctx||currentSong?.id==='victory')return;
 let scene=desired();if(!scene)return;
 // Alternate exactly once at the end of each village track, only in automatic mode.
 if(!muted&&ctx.state==='running'&&!previewTrack&&['auto','lobby'].includes(preference)&&scene.startsWith('lobby-')&&currentSong?.id===composerSong(scene)&&Number.isFinite(currentSong.duration)&&ctx.currentTime-currentSong.startedAt>=Math.max(1,currentSong.duration-.65)){
  lobbyIndex=1-lobbyIndex;scene=desired();
 }
 const id=playableSong(scene);
 if(!id)return;
 if(requestedSong&&requestedSong!==id){requestedSong='';requestToken++}
 if(ctx.state!=='running'||muted)return;
 const now=ctx.currentTime;
 if(bootPending){bootPending=false;if(effectsLevel>0){bootChime(now+.018);bootMusicAt=now+.64}}
 if(now<bootMusicAt)return;
 // On mobile, avoid competing with the first (much more important) BGM download.
 if(!victoryPrefetched&&(!touchAudio||currentSong)){victoryPrefetched=true;getRecording('victory').catch(()=>{})}
 if(currentSong?.id===id){activeTrack=scene;publishState();return}
 if(requestedSong===id)return;
 if(failedAt.has(id)&&Date.now()-failedAt.get(id)<30000)return;
 requestedSong=id;const token=++requestToken;publishState();
 getRecording(id).then(buffer=>{
   if(token!==requestToken)return;
   requestedSong='';
   if(muted||doc?.hidden||ctx.state!=='running'||playableSong(desired())!==id)return;
   beginRecording(id,buffer);activeTrack=desired();publishState();
 }).catch(()=>{if(token===requestToken){requestedSong='';publishState()}});
}
function victoryRecording(t){
 const buffer=decoded.get('victory');
 if(!buffer||effectsLevel===0)return false;
 stopRecording();
 const source=ctx.createBufferSource(),gain=ctx.createGain(),length=Math.min(buffer.duration,5.5);
 source.buffer=buffer;gain.gain.setValueAtTime(.55,t);
 gain.gain.setValueAtTime(.55,t+Math.max(0,length-.35));gain.gain.linearRampToValueAtTime(0,t+length);
 source.connect(gain);gain.connect(sfx);
 currentSong={id:'victory',source,gain};
 source.onended=()=>{
  if(currentSong?.source!==source)return;
  stopRecording();tick()
 };
 source.start(t);source.stop(t+length+.015);return true;
}
// Original Dumi logo signature: a rounded rising glide followed by a tiny bell sparkle.
function bootChime(t){
 const o=ctx.createOscillator(),g=ctx.createGain(),f=ctx.createBiquadFilter();
 o.type='triangle';o.frequency.setValueAtTime(392,t);o.frequency.exponentialRampToValueAtTime(660,t+.115);o.frequency.exponentialRampToValueAtTime(523.25,t+.23);
 f.type='lowpass';f.frequency.value=1850;g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(.16,t+.025);g.gain.exponentialRampToValueAtTime(.0001,t+.28);
 o.connect(f);f.connect(g);g.connect(sfx);cleanup(o,f,g);o.start(t);o.stop(t+.30);
 tone(84,t+.13,.40,.105,'sine',sfx);tone(88,t+.22,.34,.075,'sine',sfx);tone(91,t+.25,.33,.037,'sine',sfx);tone(96,t+.30,.25,.018,'sine',sfx);
}
function du(t,high=1){const o=ctx.createOscillator(),g=ctx.createGain(),f=ctx.createBiquadFilter(),f2=ctx.createBiquadFilter();o.type='sawtooth';o.frequency.setValueAtTime(490*high,t);o.frequency.exponentialRampToValueAtTime(295*high,t+.13);f.type='bandpass';f.Q.value=2.7;f.frequency.setValueAtTime(1450,t);f.frequency.exponentialRampToValueAtTime(540,t+.10);f2.type='lowpass';f2.frequency.value=1900;g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(.25,t+.011);g.gain.exponentialRampToValueAtTime(.0001,t+.17);o.connect(f);f.connect(f2);f2.connect(g);g.connect(sfx);cleanup(o,g,f,f2);o.start(t);o.stop(t+.19);tone(72,t+.009,.12,.035,'sine',sfx)}
// The most recent deliberate action can arrive while a mobile audio context resumes.
function flushCombat(){
 const entry=pendingCombat;pendingCombat=null;
 if(entry&&Date.now()-entry.at<350&&mainMode==='running')combat(entry.kind,entry.options);
}
function combat(kind,options){
 if(muted||!effectsLevel||doc?.hidden)return false;
 if(!ctx||ctx.state!=='running'){
  if(hasActivated&&mainMode==='running'&&['attack','heal','ultimate','area','slam'].includes(kind)){
   pendingCombat={kind,options,at:Date.now()};unlock();
  }
  return false;
 }
 try{
  if(!combatMixer&&typeof DumiCombatSfx!=='undefined')combatMixer=DumiCombatSfx.create({ctx,output:sfx,noise,cleanup});
  if(!combatMixer?.play(kind,options))return false;
  // Keep important cues intelligible without changing the user's saved music volume.
  if(['ultimate','heal','area'].includes(kind)&&musicDuck){
   const now=ctx.currentTime,g=musicDuck.gain;
   g.cancelScheduledValues(now);g.setTargetAtTime(.76,now,.025);g.setTargetAtTime(1,now+(kind==='ultimate'?.42:.20),.18);
  }
  if(doc?.documentElement){const d=doc.documentElement.dataset;d.combatSfxLast=kind;d.combatSfxCount=String(++combatCount);}
  return true;
 }catch{return false}
}
const realmArrival=[
 {notes:[48,55,60,64],bass:36,type:'triangle',cut:1600,pace:.16},
 {notes:[50,57,62,65],bass:38,type:'sine',cut:2400,pace:.14},
 {notes:[49,55,58,61],bass:37,type:'triangle',cut:1100,pace:.19},
 {notes:[43,50,55,62],bass:31,type:'sawtooth',cut:540,pace:.18},
 {notes:[45,52,55,57],bass:33,type:'sine',cut:900,pace:.23},
 {notes:[52,59,64,67],bass:40,type:'triangle',cut:2000,pace:.20},
 {notes:[42,49,54,61],bass:30,type:'square',cut:620,pace:.11},
 {notes:[47,54,59,62],bass:35,type:'triangle',cut:850,pace:.22}
];
function arrivalCue(final,t){
 const r=realmArrival[realmFor(mapStage)],v=final?1:.70;
 tone(r.bass,t,final?.95:.55,.13*v,'sine',sfx);
 tone(r.bass+7,t+.06,final?.63:.38,.06*v,'triangle',sfx,r.cut);
 r.notes.forEach((n,i)=>{tone(n,t+i*r.pace,final?.52:.31,.075*v,r.type,sfx,r.cut);if(i===r.notes.length-1)tone(n+12,t+i*r.pace+.05,.36,.03*v,'sine',sfx)});
 if(final){tone(r.notes[0]-12,t+.08,.85,.065,'triangle',sfx,r.cut);tone(r.notes[3]+7,t+r.pace*3,.68,.034,'sine',sfx)}
 // Reduce BGM briefly so the entrance cue remains audible on small mobile speakers.
 if(effectsLevel>0){const now=ctx.currentTime;musicDuck.gain.cancelScheduledValues(now);musicDuck.gain.setTargetAtTime(.55,now,.045);musicDuck.gain.setTargetAtTime(1,now+1.15,.26);}
}
function play(k){if(muted||!ctx||ctx.state!=='running'||doc?.hidden)return;const t=ctx.currentTime+.008;if(t-(last[k]||-999)<({attack:.12,hit:.10,pickup:.09,hurt:.20,jump:.10,slam:.16}[k]||.15))return;last[k]=t;if(effectsLevel&&['duel-awaken','duel-smash','duel-armor','duel-clear'].includes(k)&&musicDuck){const g=musicDuck.gain;g.cancelScheduledValues(t);g.setTargetAtTime(.68,t,.035);g.setTargetAtTime(1,t+.55,.22)}const seq=(ns,vol=.1,spacing=.075)=>ns.forEach((n,i)=>tone(n,t+i*spacing,.23,vol,'triangle',sfx));switch(k){
 case 'duel-enter':tone(43,t,1.2,.085,'sine',sfx);[67,74,79,83].forEach((n,i)=>tone(n,t+i*.13,.78,.06,'sine',sfx));break;
 case 'duel-awaken':tone(36,t,1.35,.17,'triangle',sfx,700);[48,55,60,67].forEach((n,i)=>tone(n,t+i*.12,1.05,.075,'sine',sfx));tone(84,t+.54,1.2,.068,'sine',sfx);break;
 case 'duel-warning':tone(72,t,.26,.07,'sine',sfx);tone(79,t+.16,.32,.07,'sine',sfx);break;
 case 'duel-pillar':tone(40,t,.32,.14,'triangle',sfx);[76,83,88].forEach((n,i)=>tone(n,t+i*.045,.38,.075,'sine',sfx));break;
 case 'duel-wave':tone(36,t,.58,.18,'triangle',sfx,520);tone(48,t+.10,.48,.11,'sine',sfx);tone(55,t+.20,.36,.04,'triangle',sfx);break;
 case 'duel-smash':tone(28,t,.48,.19,'triangle',sfx,600);tone(37,t+.035,.35,.12,'triangle',sfx,900);tone(65,t+.05,.20,.06,'sine',sfx);break;
 case 'duel-armor':tone(40,t,.30,.14,'triangle',sfx);[84,79,76,72].forEach((n,i)=>tone(n,t+i*.053,.40,.065,'triangle',sfx,3000));break;
 case 'duel-clear':for(const [i,n] of [60,67,72,76,79,84].entries()){tone(n,t+i*.105,1.1,.075,'sine',sfx);tone(n-12,t+i*.105,.75,.035,'triangle',sfx)}break;
 case 'duel-fail':tone(48,t,.95,.075,'sine',sfx);[67,64,60].forEach((n,i)=>tone(n,t+i*.18,.65,.055,'sine',sfx));break;
 case 'leaf-burst':
  tone(42,t,.3,.17,'triangle',sfx);seq([67,74,79],.075,.045);break
 case 'boss-fall':
  tone(39,t,.66,.22,'triangle',sfx);tone(32,t+.08,.82,.16,'sine',sfx)
  seq([79,74,67,62],.085,.095);tone(86,t+.42,.81,.055,'sine',sfx);break;
 case 'mid-fall':tone(45,t,.4,.15,'triangle',sfx);seq([76,69],.07,.09);break;
 case 'gift-pick':seq([72,79,84],.065,.065);break;
 case 'gift-crit':tone(81,t,.085,.048,'triangle',sfx);break;
 case 'tally-rise':
  for(const n of [48,55,64,71])tone(n,t,.85,.04,'triangle',sfx,1300);
  tone(84,t+.09,.62,.032,'sine',sfx);break;
 case 'tally-fall':
  for(const n of [38,45,53])tone(n,t,1.1,.052,'triangle',sfx,550);
  tone(69,t+.08,.72,.038,'sine',sfx);break;
 case 'fall-count-0':case 'fall-count-1':case 'fall-count-2':case 'fall-count-3':case 'fall-count-4':case 'fall-count-5':
  tone([74,72,69,65,64,62][Number(k.slice(-1))],t,.24,.031,'sine',sfx);break;
 case 'tally-loot':
  tone(84,t,.14,.038,'triangle',sfx);tone(91,t+.04,.25,.029,'sine',sfx);break;
 case 'tally-done':
  for(const n of [60,67,76,84])tone(n,t,.88,.038,'sine',sfx);
  tone(91,t+.08,.72,.026,'sine',sfx);break;
 case 'tally-settle':
  for(const n of [50,57,65])tone(n,t,.76,.037,'sine',sfx);break;
 case 'result-count-0':case 'result-count-1':case 'result-count-2':case 'result-count-3':case 'result-count-4':case 'result-count-5':{
  const n=[67,72,76,79,83,88][Number(k.slice(-1))];
  tone(n,t,.115,.045,'triangle',sfx);tone(n+12,t+.025,.09,.018,'sine',sfx);break;
 }
 case 'gift-arc':seq([88,76,93],.023,.04);break;
 case 'gift-block':seq([60,67,76],.07,.08);break;
 case 'gift-break':tone(38,t,.32,.14,'triangle',sfx);seq([79,71,64],.055,.09);break;
 case 'prize-legend':seq([55,62,67,71,74,79,83,86],.095,.078);for(const n of [55,67,71,74,79])tone(n,t+.64,1.1,.056,'sine',sfx);break;
 case 'gift-fever':seq([60,67,72,76,79,84],.06,.085);break;
 case 'gift-chain':seq([72,76,84],.05,.05);break;
 case 'forge-charge':{
  const osc=ctx.createOscillator(),gain=ctx.createGain();
  osc.type='triangle';osc.frequency.setValueAtTime(145,t);osc.frequency.exponentialRampToValueAtTime(1090,t+.81);
  gain.gain.setValueAtTime(0,t);gain.gain.linearRampToValueAtTime(.09,t+.68);gain.gain.linearRampToValueAtTime(0,t+.85);
  osc.connect(gain);gain.connect(sfx);osc.start(t);osc.stop(t+.86);
  seq([60,67,72,79,84],.048,.146);break;
 }
 case 'forge-win':tone(43,t,.27,.15,'triangle',sfx);seq([72,76,79,84,88],.12,.065);tone(96,t+.32,.72,.06,'sine',sfx);break;
 case 'forge-loss':tone(39,t,.25,.16,'triangle',sfx);seq([64,59,52],.09,.095);break;
 case 'prism-open':seq([67,74,79,83,86],.063,.115);tone(91,t+.73,.68,.06,'sine',sfx);break;
 case 'prism-rescue':seq([72,76,79,84,91],.103,.086);break;
 case 'prism-rare':seq([72,79,83,86,91,95,98],.086,.092);tone(79,t+.54,.9,.076,'sine',sfx);break;
 case 'prism-quiet':seq([79,74,72],.064,.15);break;
 case 'touchdown':case 'impact-crush':{
  const hard=k==='impact-crush',d=hard?.18:.085,o=ctx.createOscillator(),g=ctx.createGain();
  o.frequency.setValueAtTime(hard?212:158,t);
  o.frequency.exponentialRampToValueAtTime(hard?49:72,t+d*.75);
  g.gain.setValueAtTime(.0001,t);
  g.gain.linearRampToValueAtTime(hard?.19:.055,t+.004);
  g.gain.exponentialRampToValueAtTime(.0001,t+d);
  o.connect(g);g.connect(sfx);cleanup(o,g);o.start(t);o.stop(t+d+.01);
  if(hard)tone(87,t,.056,.045,'triangle',sfx);
  break
 }
 case 'impact-heavy':tone(35,t,.17,.16,'triangle',sfx);tone(49,t+.025,.11,.115,'triangle',sfx);tone(79,t,.045,.045,'sine',sfx);break;
 case 'pressure-warning':seq([67,74],.063,.12);break;
 case 'impact-light':tone(50,t,.092,.09,'triangle',sfx);tone(81,t,.042,.042,'triangle',sfx);break;
 case 'attack':du(t);du(t+.095,1.13);break;case 'hit':du(t,.82);tone(52,t,.11,.1,'triangle',sfx);break;case 'jump':tone(69,t,.12,.08,'sine',sfx);tone(76,t+.055,.13,.08,'sine',sfx);break;case 'slam':tone(37,t,.22,.17,'triangle',sfx);du(t+.025,.65);break;case 'pickup':seq([79,84,88],.08,.055);break;case 'hurt':seq([63,56],.12,.045);break;case 'level':seq([72,76,79,84],.125,.09);break;case 'adventure-win':{
 if(!effectsLevel)break;
 const now=ctx.currentTime;
 music.gain.cancelScheduledValues(now);
 music.gain.setTargetAtTime(.08*musicLevel/100,now,.045);
 setTimeout(applyLevels,2210);
 for(const [at,rootNote,third] of [[0,53,57],[.56,55,59],[1.12,48,52]]){
  const len=at>1?1.32:.66;
  [rootNote-12,rootNote,third,rootNote+7].forEach((n,i)=>tone(n,t+at,len,i===0?.14:.075,'triangle',sfx));
 }
 [72,76,77,81,79,74,79,83,84].forEach((n,i)=>{
  const at=t+i*.14,d=i===8?1.35:.39;
  tone(n,at,d,.145,'triangle',sfx);
  tone(n+12,at,d*.7,.062,'sine',sfx);
  tone(n,at+.19,d*.78,.036,'sine',sfx);
 });
 [88,91,96].forEach((n,i)=>tone(n,t+1.32+i*.115,.82,.052,'sine',sfx));
 break;
}case 'win':if(!victoryRecording(t))seq([72,76,79,84,88],.13,.11);break;case 'lose':seq([69,65,60],.09,.12);break;case 'boss-arrival':arrivalCue(false,t);break;case 'final-arrival':arrivalCue(true,t);break;case 'boss-phase':seq([48,55,60,67],.10,.10);break;case 'machine-break':tone(37,t,.31,.14,'triangle',sfx);du(t+.05,.65);du(t+.28,.48);tone(48,t+.49,.4,.07,'sine',sfx);break;case 'boss-fall':tone(31,t,.75,.16,'triangle',sfx);du(t+.14,.62);du(t+.34,.48);seq([60,55,48],.08,.19);break;case 'ship-arrival':tone(46,t,.9,.08,'sine',sfx);seq([72,78,73,79],.075,.18);break;case 'ship-beam':seq([67,74,81,88],.075,.085);break;case 'descent':tone(45,t,1.3,.12,'sine',sfx);tone(38,t+.28,1.5,.12,'sine',sfx);tone(62,t+.65,.9,.045,'sine',sfx);break;case 'miss':seq([61,57],.085,.065);break;case 'summon':seq([60,67,72,79],.1,.06);break;case 'rush':tone(48,t,.24,.1,'triangle',sfx);du(t,1.2);break;default:seq([72,79],.06,.045)}}
function setMode(m){if(m!=='running')pendingCombat=null;if(m==='running'){clearPreview();stopVictory()}mainMode=m;if(m==='ready'){phase='field';boss=false;encounter=''}tick()}
function setMap(n){phase='field';boss=false;encounter='';const id=Number(n);mapStage=Number.isInteger(id)&&id>=0&&id<=40?id:1;tick()}
function setPhase(next){if(next===phase||mainMode!=='running')return;const previous=phase;phase=next;if(next==='mid')play('boss-arrival');else if(next==='boss'&&previous!=='danger')play('final-arrival');else if(next==='danger')play('boss-phase');tick()}
function setBoss(b){boss=!!b;tick()}
function setChallenge(c){if(c){clearPreview();stopVictory()}challenge=c||'';tick()}
function setEncounter(c){encounter=c||'';tick()}
function musicState(){
  if(muted||musicLevel<=0)return 'off';
  if(!ctx||ctx.state!=='running')return 'blocked';
  if(currentSong)return 'playing';
  return failedAt.has(composerSong(desired()))?'retry':'loading';
 }
 let publishedState='';
 function publishState(){
  const status=musicState(),signature=String(muted)+':'+String(ctx?.state||'idle')+':'+status+':'+activeTrack+':'+(currentSong?.id||'');
  if(signature===publishedState)return;
  publishedState=signature;if(doc?.documentElement){doc.documentElement.dataset.audioContext=ctx?.state||'idle';doc.documentElement.dataset.audioMusic=status;doc.documentElement.dataset.audioScene=activeTrack;doc.documentElement.dataset.audioTrack=currentSong?.id||'';}updateButton();doc?.dispatchEvent(new Event('dumi-audio-state'));
 }
 function toggle(event){muted=!muted;if(muted){clearPreview();bootPending=false;stopVictory()}try{root.localStorage.setItem(key,muted?'1':'0')}catch{}if(ctx){master.gain.cancelScheduledValues(ctx.currentTime);master.gain.setTargetAtTime(muted?0:.65,ctx.currentTime,.025);next=ctx.currentTime+.04}if(!muted)unlock(event);updateButton();publishState()}
if(doc){
  const onGesture=e=>{
   // The explicit sound control owns its click so a retry never toggles it off.
   if(e.target?.closest?.('#soundMute,#settingsMute'))return;
   unlock(e);
  };
  for(const e of ['pointerdown','pointerup','touchend','click','keydown'])doc.addEventListener(e,onGesture,{capture:true,passive:true});
  const sleep=()=>{if(ctx?.state==='running')try{ctx.suspend().catch(()=>{})}catch{}};
  const wake=()=>{if(!doc.hidden){resumePending=false;unlock();publishState()}};
  doc.addEventListener('visibilitychange',()=>{if(doc.hidden)sleep();else wake()});
  root.addEventListener('pagehide',sleep);root.addEventListener('pageshow',wake);
  doc.getElementById('audioToggle')?.addEventListener('click',openSettings);
  doc.getElementById('soundMute')?.addEventListener('click',e=>{if(!muted&&(ctx?.state!=='running'))unlock(e);else toggle(e)});
  bindSettings();updateButton();
 }
 // Desktop may allow autoplay. Mobile should wait until a genuine user action.
 if(!touchAudio&&bootPending&&!doc?.hidden)unlock();
 root.DumiAudio={play,combat,setMode,setMap,setPhase,setBoss,setChallenge,setEncounter,unlock,toggle,openSettings,muted:()=>muted,scene:()=>desired(),contextState:()=>ctx?.state||'idle',musicState};
 publishState();
})(window);

