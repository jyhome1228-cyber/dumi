// Decode each forest form once and retain only its square sprite.
const forestSprite=(()=>{
 const cells=new Map();
 return (stage,adult)=>{
  const key=stage+(adult?6:0);
  if(!cells.has(key)){
   const img=new Image();
   img.src='assets/forest-banners/'+(adult?'tumi-v1':'spirits-v1')+'.webp';
   cells.set(key,img.decode().then(()=>{
    const c=document.createElement('canvas');c.width=c.height=512;
    const w=img.naturalWidth/3,h=img.naturalHeight/2;
    c.getContext('2d').drawImage(img,stage%3*w,Math.floor(stage/3)*h,w,h,0,0,512,512);
    return new Promise(resolve=>c.toBlob(b=>resolve(b?URL.createObjectURL(b):null)))
   }).catch(()=>{cells.delete(key);return null}))
  }
  return cells.get(key)
 }
})();
// EASY uses a perspective ground plane. Foot coordinates are independent of jump height.
let grove=null;
function closeGrove(){
 if(!grove)return;
 window.DumiRig?.release();
 DumiTalents.reset();grove.destroy();grove=null;game.classList.remove('in-grove','forest-finished');
}
// Per-stage rigs in hit-count order. Pose, cadence, excursion, joint edge,
// pivot (% of sprite), sweep in degrees. Parts use the same decoded texture.
const wildMotion=(()=>{
 const rigs=[
 ['spring 5 15 T 51 52 11','crawl 9 3 R 61 56 7','trudge 4 4 T 48 43 4'],
 ['hop 7 14 T 50 54 13','walk 6 7 T 52 46 8','trudge 3 5 T 48 40 5'],
 ['spring 6 18 T 52 46 6','hop 4 20 T 50 58 4','crawl 3 2 T 64 39 6'],
 ['buzz 32 9 W 45 51 16','hop 8 11 R 59 60 11','rush 6 5 T 50 45 6'],
 ['flutter 14 11 W 38 54 17','rush 8 8 R 55 57 12','trudge 5 6 T 54 42 6'],
 ['flutter 18 9 W 41 55 19','hop 6 17 T 45 48 12','rush 7 7 R 66 51 9'],
 ['float 5 10 R 64 58 9','walk 9 6 R 57 60 12','trudge 4 6 T 56 41 5'],
 ['swim 9 7 R 69 57 16','crawl 7 4 T 59 52 5','swim 5 10 R 71 58 12'],
 ['rush 10 6 R 64 66 15','rush 7 9 R 67 60 13','trudge 3 6 T 52 34 4'],
 ['float 4 12 R 66 63 10','soar 8 13 W 48 53 14','walk 5 5 W 60 47 9'],
 ['flutter 16 12 W 52 55 14','soar 10 8 W 54 55 11','float 3 9 R 69 58 8'],
 ['bat 17 10 B 50 60 16','hop 5 16 T 48 54 7','crawl 11 4 T 54 53 6'],
 ['crawl 13 3 T 50 57 4','coil 5 6 T 47 64 12','crawl 8 5 T 57 50 10'],
 ['flutter 11 9 W 39 54 13','rush 9 7 R 58 60 10','trudge 4 3 R 69 62 6'],
 ['orbit 4 10 T 54 44 10','pulse 5 13 D 53 52 12','orbit 3 7 R 66 57 8'],
 ['bat 21 9 B 50 60 18','rush 11 6 R 63 54 12','trudge 5 4 T 41 47 7'],
 ['flutter 19 10 W 44 54 15','soar 12 10 W 55 57 14','rush 8 6 R 67 57 16'],
 ['hop 6 12 T 48 43 12','crawl 4 3 T 54 52 4','trudge 3 4 T 55 43 3'],
 ['bat 13 12 B 50 61 14','rush 9 9 R 63 53 13','trudge 4 5 L 34 64 8'],
 ['bat 11 8 B 50 53 13','walk 5 6 R 51 59 8','rush 6 10 W 53 52 10'],
 ['buzz 24 11 T 50 55 11','coil 8 8 T 46 62 14','trudge 6 5 R 67 66 9']
 ].map(row=>row.map(spec=>{const [kind,...a]=spec.split(' ');return {kind,hz:+a[0],amp:+a[1],edge:a[2],x:+a[3],y:+a[4],angle:+a[5]}}));
 // Per-sprite visible area correction, horizontal centering and foot offset.
 const bounds=[[[1.635,-0.69,11],[1.335,-2.41,9.97],[1.194,-1.8,7.21]],[[1.609,-3.7,9.09],[1.379,-0.34,9.09],[1.092,-0.66,5.9]],[[1.77,-0.34,16.22],[1.366,1.18,12.84],[1.141,0.66,7.87]],[[1.461,-0.69,13.06],[1.165,-1.37,7.56],[1.156,1.15,8.85]],[[1.413,0.34,11.34],[1.233,-2.23,8.93],[1.125,-2.62,7.54]],[[1.659,-1.88,18.75],[1.365,0.94,11.88],[1.208,-1.41,10.31]],[[1.615,-3.94,13.56],[1.288,-1.74,8.52],[1.172,-1.15,6.92]],[[1.583,-2.08,13.42],[1.255,0.16,8.04],[1.212,0.14,5.48]],[[1.657,-2.56,11.5],[1.339,-1.29,8.68],[1.158,0.72,4.9]],[[1.442,1.76,13.1],[1.239,0.8,5.79],[1.122,-0.43,4.32]],[[1.739,0.75,18.59],[1.542,-0.13,16.58],[1.399,-0.25,13.57]],[[1.343,0,15.43],[1.323,-1.4,9.35],[1.282,-0.88,7.67]],[[1.931,-0.32,9.94],[1.315,0.47,5.3],[1.338,0.15,4.42]],[[1.352,-1.29,9.65],[1.216,0,7.48],[1.152,-0.29,4.13]],[[1.6,2.19,12.5],[1.329,-0.16,4.69],[1.232,0.69,4.68]],[[1.593,-0.14,22.22],[1.438,-2.98,15.72],[1.123,1.76,13.55]],[[1.372,-2.66,10.34],[1.267,1.26,9.12],[1.214,0.14,4.9]],[[1.712,-0.31,8.46],[1.242,2.24,8.97],[1.183,-0.14,6.63]],[[1.343,-1.41,8.78],[1.286,0,7.21],[1.131,1.87,5.76]],[[1.347,0,7.84],[1.099,-1.46,7.12],[1.236,-2.02,7.78]],[[1.631,0.53,26.4],[1.475,0.8,20],[1.208,2.27,18.13]]];
 function bind(e,n,calm){
  const r=rigs[n][e.mobHits-1];e.rig=r;
  // Resize the drawing only. e.size remains the original combat radius input.
  const [zoom,cx,foot]=bounds[n][e.mobHits-1];
  const side=[0,104,113,122][e.mobHits]*DumiRules.actorScale;
  e.el.style.width=e.el.style.height=side+'px';
  
  const frame=document.createElement('div');
  frame.className='species-frame';
  frame.style.cssText='position:absolute;inset:0;pointer-events:none;transform-origin:center bottom;transform:scale('+zoom+') translate('+cx+'%,'+foot+'%)';
  e.img.before(frame);frame.append(e.img);
  if(calm)return;
  const body=document.createElement('div');
  body.className='species-body';body.style.cssText='position:absolute;inset:0;transform-origin:50% 100%;pointer-events:none';
  e.img.before(body);body.append(e.img);e.body=body;
  const {edge,x,y}=r;
  if(r.kind==='trudge'){e.parts=[];return}
  // Cut on a diagonal for wings. The inner seam stays behind the moving joint.
  const line=edge==='W'?[x-y*.38,0,x+(100-y)*.38,100]:edge==='R'?[x,0,x,100]:edge==='L'?[0,0,x,100]:null;
  const parts=[];
  function joint(ax,ay,poly){
   const img=e.img.cloneNode(false);img.alt='';img.style.transformOrigin=ax+'% '+ay+'%';
   img.style.clipPath='polygon('+poly+')';body.append(img);parts.push(img)
  }
  const clip=p=>e.img.style.clipPath='polygon('+p+')';
  if(edge==='B'){
   joint(36,y,'0 0,35% 0,35% 100%,0 100%');joint(64,y,'65% 0,100% 0,100% 100%,65% 100%');
   clip('30% 0,70% 0,70% 100%,30% 100%')
  }else if(edge==='T'||edge==='D'){
   const top=edge==='T',a=top?0:100,b=100-a,c=y+(top?5:-5);
   joint(x,y,'0 '+a+'%,100% '+a+'%,100% '+y+'%,0 '+y+'%');
   clip('0 '+b+'%,100% '+b+'%,100% '+c+'%,0 '+c+'%')
  }else{
   const left=edge==='L',a=left?0:100,b=100-a,d=left?-5:5;
   const u=left?x:line[0],v=line[2];
   joint(x,y,a+'% 0,'+u+'% 0,'+v+'% 100%,'+a+'% 100%');
   clip(b+'% 0,'+(u+d)+'% 0,'+(v+d)+'% 100%,'+b+'% 100%')
  }
  e.parts=parts
 }
 function pose(e,t,walk,brace,attack,low){
  if(!e.body)return;
  const {kind,hz,amp,angle,edge}=e.rig;
  const p=t*hz+e.phase,w=Math.sin(p),v=Math.cos(p),slow=Math.sin(t*3+e.phase);
  const stride=e.stride*(.7+hz*.06),step=walk?Math.abs(Math.sin(stride)):0;
  let up=0,tilt=0,side=0,s=slow*.014,j=w,fold=1;
  switch(kind){
   case 'buzz':case 'flutter':case 'bat':case 'soar':
    up=amp*(.7+.24*slow-.23*v);tilt=slow*4+(walk?7:0);fold=1-(kind==='buzz'?.19:.13)*(1-v);break;
   case 'pulse':case 'float':case 'orbit':
    up=amp*(.67+.37*w);side=kind==='orbit'?v*5:2*v;tilt=5*v;
    if(kind==='pulse'){s=.075*v;fold=1+.09*w}break;
   case 'swim':up=amp*(.6+.38*slow);side=3*w;tilt=6*slow-3*v;j=-v;break;
   case 'coil':side=4*w;tilt=4*w;s=.045*v;up=step*2;break;
   case 'crawl':side=walk?2*w:0;tilt=walk?3*v:slow;up=step*amp;s+=.045*w;break;
   case 'spring':case 'hop':{
    const f=(walk?stride:p*.45)%(Math.PI)/Math.PI;
    const flight=Math.max(0,(f-.18)/.82);
    up=4*flight*(1-flight)*amp*(walk?1:.23);
    s+=(kind==='spring'?.18:.1)*(f<.18?-Math.sin(f*17.45):Math.sin(flight*Math.PI*2))*(walk?1:.4);
    tilt=step*5;j=-Math.cos(flight*Math.PI*2);break
   }
   default:{
    const heavy=kind==='trudge',run=kind==='rush';
    up=amp*step*(run?step:1);tilt=walk?Math.sin(stride*2)*(heavy?5:3)+(run?5:0):slow;
    if(heavy)tilt+=w*angle*.22;
    s+=walk?(step-.5)*(heavy?.09:.06):0;j=walk?Math.cos(stride):slow*.35;break
   }
  }
  const weight=1.25-e.mobHits*.2;
  if(brace){s=-.13*weight;side=4;tilt=7;up*=.3;j=-.75}
  else if(attack){s=.065;tilt=-10*weight;side=-4;up+=3;j=1}
  const recoil=Math.max(0,((e.flinch||0)-t)/.19);
  if(recoil){side+=recoil*7*weight;tilt+=recoil*12;s-=recoil*.12}
  e.body.style.transform='translate('+side+'px,'+(-up)+'px) rotate('+tilt+'deg) scale('+(1-s*.68)+','+(1+s)+')';
  const degrees=j*angle*(low?.58:1);
  for(let i=0;i<e.parts.length;i++){
   const rot=edge==='B'&&!i?-degrees:degrees;
   // Shear perpendicular to the hinge so pixels along the joint stay fixed.
   const k=Math.tan(rot*Math.PI/180);
   if(edge==='T'||edge==='D')e.parts[i].style.transform='matrix('+fold+',0,'+(-k)+',1,0,0)';
   else{
    const slope=edge==='W'?.38:0;
    e.parts[i].style.transform='matrix('+fold+','+k+','+((1-fold)*slope)+','+(1-k*slope)+',0,0)'
   }
  }
 }
 return {bind,pose}
})();

