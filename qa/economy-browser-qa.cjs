const {chromium}=require('playwright'),{createServer}=require('node:http'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.webp':'image/webp','.png':'image/png','.svg':'image/svg+xml','.json':'application/json'};
const server=createServer((req,res)=>{try{let f=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));if(!f.startsWith(root+path.sep))throw Error();if(fs.statSync(f).isDirectory())f=path.join(f,'index.html');res.writeHead(200,{'Content-Type':types[path.extname(f)]||'application/octet-stream'});res.end(fs.readFileSync(f))}catch{res.writeHead(404);res.end()}});
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;
 const browser=await chromium.launch({headless:true,executablePath:process.env.QA_CHROMIUM||undefined,args:['--no-sandbox','--disable-dev-shm-usage']});
 try{for(const [label,v] of [['desktop',{width:1365,height:900}],['mobile',{width:390,height:844}]]){
  const ctx=await browser.newContext({viewport:v,isMobile:label==='mobile',hasTouch:label==='mobile',deviceScaleFactor:1,reducedMotion:'reduce'});
  const page=await ctx.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
  await ctx.route('**/*',r=>r.request().url().startsWith(origin)?r.continue():r.abort());
  await ctx.addInitScript(()=>{if(location.pathname!=='/game/')return;let key='dumi-adventure-records-v1';if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify({version:1,journeyXP:59*330000,levelStats:{hp:20,atk:35,def:4},clearedStages:5,selectedStage:0,selectedDifficulty:'normal',bp:80000,forestStarterSaved:true,firstForestQuest:'paid',firstGuardianLesson:'done',firstForestGuideDone:true,adventureWelcomeSeen:true,careerArtSeen:3,careerNoticeSeen:3,huntTimes:{'0-normal':100},stageTimes:{0:100,1:100,2:100,40:100},gearOwned:{'sprout-wand':true,defense5:true},gearSlots:{},gearRanks:{defense5:8},fieldBag:{drop01:10,drop30:40}}))});
  await page.goto(origin+'/game/',{waitUntil:'domcontentloaded'});await page.locator('#accountGuest').click({timeout:20000});await page.waitForFunction(()=>window.DumiSave.hasEntered()&&!window.DumiSave.isBusy()&&window.__dumiTownEntered&&!window.__dumiTownArriving,null,{timeout:22000});
  await page.locator('[data-open="luck"]').click({timeout:10000});
  const intro=page.getByRole('button',{name:'행운 뽑기 열기',exact:true});if(await intro.isVisible())await intro.click();
  const d=page.locator('#forestLuck');await d.waitFor({state:'visible',timeout:10000});
  const dims=await d.evaluate(el=>({viewport:innerWidth,width:el.clientWidth,scroll:el.scrollWidth,height:el.clientHeight,bottom:el.getBoundingClientRect().bottom,viewportH:innerHeight}));
  assert(dims.scroll<=dims.width+1&&dims.bottom<=dims.viewportH+1);
  assert.equal(await d.locator('#luckRegion option').count(),8);
  assert.equal(await d.locator('#luckRegionText').innerText(),'태초의 숲');
  assert.equal(await d.locator('#luckGearText').innerText(),'새싹 지팡이');
  await page.evaluate(()=>{const draw=DumiEconomy.draw;DumiEconomy.draw=(r,m,region,stage,count,c)=>draw(r,m,region,stage,count,c,()=>.6)});
  await d.getByRole('button',{name:'5회 · 5,000 BP',exact:true}).click();
  await page.waitForFunction(()=>!DumiRecords.rewardPending()&&records.bp===75000);
  assert.equal(await d.locator('.batch>div').count(),5);assert.equal(await page.evaluate(()=>records.fieldBag.atk1),10);
  assert.equal(await d.locator('.batch img').evaluateAll(async els=>{await Promise.all(els.map(x=>x.decode()));return els.every(x=>x.naturalWidth>0)}),true);
  assert((await d.locator('.luck-pity').innerText()).includes('5/100'));
  if(process.env.QA_SCREENSHOTS)await page.screenshot({path:'/tmp/dumi-luck-batch-'+label+'.png'});
  await d.getByRole('button',{name:'장비 강화하기',exact:true}).click();const eq=page.locator('#du-equipment');await eq.waitFor({state:'visible'});
  assert((await eq.locator('.eq-detail').innerText()).includes('새싹 지팡이'));
  await eq.getByRole('button',{name:'강화하기',exact:true}).click();
  {const forge=page.locator('#du-equipment-forge');await forge.waitFor({state:'visible'});assert.match(await forge.innerText(),/50%/);await page.evaluate(()=>{window.qaForgeRandom=Math.random;Math.random=()=>0});await forge.getByRole('button',{name:'강화 시도',exact:true}).click();await page.evaluate(()=>{Math.random=window.qaForgeRandom;delete window.qaForgeRandom});await forge.locator('.forge-result.success').waitFor({state:'visible'});assert.match(await forge.innerText(),/강화 성공!/);await forge.getByRole('button',{name:'닫기',exact:true}).click();}

  assert.equal(await page.evaluate(()=>records.gearRanks['sprout-wand']),1);assert.equal(await page.evaluate(()=>records.fieldBag.atk1),9);
  await eq.getByRole('button',{name:'닫기',exact:true}).click();await page.evaluate(()=>window.forestAlbum.luckyDraw());
  await d.locator('#luckRegion').selectOption('7');await d.locator('#luckGear').selectOption('40');
  await d.getByRole('button',{name:'고급 뽑기',exact:true}).click();
  await d.getByRole('button',{name:'고급 뽑기 · 10,000 BP',exact:true}).click();
  await page.waitForFunction(()=>!DumiRecords.rewardPending()&&records.bp===64900);
  assert.equal(await page.evaluate(()=>records.fieldBag.def3),2);
  assert.equal(await page.evaluate(()=>records.fieldBag.def1),2);
  assert.equal(await page.evaluate(()=>records.gearRanks.defense5),8);
  assert((await d.locator('.luck-pity').innerText()).includes('1/10'));
  if(process.env.QA_SCREENSHOTS)await page.screenshot({path:'/tmp/dumi-luck-premium-'+label+'.png'});
  await d.getByRole('button',{name:'장비 강화하기',exact:true}).click();await eq.waitFor({state:'visible'});assert((await eq.locator('.eq-detail').innerText()).includes('태고 수호의 인장'));
  assert.deepEqual(errors,[]);
  await ctx.close();
  console.log(JSON.stringify({device:label,status:'PASS',dims}));
 }}finally{await browser.close();server.close()}
})().catch(e=>{console.error(e);server.close();process.exitCode=1});
