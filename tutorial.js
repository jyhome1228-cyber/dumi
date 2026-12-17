// A practice room owns only its DOM and input. No run, ticket or save mutation.
function openTutorial(fromSignup=false){
 if(document.getElementById('practiceRoom'))return;
 const room=document.createElement('dialog');
 room.id='practiceRoom';
 room.setAttribute('aria-labelledby','practiceTitle');
 const lessons=[
  ['이동','빛나는 경험치 구슬을 모으세요','방향키나 WASD로 이동해요. 화면을 눌러도 돼요.','이동 →'],
  ['점프','점프로 독 구슬을 피하세요','보라색 구슬이 가까워지면 스페이스바를 누르세요.','점프 · Space'],
  ['듐 공격','보라색 몬스터를 맞혀 보세요','Lv.1부터 R을 누르면 가까운 적에게 듐을 쏴요.','듐 발사 · R'],
  ['2단 점프','공중에서 한 번 더 뛰어 보세요','Lv.6부터 착지하기 전에 점프를 한 번 더 눌러요.','점프 · Space'],
  ['완료','첫 모험 준비 완료!','마을 하단의 맵 이름을 누르면 다른 숲도 고를 수 있어요.','']
 ];
 room.innerHTML=`
 <div class="practice-head"><strong>숲의 첫걸음</strong><button data-exit>건너뛰기</button></div>
 <nav aria-label="연습 순서">${lessons.slice(0,4).map(([name],i)=>'<span>'+(i+1)+' · '+name+'</span>').join('')}</nav>
 <section class="practice-field">
  <div class="practice-guide" aria-live="polite"><h2 id="practiceTitle"></h2><p></p></div>
  <div class="practice-actor"><img alt="듀미"><small></small></div>
  <img class="practice-target" alt="">
  <i class="practice-shot" hidden></i>
  <strong class="practice-note" role="status"></strong>
 </section>
 <div class="practice-foot"><span>연습 전용 · 기록에 저장되지 않아요</span><button data-action></button></div>`;
 document.body.append(room);
 const get=s=>room.querySelector(s),field=get('section'),actor=get('.practice-actor'),hero=get('.practice-actor img'),target=get('.practice-target'),shot=get('i'),note=get('.practice-note'),action=get('[data-action]'),exit=get('[data-exit]');
 const events=new AbortController(),listen=(el,type,fn)=>el.addEventListener(type,fn,{signal:events.signal});
 const keys=new Set();
 let step=0,x=23,y=73,goal=null,time=0,air=0,base=0,flight=0,jumps=0,done=false,shotTime=0,frame,last=performance.now(),timer;
 function lesson(n){
  step=n;time=0;done=false;keys.clear();goal=null;note.textContent='';
  const [,title,hint,label]=lessons[n];
  get('h2').textContent=title;get('p').textContent=hint;
  room.querySelectorAll('nav span').forEach((s,i)=>s.className=i<n?'passed':i===n?'current':'');
  x=n===0?23:n===4?50:36;y=73;
  hero.style.scale=n===4?'1 1':'-1 1';
  hero.src=src(n<2?0:n===2?1:2,n===4?1:2);
  get('small').textContent='연습 Lv.'+[1,1,3,6,6][n];
  target.hidden=n>=3;
  if(n<3)target.src=['assets/vector/xp.svg','assets/vector/poison.svg',src(0,1,false,'purple')][n];
  target.style.left=(n===0?64:n===1?91:74)+'%';
  room.dataset.step=n;
  exit.textContent=n===4?'닫기':'건너뛰기';
  action.textContent=label||(fromSignup?'초보자의 숲 보기':'게임 방법으로');
 }
 function success(msg){
  done=true;note.textContent=msg;target.hidden=true;
  timer=setTimeout(()=>lesson(step+1),850);
 }
 function activate(){
  if(done)return;
  if(step===4){
   room.close();
   if(fromSignup){openStageBrief(0,"ready","normal")}
  }else if(step===0)goal=[64,73];
  else if(step===2){if(!shotTime){shotTime=.32;shot.hidden=false}}
  else if(!jumps||(step===3&&jumps===1)){
   jumps++;base=air;flight=0;window.DumiAudio?.play('jump');
   if(jumps===2)success('2단 점프 성공!');
  }
 }
 function tick(now){
  const dt=Math.min(.05,(now-last)/1000);last=now;
  if(!done)time+=dt;
  if(jumps){
   flight+=dt;
   const t=Math.min(1,flight/.5);
   air=base*(1-t*t)+16*Math.sin(Math.PI*t);
   if(t===1){air=0;jumps=0}
  }
  if(!done&&step===0){
   let dx=Number(keys.has('ArrowRight')||keys.has('KeyD'))-Number(keys.has('ArrowLeft')||keys.has('KeyA'));
   let dy=Number(keys.has('ArrowDown')||keys.has('KeyS'))-Number(keys.has('ArrowUp')||keys.has('KeyW'));
   if(goal){dx=goal[0]-x;dy=goal[1]-y}
   const d=Math.hypot(dx,dy);
   if(d){
    const speed=(goal?Math.min(d,dt*45):dt*45)/d;
    x=Math.max(10,Math.min(90,x+dx*speed));y=Math.max(59,Math.min(85,y+dy*speed));
    hero.style.scale=dx<0?'1 1':'-1 1';
   }
   if(Math.hypot(x-64,y-73)<7){hero.style.scale='-1 1';success('경험치 구슬 획득!')}
  }
  if(!done&&step===1){
   const pos=91-30*time;
   target.style.left=pos+'%';
   if(pos<48)note.textContent='지금 점프!';
   if(pos<=x){
    if(air>2)success('회피 성공!');
    else{time=0;note.textContent='다시 해봐요! 구슬이 가까울 때 점프하세요.'}
   }
  }
  if(shotTime){
   shotTime=Math.max(0,shotTime-dt);shot.style.left=(74-38*shotTime/.32)+'%';
   if(!shotTime){shot.hidden=true;success('몬스터 처치!')}
  }
  actor.style.left=x+'%';actor.style.top=y+'%';hero.style.bottom=air+'%';
  if(step!==4)frame=requestAnimationFrame(tick);
 }
 listen(field,'pointerdown',e=>{
  if(step!==0||done)return;
  const r=field.getBoundingClientRect();
  goal=e.target===target?[64,73]:[(e.clientX-r.left)*100/r.width,(e.clientY-r.top)*100/r.height];
 });
 listen(room,'keydown',e=>{
  if(e.ctrlKey||e.metaKey||e.altKey)return;
  if(/^(Arrow(Left|Right|Up|Down)|Key[WASD])$/.test(e.code)){
   e.preventDefault();keys.add(e.code);goal=null;
  }else if((e.code==='Space'&&step!==4&&e.target!==exit)||(e.code==='KeyR'&&step===2)){
   e.preventDefault();if(!e.repeat&&(step!==2||e.code==='KeyR'))activate();
  }
 });
 listen(room,'keyup',e=>keys.delete(e.code));
 listen(window,'blur',()=>keys.clear());
 exit.onclick=()=>room.close();action.onclick=activate;
 room.onclose=()=>{cancelAnimationFrame(frame);clearTimeout(timer);events.abort();room.remove()};
 lesson(0);room.showModal();action.focus();frame=requestAnimationFrame(tick);
}