function openGrove(wreck=false){
 const free=state.fieldSession;
 const wildMap=!wreck&&!free&&state.mapStage>=0&&state.mapStage<=20;
 DumiTalents.reset(!wreck&&!free&&state.mapStage>=1&&state.mapStage<=20);
 const gift=DumiTalents.count;
 const cooldown=()=>1-.15*gift('cool');
 const sea=!wreck&&state.mapStage===7;
 const canyon=!wreck&&state.mapStage===8;
 const sky=!wreck&&state.mapStage===9;
 const stars=!wreck&&state.mapStage===10;
 const phoenix=!wreck&&state.mapStage===16;
 const dark=!wreck&&state.mapStage===15;
 const zero=!wreck&&state.mapStage===14;
 const mirror=!wreck&&state.mapStage===13;
 const desert=!wreck&&state.mapStage===12;
 const mushroom=!wreck&&state.mapStage===11;
 const titan=!wreck&&state.mapStage===17;
 const wolf=!wreck&&state.mapStage===18;
 const thunder=!wreck&&state.mapStage===20;
 const altar=!wreck&&state.mapStage===19;
 const fieldRaid=thunder||altar||wolf||titan||dark||zero||mirror||desert||mushroom||phoenix||stars||sky||canyon||sea||(!wreck&&state.mapStage===6);
 let bubbleAt=15;
 const moon=!wreck&&state.mapStage===5;
 const sunset=!wreck&&state.mapStage===4;
 const gold=!wreck&&state.mapStage===3,dew=!wreck&&state.mapStage===2,growth=fieldRaid||moon||sunset||gold||dew||(!wreck&&state.mapStage===1);
 const elite=growth&&!fieldRaid&&bossPlan?DumiCollection.byId(bossPlan.id):null;
 const forestRun=!free&&!wreck&&state.mapStage>=0&&state.mapStage<=5;
 const theme=forestNames[state.mapStage];
 // Keep the decoded sprite visible even when the GPU canvas draws a blank frame.
 const directRaid=fieldRaid;
 const raidArt=directRaid?new Image():null;
 if(raidArt)raidArt.src='assets/guardians/ancient-'+state.mapStage+'.webp';
 let evolved=false;
 const forestTitle=()=>theme+(evolved?' 튜미 · 2/2':' 듀미 · 1/2')+(elite?' · '+elite.name:'');
 const portraits=forestRun?[false,true].map(adult=>{
  if(!adult||!elite)return forestSprite(state.mapStage,adult);
  const rare=new Image();
  rare.src=src(3,0,false,elite.color);
  return rare.decode().then(()=>rare.src).catch(()=>forestSprite(state.mapStage,true))
 }):null;
 let bossName=forestRun?forestTitle():fieldRaid?DumiExpansion.byStage(state.mapStage).boss:growth?(elite?.name||(moon?'달빛의 파수꾼':sunset?'노을의 파수꾼':gold?'태양의 문지기':dew?'새벽 이슬의 수호자':'고목의 수호자')):'황금 듀미';
 let fight=null;
 const raid=wreck?abyssRun:null,factory=raid?.kind==="machine",giant=raid?.kind==="giant",liquid=raid?.kind==="liquid",targets=()=>wreck?(boss?[...raid.crabs,boss]:raid.crabs):fight?[bossMob,...enemies]:enemies;
 const root=document.createElement('div'),field=document.createElement('div'),notice=document.createElement('div');
 game.classList.add('in-grove');root.className=wreck?'glade':'glade wildwood';field.className='glade-field';notice.className='glade-status';
 if(growth)root.classList.add('growth');
 if(fieldRaid)root.classList.add(thunder?'thunder-hall':altar?'high-altar':wolf?'storm-wilds':titan?'earth-temple':dark?'first-dark':zero?'zero-rift':mirror?'mirror-hall':desert?'time-sands':mushroom?'mushroom':phoenix?'eternal-fire':stars?'starlight':sky?'sky-court':canyon?'canyon':sea?'deepsea':'summit');
 if(moon)root.classList.add('moonlit');
 if(sunset)root.classList.add('sunset');
 if(gold)root.classList.add('golden');
 if(dew)root.classList.add('dew');
 const tint=document.createElement('div');tint.className='battle-tint';field.append(tint);
 root.append(field,notice);game.prepend(root);
 const W=free?2400:1600,H=900,hero=rewardScale()===2,controller=new AbortController(),opts={signal:controller.signal};
 const front=$('front'),label=front.querySelector('span'),stick=$('mobileStick');
 const oldLabel=label.textContent,oldAria=front.getAttribute('aria-label'),oldStick=stick.getAttribute('aria-label');
 label.textContent='땅울림';front.setAttribute('aria-label','땅울림');stick.setAttribute('aria-label','이동 · 위나 좌우 두 번 돌격 · 아래 두 번 땅울림');
 const remaining=node('forest-remaining',root);remaining.hidden=true;
 const skills=node('grove-skills',root);
 skills.innerHTML='<span></span><span></span>';
 const bossMeter=node('grove-meter',root);bossMeter.hidden=true;
 bossMeter.innerHTML='<b></b><span></span>';
 let sweep=false,routeBudget=0,quakeAt=0,verticalAt=-Infinity,verticalDir=0,spawnCount=0;
 function verticalTap(sign,windowMs=350){
  const now=performance.now();
  if(!sceneInputReady()||!sign)return;
  const twice=sign===verticalDir&&now-verticalAt<=windowMs;
  verticalDir=sign;verticalAt=twice?-Infinity:now;
  if(twice)return sign===1?quake():dash(0,-1)
 }
 function quake(auto=false){
  const diving=elapsed<hopEnd;
  if(!sceneInputReady()||((giant||liquid)&&playerStunned())||state.hp<=0||(!diving&&elapsed<quakeAt))return false;
  if(!DumiStats.spend(diving?5:15,auto===true))return false;
  if(diving)hopStart=0;else quakeAt=elapsed+4*cooldown();grounded=true;hopEnd=0;airJumpUsed=false;mobileDoubleAt=null;
  window.DumiAudio?.play('slam');me.landed=elapsed;battleDepth.foot(me,node,me.v,true);
  const radius=(!wreck&&activeTrait()==='orange'?246*1.15:246)*(1+.3*gift('quake')), killsBefore=state.kills;
  fieldSkills.pulse('#ffcb75',radius);const wave=node('grove-wave');Object.assign(wave.style,{left:me.u+'px',top:me.v+'px'});
  setTimeout(()=>wave.remove(),600);
  let count=0;
  for(const e of [...targets()]){
   if(dist(me,e)>radius)continue;
   strike(e,e.big?(wreck?32:9):Math.ceil(e.hp),titan&&fight?'quake':'stomp',true);count++
  }
  for(let i=bolts.length-1;i>=0;i--){
   const b=bolts[i];if(b.hostile&&dist(me,b)<=radius){b.el.remove();bolts.splice(i,1)}
  }
  if(!wreck&&state.stats.hp>=4&&state.kills>killsBefore)state.hp=Math.min(stateHpCap(state),state.hp+(state.kills-killsBefore));
  popup(count?'땅울림 · '+count+'마리 적중':'땅울림','#ffe695');return true
 }
 function skillUI(){
  const dashWait=Math.ceil(rushReadyAt-elapsed),diving=elapsed<hopEnd,quakeWait=diving?0:Math.ceil(quakeAt-elapsed);
  DumiStats.mark(front,diving?5:15,diving?0:quakeAt,4*cooldown());
  setText(skills.firstChild,'↑↑ 돌격 · MP 10  '+(dashWait>0?dashWait+'초':'준비'));
  setText(skills.lastChild,diving?'↓↓ 내려찍기 · MP 5':'↓↓ 땅울림 · MP 15  '+(quakeWait>0?quakeWait+'초':'준비'));
  skills.firstChild.classList.toggle('waiting',dashWait>0);skills.lastChild.classList.toggle('waiting',quakeWait>0);
  setText(label,diving?'내려찍기':quakeWait>0?quakeWait+'초':'땅울림');
  if(mode==='running')battleCues.sync(bossMob,wreck?bossMob?.c.name:bossName);
  if(bossMeter.hidden!==!bossMob)bossMeter.hidden=!bossMob;
  if(bossMob){
   const ratio=bossMob.hp/bossMob.maxHp;
   if(fight)setText(bossMeter.firstChild,fight.label());
   else setText(bossMeter.firstChild,(wreck?raid.phase+(factory||giant||liquid?'/3 · ':'/2 · ')+bossMob.c.name+'  ':bossName+(elapsed<bossMob.weakUntil?' · 약점 '+Math.ceil(bossMob.weakUntil-elapsed)+'초':'')+'  ')+(giant||liquid?raid.phase===3?'· 분노  ':'':ratio<=.5?'· 분노  ':'')+Math.ceil(bossMob.hp)+' / '+bossMob.maxHp);
   paintBossRows(bossMeter.lastChild,ratio)
  }
 }
 const keys=new Set(),items=[],bolts=[],rand=(a,b)=>a+(b-a)*Math.random(),dist=(a,b)=>Math.hypot(a.u-b.u,(a.v-b.v)*1.32);
 const scaleAt=v=>.69+.39*v/H;
 const visualScale=q=>q.mobHits ? .94+.10*q.v/H:scaleAt(q.v);
 let nextUI=0,path=[],bossMob=null,warn=null,bossDone=false,portal=null,spawnAt=3,itemAt=1,hopEnd=0,hopStart=0,dashEnd=0,dashX=0,dashY=0,hitAt=0,announceEnd=0,scale=1,left=0,top=0,lastWidth=0,lastHeight=0;
 function node(cls,parent=field){const el=document.createElement('div');el.className=cls;parent.append(el);return el}
 const calm=matchMedia("(prefers-reduced-motion: reduce)").matches;
 const fx=createArenaDepth(field,state.mapStage,raid,calm);
 const actorScale=DumiRules.actorScale;
 const bossScale=1.1;
 const bossClass=/\b(glade-king|wreck-king|gorge-titan|factory-chief|ooze-queen|[a-z]+-lord)\b/;
 function entity(cls,u,v,size,url){
  // Scale the sprite box around its foot anchor, leaving terrain and loot in world units.
  if(!/^(growth-home|growth-ship|glade-item|plane-orb)\b/.test(cls))size*=bossClass.test(cls)?bossScale:actorScale;
  const el=node('glade-object '+cls);el.style.width=size+'px';el.style.height=size+'px';
  const img=document.createElement('img');img.alt='';img.draggable=false;img.src=url;el.append(img);
  const q={el,img,u,v,size};
  if(cls==='wreck-king'){
   q.directSprite=true;
   img.alt=raid.phase===2?'심연의 듀라켄':'듀라켄';
   img.onerror=()=>{img.onerror=null;img.src=window.krakenBackup||window.DumiAbyssArt.abyssFront};
   if(img.complete&&!img.naturalWidth)img.onerror()
  }
  if(directRaid&&cls.endsWith('-lord')){
   q.directSprite=true;
   el.classList.add('direct-guardian');
   const backup=window.bossBackups?.[state.mapStage]||src(3,0,false,'green');
   img.alt=DumiExpansion.byStage(state.mapStage).boss;
   // Bind the real image directly. Never depend on a separate preload event.
   img.onerror=()=>{img.onerror=null;img.src=backup};
   if(img.getAttribute('src')!==raidArt.getAttribute('src'))img.src=raidArt.src;
   if(img.complete&&!img.naturalWidth)img.onerror()
  }
  paint(q);if(bossClass.test(cls))battleDepth.attach(q);return q
 }
 function paint(q){
  q.el.style.transform='translate3d('+q.u+'px,'+q.v+'px,0) translate(-50%,-100%) scale('+visualScale(q)+')';
  const depth=Math.round(q.v);if(q.depthIndex!==depth)q.el.style.zIndex=q.depthIndex=depth
 }
 const blocks=[];
 if(!free&&growth&&!dew&&!gold&&!sunset&&!moon&&!fieldRaid){
  entity('growth-home',1260,391,272,'assets/house.png');
  blocks.push([1162,277,1358,397])
 }
 // Clip only the corners of the floor. Collision uses the scaled foot, not the canopy.
 function meadow(u,v){
  const back=thunder?360:altar||wolf?365:titan?354:dark?355:zero?325:296;
  if(!arenaFloor(free?u*1600/W:u,v,back,sky?48:32))return false;
  return !blocks.some(([l,t,r,b])=>u>l-16&&u<r+16&&v>t&&v<b)
 }
 for(const [u,v,s] of wreck?[]:free?[[314,499,135],[764,701,120],[1180,432,142],[1590,665,127],[2060,492,135]]:thunder?[[409,569,150],[1191,569,150]]:altar?[[410,545,147],[1190,615,147]]:wolf?[[421,577,151],[1179,577,151]]:titan?[[417,560,146],[1183,560,146]]:dark?[[404,587,150],[1196,587,150]]:zero?[[390,583,147],[1210,583,147]]:mirror?[[408,548,148],[1192,548,148]]:desert?[[414,605,149],[1190,487,149]]:mushroom?[[426,522,162],[1178,642,172]]:phoenix?phoenixAltars:stars?[[420,555,146],[1180,555,146]]:sky?skyPillars:canyon?[[415,613,156],[1184,498,148]]:sea?[[418,528,155],[1175,638,159]]:fieldRaid?[[449,561,151],[1146,559,153]]:moon?[[395,560,141],[651,429,127],[968,631,146],[1220,461,137]]:sunset?[[455,470,140],[624,669,134],[1030,431,148],[1150,661,150]]:gold?[[410,572,148],[666,449,142],[979,693,140],[1198,466,153]]:dew?[[489,476,147],[1046,507,158],[670,686,138],[1280,715,125]]:growth?[[425,539,156],[860,435,129],[1102,694,158]]:[[506,518,143],[1064,636,158],[835,392,104]]){
  const el=node('glade-rock glade-object');el.innerHTML='<svg viewBox="0 0 160 130"><path fill="#344641" d="M3 108L19 55 38 23 97 10 134 39 157 99 123 120 48 121Z"/><path fill="#657765" d="M5 101L21 56 45 32 103 28 90 81 59 115 25 113Z"/><path fill="#93a082" d="M20 57L42 23 96 14 114 37 65 71Z"/><path fill="#4b5c52" d="M90 81L106 28 133 40 151 95 125 109 83 114Z"/><path fill="#2e6039" d="M8 74Q22 26 40 22Q98 -13 139 46L114 44 94 63 77 49 43 72 40 54Z"/><path fill="#719739" d="M15 58Q26 14 67 12Q112 2 135 37L107 32 85 45 67 38 39 52 42 41Z"/><path fill="#b8cc54" d="M26 39Q40 6 94 13L74 23 64 19Z"/><path fill="#437235" d="M0 120L13 101 16 113 34 93 29 114 49 108 42 122 114 120 126 98 129 112 154 89 148 114 160 111 154 124Z"/><path fill="#ffc" d="M77 23L81 34 92 38 81 41 77 53 73 41 62 38 73 34Z"/></svg>';
  if(sea)el.innerHTML=reefCover();
  if(canyon)el.innerHTML=obsidianCover();
  if(sky||altar||thunder)el.innerHTML='<img alt="" src="assets/guardians/pillar.webp">';
  if(wolf)el.innerHTML=stormCover();
  if(titan)el.innerHTML=earthCover();
  if(dark)el.innerHTML=eclipseAltar();
  if(zero)el.innerHTML=riftCrystal();
  if(mirror)el.innerHTML=mirrorCover();
  if(desert)el.innerHTML=desertCover();
  if(mushroom)el.innerHTML=mushroomCover();
  if(stars)el.innerHTML=starCrystal();
  if(phoenix)el.innerHTML=phoenixAltarArt();
  el.style.width=s+'px';el.style.height=s*.81+'px';paint({el,u,v});
  blocks.push([u-s*.40,v-s*.29,u+s*.40,v+10])
 }
 const land=villageTerrain(W,H,60,blocks,giant||liquid?giantBounds:wreck?wreckBounds:growth?meadow:null,true),me=entity('glade-player',free?W/2:792,655,96,src(0,0,false,state.color));
 const guardianTick=(DumiTalents.active||forestRun)?DumiGuardians.summon({root,opts,me,node,paint,targets,dist,land,strike,calm}):null;
 // Foot anchors stay on the terrain. Elevation only shields against low attacks.
 const rim=node('battle-rim',root);
 rim.setAttribute('aria-hidden','true');
 function updateHealthRim(){
  const ratio=state.hp/stateHpCap(state);
  rim.classList.toggle('danger',ratio<=.3&&ratio>0);
  rim.classList.toggle('critical',ratio<=.15&&ratio>0);

 }
 const fieldSkills=createFieldSkills({node,me,targets,dist,strike,wreck,raid});
 const ring=node('glade-marker');ring.hidden=true;
 function at(u,v){return {u,v}}
 function spot(min=0){
  for(let i=0;i<64;i++){
   const p=at(rand(225,W-230),rand(334,778));
   if(growth&&p.u<365&&p.v<410)continue;
   if(land.free(p.u,p.v)&&dist(p,me)>min&&items.every(o=>dist(o,p)>78)&&targets().every(e=>dist(e,p)>85))return p
  }
  return null
 }
 function rare(kind,item){if(wildMap)return false;
  if(state.difficulty==='easy'&&!free)return false;
  const p=spot(120);if(!p)return false;
  const q=entity('glade-item glade-loot',p.u,p.v,64,item.art);
  q.kind=kind;q.item=item;q.until=elapsed+32;
  node('glade-tag',q.el).textContent=kind==='crystal'?'보너스 수정체':item.grade;
  fieldRare.push(q);popup(item.name+' 발견!','#ffed94');return true
 }
 function checkRare(q){
  if(elapsed>=q.until){q.el.remove();fieldRare.splice(fieldRare.indexOf(q),1)}
  else if(touchesPickup(q))collectRareField(q)
 }
 // Include the visible body and its ground position, including jumps.
 function touchesPickup(o){
  const dx=o.u-me.u,dy=o.v-o.size*scaleAt(o.v)*.5-me.v;
  // The flying rider occupies a larger, elevated silhouette.
  if(whaleActive()&&Math.hypot(dx,dy+62)<116)return true;
  const gap=Math.max(0,dy,-dy-me.size*scaleAt(me.v)-(me.airHeight||0));
  return Math.hypot(dx,gap*1.32)<88||dist(me,o)<79
 }
 function raidPickups(){
  const cap=stateHpCap(state);
  for(let i=items.length-1;i>=0;i--){
   const o=items[i],value=o.id==='berry'?10:o.id==='forest'?20:o.id==='light'?5:0;
   if(!value)continue;
   const take=touchesPickup(o);
   if(!take&&elapsed-o.born<16)continue;
   o.el.remove();items.splice(i,1);
   if(!take)continue;
   const gain=Math.max(0,Math.min(value,cap-state.hp));
   state.hp+=gain;state.count=(state.count||0)+1;
   impact(o,'#fff1ac');
   popup(gain?(o.id==='berry'?'사과':o.id==='forest'?'숲의 기운':'빛')+' · HP +'+gain:(o.id==='berry'?'사과':o.id==='forest'?'숲의 기운':'빛')+' 획득 · 체력 최대','#caffcf');
   window.DumiAudio?.play('pickup')
  }
 }
 function item(id,p=spot(105)){if(wildMap&&id!=='exit')return;
  if(!free&&state.difficulty==='easy'&&id!=='exit'&&id!=='xp')return;
  if(!p)return;
  const o=entity('glade-item '+id,p.u,p.v,id==='exit'?100:id==='life'?67:51,id==='mana'||id==='exit'?'assets/crystal.webp':id==='light'?'assets/guardians/sun.webp':'assets/vector/'+id+'.svg');
  o.id=id;o.born=elapsed;o.img.style.animationDelay=-Math.random()+'s';items.push(o);return o
 }
 // Use combat time so pausing never creates a backlog. Sample walkable, distant
 // positions even when the normal spacing checks have filled the arena.
 let nextWave=Infinity;
 function wavePoint(){
  let best=null,score=-1;
  for(let i=0;i<32;i++){
   const p=at(rand(90,1510),rand(355,820));
   if(!land.free(p.u,p.v)||dist(me,p)<350||dist(bossMob,p)<150)continue;
   let gap=100;
   for(const e of enemies){
    const dx=p.u-e.u,dy=(p.v-e.v)*1.32;
    if(Math.abs(dx)<gap&&Math.abs(dy)<gap)gap=Math.min(gap,Math.hypot(dx,dy))
   }
   if(gap>=90)return p;
   if(gap>score){score=gap;best=p}
  }
  if(best)return best;
  for(const u of me.u<800?[1420,1320,1220]:[180,280,380]){
   for(let v=440;v<=780;v+=40)if(land.free(u,v)&&dist(bossMob,{u,v})>150)return at(u,v)
  }
  return spot(250)
 }
 // Keep combat archetypes independent from the map's visual palette.
 const fieldColors=['green','green','cyan','yellow','orange','purple','white','cyan','red','blue','purple',
  'purple','yellow','blue','cyan','black','orange','green','blue','white','purple'];
 const mobTint=wreck?'blue':fieldColors[state.mapStage]||'green';
 function mob(big=false,p=spot(430),golden=false){
  if(!p)return;
  const tier=wildMap&&!big?1+spawnCount%3:0;
  const color=big?(growth?elite?.color||(moon?'purple':sunset?'red':gold?'hidden-gold':dew?'blue':'hidden-aurora'):'hidden-gold'):['cyan','purple','red','cyan','red'][spawnCount++%5];
  const e=entity('glade-mob'+(big?' glade-king':''),p.u,p.v,big?(forestRun?(evolved?246:174):182):tier?[0,76,93,112][tier]:79,tier?'assets/mobs/'+state.mapStage+'-'+tier+'.webp':src(big?3:1,0,false,big&&forestRun?'green':big?color:mobTint));
  if(big&&forestRun){
   e.forestForm=evolved?2:1;
   const fallback=e.img.src;
   portraits[+evolved].then(url=>{
    if(!url||!e.el.isConnected)return;
    e.img.onerror=()=>{e.img.onerror=null;e.img.src=fallback};
    e.img.src=url
   });
   if(evolved&&!calm)e.el.animate([{opacity:.35,filter:'brightness(2.3)'},{opacity:1,filter:'brightness(1)'}],{duration:550})
  }
  if(!tier&&CSS.supports("mask-image","url(a)")){
   e.light=node('mob-light',e.el);
   e.light.style.cssText='position:absolute;inset:0;transform-origin:center bottom;pointer-events:none;background:radial-gradient(ellipse at 31% 21%,#fff9dd94,transparent 39%,#22184622 60%,#15104a80 84%,#b5e6ff55 96%);'
  }
  if(golden){
   e.golden=true;e.until=elapsed+45;e.el.style.width=e.el.style.height='98px';
   node('glade-tag',e.el).textContent='황금 튜미';setImage(e.img,src(3,0,false,'hidden-gold'))
  }
  e.hp=e.maxHp=free?(golden?145:[30,40,55][spawnCount%3]):growth?heroHP(thunder?28:altar?27:wolf?26:titan?25:dark?23:zero?22:mirror?21:desert?20:mushroom?19:phoenix?24:stars?18:sky?17:canyon?16:sea?15:fieldRaid?14:moon?(big?(elite?470:255):13):sunset?(big?(elite?435:235):12):gold?(big?(elite?400:215):11):dew?(big?(elite?365:195):10):(big?(elite?300:156):8)):big?(hero?180:120):(hero?9:6);e.big=big;e.color=color;e.x=e.u/W;e.z=ground-e.v/H;
  if(e.forestForm){const base=state.mapStage>=3&&state.mapStage<=5?heroHP((elite?300:156)*1.1**state.mapStage):e.maxHp;e.hp=e.maxHp=Math.ceil(base*(evolved?.84:.52))}
  if(big)e.hp=e.maxHp=doubleBossHP(e.maxHp);
  if(tier){e.mobHits=e.hp=e.maxHp=tier;e.img.alt=tier+'타 몬스터';e.el.classList.add('wild-species');wildMotion.bind(e,state.mapStage,calm)}
  // Patrol sectors and flanking lanes spread the pack across the clearing.
  e.patrol=!big&&spawnCount%3===0;
  e.slot=spawnCount*2.399963;
  e.home=at(e.u,e.v);
  e.stride=0;e.born=elapsed;e.think=elapsed+rand(0,.3);e.volley=elapsed+2.1;e.next=elapsed+rand(1.2,2.8);e.retreat=0;e.charge=0;e.route=[];e.phase=rand(0,6);e.bar=node('glade-bar',e.el);e.bar.innerHTML='<i></i>';if(tier){e.el.dataset.hp=String(tier);e.bar.style.cssText='top:-21%;z-index:2;left:17%;width:66%'}
  enemies.push(e);if(big){bossMob=e;battleCues.sync(e,bossName)}
 }
 function move(q,du,dv){
  const u=q.u,v=q.v;
  if(land.clear(u,v,u+du,v+dv)){q.u+=du;q.v+=dv}
  else{if(land.clear(u,v,u+du,v))q.u+=du;if(land.clear(q.u,v,q.u,v+dv))q.v+=dv}
  // Reach the edge even on large time steps, and slide along the rounded rim.
  if(q===me&&q.u===u&&q.v===v&&(du||dv)){
   const len=Math.hypot(du,dv);
   for(const f of [.5,.25,.125,.0625]){
    if(len*f<.2)break;
    if(land.clear(u,v,u+du*f,v+dv*f)){q.u+=du*f;q.v+=dv*f;break}
   }
   if(q.u===u&&q.v===v&&dv&&!du&&Math.abs(u-800)>580&&(v>805||v<455)&&!blocks.some(([l,t,r,b])=>u>=l-20&&u<=r+20&&v>=t-len&&v<=b+len)){
    const side=Math.sign(800-u);
    for(const slope of [.35,.7,1.25,2.5]){
     const y=dv/Math.hypot(1,slope),x=side*Math.abs(y)*slope;
     if(land.clear(u,v,u+x,v+y)){q.u+=x;q.v+=y;break}
    }
   }
  }
  return [q.u-u,q.v-v]
 }
 function toward(q,route,speed){
  if(!route.length)return [0,0];
  const [a,b]=route[0],dx=a-q.u,dy=b-q.v,len=Math.hypot(dx,dy*1.32),t=Math.min(1,speed/(len||1));
  const result=move(q,dx*t,dy*t);if(t===1)route.shift();return result
 }
 function look(q,dx,dy,level,color){
  if(q.mobHits||q.forestForm||q.golden){if(Math.abs(dx)>.01)(q.body||q.img).style.scale=dx>0?'-1 1':'1 1';return}
  const side=Math.abs(dy)<Math.abs(dx)*.38,vertical=Math.abs(dx)<Math.abs(dy)*.46;
  if(Math.abs(dx)+Math.abs(dy)>.01){
   q.angle=side?(dx<0?2:5):vertical?(dy<0?4:0):dy<0?3:1;q.flip=!side&&!vertical&&dx>0;
   q.img.style.scale=q.flip?'-1 1':'1 1'
  }
  setImage(q.img,src(level,q.angle||0,false,color))
 }
 // Avoid synchronously laying out the entire battlefield after each actor moves.
 let resized=true;
 const observer=typeof ResizeObserver==='function'?new ResizeObserver(()=>{resized=true}):null;
 observer?.observe(game);
 // Ease only the boss framing offset. Direct movement stays responsive.
 let edges,cameraTime=0,zoom=1,panX=0,panY=0;
 const bound=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
 function camera(){
  const measure=resized||!observer||!lastWidth||!lastHeight;
  const w=measure?game.clientWidth:lastWidth,h=measure?game.clientHeight:lastHeight;
  resized=false;
  if(!w||!h)return;
  const resizedView=w!==lastWidth||h!==lastHeight;
  const base=Math.max(w/(free?1600:W),h/H);
  if(resizedView){
   lastWidth=w;lastHeight=h;
   field.style.width=W+'px';field.style.height=H+'px';
   field.style.setProperty('--gorge-width',W+'px')
  }
  const target=bossMob?.hp>0&&bossMob.el.isConnected?bossMob:null;
  const dt=bound(elapsed-cameraTime,0,.08),mix=resizedView||calm?1:1-Math.exp(-dt*8);
  cameraTime=elapsed;
  const wide=w>h,anchor=(giant||liquid||thunder||altar||wolf||titan||dark||zero||mirror||desert||mushroom) ? .67 : .64;
  let desired=1,offsetX=0,offsetY=0;
  if(target){
   const size=target.size*scaleAt(target.v),radius=size*.57;
   const dx=target.u-me.u,dy=target.v-me.v;
   const spanX=Math.max(size*1.15,Math.abs(dx)+radius+72);
   const spanY=Math.max(74,dy+22)-Math.min(-125,dy-size*1.12);
   // Zoom within a limited range. Decorative edges are outside playable coordinates.
   desired=bound(Math.min((w-24)/spanX,(h-(wide?74:120))/spanY)/base,Math.max(target.directSprite ? .18 : .8,Math.min(w/W,h/H)/base),1);
   const unit=desired*base;
   const bx=dx*unit,by=dy*unit;
   const reach=Math.max(0,w*.5-radius*unit-12);
   offsetX=bound(bound(-bx*.36,-reach-bx,reach-bx),-w*.32,w*.32);
   const head=(wide?Math.min(52,h*.21):100)-by+size*unit*1.1;
   const feet=h-(wide?30:65)-by;
   offsetY=bound(Math.min(feet,Math.max(head,h*(wide?.71:.61)-by*.24)),h*.32,h*.84)-h*anchor
  }
  zoom+=(desired-zoom)*mix;panX+=(offsetX-panX)*mix;panY+=(offsetY-panY)*mix;
  if(!target&&zoom>.999){zoom=1;panX=panY=0}
  scale=base*zoom;
  const fit=(p,extent)=>extent<0?bound(p,extent,0):extent/2;
  left=fit(w*.5+panX-me.u*scale,w-W*scale);
  top=fit(h*anchor+panY-me.v*scale,h-H*scale);
  if(target?.directSprite){
   // Frame both feet and the flying silhouette, including portrait screens.
   const size=target.size*scaleAt(target.v),pad=size*.56;
   const lowX=12-Math.min(me.u-42,target.u-pad)*scale;
   const highX=w-12-Math.max(me.u+42,target.u+pad)*scale;
   const lowY=32-Math.min(me.v-125,target.v-size*1.12)*scale;
   const highY=h-24-Math.max(me.v+32,target.v+12)*scale;
   if(lowX<=highX)left=fit(bound(left,lowX,highX),w-W*scale);
   if(lowY<=highY)top=fit(bound(top,lowY,highY),h-H*scale)
  }
  if(zoom<1&&!edges){
   edges=node('arena-edges');
   edges.setAttribute('aria-hidden','true');
   const art=getComputedStyle(field,'::before').backgroundImage;
   if(art.includes('url('))edges.style.background=art+' center / 100% 100%';
   for(let i=0;i<4;i++)node('edge-copy',edges)
  }
  if(edges&&edges.hidden!==(zoom===1))edges.hidden=zoom===1;
  field.style.transform='translate3d('+left+'px,'+top+'px,0) scale('+scale+')';
  x=me.u/W;z=ground-me.v/H
 }
 function say(message){notice.hidden=false;setText(notice,message);announceEnd=elapsed+2.4}
 function impact(q,color){
  if(q.img&&(q.big||q===me)){battleDepth.spark(q,color,node);if(q.big)battleDepth.kick(q)}
  const el=node('glade-impact');el.style.left=q.u+'px';el.style.top=q.v+'px';el.style.color=color;setTimeout(()=>el.remove(),450)
 }
 // Base damage, before equipment and the existing field multiplier. Cap burst spikes.
 function scaledDamage(amount){
  if(amount<=0)return 0;
  const bossLive=bossMob&&bossMob.hp>0;
  const factor=wreck?(bossLive?1.34:1.16):state.difficulty==='hero'?(bossLive?1.52:1.14):(bossLive?1.14:1.04);
  const limit=wreck?52:state.difficulty==='hero'?68:60;
  return Math.max(amount,Math.min(limit,Math.round(amount*factor)))
 }
 function hurt(amount){
  if(free?.revive||elapsed<hitAt||elapsed<immuneUntil||elapsed<hopEnd||elapsed<dashEnd||whaleActive())return;
  if(guardianTick?.block()||DumiTalents.block())return;
  guardianTick?.hurt();
  me.hitTime=elapsed;hitAt=elapsed+(hero&&!wreck&&bossMob?.hp>0 ? .9 : 1.05);impact(me,'#ff8566');if(free){
   const loss=Math.round(DumiRules.incomingDamage(Math.max(2,Math.ceil(Math.min(16,amount*.65)-state.defenseBonus))*.9)*10)/10;
   state.hp=Math.max(0,Math.round((state.hp-loss)*10)/10);popup('체력 −'+loss,'#ffb0a5');window.DumiAudio?.play('hurt');
   if(!state.hp){free.revive=elapsed+3;clearInput();rebirth.hidden=false;ui()}
  }else hit('bossAttack',false,scaledDamage(amount));return true
 }
 function strike(e,power,kind='blast',slam=false,angle=Math.atan2(e.v-me.v,e.u-me.u)){
  const roll=(kind==='blast'||kind==='stomp'&&!slam)&&chainTarget(e)&&e!==bossMob&&!raid?.machineTransitionUntil;
  const hp=e.hp,chance=roll?chainChance():0;
  applyStrike(e,power,kind,slam,angle);
  if(!roll||e.hp>=hp||mode!=='running'||Math.random()>=chance)return;
  let kills=0;
  for(const other of [...targets()]){
   if(mode!=='running')break;
   if(other===e||other===bossMob||!chainTarget(other)||dist(e,other)>145||!land.clear(e.u,e.v,other.u,other.v))continue;
   applyStrike(other,other.hp,'chain',true,Math.atan2(other.v-e.v,other.u-e.u));
   if(other.hp<=0)kills++
  }
  if(kills)popup('연쇄 처치 ×'+kills,'#ffe58c')
 }
 function applyStrike(e,power,kind,slam,angle){
  if(kind==='blast'||kind==='stomp')guardianTick?.thaw(e);
  if(mode!=='running')return;
  const crit=dumiCritical();
  const mult=(crit?2:1)*(e===bossMob&&!fight&&elapsed<e.weakUntil?1.3:1);

  // A volley may defeat a whole pack on one tick. Keep all damage and drops
  // synchronous, but share the existing particle plane for overlapping hits.
  const compact=!wreck&&!e.big&&!e.golden&&e!==bossMob&&++hitVisuals>(reducedFX?3:6);
  if(!compact&&mode==='running'&&elapsed>=(e.introUntil||0)&&elapsed>=(e.rebirthUntil||0)&&e.hp>0)
   battleDepth.contact(e,me,node,field,slam||power>=30||kind==='quake'||kind==='skillKill'||(kind==='stomp'&&elapsed<dashEnd),scaleAt(e.v),angle);
  if(fight&&e===bossMob){if(mode==='running'){
    const before=e.hp;
    fight.damage((kind==='blast'?10*doomTraitMultiplier()+playerAttackBonus():power)*mult,kind);
    dumiHit(e,before-e.hp,crit,field)
   }return}
  if(wreck){
   if(mode!=='running')return;
   // Timed assistance applies only to bosses, never to score or kill quotas.
   if(e.big&&elapsed>120)power*=1+Math.min(.65,(elapsed-120)/90);
   const hpBefore=e.hp;
   power*=mult;
   impact(e,'#aeffff');
   if(liquid)raid.liquidHit(e,power,kind);
   else if(giant)giantHit(raid,e,power);
   else if(factory)factoryHit(raid,e,power,kind,bolts);
   else if(e===boss)nativeAbyssDamage(power);
   else {const idx=raid.crabs.indexOf(e);if(idx<0)return;e.hp-=power;mobMeter(e.el,e.hp,e.maxHp);if(e.hp<=0){raid.crabs.splice(idx,1);dropLoot(e);e.el.remove();state.kills++}}
   dumiHit(e,hpBefore-e.hp,crit,field);
   return
  }
  const i=enemies.indexOf(e);if(i<0)return;
  if(growth&&kind==='blast'&&e.big){
   const multiplier=doomTraitMultiplier();
    power=(elite?10:5)*multiplier+playerAttackBonus();
  }
  // Unarmed forest attacks take two hits. Keep special attacks and boss scaling.
  if(free&&kind!=='mount'){
   if(kind==='blast')power=10+playerAttackBonus();
   else if(kind==='skillKill'&&whaleRideSpecies!=='dragon')power=100;
   else if(power<e.hp)power*=5;
  }else if(!e.big&&kind==='blast')power=e.maxHp/2+(state.attackBonus||0)+DumiGuardians.bonuses(records).attack;
  if(compact)fx.shatter(e.u,e.v,'#ffe78a');
  else impact(e,'#ffea85');
  if(growth&&!fieldRaid&&e.big&&elapsed>38)power*=1+Math.min(1,(elapsed-38)/20);
  const before=e.hp;
  if(e.mobHits)e.flinch=elapsed+.19;
  const killed=damageEnemy(i,kind==='chain'||kind==='mount'?'skillKill':kind,power*mult,true,compact,kind==='mount',crit);
  if(!compact||crit)dumiHit(e,before-e.hp,crit,field);
  if(!killed&&e===bossMob)DumiTalents.stagger(e,say);
  if(killed&&gift('drain')&&state.hp>0)healHP(state,gift('drain'))
 }
 function shoot(from,to,hostile=false,power=1,offset=0){
  const pitch=hostile?1.32:1;
  const angle=Math.atan2((to.v-from.v)*pitch,to.u-from.u)+offset,speed=hostile?(wreck?(from.big?382:330):from.big?335:290):wreck?800:540;
  const b=node('glade-bolt'+(hostile?' hostile':''));{b.style.setProperty('--bearing',angle+'rad');if(!hostile)me.recoil=elapsed+.19}
  if(!hostile&&feverSeconds())b.classList.add('fever-shot');
  if(hostile&&from.big&&from===bossMob)fx.cast(from);
  if(hostile){node('bolt-foot',b);const trail=node('comet-tail',b);trail.setAttribute('aria-hidden','true')}
  bolts.push({el:b,u:from.u,v:from.v,dx:Math.cos(angle)*speed,dy:Math.sin(angle)*speed/pitch,born:elapsed,large:!!from.big,color:!from.big&&from.color?({cyan:"#cd84ff",red:"#ff8265",purple:"#9b8bff"}[from.color]):null,hostile,power,end:elapsed+(hostile?2.65:1.9)})
 }
 function extraFire(n,guardian=false){
  if(!n)return;
  const t=targets().filter(e=>e.hp>0&&land.clear(me.u,me.v,e.u,e.v)).sort((a,b)=>dist(me,a)-dist(me,b))[0];
  if(!t)return;
  for(let i=0;i<n;i++){
   const from={u:me.u+(i%2?-1:1)*(guardian?38:21),v:me.v-18};
   shoot(from,t);bolts.at(-1).el.classList.add(guardian?'gift-ally':'gift-echo')
  }
 }
 function boltHit(b,e){
  strike(e,b.power,'blast',false,Math.atan2(b.dy,b.dx));
  if(!DumiTalents.active||mode!=='running'||b.end<0)return true;
  const split=gift('split'),blast=gift('blast'),arc=gift('arc');
  if(!b.fragment&&(split||blast||arc)){
   const nearby=targets().filter(q=>q!==e&&q.hp>0&&dist(q,e)<240&&land.clear(e.u,e.v,q.u,q.v)).sort((a,c)=>dist(e,a)-dist(e,c));
   for(const q of nearby.slice(0,split)){
    shoot(e,q);Object.assign(bolts.at(-1),{fragment:true,focus:q})
   }
   if(arc&&nearby.length)window.DumiAudio?.play('gift-arc');
   nearby.forEach((q,i)=>{
    if(mode!=='running')return;
    const scale=(dist(e,q)<115?.6*blast:0)+(i<2*arc?.8:0);
    if(scale)applyStrike(q,(10+playerAttackBonus())*scale,'skillKill',true,Math.atan2(q.v-e.v,q.u-e.u))
   })
  }
  if(!gift('pierce')||b.fragment||mode!=='running')return true;
  (b.hitSet??=new Set()).add(e);return b.hitSet.size>gift('pierce')
 }
 function attackGrove(priority=false){
  if((factory&&raid.machineTransitionUntil)||((giant||liquid)&&playerStunned()))return;
  if(!sceneInputReady()||elapsed<attackAt||state.hp<=0)return;
  const blue=liquid&&priority&&raid.crabs.find(e=>e.mutant);
  const targetMob=(DumiTalents.active&&bossMob?.hp>0&&dist(me,bossMob)<690&&land.clear(me.u,me.v,bossMob.u,bossMob.v)&&bossMob)||blue||((giant||liquid)&&priority&&boss?boss:factory&&priority&&boss&&dist(boss,me)<880?boss:targets().filter(e=>dist(e,me)<(wreck?880:690)&&land.clear(me.u,me.v,e.u,e.v)).sort((a,b)=>dist(a,me)-dist(b,me))[0]);
  const t=targetMob||(stage(state.level)===3?{u:me.u+1,v:me.v}:null);
  if(!t)return;

  const lead=wreck&&t.big?dist(me,t)/800:0;
  const aim=lead?{u:t.u+(t.du||0)*lead,v:t.v+(t.dv||0)*lead}:t;
  const power=wreck?12+playerAttackBonus():1+stage(state.level)*.35;
  const heading=Math.atan2(aim.v-me.v,aim.u-me.u);
  doomVolley(heading,free?.51:wreck?.49:.76,(angle,primary)=>{
   // Keep the four-way spread aligned with the targeted boss.
   const turn=stage(state.level)===3&&DumiTalents.active&&t===bossMob?heading-Math.round(heading/(Math.PI/2))*Math.PI/2:0;
   shoot(me,aim,false,power,angle-heading+turn);
   const shot=bolts[bolts.length-1];
   if(blue||(wreck&&t.big&&(giant||liquid)&&priority))shot.end=elapsed+2.3;
   if(primary&&(blue||(factory&&priority&&t.big)))shot.focus=t
  });
  extraFire(gift('echo'));
  window.DumiAudio?.play('attack')
 }
 function updateBolts(dt){
  for(let i=bolts.length-1;i>=0;i--){
   const b=bolts[i];
   if(liquid&&b.focus&&raid.crabs.includes(b.focus)){
    const theta=Math.atan2(b.focus.v-b.v,b.focus.u-b.u);
    b.dx=800*Math.cos(theta);b.dy=800*Math.sin(theta)
   }
   if(mirror&&b.reflect&&elapsed<b.end)reflectMirrorShot(b,dt,land,impact);
   const step=b.hostile?dt*(1-.15*gift('slow')):dt;
   const a=b.u+b.dx*step,c=b.v+b.dy*step;
   let gone=elapsed>b.end||!land.clear(b.u,b.v,a,c);
   b.u=a;b.v=c;
   if(!gone&&b.hostile&&dist(b,me)<(16+32*actorScale)){if(hurt(b.power)&&b.shock)fight?.shock(b.shock);gone=true}
   else if(!gone&&!b.hostile){const e=targets().find(e=>!b.hitSet?.has(e)&&(!b.focus||b.focus===e)&&dist(e,b)<15+(e.big?72*bossScale:37*actorScale));if(e)gone=boltHit(b,e)}
   if(gone){if(b.hostile&&elapsed<b.end)fx.shatter(a,c,b.color);b.el.remove();bolts.splice(i,1);if(mode!=='running')return}else{
    const depth=scaleAt(c);
    const altitude=38*actorScale+(b.hostile&&!calm?14*Math.sin(Math.min(1,(elapsed-b.born)/.76)*Math.PI):0);
    if(b.hostile){fx.bolt(b,altitude,depth);if(b.el.hidden)continue;b.el.style.setProperty('--bolt-z',altitude+'px')}
    b.el.style.transform='translate('+a+'px,'+(c-altitude*depth)+'px) scale('+depth+')'+(!b.hostile||b.el.classList.contains('mirror-blade')?' rotate('+Math.atan2(b.dy,b.dx)+'rad)':'');
    b.el.style.zIndex=Math.round(c)+2;
    if(b.focus||b.hostile)b.el.style.setProperty('--bearing',Math.atan2(b.dy,b.dx)+'rad')
   }
  }
 }
 // Avoid scanning the entire population for every separation check in long fights.
 // Reuse cell arrays and the scratch list within this arena only.
 const cells=new Map(),near=[];
 let indexed=false;
 function indexMobs(){
  indexed=enemies.length>=20;
  for(const group of cells.values())group.length=0;
  if(!indexed)return;
  for(const e of enemies){
   const key=Math.floor(e.u/190)+16*Math.floor(e.v/190);
   if(!cells.has(key))cells.set(key,[]);
   cells.get(key).push(e)
  }
 }
 function nearbyMobs(e){
  if(!indexed)return enemies;
  near.length=0;
  const key=Math.floor(e.u/190)+16*Math.floor(e.v/190);
  for(let j=-16;j<=16;j+=16)for(let i=-1;i<=1;i++){
   const group=cells.get(key+j+i);if(group)near.push(...group)
  }
  return near
 }
 function updateMob(e,dt){
  const d=dist(me,e),oldU=e.u,oldV=e.v,big=e.big;
  if(elapsed<(e.stunnedUntil||0)){
   if(e.culled){e.el.style.visibility='';e.culled=false;paint(e)}
   e.line?.remove();e.line=null;e.wind=e.charge=e.cast=0;
   e.el.classList.remove('aim','spitting','lunging');e.el.classList.add('frozen');return
  }
  if(e.el.classList.contains('frozen'))e.el.classList.remove('frozen');
  const ranger=e.color==='cyan';
  const guard=e.patrol&&(!sweep||enemies.length>5)&&d>235;
  const angry=big&&e.hp<=e.maxHp*.5;
  if(big){
   if(angry&&!e.angry){e.angry=true;e.el.classList.add('enraged');say(bossName+' 분노 · 독 구슬을 피하세요!')}
   if(elapsed>=e.volley&&!e.wind&&elapsed>=e.charge){
    if(!e.charging){e.charging=true;e.el.classList.add('venom');e.volley=elapsed+.8}
    else{
     e.charging=false;e.el.classList.remove('venom');
     const count=e.forestForm===1?(angry?10:7):growth?(angry?20:14):angry?16:10;
     for(let i=0;i<count;i++)shoot(e,me,true,e.forestForm===1?17:angry?28:24,i*2*Math.PI/count);
     e.volley=elapsed+(angry?1.45:2.3)*(hero?.74:.9)
    }
   }
  }
  if(e.cast&&elapsed>=e.cast){
   e.cast=0;e.el.classList.remove('spitting');
   for(const offset of e.fan?[-.23,0,.23]:[0])shoot(e,e.aimAt,true,20,offset);
   impact(e,'#cf90ff');e.kick=elapsed+.18
  }
  if(e.wind&&elapsed>=e.wind){
   e.wind=0;e.line.remove();e.line=null;e.charge=elapsed+(big?.59:.3)
  }
  if(elapsed<e.charge){
   const du=e.ax*dt*(big?(angry?970:835):510),dv=e.ay*dt*(big?(angry?970:835):510);
   if(land.clear(e.u,e.v,e.u+du,e.v+dv)){e.u+=du;e.v+=dv}
   else{e.charge=0;impact(e,'#ffe999');e.stunnedUntil=elapsed+1.25}
   if(dist(me,e)<(big?104:66)*actorScale&&elapsed>=hopEnd ){hurt(big?44:21);e.charge=0;e.retreat=elapsed+.83}
   }else if(e.cast){ /* Hold the telegraphed aim. */ }else if(elapsed<e.retreat){
   const away=Math.atan2(e.v-me.v,e.u-me.u);
   move(e,Math.cos(away)*dt*136,Math.sin(away)*dt*110)
  }else if(!e.wind&&!e.charging&&(!guard||ranger)&&elapsed>=e.next&&d<(free?360:big?670:e.color==='cyan'?735:385)&&land.clear(e.u,e.v,me.u,me.v)){
   e.next=elapsed+(big?(angry?1.275:1.65)*(hero?.76:.9):e.color==='cyan'?rand(2.45,3.3):3.8);
   if(e.color==='cyan'){
    e.fan=growth||hero||elapsed>16||state.level>=4;
    e.cast=elapsed+.38;e.aimAt=at(me.u,me.v);e.el.classList.add('spitting')
   }
   else{
    const angle=Math.atan2(me.v-e.v,me.u-e.u);e.ax=Math.cos(angle);e.ay=Math.sin(angle);
    e.wind=elapsed+(big?(angry?.68:.93):.68);
    e.line=node('glade-line');Object.assign(e.line.style,{left:e.u+'px',top:e.v+'px',width:(big?(angry?572:493):153)+'px',transform:'rotate('+angle+'rad)'})
   }
  }else if(!e.wind&&!e.charging){
   const chase=!guard&&(big||sweep||d<(free?420:955));
   if(elapsed>e.think&&routeBudget>0){
    e.think=elapsed+(guard?1.9:chase?.58:2.8);
    let p=chase?me:spot();
    if(guard){
     const a=e.slot+elapsed*.73;
     const patrol=at(e.home.u+156*Math.cos(a),e.home.v+111*Math.sin(a));
     p=land.free(patrol.u,patrol.v)?patrol:e.home
    }else if(chase&&!big&&d>245&&enemies.length>5){
     const r=ranger?310:145,a=e.slot+elapsed*.18;
     const lane=at(me.u+Math.cos(a)*r,me.v+Math.sin(a)*r*.76);
     if(land.free(lane.u,lane.v))p=lane
    }
    if(p){
     // Direct routes are cheap. Spread detours around the rocks over multiple frames.
     if(land.clear(e.u,e.v,p.u,p.v))e.route=[[p.u,p.v]];
     else {routeBudget--;e.route=land.route(e.u,e.v,p.u,p.v)}
    }
   }
   const slow=growth&&elapsed<e.slowUntil?.5:1;
   if(ranger&&d<290&&land.clear(e.u,e.v,me.u,me.v)){
    const angle=Math.atan2(me.v-e.v,me.u-e.u)+(e.phase<3?1:-1)*(d<165?2.45:1.58);
    move(e,Math.cos(angle)*dt*98*slow,Math.sin(angle)*dt*74*slow)
   }else if(d>(big?108:60))toward(e,e.route,dt*(chase?big?(angry?212:158):e.color==='red'?154:125:68)*slow);
   if(d<(big?98:66)*actorScale&&elapsed>=hopEnd ){hurt(big?22:12);e.retreat=elapsed+.84;e.think=e.retreat;e.route=[]}
   for(const other of nearbyMobs(e)){
    if(other===e)continue;
    const radius=big||other.big?148:111;
    const x=e.u-other.u,y=(e.v-other.v)*1.32;
    if(x*x+y*y>=radius*radius)continue;
    const gap=Math.hypot(x,y);
    const bearing=gap<.1?e.phase:Math.atan2(e.v-other.v,e.u-other.u),force=(radius-gap)*Math.min(.4,dt*6);
    move(e,Math.cos(bearing)*force,Math.sin(bearing)*force)
   }
  }
  e.x=e.u/W;e.z=ground-e.v/H;
  const dx=e.u-oldU,dy=e.v-oldV;
  const moving=Math.hypot(dx,dy),lunging=elapsed<e.charge,bracing=e.wind||e.cast||e.charging;
  // Keep simulation and attack cues live, even outside the camera.
  if(!big&&!e.wasAttack&&!bracing&&!lunging&&elapsed>=(e.kick||0)&&d>260&&lastWidth&&lastHeight){
   const px=left+e.u*scale,py=top+e.v*scale,pad=scale*180;
   if(px<-pad||px>lastWidth+pad||py<-pad||py>lastHeight+pad){
    if(!e.culled){e.el.style.visibility='hidden';e.culled=true}
    return
   }
  }
  if(e.culled){e.el.style.visibility='';e.culled=false;e.nextPose=0}
  const faceX=e.wind?e.ax:e.cast?e.aimAt.u-e.u:dx,faceY=e.wind?e.ay:e.cast?e.aimAt.v-e.v:dy;
  const animate=big||!reducedFX||bracing||lunging||elapsed>=(e.nextPose||0);
  if(animate&&(bracing||moving>dt*18))look(e,faceX,faceY,e.golden||big?3:1,e.golden?'hidden-gold':big?e.color:mobTint);
  e.stride+=moving/(big?90:59)*Math.PI;
  if(!animate&&d>260&&e.barHp===e.hp&&!e.wasAttack&&elapsed>=(e.kick||0)&&elapsed<(e.nextPose||0)-.008)return;
  e.wasAttack=!!(lunging||bracing);
  if(animate){
  e.nextPose=elapsed+.045;
  if(e.rig)wildMotion.pose(e,elapsed,moving>dt*18,bracing,lunging,reducedFX);
  else{
  const step=moving>dt*18?Math.abs(Math.sin(e.stride)):0;
  const breath=Math.sin(elapsed*3+e.phase),lift=lunging?3:bracing?0:step*(big?6:9);
  const lean=lunging?e.ax*13:bracing?-Math.sign(faceX)*6:Math.sin(e.stride*2)*step*4;
  const bounce=bracing?-.15:elapsed<e.kick?.13:step*.09+breath*.018;
  e.img.style.transform='translateY('+(-lift)+'px) rotate('+lean+'deg) scale('+(1-bounce*.62)+','+(1+bounce)+')';
  }
  if(e.light&&(big||!reducedFX)){
   const frame=e.img.getAttribute('src');
   if(frame!==e.litFrame){e.litFrame=frame;e.light.style.mask='url("'+frame+'") center bottom / contain no-repeat'}
   e.light.style.scale=e.img.style.scale;e.light.style.transform=e.img.style.transform
  }
  }
  fx.mob(e);e.el.classList.toggle('lunging',lunging);
  e.el.classList.toggle('aim',!!e.wind);if(e.barHp!==e.hp){e.barHp=e.hp;e.bar.firstChild.style.width=100*e.hp/e.maxHp+'%'}paint(e)
 }
 const hopDuration=zero ? .74 : sky ? .64 : sea ? .6 : .5;
 const hopPeak=zero?129:95;
 let hopBase=0;
 function jumpGrove(){
  if((giant||liquid)&&playerStunned())return;
  if(!sceneInputReady())return;
  if(elapsed<hopEnd){
   if(!canDoubleJump()||airJumpUsed)return;
   airJumpUsed=true;
   hopBase=me.airHeight||0;
   impact({u:me.u,v:me.v-hopBase*scaleAt(me.v)},'#b2fff5');
  }else{
   const cooldown=zero?1.02:hero&&!wreck&&bossMob?.hp>0?(sky?.84:sea?.8:.7):.65;
   if(hopStart>0&&elapsed<hopStart+cooldown)return;
   airJumpUsed=false;
   hopBase=0;
  }
  grounded=false;hopStart=elapsed;hopEnd=elapsed+hopDuration;
  window.DumiAudio?.play('jump')
 }
 function dash(d,forward=0){
  if((giant||liquid)&&playerStunned())return false;
  if(!sceneInputReady()||elapsed<rushReadyAt||whaleActive())return false;
  if(!DumiStats.spend(10))return false;
  const a=d||mobileStickX||Number(held.has('right'))-Number(held.has('left')),b=d?0:mobileStickY||Number(keys.has('ArrowDown')||keys.has('KeyS'))-Number(keys.has('ArrowUp')||keys.has('KeyW'));
  dashX=forward?0:raidControlDirection(a,raid)||(!b?attackDirection:0);dashY=forward||b;dashEnd=elapsed+.25;me.el.classList.add('charging-dash');rushReadyAt=elapsed+RUSH_COOLDOWN*cooldown()*(1-.25*gift('rush'));path=[];impact(me,'#bbffce');return true
 }
 let flightStart=-1,bank=0,lastWake=0,rideSpecies,rideFrames,rideStage,rideFrame=-1,rideFlip=false;
 function fly(dx,dy,dt,jumpHeight){
  const moving=Math.hypot(dx,dy)>.01;
  if(flightStart<0||rideSpecies!==whaleRideSpecies){
   flightStart=elapsed;rideSpecies=whaleRideSpecies;bank=0;rideFrames=null;rideFlip=false;
   me.el.classList.add('soaring');
   me.img.style.scale='1 1';
   me.img.style.filter=records.duvkPaint?.[whaleRideSpecies]?duvkPaintFilter(whaleRideSpecies):'none'
  }
  const t=elapsed-flightStart,whale=(whaleRideSpecies==='whale'||whaleRideSpecies==='theWhale');
  if(!rideFrames||rideStage!==stage(state.level)){
   rideStage=stage(state.level);rideFrame=-1;
   rideFrames=duvkArt(whaleRideSpecies,state.level,state.color)
  }
  const frame=0,flip=Math.abs(dx)>.01?dx>0:attackDirection>0;
  if(frame!==rideFrame){rideFrame=frame;setImage(me.img,rideFrames[frame]||rideFrames[0])}
  if(flip!==rideFlip){rideFlip=flip;me.img.style.scale=flip?'-1 1':'1 1'}
  const phase=t*(whale?3.49:whaleRideSpecies==='theDragon'?4.49:5.82),pulse=Math.max(0,1-Math.abs(whaleNext-elapsed-mountInterval+.05)*5);
  const lift=calm?60:69+12*Math.sin(phase)+pulse*10;
  bank+=((moving?Math.sign(dx)*7:0)-bank)*Math.min(1,dt*7);
  const recoil=!calm&&whaleRideSpecies==='theDragon'?Math.sin(Math.PI*Math.min(1,Math.max(0,(theDragonBreathUntil-elapsed)/.32))):0;
  const roll=calm?0:bank+Math.cos(phase)*3.8+recoil*5;
  const grow=calm?1:Math.min(1,.32+t*2.25,.32+(whaleUntil-elapsed)*3.5);
  me.img.style.transform='translateX('+(recoil*13)+'px) translateY('+(-lift-jumpHeight*.45)+'px) rotate('+roll+'deg) scale('+(4.7*grow)+')';
  if(!calm&&moving&&elapsed>=lastWake){
   lastWake=elapsed+.095;
   const mote=node('ride-wake'+(whale?'':' leaf-wake'));
   Object.assign(mote.style,{left:(me.u+rand(-30,30))+'px',top:(me.v-rand(8,33))+'px'});
   setTimeout(()=>mote.remove(),570)
  }
 }
 const wind=sky?createSkyWind({node,field,me,move,root}):null;
 const pressure=createBossPressure({fx,hero,wreck,node,me,dist,shoot,hurt,impact,root,stage:state.mapStage});
 const floorLoot=[];
 let pendingReward=wildMap&&state.difficulty!=='easy'&&Math.random()<.03?6+Math.floor(Math.random()*24):0;
 function collectReward(q){
  const n=q.rewardId;
  const copy={...records,fieldBag:{...records.fieldBag},fieldSeen:{...records.fieldSeen},relics:{...records.relics}};
  if(n<=24)copy.relics[n]=DumiRecords.relicTotal(records,n)+1;
  else{
   const key=['soulPieces','growthFruit','whaleTickets','whaleShards','bp'][n-25];
   copy[key]=(Number(copy[key])||0)+(n===29?100:1)
  }
  if(!DumiRecords.save(gameStorage,copy)){q.readyAt=elapsed+2;say('저장 실패 · 다시 가까이 가세요');return false}
  Object.assign(records,copy);state.mapReward={id:n,label:q.label};
  return true
 }
 function dropLoot(e){
  if(wildMap){
   if(!pendingReward||!e.mobHits)return;
   const n=pendingReward,pos=land.spawn(e.u,e.v)||[e.u,e.v];
   const q=entity('glade-item lucky-drop',pos[0],pos[1],80,rewardIcon(n));
   pendingReward=0;q.rewardId=n;q.expires=Infinity;q.readyAt=elapsed+.65;
   q.label=(relicDefs[n]?.name||['심연의 문장','영혼 조각','성장 열매','듀브크 소환권','듀브크 조각','BP'][n-24])+(n===29?' +100':' +1');
   floorLoot.push(q);node('glade-tag',q.el).textContent=q.label;
   node('lucky-stars',q.el).textContent='✦　✧　✦';
   impact(q,'#ffe895');say('행운의 드롭! '+q.label+' · 가까이 가서 획득하세요');window.DumiAudio?.play('gift-fever');return
  }
  if(state.difficulty==='easy'&&!free)return;
  if(floorLoot.length>=18)return;
  const loot=DumiMarket.roll();
  if(!loot)return;
  const pos=land.spawn(e.u,e.v);
  if(!pos)return;
  const q=entity('glade-item market-drop',pos[0],pos[1],51,loot.art);
  q.el.style.setProperty('--aura',loot.color);
  q.el.dataset.tier=loot.tier;
  if(loot.tier>=2)node('glade-tag',q.el).textContent=loot.grade+' · '+loot.name;
  q.loot=loot;q.expires=elapsed+24;q.el.title=loot.name;floorLoot.push(q)
 }
 let manaAt=8;
 function walk(dt){
  if(typeof DumiAutoRide==='function')DumiAutoRide(()=>targets().some(q=>q?.hp>0&&elapsed>=(q.introUntil||0)&&elapsed>=(q.rebirthUntil||0)&&dist(me,q)<580&&land.clear(me.u,me.v,q.u,q.v)));
  DumiStats.tick(dt);
  if(elapsed>=manaAt){
   manaAt=elapsed+12;
   if(!wildMap&&state.mp<state.maxMp&&!items.some(o=>o.id==='mana'))item('mana')
  }
  const m=items.findIndex(o=>o.id==='mana');
  if(m>=0){
   const o=items[m],take=state.mp<state.maxMp&&touchesPickup(o);
   if(take||elapsed-o.born>12){items.splice(m,1);o.el.remove()}
   if(take){
    const gain=Math.min(30,state.maxMp-state.mp);
    state.mp+=gain;impact(o,'#74dcff');popup('마술 결정 · MP +'+Math.ceil(gain),'#99edff')
   }
  }
  fx.begin(elapsed,scale,reducedFX);
  if(wind)wind(dt,elapsed<hopEnd||elapsed<dashEnd||whaleActive());
  const pressed=(a,b)=>keys.has(a)||keys.has(b)?1:0;
  let dx=mobileStickX||((held.has('right')?1:0)-(held.has('left')?1:0)),dy=mobileStickY||pressed('ArrowDown','KeyS')-pressed('ArrowUp','KeyW');
  if(free?.auto&&!dx&&!dy&&!path.length&&elapsed>=free.nextRoute){
   free.nextRoute=elapsed+.4;
   const target=nearestFree();
   if(target&&(dist(me,target)>170||!land.clear(me.u,me.v,target.u,target.v)))path=land.route(me.u,me.v,target.u,target.v)
  }
  if(factory)dx=raidControlDirection(dx,raid);
  if(elapsed<dashEnd){dx=dashX;dy=dashY}else me.el.classList.remove('charging-dash');
  let delta=[0,0],speed=dt*(elapsed<dashEnd||whaleActive()?1:1+state.stats.speed/100)*(elapsed<dashEnd?1+.25*gift('rush'):1+.15*gift('speed'))*((giant||liquid)&&playerStunned()?0:1)*((fight?.slowed()||giant&&elapsed<raid.rootUntil) && elapsed>=dashEnd ? (desert ? .25 : .6) : 1)*(elapsed<dashEnd?1020:whaleActive()?500:growth&&activeTrait()==='cyan'?367.5:350);
  if(dx||dy){path=[];const len=Math.max(1,Math.hypot(dx,dy));delta=move(me,dx*speed/len,dy*speed/len*.76)}
  else if(path.length)delta=toward(me,path,speed);
  if(ring.hidden!==!path.length)ring.hidden=!path.length;
  if(delta[0])attackDirection=delta[0]<0?-1:1;
  const riding=whaleActive();
  if(!riding){
   if(flightStart>=0){flightStart=-1;me.img.style.filter='';me.el.classList.remove('soaring');me.img.style.scale=me.flip?'-1 1':'1 1'}
   look(me,...delta,DumiRecords.journey(records).form,state.color)
  }
  const rising=elapsed<hopEnd;
  updateHealthRim();
  if(elapsed<dashEnd)for(const e of [...targets()])if(e.lastDash!==dashEnd&&dist(me,e)<93){e.lastDash=dashEnd;strike(e,wreck?24:e.big?6:5,'stomp')}
  if(!rising&&hopEnd&&!riding){
   me.landed=elapsed;
   battleDepth.foot(me,node,me.v,false);
   window.DumiAudio?.play('touchdown')
  }
  if(!rising&&hopEnd){grounded=true;hopEnd=0;airJumpUsed=false;mobileDoubleAt=null;{impact(me,'#d0ffc5');for(const e of [...targets()])if(dist(me,e)<126)strike(e,wreck?7:2,'stomp')}}
  // Keep the launch height through takeoff, then ease it out by touchdown.
  const t=rising?(elapsed-hopStart)/hopDuration:1;
  const hop=rising?hopBase*(1-t*t)+hopPeak*Math.sin(t*Math.PI):Math.hypot(...delta)>.01?Math.abs(Math.sin(elapsed*11))*8:0;
  const height=Math.max(0,hop);
  const lean=wreck||riding?0:elapsed<dashEnd?dashX*15:elapsed<me.recoil?-attackDirection*7:Math.sign(delta[0])*Math.min(4,height*.52);
  me.airHeight=height;
  let pack;
  for(let i=floorLoot.length-1;i>=0;i--){
   const q=floorLoot[i],expired=elapsed>=q.expires;
   if(q.rewardId){
    if(elapsed<q.readyAt||!touchesPickup(q)||!collectReward(q))continue;
    floorLoot.splice(i,1);q.el.remove();impact(q,'#fff4a0');say(q.label+' 획득!');window.DumiAudio?.play('gift-fever');continue
   }
   const picked=touchesPickup(q);if(!expired&&!picked)continue;
   q.el.remove();floorLoot.splice(i,1);
   if(picked)(pack??=[]).push(q.loot)
  }

  if(pack)DumiMarket.collectPack(pack);
  if(riding)fly(...delta,dt,height);
  else {
   // Only deform the drawing, keeping feet, equipment and airtime synchronized.
   const size=1+stage(state.level)*.09;
   let squash=0;
   if(!calm){
    const landTime=(elapsed-(me.landed??-1))/.235;
    if(elapsed<me.hitTime+.16)squash=.12*Math.sin(Math.PI*(elapsed-me.hitTime)/.16);
    else if(elapsed<dashEnd)squash=.11*Math.sin(Math.PI*(dashEnd-elapsed)/.25);
    else if(rising)squash=-.09*Math.cos(t*Math.PI*2)+.026;
    else if(landTime<1)squash=.19*Math.sin(landTime*2*Math.PI)*(1-landTime);
    else if(elapsed<me.recoil)squash=.065*Math.sin((me.recoil-elapsed)*Math.PI/.19);
    else if(Math.hypot(...delta)>.01)squash=.038-hop*.009;
   }
   me.img.style.transform='translateY('+(-height)+'px) rotate('+lean+'deg) scale('+(size*(1+squash))+','+(size/(1+squash))+')'
  }
  Wardrobe.dress(me.img,me.angle||0,DumiRecords.journey(records).form,state.color,riding||!!wreck);
  me.el.classList.toggle('shield',elapsed<immuneUntil||rising||riding);me.el.classList.toggle('hurt',elapsed<me.hitTime+.145);
  if(elapsed<dashEnd&&!calm&&elapsed>=(me.wakeAt||0)){
   me.wakeAt=elapsed+.045;
   const after=node('depth-wake');Object.assign(after.style,{left:me.u+'px',top:me.v+'px',zIndex:Math.round(me.v)-1});
   setTimeout(()=>after.remove(),280)
  }
  me.el.style.setProperty('--lift',Math.min(1,height/140).toFixed(2));
  paint(me);camera();fieldSkills.follow(height,riding);pressure(bossMob)
 }
 // Growth Forest events share the battle clock so pausing freezes every warning.
 const roots=[];
 let rootAt=6,ship=null,reinforcements=0,nextReinforcement=0;
 // Leave one walkable opening in each ring, even beside cover.
 function sunBloom(){
  const n=bossMob?.angry?8:6,step=Math.PI*2/n;
  const start=Math.random()*Math.PI*2;
  const petal=(a,d)=>at(me.u+d*Math.cos(a),me.v+d*Math.sin(a)/1.32);
  let gap;
  for(let i=0;i<16;i++){
   const a=start+i*Math.PI/8,p=petal(a,210);
   if(land.free(p.u,p.v)&&land.clear(me.u,me.v,p.u,p.v)){gap=a;break}
  }
  if(gap===undefined)return;
  const delay=hero?.95:1.15;
  for(let k=0;k<=n;k++){
   const {u,v}=k===n?me:petal(gap+k*step,210);
   if(!land.free(u,v))continue;
   const el=node(k?'sun-petal':'leaf-gap');
   Object.assign(el.style,{left:u+'px',top:v+'px'});
   if(k)el.innerHTML='<i></i><i></i><i></i>';
   roots.push({u,v,el,safe:k===0,at:elapsed+delay+(k===n?0:.43)})
  }
  if(elapsed>=announceEnd)say('태양꽃  ·  초록 잎 쪽으로 피하세요')
 }
 let gust=null,windDir=1;
 function sunsetWind(){
  if(!gust&&elapsed>=rootAt){
   const rage=!!bossMob?.angry;
   // Choose a reachable opening, even when pinned near a rock or the field edge.
   const sign=me.v>550?-1:1;
   const offset=[145,-145,110,-110,65,-65,0].find(d=>land.clear(me.u,me.v,me.u,me.v+sign*d))||0;
   const gap=me.v+sign*offset,half=rage?66:79;
   const el=node('ember-wind');
   el.style.setProperty('--gap',gap+'px');el.style.setProperty('--half',half+'px');
   el.innerHTML='<div class="wind-path"></div><div class="wind-front"><i></i><i></i></div>';
   const front=el.lastElementChild;
   gust={el,front,gap,half,dir:windDir,start:elapsed+(hero?.95:1.2),speed:(rage?745:645)*(hero?1.1:1)};
   windDir*=-1;
   rootAt=elapsed+(bossMob ? .5 : 1)*(rage?4.35:bossMob?5.1:6.4)*(hero?.93:1);
   if(elapsed>=announceEnd)say('불바람  ·  민트빛 길로 이동하세요')
  }
  if(!gust)return;
  const g=gust,t=elapsed-g.start,travel=Math.max(0,t)*g.speed;
  if(travel>1560){g.el.remove();gust=null;return}
  const u=g.dir===1?50+travel:1550-travel;
  g.front.style.transform='translateX('+u+'px) scaleX('+g.dir+')';
  if(t>=0){fx.wall(u,280,u,g.gap-g.half);fx.wall(u,g.gap+g.half,u,840)}
  if(t>=0&&!g.hit&&Math.abs(me.u-u)<43&&Math.abs(me.v-g.gap)>g.half){
   g.hit=true;hurt(30)
  }
 }
 const vents=canyon?createVents({node,me,dist,hurt,land}):null;
 function growthEvents(){
  if(vents&&!sweep)vents.tick();
  if(!bossMob&&!sweep&&shipAt!==null&&elapsed>=shipAt){
   shipAt=null;ship=entity('growth-ship',800,287,225,mountSprite('ship'));
   nextReinforcement=elapsed+3;reinforcements=20;say('비행선 접근  ·  3초 후 증원!')
  }
  if(!bossMob&&ship&&elapsed>=nextReinforcement&&enemies.length<(hero?32:28)){
   const p=spot(345)||spot(250);
   if(p){
    mob(false,p);nextReinforcement=elapsed+.32;
    if(!--reinforcements){ship.el.remove();ship=null}
   }
  }
  if(fieldRaid)return;
  if(moon){
   if(elapsed>=rootAt){
    const double=!!bossMob?.angry;
    for(let i=0;i<=(double?1:0);i++){
     const el=node('moon-tide');
     roots.push({el,at:elapsed+(hero?.95:1.2)+i*1.28})
    }
    say(double?'연속 달물결  ·  두 번 점프하세요':'달물결  ·  은빛 고리를 뛰어넘으세요');
    rootAt=elapsed+(bossMob ? .5 : 1)*(double?5.2:bossMob?5.6:6.2)*(hero?.92:1)
   }
   for(let i=roots.length-1;i>=0;i--){
    const q=roots[i],t=elapsed-q.at,r=56+Math.max(0,t)*(hero?392:342);
    if(r>880){q.el.remove();roots.splice(i,1);continue}
    q.el.style.opacity=t< -1.2?0:t<0?.65:1;
    q.el.style.transform='translate(-50%,-50%) scale('+r/400+')';
    if(t>=0)fx.ring(800,545,r);
    if(t>=0&&!q.hit&&Math.abs(dist(me,{u:800,v:545})-r)<26){q.hit=true;hurt(30);if(mode!=='running')return}
   }
   return
  }
  if(sunset){sunsetWind();return}
  if(gold&&elapsed>=rootAt){
   sunBloom();rootAt=elapsed+(bossMob ? .5 : 1)*(bossMob?.angry?3.1:bossMob?4:5.6)*(hero?.84:1)
  }else if(!portal&&elapsed>=rootAt){
   const rage=bossMob?.angry,spread=dew?(rage?3:2):rage?2:1;
   const angle=dew?Math.floor(elapsed/5)*2.4:Math.atan2(me.v-455,me.u-800)+Math.PI/2;
   for(let k=-spread;k<=spread;k++){
    const u=me.u+k*154*Math.cos(angle),v=me.v+k*115*Math.sin(angle);
    if(!land.free(u,v))continue;
    const el=node('thorn-bed');
    Object.assign(el.style,{left:u+'px',top:v+'px'});
    el.innerHTML='<i></i><i></i><i></i>';
    roots.push({u,v,el,at:elapsed+(hero?.86:1.08)+Math.abs(k)*(dew?.26:.13)})
   }
   if(elapsed>=announceEnd)say(dew?'이슬 폭발  ·  푸른 물결을 벗어나세요':'가시뿌리  ·  보라색 그림자를 피하세요');
   rootAt=elapsed+(bossMob ? .5 : 1)*(dew?.8:1)*(rage?3.8:bossMob?5:7)*(hero?.84:1)
  }
  for(let j=roots.length-1;j>=0;j--){
   const r=roots[j],t=elapsed-r.at;
   if(t>.68){r.el.remove();roots.splice(j,1);continue}
   if(r.safe)continue;
   DumiKinetic.paint(r.el,dew?'wave':gold?'bloom':'roots',t,.68,dew?'sea':gold?'fire':'leaf');
   if(t<0){r.el.style.opacity=Math.max(.45,1+t*.52);continue}
   r.el.classList.add('sprout');
   if(dist(me,r)<(gold?94:105)){hurt(gold||dew?30:26);if(mode!=='running')return}
  }
 }
 function combatAssist(){
  if(raid?.machineTransitionUntil||raid?.clearPending||raid?.transitionAt||state.hp<=0||!sceneInputReady())return;
  if((free?free.auto:autoAttackEnabled)&&!whaleActive()&&grounded&&elapsed>=hopEnd&&elapsed>=dashEnd&&elapsed>=quakeAt&&!playerStunned()){
   let near=0;
   for(const e of targets())if(chainTarget(e)&&dist(me,e)<200&&++near===2){quake(true);break}
  }
  if(whaleActive()&&elapsed>=whaleNext){whaleNext+=mountInterval;if(whaleRideSpecies==='theDragon')theDragonBreathUntil=elapsed+.32;
   const ripple=node('ride-surge'+((whaleRideSpecies==='whale'||whaleRideSpecies==='theWhale')?'':' leaf-surge'));
   Object.assign(ripple.style,{left:me.u+'px',top:me.v+'px'});setTimeout(()=>ripple.remove(),650);
   const spec=rideBalance[whaleRideSpecies];
   const reach=spec.radius*2;
   ripple.style.width=reach+'px';ripple.style.height=reach/1.32+'px';
   const nearby=targets().filter(e=>e&&e.hp>0&&dist(e,me)<spec.radius);
   nearby.sort((a,b)=>Number(!!b.big)-Number(!!a.big)||dist(a,me)-dist(b,me));
   for(const e of nearby.slice(0,spec.limit)){
    if(mode!=='running')break;
    strike(e,mountPower(e),'mount')
   }}
 }
 // Only decorative work is throttled. Simulation, controls and telegraphs run every frame.
 let hitVisuals=0,reducedFX=false,slowFrames=0,stable=0,prior=0;
 function renderBudget(){
  hitVisuals=0;
  const now=performance.now(),gap=now-prior;
  prior=now;
  if(gap>0&&gap<250){
   slowFrames=Math.max(0,Math.min(8,slowFrames+(gap>25?2:-1)));
   stable=gap<21?stable+1:0
  }
  const crowd=enemies.length+(raid?.crabs?.length||0);
  const next=reducedFX?crowd>24||stable<150:crowd>=36||slowFrames>=8;
  if(next===reducedFX)return;
  reducedFX=next;stable=0;root.classList.toggle('lean-fx',reducedFX)
 }
 function update(dt){
  renderBudget();
  DumiTalents.offer();
  DumiTalents.tick(n=>extraFire(n,true));
  elapsed+=dt;state.time=elapsed;
  if(free&&freeTick(dt))return;
  tickAutoHeal();tickMobileDoubleJump();walk(dt);tickTrait();if(!wildMap&&!free)tickRareField();
  if(mode!=='running')return;
  if(fieldRaid&&!sweep&&state.level>=10){
   sweep=true;vents?.clear();shipAt=null;ship?.el.remove();ship=null;
   // Keep live enemies, their windups and projectiles across the boss entrance.
   nextWave=elapsed+10;
   for(let i=items.length-1;i>=0;i--)if(items[i].id==='xp'){items[i].el.remove();items.splice(i,1)}
   const capHP=stateHpCap(state);
   state.hp=hero?Math.min(capHP,state.hp+Math.ceil(capHP*.25)):capHP;
   immuneUntil=Math.max(immuneUntil,elapsed+2);
   fight=createFieldFight({fx,thunder,altar,wolf,titan,dark,zero,mirror,desert,mushroom,phoenix,stars,sky,canyon,land,sea,move,canPull:()=>elapsed>=dashEnd&&elapsed>=hopEnd&&!whaleActive(),node,entity,paint,me,shoot,hurt,dist,impact,say,bolts});
   bossMob=fight.boss;camera();skillUI()
  }
  if(!wildMap&&state.difficulty!=='easy'&&sea&&elapsed>=bubbleAt){
   const bubble=item('berry',spot(190));
   if(bubble){bubble.el.classList.add('sea-heal');bubbleAt=elapsed+DumiExpansion.byStage(7).field.bubbleEvery}
  }
  if(fight){fight.tick(dt);if(!directRaid)window.DumiRig?.update(fight?.boss);if(mode!=='running')return}
  if(!free&&!fieldRaid&&!sweep&&state.level>=CLEAR_LEVEL){
   sweep=true;shipAt=null;say(!bossDone?bossName+' 격파 후 남은 적을 정리하세요':'마지막 전투  ·  남은 적을 모두 처치하세요')
  }
  if(!wildMap&&state.difficulty!=="easy"&&!wreck&&!portal&&lifeAt!==null&&elapsed>=lifeAt){
   const orb=item('life',spot(230)||spot());
   if(orb){lifeAt=null;node('glade-tag',orb.el).textContent='생명구슬';say('생명구슬이 나타났어요!')}
  }
  if(!free&&growth&&!portal){growthEvents();if(mode!=='running')return}
  if(!wildMap&&!free&&!sweep&&elapsed>=itemAt){itemAt=elapsed+(growth?.81:.93);if(items.length<14)item(Math.random()<.82?'xp':Math.random()<.5?'berry':'light')}
  for(let i=items.length-1;i>=0;i--){
   const o=items[i],take=o===portal?dist(me,o)<94:touchesPickup(o)||(o.id==='life'&&dist(me,o)<96);
   if(o===portal&&elapsed-o.born<.75)continue;
   if(o.id==="mana")continue;
   if(!take&&(o===portal||o.id==='life'||elapsed-o.born<24))continue;
   o.el.remove();items.splice(i,1);
   if(!take)continue;
   impact(o,'#fff1ac');
   if(o===portal){finishAdventure();return}
   if(o.id==='life'){
    records.lifeOrbs=Math.min(999999,records.lifeOrbs+1);DumiRecords.save(gameStorage,records);
    popup('생명구슬 +1','#fff2a6');continue
   }
   hit(o.id);if(mode!=='running')return
  }
  const bossDue=sweep||(elite?elapsed>=bossPlan.at:((!growth||elapsed>6)&&state.level>=5)||elapsed>21);
  if(!free&&!fieldRaid&&!bossMob&&!warn&&!bossDone&&bossDue){
   const p=spot(460)||spot(240)||spot()||(sweep?at(689,450):null);
   if(p){warn={...p,el:node('glade-rift'),time:elapsed+2};Object.assign(warn.el.style,{left:p.u+'px',top:p.v+'px'});say('숲이 흔들려요! 붉은 그림자를 피하세요')}
  }
  if(warn&&elapsed>=warn.time){mob(true,warn);nextWave=elapsed+10;warn.el.remove();warn=null;if(elite&&!evolved){records.lastHiddenBoss=elite.id;DumiRecords.save(gameStorage,records)}say(evolved?theme+' 튜미 등장! 돌진을 피하세요':forestRun?theme+' 듀미 등장! 격파하면 튜미가 깨어나요':'바위 뒤에서 공격을 피하세요')}
  const cap=(thunder?21:altar?20:wolf?19:titan?18:dark?17:zero?16:mirror?15:desert?14:mushroom?13:phoenix?17:stars?12:sky?11:canyon?10:sea?9:fieldRaid?8:moon?7:sunset?6:gold?5:dew?4:growth?2:0)+2*((hero?10:8)+Math.min(4,Math.floor(elapsed/12)));
  if(bossMob&&bossMob.hp>0){
   if(elapsed+1e-8>=nextWave){
    nextWave+=10;
    for(let n=0;n<10;n++)mob(false,wavePoint());
   }
  }else if(!free&&!sweep&&!ship&&elapsed>=spawnAt&&enemies.length<cap){
   spawnAt=elapsed+(hero?1.55:2.15)/(thunder?5:altar?4.9:wolf?4.75:titan?4.6:dark?4.5:zero?4.4:mirror?4.25:desert?4.1:mushroom?3.95:phoenix?4.45:stars?3.8:sky?3.65:canyon?3.5:sea?3.35:fieldRaid?3.25:moon?3.15:sunset?3:gold?2.85:dew?2.7:growth?2.4:2);
   mob(false,spot(390)||spot(265))
  }
  if(free){
   if(mobileAttackPointer!==null||free.auto)attackGrove();

  }else if(mobileAttackPointer!==null)attackGrove();else tickAutoAttack();

  combatAssist();if(mode!=='running')return;
  if(pendingNova){pendingNova=false;for(const e of [...targets()])strike(e,10,'skillKill');impact(me,'#ffef85')}
  routeBudget=1;indexMobs();
  for(const e of [...enemies]){updateMob(e,e.big?dt:dt*(1-.15*gift('slow')));if(mode!=='running')return}
  guardianTick?.(dt);if(mode!=='running')return;
  updateBolts(dt);if(mode!=='running')return;
  if(!fieldRaid&&bossMob&&!enemies.includes(bossMob)){
   if(bossMob.forestForm===1){
    const {u,v}=bossMob;
    battleCues.reset();bossMob=null;evolved=true;bossName=forestTitle();
    warn={u,v,el:node('glade-rift'),time:elapsed+1.4};
    Object.assign(warn.el.style,{left:u+'px',top:v+'px',filter:'hue-rotate(48deg) brightness(1.5)'});
    say(theme+' 듀미 격파! '+theme+' 튜미가 깨어나요');
    window.DumiAudio?.play('level')
   }else{
   bossDone=true;battleCues.reset();
   if(forestRun){
    const id=String(state.mapStage);
    records.forestWins={...records.forestWins,[id]:(Number(records.forestWins?.[id])||0)+1};
    if(state.difficulty!=='easy')DumiGrowth.drop(records,id);
   }
   say(bossName+' 격파! 빛의 열매가 피어났어요');
   if(elite){
    for(let k=0;k<rewardScale();k++)DumiCollection.captureHidden(records,elite.id);
    // damageEnemy already counted the defeat.
    say(elite.name+' 격파!')
   }
   grantBossBP(false,elite?300:DumiRecords.forestBP(state.mapStage));
   DumiRecords.save(gameStorage,records)
   for(let j=0;j<5;j++){const p=land.spawn(bossMob.u+110*Math.cos(j*1.257),bossMob.v+85*Math.sin(j*1.257));if(p)item('xp',at(...p))}
   bossMob=null
   }
  }
  if(sweep&&!portal&&bossDone&&!warn&&!ship&&!enemies.length){
   for(const q of [...bolts,...roots])q.el.remove();
   bolts.length=roots.length=0;gust?.el.remove();gust=null;
   for(let i=items.length-1;i>=0;i--)if(items[i].id==='xp'){items[i].el.remove();items.splice(i,1)}
   portal=item('exit',moon?at(800,318):sunset?at(800,315):gold?at(800,327):dew?at(800,326):growth?at(1260,455):at(797,540));say(moon?'달의 제단에 수정체가 나타났어요!':sunset?'석등 사이에 수정체가 나타났어요!':gold?'태양의 문 앞에 수정체가 나타났어요!':dew?'돌다리 앞에 수정체가 나타났어요!':growth?'오른쪽 집 앞에 수정체가 나타났어요!':'숲 중앙에 수정체가 나타났어요!')}
  const hidden=fieldRaid||!sweep||!!portal;if(remaining.hidden!==hidden)remaining.hidden=hidden;
  if(!remaining.hidden)setText(remaining,'남은 적 '+(enemies.length+(forestRun&&!evolved?1:0)+(bossMob||bossDone?0:1)+(ship?reinforcements:0))+'마리');
  if(elapsed>=announceEnd)setText(notice,free?free.zone+' · '+free.bp.toLocaleString()+' BP · 수정체 '+free.crystals+'개':fieldRaid?mapConfig(state.mapStage).name+'  ·  Lv.'+state.level+' / 10':portal&&moon?'위쪽 달의 제단에서 수정체를 모으세요':portal&&sunset?'위쪽 석등 사이 수정체에 닿으세요':portal&&gold?'위쪽 태양의 문 앞 수정체에 닿으세요':portal&&dew?'위쪽 돌다리 앞 수정체에 닿으세요':portal&&growth?'오른쪽 집 앞 수정체에 닿으세요':portal?(me.u>1040?'← 수정체가 왼쪽에 있어요':me.u<560?'수정체가 오른쪽에 있어요 →':'중앙의 수정체에 닿으세요'):bossMob?'':sweep?'남은 적을 모두 처치하세요':(moon?'달빛의 숲':sunset?'노을의 숲':gold?'황금빛 숲':dew?'이슬의 숲':growth?'성장의 숲':'초보자의 숲')+'   ·   Lv.'+state.level+' / 12');
  const hideTip=!!bossMob&&elapsed>=announceEnd&&!portal;if(notice.hidden!==hideTip)notice.hidden=hideTip;bossMeter.classList.toggle('with-tip',!notice.hidden);if(elapsed>=nextUI){skillUI();ui();nextUI=elapsed+.065}
 }
 const input=e=>{
  if(!sceneInputReady()||e.button!==0)return;
  const rect=field.getBoundingClientRect(),u=(e.clientX-rect.left)*W/rect.width,v=(e.clientY-rect.top)*H/rect.height;
  const nearby=items.find(q=>Math.abs(q.u-u)<q.size*.57&&v<=q.v+10&&v>q.v-q.size*1.3);
  path=land.route(me.u,me.v,me.u+raidControlDirection((nearby?.u??u)-me.u,raid),nearby?.v??v);
  if(path.length){const [a,b]=path[path.length-1];ring.style.left=a+'px';ring.style.top=b+'px';ring.hidden=false}
 };
 root.addEventListener('pointerdown',input,opts);
 document.addEventListener('keydown',e=>{if(sceneInputReady()&&e.code==='ShiftLeft'){if(!e.repeat)dash(0);return}if(!sceneInputReady()||!['ArrowUp','ArrowDown','KeyW','KeyS'].includes(e.code))return;e.preventDefault();e.stopImmediatePropagation();if(!e.repeat&&!keys.has(e.code)){keys.add(e.code);verticalTap(['ArrowUp','KeyW'].includes(e.code)?-1:1)}},{...opts,capture:true});
 document.addEventListener('keyup',e=>keys.delete(e.code),opts);
 window.addEventListener('blur',()=>keys.clear(),opts);
 if(wreck){
  grounded=true;airJumpUsed=false;vy=0;slamActive=slamArmed=false;root.classList.add('wreck');game.classList.add('in-wreck');
  if(factory&&machineMount()){
   const aim=document.createElement('button');aim.className='machineAim';aim.textContent='보스 조준 U';
   aim.onpointerdown=e=>e.stopPropagation();
   aim.onclick=e=>{e.stopPropagation();attackGrove(true)};root.append(aim)
  }
  if(factory||giant||liquid){
   root.classList.add(liquid?'ooze':giant?'gorge':'factory');
   const battle=(liquid?createLiquid:giant?createGiant:createFactory)({fx,raid,me,bolts,impact,item,items,entity,paint,move,shoot,dist,hurt,node,notice,hero});
   bossMob=boss;camera();skillUI();
   return {update(dt){
    renderBudget();
    elapsed+=dt;state.time=elapsed;tickAutoHeal();tickMobileDoubleJump();walk(dt);raidPickups();
    if(mode!=='running')return;
    tickRareField();
    if(mobileAttackPointer!==null)attackGrove();else tickAutoAttack();
    combatAssist();if(mode!=="running")return;
    updateBolts(dt);
    if(mode!=='running')return;
    battle(dt);bossMob=boss;battleDepth.raidPose(boss);
    if(mode==='running'&&elapsed>=nextUI){skillUI();ui();nextUI=elapsed+.06}
   },dropLoot,...fieldSkills,rare,checkRare,attack:attackGrove,jump:jumpGrove,dash,quake,verticalTap,reset:resetControls,destroy:destroyControls,goal:()=>'',popup:popupPosition}
  }
  const beginPhase=()=>createWreck({fx,raid,hero,me,node,entity,paint,shoot,hurt,dist,item,items,impact,move,notice,field,root});
  let battle=beginPhase();bossMob=boss;camera();skillUI();
  return {update(dt){
    renderBudget();
   elapsed+=dt;state.time=elapsed;tickAutoHeal();tickMobileDoubleJump();walk(dt);
   if(mode!=='running')return;
   raidPickups();
   if(raid.transitionAt){
    if(battle){
     battle=null;bossMob=null;skillUI();
     for(const q of bolts)q.el.remove();
     bolts.length=0;
     root.querySelectorAll('.wreck-zone,.wreck-cast').forEach(q=>q.remove());
     root.classList.remove('shallows');notice.hidden=false;
     setText(notice,'심연의 듀라켄이 깨어납니다');
    }
    if(elapsed<raid.transitionAt)return;
    raid.transitionAt=0;regionShown=-1;updateRegion();
    // Never carry a defeated body into the deep phase, even on a skipped transition.
    field.querySelectorAll('.wreck-king.encounter-break').forEach(el=>el.remove());
    battle=beginPhase();bossMob=boss;camera();skillUI()
   }
   tickRareField();
   if(mobileAttackPointer!==null)attackGrove();else tickAutoAttack();
   combatAssist();if(mode!=='running')return;
   updateBolts(dt);
   if(mode!=='running')return;
   if(!raid.transitionAt){battle(dt);battleDepth.raidPose(boss)}
   if(mode==='running'&&elapsed>=nextUI){skillUI();ui();nextUI=elapsed+.06}
  },dropLoot,...fieldSkills,rare,checkRare,attack:attackGrove,jump:jumpGrove,dash,quake,verticalTap,reset:resetControls,destroy:destroyControls,goal:()=>'',popup:popupPosition}
 }
 const radar=free?freeRadar(root,W,H):null,rebirth=free?node('field-rebirth',root):null;
 function nearestFree(){
  return enemies.reduce((best,e)=>!best||dist(me,e)<dist(me,best)?e:best,null)
 }
 function freeTick(dt){
  if(!hasMemberAccess()){returnMain();return true}
  if(free.revive){
   if(elapsed<free.revive){
    const sec=Math.ceil(free.revive-elapsed);
    if(free.sec!==sec){free.sec=sec;rebirth.innerHTML='<b>전투 실패!</b><span>'+sec+'초 후 부활합니다 · 보상 유지</span>'}
    return true
   }
   free.revive=0;rebirth.hidden=true;me.u=W/2;me.v=655;state.hp=stateHpCap(state);immuneUntil=elapsed+3;clearInput()
  }
  free.heal+=dt*1.4;
  if(free.heal>=1){state.hp=Math.min(stateHpCap(state),state.hp+1);free.heal--}
  if(free.pending){popup('+'+free.pending+' BP','#ffe68f');free.pending=0;window.DumiAudio?.play('pickup')}
  for(const e of enemies)if(e.golden){
   if(elapsed>=e.until){e.line?.remove();e.el.remove();enemies.splice(enemies.indexOf(e),1);free.respawns.push({at:elapsed+2});break}
   setText(e.el.querySelector('.glade-tag'),'황금 튜미 · '+Math.ceil(e.until-elapsed)+'초')
  }
  const i=free.respawns.findIndex(r=>elapsed>=r.at);
  if(i>=0){
   const rare=free.respawns[i].gold&&!enemies.some(e=>e.golden);
   const near=rare&&at(me.u+(me.u>W/2?-215:215),me.v);
   const pos=near&&land.free(near.u,near.v)?near:spot(240)||spot();
   if(pos){free.respawns.splice(i,1);mob(false,pos,rare);if(rare)say('황금 튜미 출현! 45초 안에 처치하세요')}
  }
  if(elapsed>=free.scan){free.scan=elapsed+.15;radar(me);free.zone=me.u<800?'서쪽 숲길':me.u>1600?'동쪽 꽃밭':'햇살 초원'}
  return false
 }
 if(free){
  root.classList.add('free-grove');rebirth.hidden=true;free.scan=free.nextRoute=0;
  for(let i=0;i<34;i++){const p=spot(320)||spot(160);if(p)mob(false,p);else free.respawns.push({at:elapsed+3})}
 }else if(growth){
  for(const [u,v] of moon?[[668,532],[898,706],[798,410],[439,704],[1160,550],[272,475],[519,399],[1020,407],[510,571],[811,764]]:sunset?[[681,542],[926,635],[805,424],[479,720],[1260,550],[283,531],[606,386],[1190,406],[501,576],[802,758]]:gold?[[695,592],[909,558],[810,404],[585,700],[1210,608],[283,578],[525,396],[1000,378],[510,540],[791,763]]:[[681,597],[895,665],[dew?894:965,515],[572,723],[1240,562],[292,590],[687,391],[1050,355],[dew?621:531,477],[799,763]])item('xp',at(u,v));
  item('berry',at(moon?1275:dew?1385:1330,680));item('light',at(351,385));
  for(let i=0;i<(thunder?31:altar?30:wolf?29:titan?28:dark?27:zero?26:mirror?25:desert?24:mushroom?23:phoenix?27:stars?22:sky?21:canyon?20:sea?19:fieldRaid?18:moon?17:sunset?16:gold?15:dew?14:12);i++)mob(false,spot(370)||spot(250))
 }else{
 for(const [u,v] of [[665,612],[899,582],[976,482],[594,715],[1200,538],[354,617],[750,473],[1100,378]])item('xp',at(u,v));
 item('berry',at(1230,717));item('light',at(382,408));mob(false,at(1230,465));mob(false,at(352,709));mob(false,at(610,365));mob(false,at(304,500));mob(false,at(1340,680));
 for(let j=0;j<5;j++)mob(false,spot(390)||spot(260));
 }
 camera();skillUI();say(free?'자동 사냥으로 이동과 공격을 맡길 수 있어요':thunder?'뇌명의 성전  ·  번개 순서를 확인하세요':altar?'천공의 제단  ·  기둥 뒤에서 독 구슬을 피하세요':wolf?'폭풍의 황야  ·  번개 바위 뒤로 몸을 숨기세요':titan?'대지의 신전  ·  비석 뒤에서 독 구슬을 피하세요':dark?'태초의 어둠  ·  제단 뒤에서 탄환을 피하세요':zero?'무중력의 균열  ·  점프하면 더 오래 떠 있어요':mirror?'거울의 미궁  ·  한 번 튕긴 탄환은 분홍색으로 변해요':desert?'시간의 사막  ·  석탑 뒤에서 화살을 피하세요':mushroom?'환각의 버섯숲  ·  큰 버섯 뒤로 포자를 피하세요':phoenix?'영원의 불꽃  ·  화로 뒤로 화염구를 피하세요':stars?'별빛의 성역  ·  수정 뒤에서 탄환을 피하세요':sky?'구름의 왕국  ·  기둥 뒤에서 돌풍을 피하세요':canyon?'불꽃의 협곡  ·  불길이 솟기 전에 이동하세요':sea?'물빛 심해  ·  초록 물방울은 HP +10':fieldRaid?'서리의 설산  ·  Lv.10에 듀미엘 등장':moon?'달빛의 숲  ·  은빛 파동을 점프로 넘으세요':sunset?'노을의 숲  ·  민트빛 길로 불바람을 피하세요':gold?'황금빛 숲  ·  불꽃이 번지면 초록 잎 쪽으로!':dew?'이슬의 숲  ·  물기둥이 솟기 전에 이동하세요':growth?'성장의 숲  ·  ↓↓ 땅울림으로 포위 탈출':'빛을 모으세요  ·  R로 듐 발사');
 function resetControls(){verticalAt=-Infinity;path=[];keys.clear()}
 function destroyControls(){fx.dispose();observer?.disconnect();controller.abort();root.remove();game.classList.remove('in-wreck');label.textContent=oldLabel;front.setAttribute('aria-label',oldAria);stick.setAttribute('aria-label',oldStick)}
 function popupPosition(){if(!lastWidth||!lastHeight)return [50,45];return [(me.u*scale+left)/lastWidth*100,((me.v-115)*scale+top)/lastHeight*100]}
 function objective(){
  if(free)return '자유 필드 · 사냥과 재료 수집';
  if(fieldRaid)return fight?bossName+' 격파':'Lv.10 달성 → '+bossName+' 격파';
  if(portal)return '수정체를 획득하세요';
  if(forestRun&&!bossDone)return evolved?theme+' 튜미 격파':theme+' 듀미 격파 후 튜미 도전';
  if(sweep)return '남은 적 처치 → 수정체 획득';
  return 'Lv.'+CLEAR_LEVEL+' 달성 → 적 모두 처치'
 }
 return {update,objective,dropLoot,...fieldSkills,rare,checkRare,attack:attackGrove,jump:jumpGrove,dash,quake,verticalTap,reset:resetControls,destroy:destroyControls,goal:()=>free?'자유 필드 · '+free.zone:thunder?(fight?'듀라이오 격파  ·  번개 순서를 확인하세요':'Lv.10 달성  ·  듀라이오와 대결'):altar?(fight?'듀그리폰 격파  ·  심판은 푸른 문양 안에서 피하세요':'Lv.10 달성  ·  듀그리폰과 대결'):wolf?(fight?'듀펜리르 격파  ·  돌진을 바위로 유도하세요':'Lv.10 달성  ·  듀펜리르와 대결'):titan?(fight?'듀타이탄 격파  ·  ↓↓ 땅울림으로 방어 파괴':'Lv.10 달성  ·  듀타이탄과 대결'):dark?(fight?'듀카오스 격파  ·  폭발 때 금빛 띠로 이동':'Lv.10 달성  ·  듀카오스와 대결'):zero?(fight?'듀비온 격파  ·  점프로 중력장 탈출':'Lv.10 달성  ·  듀비온과 대결'):mirror?(fight?'듀미러 격파  ·  붕괴 때는 푸른 거울로 이동':'Lv.10 달성  ·  듀미러와 대결'):desert?(fight?'듀크로노 격파  ·  시계 광선은 점프로 회피':'Lv.10 달성  ·  듀크로노와 대결'):mushroom?(fight?'듀미코 격파  ·  붉은 실선 밖으로 이동하세요':'Lv.10 달성  ·  듀미코와 대결'):phoenix?(fight?'듀피닉스 격파  ·  재생 중 피해 25로 차단':'Lv.10 달성  ·  듀피닉스와 대결'):stars?(fight?'더듀미 격파  ·  폭발할 때 푸른 별로 이동':'Lv.10 달성  ·  더듀미와 대결'):sky?(fight?'듀엘 격파  ·  푸른 폭풍의 눈을 따라가세요':'Lv.10 달성  ·  듀엘과 대결'):canyon?(fight?'듀레인 격파  ·  충격파는 점프로 회피':'Lv.10 달성  ·  화산의 문 열기'):sea?(fight?'듀라켄 격파  ·  해일은 점프로 회피':'Lv.10 달성  ·  해저 유적 깨우기'):fieldRaid?(fight?'듀미엘 격파  ·  충격파는 점프로 회피':'Lv.10 달성  ·  빙하의 문 열기'):portal&&moon?'수정체 수집 · 위쪽 달의 제단':portal&&sunset?'수정체 수집 · 위쪽 석등 사이':portal&&gold?'수정체 수집 · 위쪽 태양의 문':portal&&dew?'수정체 수집 · 위쪽 돌다리 앞':portal&&growth?'수정체 수집 · 오른쪽 집 앞':portal?'수정체 수집 · 숲 중앙':'방향키 이동  ·  Space 점프  ·  Shift 회피',popup:popupPosition}
}
function startMapLoad(){
 const el=document.createElement('div'),n=state.mapStage;
 el.className='map-arrival';
 el.innerHTML='<div><small>'+mapLabel(n)+'　·　'+(difficultyName(state.difficulty))+'</small><strong>'+mapConfig(n).name+'</strong><span>'+(n===0?'↑↑ 돌격　 ↓↓ 땅울림　 Lv.12부터 남은 적을 모두 처치하세요':n===20?'숫자 순으로 낙뢰가 떨어져요. 심판의 전기 고리는 점프로 피하세요':n===19?'급강하 표식에서 벗어나고, 신성한 심판이 시작되면 푸른 문양 안으로 이동하세요':n===18?'연속 돌진은 바위로 유도하고, 바람칼의 표식이 멈추면 이동하세요':n===17?'지진은 점프로 넘고, 절대 방어는 가까이서 ↓↓ 땅울림으로 깨세요':n===16?'재생 중 피해 25로 회복을 막고, 불멸의 폭발은 푸른 문양에서 피하세요':n===15?'파동은 점프로 넘고, 혼돈 폭발 때는 금빛 띠 위에 서세요':n===14?'중력장은 점프로 빠져나오고, 공간 돌진 경로에서 비켜나세요':n===13?'한 번 튕기는 탄환을 피하고, 거울 붕괴 때는 푸른 거울 안으로 들어가세요':n===12?'석탑 뒤에서 화살을 피하고, 시계 광선은 점프로 넘으세요':n===11?'큰 버섯 뒤에서 포자를 피하고, 환각 폭발 때는 붉은 실선 밖으로 이동하세요':n===10?'광선은 점프로 넘고 창세의 폭발 때는 푸른 별로 이동하세요':n===9?'기둥 뒤에서 돌풍을 피하고 천공의 폭풍이 불면 푸른 원을 따라가세요':n===8?'화염구는 흑요석 뒤에서 피하고 대폭발 때 푸른 빛으로 이동하세요':n===7?'해일은 점프로 넘고 소용돌이는 돌격으로 빠져나오세요':n===6?'얼음 화살은 바위 뒤에서 피하고 충격파는 점프로 넘으세요':n===5?'은빛 파동을 점프로 넘고 전멸 후 달의 제단으로 이동하세요':n===4?'민트빛 길로 불바람을 피하고 전멸 후 석등 사이로 이동하세요':n===3?'초록 잎 쪽으로 불꽃을 피하고 전멸 후 태양의 문으로 이동하세요':n===2?'푸른 물결을 피하고 Lv.12부터 전멸 후 돌다리 앞으로 이동하세요':n===1?'가시뿌리를 피하고 Lv.12부터 남은 적을 모두 처치하세요':stageStories[n][0])+'</span><i></i><b>모험 준비 중</b></div>';
 if(state.fieldSession)el.innerHTML='<div><small>자유 필드</small><strong>햇살 초원</strong><span>자유롭게 사냥하세요. BP와 아이템은 즉시 저장됩니다.</span></div>';
 const art=state.fieldSession?'assets/growth.webp':n===20?'assets/thunder-hall.webp':n===19?'assets/high-altar.webp':n===18?'assets/storm-wilds.webp':n===17?'assets/earth-temple.webp':n===15?'assets/first-dark.webp':n===14?'assets/zero-rift.webp':n===13?'assets/mirror-hall.webp':n===12?'assets/time-sands.webp':n===11?'assets/mushroom.webp':window.DumiExpansionArt?.[n]?.banner||adventureBannerURLs[n];
 if(art){
  const image=document.createElement('img');image.src=art;image.alt='';el.prepend(image)
 }
 game.append(el);game.classList.add('map-loading');
 inputReadyAt=sceneReadyAt=performance.now()+(DumiTalents.active?(DumiTalents.replay()?650:1600):3000)
}
function endMapLoad(){
 game.querySelector('.map-arrival')?.remove();game.classList.remove('map-loading')
}

