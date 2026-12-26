// Local-only. No user account, live records, analytics or ranking traffic.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const root=path.resolve(__dirname,'..');
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.mjs':'text/javascript','.css':'text/css','.png':'image/png','.webp':'image/webp','.svg':'image/svg+xml','.json':'application/json'};
const server=http.createServer((req,res)=>{
 try{
  let f=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));
  if(!f.startsWith(root+path.sep))throw Error();
  if(fs.statSync(f).isDirectory())f=path.join(f,'index.html');
  res.writeHead(200,{'Content-Type':types[path.extname(f)]||'application/octet-stream'});
  res.end(fs.readFileSync(f));
 }catch{res.writeHead(404);res.end()}
});
const key='dumi-adventure-records-v1';
async function check(origin,mobile){
 const browser=await chromium.launch({headless:true,executablePath:process.env.QA_CHROMIUM||undefined,args:['--disable-dev-shm-usage','--no-sandbox']});
 const viewport=mobile?{width:390,height:844}:{width:1365,height:900};
 const device=mobile?'mobile':'desktop';
 const ctx=await browser.newContext({viewport,isMobile:mobile,hasTouch:mobile,reducedMotion:mobile?'reduce':'no-preference'});
 const pg=await ctx.newPage(),errors=[];
 let fail=false,failures=0;
 pg.setDefaultTimeout(20000);
 pg.on('pageerror',e=>errors.push(e.message));
 await ctx.route('**/*',r=>{
  const u=new URL(r.request().url());
  if(u.origin!==origin)return r.abort();
  if(fail&&u.pathname==='/v2/ledge.webp'){failures++;return r.abort()}
  return r.continue();
 });
 const saved=()=>pg.evaluate(k=>JSON.parse(localStorage.getItem(k)),key);
 const enter=async()=>{
  await pg.goto(origin+'/game/',{waitUntil:'domcontentloaded'});
  await pg.locator('#accountGuest').click();
  await pg.waitForFunction(()=>window.__dumiTownEntered&&!window.__dumiTownArriving&&!window.DumiSave.isBusy());
 };
 const reload=async()=>{await pg.goto('about:blank');await enter()};
 const trigger=async()=>{
  await pg.evaluate(()=>{window.origRandom=Math.random;Math.random=()=>.5;openRouteAtlas(0,'easy',false,1)});
  await pg.locator('#atlasGo').evaluate(b=>{for(let i=0;i<5;i++)b.click()});
  await pg.waitForFunction(()=>mode==='forest-run');
  await pg.evaluate(()=>{Math.random=window.origRandom;delete window.origRandom});
  assert.equal(await pg.locator('.forest-session').count(),1);
 };
 const burst=loc=>loc.evaluate(b=>{for(let i=0;i<5;i++)b.click()});
 const recovery=pg.locator('.forest-entry-cover');
 const retry=recovery.locator('[data-retry]');
 const town=async()=>{
  await pg.waitForFunction(()=>!runOpen&&mode==='ready'&&!document.querySelector('.forest-session'));
  await pg.locator('.scene .local').first().waitFor();
 };
 try{
  await enter();
  await pg.locator('.welcomeBody [data-start]').waitFor();
  assert.equal((await saved()).bp,2000);
  await reload();
  await pg.locator('.welcomeBody [data-start]').click();
  await pg.locator('#villageGuide .hide').click();
  const accept=pg.getByRole('button',{name:'의뢰 수락하기',exact:true});
  await accept.waitFor();
  assert.equal((await saved()).bp,2000);
  await accept.click();
  await pg.locator('#atlasGo').waitFor();
  assert.equal(await pg.locator('[data-route="part1"][aria-pressed="true"]').count(),1);
  await pg.locator('#closeStages').click();
  await town();
  const initial=await saved();
  assert.equal(initial.progression.welcome,true);
  console.log(device,'starter gift and first quest OK');
  fail=true;
  await trigger();
  await retry.waitFor();
  assert.ok(failures>=2);
  if(process.env.QA_SCREENSHOTS)await pg.screenshot({path:path.join(process.env.QA_SCREENSHOTS,device+'-recovery.png')});
  await burst(recovery.getByRole('button',{name:'마을로 돌아가기'}));
  await town();
  const back=await saved();
  for(const k of ['bp','totalRuns','runs','journeyXP','demoveTimes','firstForestQuest','villageMissions'])assert.deepEqual(back[k],initial[k],k);
  assert.equal(await pg.evaluate(()=>!!history.state?.forestGuard),false);
  console.log(device,'failed load returned to town with unchanged progress');
  for(let i=1;i<=3;i++){
   if(i>1)await reload();
   const before=await saved();
   await trigger();
   if(i===1){
    await retry.waitFor();
    fail=false;
    await burst(retry);
   }
   const frame=pg.locator('.forest-session iframe');
   await frame.waitFor();
   const f=await (await frame.elementHandle()).contentFrame();
   await f.waitForFunction(()=>window.__dumiForestStage==='forest-ready');
   assert.equal(await frame.count(),1);
   assert.equal(await f.evaluate(()=>new URL(location.href).searchParams.get('attempt')),i===1?'2':'1');
   if(mobile){await pg.setViewportSize({width:844,height:390});await pg.waitForTimeout(250)}
   if(!await f.evaluate(()=>autoHunt)){
    const auto=f.locator(mobile?'#huntAuto':'#huntDesktop');
    if(mobile)await auto.tap();else await auto.click();
   }
   // Accelerate only the game clock. The actual combat loop handles attacks, HP and loot.
   for(let j=0;j<80;j++){
    const s=await f.evaluate(()=>{
     for(let k=0;k<300&&!paused&&!blocked&&!exitButton;k++)step(.012);
     return {done:!!exitButton,paused,hp:p.hp,kills:count,frameErrors};
    });
    assert.equal(s.paused,false,JSON.stringify(s));
    assert.equal(s.frameErrors,0);
    if(s.done)break;
   }
   const won=await f.evaluate(()=>dungeonComplete()&&count===15);
   assert.equal(won,true);
   // Reduced motion tears down the child synchronously on the first accepted exit.
   await frame.evaluate(el=>{
    const b=[...el.contentDocument.querySelectorAll('button')].find(b=>b.textContent==='모험 종료하기');
    if(!b)throw Error('Missing battle exit');
    for(let n=0;n<5;n++)b.click();
   });
   await pg.locator('.result-scroll').waitFor();
   await pg.evaluate(()=>document.querySelector('.fn-skip')?.click());
   await pg.waitForFunction(()=>!resultBalanceHold);
   const after=await saved();
   assert.equal(after.totalRuns,before.totalRuns+1);
   assert.equal(after.runs[0].result,'cleared');
   assert.equal(after.runs[0].kills,15);
   assert.equal(after.bp,before.bp+after.runs[0].bp);
   await pg.locator('#mainMenu').click();
   await town();
   assert.deepEqual((await saved()).runs,after.runs);
   if(mobile)await pg.setViewportSize(viewport);
   console.log(device,'run',i,'one clear, one payout, back in town');
  }
  const final=await saved();
  await reload();
  const restored=await saved();
  for(const k of ['bp','journeyXP','totalRuns','runs','demoveTimes','villageMissions','firstForestQuest'])assert.deepEqual(restored[k],final[k],k);
  // Quota failures must not award a fresh starter gift on a same-tab reload.
  await pg.evaluate(()=>{
   const set=Storage.prototype.setItem;
   Storage.prototype.setItem=function(k,v){
    if(this===localStorage&&k==='dumi-adventure-records-v1')throw new DOMException('Quota','QuotaExceededError');
    return set.call(this,k,v)
   };
   records.bp+=17;
   DumiRecords.save(DumiSave,records)
  });
  assert.equal((await saved()).bp,final.bp);
  await pg.reload({waitUntil:'domcontentloaded'});
  await pg.locator('#accountGuest').click();
  await pg.waitForFunction(()=>window.__dumiTownEntered&&!window.__dumiTownArriving&&!window.DumiSave.isBusy());
  const recovered=await pg.evaluate(()=>({bp:records.bp,total:records.totalRuns,welcome:records.progression.welcome}));
  assert.deepEqual(recovered,{bp:final.bp+17,total:3,welcome:true});
  await pg.evaluate(()=>DumiRecords.save(DumiSave,records));
  assert.equal((await saved()).bp,final.bp+17);
  assert.equal(await pg.evaluate(()=>sessionStorage.getItem('dumi-guest-tab-backup-v1')),null);
  assert.deepEqual(errors,[]);
  console.log(device,'tab backup, reload and local recovery PASS');
 }catch(e){
  console.error(device,errors,await pg.evaluate(()=>({mode,runOpen,dialogs:[...document.querySelectorAll('dialog[open]')].map(d=>d.id)})).catch(()=>null));
  if(process.env.QA_SCREENSHOTS)await pg.screenshot({path:path.join(process.env.QA_SCREENSHOTS,device+'-issue.png')}).catch(()=>{});
  throw e;
 }finally{await browser.close()}
}
// Only the SDK imports are stubbed. The login, conflict dialog, save cache,
// equipment and daily gift handlers are the production code from /game/.
async function checkAccounts(origin,mobile){
 const browser=await chromium.launch({headless:true,executablePath:process.env.QA_CHROMIUM||undefined,args:['--no-sandbox','--disable-dev-shm-usage']});
 const device=mobile?'mobile':'desktop';
 const ctx=await browser.newContext({viewport:mobile?{width:390,height:844}:{width:1365,height:900},isMobile:mobile,hasTouch:mobile,reducedMotion:'reduce'});
 const cache='dumi-account-cache-v1:qa';
 const profile={version:1,bp:4700,journeyXP:48*330000,villageTown:2,gearOwned:{'sprout-wand':true},gearSlots:{weapon:'sprout-wand'},gearRanks:{'sprout-wand':2},
  demoveTimes:{'0-1-easy':25,'0-1-normal':31},firstForestQuest:'claimed',firstGuardianLesson:'done',forestStarterSaved:true,adventureWelcomeSeen:true,firstForestGuideDone:true,progression:{welcome:true},careerArtSeen:3,careerNoticeSeen:3};
 const old={data:{[key]:JSON.stringify({...profile,bp:2710,villageTown:0,journeyXP:330000})},revision:5,dirty:true};
 const remote={save:{[key]:JSON.stringify(profile)},revision:6};
 const modules={
  'firebase-app.js':'export const initializeApp=()=>({});',
  'firebase-auth.js':`
    const a={currentUser:location.search==='?signup'?null:{uid:'qa',displayName:'Test',email:'qa@example.invalid'}};
    export const createUserWithEmailAndPassword=async(auth,email)=>({user:auth.currentUser={uid:'newcomer',email}}),
      updateProfile=async(user,fields)=>Object.assign(user,fields),sendEmailVerification=async()=>{};
    export const getAuth=()=>a,setPersistence=async()=>{},signOut=async()=>{a.currentUser=null},onAuthStateChanged=(a,f)=>queueMicrotask(()=>f(a.currentUser));`,
  'firebase-firestore.js':`
    export const getFirestore=()=>({}),doc=(d,c,k)=>c,serverTimestamp=()=>123;
    export const getDocFromServer=async ref=>{
     const copy=ref==='users'?structuredClone(window.testCloud):null;
     return {exists:()=>!!copy,data:()=>copy};
    };
    export const runTransaction=async(d,fn)=>{
     if(window.failOnce){window.failOnce=false;throw Object.assign(Error('temporary'),{code:'unavailable'})}
     return fn({get:getDocFromServer,set:(ref,value)=>{if(ref!=='users')throw Error('unexpected write');window.testCloud=structuredClone(value);window.writes++}});
    };`
 };
 await ctx.route('**/*',r=>{
  const u=new URL(r.request().url());
  if(u.origin===origin)return r.continue();
  const body=modules[u.pathname.split('/').pop()];
  if(u.hostname==='www.gstatic.com'&&body)return r.fulfill({body,contentType:'text/javascript',headers:{'Access-Control-Allow-Origin':origin}});
  return r.abort();
 });
 await ctx.addInitScript(({cache,old,remote})=>{
  if(location.pathname!=='/game/')return;
  if(!localStorage.getItem(cache))localStorage.setItem(cache,JSON.stringify(old));
  window.testCloud=location.search==='?signup'?null:remote;window.writes=0;
 },{cache,old,remote});
 const p=await ctx.newPage(),errors=[];
 p.setDefaultTimeout(20000);
 p.on('pageerror',e=>errors.push(e.message));
 const cached=()=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),cache);
 const dialog=p.locator('#dumiDecision');
 try{
  await p.goto(origin+'/game/',{waitUntil:'domcontentloaded'});
  await dialog.waitFor();
  await p.waitForFunction(()=>document.querySelector('#bootSplash').hidden);
  assert.match(await dialog.innerText(),/Lv.49.*4,700 BP.*1개 맵/);
  if(process.env.QA_SCREENSHOTS)await p.screenshot({path:path.join(process.env.QA_SCREENSHOTS,device+'-choice.png')});
  await dialog.getByRole('button',{name:'취소'}).click();
  await p.locator('#accountGuest').waitFor();
  assert.deepEqual(await cached(),old);
  assert.equal(await p.evaluate(()=>window.writes),0);
  await p.reload({waitUntil:'domcontentloaded'});
  await dialog.waitFor();
  // The other device saves again while the previous version is still being reviewed.
  await p.evaluate(k=>{testCloud.revision++;testCloud.save[k]=JSON.stringify({...JSON.parse(testCloud.save[k]),bp:4810})},key);
  await dialog.locator('.decision-accept').click();
  await dialog.getByText(/4,810 BP/).waitFor();
  await dialog.locator('.decision-accept').click();
  await p.waitForFunction(()=>DumiSave.isSignedIn()&&!DumiSave.isBusy()&&window.__dumiTownEntered&&!window.__dumiTownArriving);
  const chosen=await p.evaluate(()=>({bp:records.bp,town:records.villageTown,level:DumiRecords.journey(records).level,gear:records.gearSlots.weapon,quest:records.firstForestQuest}));
  assert.deepEqual(chosen,{bp:4810,town:2,level:49,gear:'sprout-wand',quest:'claimed'});
  const backup=await p.evaluate(k=>JSON.parse(localStorage.getItem(Object.keys(localStorage).find(x=>x.startsWith(k+':backup:5:')))),cache);
  assert.deepEqual(backup,old);
  assert.equal(await p.evaluate(()=>writes),0);
  console.log(device,'cancel, changed revision, local backup, restore OK');
  await p.evaluate(()=>{failOnce=true;records.bp+=23;DumiRecords.save(DumiSave,records)});
  await p.waitForFunction(()=>writes===1);
  assert.equal((await cached()).dirty,false);
  const claims=await p.evaluate(async()=>Promise.all(Array.from({length:5},()=>DumiSave.claimDailyReward().then(r=>r.ok))));
  assert.equal(claims.filter(Boolean).length,1);
  assert.equal(await p.evaluate(()=>writes),2);
  const before=await cached();
  assert.equal(JSON.parse(before.data[key]).bp,5333);
  const stale=await p.evaluate(async k=>{
   testCloud.revision++;
   testCloud.save[k]=JSON.stringify({...JSON.parse(testCloud.save[k]),bp:6100});
   return DumiSave.claimDailyReward()
  },key);
  assert.equal(stale.reason,'conflict');
  assert.deepEqual(await cached(),before);
  assert.equal(await p.evaluate(()=>writes),2);
  assert.equal(await p.locator('#accountOpen').innerText(),'저장 확인');
  // An unreadable cloud record must not replace the account cache on reconnect.
  await p.evaluate(()=>{testCloud.save['dumi-adventure-records-v1']='{bad';});
  await p.locator('#accountOpen').click();
  await p.locator('#accountResolve').click();
  await p.locator('#accountMessage').filter({hasText:'서버 기록을 확인할 수 없어'}).waitFor();
  assert.deepEqual(await cached(),before);
  assert.deepEqual(errors,[]);
  console.log(device,'transient retry, one gift, stale claim, unreadable save protection PASS');
  // A new membership starts on the same first delivery as a new guest.
  await p.goto(origin+'/game/?signup',{waitUntil:'domcontentloaded'});
  await p.locator('#accountToggle').click();
  await p.locator('#accountId').fill('forest_test');
  await p.locator('#accountEmail').fill('forest-test@example.invalid');
  await p.locator('#accountPassword').fill('offline-only-test');
  await p.locator('#accountConfirm').fill('offline-only-test');
  await p.locator('#accountSubmit').click();
  await p.locator('.welcomeBody [data-start]').click();
  await p.locator('#villageGuide .guide-close').click();
  const quest=p.locator('.localTalk[open] .questTitle');
  await quest.waitFor();
  assert.equal(await quest.innerText(),'도착하지 못한 편지');
  assert.equal(await p.evaluate(()=>records.bp),2000);
  await p.locator('.localTalk[open] [data-next]').click();
  await p.locator('#atlasGo').waitFor();
  await p.waitForFunction(k=>JSON.parse(testCloud.save[k]).villageMissions?.demoveActive===true,key);
  assert.equal(await p.evaluate(k=>JSON.parse(testCloud.save[k]).firstForestQuest,key),'chapter1');
  assert.deepEqual(errors,[]);
  console.log(device,'mock signup, single 2,000 BP gift and 1-1 quest save PASS');
 }catch(e){
  console.error(device,errors,await p.evaluate(()=>document.querySelector('#accountMessage')?.textContent).catch(()=>null));
  throw e;
 }finally{await browser.close()}
}

(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 try{for(const mobile of [false,true]){
  if(process.env.QA_MODE&&process.env.QA_MODE!==(mobile?'mobile':'desktop'))continue;
  const origin='http://127.0.0.1:'+server.address().port;
  if(process.env.QA_ONLY!=='guest')await checkAccounts(origin,mobile);
  if(process.env.QA_ONLY!=='account')await check(origin,mobile);
 }}finally{server.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
