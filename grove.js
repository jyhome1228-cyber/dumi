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
  const q=entity('glade-item glade-loot',p.u,p.v,64,item.art);fitDrop(q);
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
  const e=entity('glade-mob'+(big?' glade-king':''),p.u,p.v,big?(forestRun?(evolved?246:174):182):tier?[0,76,93,112][tier]:79,tier?'assets/mobs/'+state.mapStage+'-'+((phoenix||titan)&&tier===3&&spawnCount%6===0?4:tier)+'.webp':src(big?3:1,0,false,big&&forestRun?'green':big?color:mobTint));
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
 state.bossScrolls=[];
 let featherUntil=0;
 // Match the drawn monster, including depth, without altering pickup collision.
 function fitDrop(q,e){
  const side=parseFloat(e?.el?.style?.width)||e?.size||113*actorScale;
  const ref=e?side*visualScale(e):side;
  const pixels=Math.max(52,Math.min(96,ref*.55));
  const size=Math.max(q.size,Math.round(pixels/scaleAt(q.v)));
  q.el.style.width=q.el.style.height=size+'px';
 }
 function fieldDrops(e){
  if(!Number.isFinite(e.u)||!Number.isFinite(e.v))return;
  if(e!==bossMob&&!wreck){
   const bp=e.dropBP??50;
   const coin=entity('glade-item bp-flight',e.u,e.v,38,battleDropArt);
   fitDrop(coin,e);coin.img.remove();lootIcon(coin.el,coinArt(bp));
   coin.el.style.pointerEvents='none';
   coin.el.animate?.([{translate:'0 0'},{translate:'0 -58px',offset:.34},{translate:'0 -12px',offset:.68},{translate:'0 -38px',opacity:0}],{duration:900});
   setTimeout(()=>coin.el.remove(),900);
  }
  const r=Math.random(),i=r<.08?5:r<.16?6:r<.21?13:r<.24&&guardianTick?15+Math.floor(Math.random()*5):-1;
  if(i<0||floorLoot.length>=16)return;
  const q=entity('glade-item instant-pickup',e.u,e.v,48,battleDropArt);
  fitDrop(q,e);q.img.remove();lootIcon(q.el,i);q.instant=i;q.expires=elapsed+24;q.readyAt=elapsed+.22;
  q.el.title=i===5?'HP 회복':i===6?'MP 회복':i===13?'깃털 · 이동속도 1.3배 · 10초':'보스 소환서';
  q.el.animate?.([{translate:'0 0'},{translate:'0 -35px'},{translate:'0 0'}],{duration:290});
  floorLoot.push(q)
 }
 function takeInstant(i){
  if(i===5){state.hp=stateHpCap(state);ui();say('HP 전부 회복!')}
  else if(i===6){state.mp=state.maxMp;state.nextManaUI=0;DumiStats.tick(0);say('MP 전부 회복!')}
  else if(i===13){featherUntil=elapsed+10;say('깃털 · 이동속도 1.3배 · 10초')}
  else{(state.bossScrolls??=[]).push(i);say('보스 소환서 +1 · 이번 전투 '+state.bossScrolls.length+'장')}
  window.DumiAudio?.play('pickup')
 }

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
  fieldDrops(e);
  if(wildMap){
   if(!pendingReward||!e.mobHits)return;
   const n=pendingReward,pos=land.spawn(e.u,e.v)||[e.u,e.v];
   const q=entity('glade-item lucky-drop',pos[0],pos[1],80,rewardIcon(n));
   fitDrop(q,e);pendingReward=0;q.rewardId=n;q.expires=Infinity;q.readyAt=elapsed+.65;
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
  fitDrop(q,e);q.el.style.setProperty('--aura',loot.color);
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
  let delta=[0,0],speed=dt*(elapsed<featherUntil?1.3:1)*(elapsed<dashEnd||whaleActive()?1:1+state.stats.speed/100)*(elapsed<dashEnd?1+.25*gift('rush'):1+.15*gift('speed'))*((giant||liquid)&&playerStunned()?0:1)*((fight?.slowed()||giant&&elapsed<raid.rootUntil) && elapsed>=dashEnd ? (desert ? .25 : .6) : 1)*(elapsed<dashEnd?1020:whaleActive()?500:growth&&activeTrait()==='cyan'?367.5:350);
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
   if(q.instant){
    if(!expired&&(elapsed<q.readyAt||!touchesPickup(q)))continue;
    floorLoot.splice(i,1);q.el.remove();
    if(!expired){takeInstant(q.instant);impact(q,'#fff6cd')}
    continue
   }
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
   },fieldDrops,dropLoot,...fieldSkills,rare,checkRare,attack:attackGrove,jump:jumpGrove,dash,quake,verticalTap,reset:resetControls,destroy:destroyControls,goal:()=>'',popup:popupPosition}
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
  },fieldDrops,dropLoot,...fieldSkills,rare,checkRare,attack:attackGrove,jump:jumpGrove,dash,quake,verticalTap,reset:resetControls,destroy:destroyControls,goal:()=>'',popup:popupPosition}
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
 return {update,objective,fieldDrops,dropLoot,...fieldSkills,rare,checkRare,attack:attackGrove,jump:jumpGrove,dash,quake,verticalTap,reset:resetControls,destroy:destroyControls,goal:()=>free?'자유 필드 · '+free.zone:thunder?(fight?'듀라이오 격파  ·  번개 순서를 확인하세요':'Lv.10 달성  ·  듀라이오와 대결'):altar?(fight?'듀그리폰 격파  ·  심판은 푸른 문양 안에서 피하세요':'Lv.10 달성  ·  듀그리폰과 대결'):wolf?(fight?'듀펜리르 격파  ·  돌진을 바위로 유도하세요':'Lv.10 달성  ·  듀펜리르와 대결'):titan?(fight?'듀타이탄 격파  ·  ↓↓ 땅울림으로 방어 파괴':'Lv.10 달성  ·  듀타이탄과 대결'):dark?(fight?'듀카오스 격파  ·  폭발 때 금빛 띠로 이동':'Lv.10 달성  ·  듀카오스와 대결'):zero?(fight?'듀비온 격파  ·  점프로 중력장 탈출':'Lv.10 달성  ·  듀비온과 대결'):mirror?(fight?'듀미러 격파  ·  붕괴 때는 푸른 거울로 이동':'Lv.10 달성  ·  듀미러와 대결'):desert?(fight?'듀크로노 격파  ·  시계 광선은 점프로 회피':'Lv.10 달성  ·  듀크로노와 대결'):mushroom?(fight?'듀미코 격파  ·  붉은 실선 밖으로 이동하세요':'Lv.10 달성  ·  듀미코와 대결'):phoenix?(fight?'듀피닉스 격파  ·  재생 중 피해 25로 차단':'Lv.10 달성  ·  듀피닉스와 대결'):stars?(fight?'더듀미 격파  ·  폭발할 때 푸른 별로 이동':'Lv.10 달성  ·  더듀미와 대결'):sky?(fight?'듀엘 격파  ·  푸른 폭풍의 눈을 따라가세요':'Lv.10 달성  ·  듀엘과 대결'):canyon?(fight?'듀레인 격파  ·  충격파는 점프로 회피':'Lv.10 달성  ·  화산의 문 열기'):sea?(fight?'듀라켄 격파  ·  해일은 점프로 회피':'Lv.10 달성  ·  해저 유적 깨우기'):fieldRaid?(fight?'듀미엘 격파  ·  충격파는 점프로 회피':'Lv.10 달성  ·  빙하의 문 열기'):portal&&moon?'수정체 수집 · 위쪽 달의 제단':portal&&sunset?'수정체 수집 · 위쪽 석등 사이':portal&&gold?'수정체 수집 · 위쪽 태양의 문':portal&&dew?'수정체 수집 · 위쪽 돌다리 앞':portal&&growth?'수정체 수집 · 오른쪽 집 앞':portal?'수정체 수집 · 숲 중앙':'방향키 이동  ·  Space 점프  ·  Shift 회피',popup:popupPosition}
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
  lift+=rows[i].classList.contains('is-critical')?36:29;
 }
 setTimeout(()=>n.remove(),720)
}
(()=>{
 const css=document.createElement('style');
 css.textContent=`
 .dyumi-hit{pointer-events:none;z-index:9999;white-space:nowrap;font:1000 29px/1 "Arial Black",Arial,sans-serif;letter-spacing:.045em;color:#fff; -webkit-text-stroke:6px #291525;paint-order:stroke fill;filter:drop-shadow(0 2px 0 #2b1124);transition:margin-top .09s ease-out;animation:dyumi-rise .7s ease-out forwards}
 .dyumi-hit.is-critical{font-size:37px}
 .dyumi-hit:after{content:attr(data-value);position:absolute;inset:0;color:transparent;-webkit-text-stroke:1px transparent;background:linear-gradient(#ff5100 12%,#ff9200 48%,#ffeb50 90%);background-clip:text;-webkit-background-clip:text}
 .dyumi-hit.is-critical:after{background-image:linear-gradient(#da0018 8%,#ff193d 38%,#ff46a3 72%,#ffa5e5 98%)}
 .dyumi-hit.is-critical:before{content:'';position:absolute;right:100%;top:7%;width:.8em;height:.85em;background:radial-gradient(white 38%,#ffe568 52%,#ff8700 70%);clip-path:polygon(0 4%,39% 25%,53% 0,67% 27%,99% 14%,82% 48%,100% 80%,66% 71%,46% 100%,32% 69%,0 81%,20% 48%)}
 @keyframes dyumi-rise{0%{transform:translate(-50%,-80%) scale(.72)}14%{transform:translate(-50%,-110%) scale(1.1)}28%{transform:translate(-50%,-116%)}70%{opacity:1}100%{transform:translate(-50%,calc(-116% - 28px));opacity:0}}`;
 document.head.append(css)
})();

