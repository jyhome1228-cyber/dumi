/* Actual game pages, isolated guest saves; desktop and touch layouts. */
const {chromium}=require('playwright'),{createServer}=require('node:http'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css','.webp':'image/webp','.png':'image/png','.svg':'image/svg+xml','.json':'application/json'};
const server=createServer((req,res)=>{try{let f=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));if(!f.startsWith(root+path.sep))throw Error();if(fs.statSync(f).isDirectory())f=path.join(f,'index.html');res.writeHead(200,{'Content-Type':types[path.extname(f)]||'application/octet-stream'});res.end(fs.readFileSync(f))}catch{res.writeHead(404);res.end()}});
// Loopback only. Use the game's field, input handlers and 12ms steps. The scripted
// layouts below isolate controls from attack RNG. forest-browser-qa runs full fights.
const repetitions=Number(process.env.QA_REPEAT||10);
async function run(browser,origin,name,width,height){
 const touch=name!=='desktop',viewport={width,height};
 const ctx=await browser.newContext({viewport,hasTouch:touch,isMobile:touch,reducedMotion:'reduce'});
 const page=await ctx.newPage(),errors=[];
 try{
  page.setDefaultTimeout(9000);
  page.on('pageerror',e=>errors.push(e.message));
  await ctx.route('**/*',r=>r.request().url().startsWith(origin+'/')?r.continue():r.abort());
  await ctx.addInitScript(()=>{
   if(location.pathname==='/game/')localStorage.setItem('dumi-adventure-records-v1',JSON.stringify({
    version:1,journeyXP:4*330000,bp:1000,forestStarterSaved:true,firstForestQuest:'claimed',firstGuardianLesson:'done',
    firstForestGuideDone:true,adventureWelcomeSeen:true,careerArtSeen:3,careerNoticeSeen:3,progression:{welcome:true}
   }));
   if(location.pathname==='/v2/index.html'){
    // Advance the combat clock explicitly between input events, independent of load.
    const raf=window.requestAnimationFrame.bind(window);
    window.requestAnimationFrame=fn=>fn===window.frame?0:raf(fn);
   }
  });
  await page.goto(origin+'/game/',{waitUntil:'domcontentloaded'});await page.locator('#accountGuest').click({timeout:20000});
  await page.waitForFunction(()=>window.__dumiTownEntered&&!window.__dumiTownArriving&&!DumiSave.isBusy(),null,{timeout:25000});
  await page.evaluate(()=>openRouteAtlas(0,'normal',false,1));
  await page.locator('#atlasGo').click();
  const f=await (await page.waitForSelector('.forest-session iframe')).contentFrame();
  await f.waitForFunction(()=>window.__dumiForestStage==='forest-ready'&&ready,null,{timeout:25000});
  await f.evaluate(()=>{
   window.focus();visitConsumed=true;autoArea=false;autoMend=false;
   const guard=foes.find(e=>e.i<5);
   Object.assign(guard,{x:5200,y:584,start:5200,f:floors[0],next:Infinity});
   foes.splice(0,foes.length,guard);
   window.fixture=(level=0,x=500)=>{
    releaseControls();stopHunt();loot=[];casts.length=0;
    Object.assign(p,{x,y:floors[level][2],floor:floors[level],hp:maxHP,jumps:0,v:0,ready:0,next:0,swing:-1,drop:0,diving:false,dash:0,rush:0});
    if(pendingRenderResize)draw();
   };
   fixture();draw();
  });
  const cdp=await ctx.newCDPSession(page);
  const element=async(sel,id,dx=0,dy=0)=>{
   const b=await f.locator(sel).boundingBox();
   assert.ok(b&&b.width>=40&&b.height>=40,sel+' has no usable touch area');
   return {id,x:Math.round(b.x+b.width*(.5+dx)),y:Math.round(b.y+b.height*(.5+dy))};
  };
  const dispatch=(type,...touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints});
  const state=n=>f.evaluate(n=>{
   for(let i=0;i<n;i++)step(.012);
   return {jumps:p.jumps,x:p.x,y:p.y,v:p.v,land:floors.indexOf(p.floor),attack:attackPointer!==null||keys.has('KeyD'),
    dir:joyX||Number(has('Right'))-Number(has('Left')),hunt:autoHunt,swing:p.swing,held:keys.size,buffer:p.buffer,
    joy:joyPointer!==null,button:attackButton.classList.contains('held'),rush:p.rush>t,skill:skillPointers.size};
  },n);
  const reset=(l,x)=>f.evaluate(([l,x])=>fixture(l,x),[l,x]);
  const hunt=async()=>{const b=f.locator(touch?'#huntAuto':'#huntDesktop');await (touch?b.tap():b.click());assert.equal(await b.getAttribute('aria-pressed'),'true')};
  const clean=async()=>{
   const s=await state(0);
   assert.ok(!s.attack&&!s.held&&!s.joy&&!s.dir&&!s.button&&!s.buffer&&!s.skill,JSON.stringify(s));
  };
  const shot=async tag=>{if(process.env.QA_SCREENSHOTS){await f.evaluate(()=>draw());await page.screenshot({path:path.join(process.env.QA_SCREENSHOTS,name+'-'+tag+'.png')})}};
  const key=page.keyboard;
  await shot('field');
  for(let i=0;i<repetitions;i++){
   const dir=i%2?-1:1,k=dir===1?'ArrowRight':'ArrowLeft';
   await reset(1,540);
   const stick=touch&&await element('#mobileStick',1,dir*.28),attack=touch&&await element('#skills [data-k="KeyD"]',2),jump=touch&&await element('#mobileJump',3);
   const startMove=async()=>touch?dispatch('touchStart',stick):key.down(k);
   const startAttack=async()=>touch?dispatch('touchStart',stick,attack):key.down('d');
   const hop=async()=>{if(touch){await dispatch('touchStart',stick,attack,jump);await dispatch('touchEnd',jump)}else await key.press('Space')};
   const endMove=async()=>touch?dispatch('touchEnd',stick):key.up(k);
   const endAttack=async()=>touch?dispatch('touchEnd',attack):key.up('d');
   await hunt();await startMove();
   let s=await state(2);assert.ok(!s.hunt&&s.dir===dir&&(s.x-540)*dir>0,'manual takeover '+JSON.stringify(s));
   await startAttack();await hop();s=await state(9);
   assert.ok(s.jumps===1&&s.v<0&&s.dir===dir&&s.attack&&s.swing>0,JSON.stringify(s));
   await hop();s=await state(8);assert.ok(s.jumps===2&&s.v<0,JSON.stringify(s));
   await hop();const third=await state(1);assert.ok(third.jumps===2&&third.v>s.v,'third jump');
   if(i===0)await shot('jump');
   if(i%2){
    await endMove();s=await state(2);assert.ok(s.attack&&s.dir===0,JSON.stringify(s));await endAttack();
   }else{
    await endAttack();s=await state(2);assert.ok(!s.attack&&s.dir===dir,JSON.stringify(s));await endMove();
   }
   s=await state(140);assert.ok(s.land>=0&&s.jumps===0,JSON.stringify(s));
   await reset(1,500);
   if(touch){
    const down=await element('#mobileStick',1,0,.31);await dispatch('touchStart',down);await dispatch('touchEnd',down);
   }else{await key.down('ArrowDown');await key.press('Space');await key.up('ArrowDown')}
   s=await state(18);assert.ok(s.land===-1&&s.y>411&&s.jumps===1,'drop '+JSON.stringify(s));
   const singleJump=async()=>{if(touch)await page.touchscreen.tap(jump.x,jump.y);else await key.press('Space')};
   await singleJump();s=await state(9);await singleJump();const extra=await state(1);
   assert.ok(s.jumps===2&&s.v<0&&extra.v>s.v,'air jump after drop '+JSON.stringify(extra));
   await reset(1,dir>0?924:271);
   await startMove();s=await state(4);await endMove();
   assert.ok(s.land===-1&&s.jumps===1,'walk off '+JSON.stringify(s));
   await singleJump();s=await state(8);await singleJump();assert.ok(s.jumps===2&&(await state(1)).v>s.v);
   await reset(0,520);await startMove();await startAttack();
   assert.equal((await state(1)).attack,true);
   const layout=await f.evaluate(()=>[innerWidth,innerHeight]);
   await page.setViewportSize({width:height,height:width});
   await f.waitForFunction(()=>keys.size===0&&joyPointer===null&&attackPointer===null);
   await clean();if(touch)await dispatch('touchEnd');else{await key.up(k);await key.up('d')}
   await page.setViewportSize(viewport);
   await f.waitForFunction(([w,h])=>innerWidth===w&&innerHeight===h,layout);
   await f.evaluate(()=>draw());
   await startMove();await startAttack();assert.ok((await state(1)).attack);
   // Headless Chromium does not hide the other tab when a page is foregrounded.
   // Dispatch the lifecycle notifications while the controls are still held.
   await f.evaluate(()=>{
    Object.defineProperty(document,'hidden',{configurable:true,value:true});
    document.dispatchEvent(new Event('visibilitychange'));delete document.hidden;
    document.dispatchEvent(new Event('visibilitychange'));
   });
   await clean();if(touch)await dispatch('touchEnd');else{await key.up(k);await key.up('d')}
   if(!touch){await key.down('ArrowRight');assert.ok(!(await state(1)).rush);await key.up('ArrowRight')}
   // Keyboard and pointer can both own the attack. Releasing one must not
   // cancel the other, even on a tablet with a hardware keyboard.
   await reset(0,510);
   const hit=touch?attack:await element('#skills [data-k="KeyD"]',2);
   await key.down('d');
   if(touch)await dispatch('touchStart',hit);
   else{await page.mouse.move(hit.x,hit.y);await page.mouse.down()}
   assert.ok((await state(1)).button);
   const pointerUp=()=>touch?dispatch('touchEnd',hit):page.mouse.up();
   if(i%2){
    await pointerUp();s=await state(1);assert.ok(s.attack&&!s.button);await key.up('d');
   }else{
    await key.up('d');s=await state(1);assert.ok(s.attack&&s.button);await pointerUp();
   }
   await clean();
   await startMove();await startAttack();await state(1);
   await page.evaluate(()=>window.focus());
   await clean();
   if(touch)await dispatch('touchCancel');else{await key.up(k);await key.up('d')}
   await f.evaluate(()=>window.focus());
   assert.ok(await f.evaluate(()=>!blocked&&!frameErrors&&!paused));
  }
  console.log(name,'input repetitions',repetitions);
  await reset(0,2100);await hunt();
  const sweeps=await f.evaluate(repeats=>{
   const results=[];
   for(let i=0;i<repeats;i++){
    // One rear enemy and one on the upper platform. The last item is intentionally
    // just beyond the lip of a platform. Use normal attack, gravity and collection.
    const base=floors[0],upper=floors[2],low=floors[1];
    const initial=coins;
    Object.assign(p,{x:2100,y:584,v:0,floor:base,jumps:0,hp:maxHP,hit:t+50});
    const old=foes[0],make=(x,f)=>({...old,i:2,x,start:x,f,y:f[2],hp:6,max:6,dir:-1,next:t+90,hit:0,aggro:false,dead:false,fell:undefined});
    const rear=make(1490,base),high=make(820,upper);
    foes.splice(0,foes.length,rear,high);
    const edge={x:low[0],y:low[2],dx:-87,at:t,i:6,size:52,lift:0};
    const top={x:upper[1]-45,y:upper[2],dx:30,at:t,i:5,size:52,lift:0};
    loot=[edge,top];clearedAt=null;
    if(exitButton){exitButton.remove();exitButton=null}
    if(clearTitle){clearTitle.remove();clearTitle=null}
    setHunt(true);const start=t;let maxIdle=0,idle=0,rev=0,lastDir=0,early=false;
    for(let j=0;j<1900;j++){
     const x=p.x,y=p.y,hp=high.hp+rear.hp;
     step(.012);
     if((clearedAt!==null||exitButton)&&remainingFoes(foes)>0)early=true;
     if(x===p.x&&y===p.y&&hp===high.hp+rear.hp)idle+=.012;else idle=0;
     maxIdle=Math.max(idle,maxIdle);
     if(huntDirection&&lastDir&&huntDirection!==lastDir)rev++;
     if(huntDirection)lastDir=huntDirection;
     if(!autoHunt||paused)break
    }
    results.push({seconds:+(t-start).toFixed(2),remaining:remainingFoes(foes),edge:loot.includes(edge),top:loot.includes(top),collected:coins-initial,
     complete:dungeonComplete(),autoHunt,early,rev,maxIdle:+maxIdle.toFixed(2)});
   }
   return results;
  },repetitions);
  for(const r of sweeps)assert.ok(r.complete&&!r.early&&!r.remaining&&!r.edge&&!r.top&&r.collected>=2&&!r.autoHunt&&r.maxIdle<2&&r.rev<10,JSON.stringify(r));
  assert.deepEqual(errors,[]);console.log(name,'PASS',sweeps.length,'sweeps, longest idle',Math.max(...sweeps.map(r=>r.maxIdle)));
 }finally{await ctx.close()}
}
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const browser=await chromium.launch({headless:true,executablePath:process.env.QA_CHROMIUM||undefined,args:['--no-sandbox','--disable-dev-shm-usage']});
 try{
  for(const [name,w,h] of [['desktop',1365,900],['portrait',390,844],['landscape',844,390]]){
   if(!process.env.QA_MODE||process.env.QA_MODE===name)await run(browser,'http://127.0.0.1:'+server.address().port,name,w,h);
  }
 }finally{await browser.close();server.close()}
})().catch(e=>{console.error(e);server.close();process.exitCode=1});
