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
// Use the actual onboarding menus, combat clock, settlement and save path.
// Only the parent random event roll is pinned so a seasonal encounter cannot replace a route.
async function check(origin,mobile){
 const device=mobile?'mobile':'desktop';
 const browser=await chromium.launch({headless:true,executablePath:process.env.QA_CHROMIUM||undefined,args:['--disable-dev-shm-usage','--no-sandbox']});
 const portrait=mobile?{width:390,height:844}:{width:1365,height:900};
 const ctx=await browser.newContext({viewport:portrait,isMobile:mobile,hasTouch:mobile,reducedMotion:mobile?'reduce':'no-preference'});
 const page=await ctx.newPage(),errors=[];
 page.setDefaultTimeout(20000);
 page.on('pageerror',e=>errors.push(e.message));
 await ctx.route('**/*',r=>r.request().url().startsWith(origin+'/')?r.continue():r.abort());
 const log=(...args)=>console.log(device,...args);
 const shot=async name=>{if(process.env.QA_SCREENSHOTS)await page.screenshot({path:path.join(process.env.QA_SCREENSHOTS,device+'-start-'+name+'.png')})};
 const text=sel=>page.locator(sel).innerText();
 const click=async sel=>{const b=typeof sel==='string'?page.locator(sel):sel;return mobile?b.tap():b.click()};
 const talk=page.locator('.localTalk.quests[open]'),next=talk.locator('[data-next]');
 const guide=page.locator('#villageGuide');
 const read=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)),key);
 const town=()=>page.waitForFunction(()=>mode==='ready'&&window.__dumiTownEntered&&!window.__dumiTownArriving&&!runOpen&&!DumiSave.isBusy());
 async function battle(part,stage=0){
  await page.locator('#atlasGo').waitFor();
  assert.equal(await page.locator('.atlas-detail').getAttribute('data-stage'),String(stage));
  assert.equal(await page.locator('.route-choice [aria-pressed=true]').getAttribute('data-route'),'part'+part);
  assert.equal(await page.locator('#atlasGo').isEnabled(),true);
  if(stage===0){
   assert.match(await text('#atlasGo'),/이지/);
   if(part===1){
    assert.match(await text('.atlas-scene-copy'),/새싹의 오솔길[\s\S]*15마리/);
    if(mobile){
     for(const width of [320,360,375,390]){
      await page.setViewportSize({width,height:844});
      const header=await page.locator('.header-right').evaluate(x=>({width:x.clientWidth,content:x.scrollWidth}));
      assert.ok(header.content<=header.width+1,JSON.stringify({width,header}));
     }
    }
   }
   await shot('route'+part);
  }
  await page.evaluate(()=>{window.qaRandom=Math.random;Math.random=()=>.5});
  await click('#atlasGo');
  const f=await (await page.waitForSelector('.forest-session iframe')).contentFrame();
  await f.waitForFunction(()=>window.__dumiForestStage==='forest-ready'&&ready);
  await page.evaluate(()=>{Math.random=window.qaRandom;delete window.qaRandom});
  if(mobile){await page.setViewportSize({width:844,height:390});await page.waitForTimeout(250)}
  const action=f.locator('button[data-k="KeyF"]');
  const equipped=(await read()).summonBoss;
  assert.equal(await f.evaluate(()=>ultimate?.id??null),stage===0?equipped:'0');
  if(stage===1){
   await action.waitFor({state:'visible'});
   await shot('ultimate');
   if(!await f.evaluate(()=>ultimateTargets(ultimate).length)){
    await page.keyboard.down('ArrowRight');
    await f.waitForFunction(()=>ultimateTargets(ultimate).length>0);
    await page.keyboard.up('ArrowRight');
   }
   if(mobile)await action.tap();else await page.keyboard.press('f');
   await f.waitForFunction(()=>ultimateAt>t);
   assert.equal(await f.evaluate(()=>ultimate.name),'세 갈래 내려찍기');
   log('equipped ultimate cast in 2-1');
   return;
  }
  if(mobile)assert.equal(await action.isVisible(),equipped!=null);
  if(!await f.evaluate(()=>autoMend))await click(f.locator(mobile?'#mobileMend':'#mendAuto'));
  assert.equal(await f.evaluate(()=>autoMend),true);
  await click(f.locator(mobile?'#huntAuto':'#huntDesktop'));
  await f.waitForFunction(()=>autoHunt);
  let run;
  for(let j=0;j<125;j++){
   run=await f.evaluate(()=>{
    for(let k=0;k<300&&!paused&&!blocked&&!exitButton;k++)step(.012);
    return {won:dungeonComplete(),done:!!exitButton,paused,hp:p.hp,kills:count,time:Math.round(t),frameErrors};
   });
   if(run.done||run.paused||run.hp<=0)break;
  }
  log('1-'+part,run);
  assert.ok(run.won&&run.done&&!run.frameErrors);
  await click(f.getByRole('button',{name:'모험 종료하기',exact:true}));
  await page.locator('.result-scroll').waitFor();
  await page.waitForFunction(()=>!resultBalanceHold);
  if(mobile)await page.setViewportSize(portrait);
  await shot('clear'+part);
  assert.equal((await read()).totalRuns,part);
 }
 try{
  await page.goto(origin+'/game/',{waitUntil:'domcontentloaded'});
  await click('#accountGuest');await click('.welcomeBody [data-start]');
  await guide.waitFor();
  if(mobile)await click(guide.locator('.skip'));
  else{
   for(let i=0;i<6;i++){
    const content=await guide.locator('article').innerText();
    assert.doesNotMatch(content,/던전/);
    if(i===2)assert.match(await guide.locator('.tip').innerText(),/F 키.*MP/);
    await click(guide.locator('.gold'));
   }
  }
  await next.waitFor();
  assert.equal(await talk.locator('.story b').innerText(),'듀베리');
  assert.equal(await talk.locator('.questTitle').innerText(),'도착하지 못한 편지');
  log('first request, starting guardian', (await read()).summonBoss);
  await shot('letter');await click(next);
  await page.locator('#atlasGo').waitFor();
  await click('#closeStages');await town();
  await click('#audioToggle');await click('#guideReplay');await guide.waitFor();
  await click(guide.locator('.guide-close'));await town();
  assert.equal((await read()).villageMissions.demoveActive,true);
  await click('.questActions .firstTask');await click(next);
  for(let part=1;part<=4;part++){
   await battle(part);
   if(part===1||part===3){
    assert.match(await text('#mainMenu'),/보상/);
    await click('#mainMenu');await next.waitFor();
    assert.equal(await next.innerText(),'보상 받기');
    const before=await read();await click(next);
    assert.equal((await read()).bp,before.bp+(part===1?100:150));
    assert.equal((await read()).villageMissions.demoveIndex,part===1?1:2);
    await shot('reward'+part);await click(next);
    if(part===1){assert.equal(await talk.locator('.questTitle').innerText(),'작은 새싹의 약속');await click(next)}
   }else if(part===2)await click('#resultNextStage');
  }
  await click('#forestLesson .goLesson');
  const sheet=page.locator('.boss-sheet[open]');
  await sheet.waitFor();
  await sheet.locator('.boss-preview img').evaluate(img=>img.decode());
  await shot('book');
  const equip=sheet.locator('[data-equip-ultimate="0"]');
  if((await read()).summonBoss==='0')assert.equal(await equip.getAttribute('aria-pressed'),'true');
  else{
   await click(equip);
   await click('.guardian-action-result .action-confirm');
  }
  assert.equal((await read()).summonBoss,'0');
  assert.equal((await read()).firstGuardianLesson,'done');
  await click(sheet.locator('[data-dismiss]'));await click('#closeRecords');
  await click('#resultNextStage');
  await battle(1,1);
  assert.deepEqual(errors,[]);
  log('PASS');
 }catch(e){
  await shot('error').catch(()=>{});
  console.error(device,errors,await page.evaluate(()=>({mode,dlg:[...document.querySelectorAll('dialog[open]')].map(x=>x.id),summary:document.querySelector('#dialog')?.innerText.slice(0,220)})).catch(()=>null));
  throw e;
 }finally{await browser.close()}
}
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 try{
  for(const mode of ['desktop','mobile']){
   if(process.env.QA_MODE&&process.env.QA_MODE!==mode)continue;
   await check('http://127.0.0.1:'+server.address().port,mode==='mobile');
  }
 }finally{server.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