const battleDropArt='data:image/webp;base64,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';
document.documentElement.style.setProperty('--battle-loot','url('+battleDropArt+')');
function lootIcon(el,i){
 if(i===13)el.style.clipPath='inset(0 0 4% 0)';
 el.style.backgroundImage='var(--battle-loot)';
 el.style.backgroundSize='500% 400%';
 el.style.backgroundPosition=(i%5*25)+'% '+(Math.floor(i/5)*100/3)+'%';
 el.style.backgroundRepeat='no-repeat';
}
function coinArt(bp){return bp>=500?4:bp>=200?3:0}
function showBPDrop(bp,target){
 if(!bp)return;
 const icon=document.createElement('span');
 icon.style.cssText='position:fixed;pointer-events:none;z-index:99999;width:46px;height:46px;left:50%;top:36%;filter:drop-shadow(0 2px 3px #4226)';
 const r=target?.el?.getBoundingClientRect();
 icon.style.width=icon.style.height=Math.max(56,Math.min(104,(r?.width||0)*.55))+'px';
 if(r?.width){icon.style.left=r.left+r.width/2+'px';icon.style.top=r.top+'px'}
 lootIcon(icon,coinArt(bp));document.body.append(icon);
 icon.animate?.([{transform:'translate(-50%,-50%)'},{transform:'translate(-50%,-135%)',offset:.35},{transform:'translate(-50%,-80%)',offset:.75},{transform:'translate(-50%,-120%)',opacity:0}],{duration:1050});
 setTimeout(()=>icon.remove(),1050)
}
