// Positions are foot anchors in local CSS pixels. Map coordinates follow center/cover.
function arenaFloor(u,v,back,corner=32){
 const edge=Math.abs(u-800)/752;
 return edge<=1&&v>=back+54*edge**6&&v<=866-corner*edge**6
}
function villageTerrain(w,h,size,blocks,bounds=null,combat=false){
 const scale=Math.max(w/1672,h/941),r=size*.32;
 // Top edge of the clearing, including tree roots, rocks and pond.
 const edge=[[0,.62],[.13,.53],[.23,.44],[.24,.36],[.26,.32],[.36,.285],[.49,.27],[.62,.225],[.66,.33],[.76,.34],[.8,.325],[.94,.345],[1,.39]];
 function free(x,y){
  if(bounds)return bounds(x,y);
  if(x<r||x>w-r||y<size*.88||y>h-7)return false;
  const v=.5+(y-h/2-r*.35)/(941*scale);
  for(const dx of [-r,0,r]){
   const u=.5+(x+dx-w/2)/(1672*scale);
   if(combat){
    if(!arenaFloor(x,y,0,42))return false
   }else if(u<.07||u>.93||v>.92||v>.83&&(u<.18||u>.74)||v>.69&&u>.87)return false;
   for(let i=1;i<edge.length;i++){
    if(u>edge[i][0])continue;
    const [a,b]=edge[i-1],[c,d]=edge[i];
    if(v<b+(u-a)*(d-b)/(c-a))return false;
    break;
   }
  }
  return !blocks.some(([l,t,right,b])=>x>l-r&&x<right+r&&y>t&&y<b);
 }
 function clear(x,y,a,b){
  const steps=Math.ceil(Math.hypot(a-x,b-y)/4);
  for(let i=1;i<=steps;i++)if(!free(x+(a-x)*i/steps,y+(b-y)*i/steps))return false;
  return true;
 }
 const step=Math.max(7,Math.round(w/120)),cols=Math.ceil(w/step),rows=Math.ceil(h/step);
 const cells=new Uint8Array(cols*rows),point=i=>[i%cols*step,Math.floor(i/cols)*step];
 for(let i=0;i<cells.length;i++)cells[i]=+free(...point(i));
 // Static terrain. Reuse verified grid edges between pursuers.
 const adjacent=[],prev=new Int32Array(cells.length);
 function neighbors(i,u,v){
  if(adjacent[i])return adjacent[i];
  const links=[];
  for(const j of [i-1,i+1,i-cols,i+cols]){
   if(cells[j]&&clear(u,v,...point(j)))links.push(j)
  }
  return adjacent[i]=links
 }
 function nearest(x,y){
  const cx=Math.round(x/step),cy=Math.round(y/step);
  if(cx>=0&&cx<cols&&cells[cy*cols+cx])return cy*cols+cx;
  let best=-1,dist=Infinity;
  for(let i=0;i<cells.length;i++)if(cells[i]){
   const [a,b]=point(i),d=(a-x)**2+(b-y)**2;
   if(d<dist){dist=d;best=i}
  }
  return best;
 }
 // Flood only reachable grass, then remove intermediate corners with direct sight.
 function route(x,y,a,b){
  if(free(a,b)&&clear(x,y,a,b))return [[a,b]];
  const start=nearest(x,y),queue=[start];prev.fill(-1);
  if(start<0||!clear(x,y,...point(start)))return [];
  prev[start]=start;
  let best=start,dist=Infinity;
  for(const i of queue){
   const [u,v]=point(i),d=(u-a)**2+(v-b)**2;
   if(d<dist){dist=d;best=i}
   if(d<step*step/2)break;
   for(const j of neighbors(i,u,v))if(prev[j]===-1){
    prev[j]=i;queue.push(j)
   }
  }
  const path=[];
  for(let i=best;;i=prev[i]){path.push(point(i));if(i===start)break}
  const result=[];
  for(let k=path.length-1;k>=0;){
   let next=0;while(next<k&&!clear(x,y,...path[next]))next++;
   [x,y]=path[next];result.push([x,y]);k=next-1
  }
  return result;
 }
 return {free,clear,route,spawn(x,y){const i=nearest(x,y);return i<0?null:point(i)}};
}
function mountVillage(world,images,active,party,fallback=false){
 const enabled=active;
 if(!fallback){
  DumiTown.mount(world,images,party);
  return mountStreet(world,images,active,party)
 }
 active=()=>enabled()&&!document.querySelector("#townMap[open]");
 const residents=villageResidents(world,party);
 const patrol=world.querySelector('#lobbyPatrol'),sprite=world.querySelector('#lobbySprite');
 const taps=new Set(),keys=new Map(),controller=new AbortController(),opts={signal:controller.signal};
 const directions={arrowleft:[-1,0],a:[-1,0],arrowright:[1,0],d:[1,0],arrowup:[0,-1],w:[0,-1],arrowdown:[0,1],s:[0,1]};
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 let wearAngle=5,jumpAt=-Infinity,landing=false,lastReward=-Infinity;
 function jump(){
  const now=performance.now();
  if(now-jumpAt<500||patrol.hidden||!active()||document.hidden)return false;
  landing=true;if(auto){auto=false;path=[]}jumpAt=now;window.DumiAudio?.play('jump');return true
 }
 world.addEventListener('villagejump',jump,opts);
 let x,y,w,h,terrain,path=[],last=performance.now(),auto=!reduced,wait=last+1800,dirty=true;
 const observer=new ResizeObserver(()=>dirty=true);
 const objects=[...world.querySelectorAll('.lobby-house,.lobby-destinations,.lobby-footer,.lobby-location,.lobby-profile,.lobby-crystal-slot button')];
 for(const el of [world,...objects])observer.observe(el);
 function layout(){
  const box=world.getBoundingClientRect(),nx=x/w||.5,ny=y/h||.72;
  w=world.clientWidth;h=world.clientHeight;
  if(!w||!h)return;
  const sx=w/box.width,sy=h/box.height,size=Math.min(110,Math.max(38,Math.min(Math.max(54,w*.081),h*.148)),w<560?54:110);
  patrol.style.setProperty('--pet',size*DumiRules.actorScale+'px');
  const blocks=objects.map(el=>{
   const rect=el.getBoundingClientRect(),house=el.matches('.lobby-house');
   const l=(rect.left-box.left)*sx,t=(rect.top-box.top)*sy;
   return [l,t+(house?rect.height*sy*.18:0)-6,l+rect.width*sx,t+rect.height*sy+(house?size*.72:size*.87+18)]
  });
  terrain=villageTerrain(w,h,size,blocks);
  const start=terrain.spawn(w*nx,h*ny);
  patrol.hidden=!start;
  if(start){[x,y]=start;residents.layout(w,h,size,terrain,x,y,reduced)}
  path=[];dirty=false;
 }
 function stop(){landing=false;taps.clear();keys.clear();path=[]}
 function press(id,d){auto=false;path=[];keys.set(id,d);taps.add(id)}
 function release(id){
  const d=keys.get(id);keys.delete(id);
  if(taps.delete(id)&&terrain&&d&&!keys.size&&active())path=terrain.route(x,y,x+d[0]*16,y+d[1]*16)
 }
 document.addEventListener('keydown',e=>{
  const d=directions[e.key.toLowerCase()]||directions[e.code?.replace('Key','').toLowerCase()];
  if(!active()||!d||e.ctrlKey||e.altKey||e.metaKey||e.target.closest?.('input,textarea,select,[contenteditable=true]'))return;
  e.preventDefault();if(!e.repeat)press(e.code||e.key,d)
 },opts);
 document.addEventListener('keyup',e=>release(e.code||e.key),opts);
 window.addEventListener('blur',stop,opts);
 document.addEventListener('visibilitychange',stop,opts);
 // A tap and a landing share the same reward gate.
 function pet(){
  if(!world.isConnected||!terrain||document.querySelector('dialog[open]:not(#dialog)')||!jump())return;
  landing=false;
  rewardAt(x,y-patrol.offsetHeight-(reduced?46:Math.min(82,h*.17)+28))
 }
 function rewardAt(px,py,impact){
  const now=performance.now();
  if(now-lastReward<500||!world.isConnected||!active()||document.hidden||document.querySelector('dialog[open]:not(#dialog)'))return;
  const amount=party.petReward();
  if(!amount)return;
  lastReward=now;
  if(impact){
   impact();
   window.DumiAudio?.play('hit')
  }
  const reward=document.createElement('span');
  reward.className='village-reward'+(amount===10?' lucky':'');
  reward.textContent=(amount===10?'✦ ':'')+'+'+amount+' BP';
  reward.style.left=clampReward(px,w)+'px';
  reward.style.top=Math.max(105,py)+'px';
  world.append(reward);
  if(amount===10)window.DumiAudio?.play('pickup');
  setTimeout(()=>reward.remove(),1100)
 }
 function clampReward(px,width){return Math.max(60,Math.min(width-60,px))}
 sprite.addEventListener('keydown',e=>{
  if(e.key==='Enter'){e.preventDefault();e.stopPropagation();if(!e.repeat)pet()}
 },opts);
 sprite.addEventListener('click',e=>{if(e.detail===0)pet()},opts);
 world.onpointerdown=e=>{
  if(!terrain||e.target.closest('button,.lobby-footer')||e.button!==0)return;
  const walker=e.target.closest('.resident.walker');
  if(walker){
   e.preventDefault();
   const hit=e.isPrimary&&residents.headAt(0,0,walker);
   if(hit)rewardAt(hit.x,hit.y,hit.impact);
   return
  }
  if(e.target===sprite){
   e.preventDefault();
   if(e.isPrimary)pet();
   return
  }
  const box=world.getBoundingClientRect();
  auto=false;path=terrain.route(x,y,(e.clientX-box.left)*w/box.width,(e.clientY-box.top)*h/box.height)
 };
 function frame(now){
  if(!world.isConnected){observer.disconnect();controller.abort();return}
  requestAnimationFrame(frame);
  const dt=Math.min(.05,(now-last)/1000);last=now;
  const resized=dirty;if(dirty)layout();
  if(!active()||!terrain||patrol.hidden||document.hidden){stop();patrol.classList.remove('walking');return}
  const phase=Math.min(1,(now-jumpAt)/500),rise=4*phase*(1-phase);
  if(rise||patrol.style.translate){
   const lift=rise*Math.min(reduced?12:82,h*.17,Math.max(0,y-patrol.offsetHeight));
   patrol.style.translate=rise?'0 '+(-lift)+'px':'';
   const shadow=patrol.querySelector('i');
   shadow.style.translate=rise?'0 '+lift+'px':'';
   shadow.style.scale=rise?String(1-.36*rise):'';
   shadow.style.opacity=rise?String(1-.55*rise):''
  }
  residents.tick(dt,x,y);
  if(landing&&phase>=.72){
   const hit=residents.headAt(x,y);
   if(hit||phase===1)landing=false;
   if(hit&&now-jumpAt<600)rewardAt(hit.x,hit.y,hit.impact)
  }
  if(auto&&!path.length&&now>wait){path=terrain.route(x,y,w*(x>w*.5?.31:.69),h*.72);wait=now+2400}
  if(!resized&&!keys.size&&!path.length){party.wear?.(sprite,wearAngle);patrol.classList.remove('walking');return}
  taps.clear();
  let dx=0,dy=0;
  for(const [a,b] of keys.values()){dx+=a;dy+=b}
  if(path.length){dx=path[0][0]-x;dy=path[0][1]-y}
  const len=Math.hypot(dx,dy),step=Math.min(310,Math.max(125,w*.195))*dt*(auto?.52:1);
  const amount=len?Math.min(step,path.length?len:Infinity)/len:0;
  const px=x,py=y;
  if(len){
   if(terrain.clear(x,y,x+dx*amount,y+dy*amount)){x+=dx*amount;y+=dy*amount}
   else if(path.length)path=[];
   else{
    if(terrain.clear(x,y,x+dx*amount,y))x+=dx*amount;
    if(terrain.clear(x,y,x,y+dy*amount))y+=dy*amount
   }
  }
  if(path.length&&len<=step){path.shift();if(!path.length)wait=now+1900}
  const moving=x!==px||y!==py;
  if(moving){
   const a=x-px,b=y-py,side=Math.abs(b)<Math.abs(a)*.42,straight=Math.abs(a)<Math.abs(b)*.42;
   const angle=side?(a<0?2:5):straight?(b<0?4:0):b<0?3:1;
   wearAngle=angle;if(sprite.getAttribute('src')!==images[angle])sprite.src=images[angle];
   sprite.style.scale=!side&&!straight&&a>0?'-1 1':'1 1'
  }
  patrol.classList.toggle('walking',moving);
  patrol.style.transform='translate3d('+x+'px,'+y+'px,0) translate(-50%,-100%)';
  sprite.style.setProperty("width",(.83+.21*y/h)*100+"%","important");
  party.wear?.(sprite,wearAngle);
 }
 requestAnimationFrame(frame)
}

