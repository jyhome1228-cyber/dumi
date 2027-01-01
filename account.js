/* Firebase authentication and account-scoped game saves. The config is a public web app config, not an admin credential. */
(function(root){
'use strict';
const KEYS=['dumi-adventure-records-v1','dumi-drops-best','dumi-clear-best'];
const memory=new Map(),guestRecovery='dumi-guest-tab-backup-v1';
let persistent=null,guestStorage='local';
try{persistent=root.localStorage}catch{}
function readLocal(k){try{return persistent?.getItem(k)??null}catch{return null}}
function recoverGuest(){
 // Use a tab backup only if the underlying save hasn't changed in another tab.
 try{
  const raw=root.sessionStorage.getItem(guestRecovery);
  if(!raw)return;
  const copy=JSON.parse(raw);
  if(copy.base!==readLocal(KEYS[0])||typeof copy.value!=='string'||JSON.parse(copy.value)?.version!==1)return;
  memory.set(KEYS[0],copy.value);guestStorage='tab'
 }catch{}
}
recoverGuest();
const storage={
 getItem(k){return memory.has(k)?memory.get(k):readLocal(k)},
 setItem(k,v){
  v=String(v);
  try{
   if(persistent){
    persistent.setItem(k,v);
    memory.delete(k);
    if(k===KEYS[0]&&guestStorage!=='local'){
     guestStorage='local';
     try{root.sessionStorage.removeItem(guestRecovery)}catch{}
    }
    return
   }
  }catch{}
  memory.set(k,v);
  if(k!==KEYS[0])return;
  guestStorage='memory';
  try{
   root.sessionStorage.setItem(guestRecovery,JSON.stringify({base:readLocal(k),value:v}));
   guestStorage='tab'
  }catch{}
 }
};
const sdk='https://www.gstatic.com/firebasejs/13.5.1/';
const config={apiKey:'AIzaSyBWh3gGr9uKs-ZW_BCHU0GPCYVLcCRIJh8',authDomain:'dumi-bddeb.firebaseapp.com',projectId:'dumi-bddeb',storageBucket:'dumi-bddeb.firebasestorage.app',messagingSenderId:'576110702205',appId:'1:576110702205:web:f2c6a3bd6a4a57527a4b14'};
let auth,db,A,F,game,current=null,data={},revision=0,dirty=false,saveTimer,writing=null,blocked=false,working=false,initializing=null,signup=false,booting=true,recovery=false,rankSignature="",guestActive=false,exitAfterSignup=false;
const $=id=>document.getElementById(id);
const clean=v=>Object.fromEntries(KEYS.filter(k=>typeof v?.[k]==='string'&&v[k].length<=150000).map(k=>[k,v[k]]));
const TRIAL_KEY='dumi-guest-trial-v1';
function isSignedIn(){return !!current&&auth?.currentUser?.uid===current.uid}
// Dungeon QA access only. The allowlist uses an email digest, never saved progress or a URL flag.
const dungeonTesterHash='37e4995fd72fb2cd90b5556da590d1dd6520b68661b0ed9dcc09d011b84f7ef7';
let dungeonTesterUid=null,dungeonTesterEmail=null;
const normalizedEmail=user=>String(user?.email||'').trim().toLowerCase();
async function isDungeonTester(user){
 try{
  const email=normalizedEmail(user);
  if(!user?.uid||!email||!root.crypto?.subtle)return false;
  const bytes=await root.crypto.subtle.digest('SHA-256',new TextEncoder().encode(email));
  return Array.from(new Uint8Array(bytes),b=>b.toString(16).padStart(2,'0')).join('')===dungeonTesterHash;
 }catch{return false}
}
function restoreSkillTrial10(save,allowed){
 if(!allowed)return false;
 const key=KEYS[0];
 try{
  const r=JSON.parse(save[key]);
  if(r.skillTrialStatsResetDec26||!(r.skillTrial20Dec26||r.skillTrial40Dec26||r.skillTrial60Dec26))return false;
  const {level,total}=root.DumiRecords.journey(r),step=root.DumiRecords.stepXP;
  if(level<10)return false;
  if(!r.skillTrialRestored10Dec26){
  r.journeyXP=9*step+total%step;
  r.skillTrialRestored10Dec26=true;
  delete r.careerArtSeen;
  delete r.careerNoticeSeen;
  }
  r.levelStats={};
  r.skillTrialStatsResetDec26=true;
  const raw=JSON.stringify(r);
  if(raw.length>150000||root.DumiRecords.journey(r).level!==(JSON.parse(save[key]).skillTrialRestored10Dec26?level:10))return false;
  save[key]=raw;return true;
 }catch{return false}
}
function developerDungeonAccess(){
 return isSignedIn()&&current.uid===dungeonTesterUid&&normalizedEmail(current)===dungeonTesterEmail&&normalizedEmail(auth.currentUser)===dungeonTesterEmail;
}
// Compatibility with existing adventure callers: guests are never limited to one run.
function guestTrialUsed(){return false}
function beginGuestTrial(){if(current)return true;guestActive=true;storage.setItem(TRIAL_KEY,'1');if(!storage.getItem(guestEventKey))trackGuest().catch(()=>{});return true}
function guestTrialCard(){return ''}
function guestEntry(){if(working||booting||current||!$('accountDialog').open)return;exitAfterSignup=false;beginGuestTrial();close();header()}
function guestExit(){
 if(working||booting||current||!guestActive)return;
 if(!game?.canSwitch()){root.DumiDecision?.notice('모험을 마친 후 게임을 종료할 수 있어요.');return}
 if($('guestExitDialog'))return;
 const account=$('accountDialog');if(account.open)account.close();
 const d=document.createElement('dialog');d.id='guestExitDialog';d.setAttribute('aria-labelledby','guestExitTitle');
 d.innerHTML='<img src="assets/dumi/forest0.webp?v=leaf107" alt="" width="74" height="74"><h2 id="guestExitTitle">지금까지의 모험을<br>저장할까요?</h2><p>회원가입하면 레벨, BP, 수집한 몬스터와 모험 기록을 계정에 저장해 다른 기기에서도 이어갈 수 있어요.</p><p id="guestExitProgress" hidden></p><div class="guest-exit-actions"><button type="button" data-action="save">회원가입하고 저장하기</button><button type="button" data-action="play">계속 모험하기</button><button type="button" data-action="leave">계정에 저장하지 않고 나가기</button></div><small>가입하지 않아도 이 브라우저의 임시 기록은 유지됩니다.</small>';
 if(guestStorage!=='local')d.querySelector('small').textContent=guestStorage==='tab'?'이 탭을 닫으면 임시 기록이 사라져요. 계정에 저장해 주세요.':'브라우저 저장 공간이 부족해요. 새로고침하거나 나가기 전에 계정에 저장해 주세요.';
 const summary=progressSummary(guest());if(summary){const p=d.querySelector('#guestExitProgress');p.textContent=summary;p.hidden=false}
 function finish(action){d.close();d.remove();if(action==='save'){exitAfterSignup=true;openGuestGate(true)}else if(action==='leave'){guestActive=false;exitAfterSignup=false;showEntrance();header()}}
 d.addEventListener('click',e=>{const action=e.target.closest('button')?.dataset.action;if(action)finish(action)});
 d.addEventListener('cancel',e=>{e.preventDefault();finish('play')});d.addEventListener('keydown',e=>e.stopPropagation());document.body.append(d);d.showModal();d.querySelector('[data-action="play"]').focus({preventScroll:true});
}
root.addEventListener('beforeunload',e=>{if(guestActive&&!current&&guest()[KEYS[0]]){e.preventDefault();e.returnValue=true}});
const guest=()=>Object.fromEntries(KEYS.map(k=>[k,storage.getItem(k)]).filter(([,v])=>v!==null));
const cacheKey=uid=>'dumi-account-cache-v1:'+uid;
function cached(uid){try{return JSON.parse(storage.getItem(cacheKey(uid))||'null')}catch{return null}}
function cache(){if(current)try{storage.setItem(cacheKey(current.uid),JSON.stringify({data,revision,dirty}))}catch{}}
const isEmail=v=>/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)&&!v.endsWith('@id.dumi-bddeb.invalid');
const isLegacy=user=>user?.email?.endsWith('@id.dumi-bddeb.invalid');
function nick(user){const n=user?.displayName||(isLegacy(user)?user.email.split('@')[0]:'');return /^[a-zA-Z0-9_]{3,20}$/.test(n)?n:'모험가'}
function header(){if($('accountResolve'))$('accountResolve').hidden=!current||!blocked;const b=$('accountOpen');if(!b)return;b.textContent=current?(blocked?'저장 확인':nick(current)):guestActive?'게스트':'로그인';b.classList.toggle('save-warning',!!current&&blocked);if($('guestExitOpen'))$('guestExitOpen').hidden=!!current||!guestActive;b.title=current?(blocked?'저장 확인 필요':dirty?'저장 중':'내 계정'):'듀미 계정';const status=$('accountStatus'),state=current?(blocked?'error':dirty?'saving':'saved'):'none',label=current?(blocked?'저장 확인 필요':dirty?'저장 중…':'저장 완료'):'';status.dataset.state=state;status.title=label;if(status.textContent!==label)status.textContent=label;document.dispatchEvent(new Event('dumi-auth-state'))}
function notice(s){$('accountMessage').textContent=s}
function setWorking(v){working=v;$('accountSubmit').disabled=v;$('accountClose').disabled=v;$('accountSignout').disabled=v;$('accountToggle').disabled=v;$('accountRecoverSubmit').disabled=v;$('accountLinkEmail').disabled=v;$('accountGuest').disabled=v;if($('accountGuestExit'))$('accountGuestExit').disabled=v;header()}
function idEmail(id){return id.trim().toLowerCase()+'@id.dumi-bddeb.invalid'}
function displayError(e){
 if(e?.message==='keep-local')return '이 기기의 기록을 그대로 뒀어요. 다시 연결하면 최신 기록을 선택할 수 있어요.';
 if(e?.message==='backup-failed')return '기기 기록을 백업할 공간이 부족해요. 저장 공간을 확인해 주세요.';
 if(e?.message==='server-missing')return '서버 기록을 확인할 수 없어 이 기기의 기록을 그대로 뒀어요.';
 const c=e?.code||'';if(c.includes('operation-not-allowed'))return 'Firebase에서 이메일/비밀번호 로그인을 활성화해 주세요.';if(c.includes('email-already-in-use'))return '이미 사용 중인 아이디입니다.';if(c.includes('invalid-credential')||c.includes('wrong-password')||c.includes('user-not-found'))return '아이디 또는 비밀번호를 확인해 주세요.';if(c.includes('weak-password'))return '비밀번호를 8자 이상으로 입력해 주세요.';if(c.includes('permission-denied'))return '데이터 저장 권한을 확인해 주세요. Firestore 규칙 게시가 필요합니다.';if(c.includes('network')||c.includes('unavailable'))return '인터넷 연결을 확인해 주세요.';return e?.message==='save-conflict'?'다른 기기에 새 기록이 있어요. 계정에서 최신 기록을 확인해 주세요.':'계정 연결에 실패했습니다. 잠시 후 다시 시도해 주세요.'}
async function checkAdmin(user=current){
 const link=$('accountAdmin');
 if(!link)return;
 link.hidden=true;
 if(!user||auth?.currentUser?.uid!==user.uid)return;
 try{
  const token=await user.getIdTokenResult();
  const allowed=token.claims.admin===true||(await F.getDocFromServer(F.doc(db,'admins',user.uid))).exists();
  if(current?.uid===user.uid&&auth?.currentUser?.uid===user.uid)link.hidden=!allowed;
 }catch{}
}
function showEntrance(){
 if(current||!game?.canSwitch())return
 const d=$('accountDialog')
 window.__dumiTownEntered=false;signup=false;recovery=false;exitAfterSignup=false;d.classList.add('forest-entry');render()
 const returning=!!storage.getItem(TRIAL_KEY)&&!!storage.getItem(KEYS[0])
 const intro=$('letterStart'),login=$('entryLogin'),help=d.querySelector('.entry-guest-help')
 if(intro&&login){
  const original=help.textContent
  function resetStart(){
   d.classList.remove('letter-start')
   intro.hidden=login.hidden=true
   help.textContent=original
   d.removeEventListener('close',resetStart)
  }
  d.classList.add('letter-start')
  intro.hidden=login.hidden=false
  $('accountTitle').textContent=returning?'다시 만난 숲':'모험의 시작'
  $('accountGuest').textContent=returning?'게스트로 이어하기':'게스트로 시작하기'
  help.textContent=guestStorage==='local'?'게스트 기록은 이 브라우저에만 저장돼요.':guestStorage==='tab'?'이 탭을 닫으면 기록이 사라져요.':'현재 기록을 저장할 수 없어요.'
  login.onclick=()=>{
   resetStart();render();d.scrollTop=0
   $('accountId').focus({preventScroll:true})
  }
  d.addEventListener('close',resetStart,{once:true})
 }
 if(!d.open)d.showModal()
 d.scrollTop=0
}
function render(){const logged=!!current;
 const entry=$('accountDialog').classList.contains('forest-entry'),preserving=signup&&(exitAfterSignup||(guestActive&&$('accountMigrate').checked))
$('accountDialog').classList.toggle('account-signed-in',logged);const hint=$('accountTrialNotice');if(hint){hint.hidden=logged||recovery||!signup;hint.textContent=preserving?'현재 모험 기록을 새 계정에 함께 저장해요.':'회원가입하면 다른 기기에서도 모험을 이어갈 수 있어요.'}$('accountGuest').textContent=guestActive?'게스트로 계속하기':'게스트로 입장하기';$('accountGuestExit').hidden=logged||entry||!guestActive||signup||recovery;$('accountMigrate').disabled=exitAfterSignup;if(exitAfterSignup)$('accountMigrate').checked=true;$('accountForm').hidden=logged||recovery;$('accountRecovery').hidden=logged||!recovery;$('accountProfile').hidden=!logged;$('accountTitle').textContent=logged?'나의 듀미 계정':recovery?'계정 찾기':signup?(preserving?'모험 기록 저장':'회원가입'):entry?'로그인':'듀미 로그인';$('accountConfirmRow').hidden=!signup;$('accountEmailRow').hidden=!signup;$('accountEmail').required=signup;$('accountIdLabel').textContent=signup?'모험가 이름':'이메일 또는 기존 아이디';$('accountId').placeholder=signup?'영문·숫자·밑줄 3~20자':'가입 이메일 또는 기존 아이디';$('accountId').maxLength=signup?20:150;$('accountMigrateRow').hidden=!signup;$('accountConfirm').required=signup;$('accountPassword').autocomplete=signup?'new-password':'current-password';$('accountSubmit').textContent=signup?(preserving?'회원가입하고 저장하기':'회원가입'):'로그인';$('accountToggle').textContent=signup?'이미 계정이 있어요 · 로그인':'처음이에요 · 회원가입';if(logged){$('accountName').textContent=nick(current);$('accountLoginId').textContent=isLegacy(current)?'기존 아이디로 로그인 중':current.email;$('legacyEmailLink').hidden=!isLegacy(current);}checkAdmin();header()}
function open(){exitAfterSignup=false;if(!game?.canSwitch()){DumiDecision.notice('모험을 마친 후 계정을 변경할 수 있어요.');return}signup=false;recovery=false;notice(current&&blocked?displayError(Error('save-conflict')):'');render();if(!$('accountDialog').open)$('accountDialog').showModal()}
function openGuestGate(create=false){if(current||!game?.canSwitch())return;signup=!!create;recovery=false;notice('');if(create)$('accountMigrate').checked=true;render();if(!$('accountDialog').open)$('accountDialog').showModal()}
function close(){if(!working&&!booting)$('accountDialog').close()}
function int(v,max=100000000){return Math.max(0,Math.min(max,Math.floor(Number(v)||0)))}
function rankData(snapshot){let r;try{r=JSON.parse(snapshot[KEYS[0]]||'{}')}catch{r={}}if(!r||typeof r!=='object')r={};const a=int(r.hiddenChallenges?.abyss?.best,1000),j=int(r.hiddenChallenges?.journey?.best);return {name:nick(current),level:int(r.highest,1000),kills:int(r.bestKills),time:int(r.bestTime),clears:int(r.clears),collection:int(Object.keys(r.owned||{}).filter(k=>!k.startsWith('hidden-')).length,40),runs:int(r.totalRuns),...(a?{hiddenAbyss:a}:{}),...(j?{hiddenJourney:j}:{}),...Object.fromEntries(['machine','giant','liquid'].filter(k=>r.hiddenChallenges?.[k]?.best>0).map(k=>['hidden'+k[0].toUpperCase()+k.slice(1),int(r.hiddenChallenges[k].best,({machine:100000000,giant:1000,liquid:800})[k])]))}}
async function publishRank(snapshot=data){if(!current||auth?.currentUser?.uid!==current.uid||!F?.setDoc)return;const uid=current.uid,row=rankData(snapshot);if(!row.runs&&!row.hiddenAbyss&&!row.hiddenJourney&&!row.hiddenMachine&&!row.hiddenGiant&&!row.hiddenLiquid)return;const sig=JSON.stringify(row);if(sig===rankSignature)return;try{await F.setDoc(F.doc(db,'leaderboard',uid),row)}catch(e){if(!String(e?.code).includes('permission-denied'))throw e;const {hiddenMachine,hiddenGiant,hiddenLiquid,...previous}=row;try{await F.setDoc(F.doc(db,'leaderboard',uid),previous,{merge:true})}catch{const {hiddenAbyss,hiddenJourney,...legacy}=previous;if(legacy.runs)await F.setDoc(F.doc(db,'leaderboard',uid),legacy,{merge:true})}throw e}if(current?.uid===uid)rankSignature=sig}
async function rankings(metric='kills'){if(!current)return {guest:true};if(!['kills','time','clears','collection','level','hiddenAbyss','hiddenJourney','hiddenMachine','hiddenGiant','hiddenLiquid'].includes(metric))metric='kills';try{let publishError=false;await publishRank().catch(()=>{publishError=true});const q=F.query(F.collection(db,'leaderboard'),F.orderBy(metric,'desc'),F.limit(50));let result=await F.getDocs(q);return {publishError,rows:result.docs.map(doc=>{const a=doc.data();return {name:String(a.name||'모험가').slice(0,20),value:int(a[metric]),me:doc.id===current.uid}})}}catch(e){return {error:displayError(e)}}}
let retryDelay=0;
function saveSoon(delay=850){
 clearTimeout(saveTimer);
 saveTimer=setTimeout(()=>flush().catch(()=>{}),delay)
}
function flagConflict(){
 blocked=true;clearTimeout(saveTimer);header();
 notice(displayError(Error('save-conflict')))
}
function currentSave(raw){
 const snapshot=clean(raw);
 // Never turn an unreadable existing record into a new level-one character.
 try{if(JSON.parse(snapshot[KEYS[0]])?.version!==1)throw Error()}
 catch{throw Error('server-missing')}
 return snapshot
}
async function flush(){
 clearTimeout(saveTimer);
 // A timer and a reward claim can both be waiting on the same pending write.
 while(writing)await writing;
 if(!current||!dirty)return;
 if(blocked)throw Error('save-conflict');
 const user=current;
 if(auth?.currentUser?.uid!==user.uid){blocked=true;cache();header();throw Error('not-signed-in')}
 const snapshot={...data},base=revision;
 writing=F.runTransaction(db,async tx=>{
  const ref=F.doc(db,'users',user.uid),old=await tx.get(ref);
  const n=old.exists()?Number(old.data().revision)||0:0;
  if(n!==base)throw Error('save-conflict');
  tx.set(ref,{save:snapshot,revision:base+1,updatedAt:F.serverTimestamp()});
  return base+1
 }).then(n=>{
  if(current!==user)return;
  revision=n;retryDelay=0;
  dirty=JSON.stringify(data)!==JSON.stringify(snapshot);
  cache();header();
  if(dirty)saveSoon();
  publishRank(snapshot).catch(()=>{})
 }).catch(e=>{
  if(current===user){
   blocked=e?.message==='save-conflict'||/permission-denied|unauthenticated/.test(String(e?.code||''));
   cache();header();notice(displayError(e));
   if(!blocked&&dirty&&/unavailable|network|deadline-exceeded|aborted/.test(String(e?.code||''))){
    retryDelay=Math.min(30000,retryDelay?retryDelay*2:1500);
    saveSoon(retryDelay)
   }
  }
  throw e
 }).finally(()=>{writing=null});
 await writing
}
// Best-effort registration index. Failure never blocks account login or game saves.
async function writeAccountStats(user){
 if(!user||auth?.currentUser?.uid!==user.uid)return;
 const created=Date.parse(user.metadata?.creationTime||'');
 if(!Number.isFinite(created))return;
 const ref=F.doc(db,'accountStats',user.uid);
 await F.runTransaction(db,async tx=>{
  const old=await tx.get(ref);
  const next={name:nick(user),registeredAt:old.exists()?old.data().registeredAt:F.Timestamp.fromMillis(created),lastLoginAt:F.serverTimestamp()};
  tx.set(ref,next);
 });
}
const guestEventKey='dumi-guest-event-v1';
let guestEventWrite=null;
async function trackGuest(convert=false){
 if(!F||!db||!storage.getItem(TRIAL_KEY))return;
 let id=storage.getItem(guestEventKey);if(!id){if(convert)return;id=F.doc(F.collection(db,'guestTrials')).id;storage.setItem(guestEventKey,id)}
 const ref=F.doc(db,'guestTrials',id);
 if(!convert){guestEventWrite=F.setDoc(ref,{startedAt:F.serverTimestamp(),convertedAt:null});try{await guestEventWrite}finally{guestEventWrite=null}return}
 if(guestEventWrite)await guestEventWrite.catch(()=>{});
 await F.updateDoc(ref,{convertedAt:F.serverTimestamp()});
}
function progressSummary(save){
 try{
  const r=JSON.parse(save?.[KEYS[0]]);
  if(r?.version!==1)return '';
  const level=root.DumiRecords.journey(r).level;
  const completed=new Set(Object.keys(r.demoveTimes||{}).filter(k=>r.demoveTimes[k]>0).map(k=>k.split('-').slice(0,2).join('-'))).size;
  return 'Lv.'+level+' · '+(Number(r.bp)||0).toLocaleString('ko-KR')+' BP · '+(completed?completed+'개 맵 완료':root.DumiRecords.clearedCount(r)+'개 지역 완료')
 }catch{return ''}
}
async function chooseCloud(user,old,remote,ref){
 for(;;){
  const cloud=remote.data(),save=currentSave(cloud?.save);
  if(!(cloud.revision>old.revision))throw Error('server-missing');
  const stamp=cloud.updatedAt?.toDate?.();
  const yes=await root.DumiDecision.ask({
   subject:'계정 기록 선택',title:'다른 기기의 최신 기록으로 이어갈까요?',
   lines:[['이 기기',progressSummary(old.data)||'미동기화 기록'],['최신 기록',progressSummary(save)],
    ...(stamp?[['서버 저장',stamp.toLocaleString('ko-KR',{dateStyle:'short',timeStyle:'short'})]]:[])],
   note:'최신 기록을 사용하면 이 기기의 미저장 진행도는 합쳐지지 않아요. 기존 기록은 이 브라우저에 백업해요. 취소하면 두 기록 모두 그대로 유지돼요.',
   action:'최신 기록 사용'
  });
  if(!yes)throw Error('keep-local');
  if(auth.currentUser?.uid!==user.uid||!game.canSwitch())throw Error('game-running');
  remote=await F.getDocFromServer(ref);
  if(remote.data()?.revision===cloud.revision&&remote.data()?.save?.[KEYS[0]]===save[KEYS[0]]){
   if(JSON.stringify(cached(user.uid))!==JSON.stringify(old))throw Error('save-conflict');
   const key=cacheKey(user.uid)+':backup:'+old.revision+':'+Date.now(),raw=JSON.stringify(old);
   try{persistent.setItem(key,raw);if(persistent.getItem(key)!==raw)throw Error()}catch{throw Error('backup-failed')}
   return remote
  }
 }
}
async function loadUser(user,copyGuest=false,welcome=false){
 const ref=F.doc(db,'users',user.uid),old=cached(user.uid);
 let pending=!!old?.dirty;
 let remote=await F.getDocFromServer(ref);
 const remoteRevision=Number(remote.data()?.revision)||0;
 if(old?.revision>remoteRevision)throw Error('server-missing');
 if(pending&&old.revision!==remoteRevision){
  remote=await chooseCloud(user,old,remote,ref);
  pending=false
 }
 if(auth.currentUser?.uid!==user.uid)throw Error('not-signed-in');
 const base=Number(remote.data()?.revision)||0;
 const remoteSave=remote.data()?.save;
 const emptyAccount=remote.exists()&&remoteSave&&typeof remoteSave==='object'&&!Array.isArray(remoteSave)&&Object.keys(remoteSave).length===0;
 const cloud=remote.exists()&&!emptyAccount?currentSave(remoteSave):null;
 let next=pending?currentSave(old.data):cloud??(copyGuest?guest():{});
 if(!cloud&&!pending&&(!welcome||remote.exists())){
  // A newly authenticated account with no game document needs a valid initial save.
  if(old?.data?.[KEYS[0]])throw Error('server-missing');
  next[KEYS[0]]=JSON.stringify(root.DumiRecords.read({getItem:()=>null}))
 }
 if(welcome&&!remote.exists()){const k=KEYS[0],r=root.DumiRecords.read({getItem:key=>next[key]??null});if(copyGuest){r.onlineSeconds=0;r.onlineClaims=0;r.onlineClaimDate="";r.onlineDay=root.DumiRecords.dailyKey()}root.DumiProgress.welcome(r);if(root.DumiRecords.journey(r).level===1&&r.firstForestQuest==null)r.firstForestQuest="chapter1";next[k]=JSON.stringify(r)}
 const developerAccess=await isDungeonTester(user);
 if(auth?.currentUser?.uid!==user.uid)throw Error('not-signed-in');
 if(!game?.canSwitch())throw Error('game-running');
 if(JSON.stringify(cached(user.uid))!==JSON.stringify(old))throw Error('save-conflict');
 clearTimeout(saveTimer);retryDelay=0;
 dungeonTesterUid=developerAccess?user.uid:null;dungeonTesterEmail=developerAccess?normalizedEmail(user):null;
 current=user;rankSignature="";data=next;revision=base;dirty=restoreSkillTrial10(next,developerAccess&&remote.exists())||!remote.exists()||emptyAccount||pending;blocked=false;cache();game.refresh();header();if(dirty)await flush();else publishRank().catch(()=>{});writeAccountStats(user).catch(()=>{})
}
function guestScope(){clearTimeout(saveTimer);retryDelay=0;if($('accountAdmin'))$('accountAdmin').hidden=true;current=null;dungeonTesterUid=null;dungeonTesterEmail=null;rankSignature="";data={};revision=0;dirty=false;blocked=false;game?.refresh();header()}
async function initialize(){
 if(initializing)return initializing;
 initializing=(async()=>{const [app,authSdk,fireSdk]=await Promise.all([import(sdk+'firebase-app.js'),import(sdk+'firebase-auth.js'),import(sdk+'firebase-firestore.js')]);A=authSdk;F=fireSdk;const instance=app.initializeApp(config);auth=A.getAuth(instance);auth.languageCode='ko';db=F.getFirestore(instance);await A.setPersistence(auth,A.browserLocalPersistence);
 await new Promise(resolve=>{let first=true;A.onAuthStateChanged(auth,async user=>{if(!first){if(working)return;if(user?.uid!==current?.uid){if(!game.canSwitch()){blocked=true;cache();header();return}try{if(user){await loadUser(user);if($('accountDialog').classList.contains('forest-entry'))$('accountDialog').close()}else{guestScope();showEntrance()}}catch(e){if(current)guestScope();notice(displayError(e))}}return}first=false;
 // A late SDK callback must not replace a guest who already entered after the boot timeout.
 if(guestActive&&!current&&!working){resolve();return}
 const wasWorking=working;try{if(user){setWorking(true);await loadUser(user);if($('accountDialog').classList.contains('forest-entry'))$('accountDialog').close()}}catch(e){if(current){guestScope()}await A.signOut(auth).catch(()=>{});if(game.canSwitch()){showEntrance();notice(displayError(e))}}finally{setWorking(wasWorking);resolve()}})});return true})().catch(e=>{initializing=null;notice('Firebase 연결을 확인해 주세요.');throw e});
 return initializing
}
function signupFeedback(done=false){
 let d=$('signupFeedback');if(done){d?.close();return}
 if(!d){d=document.createElement('dialog');d.id='signupFeedback';d.setAttribute('aria-labelledby','signupFeedbackTitle');d.addEventListener('cancel',e=>e.preventDefault());document.body.append(d)}
 d.dataset.busy='true';d.innerHTML='<div class="signup-feedback-inner"><div class="signup-symbol"><i></i></div><h2 id="signupFeedbackTitle">회원가입 중이에요…</h2><p>계정을 준비하고 있어요. 잠시만 기다려 주세요.</p></div>';if(!d.open)d.showModal()
}
async function submit(e){e.preventDefault();if(working||!game?.canSwitch())return;const id=$('accountId').value.trim().toLowerCase(),email=$('accountEmail').value.trim().toLowerCase(),password=$('accountPassword').value;const legacy=/^[a-z0-9_]{3,20}$/.test(id);if(signup?(!legacy||!isEmail(email)):(!legacy&&!isEmail(id))){notice(signup?'모험가 이름과 실제 이메일을 확인해 주세요.':'이메일 또는 기존 아이디를 확인해 주세요.');return}if(password.length<8){notice('비밀번호는 8자 이상 입력해 주세요.');return}if(signup&&password!==$('accountConfirm').value){notice('비밀번호가 일치하지 않습니다.');return}
 const creating=signup,ending=signup&&exitAfterSignup,converting=signup&&guestActive&&$('accountMigrate').checked;setWorking(true);notice(creating?'':'계정에 연결하는 중…');if(creating)signupFeedback();try{await initialize();const copy=signup&&$('accountMigrate').checked;const result=signup?await A.createUserWithEmailAndPassword(auth,email,password):await A.signInWithEmailAndPassword(auth,isEmail(id)?id:idEmail(id),password);if(signup){await A.updateProfile(result.user,{displayName:id});A.sendEmailVerification(result.user).catch(()=>{})}await loadUser(result.user,copy,creating);if(creating)trackGuest(true).catch(()=>{});guestActive=false;exitAfterSignup=false;$('accountForm').reset();notice('');render();$('accountDialog').close();if(ending){if($('signupFeedback')?.open)$('signupFeedback').close();try{await A.signOut(auth);guestScope();showEntrance();notice('모험 기록을 계정에 저장했어요. 다음에 로그인하면 이어서 모험할 수 있어요.')}catch(err){notice(displayError(err));render();if(!$('accountDialog').open)$('accountDialog').showModal()}}else if(converting){if($('signupFeedback')?.open)$('signupFeedback').close();root.DumiDecision?.notice('회원가입 완료! 모험 기록을 계정에 저장했어요.')}else if(creating)signupFeedback(true)}catch(err){if(creating&&$('signupFeedback')?.open)$('signupFeedback').close();if(current){guestScope()}if(auth?.currentUser)await A.signOut(auth).catch(()=>{});notice(displayError(err));render()}finally{setWorking(false)}
}
async function recover(e){e.preventDefault();const email=$('accountRecoverEmail').value.trim().toLowerCase();if(!isEmail(email)){notice('가입 시 사용한 실제 이메일을 입력해 주세요.');return}setWorking(true);try{await initialize();try{await A.sendPasswordResetEmail(auth,email)}catch(err){if(!/user-not-found|invalid-credential/.test(String(err.code)))throw err}notice('등록된 이메일이라면 비밀번호 재설정 메일이 발송됩니다. 메일함과 스팸함을 확인해 주세요.')}catch(err){notice(displayError(err))}finally{setWorking(false)}}
async function linkEmail(){if(!current||!isLegacy(current))return;const email=$('accountLinkAddress').value.trim().toLowerCase();if(!isEmail(email)){notice('사용 가능한 실제 이메일 주소를 입력해 주세요.');return}setWorking(true);try{if(!current.displayName)await A.updateProfile(current,{displayName:nick(current)});await A.verifyBeforeUpdateEmail(current,email);notice('인증 메일을 확인하세요. 인증이 끝나면 기존 기록은 유지되고 새 이메일로 로그인합니다.')}catch(e){notice(String(e.code).includes('requires-recent-login')?'다시 로그인한 후 이메일을 등록해 주세요.':displayError(e))}finally{setWorking(false)}}
async function reconnect(){
 if(working||!isSignedIn()||!blocked||!game.canSwitch())return;
 setWorking(true);
 try{await loadUser(current);notice('계정 기록을 불러왔어요.');render()}
 catch(e){notice(displayError(e))}finally{setWorking(false)}
}
async function logout(){if(working||!game?.canSwitch())return;setWorking(true);try{try{await flush()}catch(e){if(!await DumiDecision.ask({action:'로그아웃',subject:'계정 관리',note:'아직 서버에 저장되지 않은 기록이 이 브라우저에 있습니다.'})){notice(displayError(e));return}}await A.signOut(auth);guestScope();$('accountForm').reset();notice('');showEntrance()}catch(e){notice(displayError(e))}finally{setWorking(false)}}
root.addEventListener?.('online',()=>{if(current&&dirty&&!blocked)saveSoon()});
let dailyClaimBusy=false;
async function claimDailyReward(kind="daily"){
 if(dailyClaimBusy||booting||working)return {ok:false,reason:'busy'};
 dailyClaimBusy=true;
 const owner=current;
 try{
  const R=root.DumiRecords, key=KEYS[0], duel=kind==='duel-entry', challenge=kind.startsWith('challenge:')?kind.slice(10):null, progress=kind.startsWith('progress:')?kind.slice(9):null, claimReward=duel?R.reserveDuelRaid:progress?r=>root.DumiProgress.claim(r,progress):challenge?r=>root.DumiChallenge.enter(r,challenge):kind==="online"?R.claimOnline:R.claimDaily, available=duel?r=>R.duelRaidStatus(r).available:progress?r=>root.DumiProgress.available(r,progress):challenge?r=>root.DumiChallenge.quota(r,challenge).left>0:kind==="online"?R.onlineAvailable:R.dailyAvailable;
  if(!isSignedIn()){
   if((!challenge&&!duel)||current)return {ok:false,reason:'login'};
   const claim=()=>{const r=R.read(storage);const entry=claimReward(r);if(!entry)return {ok:false,reason:'claimed',record:r};if(!R.save(storage,r))throw Error('local-save');return {ok:true,record:r,entry}};
   return await (root.navigator?.locks?root.navigator.locks.request('dumi-daily-gift',claim):claim());
  }
  if(blocked)throw Error('save-conflict');
  const user=current;await flush();if(current?.uid!==user.uid||auth?.currentUser?.uid!==user.uid)throw Error('not-signed-in');
  const base=revision,original=data[key];
  const result=await F.runTransaction(db,async tx=>{
   const ref=F.doc(db,'users',user.uid),snap=await tx.get(ref),remote=snap.exists()?snap.data():{},n=Number(remote.revision)||0;
   // Check the version even when a different device has already claimed the gift.
   if(n!==base)throw Error('save-conflict');
   const copy=currentSave(remote.save),r=R.read({getItem:k=>copy[k]??null});
   if(!available(r))return {ok:false,reason:'claimed',record:r,snapshot:copy,revision:n};
   const entry=claimReward(r);if(!entry)throw Error('already-claimed');
   copy[key]=JSON.stringify(r);tx.set(ref,{save:copy,revision:n+1,updatedAt:F.serverTimestamp()});
   return {ok:true,record:r,snapshot:copy,revision:n+1,entry};
  });
  if(current!==user||auth?.currentUser?.uid!==user.uid)throw Error('not-signed-in');
  if(revision!==base||data[key]!==original)throw Error('save-conflict');
  data=result.snapshot;revision=result.revision;dirty=false;cache();header();return result;
 }catch(e){
  if(e?.message==='save-conflict'){if(current===owner)flagConflict();return {ok:false,reason:'conflict'}}
  return {ok:false,reason:'save'}
 }finally{dailyClaimBusy=false}
}
root.DumiSave={isSignedIn,developerDungeonAccess,hasEntered:()=>!!current||guestActive,isRestoring:()=>booting||!!auth?.currentUser&&!current&&!guestActive,guestTrialUsed,beginGuestTrial,guestTrialCard,openGuestGate,claimDailyReward,reserveDuelRaid:()=>claimDailyReward("duel-entry"),reserveChallenge:k=>claimDailyReward("challenge:"+k),claimOnlineReward:()=>claimDailyReward("online"),getItem(k){return current?(data[k]??null):storage.getItem(k)},setItem(k,v){if(!KEYS.includes(k)||!current){storage.setItem(k,v);return}if(data[k]===String(v))return;data[k]=String(v);dirty=true;cache();header();if(!blocked)saveSoon()},attach(hooks){game=hooks;$('accountOpen').onclick=open;$('accountGuest').onclick=guestEntry;$('guestExitOpen').onclick=guestExit;$('accountGuestExit').onclick=guestExit;$('accountRecoveryOpen').onclick=()=>{recovery=true;notice('');render()};$('accountRecoveryBack').onclick=()=>{recovery=false;signup=false;notice('');render()};$('accountRecovery').onsubmit=recover;$('accountLinkEmail').onclick=linkEmail;$('accountClose').onclick=close;$('accountToggle').onclick=()=>{signup=!signup;if(!signup)exitAfterSignup=false;if(signup&&guestActive)$('accountMigrate').checked=true;recovery=false;notice('');render()};$('accountForm').onsubmit=submit;$('accountMigrate').onchange=render;$('accountSignout').onclick=logout;$('accountResolve').onclick=reconnect;$('accountAdmin').onclick=async()=>{if(!current||working||!game?.canSwitch())return;setWorking(true);try{await flush();location.href='/admin.html'}catch(e){notice(displayError(e))}finally{setWorking(false)}};$('accountDialog').addEventListener('cancel',e=>{if(working||$('accountDialog').classList.contains('forest-entry'))e.preventDefault()});$('accountDialog').addEventListener('close',()=>{if(!$('accountDialog').open)$('accountDialog').classList.remove('forest-entry')});const minimum=new Promise(r=>setTimeout(r,1550));const connection=initialize().catch(()=>{});Promise.all([minimum,Promise.race([connection,new Promise(r=>setTimeout(r,4500))])]).then(()=>{booting=false;if(!current&&!root.DumiDecision?.active)showEntrance();const splash=$('bootSplash');if(splash)splash.hidden=true;document.dispatchEvent(new Event('dumi-auth-state'))});},isBusy(){return !!root.DumiRecords?.rewardPending()||booting||working||dailyClaimBusy||$('accountDialog')?.open||$('signupFeedback')?.open||$('guestExitDialog')?.open},rankings,openAccount:open};
})(window);

