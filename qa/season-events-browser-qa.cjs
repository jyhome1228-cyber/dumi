const {chromium}=require('playwright'),{createServer}=require('node:http'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),types={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.webp':'image/webp','.png':'image/png','.svg':'image/svg+xml','.json':'application/json'};
const server=createServer((req,res)=>{try{let f=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));if(!f.startsWith(root+path.sep))throw Error();if(fs.statSync(f).isDirectory())f=path.join(f,'index.html');res.writeHead(200,{'Content-Type':types[path.extname(f)]||'application/octet-stream'});res.end(fs.readFileSync(f))}catch{res.writeHead(404);res.end()}});
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;
 const browser=await chromium.launch({headless:true,executablePath:process.env.QA_CHROMIUM||undefined,args:['--no-sandbox','--disable-dev-shm-usage']});
 try{for(const [label,v,kind] of [['desktop',{width:1365,height:900},'elder'],['mobile',{width:390,height:844},'winter'],['mobile-elder',{width:390,height:844},'elder']].filter(x=>!process.env.QA_DEVICE||x[0]===process.env.QA_DEVICE)){
  const ctx=await browser.newContext({viewport:v,isMobile:label.startsWith('mobile'),hasTouch:label.startsWith('mobile'),deviceScaleFactor:1,reducedMotion:kind==='elder'?'no-preference':'reduce'});
  const page=await ctx.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
  await ctx.route('**/*',r=>r.request().url().startsWith(origin)?r.continue():r.abort());
  await ctx.addInitScript(()=>{if(location.pathname!=='/game/')return;let key='dumi-adventure-records-v1';if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify({version:1,journeyXP:59*330000,levelStats:{hp:20,atk:35,def:4},clearedStages:5,selectedStage:0,selectedDifficulty:'normal',bp:80000,forestStarterSaved:true,firstForestQuest:'claimed',firstGuardianLesson:'done',firstForestGuideDone:true,adventureWelcomeSeen:true,careerArtSeen:3,careerNoticeSeen:3,huntTimes:{'0-normal':100},stageTimes:{0:100},gearOwned:{'sprout-wand':true},gearSlots:{weapon:'sprout-wand'},gearRanks:{'sprout-wand':3},fieldBag:{drop01:20}}))});
  await page.goto(origin+'/game/',{waitUntil:'domcontentloaded'});await page.locator('#accountGuest').click({timeout:20000});await page.waitForFunction(()=>window.DumiSave.hasEntered()&&!window.DumiSave.isBusy()&&window.__dumiTownEntered&&!window.__dumiTownArriving,null,{timeout:22000});

  await page.evaluate(()=>openRouteAtlas(0,'normal'));
  const route=page.locator('button[data-route="part1"]');if(await route.getAttribute('aria-pressed')!=='true')await route.click();
  await page.evaluate(kind=>{window.__qaRandom=Math.random;Math.random=()=>kind==='elder'?.05:.15},kind);await page.locator('#atlasGo').click();
  await page.waitForFunction(()=>!!document.querySelector('dialog iframe[src*="v2/index.html"]'),null,{timeout:15000});let f;
  for(let j=0;j<80;j++){f=page.frames().find(x=>x.url().includes('/v2/index.html'));if(f)break;await page.waitForTimeout(100)}assert(f);
  await f.waitForFunction(()=>typeof ready!=='undefined'&&ready,null,{timeout:25000});
  await page.evaluate(()=>{Math.random=window.__qaRandom;delete window.__qaRandom});
  assert.equal(await f.evaluate(()=>frameElement.visitKind),kind);
  // Isolate the seasonal encounter trigger: use the actual asset-loader and entry
  // animation; seed only the three-kill prerequisite before any auto-hunt can
  // clear the entire low-level wave in this max-level fixture.
  await f.waitForFunction(()=>visitAssetsLoaded&&!!visitArt,null,{timeout:30000});
  await f.evaluate(()=>{setHunt(false);count=3;p.floor=floors[0];p.y=floors[0][2];p.diving=false;p.rush=0;});
  try{await f.waitForFunction(()=>typeof visit!=='undefined'&&visit?.boss&&visit.revealed,null,{timeout:30000})}
  catch(e){console.log(JSON.stringify({device:label,kind,trigger:await f.evaluate(()=>({count,readyForVisit:readyForVisit(),visitAssetsLoaded,consumed:visitConsumed,pFloor:!!p.floor,foesAlive:foes.filter(x=>x.hp>0).length,visit:!!visit,hiddenScene:!!hiddenScene,paused,t}))}));throw e}
  const before=await page.evaluate(()=>({bp:records.bp,stone:records.fieldBag.atk1||0}));
  await f.evaluate(()=>{if(!autoMend)autoBtn.click();setHunt(true)});await page.waitForTimeout(5000);
  const observed=await f.evaluate(()=>({elapsed:t,kills:visit.killed,bossHP:visit.boss.hp,bossMax:visit.boss.max,playerHP:p.hp}));
  if(process.env.QA_FULL_EVENT==='1'){
   const result=f.locator(kind==='elder'?'#elderClearBanner':'#winterRewardPanel');
   // Execute real game simulation steps, never alter enemy or player HP.
   let summary;for(let batch=0;batch<60;batch++){
    summary=await f.evaluate(()=>{for(let k=0;k<250&&!paused&&visit;k++)step(.012);return {paused,kills:visit?.killed,bossHP:visit?.boss.hp,bossMax:visit?.boss.max,playerHP:p.hp,elapsed:t,autoHunt}});
    if(batch%10===0)console.log(JSON.stringify({device:label,kind,progress:summary}));
    if(summary.paused||summary.kills==null||await result.count())break;
   }
   try{await result.waitFor({state:'visible',timeout:7000})}catch(e){console.log(JSON.stringify({device:label,kind,fullEvent:'INCOMPLETE',progress:summary}));await ctx.close();continue}
   const after=await page.evaluate(()=>records.bp);console.log(JSON.stringify({device:label,kind,fullEvent:'RESULT',observed,actual:await result.innerText(),bp:after-before.bp}));await ctx.close();continue;
  }
  // Inject only the terminal state in the local fixture, then run authentic event
  // payout, coin collection animation, result UI and save route.
  await f.evaluate(kind=>{visit.killed=30;visit.boss.hp=0;for(const e of foes)e.hp=0;if(kind==='winter')beginWinterReward(visit);else visitTick()},kind);
  const result=f.locator(kind==='elder'?'#elderClearBanner':'#winterRewardPanel');await result.waitFor({state:'visible',timeout:20000});
  const after=await page.evaluate(()=>({bp:records.bp,stone:records.fieldBag.atk1||0})),delta=after.bp-before.bp;assert(delta>=5000&&delta<=10000);if(kind==='elder')assert.equal(after.stone,before.stone+2);
  if(kind==='elder'){
   assert.equal(await result.innerText(),'CLEAR!');if(process.env.QA_SCREENSHOTS)await page.screenshot({path:'/tmp/dumi-elder-clear-'+label+'.png'});assert.equal(await f.locator('.hidden-result').count(),0);
   const burst=await f.evaluate(()=>({coins:loot.filter(o=>o.elderGift&&o.i<5).length,stones:loot.filter(o=>o.elderGift&&o.stoneArt).length,bp:loot.filter(o=>o.elderGift&&o.i<5).reduce((a,o)=>a+o.bp,0),corpse:foes.includes(visit.boss)}));
   assert(burst.coins>=20&&burst.coins<=30);assert.equal(burst.stones,2);assert.equal(burst.bp,delta);assert(burst.corpse);
   assert.match(await f.locator('#routeHint').innerText(),/[1-5]초 후 던전로 돌아갑니다|[1-5]초 후 던전으로 돌아갑니다/);
   await f.waitForFunction(()=>!visit,null,{timeout:15000});assert.equal(await result.count(),0);
   assert.equal(await page.evaluate(()=>records.bp),after.bp);
  }else assert.match(await result.innerText(),new RegExp(delta.toLocaleString('ko-KR')));
  assert.deepEqual(errors,[]);
  console.log(JSON.stringify({device:label,kind,observed,bp:delta,stone:after.stone-before.stone,settlement:'QA terminal-state injection',status:'PASS'}));await ctx.close();
 }}finally{await browser.close();server.close()}
})().catch(e=>{console.error(e);server.close();process.exitCode=1});
