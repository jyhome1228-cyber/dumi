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
   // Check the near-state portal itself, not merely the DOM text nodes.
   const portal=page.locator('.door[data-open="chooseStage"]');await portal.waitFor({state:'attached'});
   if(name!=='mobile-landscape'){
    const style=await portal.evaluate(e=>{const c=getComputedStyle(e);return {color:c.color,bg:c.backgroundColor,shadow:c.textShadow,stroke:c.webkitTextStrokeWidth,weight:c.fontWeight}});
    assert.equal(style.shadow,'none');assert.equal(style.stroke,'0px');assert.equal(style.color,'rgb(255, 248, 227)');
   }
   for(let n=0;n<41;n++){
    await page.evaluate(n=>openRouteAtlas(n,'normal',false,1),n);
    const tabs=page.locator('.route-choice[data-four-routes]'),buttons=tabs.locator('button[data-route]');
    assert.equal(await buttons.count(),4);
    const bounds=await tabs.evaluate(e=>{const r=e.getBoundingClientRect(),b=[...e.children].map(b=>{const q=b.getBoundingClientRect();return {left:q.left,right:q.right,top:q.top,bottom:q.bottom,height:q.height}});return {r:{left:r.left,right:r.right,top:r.top,bottom:r.bottom},b,height:e.clientHeight,scrollHeight:e.scrollHeight}});
    assert.ok(bounds.b.every(b=>b.top>=bounds.r.top-1&&b.bottom<=bounds.r.bottom+1&&b.left>=bounds.r.left-1&&b.right<=bounds.r.right+1&&b.height>=44),JSON.stringify({n,name,bounds}));
    assert.ok(bounds.scrollHeight<=bounds.height+2,JSON.stringify({n,name,bounds}));
    for(let v=1;v<=4;v++){
     const button=tabs.locator('[data-route="part'+v+'"]');
     if(v!==1)await button.click({timeout:5000});
     assert.equal(await button.getAttribute('aria-pressed'),'true');
     assert.equal(await page.locator('.atlas-detail').getAttribute('data-route'),'part'+v);
     const actual=await page.locator('.atlas-scene-copy strong').textContent();
     assert.ok(actual.startsWith((n+1)+'-'+v+' '),actual);
     assert.equal(await page.locator('.atlas-map-title small').textContent(),'STAGE '+(n+1));
     const goal=page.locator('.atlas-goal strong');
     assert.match(await goal.textContent(),new RegExp('필드몬스터 '+[15,20,25,30][v-1]+'마리'));
     assert.equal((await goal.textContent()).includes('중간 보스'),v===2||v===4);
     assert.equal((await goal.textContent()).includes('최종 보스'),v===4);
     const textBounds=await page.locator('.atlas-records').evaluate(e=>{
      const outer=e.getBoundingClientRect();
      return [...e.querySelectorAll('strong,.atlas-reward b')].map(t=>{
       const r=document.createRange();r.selectNodeContents(t);const b=r.getBoundingClientRect(),parent=t.getBoundingClientRect();
       return {text:t.textContent,fit:b.left>=parent.left-2&&b.right<=parent.right+2&&b.top>=outer.top-2&&b.bottom<=outer.bottom+2};
      });
     });
     assert.ok(textBounds.every(t=>t.fit),JSON.stringify({name,n,v,textBounds}));
    }
    if([0,3,40].includes(n)&&process.env.QA_SCREENSHOTS){await tabs.scrollIntoViewIfNeeded();await page.screenshot({path:path.join(process.env.QA_SCREENSHOTS,name+'-stage-'+n+'.png')})}
    if(n%10===0)console.log(name+' stage '+n+' OK');
   }
   assert.deepEqual(errors,[]);console.log(name+': 41 stages / 164 visible and clickable adventure routes passed');
   await ctx.close();await browser.close();browser=null;
  }
 }finally{if(browser)await browser.close();server.close()}
})().catch(e=>{console.error(e);server.close();process.exitCode=1});
