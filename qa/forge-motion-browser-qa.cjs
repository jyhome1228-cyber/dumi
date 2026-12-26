const {chromium}=require('playwright'),{createServer}=require('node:http'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..');
const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.webp':'image/webp','.png':'image/png','.svg':'image/svg+xml','.json':'application/json','.mp3':'audio/mpeg'};
const server=createServer((req,res)=>{try{let file=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));if(!file.startsWith(root+path.sep))throw Error();if(fs.statSync(file).isDirectory())file=path.join(file,'index.html');res.writeHead(200,{'Content-Type':types[path.extname(file)]||'application/octet-stream'});res.end(fs.readFileSync(file))}catch{res.writeHead(404);res.end()}});
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;
 const browser=await chromium.launch({headless:true,executablePath:process.env.QA_CHROMIUM||undefined,args:['--no-sandbox','--disable-dev-shm-usage']});
 try{
 for(const [label,v] of [['desktop',{width:1365,height:900}],['mobile',{width:390,height:844}]]){
  const ctx=await browser.newContext({viewport:v,isMobile:label==='mobile',hasTouch:label==='mobile',deviceScaleFactor:1});const page=await ctx.newPage(),errors=[],missing=new Set();
  page.on('pageerror',e=>errors.push(e.message));page.on('response',r=>{if(r.status()>=400&&r.url().includes('assets/gear'))missing.add(r.url())});
  await ctx.route('**/*',r=>r.request().url().startsWith(origin)?r.continue():r.abort());
  await ctx.addInitScript(()=>{if(location.pathname!=='/game/')return;let key='dumi-adventure-records-v1';if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify({version:1,journeyXP:59*330000,levelStats:{hp:20,atk:35,def:4},clearedStages:5,selectedStage:0,selectedDifficulty:'normal',bp:10000,forestStarterSaved:true,firstForestQuest:'paid',firstGuardianLesson:'done',firstForestGuideDone:true,adventureWelcomeSeen:true,careerArtSeen:3,careerNoticeSeen:3,huntTimes:{'0-normal':100},stageTimes:{0:100,1:100,2:100,40:100},gearOwned:{'sprout-wand':true,attack0:true,defense0:true,defense5:true},gearSlots:{attack:'attack0',defense:'defense0'},gearRanks:{defense5:8},fieldBag:{drop01:30,atk1:20,drop30:40,def1:20}}))});
  await page.goto(origin+'/game/',{waitUntil:'domcontentloaded'});await page.locator('#accountGuest').click({timeout:20000});await page.waitForFunction(()=>window.DumiSave.hasEntered()&&!window.DumiSave.isBusy()&&window.__dumiTownEntered&&!window.__dumiTownArriving,null,{timeout:22000});
  await page.locator('button[data-open="equipment"][data-menu-label]').click({timeout:15000});
  const dialog=page.locator('#du-equipment');await dialog.waitFor({state:'visible'});
  await dialog.getByRole('button',{name:'강화하기',exact:true}).click();
  const forge=page.locator('#du-equipment-forge');
  await forge.waitFor({state:'visible'});
  const panel=await forge.evaluate(d=>({width:d.clientWidth,bounds:d.getBoundingClientRect().toJSON(),vw:innerWidth,vh:innerHeight,overflow:d.scrollWidth>d.clientWidth,stats:getComputedStyle(d.querySelector('.forge-stats')).backgroundColor,cost:getComputedStyle(d.querySelector('.forge-cost')).backgroundColor,statColor:getComputedStyle(d.querySelector('.forge-stats>div span')).color,art:d.querySelector('.forge-art').naturalWidth}));
  assert(panel.art>0);assert(!panel.overflow);assert(panel.bounds.y>=0&&panel.bounds.bottom<=panel.vh+1);assert.equal(panel.stats,'rgba(0, 0, 0, 0)');assert.equal(panel.cost,'rgb(8, 39, 31)');
  const before=await page.evaluate(()=>({bp:records.bp,n:records.fieldBag.atk1,rank:records.gearRanks['sprout-wand']||0}));
  await page.evaluate(()=>{window.qaForgeRandom=Math.random;Math.random=()=>0});
  await forge.getByRole('button',{name:'강화 시도',exact:true}).click();assert.equal(await forge.getAttribute('data-state'),'charging');assert(await forge.getByRole('button',{name:'닫기',exact:true}).isDisabled());assert(await forge.getByRole('button',{name:'강화 중…',exact:true}).isDisabled());
  await page.keyboard.press('Escape');assert(await forge.isVisible());
  await forge.locator('.forge-result.success').waitFor({state:'visible'});
  await page.evaluate(()=>{Math.random=window.qaForgeRandom;delete window.qaForgeRandom});
  assert.match(await forge.innerText(),/강화 성공!/);assert.equal(await page.evaluate(()=>records.gearRanks['sprout-wand']),before.rank+1);assert.equal(await page.evaluate(()=>records.fieldBag.atk1),before.n-1);assert.equal(await page.evaluate(()=>records.bp),before.bp-100);
  if(process.env.QA_SCREENSHOTS)await page.screenshot({path:'/tmp/dumi-motion-success-'+label+'.png',timeout:5000,animations:'disabled'}).catch(e=>console.log('screenshot unavailable '+e.message));
  await forge.getByRole('button',{name:'다시 강화',exact:true}).click();
  await page.evaluate(()=>{window.qaForgeRandom=Math.random;Math.random=()=>.75});
  await forge.getByRole('button',{name:'강화 시도',exact:true}).click();await forge.locator('.forge-result.failed').waitFor({state:'visible'});
  await page.evaluate(()=>{Math.random=window.qaForgeRandom;delete window.qaForgeRandom});
  assert.equal(await page.evaluate(()=>records.gearRanks['sprout-wand']),before.rank+1);assert.equal(await page.evaluate(()=>records.fieldBag.atk1),before.n-2);assert.equal(await page.evaluate(()=>records.bp),before.bp-250);assert.match(await forge.innerText(),/현재 강화 단계 유지/);
  if(process.env.QA_SCREENSHOTS)await page.screenshot({path:'/tmp/dumi-motion-fail-'+label+'.png',timeout:5000,animations:'disabled'}).catch(e=>console.log('screenshot unavailable '+e.message));
  assert.deepEqual(errors,[]);console.log(JSON.stringify({device:label,status:'PASS',panel,success:true,fail:true,singleCommit:true}));
  await ctx.close()
 }
 }finally{await browser.close();server.close()}
})().catch(e=>{console.error(e);server.close();process.exitCode=1});
