// Loopback battle QA. One fresh frame per fight, no cloud storage, no live account.
// Run with QA_MODE=desktop|landscape|portrait, QA_CASE=maps|boss and QA_REPORT=...jsonl.
const {chromium}=require('playwright');
const fs=require('node:fs'),path=require('node:path'),{createServer}=require('node:http');
const assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),mode=process.env.QA_MODE||'desktop',bossOnly=process.env.QA_CASE==='boss';
const mobile=mode!=='desktop',viewport=mobile?mode==='portrait'?{width:390,height:844}:{width:844,height:390}:{width:1365,height:900};
const extension={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css','.webp':'image/webp','.png':'image/png','.json':'application/json'};
const server=createServer((req,res)=>{
 try{
  const name=new URL(req.url,'http://localhost').pathname;
  if(name==='/'){
   res.setHeader('Content-Type','text/html; charset=utf-8');
   return res.end('<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><style>iframe{position:fixed;inset:0;width:100%;height:100%;border:0}</style><iframe></iframe>');
  }
  const f=path.resolve(root,'.'+decodeURIComponent(name));
  if(!f.startsWith(root+path.sep))throw Error();
  res.writeHead(200,{'Content-Type':extension[path.extname(f)]||'application/octet-stream'});
  fs.createReadStream(f).on('error',()=>res.destroy()).pipe(res);
 }catch{res.writeHead(404);res.end()}
});
async function enter(ctx,origin,n,part){
 const page=await ctx.newPage(),errors=[];
 page.on('pageerror',e=>errors.push(e.message.slice(0,200)));
 await page.goto(origin+'/');
 const query=new URLSearchParams({stage:n,part,hunt:part===4?0:1,run:'normal',lv:60,hp:398,mp:100,atk:35,def:4,
  seaMotion:1,steamMotion:1,clockMotion:1,lavaMotion:1,mossMotion:1,skyMotion:1,scrapMotion:1,teatorArt:2});
 const f=page.frames()[1];
 await f.goto(origin+'/v2/index.html?'+query,{waitUntil:'domcontentloaded'});
 await f.waitForFunction(()=>window.__dumiForestStage==='forest-ready'&&ready,null,{timeout:18000}).catch(e=>{throw Error(errors.join(' ')||e.message)});
 const stats=await f.evaluate(()=>{
  window.focus();visitConsumed=true;draw();
  const types=[...new Set(foes.map(e=>e.i))];
  const sizes=types.map(i=>Math.round(displayWidth(i)*canvas.clientWidth/W));
  const layout=foes.every(e=>e.x>=e.f[0]&&e.x<=e.f[1]&&e.y===e.f[2]&&art[e.i]?.naturalWidth);
  return {n:routeId,part:demovePart,mobile:mobileBattle,fields:foes.filter(e=>e.i<5).length,mid:foes.filter(e=>e.i===5).length,
   boss:foes.filter(e=>e.i===8).length,layout,sizes,types,finalMax:finalBoss.max};
 });
 assert.ok(stats.n===n&&stats.part===part&&stats.mobile===mobile&&stats.layout&&stats.sizes.every(v=>v>0),JSON.stringify(stats));
 assert.equal(stats.fields,10+5*part);assert.equal(stats.mid,Number(part%2===0));assert.equal(stats.boss,Number(part===4));
 return {page,f,stats,errors}
}
async function playMap(f){
 return f.evaluate(()=>{
  // Draw each actor facing both ways at the initial position, then restore it.
  for(const e of foes){
   const dir=e.dir,lift=e.lift,width=displayWidth(e.i);
   if(!Number.isFinite(lift)||lift<-.01)throw Error('Invalid spawn height '+e.i);
   for(const facing of [-1,1]){
    e.dir=facing;creature(e);
    if(e.lift!==lift||displayWidth(e.i)!==width||e.y!==e.f[2])throw Error('Facing changed elevation or size');
   }
   e.dir=dir
  }
  const guarded=[];
  if(demovePart%2===0){
   // Leave the mid-boss or a summon alone and ask for results, then restore the actual roster.
   const roster=foes.slice();
   for(const survivor of [mid,{...roster[0],summoned:true}]){
    foes.splice(0,foes.length,survivor);afterBattle();
    guarded.push(!exitButton&&!clearTitle&&!dungeonComplete());
   }
   foes.splice(0,foes.length,...roster)
  }
  setHunt(true);autoMend=true;autoArea=true;
  let early=false;
  for(let j=0;j<20000&&!paused&&!blocked&&!exitButton;j++){
   step(.012);
   if(j%150===0)draw();
   if((dungeonComplete()||exitButton)&&remainingFoes(foes)>0)early=true
  }
  draw();
  return {guarded,hp:p.hp,kills:count,seconds:+t.toFixed(3),remaining:remainingFoes(foes),won:dungeonComplete(),exit:!!exitButton,early,
   error:blocked||!!frameErrors,position:Math.round(p.x)};
 });
}
async function encounter(f,page,n){
 // The first cast is tested in isolation. Only the arrangement is scripted.
 // Both runs use the real AI, collisions, movement and damage calculation.
 await f.evaluate(()=>{
  autoArea=false;autoMend=false;stopHunt();
  const original={...finalBoss};
  window.setupDuel=()=>{
   releaseControls();t=4;lastBattleHud=-Infinity;shield=0;mp=maxMP;clearedAt=null;
   fx=[];casts=[];loot=[];hazards.length=spores.length=sparks.length=receivedDamage.length=0;
   Object.assign(p,{x:5370,y:584,dir:1,v:0,floor:floors[0],hit:0,hp:maxHP,ready:0,next:0,slow:0,still:0,jumps:0,drop:0,diving:false,dash:0,rush:0,reverse:0,venom:0});
   mid.hp=0;foes.splice(0,foes.length,finalBoss);
   for(const key of Object.keys(finalBoss))delete finalBoss[key];
   Object.assign(finalBoss,original,{next:t,dir:-1});alertBoss(finalBoss);
   step(.012);followField(0,true);draw();window.began=t;window.firstStrike=null;window.replyAt=null;
   return {area:mapTag.textContent,name:names[8],move:finalBoss.title||'도토리 비',delay:+(finalBoss.slam-t).toFixed(3)}
  };
  window.advance=seconds=>{
   while(t-began<seconds&&!blocked&&!paused){
    step(.012);
    if(finalBoss.hp<finalBoss.max&&replyAt===null)window.replyAt=+(t-began).toFixed(3);
    if(p.hp<maxHP&&firstStrike===null)window.firstStrike=+(t-began).toFixed(3);
   }
   draw();
   const bar=chief.getBoundingClientRect(),nav=locationBar.getBoundingClientRect();
   const overlap=bar.left<nav.right&&bar.right>nav.left&&bar.top<nav.bottom&&bar.bottom>nav.top;
   return {hud:moveLabel.textContent,overlap,loss:maxHP-p.hp,elapsed:+(t-began).toFixed(3),first:firstStrike,hitAt:window.replyAt,
   open:finalBoss.counterAt?+(finalBoss.counterAt-began).toFixed(3):null,close:finalBoss.recoverUntil?+(finalBoss.recoverUntil-began).toFixed(3):null,damage:finalBoss.max-finalBoss.hp,
    x:Math.round(p.x),turn:finalBoss.turn,active:hazards.length,blocked:blocked||!!frameErrors};
  };
 });
 const tick=s=>f.evaluate(x=>advance(x),s);
 const info=await f.evaluate(()=>setupDuel());
 const standing=await tick(2.07);
 await f.evaluate(()=>{p.hurtAt=-1;setupDuel()});
 const wave=[2,7,21,22,23,25,26,27,29].includes(n);
 const distance=({12:178,13:84,14:168,15:88,16:77,18:132,19:132,20:132})[n];
 const timing=distance?(n===12?.62:.37):wave?.98:[9,10].includes(n)?1.24:n===17?1.03:n===11?.68:n===0?.42:[32,35].includes(n)?.72:Math.max(.42,info.delay-.18);
 const jump=()=>mobile?f.locator('#mobileJump').tap():page.keyboard.press('Space');
 await tick(timing);
 if(process.env.QA_SHOTS){
  fs.mkdirSync(process.env.QA_SHOTS,{recursive:true});
  await page.screenshot({path:path.join(process.env.QA_SHOTS,n+'-'+mode+'-cast.png')});
 }
 if(distance){
  if(mobile){
   const stick=await f.locator('#mobileStick').boundingBox();
   const cdp=await page.context().newCDPSession(page);
   await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{id:1,x:stick.x+stick.width*.21,y:stick.y+stick.height*.5}]});
   await tick(timing+distance/348);
   await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await cdp.detach();
  }else{
   await page.keyboard.down('ArrowLeft');await tick(timing+distance/348);await page.keyboard.up('ArrowLeft');
  }
 }else{
  await jump();
  if([17,27,29].includes(n)){await tick(timing+.65);await jump()}
 }
 const planned=distance?(n===12?2.13:n===13?1.92:info.delay+.33):[17,27,29].includes(n)?timing+1.78:timing+.89;
 const counterAt=Math.max(planned,(standing.open||0)+.02);
 const evasion=await tick(counterAt);
 if(process.env.QA_SHOTS)await page.screenshot({path:path.join(process.env.QA_SHOTS,n+'-'+mode+'-reply.png')});
 if(mobile)await f.locator('#skills [data-k="KeyD"]').tap();else await page.keyboard.press('d');
 const counter=await tick(counterAt+.29);
 return {...info,standing,evasion,counter,strategy:distance?'left':([17,27,29].includes(n)?'double':'jump'),timing,distance,counterAt};
}
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const origin='http://127.0.0.1:'+server.address().port;
 const browser=await chromium.launch({executablePath:process.env.QA_CHROMIUM||undefined,headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});
 try{
  const ctx=await browser.newContext({viewport,hasTouch:mobile,isMobile:mobile});
  await ctx.addInitScript(()=>{
   if(location.pathname!=='/v2/index.html')return;
   const raf=window.requestAnimationFrame.bind(window);
   window.requestAnimationFrame=fn=>fn===window.frame?0:raf(fn);
  });
  const stages=process.env.QA_STAGES?process.env.QA_STAGES.split(',').map(Number):Array.from({length:41},(_,i)=>i);
  for(const n of stages)for(const part of (bossOnly?[4]:[1,2,3,4])){
   const row={n,part,mode,pass:false};
   try{
    const {page,f,stats,errors}=await enter(ctx,origin,n,part);Object.assign(row,stats);
    if(bossOnly){
     const r=await encounter(f,page,n);Object.assign(row,r);
     assert.ok(r.standing.loss>0&&!r.evasion.loss&&!r.counter.loss&&r.counter.damage>0&&!r.counter.blocked,'evade or counter');
     assert.ok(r.evasion.open>0&&r.evasion.elapsed>=r.evasion.open&&r.counter.hitAt>r.evasion.elapsed&&r.counter.hitAt<=r.evasion.close,'outside recovery');
     assert.ok(!r.evasion.overlap&&r.evasion.hud.includes('반격 기회'),'boss HUD');
    }else{
     const r=await playMap(f);Object.assign(row,r);assert.ok(!r.error&&r.won&&r.exit&&!r.early&&!r.remaining&&r.guarded.every(Boolean),'battle did not finish');
    }
    assert.deepEqual(errors,[]);row.pass=true;
   }catch(e){row.reason=e.message.slice(0,320);process.exitCode=1}
   finally{for(const page of ctx.pages())await page.close()}
   const line=JSON.stringify(row);console.log(line);if(process.env.QA_REPORT)fs.appendFileSync(process.env.QA_REPORT,line+'\n')
  }
 }finally{await browser.close();server.close()}
})().catch(e=>{console.error(e);server.close();process.exitCode=1});
