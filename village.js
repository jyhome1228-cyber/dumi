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
 const emblems=[
 'M6 9V6Q12 0 18 6V9 M4 9L20 9 22 19 19 22H5L2 19Z M12 12L15 15 12 18 9 15Z',
 'M12 21V12 M12 15Q3 16 2 6Q11 5 12 15 M12 12Q12 3 22 3Q22 13 12 12 M6 21H18',
 'M3 20V13H7V20Z M10 20V8H14V20Z M17 20V3H21V20Z',
 'M12 2L15 9 22 12 15 15 12 22 9 15 2 12 9 9Z M4 3V7 M2 5H6 M20 17V21 M18 19H22',
 'M2 6L7 11 12 3 17 11 22 6 19 17H5Z M6 21H18 M12 11V13',
 'M12 7Q7 3 2 5V20Q7 18 12 22Q17 18 22 20V5Q17 3 12 7V22 M5 10L9 11 M5 14L9 15 M15 11L19 10 M15 15L19 14'
 ];
 function emblem(i){return '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+emblems[i]+'"/></svg>'}
 const quick=[['bag','아이템'],['jobs','전직'],['stats','스탯'],['draw','소환'],['bosses','보스 도감'],['album','몬스터 도감']];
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
 footer{left:50%;right:auto;top:auto;bottom:max(12px,env(safe-area-inset-bottom));transform:translateX(-50%);display:grid;grid-template-columns:repeat(6,auto);gap:2px;padding:4px}
 footer button:nth-child(n){display:block;white-space:nowrap;min-height:42px;padding:6px clamp(8px,1.1vw,18px)}
 footer button:hover{background:#246750}
 @media(max-width:800px){footer{left:auto;right:9px;transform:none}footer button:nth-child(n){padding:4px 7px}}
 @media(max-width:620px){ .stick{width:82px}.move{left:6px}footer{grid-template-columns:repeat(3,1fr);width:calc(100% - 102px)}footer button:nth-child(n){font-size:12px;padding:2px;min-height:39px}}
 @media(max-width:370px){footer{width:calc(100% - 102px)}footer button:nth-child(n){font-size:11px}}
 .ledge{position:absolute;aspect-ratio:2.55;transform:translate(-50%,-40%);background:url(assets/village/ledge.webp) center/100% 100% no-repeat;pointer-events:none;filter:drop-shadow(0 4px 3px #10291965)}
 .actor{z-index:2}.door{z-index:1}.shadow{z-index:1}.light{top:60%}
 .fieldJump{position:absolute;right:16px;bottom:16px;border-radius:50%;width:64px;height:64px;padding:0}
 @media(max-width:900px){.fieldJump{bottom:74px;right:10px;width:50px;height:50px}}
 @media(max-width:620px){.fieldJump{bottom:108px}}
 footer{isolation:isolate;border:2px solid #ebc778;border-radius:16px;padding:5px;gap:3px;background:linear-gradient(#235448,#092a27);box-shadow:0 0 0 2px #342516,inset 0 0 0 2px #775329,0 6px 16px #03171699}
 footer:before,footer:after{content:"";position:absolute;top:50%;width:10px;height:10px;transform:translateY(-50%) rotate(45deg);border:2px solid #ffdf8a;background:linear-gradient(120deg,#b7ffe1,#18b58b 50%,#055049);box-shadow:0 0 0 2px #694324;pointer-events:none}
 footer:before{left:-7px}footer:after{right:-7px}
 footer button:nth-child(n){display:flex;align-items:center;justify-content:center;flex-direction:column;gap:4px;font-size:13px;line-height:1.2;min-width:0;width:clamp(78px,6.4vw,98px);min-height:61px;padding:5px 3px;border-radius:10px;background:linear-gradient(#34705a77,#123c3477);box-shadow:inset 0 1px #c8ffda35,0 2px #031f1b}
 footer button svg{width:24px;height:24px;fill:#48dba62e;stroke:#ffe398;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round;filter:drop-shadow(0 2px 1px #052420);pointer-events:none}
 footer button:is(:hover,:focus-visible,:active){background:linear-gradient(#398963,#12604c);box-shadow:inset 0 0 0 1px #ffe1a0;outline:none}
 footer button:hover svg{stroke:#b2ffe0;transform:translateY(-1px)}
 @media(max-width:900px){footer{right:14px;left:auto;transform:none;width:min(480px,calc(100% - 168px));grid-template-columns:repeat(6,1fr)}footer button:nth-child(n){width:auto;font-size:12px;min-height:48px}footer button svg{width:19px;height:19px}.fieldJump{bottom:84px}}
 @media(max-width:620px){footer{width:calc(100% - 112px);grid-template-columns:repeat(3,1fr);bottom:8px}footer button:nth-child(n){font-size:11px;min-height:44px;padding:2px;gap:2px}.fieldJump{bottom:121px}}
 @media(max-height:470px) and (min-width:621px){footer button:nth-child(n){min-height:40px;padding:2px;gap:2px;font-size:11px}footer button svg{width:17px;height:17px}}
 </style>
 <div class="view"><button class="fieldJump" style="z-index:4">점프</button><div class="scene"><img class="sky" alt=""><div class="light"></div>
 ${doors.map(([x,label,id])=>'<button class="door" style="left:'+100*x+'%" data-open="'+id+'">'+label+'</button>').join('')}
 <div class="shadow"></div><button class="actor" aria-label="듀미 쓰다듬기"><output></output><img alt="듀미"></button></div>
 <div class="shade"></div>
 <header><button class="hero" data-open="dialogCollection"><img src="${images[1]}" alt=""><b>${hero.name} · Lv.${hero.level}</b><small>전직 안내${hero.form<3?' · Lv.'+[20,40,60][hero.form]:' · 완료'}</small></button><div><button data-open="townOpen">마을 지도</button><button data-open="chooseStage">던전 선택</button><button data-open="start">모험 시작</button></div></header>
 <footer>${quick.map(([id,label],i)=>'<button data-open="'+id+'">'+emblem(i)+label+'</button>').join('')}</footer>
 <div class="move"><button data-dir="-1" aria-label="왼쪽 이동">◀</button><button data-dir="1" aria-label="오른쪽 이동">▶</button><div class="stick" aria-label="좌우 이동, 위로 점프, 아래로 내려가기" role="group"><span>⌃<br>‹　　 ›<br>⌄</span><i></i></div></div>
 </div>`;
 const q=s=>root.querySelector(s),scene=q('.scene'),actor=q('.actor'),sprite=q('.actor img'),shade=q('.shadow'),signs=root.querySelectorAll('.door');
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
  world.setAttribute('aria-label','듀미 마을 · 좌우 이동 · 스페이스 점프 · 아래 방향키로 하강 · 위 방향키로 입장');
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
  const tiers=[[.5,.46,.106]];
  for(const side of [-1,1]){
   for(const [offset,z,width] of [[.078,.115,.078],[.151,.23,.067],[.222,.345,.083],[.136,.46,.09],[.326,.345,.086],[.4,.23,.075],[.457,.115,.06]]){
    tiers.push([.5+side*offset,z,width])
   }
  }
  const shelves=tiers.map(([cx,z,width],i)=>{
   const el=document.createElement('div');
   el.className='ledge';
   el.style.cssText='width:'+width*100+'%;top:'+(78-z*100)+'%;left:'+cx*100+'%';
   scene.insertBefore(el,shade);
   return {cx,z,width,el,drift:i===0?.047:0,pos:cx}
  });
  let floor=null,clock=0,down=false;
  function descend(){
   if(!floor||!can())return;
   y=floor.z-.009;vy=-.28;floor=null;jumps=1
  }
  function stepField(dt){
   clock+=dt;
   for(const p of shelves){
    if(!p.drift)continue;
    const next=p.cx+p.drift*Math.sin(clock*1.45);
    if(floor===p)x+=next-p.pos;
    p.pos=next;p.el.style.left=next*100+'%'
   }
   const old=y;
   y+=vy*dt-1.65*dt*dt;vy-=3.3*dt;
   floor=null;
   if(vy<=0){
    for(const p of shelves){
     if(old>=p.z&&y<=p.z&&Math.abs(x-p.pos)<=p.width/2+.005){
      floor=p;y=p.z
     }
    }
    if(floor||y<=0){y=floor?floor.z:0;vy=0;jumps=0}
    else if(!jumps)jumps=1
   }
   if(y>.61){y=.61;vy=Math.min(0,vy)}
  }
  let x=streetPosition,goal=null,dir=0,y=0,vy=0,jumps=0,cam=null,last=performance.now(),face=1,nearest=2,petAt=-Infinity;
  const can=()=>active()&&!document.querySelector('dialog[open]:not(#dialog)');
  const clamp=(v,l,h)=>Math.max(l,Math.min(h,v));
  const stick=q('.stick'),thumb=q('.stick i');
  let pointer=null,up=false;
  function release(){pointer=null;up=false;down=false;dir=0;thumb.style.translate=''}
  const stop=()=>{held.clear();release();goal=null};
  function steer(e){
   if(pointer!==e.pointerId)return;
   const r=stick.getBoundingClientRect(),dx=(e.clientX-r.left)/r.width*2-1,dy=(e.clientY-r.top)/r.height*2-1;
   const scale=r.width*.29/Math.max(1,Math.hypot(dx,dy));
   thumb.style.translate=dx*scale+'px '+dy*scale+'px';
   dir=Math.abs(dx)<.22?0:Math.sign(dx)*Math.min(1,(Math.abs(dx)-.22)/.78);
   if(dy<-.55&&!up){jump();up=true}
   if(dy>-.25)up=false; if(dy>.6&&!down){descend();down=true}if(dy<.3)down=false
  }
  stick.onpointerdown=e=>{if(e.button!==0||!can()||pointer!==null)return;pointer=e.pointerId;goal=null;stick.setPointerCapture(pointer);steer(e)};
  stick.onpointermove=steer;
  stick.onpointerup=stick.onpointercancel=stick.onlostpointercapture=e=>{if(pointer===e.pointerId)release()};
  function open(id){
   if(!can())return
   stop()
   if(id==='bag')return window.DumiBag.open()
   if(id==='jobs')return openRecords('collection')
   if(id==='bosses'||id==='stats')return openRecords(id)
   if(id==='draw'||id==='album')return forestAlbum.open(id==='draw')
   document.getElementById(id)?.click()
  }
  function interact(){if(nearest>=0)open(doors[nearest][2]);else open('chooseStage')}
  function jump(){if(can()&&jumps<2){floor=null;vy=1.01;jumps++;window.DumiAudio?.play('jump')}}
  world.addEventListener('villagejump',jump,opt);q('.fieldJump').onclick=jump;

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
   if(['ArrowDown','KeyS'].includes(e.code)&&!e.repeat){e.preventDefault();descend()}
   if(['ArrowUp','KeyW','KeyE'].includes(e.code)&&!e.repeat){e.preventDefault();interact()}
  },opt);
  window.addEventListener('keyup',e=>held.delete(e.code),opt);window.addEventListener('blur',stop,opt);
  for(let i=0;i<25;i++){let dot=document.createElement('span');dot.className='seed';dot.textContent='✦';dot.style.cssText='left:'+((i*47)%99)+'%;top:'+(30+i*17%46)+'%;animation-delay:-'+i*.71+'s;font-size:'+(7+i%6)+'px';scene.append(dot)}
  function frame(now){
   if(!host.isConnected){ctrl.abort();return}
   const dt=Math.min(.05,(now-last)/1000);last=now;
   const w=host.clientWidth,h=host.clientHeight,H=Math.max(h,w/2.32),W=H*3,top=(h-H)*Math.max(.12,.78-y*1.25);
   if(!can())stop();
   const d=dir||Number(held.has('ArrowRight')||held.has('KeyD'))-Number(held.has('ArrowLeft')||held.has('KeyA'));
   const prev=x,speed=dt*.176;
   if(d)x+=d*speed;else if(goal!==null){x+=clamp(goal-x,-speed,speed);if(Math.abs(goal-x)<.001)goal=null}
   x=streetPosition=clamp(x,.04,.96);
   if(can())stepField(dt);
   const move=x!==prev,a=move?(x<prev?2:5):face;
   if(a!==face){if(!jobArt)sprite.src=images[a];face=a}
   if(jobArt)sprite.style.scale=a===5?'-1 1':'1 1'
   const aim=clamp(x*W-w/2,0,W-w);cam=cam===null?aim:clamp(cam+(aim-cam)*(1-Math.exp(-dt*10)),0,W-w);
   signs.forEach(b=>b.style.top=Math.max(80-top,H*.545)+'px');
   scene.style.width=W+'px';scene.style.height=H+'px';scene.style.transform='translate3d('+(-cam)+'px,'+top+'px,0)';
   const size=clamp(h*(.14+.015*hero.form),54,150+hero.form*10);
   actor.style.width=size+'px';actor.style.left=shade.style.left=x*100+'%';shade.style.width=size*.68+'px';
   shade.style.top=(78-(floor?.z||0)*100)+'%';actor.style.top=(78-y*100)+'%';actor.style.marginTop=move&&!y?-Math.abs(Math.sin(now*.014))*size*.065+'px':'0';
   party.wear?.(sprite,jobArt?1:a);
   nearest=doors.findIndex(([u])=>Math.abs(u-x)<.071);
   signs.forEach((b,i)=>b.classList.toggle('near',i===nearest));

   requestAnimationFrame(frame)
  }
  frame(last)
 };
 bg.onerror=()=>mountVillage(world,images,active,party,true);
 bg.src='assets/village/canopy.webp';
}

window.addEventListener('DOMContentLoaded',()=>{
const forestAlbum=(()=>{
 const names=['초보자의 숲','성장의 숲','이슬의 숲','황금빛 숲','노을의 숲','달빛의 숲','서리의 설산','물빛 심해','불꽃의 협곡']
 const folders=['grove','orchard','ripple','ginkgo','ember','moon','frost','sea','lava']
 const entries=new Map(), routes={}
 const labels=['듀젤리 듀리프 듀코른','듀플리 듀비니 듀헤지','듀드롭 듀프리 듀셀린','듀루미엘 듀리안 듀브론','듀나비 듀냥 듀꼬북','듀셀리아 듀루네 듀크레센','서리날개 눈솔이 빙갑이','복실핀 루미앙 소라칸','듀플릿 듀드라 듀볼칸']
 Object.assign(labels,{11:'듀뱃 듀프로그 듀비틀',16:'듀파이어 듀플레임 듀타이거',17:'듀스톤 듀아머 듀라이노',18:'듀호크 듀울프 듀매머드',19:'듀엔젤 듀피콕 듀페가수스',20:'듀볼트 듀코브라 듀고릴라'})
 for(const stage of new Set([...Array.from({length:21},(_,i)=>i),...Object.keys(newMaps).map(Number)])){
  const zone=newMaps[stage], area=zone?.name||names[stage]||mapConfig(stage).name
  routes[stage]=[2,3,4].map(i=>{
   const m=zone?.mobs?.[i-2],base=zone?.base??stage
   const id=m?.src||(stage>=9&&stage<=20?'assets/mobs/'+stage+'-'+(i-1):folders[base]?'v2/'+folders[base]+'/'+i:'v2/wood/'+(i-1))
   if(!entries.has(id))entries.set(id,{id,name:m?.name||labels[base]?.split(' ')[i-2]||(stage===0?['새싹젤리','꼬물잎','도토리콩'][i-2]:area+' · 0'+(i-1)),areas:[]})
   const entry=entries.get(id);entry.areas.push(area);return entry
  })
 }
 const pool=[...entries.values()],tickets=['소환권','새잎 소환서','푸른 고래 소환서','검은 고래 소환서','해골 소환서','왕관 소환서']
 const balance=i=>Math.max(0,Math.floor(Number(i?records.forestItems?.[14+i]:records.whaleTickets)||0))
 const read=m=>({tries:0,pieces:0,owned:false,...records.mobAlbum?.[m.id]})
 const palette=['#72eda5','#ffab59','#83ccff','#f69aca','#bca5ff','#f7df76']
 for(const [index,m] of pool.entries()){
  m.hue=(index*137)%360
  m.color=palette[index%palette.length]
  m.art=m.id.replace('v2/orchard/','v2/orchardInk/').replace('v2/ripple/','v2/lotus/')+'.webp'
 }
 function source(stage,i){
  const m=routes[stage]?.[i-2]
  if(!m||state.mapStage!==stage||!['forest-run','running'].includes(mode))return null
  return {id:m.id,hue:m.hue,name:m.name}
 }
 function collect(scroll){
  const m=entries.get(scroll?.id)
  if(!m||!routes[state.mapStage]?.includes(m)||!['forest-run','running'].includes(mode))return '소환서 확인 실패'
  const a=read(m);a.tries=Number(a.tries)+1
  const copy={...records,mobAlbum:{...records.mobAlbum,[m.id]:a}}
  if(!DumiRecords.save(gameStorage,copy))return '소환서 저장 실패'
  records.mobAlbum=copy.mobAlbum
  const run=state.pickedItems??={};run[m.id]=(run[m.id]||0)+1
  return m.name+' 소환서 +1'
 }
 function inventory(){
  return pool.filter(m=>read(m).tries>0).map(m=>({name:m.name+' 소환서',n:read(m).tries,i:m.id,hue:m.hue,group:'소환서',desc:'마을 소환대에서 '+m.name+' 소환 · 성공률 30%',got:state.pickedItems?.[m.id]}))
 }
 function open(draw=false){
  if(document.getElementById('forestAlbum'))return
  const d=document.createElement('dialog');d.id='forestAlbum'
  d.style.cssText='position:fixed;inset:0;margin:auto;width:min(620px,95vw);max-height:90dvh;padding:0;border:1px solid #dabc70;border-radius:18px;background:#10352f;color:#fff7de;overflow:auto'
  document.body.append(d);const root=d.appendChild(document.createElement('div')).attachShadow({mode:'open'})
  d.onclose=()=>d.remove()
  let selected=null,choice=-1,msg='',busy=false,scroll=0
  const pic=m=>'<img alt="" src="'+m.art+'">'
  function act(){
   if(!selected||busy||!d.open)return
   const a=read(selected),copy={...records},exchange=!draw&&a.pieces>=20
   if(window.DumiSave?.isBusy()){msg='저장 중이에요. 잠시 후 다시 시도해 주세요.';return render()}
   if(exchange)a.pieces-=20
   else if(choice<0){if(!(a.tries>0))return;a.tries--}
   else{
    if(!balance(choice))return
    if(choice)copy.forestItems={...records.forestItems,[choice+14]:balance(choice)-1}
    else copy.whaleTickets=balance(0)-1
   }
   const win=exchange||Math.random()<.30
   if(win){
    if(a.owned){copy.soulPieces=(Number(records.soulPieces)||0)+1;msg='중복 소환 · 영혼 조각 +1'}
    else{a.owned=true;msg=selected.name+' 소환 성공!'}
   }else msg='소환 실패 · 소환서 1장을 사용했어요.'
   copy.mobAlbum={...records.mobAlbum,[selected.id]:a}
   if(!DumiRecords.save(gameStorage,copy)){msg='저장 실패 · 소모되지 않았어요.';return render()}
   Object.assign(records,copy);busy=true;render()
   setTimeout(()=>{busy=false;if(!d.open)return;if(win)window.DumiAudio?.play('gift-pick');render()},650)
  }
  function render(){
   const got=pool.filter(m=>read(m).owned).length,a=selected&&read(selected)
   const title=draw?'소환대':'몬스터 도감',legacy=tickets.map((s,i)=>balance(i)?'<option value="'+i+'" '+(choice===i?'selected':'')+'>'+s+' · '+balance(i)+'장</option>':'').join('')
   const list=draw&&choice<0?pool.filter(m=>read(m).tries>0):pool
   const count=choice<0?a?.tries:balance(choice)
   const exchange=!draw&&a?.pieces>=20
   d.setAttribute('aria-label',title)
   root.innerHTML=`<style>
   *{box-sizing:border-box}main{padding:16px;font:600 14px/1.45 Pretendard,system-ui;text-align:center}
   header{display:flex;justify-content:space-between;align-items:center;font-size:19px}small,p{font-size:12px;color:#d1e5d7}output,b{color:#ffdf87}output{display:block;min-height:21px}
   button,select{cursor:pointer;background:#204b41;color:inherit;border:1px solid #588478;border-radius:10px;font:inherit;min-height:44px;padding:6px 10px;max-width:100%}button:disabled{opacity:.5;cursor:default}
   section{background:radial-gradient(ellipse at 50% 40%,#216653,#082924 75%);margin:10px 0;padding:12px;border-radius:14px}
   .altar{position:relative;margin:auto;width:142px;height:101px;display:grid;place-items:center;isolation:isolate}
   .altar:before{content:"";position:absolute;bottom:7px;width:100%;height:32px;border:3px double #ffdf87;border-radius:50%;background:#275949;box-shadow:0 7px #062720,0 0 21px var(--glow);z-index:-1}
   .altar img{height:73px;width:90px;object-fit:contain;filter:drop-shadow(0 0 8px var(--glow));margin-bottom:16px}
   i{display:block;width:48px;height:48px;margin:auto}.altar i{position:absolute;right:0;bottom:10px}
   .casting{animation:cast .65s ease-in-out}@keyframes cast{50%{transform:translateY(-6px) scale(1.12);filter:brightness(2)}}
   nav{display:grid;grid-template-columns:repeat(auto-fit,minmax(86px,1fr));gap:6px;max-height:32dvh;overflow:auto;overscroll-behavior:contain}nav button{font-size:12px;padding:5px;position:relative}nav img{width:52px;height:50px;object-fit:contain;display:block;margin:auto}nav i+img{position:absolute;width:30px;height:30px;right:8%;top:23px}nav small{display:block}.hidden img{filter:brightness(.5) saturate(.5)}[aria-pressed=true]{outline:2px solid #ffde7e;outline-offset:-2px;background:#296a55}
   #act{background:#ffdc80;color:#3e301c;border:none;font-weight:800;min-width:145px}#book{margin-top:12px}
   </style><main><header>${title}<small>수집 ${got} / ${pool.length}</small><button aria-label="닫기">×</button></header>
   <p>${draw?'소환서를 선택해 소환대에 올려주세요. 성공 확률 30% · 시도마다 1장 소모':'몬스터를 처치하고 전용 소환서를 주워 마을에서 소환하세요.'}</p>
   ${draw&&(legacy||choice>=0)?'<select aria-label="소환서 종류"><option value="-1">몬스터 전용 소환서</option>'+legacy+'</select>':''}
   <section><div class="altar ${busy?'casting':''}" style="--glow:${selected?.color||'#69d9bd'}">${selected?pic(selected)+(draw&&count?'<i data-hue="'+selected.hue+'"></i>':''):'✦'}</div>
   ${selected?'<b>'+selected.name+'</b> · '+(draw?'남은 '+count+'장':selected.areas.join(' · ')+(a.pieces?' · 재료 '+a.pieces+'/20':'')):'소환대가 비어 있어요'}
   <output role="status">${busy?'소환 중…':msg}</output>
   <button id="act" ${busy||!selected||(draw&&!count)?'disabled':''}>${draw?'소환!':exchange?'재료 20개 교환':'소환대로 이동'}</button></section>
   ${list.length?'<nav>'+list.map(m=>{const r=read(m);return '<button class="'+(!draw&&!r.owned?'hidden':'')+'" aria-pressed="'+(selected===m)+'">'+(draw?'<i data-hue="'+m.hue+'"></i>':'')+pic(m)+m.name+'<small>'+(draw&&choice>=0?'대상 선택':(draw?'':r.owned?'수집 · ':'미수집 · ')+r.tries+'장')+'</small></button>'}).join('')+'</nav>':'<p>보유한 전용 소환서가 없어요. 필드에서 몬스터가 떨어뜨린 소환서를 주워 보세요.</p>'}
   <button id="book">${draw?'몬스터 도감 보기':'소환대 열기'}</button></main>`
   root.querySelectorAll('i[data-hue]').forEach(el=>{lootIcon(el,15);el.style.backgroundImage='url('+battleDropArt+')';el.style.filter='hue-rotate('+el.dataset.hue+'deg) saturate(1.65)'})
   root.querySelector('header button').onclick=()=>d.close()
   if(busy){root.querySelectorAll('button:not(header button),select').forEach(b=>b.disabled=true);return}
   function swap(){draw=!draw;choice=-1;scroll=0;msg='';if(draw&&!read(selected||{}).tries)selected=null;render()}
   root.querySelector('#act').onclick=draw||exchange?act:swap
   root.querySelector('#book').onclick=swap
   const select=root.querySelector('select')
   if(select&&choice>=0&&!balance(choice)){select.add(new Option(tickets[choice]+' · 0장',choice));select.value=choice}if(select)select.onchange=()=>{choice=+select.value;selected=null;scroll=0;msg='';render()}
   const nav=root.querySelector('nav')
   if(nav){nav.scrollTop=scroll;nav.onscroll=()=>scroll=nav.scrollTop;nav.querySelectorAll('button').forEach((b,i)=>b.onclick=()=>{selected=list[i];msg='';render()})}
  }
  render();d.showModal()
 }
 return {open,source,collect,inventory}
})()
window.forestAlbum=forestAlbum

})