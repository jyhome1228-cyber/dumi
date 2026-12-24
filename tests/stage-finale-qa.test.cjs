const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const root=path.resolve(__dirname,'..'),read=f=>fs.readFileSync(path.join(root,f),'utf8');
const game=read('game.js'),field=read('v2/index.html'),sfx=require('../combat-audio.js'),rules=require('../rules.js'),R=require('../records.js');
const slice=(s,a,b)=>{const i=s.indexOf(a),j=s.indexOf(b,i+1);assert.ok(i>=0&&j>i,a);return s.slice(i,j)};
const manifest=process.env.DUMI_QA_MANIFEST?new Set(JSON.parse(fs.readFileSync(process.env.DUMI_QA_MANIFEST,'utf8'))):null;
const exists=p=>{p=p.replace(/^\//,'').split('?')[0];return manifest?manifest.has(p):fs.existsSync(path.join(root,p))};
const panel={classList:{add(){}}};
const ctx=vm.createContext({baseMapConfig:rules.mapConfig,DumiRecords:{journey:R.journey,stepXP:R.stepXP,runBP:R.runBP,stageAvailable:()=>true},DumiGuardians:{info:()=>({})},window:{DumiSave:{guestTrialUsed:()=>false,guestTrialCard:()=>''}},records:{journeyXP:0},$ :()=>panel,stageRecords:()=>({}),levelNotice:()=>'',runLootSummary:()=>'',renderRareLoot:()=>'',URL,document:{baseURI:'https://dyumi.site/'}});
vm.runInContext(read('regions.js')+'\n'+read('guardian-folio.js')+'\n'+slice(game,'function mapBackdrop(','function bossArt(')+'\n'+slice(game,'function resultLandscape(','let lastVictoryState')+'\n'+slice(game,'function renderResultLayout(','// Use the combat clock')+'\n'+slice(game,'function watchFinaleImage(','// Only remove the connected paper margin')+'\nfunction mapConfig(n){return newMaps[n]||baseMapConfig(n)}\nthis.maps=Array.from({length:41},(_,n)=>({n,name:mapConfig(n).name,profile:GuardianFolio.profiles[n],art:fieldBossArt(n),land:resultLandscape(n),mobs:newMaps[n]?.mobs,mid:newMaps[n]?.mid}));',ctx);
test('all 41 stages: map name and boss profile agree and all required art paths exist',()=>{
 for(const m of ctx.maps){
  assert.equal(m.name,m.profile.region,'map '+m.n);
  assert.ok(m.profile.name);
  for(const p of [m.art,m.land,'assets/raid-art/'+m.n+'.webp',...(m.mobs||[]).flatMap(x=>[x.src+'.webp',x.fly+'.webp']),...(m.mid?[m.mid.src+'.webp',m.mid.fly+'.webp']:[])])assert.ok(exists(p),m.n+' '+p);
 }
});
test('all 41 stages × four grades × hunt/boss × success/failure have usable and accurate result cards',()=>{
 let cases=0;
 for(const m of ctx.maps)for(const difficulty of ['easy','normal','hero','legend'])for(const hunting of [false,true])for(const won of [false,true]){
  ctx.mode=won?'cleared':'dead';ctx.state={mapStage:m.n,difficulty,hunting,kills:4,count:2,time:64,forestLootBP:123,journeyReward:{gain:100,previous:1,level:1}};
  const result=ctx.renderVictory(64,won),html=ctx.renderResultLayout(result,'');
  assert.ok(html.includes(won?'<h1>CLEAR!</h1>':'<h1>FAILED</h1>'));
  assert.ok(html.includes('스테이지 '+String(m.n).padStart(2,'0')));
  assert.ok(html.includes('assets/raid-art/'+m.n+'.webp'));assert.ok(html.includes('alt="'+m.profile.name+'"'));
  assert.ok(html.includes('data-fallback="'+m.art+'"'));assert.ok(html.includes('1분 04초'));
  assert.doesNotMatch(html,/Next Dungeon|Return to Town|EXP EARNED|LOOT EARNED|DEFEATED|Dungeon results/);assert.match(html,/획득 경험치/);assert.match(html,/획득 BP/);
  assert.ok(html.includes('data-value="'+R.runBP(ctx.state)+'"'));
  assert.ok(html.includes('id="mainMenu"'));assert.ok(html.includes('id="restart"'));
  assert.equal(html.includes('id="resultNextStage"'),won&&(hunting||m.n<40));
  assert.equal(result.next,won?(hunting?m.n:m.n<40?m.n+1:null):null);
  cases++;
 }
 assert.equal(cases,656);
});
test('hunt requires every foe, boss route completes on final boss defeat, endless/free field cannot clear',()=>{
 const c=vm.createContext({endless:false,visit:null,clearedAt:null,huntOnly:false,demovePart:0,finalBoss:{hp:30},foes:[{hp:3},{hp:2}]});
 vm.runInContext(slice(field,'function remainingFoes(','function markDungeonClear('),c);
 for(let stage=0;stage<=40;stage++){
  vm.runInContext('clearedAt=null',c);c.endless=false;c.visit=null;c.huntOnly=false;c.finalBoss.hp=30;c.foes[0].hp=1;c.foes[1].hp=1;assert.equal(c.dungeonComplete(),false);
  c.finalBoss.hp=0;assert.equal(c.dungeonComplete(),true);c.huntOnly=true;assert.equal(c.dungeonComplete(),false);
  c.foes[0].hp=0;assert.equal(c.dungeonComplete(),false);c.foes[1].hp=0;assert.equal(c.dungeonComplete(),true);
  c.demovePart=4;c.huntOnly=false;c.foes[0].hp=1;assert.equal(c.dungeonComplete(),false);c.foes[0].hp=0;assert.equal(c.dungeonComplete(),true);c.demovePart=0;c.endless=true;assert.equal(c.dungeonComplete(),false);c.endless=false;c.visit={};assert.equal(c.dungeonComplete(),false);
 }
});
test('every stage and five combat archetypes have a unique audio profile, including Teator',()=>{
 const seen=new Set();
 for(let n=0;n<=40;n++)for(const i of [2,3,4,5,8]){
  const p=sfx.profile(n,i);assert.ok(Number.isFinite(p.pitch)&&p.pitch>100&&p.pitch<1200);assert.equal(p.boss,i>=5);seen.add(JSON.stringify(p));
 }
 assert.equal(seen.size,205);assert.equal(sfx.profile(36,8).element,'leaf');assert.equal(sfx.profile(37,8).element,'stone');assert.equal(sfx.profile(38,8).element,'spore');
});
test('failed image uses one same-stage fallback and never retries indefinitely',()=>{
 const el={isConnected:true,complete:true,naturalWidth:0,hidden:false,src:'https://dyumi.site/assets/raid-art/40.webp',events:new Map(),addEventListener(k,fn){this.events.set(k,fn)},removeEventListener(k){this.events.delete(k)}};
 ctx.watchFinaleImage(el,'/v2/teator40/8.webp');assert.equal(el.src,'/v2/teator40/8.webp');
 el.events.get('error')();assert.equal(el.hidden,true);assert.equal(el.events.size,0);
 let painted=0;el.hidden=false;el.complete=true;el.naturalWidth=800;ctx.watchFinaleImage(el,'/v2/teator40/8.webp',()=>painted++);assert.equal(painted,1);assert.equal(el.events.size,0);
});
