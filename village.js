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
function mountVillage(world,images,active,party){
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
 function rewardAt(px,py,body){
  const now=performance.now();
  if(now-lastReward<500||!world.isConnected||!active()||document.hidden||document.querySelector('dialog[open]:not(#dialog)'))return;
  const amount=party.petReward();
  if(!amount)return;
  lastReward=now;
  if(body){
   window.DumiAudio?.play('jump');
   if(!reduced)body.animate([
    {transform:'none',easing:'ease-out'},
    {transform:'scale(1.08,.84)',offset:.16,easing:'cubic-bezier(.22,.7,.32,1)'},
    {transform:'translateY(-20%) scale(.98,1.04)',offset:.49,easing:'ease-in'},
    {transform:'scale(1.035,.945)',offset:.78,easing:'ease-out'},
    {transform:'none'}
   ],{duration:380})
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
   if(hit)rewardAt(hit.x,hit.y,hit.body);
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
   if(hit&&now-jumpAt<600)rewardAt(hit.x,hit.y,hit.body)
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
