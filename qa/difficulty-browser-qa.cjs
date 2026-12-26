// Run QA_MODE=desktop|portrait|landscape node qa/difficulty-browser-qa.cjs
// Each sample uses its own isolated field, with the same three seeds per grade.
// No account, network service, damage, AI, cooldown or reward overrides.
const {chromium}=require('playwright');
const {createServer}=require('node:http');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),R=require('../records.js'),env=process.env;
const mode=env.QA_MODE||'desktop',touch=mode!=='desktop';
const viewport=touch?mode==='portrait'?{width:390,height:844}:{width:844,height:390}:{width:1365,height:900};
const equipment=require('../equipment.js');
const stats=vm.runInNewContext(fs.readFileSync(path.join(root,'dumi-stats.js'),'utf8')+'\nDumiStats',{DumiRecords:R});
const server=createServer((req,res)=>{
 const url=new URL(req.url,'http://localhost');
 if(url.pathname==='/'){
  res.setHeader('content-type','text/html;charset=utf-8');
  return res.end('<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><iframe style="position:fixed;inset:0;border:none;width:100%;height:100%"></iframe>');
 }
 const file=path.resolve(root,'.'+decodeURIComponent(url.pathname));
 if(!file.startsWith(root+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile()){res.writeHead(404);return res.end()}
 res.setHeader('content-type',({'.js':'text/javascript','.html':'text/html;charset=utf-8','.webp':'image/webp','.png':'image/png','.css':'text/css'})[path.extname(file)]||'application/octet-stream');
 res.setHeader('cache-control','max-age=3600');
 fs.createReadStream(file).on('error',()=>res.destroy()).pipe(res);
});
function fixture(lv){
 const hp=Math.round(20*(lv-1)/59),def=Math.round(4*(lv-1)/59);
 const s=stats.initial({journeyXP:(lv-1)*R.stepXP,levelStats:{hp,def,atk:lv-1-hp-def}});
 const gear={gearSlots:{},gearOwned:{},gearRanks:{}};
 if(env.QA_GEAR==='teator'){
  for(const i of [36,37,38,40]){
   const {slot,id}=equipment.forStage(i);
   gear.gearSlots[slot]=id;gear.gearOwned[id]=true;gear.gearRanks[id]=Number(env.QA_RANK||7);
  }
 }
 const extra=equipment.bonus(gear,80+s.hpBonus);
 return {lv,bookAtk:Number(env.QA_SETS||0)+Number(env.QA_GROWTH||0),hp:80+s.hpBonus+extra.hp,mp:s.maxMp,atk:s.baseAtk+s.stats.atk+extra.atk,def:s.baseDef+s.stats.def/2+extra.def};
}
async function play(page,origin,n,grade,lv,seed){
 const actor=fixture(lv);
 const q=new URLSearchParams({stage:n,part:4,run:grade,...actor,qaSeed:seed});
 const frame=page.frames()[1];
 await frame.goto(origin+'/v2/index.html?'+q,{waitUntil:'domcontentloaded'});
 await frame.waitForFunction(()=>window.__dumiForestStage==='forest-ready'&&ready,null,{timeout:15000});
 const result=await frame.evaluate(()=>{
  visitConsumed=true;
  const original=receiveHit,heal=mend,protection=protectFromDefeat;
  let loss=0,heals=0,saves=0,hits=0;
  const perType={};
  protectFromDefeat=function(){const r=protection();if(r)saves++;return r};
  mend=function(){const before=eAt;heal();if(before!==eAt)heals++};
  receiveHit=function(amount,source){
   const before=p.hp,used=saves;
   original(amount,source);
   const delta=before-(saves>used?0:p.hp);
   if(delta>0){hits++;loss+=delta;const key=source?.i??0;perType[key]=(perType[key]||0)+delta}
  };
  const foeHP=[...foes].reduce((v,e)=>v+e.max,0);
  const fieldHit=incomingFrom({i:2},4),bossHit=incomingFrom({i:8},9);
  const start=t;
  setHunt(true);autoMend=true;autoArea=true;
  for(let j=0;j<25000&&!exitButton&&!paused&&!blocked;j++)step(.012);
  return {stage:routeId,level:heroLv,grade:difficulty,mobile:mobileBattle,win:dungeonComplete(),kills:count,
   bossMax:finalBoss.max,foeHP,fieldHit,bossHit,loss,hits,heals,saves,perType,hp:p.hp,seconds:+(t-start).toFixed(3),error:blocked||!!frameErrors};
 });
 assert.ok(!result.error&&result.stage===n&&result.level===lv&&result.grade===grade&&result.mobile===touch,JSON.stringify(result));
 assert.ok(result.win||result.hp===0,'undecided fight '+JSON.stringify(result));
 return {mode,seed,actor,...result};
}
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const origin='http://127.0.0.1:'+server.address().port;
 const browser=await chromium.launch({executablePath:env.QA_CHROMIUM||undefined,args:['--no-sandbox','--disable-dev-shm-usage']});
 try{
  const ctx=await browser.newContext({viewport,isMobile:touch,hasTouch:touch});
  await ctx.addInitScript(()=>{
   if(location.pathname!=='/v2/index.html')return;
   let seed=+new URLSearchParams(location.search).get('qaSeed');
   Math.random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
   const raf=window.requestAnimationFrame.bind(window);
   window.requestAnimationFrame=f=>f===window.frame?0:raf(f);
   // Skip only the title delay. Assets are still decoded before combat.
   const defer=window.setTimeout.bind(window);
   window.setTimeout=(f,ms,...args)=>defer(f,[320,800].includes(ms)&&document.querySelector('#loading.reveal')?0:ms,...args);
  });
  const errors=[];
  let page;
  async function freshPage(){
  if(page)await page.close();
  page=await ctx.newPage();
  page.on('pageerror',e=>errors.push(e.message));
  await page.goto(origin+'/');
  }
  const stages=env.QA_STAGES?env.QA_STAGES.split(',').map(Number):Array.from({length:41},(_,i)=>i);
  const grades=(env.QA_GRADES||'easy,normal,hero,legend').split(',');
  let batch=0;
  for(const n of stages)for(const group of (env.QA_LEVELS||'60').split(',')){
   const lv=group==='entry'?Math.max(1,R.stageRequirement(n)):+group;
   for(const grade of grades)for(const seed of [701,702,703]){
    if(batch++%24===0)await freshPage();
    const row=await play(page,origin,n,grade,lv,seed);
    assert.deepEqual(errors,[]);console.log(JSON.stringify(row));
   }
  }
 }finally{await browser.close();server.close()}
})().catch(e=>{console.error(e);server.close();process.exitCode=1});
