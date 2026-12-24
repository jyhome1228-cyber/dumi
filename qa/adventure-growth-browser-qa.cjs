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
  await ctx.addInitScript(()=>{if(location.pathname!=='/game/')return;let key='dumi-adventure-records-v1';if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify({version:1,journeyXP:59*330000,levelStats:{hp:20,atk:35,def:4},clearedStages:5,selectedStage:0,selectedDifficulty:'normal',bp:80000,forestStarterSaved:true,firstForestQuest:'claimed',firstGuardianLesson:'done',firstForestGuideDone:true,adventureWelcomeSeen:true,careerArtSeen:3,careerNoticeSeen:3,huntTimes:{'0-normal':100},stageTimes:{0:100,1:100,2:100,40:100},gearOwned:{'sprout-wand':true,defense0:true,defense5:true},gearSlots:{},gearRanks:{},fieldBag:{}}))});
  await page.goto(origin+'/game/',{waitUntil:'domcontentloaded'});await page.locator('#accountGuest').click({timeout:20000});await page.waitForFunction(()=>window.DumiSave.hasEntered()&&!window.DumiSave.isBusy()&&window.__dumiTownEntered&&!window.__dumiTownArriving,null,{timeout:22000});

  const dialog=page.locator('.localTalk.quests[open]'),eq=page.locator('#du-equipment');
  const journal=page.locator('.questActions .questTab').first();
  const openGuide=async()=>{await journal.click();await dialog.locator('[data-category="growth"]').click();await dialog.locator('[data-task^="growth:"]').click()};
  const claim=async()=>{await dialog.getByRole('button',{name:'보상 받기',exact:true}).click();await dialog.getByRole('button',{name:'다음 성장 목표',exact:true}).waitFor()};
  const dims=async()=>dialog.evaluate(d=>({viewport:innerWidth,width:d.clientWidth,scroll:d.scrollWidth,height:d.clientHeight,bottom:d.getBoundingClientRect().bottom,viewportH:innerHeight}));
  await openGuide();assert((await dialog.innerText()).includes('첫 장비 획득'));
  assert.equal(await dialog.locator('.quest-loot img').evaluateAll(async els=>{await Promise.all(els.map(x=>x.decode()));return els.every(x=>x.naturalWidth>0)}),true);
  const dimensions=await dims();assert(dimensions.scroll<=dimensions.width+1&&dimensions.bottom<=dimensions.viewportH+1);
  if(process.env.QA_SCREENSHOTS)await page.screenshot({path:'/tmp/dumi-growth-quest-'+label+'.png'});
  await claim();assert.equal(await page.evaluate(()=>records.fieldBag.drop01),1);
  await dialog.getByRole('button',{name:'다음 성장 목표',exact:true}).click();
  assert((await dialog.innerText()).includes('장비 장착'));
  await dialog.getByRole('button',{name:'장비창 열기',exact:true}).click();
  await eq.waitFor({state:'visible'});assert((await eq.locator('.eq-detail').innerText()).includes('새싹 지팡이'));
  await eq.getByRole('button',{name:'장착',exact:true}).click();
  assert.equal(await page.evaluate(()=>records.gearSlots.weapon),'sprout-wand');
  await eq.getByRole('button',{name:'닫기',exact:true}).click();
  await openGuide();await claim();await dialog.getByRole('button',{name:'다음 성장 목표',exact:true}).click();
  assert((await dialog.innerText()).includes('첫 장비 +1 강화'));
  await dialog.getByRole('button',{name:'장비창 열기',exact:true}).click();
  await eq.waitFor({state:'visible'});await eq.getByRole('button',{name:'강화하기',exact:true}).click();
  {const forge=page.locator('#du-equipment-forge');await forge.waitFor({state:'visible'});assert.match(await forge.innerText(),/50%/);await page.evaluate(()=>{window.qaForgeRandom=Math.random;Math.random=()=>0});await forge.getByRole('button',{name:'강화 시도',exact:true}).click();await page.evaluate(()=>{Math.random=window.qaForgeRandom;delete window.qaForgeRandom});await forge.locator('.forge-result.success').waitFor({state:'visible'});assert.match(await forge.innerText(),/강화 성공!/);await forge.getByRole('button',{name:'닫기',exact:true}).click();}

  assert.equal(await page.evaluate(()=>records.gearRanks['sprout-wand']),1);
  await eq.getByRole('button',{name:'닫기',exact:true}).click();await openGuide();
  await claim();await dialog.getByRole('button',{name:'다음 성장 목표',exact:true}).click();
  assert((await dialog.innerText()).includes('노멀 이상 보스 토벌'));
  await claim();await dialog.getByRole('button',{name:'다음 성장 목표',exact:true}).click();
  assert((await dialog.innerText()).includes('장비 2세트 효과 활성화'));
  await dialog.getByRole('button',{name:'장비창 열기',exact:true}).click();
  await eq.waitFor({state:'visible'});assert((await eq.locator('.eq-detail').innerText()).includes('새싹 투구'));
  await eq.getByRole('button',{name:'장착',exact:true}).click();await eq.getByRole('button',{name:'닫기',exact:true}).click();
  await openGuide();await claim();assert.equal(await page.evaluate(()=>records.villageMissions.growthClaims),31);
  await dialog.getByRole('button',{name:'다음 성장 목표',exact:true}).click();
  assert((await dialog.innerText()).includes('CHAPTER 01'));await dialog.locator('[data-missions]').click();
  await dialog.locator('[data-category="daily"]').click();
  const dt=dialog.locator('[data-task^="day"][data-task$="8"]');await dt.click();
  assert((await dialog.innerText()).includes('첫 토벌 맵 제작재료'));
  await dialog.locator('.bye').click();
  // Feed production mission hook with one final boss completion; actual battle is
  // separately covered by forest-browser-qa.cjs, not claimed as manual play here.
  await page.evaluate(()=>{VillageMissions.run(records,{mapStage:40,kills:39,difficulty:'normal'},'cleared');DumiRecords.save(gameStorage,records)});
  await journal.click();await dialog.locator('[data-category="daily"]').click();await dt.click();
  assert((await dialog.innerText()).includes('차원 소용돌이'));await dialog.getByRole('button',{name:'보상 받기',exact:true}).click();
  assert.equal(await page.evaluate(()=>records.fieldBag.drop30),2);
  assert.equal(await page.evaluate(()=>records.fieldBag.def1),3); // two stones from set quest + one from daily
  assert.equal(await page.evaluate(()=>DumiRecords.read(gameStorage).villageMissions.growthClaims),31);
  assert.equal(await page.evaluate(()=>records.bp),79900);
  await dialog.getByRole('button',{name:'확인',exact:true}).click();await dialog.locator('[data-category="daily"]').click();await dt.click();
  assert((await dialog.innerText()).includes('수령 완료'));
  assert.deepEqual(errors,[]);
  await ctx.close();console.log(JSON.stringify({device:label,status:'PASS',dimensions}));
 }}finally{await browser.close();server.close()}
})().catch(e=>{console.error(e);server.close();process.exitCode=1});
