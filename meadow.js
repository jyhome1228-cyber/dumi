// Continuous field. Keep dungeon state, tickets and rankings untouched.
function openFreeField(){
 if(mode!=='ready'||document.getElementById('meadow')||!hasMemberAccess()||window.DumiSave?.isBusy())return;
 const d=document.createElement('dialog'),events=new AbortController(),signal=events.signal;
 d.id='meadow';d.setAttribute('aria-label','자유 필드 햇살 들판');
 d.innerHTML='<header><div><small>자유 필드</small><strong>햇살 들판</strong></div><output></output><button id="ffLeave">마을로</button></header><main><canvas></canvas><aside aria-live="polite"></aside></main><footer><span>방향키 · WASD · 터치 이동<small>근처 적 자동 공격 · 획득 즉시 저장 · 경험치 없음</small></span><button id="ffInfo">안내</button><button id="ffBurst">땅울림 F</button><button id="ffAuto" aria-pressed="false">자동 사냥 OFF</button></footer>';
 document.body.append(d);d.showModal();
 const el=q=>d.querySelector(q),cv=el('canvas'),ctx=cv.getContext('2d'),tip=el('aside'),autoBtn=el('#ffAuto'),burst=el('#ffBurst');
 const assets=new Map(),rand=(a,b)=>a+Math.random()*(b-a),clamp=(v,l,r)=>Math.max(l,Math.min(r,v)),dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
 function art(url){
  if(!assets.has(url)){let im=new Image();im.src=url;assets.set(url,im)}
  return assets.get(url)
 }
 const bg=art('assets/growth.webp'),coin=art('assets/vector/xp.svg'),c=DumiCollection.byId(records.selected),stats=initial();
 const cap=c.hp+5*stats.enhance,attack=10+stats.attackBonus+collectionAttackBonus(),player={x:1500,y:946,hp:cap,cap,hero:true,color:c.color,stage:c.stage};
 const enemies=[],drops=[],shots=[],keys=new Set(),bag={},cam={x:1500,y:946};
 let w,h,auto=false,goal=null,time=0,last=performance.now(),frame,shotAt=0,hurtAt=0,burstAt=0,revive=0,notice=0,kills=0,bp=0,count=0,rare=0,done=false;
 function resize(){
  const r=cv.getBoundingClientRect(),scale=Math.min(1200/r.width,850/r.height);
  w=r.width*scale;h=r.height*scale;
  cv.width=Math.round(r.width*Math.min(2,devicePixelRatio));cv.height=Math.round(r.height*Math.min(2,devicePixelRatio));
  ctx.setTransform(cv.width/w,0,0,cv.height/h,0,0)
 }
 const ro=new ResizeObserver(resize);ro.observe(cv);resize();
 function message(s,n=3){tip.textContent=s;notice=time+n}
 function totals(){el('output').textContent='처치 '+kills+'   +'+bp+' BP   아이템 '+count+'   수정체 '+rare}
 function spawn(gold=false){
  const side=Math.floor(rand(0,3)),hp=gold?145:[30,40,55][side];
  let x=rand(255,2745),y=rand(540,1430);
  if(gold){x=player.x+(player.x>1500?-215:215);y=player.y;message('✦ 황금 튜미 출현! 45초 안에 잡으세요',4);window.DumiAudio?.play('up')}
  enemies.push({x,y,sx:x,sy:y,hp,cap:hp,gold,stage:gold?3:side%2,color:gold?'hidden-gold':['pink','purple','cyan'][side],phase:rand(0,7),until:time+45})
 }
 function bound(p){p.x=clamp(p.x,180,2820);p.y=clamp(p.y,490,1480)}
 function walk(p,to,speed,dt){
  const a=Math.min(1,speed*dt/(dist(p,to)||1));
  p.face=to.x<p.x;p.x+=(to.x-p.x)*a;p.y+=(to.y-p.y)*a;bound(p)
 }
 function float(p,text,color='#ffef92',image=null){drops.push({x:p.x,y:p.y,text,color,image,t:time})}
 function hit(m,amount){
  if(m.hp<=0)return;
  m.hp-=amount;m.flash=time+.13;
  if(m.hp>0){float(m,Math.ceil(amount),'#fff');return}
  const reward=m.gold?45:2;
  const loot=m.gold?DumiMarket.items[6*Math.floor(rand(0,5))+3]:Math.random()<.25?DumiMarket.roll():null;
  const next={...records,fieldBag:{...records.fieldBag},fieldSeen:{...records.fieldSeen},bp:records.bp+reward};
  if(loot)DumiRecords.addItem(next,loot.id);
  if(m.gold)DumiCollection.queueCrystals(next);
  if(!DumiRecords.save(gameStorage,next)){m.hp=1;message('저장 실패 · 보상 지급을 다시 시도합니다');return}
  Object.assign(records,next);$('bpCount').textContent=records.bp.toLocaleString('ko-KR');
  kills++;bp+=reward;if(m.gold)rare++;
  if(loot){count++;bag[loot.id]=(bag[loot.id]||0)+1;message((m.gold?'수정체 +1 · ':'')+loot.grade+' · '+loot.name+' +1')}
  totals();float(m,'+'+reward+' BP','#ffef92',coin);window.DumiAudio?.play('pickup');
  m.respawn=time+rand(32,48);m.newGold=!m.gold&&Math.random()<.005&&!enemies.some(e=>e.newGold||e.gold&&e.hp>0)
 }
 function pulse(){
  if(time<burstAt||revive||done||el('article'))return;
  burstAt=time+9;window.DumiAudio?.play('slam');
  for(const e of enemies)if(dist(player,e)<205)hit(e,attack*3)
 }
 function update(dt){
  time+=dt;if(time>notice)tip.textContent='';
  burst.disabled=burstAt>time||!!revive;
  const caption=burstAt>time?'땅울림 '+Math.ceil(burstAt-time)+'초':'땅울림 F';if(burst.textContent!==caption)burst.textContent=caption;
  if(revive){
   if(time<revive)return;
   revive=0;player.hp=cap;player.x=1500;player.y=946;hurtAt=time+3
  }
  let target=null,near=Infinity;
  for(let i=enemies.length-1;i>=0;i--){
   const m=enemies[i];
   if(m.hp<=0||m.gold&&m.until<time){
    if(m.hp<=0&&m.respawn>time)continue;
    enemies.splice(i,1);spawn(!!m.newGold);continue
   }
   let r=dist(player,m);
   if(!target||m.gold||(!target.gold&&r<near)){target=m;near=r}
   if(r<175&&r>42)walk(m,player,62,dt);
   else if(r>=175)walk(m,{x:m.sx+95*Math.cos(time*.55+m.phase),y:m.sy+54*Math.sin(time*.71+m.phase)},38,dt);
   if(r<48&&time>=hurtAt){
    const loss=Math.max(2,Math.ceil((m.gold?16:9)-stats.defenseBonus));
    player.hp-=loss;hurtAt=time+1.2;player.flash=time+.2;float(player,'−'+loss,'#ffae9e');
    if(player.hp<=0){revive=time+3;goal=null;message('3초 후 들판 중앙에서 부활해요',3);return}
   }
  }
  const down=(a,b)=>Number(keys.has(a)||keys.has(b)),dx=down('KeyD','ArrowRight')-down('KeyA','ArrowLeft'),dy=down('KeyS','ArrowDown')-down('KeyW','ArrowUp');
  const to=dx||dy?{x:player.x+dx*80,y:player.y+dy*80}:goal||(auto&&near>150?target:null);
  player.moving=!!to;
  if(to){walk(player,to,248,dt);if(goal&&dist(goal,player)<4)goal=null}
  if(target&&near<300&&time>=shotAt){
   shots.push({x:player.x,y:player.y,target});shotAt=time+.51;player.face=target.x<player.x;window.DumiAudio?.play('attack')
  }
  for(let i=shots.length-1;i>=0;i--){
   const s=shots[i];walk(s,s.target,540,dt);
   if(s.target.hp<=0||!enemies.includes(s.target))shots.splice(i,1);
   else if(dist(s,s.target)<18){hit(s.target,attack);shots.splice(i,1)}
  }
  if(auto&&enemies.filter(m=>m.hp>0&&dist(player,m)<185).length>=2)pulse();
  player.hp=Math.min(cap,player.hp+dt*1.4);
  cam.x+=(player.x-cam.x)*(1-Math.exp(-dt*7));cam.y+=(player.y-cam.y)*(1-Math.exp(-dt*7));
  for(let i=drops.length-1;i>=0;i--)if(time-drops[i].t>1.15)drops.splice(i,1)
 }
 function oval(x,y,a,b,color){ctx.fillStyle=color;ctx.beginPath();ctx.ellipse(x,y,a,b,0,0,Math.PI*2);ctx.fill()}
 function label(x,y,s,size,color){
  ctx.save();ctx.textAlign='center';ctx.font='900 '+size+'px Pretendard,sans-serif';ctx.shadowColor='#061b16';ctx.shadowBlur=5;ctx.fillStyle=color;ctx.fillText(s,x,y);ctx.restore()
 }
 function paint(p){
  const size=(p.hero?85:p.gold?106:59)*(.85+p.y/6400),lift=(p.hero&&!p.moving?2:7)*Math.abs(Math.sin(time*(p.hero?8:4)+(p.phase||0)));
  const img=art(src(p.stage,p.face?5:1,false,p.color));
  ctx.save();ctx.translate(p.x,p.y);
  if(p.gold){oval(0,-size*.5,size*.72,size*.72,'#fffca844')}
  if(!p.hero&&p.hp===p.cap)ctx.globalAlpha=.96;
  oval(0,0,size*.46,size*.098,'#25381159');
  if(p.hero||p.gold){
   ctx.shadowColor=p.gold?'#ffcd38':'#c1ffff';ctx.shadowBlur=14;
   ctx.lineWidth=3;ctx.strokeStyle=p.gold?'#fff1a0':'#f4fff7';ctx.beginPath();ctx.ellipse(0,0,size*.57,size*.15,0,0,7);ctx.stroke()
  }
  if(p.flash>time)ctx.globalAlpha=.64;
  if(img.naturalWidth)ctx.drawImage(img,-size/2,-size-lift,size,size);
  ctx.restore();
  const y=p.y-size-17;
  ctx.fillStyle='#0a251f';ctx.fillRect(p.x-size*.45,y,size*.9,8);ctx.fillStyle=p.hero?'#75ffbf':p.gold?'#ffd553':'#ff957e';ctx.fillRect(p.x-size*.45+1,y+1,(size*.9-2)*Math.max(0,p.hp)/p.cap,6);
  if(p.gold||p.hero)label(p.x,y-6,p.hero?Math.ceil(p.hp)+' / '+cap:'황금 튜미 · '+Math.ceil(p.until-time)+'초',15,p.hero?'white':'#fff9ab')
 }
 // Stamp foliage once, then reuse offscreen sprites during camera movement.
 const tufts=['#fff8df','#ffd457','#c7b7ff'].map(color=>{
  const stamp=document.createElement('canvas');stamp.width=106;stamp.height=56;
  const g=stamp.getContext('2d');
  for(let i=0;i<36;i++){
   let px=rand(14,92),py=rand(23,48);
   g.fillStyle=i%2?'#578c2abf':'#95bb38';g.beginPath();g.ellipse(px,py,3,9,rand(-1,1),0,7);g.fill()
  }
  for(let i=0;i<12;i++){
   let px=rand(16,90),py=rand(9,39);
   for(let j=0;j<6;j++){
    g.fillStyle=j===5?'#ea9423':color;g.beginPath();g.arc(px+(j<5?3:0)*Math.sin(j*1.257),py+(j<5?3:0)*Math.cos(j*1.257),2.4,0,7);g.fill()
   }
  }
  return stamp
 });
 const flowers=Array.from({length:112},()=>({x:rand(80,2850),y:rand(445,1550),size:rand(.32,1.05)}));
 function render(){
  const x=clamp(cam.x-w/2,0,3000-w),y=clamp(cam.y-h/2,0,1688-h);
  ctx.save();ctx.translate(-x,-y);
  ctx.fillStyle='#345424';ctx.fillRect(x,y,w,h);
  if(bg.naturalWidth)ctx.drawImage(bg,0,0,3000,1688);
  for(const f of flowers)if(f.x>x-112&&f.x<x+w&&f.y>y-58&&f.y<y+h)
   ctx.drawImage(tufts[Math.floor(f.x/1000)],f.x,f.y,106*f.size,56*f.size);
  for(let i=0;i<36;i++){
   const px=(i*353+time*8)%w+x,py=(i*73+Math.sin(time+i)*10)%h+y;
   oval(px,py,2,2,'#fffac9a0')
  }
  if(goal)oval(goal.x,goal.y,13,6,'#fffabaaf');
  const u=(time-burstAt+9)/.55;
  if(u>=0&&u<1){ctx.save();ctx.globalAlpha=1-u;ctx.strokeStyle='#fffcd2';ctx.lineWidth=10;ctx.beginPath();ctx.ellipse(player.x,player.y,220*u,180*u,0,0,7);ctx.stroke();ctx.restore()}
  const live=enemies.filter(e=>e.hp>0);
  live.filter(e=>Math.abs(e.x-x-w/2)<w/2+100&&e.y>y-50&&e.y<y+h+150).concat(revive?[]:[player]).sort((a,b)=>a.y-b.y).forEach(paint);
  for(const s of shots){oval(s.x,s.y-34,16,13,'#5eff9988');oval(s.x,s.y-34,9,8,'#f5ffc1')}
  for(const a of drops){
   const t=time-a.t;ctx.globalAlpha=Math.min(1,(1.15-t)*2);
   if(a.image?.naturalWidth)ctx.drawImage(a.image,a.x-57,a.y-92-t*50,25,25);
   label(a.x,a.y-73-t*50,a.text,21,a.color)
  }
  ctx.restore();
  const width=Math.min(166,w*.29),left=w-width-15;
  ctx.fillStyle='#09281fca';ctx.beginPath();ctx.roundRect(left,14,width,82,10);ctx.fill();
  const mx=p=>left+6+(p.x-180)/2640*(width-12),my=p=>21+(p.y-490)/990*68;
  live.forEach(m=>oval(mx(m),my(m),m.gold?5:2,m.gold?5:2,m.gold?'#ffde49':'#ffb196'));
  oval(mx(player),my(player),4,4,'white');
  if(player.hp>0)label(86,37,player.x<1000?'서쪽 숲길':player.x<2000?'햇살 초원':'동쪽 꽃밭',20,'#fffddb')
 }
 function loop(now){
  if(done)return;
  if(!hasMemberAccess()||mode!=='ready'||!d.open){close();return}
  if(!document.hidden&&!el('article')){update(clamp((now-last)/1000,0,.06));render()}
  last=now;frame=requestAnimationFrame(loop)
 }
 function close(){
  cancelAnimationFrame(frame);events.abort();ro.disconnect();d.close();d.remove();
  if(mode==='ready')show('ready')
 }
 function panel(title,copy,exit){
  keys.clear();goal=null;el('article')?.remove();
  const box=document.createElement('article');
  box.innerHTML='<div><h2>'+title+'</h2><p>'+copy+'</p><button>'+(exit?'마을로 돌아가기':'계속하기')+'</button></div>';
  d.append(box);box.querySelector('button').onclick=()=>exit?close():box.remove();box.querySelector('button').focus()
 }
 function leave(){
  if(done){close();return}
  done=true;cancelAnimationFrame(frame);
  const list=DumiMarket.items.filter(o=>bag[o.id]).map(o=>o.name+' ×'+bag[o.id]);
  panel('들판 탐험 결과','처치 '+kills+'마리 · +'+bp+' BP · 수정체 '+rare+'개<br>아이템 '+count+'개<br>'+list.join(' · ')+'<br>획득한 보상은 저장됐어요.',true)
 }
 d.oncancel=e=>{e.preventDefault();if(el('article')&&!done)el('article').remove();else leave()};
 el('#ffLeave').onclick=leave;
 el('#ffInfo').onclick=()=>panel('햇살 들판','방향키나 화면 터치로 이동하면 가까운 적을 공격해요.<br>자동 사냥을 켜면 적을 찾아 이동하고 땅울림도 사용해요.<br>일반 몬스터 한 마리당 2 BP · 아이템 확률 3%<br>일반 몬스터가 다시 나타날 때 0.5% 확률로 황금 튜미 등장<br>황금 튜미는 한 번에 한 마리만 45초 동안 머물러요.<br>처치 시 45 BP와 희귀 아이템, 수정체를 하나씩 획득해요.<br>경험치와 입장료는 없어요. 탭을 숨기면 사냥을 멈춰요.');
 burst.onclick=pulse;
 autoBtn.onclick=()=>{auto=!auto;goal=null;autoBtn.setAttribute('aria-pressed',auto);autoBtn.textContent='자동 사냥 '+(auto?'ON':'OFF');message(auto?'자동 사냥 시작 · 황금 튜미 우선 추적':'직접 이동 · 근거리 자동 공격')};
 cv.onpointerdown=e=>{
  const r=cv.getBoundingClientRect();goal={x:clamp(cam.x-w/2,0,3000-w)+(e.clientX-r.left)*w/r.width,y:clamp(cam.y-h/2,0,1688-h)+(e.clientY-r.top)*h/r.height};bound(goal)
 };
 window.addEventListener('keydown',e=>{
  if(el('article')||e.metaKey||e.ctrlKey||e.altKey)return;
  if(/^(Arrow(Up|Down|Left|Right)|Key[WASDF])$/.test(e.code)){
   e.preventDefault();e.stopImmediatePropagation();
   if(e.code==='KeyF'){if(!e.repeat)pulse()}else{keys.add(e.code);goal=null}
  }
 },{capture:true,signal});
 window.addEventListener('keyup',e=>keys.delete(e.code),{signal});
 window.addEventListener('blur',()=>keys.clear(),{signal});
 for(let i=0;i<34;i++)spawn();
 totals();message('들판을 터치해서 이동하세요 · 근처 적 자동 공격',5);frame=requestAnimationFrame(loop)
}
