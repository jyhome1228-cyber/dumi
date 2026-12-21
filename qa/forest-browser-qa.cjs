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
 const mobile=device==='mobile',wantFail=scenario==='failure',route=scenario==='hunt'?'hunt':'boss',grade=wantFail?'legend':'easy';
 const viewport=mobile?{width:844,height:390}:{width:1365,height:900};
 const cx=await browser.newContext({viewport,deviceScaleFactor:1,isMobile:mobile,hasTouch:mobile,reducedMotion:'no-preference',userAgent:mobile?'Mozilla/5.0 (Linux; Android 13; Pixel 7) AppleWebKit/537.36 Chrome/130.0.0.0 Mobile Safari/537.36':undefined});
 const errors=[],missing=new Set(),external=new Set(),result={stage:n,scenario,device,grade,route,status:'ERROR'};
 let pg;
 try{
  await cx.route('**/*',r=>{const u=r.request().url();if(u.startsWith(origin+'/'))return r.continue();external.add(new URL(u).hostname);return r.abort()});
  await cx.addInitScript(({n,wantFail,grade})=>{
   if(location.pathname!=='/game/')return;
   const key='dumi-adventure-records-v1';
   if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify({version:1,journeyXP:wantFail?0:59*330000,levelStats:wantFail?{}:{hp:20,atk:35,def:4},clearedStages:5,selectedStage:n,selectedDifficulty:grade,bp:10000,forestStarterSaved:true,firstForestQuest:'paid',firstGuardianLesson:'done',huntTimes:{[n+'-easy']:100}}));
  },{n,wantFail,grade});
  pg=await cx.newPage();
  pg.on('pageerror',e=>errors.push(e.message));
  pg.on('console',m=>{if(m.type()==='error'&&!/ERR_FAILED|ERR_ABORTED|ERR_BLOCKED|Failed to load resource|Firebase/.test(m.text()))errors.push(m.text().slice(0,350))});
  pg.on('response',r=>{if(r.status()>=400&&r.url().startsWith(origin+'/'))missing.add(new URL(r.url()).pathname)});
  await pg.goto(origin+'/game/',{waitUntil:'domcontentloaded',timeout:25000});
  await pg.locator('#accountGuest').waitFor({state:'visible',timeout:20000});
  await pg.locator('#accountGuest').click();
  await pg.waitForFunction(()=>window.DumiSave.hasEntered()&&!window.DumiSave.isBusy()&&window.__dumiTownEntered&&!window.__dumiTownArriving,null,{timeout:22000});
  await pg.evaluate(({n,grade})=>{
   if(!['127.0.0.1','localhost'].includes(location.hostname))throw Error('Local QA fixture only');
   // Existing unlock permission is overridden ONLY in this isolated test page.
   window.DumiSave.developerDungeonAccess=()=>true;
   openRouteAtlas(n,grade);
  },{n,grade});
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
  result.entry=await f.evaluate(()=>({stage:routeId,huntOnly,grade:difficulty,level:heroLv,hp:p.hp,mobs:foes.length,finalHP:finalBoss.hp,midHP:mid.hp,mobileBattle,canvas:[canvas.width,canvas.height],assetDimensions:art.map(img=>img?[img.naturalWidth||img.width,img.naturalHeight||img.height]:null),requiredArt:[0,1,2,3,4,5,8].every(i=>art[i]&&(art[i].naturalWidth||art[i].width)>0),viewport:{width:innerWidth,height:innerHeight,scrollWidth:document.documentElement.scrollWidth}}));
  if(result.entry.stage!==n||result.entry.huntOnly!==(route==='hunt')||result.entry.mobileBattle!==mobile||!result.entry.requiredArt)throw Error('entry stage, route, device or required artwork mismatch');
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
    return {time:+t.toFixed(2),hp:p.hp,kills:count,bp:earned,bossHP:finalBoss.hp,midHP:mid.hp,remaining:remainingFoes(foes),won:dungeonComplete(),paused,blocked,autoHunt,x:Math.round(p.x),bossCount:foes.filter(x=>x.i===8).length,frameErrors};
   },{wantFail})}catch(e){if(/detached|discarded|destroyed|closed/.test(e.message)&&out)break;throw e}
   if(out.paused||out.blocked||(!wantFail&&out.won))break;
   if(i%10===0)await pg.waitForTimeout(10);
  }
  result.battle=out;
  if(out?.won&&!out.paused){
   const exit=field.getByRole('button',{name:'던전 종료하기',exact:true});
   await exit.click({timeout:10000});
   const confirm=field.getByRole('button',{name:/그래도 종료/});
   if(await confirm.isVisible())await confirm.click();
  }
  const panel=pg.locator('.result-scroll[aria-label="Dungeon results"]');
  await panel.waitFor({state:'visible',timeout:12000});
  const h=panel.locator('h1');result.resultTitle=await h.innerText();
  const skip=panel.getByRole('button',{name:'Skip',exact:true});
  if(await skip.isVisible())await skip.click();
  await pg.waitForTimeout(200);
  result.summary=await panel.innerText();
  await panel.locator('.fn-portrait img').evaluate(img=>img.decode().catch(()=>{}));
  result.art=await panel.locator('.fn-portrait img, .fn-portrait canvas').evaluateAll(els=>els.map(e=>({alt:e.alt||e.getAttribute('aria-label'),src:e.getAttribute('src'),width:e.naturalWidth||e.width,height:e.naturalHeight||e.height,visible:!e.hidden})));
  result.dimensions=await pg.evaluate(()=>{const panel=document.querySelector('.result-scroll'),dialog=document.querySelector('#dialog'),action=document.querySelector('.fn-actions');return {width:innerWidth,height:innerHeight,documentWidth:document.documentElement.scrollWidth,panelWidth:panel.clientWidth,panelScroll:panel.scrollWidth,dialogWidth:dialog.clientWidth,dialogScroll:dialog.scrollWidth,actionsWidth:action.clientWidth,actionsScroll:action.scrollWidth}});
  result.finalBP=await pg.evaluate(()=>Number(records.bp)||0);
  result.expectedResult=wantFail?'DUNGEON FAILED':'DUNGEON CLEAR';
  result.status=result.resultTitle===result.expectedResult&&result.art.some(a=>a.visible&&a.width>0&&a.height>0)&&result.dimensions.documentWidth<=result.dimensions.width+2&&result.dimensions.panelScroll<=result.dimensions.panelWidth+2&&result.dimensions.actionsScroll<=result.dimensions.actionsWidth+2&&!errors.length?'PASS':'CHECK';
  if(process.env.QA_SCREENSHOTS==='1'){mkdirSync(path.join(root,'qa-screenshots'),{recursive:true});await pg.screenshot({path:path.join(root,'qa-screenshots',n+'-'+scenario+'-'+device+'.png')})}
  await pg.getByRole('button',{name:'Return to Town',exact:true}).click({timeout:10000});
  await pg.waitForFunction(()=>mode==='ready',null,{timeout:8000});
  result.returned=true;
  if(!result.returned)result.status='CHECK';
 }catch(e){result.error=e.message.slice(0,400);if(pg&&process.env.QA_SCREENSHOTS==='1'){mkdirSync(path.join(root,'qa-screenshots'),{recursive:true});await pg.screenshot({path:path.join(root,'qa-screenshots',n+'-'+scenario+'-'+device+'-error.png')}).catch(()=>{})}}
 finally{result.errors=errors;result.missing=[...missing];result.externalBlocked=[...external];write(result);await cx.close()}
 return result;
}
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;
 const browser=await chromium.launch({headless:true,executablePath:process.env.QA_CHROMIUM||undefined,args:['--disable-dev-shm-usage','--disable-background-timer-throttling','--disable-renderer-backgrounding','--disable-backgrounding-occluded-windows']});
 let bad=0;
 try{
  const start=Number(process.env.QA_START||0),end=Number(process.env.QA_END||40);
  const patterns=(process.env.QA_CASES||'hunt:desktop,boss:desktop,boss:mobile,failure:mobile').split(',').map(s=>s.split(':'));
  for(let n=start;n<=end;n++)for(const [scenario,device] of patterns){const result=await run(browser,origin,n,scenario,device);if(result.status!=='PASS')bad++}
 }finally{await browser.close();server.close()}
 if(bad)process.exitCode=1;
})().catch(e=>{console.error(e);server.close();process.exitCode=1});
