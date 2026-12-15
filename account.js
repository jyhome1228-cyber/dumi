/* Firebase authentication and account-scoped game saves. The config is a public web app config, not an admin credential. */
(function(root){
'use strict';
const KEYS=['dumi-adventure-records-v1','dumi-drops-best','dumi-clear-best'];
const storage=root.localStorage;
const sdk='https://www.gstatic.com/firebasejs/13.5.1/';
const config={apiKey:'AIzaSyBWh3gGr9uKs-ZW_BCHU0GPCYVLcCRIJh8',authDomain:'dumi-bddeb.firebaseapp.com',projectId:'dumi-bddeb',storageBucket:'dumi-bddeb.firebasestorage.app',messagingSenderId:'576110702205',appId:'1:576110702205:web:f2c6a3bd6a4a57527a4b14'};
let auth,db,A,F,game,current=null,data={},revision=0,dirty=false,saveTimer,writing=null,blocked=false,working=false,initializing=null,signup=false;
const $=id=>document.getElementById(id);
const clean=v=>Object.fromEntries(KEYS.filter(k=>typeof v?.[k]==='string'&&v[k].length<=150000).map(k=>[k,v[k]]));
const guest=()=>Object.fromEntries(KEYS.map(k=>[k,storage.getItem(k)]).filter(([,v])=>v!==null));
const cacheKey=uid=>'dumi-account-cache-v1:'+uid;
function cached(uid){try{return JSON.parse(storage.getItem(cacheKey(uid))||'null')}catch{return null}}
function cache(){if(current)try{storage.setItem(cacheKey(current.uid),JSON.stringify({data,revision,dirty}))}catch{}}
function header(){const b=$('accountOpen');if(!b)return;b.textContent=current?current.email.split('@')[0]:'로그인';b.title=current?(blocked?'저장 확인 필요':dirty?'저장 중':'내 계정'):'듀미 계정';$('accountStatus').textContent=current?(blocked?'저장 확인 필요':dirty?'저장 중…':'저장 완료'):''}
function notice(s){$('accountMessage').textContent=s}
function setWorking(v){working=v;$('accountSubmit').disabled=v;$('accountClose').disabled=v;$('accountSignout').disabled=v;$('accountToggle').disabled=v;header()}
function idEmail(id){return id.trim().toLowerCase()+'@id.dumi-bddeb.invalid'}
function displayError(e){const c=e?.code||'';if(c.includes('operation-not-allowed'))return 'Firebase에서 이메일/비밀번호 로그인을 활성화해 주세요.';if(c.includes('email-already-in-use'))return '이미 사용 중인 아이디입니다.';if(c.includes('invalid-credential')||c.includes('wrong-password')||c.includes('user-not-found'))return '아이디 또는 비밀번호를 확인해 주세요.';if(c.includes('weak-password'))return '비밀번호를 8자 이상으로 입력해 주세요.';if(c.includes('permission-denied'))return '데이터 저장 권한을 확인해 주세요. Firestore 규칙 게시가 필요합니다.';if(c.includes('network')||c.includes('unavailable'))return '인터넷 연결을 확인해 주세요.';return e?.message==='save-conflict'?'다른 기기의 최신 기록과 충돌했어요. 기존 기록은 보존했습니다.':'계정 연결에 실패했습니다. 잠시 후 다시 시도해 주세요.'}
function render(){const logged=!!current;$('accountForm').hidden=logged;$('accountProfile').hidden=!logged;$('accountTitle').textContent=logged?'나의 듀미 계정':signup?'듀미 회원가입':'듀미 로그인';$('accountConfirmRow').hidden=!signup;$('accountMigrateRow').hidden=!signup;$('accountConfirm').required=signup;$('accountPassword').autocomplete=signup?'new-password':'current-password';$('accountSubmit').textContent=signup?'회원가입':'로그인';$('accountToggle').textContent=signup?'이미 계정이 있어요 · 로그인':'처음이에요 · 회원가입';if(logged)$('accountName').textContent=current.email.split('@')[0];header()}
function open(){if(!game?.canSwitch()){alert('모험을 마친 후 계정을 변경할 수 있어요.');return}signup=false;notice('');render();if(!$('accountDialog').open)$('accountDialog').showModal()}
function close(){if(!working)$('accountDialog').close()}
function saveSoon(){clearTimeout(saveTimer);saveTimer=setTimeout(()=>flush().catch(()=>{}),850)}
async function flush(){clearTimeout(saveTimer);if(writing)await writing;if(!current||!dirty)return;if(blocked)throw Error('save-conflict');const user=current;if(auth?.currentUser?.uid!==user.uid){blocked=true;cache();header();throw Error('not-signed-in')}const snapshot={...data},base=revision;writing=F.runTransaction(db,async tx=>{const ref=F.doc(db,'users',user.uid);const old=await tx.get(ref);const n=old.exists()?Number(old.data().revision)||0:0;if(n!==base)throw Error('save-conflict');tx.set(ref,{save:snapshot,revision:base+1,updatedAt:F.serverTimestamp()});return base+1}).then(n=>{revision=n;dirty=JSON.stringify(data)!==JSON.stringify(snapshot);cache();header();if(dirty)saveSoon()}).catch(e=>{blocked=true;cache();header();notice(displayError(e));throw e}).finally(()=>{writing=null});await writing}
async function loadUser(user,copyGuest=false){
 const ref=F.doc(db,'users',user.uid),remote=await F.getDoc(ref),old=cached(user.uid),base=remote.exists()?Number(remote.data().revision)||0:0;
 let next=remote.exists()?clean(remote.data().save):copyGuest?guest():{};
 if(old?.dirty){if(old.revision!==base)throw Error('save-conflict');next=clean(old.data)}
 if(!game?.canSwitch())throw Error('game-running');
 current=user;data=next;revision=base;dirty=!remote.exists()||!!old?.dirty;blocked=false;cache();game.refresh();header();if(dirty)await flush()
}
function guestScope(){current=null;data={};revision=0;dirty=false;blocked=false;game?.refresh();header()}
async function initialize(){
 if(initializing)return initializing;
 initializing=(async()=>{const [app,authSdk,fireSdk]=await Promise.all([import(sdk+'firebase-app.js'),import(sdk+'firebase-auth.js'),import(sdk+'firebase-firestore.js')]);A=authSdk;F=fireSdk;const instance=app.initializeApp(config);auth=A.getAuth(instance);db=F.getFirestore(instance);await A.setPersistence(auth,A.browserLocalPersistence);
 await new Promise(resolve=>{let first=true;A.onAuthStateChanged(auth,async user=>{if(!first){if(working)return;if(user?.uid!==current?.uid){if(!game.canSwitch()){blocked=true;cache();header();return}try{if(user)await loadUser(user);else guestScope()}catch(e){if(current)guestScope();notice(displayError(e))}}return}first=false;const wasWorking=working;try{if(user){setWorking(true);await loadUser(user)}}catch(e){if(current){guestScope()}await A.signOut(auth).catch(()=>{});if(game.canSwitch()){signup=false;render();if(!$('accountDialog').open)$('accountDialog').showModal();notice(displayError(e))}}finally{setWorking(wasWorking);resolve()}})});return true})().catch(e=>{initializing=null;notice('Firebase 연결을 확인해 주세요.');throw e});
 return initializing
}
async function submit(e){e.preventDefault();if(working||!game?.canSwitch())return;const id=$('accountId').value.trim().toLowerCase(),password=$('accountPassword').value;if(!/^[a-z0-9_]{3,20}$/.test(id)){notice('아이디는 영문, 숫자, 밑줄 3~20자로 입력해 주세요.');return}if(password.length<8){notice('비밀번호는 8자 이상 입력해 주세요.');return}if(signup&&password!==$('accountConfirm').value){notice('비밀번호가 일치하지 않습니다.');return}
 setWorking(true);notice('계정에 연결하는 중…');try{await initialize();const copy=signup&&$('accountMigrate').checked;const result=signup?await A.createUserWithEmailAndPassword(auth,idEmail(id),password):await A.signInWithEmailAndPassword(auth,idEmail(id),password);await loadUser(result.user,copy);$('accountForm').reset();notice('');render();$('accountDialog').close()}catch(err){if(current){guestScope()}if(auth?.currentUser)await A.signOut(auth).catch(()=>{});notice(displayError(err));render()}finally{setWorking(false)}
}
async function logout(){if(working||!game?.canSwitch())return;setWorking(true);try{try{await flush()}catch(e){if(!confirm('아직 서버에 저장되지 않은 기록이 이 브라우저에 있습니다. 로그아웃할까요?')){notice(displayError(e));return}}await A.signOut(auth);guestScope();$('accountForm').reset();signup=false;render();$('accountDialog').close()}catch(e){notice(displayError(e))}finally{setWorking(false)}}
root.DumiSave={getItem(k){return current?(data[k]??null):storage.getItem(k)},setItem(k,v){if(!KEYS.includes(k)||!current){storage.setItem(k,v);return}if(data[k]===String(v))return;data[k]=String(v);dirty=true;cache();header();if(!blocked)saveSoon()},attach(hooks){game=hooks;$('accountOpen').onclick=open;$('accountClose').onclick=close;$('accountToggle').onclick=()=>{signup=!signup;notice('');render()};$('accountForm').onsubmit=submit;$('accountSignout').onclick=logout;$('accountDialog').addEventListener('cancel',e=>{if(working)e.preventDefault()});initialize().catch(()=>{});},isBusy(){return working||$('accountDialog')?.open}};
})(window);
