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
  const item=page.locator('button[data-open="bag"][data-menu-label]'),menu=page.locator('button[data-open="equipment"][data-menu-label]');
  assert.equal(await item.evaluate(b=>b.nextElementSibling?.dataset.open),'equipment');
  const iBox=await item.boundingBox(),gBox=await menu.boundingBox();assert(iBox&&gBox&&gBox.x>iBox.x&&Math.abs(iBox.y-gBox.y)<4);
  await item.click({timeout:10000});await page.getByRole('button',{name:'보관함 열기',exact:true}).click({timeout:10000});const bag=page.locator('#dyumiBag');await bag.waitFor({state:'visible'});
  assert.equal((await bag.locator('nav button').allTextContents()).includes('장비'),false);
  assert.equal(await bag.locator('[data-item="sprout-wand"]').count(),0);
  assert.equal(await bag.locator('[data-item="drop01"]').count(),1);
  assert.equal(await bag.locator('[data-item="atk1"]').count(),1);
  assert.equal(await page.locator('#du-equipment').count(),0);
  await bag.locator('header button').click();await bag.waitFor({state:'detached'});
  await menu.click({timeout:10000});
  const dialog=page.locator('#du-equipment');await dialog.waitFor({state:'visible'});assert.equal(await page.locator('#dyumiBag').count(),0);
  await page.waitForFunction(()=>[...document.querySelectorAll('#du-equipment img')].every(x=>x.complete&&x.naturalWidth>0));
  assert.equal(await dialog.locator('#eq-region button').count(),8);
  assert(await dialog.locator('#eq-region button').evaluateAll(els=>els.every(el=>{const r=document.createRange();r.selectNodeContents(el);const t=r.getBoundingClientRect(),b=el.getBoundingClientRect();return t.top>=b.top&&t.bottom<=b.bottom&&t.left>=b.left-1&&t.right<=b.right+1})));
  const dimensions=await dialog.evaluate(d=>({width:d.clientWidth,scrollWidth:d.scrollWidth,top:d.getBoundingClientRect().top,bottom:d.getBoundingClientRect().bottom,viewport:innerHeight,main:d.querySelector('main').clientHeight,content:d.querySelector('main').scrollHeight,header:d.querySelector('header').getBoundingClientRect().height}));
  assert(dimensions.scrollWidth<=dimensions.width+1);assert(dimensions.top>=0&&dimensions.bottom<=dimensions.viewport+1);assert(dimensions.main>200);
  if(process.env.QA_SCREENSHOTS)await page.screenshot({path:'/tmp/dumi-equipment-'+label+'.png'});
  await dialog.getByRole('button',{name:'장착',exact:true}).click();
  assert.equal(await page.evaluate(()=>records.gearSlots.weapon),'sprout-wand');
  await dialog.getByRole('button',{name:'강화하기',exact:true}).click();
  {const forge=page.locator('#du-equipment-forge');await forge.waitFor({state:'visible'});assert.match(await forge.innerText(),/50%/);await page.evaluate(()=>{window.qaForgeRandom=Math.random;Math.random=()=>0});await forge.getByRole('button',{name:'강화 시도',exact:true}).click();await page.evaluate(()=>{Math.random=window.qaForgeRandom;delete window.qaForgeRandom});await forge.locator('.forge-result.success').waitFor({state:'visible'});assert.match(await forge.innerText(),/강화 성공!/);await forge.getByRole('button',{name:'닫기',exact:true}).click();}

  assert.equal(await page.evaluate(()=>records.gearRanks['sprout-wand']),1);
  assert.equal(await page.evaluate(()=>records.gearRanks.defense5),8);
  assert.equal(await page.evaluate(()=>records.bp),9900);
  let found=new Set();
  for(let region=0;region<8;region++){
   await dialog.locator('#eq-region button[data-region="'+region+'"]').click();
   await page.waitForFunction(()=>[...document.querySelectorAll('#du-equipment img')].every(x=>x.complete&&x.naturalWidth>0));
   const cards=await dialog.locator('.eq-card').evaluateAll(els=>els.map(x=>x.dataset.gearId));cards.forEach(x=>found.add(x));
   assert.equal(cards.length,region===0?6:5);
   assert(await dialog.evaluate(x=>x.scrollWidth<=x.clientWidth+1));
  }
  assert.equal(found.size,41);
  await dialog.locator('[data-gear-id="life-seal"]').click();
  await dialog.getByRole('button',{name:'장비 제작',exact:true}).click();
  assert.equal(await page.evaluate(()=>records.gearOwned['life-seal']),true);
  assert.equal(await page.evaluate(()=>records.bp),2900);
  await dialog.getByRole('button',{name:'강화하기',exact:true}).click();
  {const forge=page.locator('#du-equipment-forge');await forge.waitFor({state:'visible'});assert.match(await forge.innerText(),/50%/);await page.evaluate(()=>{window.qaForgeRandom=Math.random;Math.random=()=>0});await forge.getByRole('button',{name:'강화 시도',exact:true}).click();await page.evaluate(()=>{Math.random=window.qaForgeRandom;delete window.qaForgeRandom});await forge.locator('.forge-result.success').waitFor({state:'visible'});assert.match(await forge.innerText(),/강화 성공!/);await forge.getByRole('button',{name:'닫기',exact:true}).click();}

  assert.equal(await page.evaluate(()=>records.gearRanks['life-seal']),1);
  assert.equal(await page.evaluate(()=>records.bp),2660);
  await dialog.getByRole('button',{name:'장착',exact:true}).click();
  assert.equal(await page.evaluate(()=>records.gearSlots.relic),'life-seal');
  await dialog.getByRole('button',{name:'보유만',exact:true}).click();
  assert.equal(await dialog.locator('.eq-card').count(),1);
  if(process.env.QA_SCREENSHOTS)await page.screenshot({path:'/tmp/dumi-equipment-last-'+label+'.png'});
  // Open/close never charges. Failed attempt preserves rank, then insufficient stones disables action.
  const before=await page.evaluate(()=>({bp:records.bp,n:records.fieldBag.def1,rank:records.gearRanks['life-seal']}));
  await dialog.getByRole('button',{name:'강화하기',exact:true}).click();const forge=page.locator('#du-equipment-forge');
  await forge.waitFor({state:'visible'});assert.equal(await page.evaluate(()=>records.bp),before.bp);
  assert(await forge.evaluate(d=>d.scrollWidth<=d.clientWidth+1&&d.getBoundingClientRect().top>=0&&d.getBoundingClientRect().bottom<=innerHeight+1));
  if(process.env.QA_SCREENSHOTS)await page.screenshot({path:'/tmp/dumi-forge-'+label+'.png'});
  await forge.getByRole('button',{name:'닫기',exact:true}).click();assert.equal(await page.evaluate(()=>records.bp),before.bp);
  await dialog.getByRole('button',{name:'강화하기',exact:true}).click();await page.evaluate(()=>{window.qaForgeRandom=Math.random;Math.random=()=>.5});await forge.getByRole('button',{name:'강화 시도',exact:true}).click();await page.evaluate(()=>{Math.random=window.qaForgeRandom;delete window.qaForgeRandom});
  await forge.locator('.forge-result.failed').waitFor({state:'visible'});assert.match(await forge.innerText(),/강화 실패/);assert.equal(await page.evaluate(()=>records.gearRanks['life-seal']),before.rank);assert.equal(await page.evaluate(()=>records.fieldBag.def1),before.n-1);assert.equal(await page.evaluate(()=>records.bp),before.bp-360);
  await forge.getByRole('button',{name:'닫기',exact:true}).click();await page.evaluate(()=>{for(let i=1;i<=5;i++)records.fieldBag['def'+i]=0});
  await dialog.getByRole('button',{name:'강화하기',exact:true}).click();assert(await forge.getByRole('button',{name:'강화석 부족',exact:true}).isDisabled());await forge.getByRole('button',{name:'닫기',exact:true}).click();

  await dialog.getByRole('button',{name:'닫기',exact:true}).click();
  // Check every map's actual atlas reward card, including image and map-specific item.
  await page.evaluate(()=>{window.DumiSave.developerDungeonAccess=()=>true;});
  for(let n=0;n<41;n++){
   await page.evaluate(n=>openRouteAtlas(n,'normal'),n);
   const boss=page.locator('button[data-route="part4"]');if(await boss.getAttribute('aria-pressed')!=='true')await boss.click();
   const card=page.locator('.atlas-equipment-drop');await card.waitFor({state:'visible'});
   assert.equal(await card.locator('img').evaluate(async x=>{await x.decode();return x.naturalWidth>0}),true);
   const name=await page.evaluate(n=>DumiEquipment.forStage(n).name,n);assert((await card.innerText()).includes(name));
  }
  assert.equal(missing.size,0);assert.deepEqual(errors,[]);
  console.log(JSON.stringify({device:label,status:'PASS',dimensions,images:41,atlasMaps:41,separateMenus:true,legacyRank:8,weaponRank:1,atlas:true}));
  await ctx.close()
 }
 }finally{await browser.close();server.close()}
})().catch(e=>{console.error(e);server.close();process.exitCode=1});
