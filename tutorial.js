// Practice uses a separate clock and never reserves an adventure attempt.
function openTutorial(fromSignup=false,continueRun){
 if(document.getElementById('trainingDungeon'))return;
 const d=document.createElement('dialog');d.id='trainingDungeon';
 d.setAttribute('aria-label','첫걸음 던전');
 d.innerHTML=`<header><b>첫걸음의 숲</b><span></span><progress max="6" value="1"></progress><button data-skip>건너뛰기</button></header>
 <section><div class="td-guide" aria-live="polite"></div><div class="td-hero"><i></i><img alt="듀미"></div><div class="td-call" role="status"></div></section>
 <footer><button data-stick aria-label="이동 스틱"><i></i></button><div class="td-stats"><b></b><meter min="0" max="80" value="80"></meter><small></small></div><button data-key="Space">점프 <small>Space</small></button><button data-key="KeyR">듐 <small>D</small></button><button data-key="KeyF">필살 <small>F</small></button></footer>`;
 document.body.append(d);
 const q=s=>d.querySelector(s),field=q('section'),hero=q('.td-hero'),stick=q('[data-stick]'),keys=new Set(),events=new AbortController();
 const listen=(el,event,fn)=>el.addEventListener(event,fn,{signal:events.signal});
 const lessons=[
 ['노란 구슬을 모으세요','좌우로 이동하거나 구슬을 눌러 따라가세요.'],
 ['충격파 뛰어넘기','푸른 파도가 가까워지면 점프하세요.'],
 ['듐으로 적 3마리 처치','D 또는 듐을 길게 누르면 가까운 적을 계속 공격해요.'],
 ['빛 아래로 이동하세요','금빛 원을 누르면 빛 아래로 이동해요.'],
 ['연습 보스 듀미코를 쓰러뜨리세요','붉은 원은 피하고 필살기와 듐으로 공격하세요.'],
 ['귀환 수정체로 이동','수정체를 눌러 이동하면 연습이 끝나요.']
 ];
 let camera=0,x=170,y=440,z=0,vz=0,jumps=0,hp=80,phase=0,time=0,fire=0,inv=0,goal=null,frame,last=performance.now(),notice=0,done=false,ultimate=false,area=null,next=0,dx=0,dy=0,stickId=null,proceed=false;
 let readyJump=false,facing=1;
 const guide=q('.td-guide');
 function guideStep(name,hint){
  guide.innerHTML='<b>'+name+'</b><small>'+hint+'</small>'
 }
 const nodes=[],clamp=(v,a,b)=>Math.min(b,Math.max(a,v)),dist=o=>Math.hypot(o.x-x,(o.y-y)*1.45);
 const pos=(el,a,b)=>{el.style.left=(a-camera)/10+'%';el.style.top=b/5.5+'%';el.style.zIndex=Math.round(b)};
 function spawn(kind,a,b,img,health=1){
  if(kind!=='shot')b=kind==='xp'?405:440;
  const el=document.createElement('div');el.className='td-'+kind;
  if(img)el.innerHTML='<img alt="" src="'+img+'">';
  if(kind==='boss')el.innerHTML+='<meter min="0" max="12" value="12"></meter>';
  field.append(el);pos(el,a,b);const o={el,kind,x:a,y:b,hp:health};nodes.push(o);return o
 }
 function remove(o){o.el.remove();nodes.splice(nodes.indexOf(o),1)}
 function tell(text){q('.td-call').textContent=text;notice=time+1.15}
 function paint(){
  const [name,hint]=lessons[phase];
  q('header span').textContent=(phase+1)+' / 6';
  q('progress').value=phase+1;
  guideStep(name,hint);readyJump=false;
  d.dataset.phase=phase;
  for(const btn of d.querySelectorAll('[data-key]'))btn.classList.toggle('suggest',btn.dataset.key===[null,'Space','KeyR',null,ultimate?'KeyR':'KeyF',null][phase]);
  q('.td-hero img').src=src([0,1,1,2,3,3][phase],1,false,'green');
  for(const btn of d.querySelectorAll('[data-key]'))btn.disabled=btn.dataset.key==='KeyF'?phase!==4||ultimate:btn.dataset.key==='KeyR'?![2,4].includes(phase):false
 }
 function enter(n){
  for(const o of [...nodes])remove(o);
  phase=n;goal=null;area=null;next=time+.65;z=vz=jumps=0;fire=time;ultimate=false;
  if(n===0)[[380,405],[780,405],[1190,405]].forEach(([a,b])=>spawn('xp',a,b,'assets/vector/xp.svg'));
  if(n===1)spawn('wave',x>800?x-720:x+720,370).speed=x>800?280:-280;
  if(n===2)[[270,275],[535,435],[790,320]].forEach(([a,b])=>spawn('enemy',a+490,b,src(0,1,false,'purple')));
  if(n===3){
   const o=spawn('high',850,405,'assets/vector/light.svg');
   o.el.insertAdjacentHTML('beforeend','<i></i>')
  }
  if(n===4)spawn('boss',1240,350,bossArt(11)||src(3,1,false,'red'),12);
  if(n===5)spawn('exit',1450,355,'assets/crystal.webp');
  paint()
 }
 function impact(o,damage){
  if(!nodes.includes(o))return;
  o.hp-=damage;
  window.DumiAudio?.play('jump');
  o.el.animate([{filter:'brightness(3)',scale:'1.16 .83'},{filter:'brightness(1)',scale:'1'}],{duration:190});
  if(o.kind==='boss')o.el.querySelector('meter').value=Math.max(0,o.hp);
  if(o.hp<=0){
   remove(o);
   if(o.kind==='enemy')tell('처치 '+(3-nodes.filter(n=>n.kind==='enemy').length)+' / 3')
  }
 }
 function shoot(){
  if(time<fire||![2,4].includes(phase))return;
  const target=nodes.filter(o=>['enemy','boss'].includes(o.kind)).sort((a,b)=>dist(a)-dist(b))[0];if(!target)return;
  const shot=spawn('shot',x,y-z-32);shot.target=target;fire=time+.35
 }
 function press(code){
  if(done)return;
  if(code==='Space'&&jumps<(phase>=3?2:1)){vz=425;jumps++;window.DumiAudio?.play('jump')}
  if(code==='KeyR')shoot();
  if(code==='KeyF'&&phase===4&&!ultimate){
   const boss=nodes.find(o=>o.kind==='boss');if(!boss)return;
   ultimate=true;paint();impact(boss,7);tell('필살기 발동!');
   field.animate([{filter:'brightness(1.7)'},{filter:'none'}],{duration:370})
  }
 }
 function award(){
  if(records.tutorialCleared)return '다시 도전 완료 · 첫 보상은 이미 받았어요.';
  if(window.DumiSave?.isBusy())return '';
  const copy={...records,tutorialSeen:true,tutorialCleared:true};
  DumiCollection.queueCrystals(copy);
  if(!DumiRecords.save(gameStorage,copy))return '';
  Object.assign(records,copy);return '첫 클리어 보상 · 수정체 1개 획득!'
 }
 function finish(){
  done=true;const message=award();
  field.innerHTML='<div class="td-finish"><img src="assets/crystal.webp" alt=""><b>첫걸음의 숲 클리어!</b><p></p><small>마을에서 수정체 1개로 듀미 강화에 도전하세요.<br>보스를 쓰러뜨리고 수호자를 수집해 함께 모험하세요.</small><button></button></div>';
  q('footer').hidden=true;d.dataset.done='true';
  function result(msg){
   q('.td-finish p').textContent=msg||'보상을 저장하지 못했어요.';
   const b=q('.td-finish button');b.textContent=!msg?'저장 재시도':continueRun?'던전 입장':'연습 마치기';
   b.onclick=()=>{if(!msg)return result(award());proceed=true;d.close()};b.focus()
  }
  result(message);q('[data-skip]').textContent='닫기';window.DumiAudio?.play('forge-win')
 }
 function update(dt){
  time+=dt;
  let a=dx+Number(keys.has('ArrowRight'))-Number(keys.has('ArrowLeft')||keys.has('KeyA'));
  let b=0;
  if(a||b)goal=null;
  if(goal){a=goal.x-x;if(Math.hypot(a,b)<10){goal=null;a=b=0}}
  const len=Math.max(1,Math.hypot(a,b));x=clamp(x+a/len*dt*330,48,1552);
  camera=clamp(x-480,0,600)
  field.style.backgroundPosition=(camera/6)+'% center'
  for(const o of nodes)pos(o.el,o.x,o.y)
  vz-=1050*dt;z+=vz*dt;if(z<=0){z=vz=jumps=0}
  if(keys.has('KeyR'))shoot();
  if(a)facing=a<0?-1:1;pos(hero,x,y);hero.querySelector('img').style.transform='translateY('+(-z*field.clientHeight/550)+'px) scaleX('+facing+')';
  if(notice&&time>notice){q('.td-call').textContent='';notice=0}
  for(const o of [...nodes]){
   if(!nodes.includes(o))continue;
   if(o.kind==='impact'&&time>=o.expire){remove(o);continue}
   if(o.kind==='xp'&&dist(o)<65){remove(o);tell('구슬 '+(3-nodes.length)+' / 3');window.DumiAudio?.play('gift-pick')}
   if(o.kind==='wave'){
    const prev=o.x;o.x+=dt*o.speed;pos(o.el,o.x,440);
    if(Math.abs(o.x-x)<140&&z===0)tell('지금 점프!');
    if((prev-x)*(o.x-x)<=0||Math.abs(o.x-x)<14){
     if(z>24){enter(2);tell('회피 성공!');return}
     o.x=x>800?x-720:x+720;o.speed=x>800?280:-280;tell('조금 더 일찍 점프해 보세요')
    }
   }
   if(o.kind==='shot'){
    const t=o.target;if(!nodes.includes(t)){remove(o);continue}
    const u=t.x-o.x,v=t.y-40-o.y,r=Math.hypot(u,v);
    if(r<dt*850+18){remove(o);impact(t,1)}
    else{o.x+=u/r*dt*850;o.y+=v/r*dt*850;pos(o.el,o.x,o.y)}
   }
   if(o.kind==='high'){
    const near=dist(o)<86;
    if(near!==readyJump){
     readyJump=near;o.el.classList.toggle('ready',near);
     q('[data-key="Space"]').classList.toggle('suggest',near);
     guideStep(...(near?['공중에서 한 번 더 점프하세요','점프를 두 번 누르면 높은 빛에 닿아요.']:lessons[3]))
    }
    if(near&&jumps===2&&z>84){enter(4);tell('Lv.10 · 필살기 준비!');return}
   }
   if(o.kind==='exit'&&dist(o)<78)return finish()
  }
  if(phase===4){
   if(!nodes.some(o=>o.kind==='boss')){enter(5);tell('듀미코 격파!');return}
   if(area)area.el.style.setProperty('--fill',clamp(1-(next-time)/1.2,0,1));
   if(!area&&time>=next){
    area=spawn('danger',x,y);next=time+1.2;
    q('.td-boss').classList.add('charging');tell('원이 차기 전에 피하세요!')
   }
   else if(area&&time>=next){
    if(dist(area)<126&&z<36&&time>inv){
     hp-=20;inv=time+.6;tell('−20 HP · 붉은 원 밖으로 이동!');
     if(!hp){hp=80;enter(4);tell('도전 실패! 보스전부터 다시 시작해요');return}
    }else tell('회피 성공!');
    q('.td-boss').classList.remove('charging');
    area.el.classList.add('impact');area.kind='impact';area.expire=time+.25;
    area=null;next=time+1
   }
  }else if(!nodes.length){enter(phase+1);tell('목표 달성!')}
  const set=(selector,text)=>{const el=q(selector);if(el.textContent!==text)el.textContent=text};
  set('footer b','Lv.'+[1,3,3,6,10,10][phase]+' · HP '+hp);if(q('footer meter').value!==hp)q('footer meter').value=hp;
  set('.td-stats small',phase===0?'구슬 '+(3-nodes.length)+'/3':phase===2?'처치 '+(3-nodes.filter(o=>o.kind==='enemy').length)+'/3':'연습 던전')
 }
 function tick(now){if(!d.open||done)return;update(clamp((now-last)/1000,0,.04));last=now;if(!done)frame=requestAnimationFrame(tick)}
 listen(d,'keydown',e=>{if(done||e.ctrlKey||e.metaKey||e.altKey)return;
  if(/^(Arrow(Left|Right|Up|Down)|Space|Key[WASDRF])$/.test(e.code)){e.preventDefault();const k=e.code==='KeyD'?'KeyR':e.code==='ArrowUp'?'Space':e.code;keys.add(k);if(!e.repeat)press(k)}});
 listen(window,'keyup',e=>keys.delete(e.code==='KeyD'?'KeyR':e.code==='ArrowUp'?'Space':e.code));
 listen(field,'pointerdown',e=>{if(done)return;
  const r=field.getBoundingClientRect();goal={x:camera+(e.clientX-r.left)*1000/r.width,y:(e.clientY-r.top)*550/r.height};
  for(const o of nodes){
   if(!['high','xp','exit'].includes(o.kind))continue;
   const img=o.el.querySelector('img').getBoundingClientRect();
   if(e.clientX>=img.left-10&&e.clientX<=img.right+10&&e.clientY>=img.top-10&&e.clientY<=img.bottom+10){goal={x:o.x,y:o.y};break}
  }
 });
 function move(e){if(e.pointerId!==stickId)return;const r=stick.getBoundingClientRect(),u=e.clientX-r.left-r.width/2,v=e.clientY-r.top-r.height/2,l=Math.max(r.width*.3,Math.hypot(u,v));dx=u/l;dy=v/l;stick.firstChild.style.translate=dx*65+'% '+dy*65+'%'}
 stick.onpointerdown=e=>{stickId=e.pointerId;stick.setPointerCapture(stickId);move(e)};
 stick.onpointermove=move;stick.onlostpointercapture=()=>{dx=dy=0;stickId=null;stick.firstChild.style.translate=''};
 for(const b of d.querySelectorAll('[data-key]')){
  const code=b.dataset.key;
  b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);keys.add(code);press(code)};
  b.onlostpointercapture=()=>keys.delete(code);b.onclick=e=>{if(!e.detail)press(code)}
 }
 listen(window,'blur',()=>{keys.clear();dx=dy=0});
 q('[data-skip]').onclick=()=>{proceed=!done;d.close()};
 d.onclose=()=>{
  cancelAnimationFrame(frame);events.abort();d.remove();
  if(!done&&!records.tutorialSeen&&!window.DumiSave?.isBusy()&&DumiRecords.save(gameStorage,{...records,tutorialSeen:true}))records.tutorialSeen=true;
  if(proceed&&continueRun)continueRun();else if(mode==='ready'&&done)show('ready')
 };
 enter(0);d.showModal();stick.focus();frame=requestAnimationFrame(tick)
}
