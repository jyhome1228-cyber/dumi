/* Full story UI regression in the original game, isolated from live saves.
 * Combat outcomes are fed through the production settlement functions; the
 * separate forest-browser QA runs the actual 164 combat encounters.
 */
const {chromium}=require('playwright'),{createServer}=require('node:http'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css','.webp':'image/webp','.png':'image/png','.svg':'image/svg+xml','.json':'application/json'};
const server=createServer((req,res)=>{try{let f=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));if(!f.startsWith(root+path.sep))throw Error();if(fs.statSync(f).isDirectory())f=path.join(f,'index.html');res.writeHead(200,{'Content-Type':types[path.extname(f)]||'application/octet-stream'});res.end(fs.readFileSync(f))}catch{res.writeHead(404);res.end()}});
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;
 const browser=await chromium.launch({headless:true,executablePath:process.env.QA_CHROMIUM||undefined,args:['--no-sandbox','--disable-dev-shm-usage']});
 try{
  const ctx=await browser.newContext({viewport:{width:1365,height:900},reducedMotion:'reduce'}),page=await ctx.newPage(),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await ctx.route('**/*',r=>r.request().url().startsWith(origin+'/')?r.continue():r.abort());
  await ctx.addInitScript(()=>{if(location.pathname==='/game/'&&!localStorage.getItem('dumi-adventure-records-v1'))localStorage.setItem('dumi-adventure-records-v1',JSON.stringify({version:1,journeyXP:48*330000,bp:10000,forestStarterSaved:true,firstForestQuest:'claimed',firstGuardianLesson:'done',firstForestGuideDone:true,adventureWelcomeSeen:true,careerArtSeen:3,careerNoticeSeen:3,progression:{welcome:true}}))});
  await page.goto(origin+'/game/',{waitUntil:'domcontentloaded'});await page.locator('#accountGuest').click({timeout:20000});
  await page.waitForFunction(()=>window.DumiSave.hasEntered()&&!window.DumiSave.isBusy()&&window.__dumiTownEntered&&!window.__dumiTownArriving,null,{timeout:22000});
  const d=page.locator('.localTalk.quests[open]');
  const assertScenery=async town=>{
   const art=page.locator('.scene .sky');
   await art.waitFor({state:'visible'});
   const result=await art.evaluate(async img=>{await img.decode();return {src:img.getAttribute('src'),w:img.naturalWidth,h:img.naturalHeight}});
   assert.match(result.src,[/forest-town-hd\.webp/,/starlight-town-hd\.webp/,/guardian-town-hd\.webp/][town]);
   assert.equal(result.w,3*result.h);
  };
  await assertScenery(0);
  const assertResidents=async town=>{
   const sprites=page.locator('.scene .local:visible img');
   assert.equal(await sprites.count(),5);
   const art=await sprites.evaluateAll(async nodes=>{await Promise.all(nodes.map(n=>n.decode()));return nodes.map(n=>({src:n.getAttribute('src'),w:n.naturalWidth,h:n.naturalHeight}))});
   for(const [i,entry] of art.entries()){assert.ok(entry.w>0&&entry.h>0);assert.ok(entry.src.includes(['forest','starlight','guardian'][town]+'-npc'+i+'.webp'))}
  };
  await assertResidents(0);
  const smith=page.locator('.local[data-job="4"]');
  assert.match(await smith.innerText(),/듀모르/);
  assert.ok(await page.evaluate(()=>VillageMissions.list(records).filter(x=>(x.guide||x.gearMission)&&VillageMissions.townOf(records,x)===0).every(x=>x.owner===4)));
  await smith.evaluate(b=>b.click());
  await d.locator('[data-smith]').waitFor();
  assert.equal(await d.locator('.story b').innerText(),'듀모르');
  await d.locator('.bye').click();
  const close=async()=>{if(await d.isVisible())await d.locator('.bye').click();await page.waitForFunction(()=>!document.querySelector('.localTalk[open]'))};
  const next=()=>page.evaluate(()=>VillageMissions.list(records).find(x=>x.chapter));
  const openNpc=async row=>{await close();const location=await page.evaluate(row=>({current:VillageMissions.currentTown(records),target:VillageMissions.townOf(records,row)}),row);if(location.current!==location.target){await page.getByRole('button',{name:'마을 이동',exact:true}).click();await d.locator('[data-town-id=\"'+location.target+'\"]').click();await close();assert.equal(await page.evaluate(()=>DumiRecords.read(gameStorage).villageTown),location.target)}await page.locator('.local[data-job="'+row.owner+'"]').evaluate(b=>b.click());await d.waitFor({state:'visible'});assert.equal(await d.locator('.story p').innerText(),row.active&&row.count>=row.goal?row.completion:row.speech)};
  // Verify adjacent towns on both sides of each level boundary, without affecting live profiles.
  for(const [level,expected] of [[19,0],[20,1],[39,1],[40,2]]){
   await page.evaluate(level=>{records.journeyXP=(level-1)*DumiRecords.stepXP},level);
   await page.getByRole('button',{name:'마을 이동',exact:true}).click();
   await d.locator('[data-town-id="0"]').waitFor();
   for(const id of [1,2]){
    const b=d.locator('[data-town-id="'+id+'"]');
    assert.equal(await b.isEnabled(),id<=expected);
   }
   await close();
  }
  await page.evaluate(()=>{records.journeyXP=48*DumiRecords.stepXP});
  await page.getByRole('button',{name:'마을 이동',exact:true}).click();
  await d.locator('[data-town-id="1"]').click();await close();
  await assertScenery(1);
  await assertResidents(1);
  assert.match(await page.locator('.local[data-job="4"]').innerText(),/듀카르/);
  assert.ok(await page.evaluate(()=>VillageMissions.list(records).filter(x=>(x.guide||x.gearMission)&&VillageMissions.townOf(records,x)===1).every(x=>x.owner===4)));

  assert.equal(await page.evaluate(()=>DumiRecords.read(gameStorage).villageTown),1);
  await page.getByRole('button',{name:'마을 이동',exact:true}).click();
  await d.locator('[data-town-id="2"]').click();await close();
  await assertScenery(2);
  await assertResidents(2);
  assert.match(await page.locator('.local[data-job="4"]').innerText(),/듀바르/);
  const guardianGear=await page.evaluate(()=>VillageMissions.list(records).filter(x=>(x.guide||x.gearMission)&&VillageMissions.townOf(records,x)===2));
  assert.ok(guardianGear.length>0&&guardianGear.every(x=>x.owner===4));
  await page.locator('.local[data-job="4"]').evaluate(b=>b.click());
  await d.locator('[data-smith]').waitFor();
  assert.equal(await d.locator('.story b').innerText(),'듀바르');
  await close();

  assert.equal(await page.evaluate(()=>DumiRecords.read(gameStorage).villageTown),2);
  await page.getByRole('button',{name:'마을 이동',exact:true}).click();
  await d.locator('[data-town-id="0"]').click();await close();
  await assertScenery(0);
  await assertResidents(0);
  let quests=0,maps=0;
  for(let n=0;n<41;n++)for(let p=1;p<=4;p++){
   const target= p===1||p===3;let row;
   if(target){
    row=await next();assert.equal(row.stage,n);assert.equal(row.part,p);assert.equal(row.count,0);
    await openNpc(row);
    assert.match(await d.innerText(),new RegExp(row.title));
    assert.equal(await d.locator('[data-next]').innerText(),'의뢰 수락하기');
    await d.locator('[data-next]').click();assert.equal((await next()).active,true);
    await d.locator('[data-next]').click();await page.locator('#atlasGo').waitFor();
    // Quest shortcuts point to the first unfinished part, or the current target.
    assert.equal(await page.locator('button[data-route="part'+p+'"]').getAttribute('aria-pressed'),'true');
   }else{await page.evaluate(({n,p})=>openRouteAtlas(n,'normal',false,p),{n,p});await page.locator('#atlasGo').waitFor()}
   assert.equal(await page.locator('button[data-route^="part"]').count(),4);
   assert.equal(await page.locator('#atlasGo').isEnabled(),true);
   assert.equal(await page.locator('button[data-route="part'+p+'"]').getAttribute('aria-pressed'),'true');
   assert.match(await page.locator('.atlas-scene-copy').innerText(),new RegExp((n+1)+'-'+p));
   if(p<4){
    await page.locator('button[data-route="part'+(p+1)+'"]').click();assert.equal(await page.locator('#atlasGo').isEnabled(),false);
    await page.locator('button[data-route="part'+p+'"]').click();assert.equal(await page.locator('#atlasGo').isEnabled(),true);
   }
   await page.locator('#closeStages').click();
   await page.evaluate(({n,p})=>{const run={mapStage:n,demovePart:p,hunting:p<4,difficulty:'normal',time:15,kills:[15,21,25,32][p-1],count:0,level:DumiRecords.journey(records).level,forestLootBP:0,forestXP:DumiRecords.beginForestXP(records,n,'normal')};VillageMissions.run(records,run,p<4?'hunt':'cleared');DumiRecords.finish(records,run,'cleared');if(!DumiRecords.save(gameStorage,records))throw Error('save failed')},{n,p});maps++;
   if(target){
    row=await next();assert.equal(row.count,1);
    const before=await page.evaluate(()=>({bp:records.bp,xp:DumiRecords.journey(records).total,bag:{...records.fieldBag}}));
    await openNpc(row);assert.equal(await d.locator('[data-next]').innerText(),'보상 받기');
    assert.equal(await d.locator('.quest-loot img').count(),row.items.length);
    await d.locator('[data-next]').click();assert.equal(await d.locator('.story p').innerText(),row.completion);
    const after=await page.evaluate(()=>({bp:records.bp,xp:DumiRecords.journey(records).total,bag:{...records.fieldBag},saved:DumiRecords.read(gameStorage).bp}));
    assert.equal(after.bp,before.bp+row.bp);assert.equal(after.xp,before.xp+row.xp);assert.equal(after.saved,after.bp);
    for(const [id,count] of row.items)assert.equal(after.bag[id],(before.bag[id]||0)+count);
    if(p===3&&[5,10,15,20,25,30,35,40].includes(n)){
     assert.equal(await d.locator('[data-next]').innerText(),'수호자 만나기');await d.locator('[data-next]').click();
     assert.equal(await page.locator('button[data-route="part4"]').getAttribute('aria-pressed'),'true');await page.locator('#closeStages').click();
    }else await close();
    quests++;
   }
   if(p===4)console.log(JSON.stringify({region:n+1,maps,quests}));
  }
  assert.equal(maps,164);assert.equal(quests,82);
  await d.getByText('숲의 새로운 하루',{exact:true}).waitFor({timeout:15000});
  for(let i=0;i<4;i++){
   const ending=await page.evaluate(()=>DumiDemove.epilogue);
   assert.equal(await d.locator('.story p').innerText(),ending[i][2]);
   await d.locator('[data-next]').click();
  }
  assert.equal(await page.evaluate(()=>DumiRecords.read(gameStorage).storyEndingSeen),true);
  await page.waitForFunction(()=>!document.querySelector('.localTalk[open]'));
  await page.getByRole('button',{name:'엔딩 다시 보기',exact:true}).click();await d.getByText('숲의 새로운 하루',{exact:true}).waitFor();await close();
  assert.deepEqual(errors,[]);
  console.log(JSON.stringify({status:'PASS',maps,quests,endingScenes:4,endingPersisted:true}));
  await ctx.close();
 }finally{await browser.close();server.close()}
})().catch(e=>{console.error(e);server.close();process.exitCode=1});
