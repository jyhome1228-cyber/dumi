/* Actual game pages, isolated guest saves; desktop and touch layouts. */
const {chromium}=require('playwright'),{createServer}=require('node:http'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css','.webp':'image/webp','.png':'image/png','.svg':'image/svg+xml','.json':'application/json'};
const server=createServer((req,res)=>{try{let f=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));if(!f.startsWith(root+path.sep))throw Error();if(fs.statSync(f).isDirectory())f=path.join(f,'index.html');res.writeHead(200,{'Content-Type':types[path.extname(f)]||'application/octet-stream'});res.end(fs.readFileSync(f))}catch{res.writeHead(404);res.end()}});
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;
 let browser;const launch=()=>chromium.launch({headless:true,executablePath:process.env.QA_CHROMIUM||undefined,args:['--no-sandbox','--disable-dev-shm-usage',...(process.env.QA_SINGLE_PROCESS?['--single-process','--no-zygote','--disable-gpu']:[])]});
 try{
  for(const [width,height,touch] of [[320,568,true],[568,320,true],[390,844,true],[844,390,true],[1365,900,false]]){
   if(process.env.QA_WIDTH&&+process.env.QA_WIDTH!==width)continue;
   browser=await launch();
   const ctx=await browser.newContext({viewport:{width,height},hasTouch:touch,isMobile:touch,reducedMotion:'reduce'});
   const page=await ctx.newPage(),errors=[],tag=width+'x'+height;
   page.setDefaultTimeout(7000);
   page.on('pageerror',e=>errors.push(e.message));
   await ctx.route('**/*',r=>r.request().url().startsWith(origin+'/')?r.continue():r.abort());
   const menus=['chooseStage','bag','equipment','jobs','stats','draw','bosses','impact','album','luck','raidCards'];
   await ctx.addInitScript(menus=>{
    if(location.pathname==='/game/')localStorage.setItem('dumi-adventure-records-v1',JSON.stringify({
     version:1,journeyXP:18*330000,bp:15500,forestStarterSaved:true,firstForestQuest:'claimed',firstGuardianLesson:'done',
     firstForestGuideDone:true,adventureWelcomeSeen:true,careerArtSeen:3,careerNoticeSeen:3,progression:{welcome:true},
     seenVillageTabs:Object.fromEntries(menus.map(id=>[id,true])),villageMissions:{demoveActive:true,demoveIndex:0}
    }));
   },menus);
   const screenshot=async name=>{if(process.env.QA_SCREENSHOTS)await page.screenshot({path:path.join(process.env.QA_SCREENSHOTS,tag+'-'+name+'.png')})};
   const press=async selector=>{const b=page.locator(selector);await (touch?b.tap():b.click())};
   const townReady=()=>page.waitForFunction(()=>window.__dumiTownEntered&&!window.__dumiTownArriving&&!DumiSave.isBusy()&&mode==='ready',null,{timeout:20000});
   await page.goto(origin+'/game/',{waitUntil:'domcontentloaded'});await page.locator('#accountGuest').click({timeout:20000});await townReady();
   const streetClear=async()=>{
    await page.waitForTimeout(150);
    assert.equal(await page.locator('.stick').isVisible(),touch);
    assert.equal(await page.locator('.fieldJump').isVisible(),touch);
    const issues=await page.locator('.view').evaluate(v=>{
     const items=[...v.getRootNode().querySelectorAll('.view>header button,.view>footer button,.questActions button,.walkHint span,.npcName,.stick,.fieldJump,.door')]
      .filter(e=>e.offsetHeight&&getComputedStyle(e).visibility==='visible').map(e=>({el:e,r:e.getBoundingClientRect(),label:e.dataset.menuLabel||e.className||e.textContent.trim()}));
     const bad=[];
     for(const [idx,{r,label,el}] of items.entries()){
      if(!el.closest('.scene')&&(r.left<0||r.right>innerWidth+1||r.top<0||r.bottom>innerHeight+1))bad.push('clip '+label);
      for(const b of items.slice(idx+1)){
       if(Math.min(r.bottom,b.r.bottom)-Math.max(r.top,b.r.top)>1&&Math.min(r.right,b.r.right)-Math.max(r.left,b.r.left)>1)bad.push(label+' / '+b.label);
      }
     }
     return bad;
    });
    assert.deepEqual(issues,[],tag+' '+issues);
   };
   await streetClear();
   assert.match(await page.locator('.firstTask span').textContent(),/1-1/);
   const d='.localTalk[open] ';
   for(const level of [19,20,39,40]){
    await page.evaluate(l=>{records.journeyXP=(l-1)*DumiRecords.stepXP},level);
    await press('header [data-open="villageTravel"]');
    for(const [i,required] of [1,20,40].entries()){
     const row=page.locator(d+'[data-town-id="'+i+'"]');
     assert.equal(await row.isDisabled(),i===0||level<required);
     if(level<required)assert.ok((await row.innerText()).includes('Lv. '+required+'부터'));
    }
    if(level===19)await screenshot('routes');
    await press(d+'.townRoutes [data-close]');
   }
   await page.evaluate(()=>{records.journeyXP=18*DumiRecords.stepXP});
   if(touch){
    const stick=await page.locator('.stick').boundingBox(),actor=page.locator('.scene .actor');
    const x=await actor.evaluate(e=>parseFloat(e.style.left));
    const cdp=await ctx.newCDPSession(page);
    const point=(x,y,id)=>({x:Math.round(x),y:Math.round(y),id});
    const right=point(stick.x+stick.width*.77,stick.y+stick.height*.5,1),jump=await page.locator('.fieldJump').boundingBox();
    await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[right]});
    await page.waitForFunction(([a,x])=>parseFloat(a.style.left)>x+.5,[await actor.elementHandle(),x]);
    await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[right,point(jump.x+jump.width/2,jump.y+jump.height/2,2)]});
    await page.waitForFunction(a=>parseFloat(a.style.top)<76,await actor.elementHandle());
    await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    // A longer horizontal press can land on a platform. Verify a real landing,
    // then step down with the stick so the next walk starts on the street.
    await page.waitForFunction(a=>a.style.top==='78%'||[...a.parentElement.querySelectorAll('.ledge')].some(l=>
     a.style.top===l.style.top&&Math.abs(parseFloat(a.style.left)-parseFloat(l.style.left))<=parseFloat(l.style.width)/2+.51
    ),await actor.elementHandle());
    if(await actor.evaluate(a=>a.style.top!=='78%')){
     await page.touchscreen.tap(stick.x+stick.width/2,stick.y+stick.height*.8);
     await page.waitForFunction(a=>a.style.top==='78%',await actor.elementHandle());
    }
   }
   await press('.residentTab');await press(d+'[data-resident="1"]');
   await page.locator('.walkHint').waitFor({state:'visible'});await streetClear();
   await press('.walkHint button');assert.ok(await page.locator('.walkHint').isHidden());
   for(const [btn,close] of [['.hidden-events','#hiddenEventInfo [aria-label="닫기"]'],['.boss-raid-entry','#bossRaidInfo .raid-x']]){
    await press(btn);await press(close);
   }
   console.log(tag+' travel, cancellation, event and raid passed');
   assert.deepEqual(await page.locator('.view>footer button').evaluateAll(bs=>bs.map(b=>b.dataset.open)),menus);
   for(const menu of menus){
    await press('.view>footer [data-open="'+menu+'"]');
    if(menu==='chooseStage'){
     const before=await page.evaluate(()=>records.selectedStage);
     await press('[data-zone="0"]');await press('[data-map="0"]');await press('[data-route="part2"]');
     const go=page.locator('#atlasGo');assert.ok(await go.isDisabled());assert.match(await go.innerText(),/1-1 완료/);
     await press('[data-map="1"]');assert.ok(await go.isDisabled());assert.match(await go.innerText(),/1-4 완료/);
     assert.equal(await page.locator('.atlas-detail').getAttribute('data-stage'),'1');
     assert.equal(await page.locator('[data-map][aria-pressed=true]').getAttribute('data-map'),'1');
     await screenshot('locked');
     await press('#atlasBack');await press('[data-zone="7"]');await press('[data-map="40"]');
     assert.ok(await go.isDisabled());assert.match(await go.innerText(),/Lv.38/);
     assert.equal(await page.locator('.atlas-detail').getAttribute('data-stage'),'40');
     assert.equal(await page.evaluate(()=>records.selectedStage),before);
     await press('#closeStages');await townReady();
     assert.equal(await page.evaluate(()=>records.selectedStage),before);
    }else{
     const close=page.locator('button[aria-label="닫기"]:visible');
     await close.first().waitFor();assert.equal(await close.count(),1,menu);
     await (touch?close.tap():close.click());await close.waitFor({state:'hidden'});
     await townReady();
    }
    console.log(tag,menu);
   }
   // Progress the isolated fixture past the introduction, then collect via the card.
   await page.evaluate(()=>{records.villageMissions={...records.villageMissions,demoveIndex:2,demoveActive:false};records.stageTimes={0:15}});
   await page.locator('.firstTask span').filter({hasText:'의뢰 받기'}).waitFor();
   await press('.firstTask');await press(d+'[data-next]');
   if(await page.locator('.localTalk[open]').isVisible())await press(d+'.bye');
   await page.locator('.firstTask span').filter({hasText:'2-1'}).waitFor();
   await press('.firstTask');await page.locator('#atlasGo').waitFor();
   assert.equal(await page.locator('.atlas-detail').getAttribute('data-stage'),'1');
   await press('#closeStages');await townReady();
   await page.evaluate(()=>{records.demoveTimes={...records.demoveTimes,'1-1-normal':12}});
   await page.locator('.firstTask[data-done=true]').waitFor();await streetClear();await screenshot('reward');
   await press('.firstTask');assert.equal(await page.locator(d+'[data-next]').innerText(),'보상 받기');
   await press(d+'[data-next]');await page.waitForFunction(()=>records.villageMissions.demoveIndex===3);
   assert.deepEqual(errors,[]);console.log(tag+' all controls, lock previews, acceptance, routing and collection passed');
   await browser.close();browser=null;
  }
 }finally{if(browser)await browser.close();server.close()}
})().catch(e=>{console.error(e);server.close();process.exitCode=1});
