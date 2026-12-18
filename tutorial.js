// Practice uses a separate clock and never reserves an adventure attempt.
function openTutorial(fromSignup=false,continueRun){
 if(document.getElementById('trainingDungeon'))return;
 const d=document.createElement('dialog');d.id='trainingDungeon';
 d.setAttribute('aria-label','첫걸음 던전');
 d.innerHTML=`<header><b>첫걸음의 숲</b><span></span><button data-skip>건너뛰기</button></header>
 <section><div class="td-guide" aria-live="polite"></div><div class="td-hero"><i></i><img alt="듀미"></div><div class="td-call" role="status"></div></section>
 <footer><button data-stick aria-label="이동 스틱"><i></i></button><div class="td-stats"><b></b><meter min="0" max="80" value="80"></meter><small></small></div><button data-key="Space">점프 <small>Space</small></button><button data-key="KeyR">듐 <small>R</small></button><button data-key="KeyF">필살 <small>F</small></button></footer>`;
 document.body.append(d);
 const q=s=>d.querySelector(s),field=q('section'),hero=q('.td-hero'),stick=q('[data-stick]'),keys=new Set(),events=new AbortController();
 const listen=(el,event,fn)=>el.addEventListener(event,fn,{signal:events.signal});
 const lessons=[
 ['경험치 구슬 3개 모으기','방향키·WASD 또는 왼쪽 스틱으로 이동해요. 바닥을 눌러도 돼요.'],
 ['충격파 뛰어넘기','빛의 파도가 발밑에 도착하기 직전에 점프하세요.'],
 ['듐으로 적 3마리 처치','듐을 누르면 가까운 적을 조준해요. 길게 눌러 연속 발사하세요.'],
 ['2단 점프로 높은 빛 먹기','Lv.6 달성! 빛 아래에서 점프한 뒤 공중에서 다시 점프하세요.'],
 ['숲의 파수꾼 격파','붉은 원에서 벗어나 듐으로 공격하세요. 필살기로 큰 피해를 줄 수 있어요.'],
 ['귀환 수정체로 이동','빛나는 수정체에 닿으면 마을로 돌아갈 수 있어요.']
 ];
 let x=170,y=375,z=0,vz=0,jumps=0,hp=80,phase=0,time=0,fire=0,inv=0,goal=null,frame,last=performance.now(),notice=0,done=false,ultimate=false,area=null,next=0,dx=0,dy=0,stickId=null,proceed=false;
 const nodes=[],clamp=(v,a,b)=>Math.min(b,Math.max(a,v)),dist=o=>Math.hypot(o.x-x,(o.y-y)*1.45);
 const pos=(el,a,b)=>{el.style.left=a/10+'%';el.style.top=b/5.5+'%';el.style.zIndex=Math.round(b)};
 function spawn(kind,a,b,img,health=1){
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
  q('.td-guide').innerHTML='<b>'+name+'</b><small>'+hint+'</small>';
  q('.td-hero img').src=src([0,1,1,2,3,3][phase],1,false,'green');
  for(const btn of d.querySelectorAll('[data-key]'))btn.disabled=btn.dataset.key==='KeyF'?phase!==4||ultimate:btn.dataset.key==='KeyR'?![2,4].includes(phase):false
 }
 function enter(n){
  for(const o of [...nodes])remove(o);
  phase=n;goal=null;area=null;next=time+.65;z=vz=jumps=0;fire=time;ultimate=false;
  if(n===0)[[355,375],[555,290],[755,375]].forEach(([a,b])=>spawn('xp',a,b,'assets/vector/xp.svg'));
  if(n===1)spawn('wave',x>500?-30:1030,370).speed=x>500?280:-280;
  if(n===2)[[270,275],[535,435],[790,320]].forEach(([a,b])=>spawn('enemy',a,b,src(0,1,false,'purple')));
  if(n===3)spawn('high',500,405,'assets/vector/light.svg');
  if(n===4)spawn('boss',x>500?230:770,340,src(3,1,false,'red'),12);
  if(n===5)spawn('exit',x>500?240:760,355,'assets/crystal.webp');
  paint()
 }
 function impact(o,damage){
  if(!nodes.includes(o))return;
  o.hp-=damage;
  window.DumiAudio?.play('jump');
  o.el.animate([{filter:'brightness(3)',scale:'1.16 .83'},{filter:'brightness(1)',scale:'1'}],{duration:190});
  if(o.kind==='boss')o.el.querySelector('meter').value=Math.max(0,o.hp);
  if(o.hp<=0)remove(o)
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
  field.innerHTML='<div class="td-finish"><img src="assets/crystal.webp" alt=""><b>첫걸음의 숲 클리어!</b><p></p><small>마을에서 수정체를 열어 듀미를 구출하세요.<br>숲에서는 Lv.12에 남은 적을 모두 처치하고 귀환해요.</small><button></button></div>';
  q('footer').hidden=true;
  function result(msg){
   q('.td-finish p').textContent=msg||'보상을 저장하지 못했어요.';
   const b=q('.td-finish button');b.textContent=!msg?'저장 재시도':continueRun?'던전 입장':'연습 마치기';
   b.onclick=()=>{if(!msg)return result(award());proceed=true;d.close()};b.focus()
  }
  result(message);q('[data-skip]').textContent='닫기';window.DumiAudio?.play('forge-win')
 }
 function update(dt){
  time+=dt;
  let a=dx+Number(keys.has('ArrowRight')||keys.has('KeyD'))-Number(keys.has('ArrowLeft')||keys.has('KeyA'));
  let b=dy+Number(keys.has('ArrowDown')||keys.has('KeyS'))-Number(keys.has('ArrowUp')||keys.has('KeyW'));
  if(a||b)goal=null;
  if(goal){a=goal.x-x;b=(goal.y-y)*1.45;if(Math.hypot(a,b)<10){goal=null;a=b=0}}
  const len=Math.max(1,Math.hypot(a,b));x=clamp(x+a/len*dt*330,48,952);y=clamp(y+b/len*dt*228,255,505);
  vz-=1050*dt;z+=vz*dt;if(z<=0){z=vz=jumps=0}
  if(keys.has('KeyR'))shoot();
  pos(hero,x,y);hero.querySelector('img').style.transform='translateY('+(-z*field.clientHeight/550)+'px) scaleX('+(a<0?-1:1)+')';
  if(time>notice)q('.td-call').textContent='';
  for(const o of [...nodes]){
   if(!nodes.includes(o))continue;
   if(o.kind==='xp'&&dist(o)<65){remove(o);tell('경험치 +10');window.DumiAudio?.play('gift-pick')}
   if(o.kind==='wave'){
    const prev=o.x;o.x+=dt*o.speed;pos(o.el,o.x,370);
    if((prev-x)*(o.x-x)<=0||Math.abs(o.x-x)<14){
     if(z>24){enter(2);tell('회피 성공!');return}
     o.x=x>500?-30:1030;o.speed=x>500?280:-280;tell('조금 더 일찍 점프해 보세요')
    }
   }
   if(o.kind==='shot'){
    const t=o.target;if(!nodes.includes(t)){remove(o);continue}
    const u=t.x-o.x,v=t.y-40-o.y,r=Math.hypot(u,v);
    if(r<dt*850+18){remove(o);impact(t,1)}
    else{o.x+=u/r*dt*850;o.y+=v/r*dt*850;pos(o.el,o.x,o.y)}
   }
   if(o.kind==='high'&&dist(o)<82&&z>105){enter(4);tell('Lv.10 · 필살기 준비!');return}
   if(o.kind==='exit'&&dist(o)<78)return finish()
  }
  if(phase===4){
   if(!nodes.some(o=>o.kind==='boss')){enter(5);tell('파수꾼 격파!');return}
   if(!area&&time>=next){area=spawn('danger',x,y);next=time+1.2}
   else if(area&&time>=next){
    if(dist(area)<126&&z<36&&time>inv){
     hp-=20;inv=time+.6;tell('−20 HP · 붉은 원 밖으로 이동!');
     if(!hp){hp=80;enter(4);tell('도전 실패! 보스전부터 다시 시작해요');return}
    }else tell('회피 성공!');
    remove(area);area=null;next=time+1
   }
  }else if(!nodes.length){enter(phase+1);tell('목표 달성!')}
  q('footer b').textContent='Lv.'+[1,3,3,6,10,10][phase]+' · HP '+hp;q('footer meter').value=hp;
  q('.td-stats small').textContent=phase===0?'구슬 '+(3-nodes.length)+'/3':phase===2?'처치 '+(3-nodes.filter(o=>o.kind==='enemy').length)+'/3':'연습 던전'
 }
 function tick(now){if(!d.open||done)return;update(Math.min(.04,(now-last)/1000));last=now;if(!done)frame=requestAnimationFrame(tick)}
 listen(d,'keydown',e=>{if(done||e.ctrlKey||e.metaKey||e.altKey)return;
  if(/^(Arrow(Left|Right|Up|Down)|Space|Key[WASDRF])$/.test(e.code)){e.preventDefault();keys.add(e.code);if(!e.repeat)press(e.code)}});
 listen(window,'keyup',e=>keys.delete(e.code));
 listen(field,'pointerdown',e=>{const r=field.getBoundingClientRect();goal={x:(e.clientX-r.left)*1000/r.width,y:(e.clientY-r.top)*550/r.height}});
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
