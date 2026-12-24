/* Browser integration test, never served by production. A loopback-only server,
 * blocked external connections, isolated browser storage, and a local tester
 * fixture allow QA all 41 maps without a Firebase account or ranking writes.
 * The actual game UI, canvas, assets, combat AI, damage/loot and result code run.
 * Combat clock is advanced by the game's own step() (no HP/kill/result injection).
 */
const {chromium}=require('playwright');
const {createServer}=require('node:http');
const {readFileSync,statSync,mkdirSync,appendFileSync}=require('node:fs');
const path=require('node:path');
const root=path.resolve(__dirname,'..'), report=process.env.QA_REPORT||path.join(root,'qa-report.jsonl');
const type={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.webp':'image/webp','.png':'image/png','.svg':'image/svg+xml','.mp3':'audio/mpeg','.ogg':'audio/ogg','.woff2':'font/woff2'};
const server=createServer((req,res)=>{try{const url=new URL(req.url,'http://localhost');let file=path.resolve(root,'.'+decodeURIComponent(url.pathname));if(!(file===root||file.startsWith(root+path.sep)))throw Error('invalid path');if(statSync(file).isDirectory())file=path.join(file,'index.html');const body=readFileSync(file);res.writeHead(200,{'Content-Type':type[path.extname(file)]||'application/octet-stream','Cache-Control':'no-store'});res.end(body)}catch{res.writeHead(404);res.end('not found')}});
const write=x=>{const s=JSON.stringify(x);console.log('FOREST_QA '+s);appendFileSync(report,s+'\n')};
const getDims=()=>({width:innerWidth,height:innerHeight,scrollWidth:document.documentElement.scrollWidth,scrollHeight:document.documentElement.scrollHeight});
const parseNumber=s=>Number(String(s).replace(/[^\d]/g,''));
async function run(browser,origin,n,scenario,device){
 const signature=process.env.QA_SIGNATURE==='1',mobile=device==='mobile',wantFail=scenario==='failure',route=scenario==='hunt'?'part1':scenario==='part2'?'part2':scenario==='part3'?'part3':'part4',grade=wantFail?'legend':(process.env.QA_GRADE||'easy');
 const viewport=mobile?{width:844,height:390}:{width:1365,height:900};
 const cx=await browser.newContext({viewport,deviceScaleFactor:1,isMobile:mobile,hasTouch:mobile,reducedMotion:'no-preference',userAgent:mobile?'Mozilla/5.0 (Linux; Android 13; Pixel 7) AppleWebKit/537.36 Chrome/130.0.0.0 Mobile Safari/537.36':undefined});
 const errors=[],missing=new Set(),external=new Set(),result={stage:n,scenario,device,grade,route,profile:wantFail?'QA-LV1-FAIL':'QA-LV60',status:'ERROR'};
 let pg;
 try{
  await cx.route('**/*',r=>{const u=r.request().url();if(u.startsWith(origin+'/'))return r.continue();external.add(new URL(u).hostname);return r.abort()});
  await cx.addInitScript(({n,wantFail,grade,signature})=>{
   if(location.pathname!=='/game/')return;
   const key='dumi-adventure-records-v1';
   if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify({version:1,journeyXP:wantFail?0:59*330000,levelStats:wantFail?{}:{hp:20,atk:35,def:4},clearedStages:5,selectedStage:n,selectedDifficulty:grade,bp:10000,forestStarterSaved:true,firstForestQuest:'paid',firstGuardianLesson:'done',firstForestGuideDone:true,adventureWelcomeSeen:true,careerArtSeen:wantFail?0:3,careerNoticeSeen:wantFail?0:3,huntTimes:{[n+'-easy']:100,[n+'-'+grade]:100},...(signature?{summonBoss:String(n),guardianRosterV2:{[n]:{summoned:true,wild:false,xp:0}}}:{})}));
  },{n,wantFail,grade,signature});
  pg=await cx.newPage();
  pg.on('pageerror',e=>errors.push(e.message));
  pg.on('console',m=>{if(m.type()==='error'&&!/ERR_FAILED|ERR_ABORTED|ERR_BLOCKED|Failed to load resource|Firebase/.test(m.text()))errors.push(m.text().slice(0,350))});
  pg.on('response',r=>{if(r.status()>=400&&r.url().startsWith(origin+'/'))missing.add(new URL(r.url()).pathname)});
  await pg.goto(origin+'/game/',{waitUntil:'domcontentloaded',timeout:25000});
  await pg.locator('#accountGuest').waitFor({state:'visible',timeout:20000});
  await pg.locator('#accountGuest').click();
  await pg.waitForFunction(()=>window.DumiSave.hasEntered()&&!window.DumiSave.isBusy()&&window.__dumiTownEntered&&!window.__dumiTownArriving,null,{timeout:22000});
  await pg.evaluate(({n,grade,signature})=>{
   if(!['127.0.0.1','localhost'].includes(location.hostname))throw Error('Local QA fixture only');
   // Existing unlock permission is overridden ONLY in this isolated test page.
   window.DumiSave.developerDungeonAccess=()=>true;
   // Guest initialization can select a random collected starter. Explicitly equip the
   // target guardian after entry in the isolated local fixture (never in a live save).
   if(signature){records.guardianRosterV2={...records.guardianRosterV2,[n]:{summoned:true,wild:false,xp:0}};records.summonBoss=String(n);if(DumiGuardians.current(records)?.id!==String(n))throw Error('QA guardian fixture not equipped');}
   openRouteAtlas(n,grade);
  },{n,grade,signature});
  await pg.locator('#atlasGo').waitFor({state:'visible',timeout:10000});
  const routeButton=pg.locator('button[data-route="'+route+'"]');
  if(await routeButton.getAttribute('aria-pressed')!=='true')await routeButton.click({timeout:10000});
  result.atlas=await pg.locator('#atlasGo').innerText();
  if(!await pg.locator('#atlasGo').isEnabled())throw Error('route unexpectedly locked');
  // Suppress only random seasonal visits on the parent during baseline launch.
  await pg.evaluate(()=>{window.__qaRandom=Math.random;Math.random=()=>.5});
  await pg.locator('#atlasGo').click();
  await pg.waitForFunction(()=>!!document.querySelector('dialog iframe[src*="v2/index.html"]'),null,{timeout:15000});
  let f;for(let j=0;j<80;j++){f=pg.frames().find(x=>x.url().includes('/v2/index.html'));if(f)break;await pg.waitForTimeout(100)}
  if(!f)throw Error('field frame missing');
  await f.waitForFunction(()=>typeof ready!=='undefined'&&ready,null,{timeout:25000});
  await pg.evaluate(()=>{if(window.__qaRandom){Math.random=window.__qaRandom;delete window.__qaRandom}});
  const field=pg.frameLocator('iframe[src*="v2/index.html"]');
  result.entry=await f.evaluate(()=>({stage:routeId,part:demovePart,huntOnly,grade:difficulty,level:heroLv,hp:p.hp,mobs:foes.length,finalHP:finalBoss.hp,midHP:mid.hp,mobileBattle,canvas:[canvas.width,canvas.height],assetDimensions:art.map(img=>img?[img.naturalWidth||img.width,img.naturalHeight||img.height]:null),requiredArt:[0,1,2,3,4,5,8].every(i=>art[i]&&(art[i].naturalWidth||art[i].width)>0),viewport:{width:innerWidth,height:innerHeight,scrollWidth:document.documentElement.scrollWidth}}));
  if(result.entry.stage!==n||result.entry.part!==Number(route.slice(4))||result.entry.huntOnly!==(route!=='part4')||result.entry.mobileBattle!==mobile||result.entry.level!==(wantFail?1:60)||!result.entry.requiredArt)throw Error('entry stage, route, device or required artwork mismatch');
  if(signature){result.signature=await f.evaluate(()=>({id:ultimate?.id,name:ultimate?.name,icon:document.querySelector('#skills button.ultimate-slot i')?.style.backgroundImage}));if(result.signature.id!==String(n)||!result.signature.icon?.includes('teator'+n+'/8.webp'))throw Error('signature skill/icon missing')}
  if(mobile){
   await pg.setViewportSize({width:390,height:844});
   await pg.waitForTimeout(250);
   result.portrait=await f.evaluate(()=>({width:innerWidth,height:innerHeight,scrollWidth:document.documentElement.scrollWidth,canvas:[canvas.width,canvas.height],mobileBattle}));
   await pg.setViewportSize(viewport);await pg.waitForTimeout(250);
  }
  if(wantFail){
   await f.evaluate(()=>{if(autoMend)autoBtn.click();if(autoArea)areaAuto.click();});
   // Normal right movement until enemies engage; no attacks and no auto heal.
   await f.evaluate(()=>keys.add('ArrowRight'));
  }else{
   await f.evaluate(()=>{if(!autoMend)autoBtn.click()});
   const b=field.locator(mobile?'#huntAuto':'#huntDesktop');
   if(!await b.isVisible())throw Error('automatic hunt control not visible');
   if(mobile)await b.tap();else await b.click();
   result.autoHunt=await f.evaluate(()=>autoHunt);
   if(!result.autoHunt)throw Error('auto hunt did not activate');
  }
  let out;
  const began=Date.now();
  for(let i=0;i<140&&Date.now()-began<75000;i++){
   try{out=await f.evaluate(({wantFail})=>{
    // Run the same fixed-step combat loop faster than wall clock. Render several
    // actual canvas frames per batch to exercise art/effects, then yield to UI.
    for(let j=0;j<360&&!paused&&!blocked;j++){if(wantFail&&t>6)keys.delete('ArrowRight');step(.012);if(j%120===0)draw();if(!wantFail&&dungeonComplete()&&exitButton)break}
    return {time:+t.toFixed(2),hp:p.hp,kills:count,bp:earned,bossHP:finalBoss.hp,midHP:mid.hp,remaining:remainingFoes(foes),won:dungeonComplete(),paused,blocked,autoHunt,x:Math.round(p.x),bossCount:foes.filter(x=>x.i===8).length,ultimateAt,frameErrors};
   },{wantFail})}catch(e){if(/detached|discarded|destroyed|closed/.test(e.message)&&out)break;throw e}
   if(out.paused||out.blocked||(!wantFail&&out.won))break;
   if(i%10===0)await pg.waitForTimeout(10);
  }
  result.battle=out;
  if(signature&&!(out?.ultimateAt>0))throw Error("equipped guardian was not cast during combat");
  if(out?.won&&!out.paused){
   const exit=field.getByRole('button',{name:'모험 종료하기',exact:true});
   await exit.click({timeout:10000});
   const confirm=field.getByRole('button',{name:/그래도 종료/});
   if(await confirm.isVisible())await confirm.click();
  }
  const panel=pg.locator('.result-scroll[aria-label="전투 결과"]');
  await panel.waitFor({state:'visible',timeout:12000});
  const h=panel.locator('h1');result.resultTitle=await h.innerText();
  // The animated Skip button may disappear between visibility check and click.
  await panel.evaluate(p=>{const skip=p.querySelector('.fn-skip');if(skip&&!skip.hidden&&!skip.disabled)skip.click()});
  await pg.waitForFunction(()=>!resultBalanceHold,null,{timeout:15000});
  result.summary=await panel.innerText();
  if(process.env.QA_GRADE==='normal'&&scenario==='boss'){result.gear=await pg.evaluate(()=>({rewards:state.gearRewards,pity:records.gearPity?.[state.mapStage],owned:records.gearOwned}));if(!result.gear.rewards?.length||(!result.gear.pity&&!result.gear.rewards.some(x=>x.gear||x.duplicate)))throw Error('equipment loot/pity missing');}
  if(scenario==='boss'&&process.env.QA_GRADE==='normal'){
   result.missions=await pg.evaluate(()=>({day:records.villageMissions?.day,week:records.villageMissions?.week}));
   if(result.missions.day?.gearWins!==1||result.missions.day?.gearStage!==n||result.missions.week?.gearWins!==1)throw Error('normal boss mission progress missing');
  }
  await panel.locator('.fn-portrait img').evaluate(img=>img.decode().catch(()=>{}));
  result.art=await panel.locator('.fn-portrait img, .fn-portrait canvas').evaluateAll(els=>els.map(e=>({alt:e.alt||e.getAttribute('aria-label'),src:e.getAttribute('src'),width:e.naturalWidth||e.width,height:e.naturalHeight||e.height,visible:!e.hidden})));
  result.dimensions=await pg.evaluate(()=>{const panel=document.querySelector('.result-scroll'),dialog=document.querySelector('#dialog'),action=document.querySelector('.fn-actions');return {width:innerWidth,height:innerHeight,documentWidth:document.documentElement.scrollWidth,panelWidth:panel.clientWidth,panelScroll:panel.scrollWidth,dialogWidth:dialog.clientWidth,dialogScroll:dialog.scrollWidth,actionsWidth:action.clientWidth,actionsScroll:action.scrollWidth}});
  result.progress=await pg.evaluate(()=>({part:state.demovePart,cleared:DumiDemove.best(records,state.mapStage,state.demovePart,state.difficulty)>0}));if(result.progress.cleared===wantFail)throw Error('submap completion record mismatch');
  result.ledger=await pg.evaluate(()=>({finalBP:Number(records.bp)||0,runBP:records.runs?.[0]?.bp,forestLootBP:state.forestLootBP,purses:Number(state.treasures?.[0])||0}));
  result.finalBP=result.ledger.finalBP;
  const {runBP,forestLootBP,purses}=result.ledger,extra=result.finalBP-10000-runBP;
  if(!Number.isSafeInteger(runBP)||runBP!==forestLootBP||extra<purses*5000||extra>purses*10000)throw Error('BP settlement mismatch '+JSON.stringify(result.ledger));
  if(result.portrait&&result.portrait.scrollWidth>result.portrait.width+2)throw Error('portrait horizontal overflow');
  if(missing.size)throw Error('missing local resources '+[...missing].join(', '));
  result.expectedResult=wantFail?'FAILED':'CLEAR!';
  result.status=result.resultTitle===result.expectedResult&&result.art.some(a=>a.visible&&a.width>0&&a.height>0)&&result.dimensions.documentWidth<=result.dimensions.width+2&&result.dimensions.panelScroll<=result.dimensions.panelWidth+2&&result.dimensions.actionsScroll<=result.dimensions.actionsWidth+2&&!errors.length?'PASS':'CHECK';
  if(process.env.QA_SCREENSHOTS==='1'){mkdirSync(path.join(root,'qa-screenshots'),{recursive:true});await pg.screenshot({path:path.join(root,'qa-screenshots',n+'-'+scenario+'-'+device+'.png')})}
  await pg.locator('#mainMenu').click({timeout:10000});
  await pg.waitForFunction(()=>mode==='ready',null,{timeout:8000});
  result.returned=true;
  if(!result.returned)result.status='CHECK';
 }catch(e){result.error=e.message.slice(0,400);if(pg)result.diagnostic=await pg.evaluate(()=>({mode:typeof mode==='undefined'?null:mode,entered:window.DumiSave?.hasEntered(),town:window.__dumiTownEntered,arriving:window.__dumiTownArriving,dialogs:[...document.querySelectorAll('dialog[open]')].map(x=>x.id),level:typeof records!=='undefined'?DumiRecords.journey(records).level:null})).catch(()=>null);if(pg&&process.env.QA_SCREENSHOTS==='1'){mkdirSync(path.join(root,'qa-screenshots'),{recursive:true});await pg.screenshot({path:path.join(root,'qa-screenshots',n+'-'+scenario+'-'+device+'-error.png')}).catch(()=>{})}}
 finally{result.errors=errors;result.missing=[...missing];result.externalBlocked=[...external];write(result);await cx.close()}
 return result;
}
async function mobileUI(browser,origin){
 const result={scenario:'mobile-ui-regression',device:'mobile',profile:'QA-RECEIPT',status:'ERROR'};
 const cx=await browser.newContext({viewport:{width:360,height:420},deviceScaleFactor:1,isMobile:true,hasTouch:true,userAgent:'Mozilla/5.0 (Linux; Android 13; Pixel 7) AppleWebKit/537.36 Chrome/130.0.0.0 Mobile Safari/537.36'});
 let pg;
 try{
  await cx.route('**/*',r=>r.request().url().startsWith(origin+'/')?r.continue():r.abort());
  await cx.addInitScript(()=>{if(location.pathname==='/game/'&&!localStorage.getItem('dumi-adventure-records-v1'))localStorage.setItem('dumi-adventure-records-v1',JSON.stringify({version:1,journeyXP:0,bp:10000,firstForestQuest:'done',firstGuardianLesson:'done',firstForestGuideDone:true,adventureWelcomeSeen:true,forestStarterSaved:true,clearedStages:1}))});
  pg=await cx.newPage();await pg.goto(origin+'/game/',{waitUntil:'domcontentloaded'});
  await pg.locator('#accountGuest').click({timeout:20000});
  await pg.waitForFunction(()=>window.DumiSave.hasEntered()&&!window.DumiSave.isBusy()&&window.__dumiTownEntered&&!window.__dumiTownArriving,null,{timeout:22000});
  const dialog=pg.locator('.localTalk.quests[open]'),next=dialog.getByRole('button',{name:'보상 받기',exact:true});
  await next.click({timeout:18000});
  await dialog.getByText('첫 퀘스트 완료!',{exact:true}).waitFor();
  result.receipt=await dialog.evaluate(d=>({width:d.clientWidth,scrollWidth:d.scrollWidth,height:d.clientHeight,scrollHeight:d.scrollHeight,touch:getComputedStyle(d).touchAction,gifts:[...d.querySelectorAll('.startGift')].map(g=>{const small=g.querySelector('small').getBoundingClientRect(),b=g.querySelector('b').getBoundingClientRect();return {separate:small.bottom<=b.top+1,label:g.querySelector('small').textContent,value:g.querySelector('b').textContent}})}));
  const cdp=await cx.newCDPSession(pg),box=await dialog.boundingBox();const x=Math.round(box.x+box.width/2),y=Math.round(box.y+box.height*.75);
  await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});
  for(let i=1;i<=12;i++){await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x,y:y-i*12}]});await pg.waitForTimeout(20)}
  await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await pg.waitForTimeout(300);
  result.receipt.scrollTop=await dialog.evaluate(d=>d.scrollTop);
  if(process.env.QA_SCREENSHOTS==='1'){mkdirSync(path.join(root,'qa-screenshots'),{recursive:true});await pg.screenshot({path:path.join(root,'qa-screenshots','mobile-first-quest.png')})}
  await dialog.locator('[data-later]').click();
  await dialog.getByText('첫 장비 획득',{exact:true}).waitFor();
  await dialog.locator('.bye').click();
  await pg.evaluate(()=>openRecords('collection'));
  await pg.locator('#heroLedger').waitFor({state:'visible'});
  result.career=await pg.evaluate(()=>{const d=document.querySelector('#dialog'),head=document.querySelector('body>header'),key=[...d.querySelectorAll('.career-skills kbd')].find(x=>x.textContent.trim()==='자동');if(!key)throw Error('automatic skill badge missing');const r=document.createRange();r.selectNodeContents(key);let t=r.getBoundingClientRect(),b=key.getBoundingClientRect();return {top:d.getBoundingClientRect().top,headerBottom:head.getBoundingClientRect().bottom,bottom:d.getBoundingClientRect().bottom,viewport:innerHeight,keyInside:t.left>=b.left-1&&t.right<=b.right+1&&t.top>=b.top-1&&t.bottom<=b.bottom+1,nowrap:getComputedStyle(key).whiteSpace,scrollHeight:d.scrollHeight,height:d.clientHeight,scrollWidth:d.scrollWidth,width:d.clientWidth}});
  if(process.env.QA_SCREENSHOTS==='1')await pg.screenshot({path:path.join(root,'qa-screenshots','mobile-career.png')});
  result.status=result.receipt.gifts.length===2&&result.receipt.gifts.every(x=>x.separate)&&result.receipt.scrollWidth<=result.receipt.width+2&&(result.receipt.scrollHeight<=result.receipt.height+2||result.receipt.scrollTop>0)&&result.career.top>=result.career.headerBottom-2&&result.career.bottom<=result.career.viewport+2&&result.career.keyInside&&result.career.nowrap==='nowrap'&&result.career.scrollWidth<=result.career.width+2?'PASS':'CHECK';
 }catch(e){result.error=e.message.slice(0,400)}finally{write(result);await cx.close()}return result
}
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;
 const browser=await chromium.launch({headless:true,executablePath:process.env.QA_CHROMIUM||undefined,args:['--disable-dev-shm-usage','--disable-background-timer-throttling','--disable-renderer-backgrounding','--disable-backgrounding-occluded-windows']});
 let bad=0;
 try{
  if(process.env.QA_UI_ONLY==='1'){const ui=await mobileUI(browser,origin);if(ui.status!=='PASS')process.exitCode=1;return}
  const start=Number(process.env.QA_START||0),end=Number(process.env.QA_END||40);
  const patterns=(process.env.QA_CASES||'hunt:desktop,part2:desktop,part3:desktop,boss:desktop,boss:mobile,failure:mobile').split(',').map(s=>s.split(':'));
  for(let n=start;n<=end;n++)for(const [scenario,device] of patterns){const result=await run(browser,origin,n,scenario,device);if(result.status!=='PASS')bad++}
 }finally{await browser.close();server.close()}
 if(bad)process.exitCode=1;
})().catch(e=>{console.error(e);server.close();process.exitCode=1});