// Keep the surrounding canvas dark enough for the HUD throughout the transition.
function setMapPalette(key){
 const tones=['#183822','#0f3226','#11353b','#433219','#472136','#201e42',
  '#182f47','#052c40','#421c18','#1c3554','#221c48','#382044','#422c1d',
  '#1b2c48','#072f38','#30132e','#431c12','#183323','#122447','#342b47','#191940'];
 const raids={abyss:'#071e35',machine:'#26312c',giant:'#342820',liquid:'#1d2548'};
 const tone=tones[key]||raids[key];
 const root=document.documentElement;
 if(tone)root.style.setProperty('--map-tone',tone);
 else root.style.removeProperty('--map-tone');
}

function dumiCritical(){return Math.random()<.20}
function dumiHit(e,amount,crit,field){
 if(!(amount>0)||!Number.isFinite(amount))return;
 if(crit)window.DumiAudio?.play('gift-crit');
 const local=field&&Number.isFinite(e.u)&&Number.isFinite(e.v);
 const rect=local?null:e.el?.getBoundingClientRect();
 if(!local&&!rect)return;
 const host=local?field:document.body;
 const rows=(e.hitRows||[]).filter(n=>n.isConnected);
 if(rows.length>=5)rows.shift().remove();
 const n=document.createElement('div');
 n.className='dyumi-hit'+(crit?' is-critical':'');
 n.dataset.value=String(Math.round(amount*100)/100);
 n.textContent=n.dataset.value;
 n.style.position=local?'absolute':'fixed';
 n.style.left=(local?e.u:rect.left+rect.width/2)+'px';
 n.style.top=(local?e.v-(e.big?145:75):rect.top)+'px';
 host.append(n);
 rows.push(n);e.hitRows=rows;
 let lift=0;
 for(let i=rows.length-1;i>=0;i--){
  rows[i].style.marginTop=-lift+'px';
  lift+=rows[i].classList.contains('is-critical')?33:26;
 }
 setTimeout(()=>n.remove(),720)
}
(()=>{
 const css=document.createElement('style');
 css.textContent=`
 .dyumi-hit{pointer-events:none;z-index:9999;white-space:nowrap;font:1000 29px/1 "Arial Black",Arial,sans-serif;letter-spacing:-.045em;color:#fff; -webkit-text-stroke:6px #291525;paint-order:stroke fill;filter:drop-shadow(0 2px 0 #2b1124);transition:margin-top .09s ease-out;animation:dyumi-rise .7s ease-out forwards}
 .dyumi-hit.is-critical{font-size:37px}
 .dyumi-hit:after{content:attr(data-value);position:absolute;inset:0;color:transparent;-webkit-text-stroke:1.6px transparent;background:linear-gradient(#ff5100 12%,#ff9200 48%,#ffeb50 90%);background-clip:text;-webkit-background-clip:text}
 .dyumi-hit.is-critical:after{background-image:linear-gradient(#da0018 8%,#ff193d 38%,#ff46a3 72%,#ffa5e5 98%)}
 .dyumi-hit.is-critical:before{content:'';position:absolute;right:100%;top:7%;width:.8em;height:.85em;background:radial-gradient(white 38%,#ffe568 52%,#ff8700 70%);clip-path:polygon(0 4%,39% 25%,53% 0,67% 27%,99% 14%,82% 48%,100% 80%,66% 71%,46% 100%,32% 69%,0 81%,20% 48%)}
 @keyframes dyumi-rise{0%{transform:translate(-50%,-80%) scale(.72)}14%{transform:translate(-50%,-110%) scale(1.1)}28%{transform:translate(-50%,-116%)}70%{opacity:1}100%{transform:translate(-50%,calc(-116% - 28px));opacity:0}}`;
 document.head.append(css)
})();
