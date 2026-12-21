const {chromium}=require('playwright'),{createServer}=require('node:http'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.webp':'image/webp','.png':'image/png','.svg':'image/svg+xml','.json':'application/json'};
const server=createServer((req,res)=>{try{let f=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));if(!f.startsWith(root+path.sep))throw Error();if(fs.statSync(f).isDirectory())f=path.join(f,'index.html');res.writeHead(200,{'Content-Type':types[path.extname(f)]||'application/octet-stream'});res.end(fs.readFileSync(f))}catch{res.writeHead(404);res.end()}});
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;
 const browser=await chromium.launch({headless:true,executablePath:process.env.QA_CHROMIUM||undefined,args:['--no-sandbox','--disable-dev-shm-usage']});
 try{for(const [label,v,grade] of [['desktop',{width:1365,height:900},'normal'],['mobile',{width:390,height:844},'legend']].filter(x=>!process.env.QA_DEVICE||x[0]===process.env.QA_DEVICE)){
  const ctx=await browser.newContext({viewport:v,isMobile:label==='mobile',hasTouch:label==='mobile',deviceScaleFactor:1,reducedMotion:'reduce'});
  const page=await ctx.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
  await ctx.route('**/*',r=>r.request().url().startsWith(origin)?r.continue():r.abort());
  await ctx.addInitScript(()=>{if(location.pathname!=='/game/')return;let key='dumi-adventure-records-v1';if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify({version:1,journeyXP:59*330000,levelStats:{hp:20,atk:35,def:4},clearedStages:5,selectedStage:0,selectedDifficulty:'normal',bp:80000,forestStarterSaved:true,firstForestQuest:'claimed',firstGuardianLesson:'done',firstForestGuideDone:true,adventureWelcomeSeen:true,careerArtSeen:3,careerNoticeSeen:3,huntTimes:{'0-normal':100},stageTimes:{0:100},gearOwned:{'sprout-wand':true},gearSlots:{weapon:'sprout-wand'},gearRanks:{'sprout-wand':3},fieldBag:{drop01:20}}))});
  await page.goto(origin+'/game/',{waitUntil:'domcontentloaded'});await page.locator('#accountGuest').click({timeout:20000});await page.waitForFunction(()=>window.DumiSave.hasEntered()&&!window.DumiSave.isBusy()&&window.__dumiTownEntered&&!window.__dumiTownArriving,null,{timeout:22000});
  const initial=await page.evaluate(()=>({bp:records.bp,gear:JSON.stringify(records.gearOwned),rank:JSON.stringify(records.gearRanks),bag:records.fieldBag.drop01}));assert.equal(initial.bp,80000);
  await page.locator('.hidden-events').click();const ev=page.locator('#hiddenEventInfo');await ev.waitFor({state:'visible'});assert.match(await ev.innerText(),/1,500~3,000 BP/);assert.match(await ev.innerText(),/5,000~10,000 BP/);
  const eventDims=await ev.evaluate(d=>({width:d.clientWidth,scroll:d.scrollWidth,bottom:d.getBoundingClientRect().bottom,height:innerHeight}));assert(eventDims.scroll<=eventDims.width+1&&eventDims.bottom<=eventDims.height+1);
  await ev.getByRole('button',{name:'닫기'}).click();
  await page.locator('.boss-raid-entry').click();await page.locator('#bossRaidInfo [data-raid-start]').click();await page.locator('#duelDifficultyChoices').waitFor({state:'visible',timeout:15000});
  for(const [id,bp] of Object.entries({easy:10000,normal:18000,hero:35000,legend:55000})){await page.locator('[data-grade="'+id+'"]').click();assert.match(await page.locator('#duelRewardMain').innerText(),new RegExp(bp.toLocaleString('ko-KR')+' BP'))}
  await page.locator('[data-grade="'+grade+'"]').click();await page.locator('#raidBriefStart').click();
  await page.waitForFunction(()=>!!document.querySelector('dialog iframe[src*="v2/index.html"]'),null,{timeout:20000});
  let f;for(let j=0;j<80;j++){f=page.frames().find(x=>x.url().includes('/v2/index.html'));if(f)break;await page.waitForTimeout(100)}assert(f);
  await f.waitForFunction(()=>typeof ready!=='undefined'&&ready&&typeof visit!=='undefined'&&visit?.boss&&visit.revealed,null,{timeout:35000});
  const entry=await f.evaluate(()=>({official:officialRaid,grade:difficulty,bossHP:visit.boss.max,party:visit.party.length,bp:frameElement.raidReward.bp}));assert(entry.official&&entry.party===3&&entry.grade===grade);
  // Actual combat starts, with living party and spawned mobs. Then inject only the
  // final QA combat state to exercise the real iframe -> parent settlement and result UI.
  await f.evaluate(()=>setHunt(true));await page.waitForTimeout(5000);
  const observed=await f.evaluate(()=>({spawned:visit.spawned,kills:visit.killed,bossHP:visit.boss.hp,playerHP:p.hp,elapsed:t}));assert(observed.spawned>0);
  if(process.env.QA_FULL_RAID==='1'){
   // Fast-forward with the real fixed-step combat engine, no HP/kill edits.
   // The normal renderer is still used between batches; production code is unchanged.
   let summary;for(let batch=0;batch<80;batch++){
    summary=await f.evaluate(()=>{for(let k=0;k<250&&!paused;k++)step(.012);return {paused,kills:visit?.killed,bossHP:visit?.boss.hp,bossMax:visit?.boss.max,playerHP:p.hp,elapsed:t,autoHunt}});
    if(batch%10===0)console.log(JSON.stringify({device:label,progress:summary}));
    if(summary.paused)break;
   }
   try{await f.locator('.sanctuary-result').waitFor({state:'visible',timeout:7000})}catch(e){console.log(JSON.stringify({device:label,fullRaid:'INCOMPLETE',progress:summary}));await ctx.close();continue}
   const actual=await f.evaluate(()=>({kills:visit.killed,bossHP:visit.boss.hp,elapsed:t,payout:visit.payout?.rewardBP}));
   console.log(JSON.stringify({device:label,fullRaid:actual.bossHP===0&&actual.kills===30?'CLEARED':'FAILED',...actual}));await ctx.close();continue
  }
  await f.evaluate(()=>{visit.killed=30;visit.boss.hp=0;finishPractice(true)});
  const result=f.locator('.sanctuary-result');await result.waitFor({state:'visible',timeout:15000});const expected=grade==='normal'?18000:55000;assert.match(await result.innerText(),new RegExp(expected.toLocaleString('ko-KR')));
  const end=await page.evaluate(()=>({bp:records.bp,gear:JSON.stringify(records.gearOwned),rank:JSON.stringify(records.gearRanks),bag:records.fieldBag.drop01,free:DumiRecords.duelRaidStatus(records).free}));assert.equal(end.bp,initial.bp+expected);assert.equal(end.gear,initial.gear);assert.equal(end.rank,initial.rank);assert.equal(end.bag,initial.bag);assert.equal(end.free,false);
  assert.equal(await f.evaluate(()=>frameElement.finishSanctuary(30,1)),undefined);
  const card=result.locator('.hr-card'),dims=await card.evaluate(d=>({scroll:d.scrollWidth,width:d.clientWidth,bottom:d.getBoundingClientRect().bottom,height:innerHeight}));assert(dims.scroll<=dims.width+1&&dims.bottom<=dims.height+1);assert.deepEqual(errors,[]);
  console.log(JSON.stringify({device:label,eventDims,raid:entry,observed,settlement:'QA terminal-state injection',bp:expected,dims,status:'PASS'}));
  await ctx.close();
 }}finally{await browser.close();server.close()}
})().catch(e=>{console.error(e);server.close();process.exitCode=1});
