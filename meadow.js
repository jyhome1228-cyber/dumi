// Count confirmed defeats on the combat clock, including a single area hit.
function createKillChain(host){
 let lastRun,previous=0,lastAt=-Infinity,total=0,banner,timer;
 return (run,kills,now)=>{
  if(run!==lastRun||kills<previous){
   lastRun=run;previous=kills;lastAt=-Infinity;total=0;clearTimeout(timer);banner?.remove();banner=null;return
  }
  if(!run||kills===previous)return;
  total=(now-lastAt<=1.25?total:0)+kills-previous;lastAt=now;previous=kills;
  if(total<2)return;
  if(!banner){banner=document.createElement('div');banner.className='killChain';host.append(banner)}
  banner.classList.toggle('many',total>=5);
  banner.innerHTML='<b>'+total+'</b> 연속 처치'+Array.from({length:Math.min(14,total+5)},(_,i)=>'<i style="--ray:'+i*137+'deg"></i>').join('');
  clearTimeout(timer);timer=setTimeout(()=>{banner.remove();banner=null},1200)
 }
}
// Continuous field. Keep dungeon state, tickets and rankings untouched.
function openFreeField(){
 if(mode!=='ready'||document.getElementById('meadow')||!hasMemberAccess()||window.DumiSave?.isBusy())return;
 const d=document.createElement('dialog'),events=new AbortController(),signal=events.signal;
 d.id='meadow';d.setAttribute('aria-label','자유 필드 햇살 들판');
 d.innerHTML=`<main><canvas></canvas>
 <div class="ffTop">
 <div class="ffProfile"><img alt=""><div><strong></strong><div class="ffHealth"><i></i><b></b></div></div></div>
 <div class="ffTitle"><small>자유 필드</small><b>햇살 초원</b></div>
 <output>${['처치','획득 BP','아이템','수정체'].map(x=>'<span>'+x+'<b>0</b></span>').join('')}</output>
 </div><aside aria-live="polite"></aside>
 <div class="ffStick" hidden><i></i></div><div class="ffDown" role="alert" hidden></div></main>
 <footer><button id="ffInfo">도움말</button><button id="ffJump">점프</button><button id="ffFire">듐 R</button><button id="ffDash">돌격</button><button id="ffBurst">땅울림</button><button id="ffUlt">필살 F</button><button id="ffAuto" aria-pressed="false">자동 사냥 OFF</button><button id="ffLeave">마을로</button></footer>`;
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
 const chain=createKillChain(el('main')),stick=el('.ffStick'),downPanel=el('.ffDown');
 chain(player,0,0);
 let stickId=null,origin,sx=0,sy=0,lastTap='',tapAt=-1,jumpAt=-1,jumpBase=0,double=false,alt=0,dashEnd=0,dashAt=0,vx=0,vy=0,ultAt=0,firing=false;
 const waves=[];
 const ready=()=>!done&&!revive&&!el('article');
 function clearMove(){keys.clear();goal=null;stickId=null;stick.hidden=true;sx=sy=0;firing=false;lastTap=''}
 function jump(){
  if(!ready())return;
  if(time-jumpAt<.5){if(double||c.stage<2)return;double=true;jumpBase=alt}
  else{if(time-jumpAt<.65)return;double=false;jumpBase=0}
  jumpAt=time;window.DumiAudio?.play('jump')
 }
 function dash(x,y){
  if(!ready()||time<dashAt)return;
  vx=x;vy=y;dashAt=time+RUSH_COOLDOWN;dashEnd=time+.25;goal=null;particles(player,17,'#acffdf');window.DumiAudio?.play('attack')
 }
 function ultimate(){
  if(!ready()||time<ultAt)return;
  const targets=enemies.filter(m=>m.hp>0&&dist(player,m)<=500).sort((a,b)=>dist(player,a)-dist(player,b)).slice(0,ULTIMATE_TARGET_LIMIT);
  if(!targets.length){message('공격 범위에 적이 없어요.',1);return}
  ultAt=time+ULTIMATE_COOLDOWN;waves.push({...player,t:time,r:500});window.DumiAudio?.play('slam');
  for(const m of targets){particles(m,18,'#afffda');hit(m,m.gold?50:m.hp)}
 }
 function resize(){
  const r=cv.getBoundingClientRect(),scale=Math.min(1860/r.width,1060/r.height);
  w=r.width*scale;h=r.height*scale;
  cv.width=Math.round(r.width*Math.min(2,devicePixelRatio));cv.height=Math.round(r.height*Math.min(2,devicePixelRatio));
  ctx.setTransform(cv.width/w,0,0,cv.height/h,0,0)
 }
 const ro=new ResizeObserver(resize);ro.observe(cv);resize();
 function message(s,n=3){tip.textContent=s;notice=time+n}
 const numbers=el('output').querySelectorAll('b'),hpText=el('.ffHealth b'),hpFill=el('.ffHealth i'),region=el('.ffTitle b');
 el('.ffProfile img').src=src(c.stage,0,false,c.color);
 el('.ffProfile strong').textContent=c.name+(stats.enhance?' +'+stats.enhance:'');
 function totals(){[kills,bp,count,rare].forEach((v,i)=>numbers[i].textContent=v.toLocaleString('ko-KR'))}
 function spawn(gold=false){
  const side=Math.floor(rand(0,3)),hp=gold?145:[30,40,55][side];
  let x=rand(255,2745),y=rand(540,1430);
  for(let tries=0;tries<16&&!gold;tries++){
   const q={x,y};
   if(dist(q,player)>220&&enemies.every(e=>e.hp<=0||dist(e,q)>156)&&rocks.every(e=>dist(e,q)>130))break;
   x=rand(255,2745);y=rand(540,1430)
  }
  if(gold){x=player.x+(player.x>1500?-215:215);y=player.y;message('✦ 황금 튜미 출현! 45초 안에 잡으세요',4);window.DumiAudio?.play('up')}
  enemies.push({x,y,sx:x,sy:y,hp,cap:hp,gold,stage:gold?3:side%2,color:gold?'hidden-gold':'green',phase:rand(0,7),until:time+45})
 }
 function bound(p){p.x=clamp(p.x,180,2820);p.y=clamp(p.y,490,1480)}
 function walk(p,to,speed,dt){
  const a=Math.min(1,speed*dt/(dist(p,to)||1));
  const dx=to.x-p.x,dy=to.y-p.y;
  if(Math.abs(dx)+Math.abs(dy)>2){
   const side=Math.abs(dx)>Math.abs(dy)*2,up=Math.abs(dy)>Math.abs(dx)*2;
   p.angle=side?(dx<0?2:5):up?(dy<0?4:0):dy<0?3:1;p.mirror=!side&&!up&&dx>0;p.step=time
  }
  p.x+=(to.x-p.x)*a;p.y+=(to.y-p.y)*a;bound(p)
 }
 function float(p,text,color='#ffef92',image=null){drops.push({x:p.x,y:p.y,text,color,image,t:time})}
 function hit(m,amount){
  if(m.hp<=0)return;
  m.hp-=amount;m.flash=time+.17;
  particles(m,m.hp<=0?14:5,m.hp<=0?'#ffe36d':'#f4ffce');
  if(m.hp>0){float(m,Math.ceil(amount),'#fff');return}
  const reward=m.gold?45:2;
  const loot=m.gold?DumiMarket.items[6*Math.floor(rand(0,5))+3]:Math.random()<.25?DumiMarket.roll():null;
  const next={...records,fieldBag:{...records.fieldBag},fieldSeen:{...records.fieldSeen},bp:records.bp+reward};
  if(loot)DumiRecords.addItem(next,loot.id);
  if(m.gold)DumiCollection.queueCrystals(next);
  if(!DumiRecords.save(gameStorage,next)){m.hp=1;message('저장 실패 · 보상 지급을 다시 시도합니다');return}
  Object.assign(records,next);$('bpCount').textContent=records.bp.toLocaleString('ko-KR');
  kills++;chain(player,kills,time);bp+=reward;if(m.gold)rare++;
  if(loot){count++;bag[loot.id]=(bag[loot.id]||0)+1;message((m.gold?'수정체 +1 · ':'')+loot.grade+' · '+loot.name+' +1')}
  totals();
  if(drops.some(q=>q.image===coin&&q.t===time)){
   const batch=drops.find(q=>q.image===coin&&q.t===time);batch.amount+=reward;batch.text='+'+batch.amount+' BP';batch.x=player.x;batch.y=player.y
  }else{float(m,'+'+reward+' BP','#ffef92',coin);drops.at(-1).amount=reward}if(loot)drops.push({x:m.x,y:m.y,text:loot.name,color:loot.color,image:art(loot.art),t:time,loot:true});window.DumiAudio?.play('pickup');
  m.respawn=time+rand(32,48);m.newGold=!m.gold&&Math.random()<.005&&!enemies.some(e=>e.newGold||e.gold&&e.hp>0)
 }
 function pulse(){
  if(time<burstAt||revive||done||el('article'))return;
  burstAt=time+6;jumpAt=-1;alt=0;waves.push({...player,t:time,r:246});particles(player,34,"#fff6bb");window.DumiAudio?.play('slam');
  for(const e of enemies)if(dist(player,e)<246)hit(e,attack*3)
 }
 function update(dt){
  time+=dt;if(time>notice&&tip.textContent)tip.textContent='';
  for(const [button,label,until] of [[burst,'땅울림',burstAt],[el('#ffDash'),'돌격',dashAt],[el('#ffUlt'),'필살 F',ultAt]]){
   const caption=until>time?label+' '+Math.ceil(until-time)+'초':label;
   button.disabled=until>time||!!revive;if(button.textContent!==caption)button.textContent=caption
  }
  if(revive){
   if(time<revive){downPanel.querySelector('span').textContent=Math.ceil(revive-time)+'초 후 중앙에서 부활합니다';return}
   downPanel.hidden=true;revive=0;player.hp=cap;player.x=1500;player.y=946;hurtAt=time+3
  }
  const jt=(time-jumpAt)/.5;
  if(jt>=1&&alt>0){
   particles(player,14,'#caffbf');window.DumiAudio?.play('touchdown');
   for(const m of enemies)if(dist(player,m)<126)hit(m,attack)
  }
  alt=jt<1?jumpBase*(1-jt*jt)+95*Math.sin(Math.PI*jt):0;
  const rushing=time<dashEnd;
  if(rushing){walk(player,{x:player.x+vx*120,y:player.y+vy*120},1020,dt);particles(player,3,'#bcffe7')}
  let target=null,near=Infinity;
  for(let i=enemies.length-1;i>=0;i--){
   const m=enemies[i];
   if(m.hp<=0||m.gold&&m.until<time){
    if(m.hp<=0&&m.respawn>time)continue;
    enemies.splice(i,1);spawn(!!m.newGold);continue
   }
   let r=dist(player,m);
   if(rushing&&r<93&&m.rushed!==dashEnd){m.rushed=dashEnd;hit(m,attack*2);if(m.hp<=0)continue}
   if(!target||r<near){target=m;near=r}
   if(r<175&&r>42)walk(m,player,62,dt);
   else if(r>=175)walk(m,{x:m.sx+95*Math.cos(time*.55+m.phase),y:m.sy+54*Math.sin(time*.71+m.phase)},38,dt);
   // Separate overlapping silhouettes in projected ground space.
   if(r>85){
    for(const e of enemies){
     if(e===m||e.hp<=0||Math.abs(m.x-e.x)>97)continue;
     const dx=m.x-e.x,dy=(m.y-e.y)*.6,gap=Math.hypot(dx,dy);
     if(gap<97&&gap>0){const force=Math.min(80,3*(97-gap))*dt/gap;m.x+=dx*force;m.y+=dy*force}
    }
    bound(m)
   }
   if(r<48&&time>=hurtAt&&alt<25&&!rushing){
    const loss=Math.max(2,Math.ceil((m.gold?16:9)-stats.defenseBonus));
    player.hp-=loss;hurtAt=time+1.2;player.flash=time+.2;float(player,'−'+loss,'#ffae9e');
    if(player.hp<=0){revive=time+3;player.hp=0;clearMove();shots.length=0;jumpAt=-1;alt=0;
    downPanel.innerHTML='<strong>전투 실패</strong><span>3초 후 중앙에서 부활합니다</span><small>획득한 보상은 유지됩니다</small>';downPanel.hidden=false;return}
   }
  }
  const down=(a,b)=>Number(keys.has(a)||keys.has(b)),dx=sx||down('KeyD','ArrowRight')-down('KeyA','ArrowLeft'),dy=sy||down('KeyS','ArrowDown')-down('KeyW','ArrowUp');
  const quarry=auto&&near>300?enemies.find(m=>m.gold&&m.hp>0):null;
  const to=dx||dy?{x:player.x+dx*80,y:player.y+dy*80}:goal||quarry||(auto&&near>150?target:null);
  player.moving=!!to;
  if(to&&!rushing){walk(player,to,350,dt);if(goal&&dist(goal,player)<4)goal=null}
  if(target&&near<((firing||keys.has('TapFire')||keys.has('KeyR'))?620:300)&&time>=shotAt){
   shots.push({height:alt,born:time,x:player.x,y:player.y,target});shotAt=time+.51;player.fired=time;if(!to){player.angle=target.x<player.x?2:5;player.mirror=false}window.DumiAudio?.play('attack')
  }
  keys.delete('TapFire');
  for(let i=shots.length-1;i>=0;i--){
   const s=shots[i];walk(s,s.target,800,dt);
   if(s.target.hp<=0||!enemies.includes(s.target))shots.splice(i,1);
   else if(dist(s,s.target)<18){hit(s.target,attack);shots.splice(i,1)}
  }
  if(auto&&enemies.filter(m=>m.hp>0&&dist(player,m)<185).length>=2)pulse();
  player.hp=Math.min(cap,player.hp+dt*1.4);
  cam.x+=(player.x-cam.x)*(1-Math.exp(-dt*7));cam.y+=(player.y-cam.y)*(1-Math.exp(-dt*7));
  for(let i=drops.length-1;i>=0;i--)if(time-drops[i].t>1.5)drops.splice(i,1)
 }
 function oval(x,y,a,b,color){ctx.fillStyle=color;ctx.beginPath();ctx.ellipse(x,y,a,b,0,0,Math.PI*2);ctx.fill()}
 function label(x,y,s,size,color){
  ctx.save();ctx.textAlign='center';ctx.font='900 '+size+'px Pretendard,sans-serif';ctx.shadowColor='#061b16';ctx.shadowBlur=5;ctx.fillStyle=color;ctx.fillText(s,x,y);ctx.restore()
 }
 const dust=[],gear=Array.from({length:6},(_,a)=>{const u=Wardrobe.worn(a,c.stage,c.color);return u&&art(u)});
 const stone=art('data:image/svg+xml;charset=utf-8,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="160" height="130" viewBox="0 0 160 130"><path fill="#344641" d="M3 108L19 55 38 23 97 10 134 39 157 99 123 120 48 121Z"/><path fill="#657765" d="M5 101L21 56 45 32 103 28 90 81 59 115 25 113Z"/><path fill="#93a082" d="M20 57L42 23 96 14 114 37 65 71Z"/><path fill="#4b5c52" d="M90 81L106 28 133 40 151 95 125 109 83 114Z"/><path fill="#2e6039" d="M8 74Q22 26 40 22Q98 -13 139 46L114 44 94 63 77 49 43 72 40 54Z"/><path fill="#719739" d="M15 58Q26 14 67 12Q112 2 135 37L107 32 85 45 67 38 39 52 42 41Z"/><path fill="#b8cc54" d="M26 39Q40 6 94 13L74 23 64 19Z"/><path fill="#437235" d="M0 120L13 101 16 113 34 93 29 114 49 108 42 122 114 120 126 98 129 112 154 89 148 114 160 111 154 124Z"/><path fill="#ffc" d="M77 23L81 34 92 38 81 41 77 53 73 41 62 38 73 34Z"/></svg>'));
 const rocks=[[435,830,120],[770,1290,88],[1120,685,126],[1830,1195,148],[2140,624,96],[2520,1140,123],[2670,665,70]].map(([x,y,size])=>({x,y,size}));
 const viewX=()=>clamp(cam.x-w/2,0,3000-w),floorY=y=>(.345+.55*(y-490)/990)*h;
 function particles(p,n,color){
  for(let i=0;i<n;i++){
   const a=rand(0,6.283),r=rand(35,n>18?210:95);
   dust.push({x:p.x,y:p.y,dx:Math.cos(a)*r,dy:Math.sin(a)*r*.6,base:p.hero?0:40,color,t:time})
  }
 }
 function glow(x,y,r,color){
  const g=ctx.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,color);g.addColorStop(1,'transparent');
  ctx.fillStyle=g;ctx.fillRect(x-r,y-r,2*r,2*r)
 }
 function shadow(size){
  ctx.save();ctx.scale(1,.23);glow(0,0,size*.69,'#091c10cc');ctx.restore()
 }
 function bar(x,y,width,height,color){
  ctx.beginPath();ctx.roundRect(x,y,width,height,height/2);ctx.fillStyle=color;ctx.fill()
 }
 function paint(p){
  const scale=.76+p.y*.00024,size=(p.hero?111:p.gold?142:p.size||78)*scale;
  ctx.save();ctx.translate(p.x,floorY(p.y));
  shadow(size);
  if(p.size){
   if(dist(player,p)<130||enemies.some(e=>e.hp>0&&dist(e,p)<110))ctx.globalAlpha=.38;
   if(stone.naturalWidth)ctx.drawImage(stone,-size/2,-size*.71,size,size*.76);
   ctx.restore();return
  }
  const moving=time-p.step<.09,beat=time*(moving?11:3.8)+(p.phase||0),hop=Math.max(0,Math.sin(beat))*(moving?size*.104:2);
  const recoil=Math.max(0,(p.flash||0)-time)/.17,stretch=.024*Math.sin(beat)-.18*Math.sin(recoil*3.14);
  const a=p.angle||0,img=art(src(p.stage,a,false,p.color));
  if(p.hero||p.gold){
   ctx.save();ctx.shadowColor=p.gold?'#ffbe29':'#a3fff7';ctx.shadowBlur=12;
   ctx.lineWidth=3;ctx.strokeStyle=p.gold?'#fff1a0':'#f4fff7';ctx.beginPath();ctx.ellipse(0,0,size*.55,size*.136,0,0,7);ctx.stroke();ctx.restore();
   if(p.gold)glow(0,-size*.45,size,'#ffdc6399')
  }
  ctx.save();ctx.translate(0,-hop-(p.hero?alt:0));ctx.scale((p.mirror?-1:1)*(1-stretch),1+stretch);
  ctx.rotate((moving?.046:0)*Math.sin(beat)+recoil*.12);
  if(recoil>.5)ctx.globalAlpha=.66;
  if(img.naturalWidth)ctx.drawImage(img,-size/2,-size,size,size);
  if(p.hero&&gear[a]?.naturalWidth)ctx.drawImage(gear[a],-size/2,-size,size,size);
  ctx.restore();
  const y=-size-17-(p.hero?alt:0);
  if(!p.hero){
   bar(-size*.37,y,size*.74,8,'#18251bdb');
   bar(-size*.37+1,y+1,(size*.74-2)*p.hp/p.cap,6,p.gold?'#ffdf84':'#ff856b');
   if(p.gold)label(0,y-8,'황금 튜미 · '+Math.ceil(p.until-time)+'초',19,'#fff9ab')
  }else{
   ctx.fillStyle='#ffed98';ctx.beginPath();ctx.moveTo(-9,y-10);ctx.lineTo(9,y-10);ctx.lineTo(0,y);ctx.fill()
  }
  ctx.restore()
 }
 function render(){
  const x=viewX(),compact=w<950;
  const zone=player.x<1000?'서쪽 숲길':player.x<2000?'햇살 초원':'동쪽 꽃밭';
  if(region.textContent!==zone)region.textContent=zone;
  const life=Math.max(0,Math.ceil(player.hp))+' / '+cap;
  if(hpText.textContent!==life){hpText.textContent=life;hpFill.style.width=Math.max(0,100*player.hp/cap)+'%'}
  ctx.fillStyle='#304f32';ctx.fillRect(0,0,w,h);
  const width=Math.max(2120,w);
  if(bg.naturalWidth)ctx.drawImage(bg,-x*(width-w)/(3000-w),0,width,h);
  const tint=ctx.createLinearGradient(0,0,0,h);
  tint.addColorStop(0,'#001f21ab');tint.addColorStop(.38,'#12382940');tint.addColorStop(.72,'#173d322f');tint.addColorStop(1,'#092e28a6');
  ctx.fillStyle=tint;ctx.fillRect(0,0,w,h);
  ctx.save();ctx.translate(-x,0);
  for(let i=0;i<62;i++){
   const px=(i*353+time*8)%3000,py=(i*73+Math.sin(time+i)*13)%h;
   if(px<x||px>x+w)continue;
   ctx.globalAlpha=.54+.4*Math.sin(i+time*1.6);oval(px,py,2.6,2.6,'#fff9aa');glow(px,py,10,'#fffd9999')
  }
  ctx.globalAlpha=1;
  if(goal)oval(goal.x,floorY(goal.y),15,6,'#fffabaaf');
  for(let i=waves.length-1;i>=0;i--){
  const wave=waves[i],u=(time-wave.t)/.64;
  if(u>=1){waves.splice(i,1);continue}
  if(u>=0&&u<1){
   ctx.save();ctx.translate(wave.x,floorY(wave.y));ctx.scale(1,h*.55/990);
   for(const t of [u,u-.13])if(t>=0){
    const r=wave.r*Math.sqrt(t);ctx.globalAlpha=1-t;
    const g=ctx.createRadialGradient(0,0,0,0,0,r+1);g.addColorStop(.64,'#fffaa000');g.addColorStop(.94,'#fffabece');g.addColorStop(1,'#fffbd900');oval(0,0,r,r,g)
   }
   ctx.restore()
  }
  }
  const live=enemies.filter(e=>e.hp>0);
  live.concat(rocks,revive?[]:[player]).filter(e=>Math.abs(e.x-x-w/2)<w/2+160).sort((a,b)=>a.y-b.y).forEach(paint);
  for(const s of shots){
   const angle=Math.atan2(floorY(s.target.y)-floorY(s.y),s.target.x-s.x);
   ctx.save();ctx.translate(s.x,floorY(s.y)-40-s.height*Math.max(0,1-(time-s.born)*3));ctx.rotate(angle);
   for(let i=4;i>=0;i--)glow(-i*10,0,22-i*3,'#70ffd2a0');
   oval(0,0,11,8,'#f2ffac');ctx.restore()
  }
  for(let i=dust.length-1;i>=0;i--){
   const q=dust[i],t=(time-q.t)*1.9;if(t>=1){dust.splice(i,1);continue}
   ctx.globalAlpha=1-t;oval(q.x+q.dx*t,floorY(q.y)+q.dy*t-q.base-44*Math.sin(t*Math.PI),5*(1-t),6*(1-t),q.color)
  }
  for(const a of drops){
   const t=time-a.t,py=floorY(a.y)-94-t*55-(a.loot?48:0);
   ctx.globalAlpha=Math.min(1,(1.5-t)*2.6);
   if(a.image?.naturalWidth)ctx.drawImage(a.image,a.x-(a.loot?98:69),py-23,31,31);
   label(a.x,py,a.text,a.image?25:21,a.color)
  }
  ctx.restore();
  if(player.hp<cap*.25&&!revive){
   const edge=ctx.createRadialGradient(w/2,h/2,0,w/2,h/2,Math.hypot(w,h)/2);
   edge.addColorStop(.48,'transparent');edge.addColorStop(1,'rgba(190,15,32,'+(.5+.16*Math.sin(time*5))+')');ctx.fillStyle=edge;ctx.fillRect(0,0,w,h)
  }
  const mw=compact?128:206,mh=mw*.5,left=w-mw-18,top=h-mh-18;
  ctx.save();ctx.translate(left,top);ctx.beginPath();ctx.roundRect(0,0,mw,mh,10);ctx.clip();
  if(bg.naturalWidth)ctx.drawImage(bg,0,0,mw,mh);ctx.fillStyle='#09281fb8';ctx.fillRect(0,0,mw,mh);
  ctx.strokeStyle='#f8de97';ctx.lineWidth=3;ctx.stroke();
  const mx=p=>6+p.x/3000*(mw-12),my=p=>8+(p.y-490)/990*(mh-16);
  ctx.fillStyle='#f8ffdd22';ctx.fillRect(6+x/3000*(mw-12),4,w/3000*(mw-12),mh-8);
  live.forEach(m=>oval(mx(m),my(m),m.gold?6:2.6,m.gold?6:2.6,m.gold?'#ffde49':'#ffb196'));
  oval(mx(player),my(player),7,7,'#093329');oval(mx(player),my(player),5,5,'#aaffee');ctx.restore()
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
  clearMove();el('article')?.remove();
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
 el('#ffInfo').onclick=()=>panel('자유 필드','방향키 · WASD · 화면 드래그로 이동<br>스페이스 점프 · R 원거리 공격 · F 필살기<br>좌우 또는 위 두 번으로 돌격 · 아래 두 번으로 땅울림<br>가까운 적은 자동 공격합니다. 자동 사냥을 켜면 이동도 자동으로 진행해요.');
 el('#ffJump').onclick=jump;el('#ffUlt').onclick=ultimate;
 el('#ffDash').onclick=()=>dash(...(sx||sy?[sx,sy]:[player.angle===2?-1:1,0]));
 const fire=el('#ffFire');
 fire.onpointerdown=e=>{fire.setPointerCapture(e.pointerId);firing=true};
 fire.onlostpointercapture=()=>firing=false;
 fire.onclick=()=>{if(ready())keys.add('TapFire')};
 burst.onclick=pulse;
 autoBtn.onclick=()=>{auto=!auto;goal=null;autoBtn.setAttribute('aria-pressed',auto);autoBtn.textContent='자동 사냥 '+(auto?'ON':'OFF');message(auto?'자동 사냥 시작 · 황금 튜미 우선 추적':'직접 이동 · 근거리 자동 공격')};
 cv.onpointerdown=e=>{
  if(!ready()||stickId!==null)return;
  stickId=e.pointerId;cv.setPointerCapture(stickId);origin={x:e.clientX,y:e.clientY};goal=null
 };
 cv.onpointermove=e=>{
  if(e.pointerId!==stickId)return;
  const x=e.clientX-origin.x,y=e.clientY-origin.y,r=Math.hypot(x,y);
  if(r<7){sx=sy=0;stick.hidden=true;return}
  const bounds=cv.getBoundingClientRect();origin.moved=true;stick.hidden=false;
  stick.style.left=origin.x-bounds.left+'px';stick.style.top=origin.y-bounds.top+'px';
  sx=x/r;sy=y/r;stick.firstChild.style.transform='translate('+sx*26+'px,'+sy*26+'px)'
 };
 cv.onpointerup=e=>{
  if(e.pointerId!==stickId)return;
  if(!origin.moved){const r=cv.getBoundingClientRect();goal={x:viewX()+(e.clientX-r.left)*w/r.width,y:490+((e.clientY-r.top)/r.height-.345)*990/.55};bound(goal)}
  stickId=null;stick.hidden=true;sx=sy=0
 };
 cv.onlostpointercapture=e=>{if(stickId===e.pointerId){stickId=null;stick.hidden=true;sx=sy=0}};
 const dirs={KeyA:'left',KeyD:'right',KeyS:'down',KeyW:'up',ArrowLeft:'left',ArrowRight:'right',ArrowUp:'up',ArrowDown:'down'};
 window.addEventListener('keydown',e=>{
  if(!ready()||e.metaKey||e.ctrlKey||e.altKey)return;
  const dir=dirs[e.code];
  if(!dir&&!['Space','KeyF','KeyR'].includes(e.code))return;
  e.preventDefault();e.stopImmediatePropagation();if(e.repeat)return;
  if(e.code==='Space')jump();
  else if(e.code==='KeyF')ultimate();
  else{
   keys.add(e.code);if(!dir){keys.add('TapFire');return}goal=null;
   if(lastTap===dir&&time-tapAt<=.35){
    if(dir==='down')pulse();else dash(dir==='left'?-1:dir==='right'?1:0,dir==='up'?-1:0);
    lastTap=''
   }else{lastTap=dir;tapAt=time}
  }
 },{capture:true,signal});
 window.addEventListener('keyup',e=>keys.delete(e.code),{signal});
 window.addEventListener('blur',clearMove,{signal});
 for(let i=0;i<34;i++)spawn();
 totals();message('이동 · 방향키 / 드래그　점프 · Space　공격 · R　필살 · F',5);frame=requestAnimationFrame(loop)
}