// Side-view main village. All destinations delegate to the existing account-aware buttons.

// Draw the selected permanent job from the existing 1120x560 lineup.
const streetForms=new Map();
function streetPortrait(form){
 if(streetForms.has(form))return streetForms.get(form);
 const task=new Promise((resolve,reject)=>{
  const sheet=new Image();
  sheet.onerror=reject;
  sheet.onload=()=>{
   try{
    const [x,y,w,h]=[[26,286,168,160],[210,216,222,230],[452,152,268,294],[726,60,378,386]][form];
    const canvas=document.createElement('canvas');
    canvas.width=w;canvas.height=h;
    const ctx=canvas.getContext('2d');
    ctx.drawImage(sheet,x,y,w,h,0,0,w,h);
    const frame=ctx.getImageData(0,0,w,h),p=frame.data;
    for(let i=0;i<p.length;i+=4){
     const blue=p[i+2],green=p[i+1];
     if(blue>green+8&&blue>p[i]+24)p[i+3]=Math.max(0,Math.min(255,(108-blue)*8));
    }
    ctx.putImageData(frame,0,0);
    resolve(canvas.toDataURL())
   }catch(err){reject(err)}
  };
  sheet.src='assets/dumi-jobs.webp'
 });
 streetForms.set(form,task);
 return task
}
let streetPosition=.5;
function mountStreet(world,images,active,party){
 const host=document.createElement('div');
 host.style.cssText='display:block!important;position:absolute!important;inset:0!important;z-index:100!important;width:100%!important;height:100%!important;pointer-events:auto!important;overflow:hidden!important';
 const root=host.attachShadow({mode:'open'});
 const doors=[[.106,'거래소','openMarket'],[.284,'듀미 강화','enhanceOpen'],[.5,'던전 탐험','chooseStage'],[.709,'보스 도감','hubBoss'],[.905,'선물함','lobbyGift']];
 const hero=DumiRecords.journey(records);
 const quick=[['dialogRecords','모험 기록실'],['squadOpen','전투 편성'],['hubLife','미션'],['freeField','자유 필드'],['hubAll','전체 메뉴']];
 root.innerHTML=`<style>
 :host{font:700 15px Pretendard,system-ui,sans-serif;color:#fff6d4;letter-spacing:-.03em;touch-action:none;user-select:none}
 *{box-sizing:border-box}button{cursor:pointer;font:inherit;color:inherit;letter-spacing:inherit;border:1px solid #e3c37c;border-radius:10px;background:linear-gradient(#1b5346f7,#082f29f7);box-shadow:inset 0 0 0 2px #ffffff14,0 3px 8px #162a2855;padding:10px 16px;min-height:42px;white-space:nowrap}
 button:hover,button:focus-visible,.near{color:#fff4bf;background:linear-gradient(#0e995f,#07583c);outline:2px solid #ffe39c;outline-offset:1px}
 .view,.scene,.sky,.shade{position:absolute;inset:0;overflow:hidden}
 .view{background:#234f34}.scene{inset:auto;top:0;left:0;will-change:transform}
 .sky{width:100%;height:100%;pointer-events:none}
 .shade{pointer-events:none;background:linear-gradient(#04261e4a,transparent 17%,transparent 81%,#04281ed9)}
 .door{position:absolute;top:49%;transform:translate(-50%,-100%);border-radius:24px;font-size:clamp(13px,1.2vw,18px)}
 .door:after{content:'';position:absolute;left:50%;top:100%;margin-left:-7px;border:7px solid transparent;border-top-color:#f6da8a}
 .door.near{top:46%}.door.near:before{content:'✦ ';color:#ffdb74}
 .actor,.shadow{position:absolute;top:80%;left:0;transform:translate(-50%,-100%);padding:0;background:none!important;border:0;outline:none!important;box-shadow:none;aspect-ratio:1}
 .actor img{position:absolute;inset:0;width:100%;height:100%;object-fit:contain;pointer-events:none}
 .shadow{background:#36231354!important;filter:blur(3px);height:1.8%;border-radius:50%}
 .actor output{position:absolute;top:-20%;left:50%;transform:translateX(-50%);text-shadow:0 2px 3px #14201c;font-size:20px}
 header,footer,.move{position:absolute;display:flex;gap:7px;align-items:center}
 header{inset:15px 16px auto;justify-content:space-between}header div{display:flex;gap:6px}
 footer{bottom:14px;left:50%;transform:translateX(-50%);padding:5px;background:#07352bc9;border:1px solid #c8ab68;border-radius:14px}
 footer button{background:transparent;border:none;box-shadow:none;padding:8px 13px}
 .move{bottom:14px;left:16px}.move button{padding:6px;min-width:44px;font-size:18px}
 .enter{position:absolute;right:16px;bottom:14px;background:linear-gradient(#14a76b,#006743);border:2px solid #fdda82;min-width:136px}
 .light{position:absolute;left:50%;top:57%;width:7%;height:19%;transform:translate(-50%,-50%);background:radial-gradient(#ccfff6a8,transparent 70%);animation:shine 2.5s ease-in-out infinite alternate;pointer-events:none}
 .seed{position:absolute;pointer-events:none;animation:drift 6s infinite alternate ease-in-out;color:#fffac6;text-shadow:0 0 6px gold}
 @keyframes drift{to{translate:42px -55px;opacity:.1}}@keyframes shine{to{opacity:.2}}
 @media(max-width:1040px){footer button:nth-child(4),footer button:nth-child(5){display:none}}
 @media(max-width:930px),(max-height:450px){:host{font-size:13px}header{inset:7px 8px auto}button{padding:6px 10px;min-height:38px}footer{left:auto;right:8px;top:54px;bottom:auto;transform:none;padding:0}footer button:not(:last-child){display:none}.move,.enter{bottom:7px}.move{left:8px}.enter{right:8px;min-width:112px}.door{top:47%}}
 @media(prefers-reduced-motion:reduce){*{animation:none!important}}
  
 .hero{display:grid;grid-template-columns:40px auto;text-align:left;padding:5px 10px;column-gap:7px;align-items:center}
 .hero img{width:40px;height:40px;object-fit:contain;grid-row:span 2}
 .hero small{color:#ffe099;font-size:12px}
 header{align-items:flex-start}
 .move{left:max(14px,env(safe-area-inset-left));bottom:12px}
 .move button,.jump{width:54px;height:54px;border-radius:50%;padding:0}
 .jump{position:absolute;right:166px;bottom:14px}
 .enter{height:56px}
 .stick{cursor:grab}.stick:active{cursor:grabbing}
 @media all{
 .move button{display:none}
 .stick{display:grid;place-items:center;width:clamp(88px,21vh,126px);aspect-ratio:1;border-radius:50%;background:#092b2c99;border:2px solid #ffe4a8bf;touch-action:none;position:relative;color:#fff2cb;font-size:20px}
 .stick span{text-align:center;white-space:nowrap;position:absolute;inset:0;display:grid;place-items:center}
 .stick i{width:44%;aspect-ratio:1;border:2px solid #ffe6ae;border-radius:50%;background:radial-gradient(circle at 40% 28%,#86deba,#16725e 60%,#0e403c);box-shadow:0 4px 9px #09282080}
 .jump{right:130px;bottom:12px}.enter{right:10px;bottom:12px;min-width:110px;padding:6px}
 }
 @media(max-width:1040px){footer button:last-child{display:block}footer button:nth-child(3){display:none}}
 @media(max-width:790px),(max-height:450px){footer{top:64px}header button{padding:6px 8px}.hero{padding:4px 7px;grid-template-columns:32px auto}.hero img{width:32px;height:32px}}
 @media(max-width:600px){header div{flex-direction:column}footer{top:141px}header div button{min-width:82px}.move{left:9px}.hero{font-size:12px}}
 @media(max-width:375px){.hero img{display:none}.hero{grid-template-columns:auto}.jump{right:116px;width:46px;height:46px}.enter{min-width:100px;height:48px}}
 </style>
 <div class="view"><div class="scene"><img class="sky" alt=""><div class="light"></div>
 ${doors.map(([x,label,id])=>'<button class="door" style="left:'+100*x+'%" data-open="'+id+'">'+label+'</button>').join('')}
 <div class="shadow"></div><button class="actor" aria-label="듀미 쓰다듬기"><output></output><img alt="듀미"></button></div>
 <div class="shade"></div>
 <header><button class="hero" data-open="dialogCollection"><img src="${images[1]}" alt=""><b>${hero.name} · Lv.${hero.level}</b><small>전직 안내${hero.form<3?' · Lv.'+[20,40,60][hero.form]:' · 완료'}</small></button><div><button data-open="townOpen">마을 지도</button><button data-open="chooseStage">던전 선택</button><button data-open="start">모험 시작</button></div></header>
 <footer>${quick.map(([id,label])=>'<button data-open="'+id+'">'+label+'</button>').join('')}</footer>
 <div class="move"><button data-dir="-1" aria-label="왼쪽 이동">◀</button><button data-dir="1" aria-label="오른쪽 이동">▶</button><div class="stick" aria-label="좌우 이동, 위로 점프" role="group"><span>⌃<br>‹　　 ›<br>　</span><i></i></div></div><button class="jump">점프</button>
 <button class="enter">던전 탐험</button></div>`;
 const q=s=>root.querySelector(s),scene=q('.scene'),actor=q('.actor'),sprite=q('.actor img'),shade=q('.shadow'),signs=root.querySelectorAll('.door'),enter=q('.enter');
 let jobArt=false;
 sprite.src=images[1];
 streetPortrait(hero.form).then(url=>{
  jobArt=true;
  sprite.src=q('.hero img').src=url;
  sprite.alt=hero.name;
  actor.setAttribute('aria-label',hero.name+' 쓰다듬기')
 }).catch(()=>streetForms.delete(hero.form));
 const bg=q('.sky');
 bg.onload=()=>{
  if(!world.isConnected)return;
  for(const el of world.children)el.style.setProperty('display','none','important');
  world.setAttribute('aria-label','듀미 마을 · 좌우 이동 · 스페이스 점프 · 위 방향키로 입장');
  world.append(host);
  function fitStreet(){
   const bounds=world.getBoundingClientRect();
   const left=Math.max(0,-bounds.left),right=Math.max(0,bounds.right-document.documentElement.clientWidth);
   host.style.setProperty('left',left+'px','important');
   host.style.setProperty('width','calc(100% - '+(left+right)+'px)','important')
  }
  fitStreet();
  const ctrl=new AbortController(),opt={signal:ctrl.signal},held=new Set();
  window.addEventListener('resize',fitStreet,opt);
  requestAnimationFrame(fitStreet);
  let x=streetPosition,goal=null,dir=0,y=0,vy=0,jumps=0,cam=null,last=performance.now(),face=1,nearest=2,petAt=-Infinity;
  const can=()=>active()&&!document.querySelector('dialog[open]:not(#dialog)');
  const clamp=(v,l,h)=>Math.max(l,Math.min(h,v));
  const stick=q('.stick'),thumb=q('.stick i');
  let pointer=null,up=false;
  function release(){pointer=null;up=false;dir=0;thumb.style.translate=''}
  const stop=()=>{held.clear();release();goal=null};
  function steer(e){
   if(pointer!==e.pointerId)return;
   const r=stick.getBoundingClientRect(),dx=(e.clientX-r.left)/r.width*2-1,dy=(e.clientY-r.top)/r.height*2-1;
   const scale=r.width*.29/Math.max(1,Math.hypot(dx,dy));
   thumb.style.translate=dx*scale+'px '+dy*scale+'px';
   dir=Math.abs(dx)<.22?0:Math.sign(dx)*Math.min(1,(Math.abs(dx)-.22)/.78);
   if(dy<-.55&&!up){jump();up=true}
   if(dy>-.25)up=false
  }
  stick.onpointerdown=e=>{if(e.button!==0||!can()||pointer!==null)return;pointer=e.pointerId;goal=null;stick.setPointerCapture(pointer);steer(e)};
  stick.onpointermove=steer;
  stick.onpointerup=stick.onpointercancel=stick.onlostpointercapture=e=>{if(pointer===e.pointerId)release()};
  function open(id){if(can()){stop();document.getElementById(id)?.click()}}
  function interact(){if(nearest>=0)open(doors[nearest][2]);else open('hubAll')}
  function jump(){if(can()&&jumps<2){vy=.99;jumps++;window.DumiAudio?.play('jump')}}
  world.addEventListener('villagejump',jump,opt);
  q('.jump').onclick=jump;enter.onclick=interact;
  root.querySelectorAll('[data-open]').forEach(b=>b.onclick=()=>open(b.dataset.open));
  root.querySelectorAll('[data-dir]').forEach(b=>{
   b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);dir=+b.dataset.dir;goal=null};
   b.onlostpointercapture=()=>dir=0
  });
  scene.onpointerdown=e=>{if(!e.target.closest('button'))goal=clamp((e.clientX-scene.getBoundingClientRect().left)/scene.getBoundingClientRect().width,.04,.96)};
  actor.onclick=()=>{let now=performance.now();if(!can()||now-petAt<500)return;petAt=now;let n=party.petReward();if(n){q('output').textContent='+'+n+' BP';jump();setTimeout(()=>q('output').textContent='',460)}};
  window.addEventListener('keydown',e=>{
   if(!can()||e.metaKey||e.ctrlKey||e.altKey||/INPUT|TEXTAREA|SELECT/.test(e.target.tagName))return;
   if(['ArrowLeft','ArrowRight','KeyA','KeyD'].includes(e.code)){held.add(e.code);goal=null;e.preventDefault()}
   if(['ArrowUp','KeyW','KeyE'].includes(e.code)&&!e.repeat){e.preventDefault();interact()}
  },opt);
  window.addEventListener('keyup',e=>held.delete(e.code),opt);window.addEventListener('blur',stop,opt);
  for(let i=0;i<25;i++){let dot=document.createElement('span');dot.className='seed';dot.textContent='✦';dot.style.cssText='left:'+((i*47)%99)+'%;top:'+(30+i*17%46)+'%;animation-delay:-'+i*.71+'s;font-size:'+(7+i%6)+'px';scene.append(dot)}
  function frame(now){
   if(!host.isConnected){ctrl.abort();return}
   const dt=Math.min(.05,(now-last)/1000);last=now;
   const w=host.clientWidth,h=host.clientHeight,H=Math.max(h,w/2.55),W=H*3,top=(h-H)*.79;
   if(!can())stop();
   const d=dir||Number(held.has('ArrowRight')||held.has('KeyD'))-Number(held.has('ArrowLeft')||held.has('KeyA'));
   const prev=x,speed=dt*.176;
   if(d)x+=d*speed;else if(goal!==null){x+=clamp(goal-x,-speed,speed);if(Math.abs(goal-x)<.001)goal=null}
   x=streetPosition=clamp(x,.04,.96);
   vy-=dt*3.3;y=Math.max(0,y+vy*dt);if(!y){vy=0;jumps=0}
   const move=x!==prev,a=move?(x<prev?2:5):face;
   if(a!==face){if(!jobArt)sprite.src=images[a];face=a}
   if(jobArt)sprite.style.scale=a===5?'-1 1':'1 1'
   const aim=clamp(x*W-w/2,0,W-w);cam=cam===null?aim:clamp(cam+(aim-cam)*(1-Math.exp(-dt*10)),0,W-w);
   signs.forEach(b=>b.style.top=Math.max(99-top,H*.45)+'px');
   scene.style.width=W+'px';scene.style.height=H+'px';scene.style.transform='translate3d('+(-cam)+'px,'+top+'px,0)';
   const size=clamp(h*(.14+.015*hero.form),54,150+hero.form*10);
   actor.style.width=size+'px';actor.style.left=shade.style.left=x*100+'%';shade.style.width=size*.68+'px';
   actor.style.top=(80-y*100)+'%';actor.style.marginTop=move&&!y?-Math.abs(Math.sin(now*.014))*size*.065+'px':'0';
   party.wear?.(sprite,jobArt?1:a);
   nearest=doors.findIndex(([u])=>Math.abs(u-x)<.071);
   signs.forEach((b,i)=>b.classList.toggle('near',i===nearest));
   const label=nearest<0?'전체 메뉴':doors[nearest][1]+' ↑';
   if(enter.textContent!==label)enter.textContent=label;
   requestAnimationFrame(frame)
  }
  frame(last)
 };
 bg.onerror=()=>mountVillage(world,images,active,party,true);
 bg.src='assets/village/street.webp';
}
