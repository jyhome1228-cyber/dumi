const {chromium}=require('playwright'),{createServer}=require('node:http'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.webp':'image/webp','.png':'image/png','.svg':'image/svg+xml','.json':'application/json'};
const server=createServer((req,res)=>{try{let f=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));if(!f.startsWith(root+path.sep))throw Error();if(fs.statSync(f).isDirectory())f=path.join(f,'index.html');res.writeHead(200,{'Content-Type':types[path.extname(f)]||'application/octet-stream'});res.end(fs.readFileSync(f))}catch{res.writeHead(404);res.end()}});
// Real guest entry and field. One XP short of a level, fresh storage per case.
async function run(browser,origin,mode,target){
 const mobile=mode!=='desktop',viewport=mobile?mode==='portrait'?{width:390,height:844}:{width:844,height:390}:{width:1365,height:900};
 const ctx=await browser.newContext({viewport,isMobile:mobile,hasTouch:mobile,reducedMotion:'reduce'});
 const page=await ctx.newPage(),errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 try{
  await ctx.route('**/*',r=>r.request().url().startsWith(origin+'/')?r.continue():r.abort());
  await ctx.addInitScript(target=>{
   if(location.pathname.endsWith('/v2/index.html')){
    const raf=window.requestAnimationFrame.bind(window);
    window.requestAnimationFrame=f=>f===window.frame||f.name==='frame'?0:raf(f);
   }
   if(location.pathname!=='/game/')return;
   localStorage.setItem('dumi.mobileAutoArea','0');
   localStorage.setItem('dumi-adventure-records-v1',JSON.stringify({
    version:1,journeyXP:(target-1)*330000-1,levelStats:{hp:5,atk:10,def:2},selectedStage:0,
    selectedDifficulty:'normal',bp:10000,forestStarterSaved:true,firstForestQuest:'paid',firstGuardianLesson:'done',
    firstForestGuideDone:true,adventureWelcomeSeen:true,careerArtSeen:3,careerNoticeSeen:3,clearedStages:5,
    gearSlots:{relic:'gold-leaf-seal'},gearOwned:{'gold-leaf-seal':true},gearRanks:{'gold-leaf-seal':7}
   }));
  },target);
  await page.goto(origin+'/game/',{waitUntil:'domcontentloaded'});
  await page.locator('#accountGuest').click({timeout:20000});
  await page.waitForFunction(()=>window.DumiSave.hasEntered()&&!window.DumiSave.isBusy()&&window.__dumiTownEntered&&!window.__dumiTownArriving,null,{timeout:22000});
  const before=await page.evaluate(()=>{
   DumiSave.developerDungeonAccess=()=>true;
   const base=forestCombatStats(initial());
   records.mobAlbum={};
   for(const i of [2,3])records.mobAlbum['v2/grove/'+i]={owned:true};
   const incomplete=forestCombatStats(initial()).bookAtk;
   records.mobAlbum['v2/grove/4']={owned:true};
   const full=forestCombatStats(initial()),again=forestCombatStats(initial());
   openRouteAtlas(0,'normal');
   return {base,incomplete,full,again,lv:DumiRecords.journey(records).level}
  });
  assert.equal(before.lv,target-1);
  assert.equal(before.full.sets,1);assert.ok(Math.abs(before.full.bookAtk-before.incomplete-1)<1e-8);
  assert.deepEqual(before.again,before.full);
  const route=page.locator('[data-route="part4"]:is(button)');
  if(await route.getAttribute('aria-pressed')!=='true')await route.click();
  const preview=await page.locator('.atlas-facts .atlas-reward b').textContent();
  const expected=Number(preview.match(/([0-9,]+) EXP/)[1].replaceAll(',',''));
  if(target===60)assert.equal(expected,1);
  await page.evaluate(()=>{window.qaRandom=Math.random;Math.random=()=>.5});
  await page.locator('#atlasGo').click();
  await page.waitForFunction(()=>document.querySelector('iframe[src*="v2/index.html"]')?.contentWindow?.__dumiForestStage==='forest-ready',null,{timeout:28000});
  await page.evaluate(()=>{Math.random=window.qaRandom});
  const field=page.frames().find(f=>f.url().includes('/v2/index.html'));
  const summary=()=>field.evaluate(()=>({heroLv,form,bookAtk,atk,def,maxHP,basicHits,skillNames,area,art:art[1].src,icons:slots.map(el=>el.querySelectorAll('i').length),
   title:slots[0].title,protection:forestProtectionAvailable,rank:playerRank.firstElementChild.textContent}));
  const start=await field.evaluate(()=>({heroLv:+params.get('lv'),form:careerForm(+params.get('lv')),bookAtk:+params.get('bookAtk')}));
  assert.equal(start.heroLv,target-1);assert.equal(start.bookAtk,before.full.bookAtk);
  await field.evaluate(()=>{
   visitConsumed=true;autoMend=true;autoArea=true;setHunt(true);
   for(let i=0;i<3000&&!count&&!paused;i++)step(.012);
   draw();
  });
  const status=await page.evaluate(()=>{
   const j=DumiRecords.journey(records);
   return {level:j.level,name:j.name,form:j.form,stats:forestCombatStats(initial()),skills:careerLore[j.form].skills,desc:careerLore[j.form].desc,
    sheet:renderMyStatsHTML().includes(j.name),total:j.total};
  });
  assert.equal(status.level,target,JSON.stringify({start,status,errors}));
  await field.waitForFunction(()=>art[1].naturalWidth>0&&art[1].src.includes('forest'+form+'.webp'),null,{timeout:5000});
  const after=await summary();
  assert.equal(after.heroLv,target);assert.equal(after.form,status.form);
  assert.equal(after.rank,'Lv.'+target);assert.equal(after.protection,target<=20);
  for(const key of ['bookAtk','def','atk'])assert.equal(after[key],status.stats[key]);
  assert.equal(after.maxHP,status.stats.hp);
  assert.deepEqual(after.skillNames,status.skills);
  assert.ok(status.sheet&&after.title.includes(status.skills[0])&&status.desc[1].includes(after.area+'px'));
  assert.ok(after.icons.every(n=>n===1));
  assert.equal(after.basicHits,[1,1,2,3][after.form]);
  const battle=await field.evaluate(()=>{
   for(let i=0;i<19000&&!exitButton&&!paused;i++)step(.012);
   draw();return {won:dungeonComplete(),kills:count,hp:p.hp,bar:document.querySelector('#health span').textContent};
  });
  assert.ok(battle.won&&!/\.\d{2,}/.test(battle.bar),JSON.stringify(battle));
  await field.getByRole('button',{name:'모험 종료하기',exact:true}).click({timeout:8000});
  const confirm=field.getByRole('button',{name:/그래도 종료/});
  if(await confirm.isVisible().catch(e=>{if(!field.isDetached())throw e;return false}))await confirm.click({timeout:3000});
  await page.waitForFunction(()=>state.journeyReward&&mode==='cleared',null,{timeout:13000});
  const paid=await page.evaluate(()=>({xp:state.journeyReward.gain,total:records.journeyXP,lv:state.journeyReward.level}));
  assert.equal(paid.xp,expected);assert.equal(paid.total,(target-1)*330000-1+expected);
  assert.deepEqual(errors,[]);
  console.log(JSON.stringify({mode,target,name:status.name,preview,paid,battle,from:start.form,to:after.form,skills:after.skillNames,protection:after.protection,set:after.bookAtk,pass:true}));
 }finally{await ctx.close()}
}
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const origin='http://127.0.0.1:'+server.address().port;
 const browser=await chromium.launch({executablePath:process.env.QA_CHROMIUM||undefined,args:['--no-sandbox','--disable-dev-shm-usage']});
 try{
  for(const mode of (process.env.QA_MODE||'desktop,portrait,landscape').split(',')){
   for(const target of [20,21,40,60])await run(browser,origin,mode,target)
  }
 }finally{await browser.close();server.close()}
})().catch(e=>{console.error(e);server.close();process.exitCode=1});
