/* Actual game pages, isolated guest saves; desktop and touch layouts. */
const {chromium}=require('playwright'),{createServer}=require('node:http'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css','.webp':'image/webp','.png':'image/png','.svg':'image/svg+xml','.json':'application/json'};
const server=createServer((req,res)=>{try{let f=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));if(!f.startsWith(root+path.sep))throw Error();if(fs.statSync(f).isDirectory())f=path.join(f,'index.html');res.writeHead(200,{'Content-Type':types[path.extname(f)]||'application/octet-stream'});res.end(fs.readFileSync(f))}catch{res.writeHead(404);res.end()}});
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;
 let browser;const launch=()=>chromium.launch({headless:true,executablePath:process.env.QA_CHROMIUM||undefined,args:['--no-sandbox','--disable-dev-shm-usage',...(process.env.QA_SINGLE_PROCESS?['--single-process','--no-zygote','--disable-gpu']:[])]});
 try{
  for(const mode of [{name:'desktop',viewport:{width:1365,height:900}},{name:'mobile',viewport:{width:390,height:844},isMobile:true,hasTouch:true},{name:'mobile-landscape',viewport:{width:844,height:390},isMobile:true,hasTouch:true}]){
   if(process.env.QA_MODE&&process.env.QA_MODE!==mode.name)continue;browser=await launch();
   const {name,...options}=mode,ctx=await browser.newContext({...options,reducedMotion:'reduce'}),page=await ctx.newPage(),errors=[];
   page.on('pageerror',e=>errors.push(e.message));
   await ctx.route('**/*',r=>r.request().url().startsWith(origin+'/')?r.continue():r.abort());
   await ctx.addInitScript(()=>{if(location.pathname==='/game/'&&!localStorage.getItem('dumi-adventure-records-v1'))localStorage.setItem('dumi-adventure-records-v1',JSON.stringify({version:1,journeyXP:48*330000,bp:10000,forestStarterSaved:true,firstForestQuest:'claimed',firstGuardianLesson:'done',firstForestGuideDone:true,adventureWelcomeSeen:true,careerArtSeen:3,careerNoticeSeen:3,progression:{welcome:true}}))});
   await page.goto(origin+'/game/',{waitUntil:'domcontentloaded'});await page.locator('#accountGuest').click({timeout:20000});
   await page.waitForFunction(()=>window.DumiSave.hasEntered()&&!window.DumiSave.isBusy()&&window.__dumiTownEntered&&!window.__dumiTownArriving,null,{timeout:22000});
   const d=page.locator('.localTalk[open]'),dir=page.getByRole('button',{name:'주민 안내',exact:true});
   const close=async()=>{await d.locator('.bye').click();await d.waitFor({state:'hidden'})};
   const fits=async loc=>{const result=await loc.evaluate(e=>{const r=e.getBoundingClientRect();return {left:r.left,right:r.right,top:r.top,bottom:r.bottom,viewport:innerWidth,height:innerHeight,scroll:e.scrollWidth,client:e.clientWidth}});assert.ok(result.left>=-1&&result.right<=result.viewport+1&&result.top>=-1&&result.bottom<=result.height+1,JSON.stringify(result));assert.ok(result.scroll<=result.client+2,JSON.stringify(result))};
   const screenshot=async tag=>{if(process.env.QA_SCREENSHOTS)await page.screenshot({path:path.join(process.env.QA_SCREENSHOTS,name+'-'+tag+'.png')})};
   for(const town of [0,1,2]){
    if(town){await page.getByRole('button',{name:'마을 이동',exact:true}).click();await fits(d);await screenshot('routes-'+town);await d.locator('[data-town-id="'+town+'"]').click();await d.waitFor({state:'hidden'})}
    await page.locator('.scene .sky').evaluate(img=>img.decode());await page.waitForTimeout(250);
    const residents=page.locator('.scene .local');assert.equal(await residents.count(),5);
    const art=await residents.evaluateAll(async nodes=>{await Promise.all(nodes.map(n=>n.querySelector('img').decode()));return nodes.map(n=>({pos:parseFloat(n.style.left),src:n.querySelector('img').getAttribute('src'),name:n.querySelector('.npcName b').textContent,role:n.querySelector('.npcName small').textContent}))});
    assert.deepEqual(art.map(x=>x.pos),[46.5,13,87.5,71.5,30]);assert.ok(art.every(x=>x.src.includes(['forest','starlight','guardian'][town]+'-npc')&&x.name&&x.role));
    if(options.hasTouch){const bounds=await page.locator('.scene').evaluate(scene=>{const view=scene.parentElement,footer=view.querySelector('footer').getBoundingClientRect(),stick=view.querySelector('.move').getBoundingClientRect(),labels=[...scene.querySelectorAll('.npcName')].map(n=>n.getBoundingClientRect());return {bottom:Math.max(...labels.map(r=>r.bottom)),limit:innerWidth<innerHeight?Math.min(footer.top,stick.top):footer.top}});assert.ok(bounds.bottom<=bounds.limit+3,JSON.stringify(bounds));}
    await screenshot('town-'+town);
    await dir.click();await fits(d);assert.equal(await d.locator('[data-resident]').count(),5);await screenshot('directory-'+town);
    // Real click on the directory starts a walk, then opens the matching NPC's dialogue.
    const order=await d.locator('[data-resident]').evaluateAll(nodes=>nodes.map(b=>Number(b.dataset.resident)));
    assert.deepEqual(order,[1,4,0,3,2]);
    for(const target of order){
     if(target!==order[0])await dir.click();
     await d.locator('[data-resident="'+target+'"]').click();
     if(target===order[0])await page.locator('.walkHint').waitFor({state:'visible'});
     await d.locator('.story b').waitFor({state:'visible',timeout:12000});
     assert.equal(await d.locator('.story b').textContent(),art[target].name);
     assert.equal(await page.locator('.walkHint').isVisible(),false);
     await fits(d);if(target===0)await screenshot('dialog-'+town);
     await close();
    }
    await page.getByRole('button',{name:/^미션( · 보상 \d+)?$/}).click();await fits(d);
    for(const cat of ['quest','growth','daily','weekly']){await d.locator('[data-category="'+cat+'"]').click();await fits(d)}
    await screenshot('quests-'+town);
    await d.locator('[data-category="growth"]').click();
    if(await d.locator('[data-task]').count()){await d.locator('[data-task]').first().click();await fits(d);assert.ok(await d.locator('[data-next]').isVisible());await screenshot('quest-detail-'+town)}
    await close();
    // Growth detail may navigate to another outpost; restore current location.
    const actual=await page.evaluate(()=>records.villageTown||0);
    if(actual!==town){await page.getByRole('button',{name:'마을 이동',exact:true}).click();await d.locator('[data-town-id="'+town+'"]').click();await d.waitFor({state:'hidden'})}
   }
   assert.deepEqual(errors,[]);console.log(name+': all 3 towns, 15 portraits, walk-to-talk, travel and quest UI passed');
   await ctx.close();await browser.close();browser=null;
  }
 }finally{if(browser)await browser.close();server.close()}
})().catch(e=>{console.error(e);server.close();process.exitCode=1});
