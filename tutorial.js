function openTutorial(){return forestGuide.open()}
const forestGuide=(()=>{
 const key='dumi.hideVillageGuide'
 let dismissed=false,timer
 function hidden(){try{return localStorage.getItem(key)==='1'}catch{return false}}
 const pages=[
 ['첫 모험','초보자의 숲으로 떠나요','튜토리얼이 끝나면 <b>첫 퀘스트</b>를 받아 초보자의 숲으로 떠나요. 이후에는 하단의 <b>던전</b>에서 원하는 숲을 선택해요.','처음엔 <b>이지</b>로 길을 익혀 보세요. 아이템을 얻으려면 노멀부터 도전해요.','오른쪽으로 이동해 중간보스를 쓰러뜨리면 최종보스에게 가는 길이 열려요.'],
 ['이동','발판을 오르고 내려가요','<b>← →</b>로 이동하고 <b>Space</b>, <b>Z</b> 또는 <b>↑</b>로 점프해요. 공중에서 한 번 더 누르면 이단 점프!','높은 발판에서 <b>↓ + Space</b>를 누르면 아래층으로 내려가요.','모바일은 왼쪽 스틱으로 이동해요. 오른쪽 점프 버튼을 누르고, 공중에서 한 번 더 누르면 이단 점프! 스틱 위로도 점프할 수 있어요.'],
 ['전투','적을 모아 한 번에 공격해요','<b>D</b>를 길게 누르면 연속 공격해요. 적이 몰리면 <b>F</b>로 범위 공격을 써 보세요.','<b>Shift</b>로 돌진하고 <b>S</b>로 내려찍어요. 체력이 낮아지면 <b>E</b>로 회복해요.','모바일은 오른쪽 공격 버튼을 길게 누르면 연속 공격해요. 회복과 필살기는 자동 사용되며, 자동 사냥을 켜면 적을 따라 이동해요. 기술 사용 시 MP가 줄어요.'],
 ['보스전','공격 신호부터 살펴보세요','바닥에 경고 표시가 생기면 옆으로 빠져나오세요. 낮게 오는 파동은 점프로 넘어요.','폭발 전에 안전 지대가 나타나면 그 안으로 이동해요. 공격이 끝난 틈에 다시 접근하세요.','던전 선택 화면의 <b>클리어 목표</b>에서 이번에 만날 보스를 확인할 수 있어요.'],
 ['성장','전직으로 성장해요','던전을 클리어해 경험치와 BP를 모아요. 마을 왼쪽 위에서 다음 전직까지 남은 성장을 확인해요.','<b>전직</b>은 Lv.20, 40, 60에 열려요. 듀미에서 듀듀미, 튜미를 거쳐 듀미크가 돼요.','<b>스탯</b>에서 포인트를 배분하고 <b>아이템</b>에서 모은 전리품과 소환서를 확인해요.'],
 ['수집','소환과 뽑기를 구분해요','<b>소환</b>에서 몬스터 전용 소환서 1장을 쓰면 30% 확률로 해당 몬스터를 얻어요. 실패하면 조각 2개를 얻어요.','<b>뽑기</b>는 한 번에 1,000 BP예요. 보스 1%, 일반몹 5%, 소환서 35%, 장비 강화 재료 35%, BP 24%예요. 지역과 장비를 골라 뽑을 수 있고 꽝은 없어요.','<b>보스 도감</b>과 <b>몬스터 도감</b>에서 수집 결과를 확인해요. 조작이 낯설면 아래에서 연습해 보세요.']
 ]
 function open(onDone=null){
  if(document.getElementById('villageGuide'))return
  const d=document.createElement('dialog')
  d.id='villageGuide';d.setAttribute('aria-label','듀미의 숲 튜토리얼')
  d.style.cssText='padding:0;width:min(630px,94vw);max-width:94vw;max-height:94dvh;overflow:auto;border:2px solid #c5a464;border-radius:19px;background:linear-gradient(130deg,#1d5845,#082e27);box-shadow:0 18px 72px #001c1cef;color:#fff6dc;touch-action:pan-y'
  const ui=d.appendChild(document.createElement('div')).attachShadow({mode:'open'})
  ui.innerHTML=`<style>
${document.getElementById('fortune-close-skin')?.textContent || ''}

  *{box-sizing:border-box}article{font:600 15px/1.55 Pretendard,system-ui,sans-serif;letter-spacing:-.03em;background:transparent;padding:clamp(13px,4vw,23px);border-radius:16px}
  header,footer,nav,section{display:flex;align-items:center;gap:9px}header,footer{justify-content:space-between}header{position:relative;display:grid;grid-template-columns:minmax(0,1fr) auto;gap:8px;background:transparent;color:#ffe39d;font-size:16px;padding:5px 0 8px;border-bottom:1px solid #d1b67955}header .guide-title{min-width:0;line-height:1.25;word-break:keep-all}header .guide-actions{display:flex;align-items:center;gap:6px;flex:none}button{cursor:pointer;min-height:42px;padding:6px 14px;font:inherit;letter-spacing:inherit;border:1px solid #b6995a;border-radius:10px;background:linear-gradient(#275d4c,#133e35);color:inherit}button:focus-visible{outline:3px solid #86ffe0}button:disabled{opacity:.45;cursor:default}header .guide-close{padding:0;width:44px;min-width:44px;height:44px;min-height:44px;font-size:22px}header .hide{min-height:44px;min-width:0;padding:5px 10px;white-space:nowrap;font-size:13px;font-weight:750;color:#ffedb2;background:#0b3028;border:1px solid #c9aa66;border-radius:8px;text-decoration:none;touch-action:manipulation}nav{gap:5px;margin:12px 0}nav button{padding:0;flex:1;min-height:34px;font-size:13px;border-color:#639380}nav button[aria-current=true],.gold{background:linear-gradient(#fff2ae,#edb448);color:#203425;border-color:#ffe899;font-weight:850}
  main{background:linear-gradient(120deg,#fff6d9,#f8e4b7);color:#173d32;border-radius:12px;padding:15px}section img{width:64px;height:62px;object-fit:contain}h2{font-size:clamp(18px,4.7vw,23px);line-height:1.25;margin:0}small{color:#766134;font-size:12px}p{margin:0;padding:9px 0;border-top:1px solid #a480483d}p:last-child{padding-bottom:0}section{margin-bottom:10px}b{font-weight:850;color:#006046}footer{margin-top:14px}.gold{flex:1}output{display:block;font-size:12px;color:#ffd89a;margin:4px 0}output:empty{display:none}
  @media(max-width:410px),(max-height:520px){article{font-size:14px;padding:12px}main{padding:11px}section img{width:46px;height:46px}nav{margin:8px 0;gap:3px}nav button{font-size:11px}p{padding:7px 0}footer{margin-top:9px}}
  @media(max-height:480px) and (min-width:640px){article{padding:8px}header .guide-actions button{min-height:44px}section img{display:none}section{margin:0}h2{font-size:17px}small{display:none}p{padding:4px}main{padding:7px}nav{margin:4px 0}button{min-height:34px}.end{margin:0}}
  main{padding:10px;overflow:hidden}.quest-colors{display:flex;flex-wrap:wrap;gap:6px 12px;font-size:12px;padding:8px 2px 2px;grid-column:1/-1}.quest-colors b{width:100%}.quest-colors i{display:inline-block;width:9px;height:9px;transform:rotate(45deg);margin-right:6px}
  .scene{position:relative;border-radius:8px;overflow:hidden;background:linear-gradient(#062e3252,#092c2470),url(v2/forest.webp) center 66%/cover,#17534a}
  canvas{display:block;width:100%;aspect-ratio:600/220}
  .track{height:4px;background:#092922}.track i{display:block;background:#ffda76;height:100%;transform-origin:left}
  .cue{display:flex;align-items:center;gap:9px;min-height:58px;padding:7px 0;font-size:14px;line-height:1.35}
  .cue b{flex:none;background:#144d3c;color:#fff1c4;border-radius:7px;padding:6px 10px;font-size:13px}
  .controls{display:flex;align-items:center;gap:6px;margin:0 0 8px}
  .controls button{background:#fff9e6;color:#204c37;font-size:12px;padding:4px 9px;min-height:34px}
  .controls h2{margin-right:auto;font-size:17px}
  summary{cursor:pointer;font-size:13px;color:#35624c;padding:5px 0;border-top:1px solid #97753342}
  details p{font-size:13px;padding:6px 0}
  @media(max-width:510px){.controls h2{font-size:14px}.controls button{padding:3px 6px;font-size:11px}.cue{font-size:13px}.cue b{font-size:11px;padding:6px}nav button{font-size:11px}}
  @media(max-height:520px) and (min-width:600px){article{padding:8px}header,nav button,footer button{min-height:28px;padding:2px;font-size:13px}header .guide-actions button{min-height:44px}nav,footer{margin:3px 0}main{display:grid;grid-template-columns:57% 1fr;gap:5px 10px;padding:6px}.scene{grid-column:1;grid-row:1/4;align-self:center}.controls,.cue,details{grid-column:2;margin:0;flex-wrap:wrap}.controls h2{width:100%;font-size:14px}.cue{font-size:12px;min-height:35px}.cue b{padding:4px;font-size:11px}}
  @media(max-width:390px){header{font-size:13px;gap:5px}header .guide-actions{gap:4px}header .guide-actions .hide{font-size:12px;padding:5px 7px}header .guide-close{width:44px;min-width:44px;height:44px}}
  </style><article><header><strong class="guide-title">✧ 듀미의 숲 튜토리얼</strong><div class="guide-actions"><button type="button" class="hide">다시 보지 않기</button><button type="button" class="guide-close" aria-label="이번만 닫기">×</button></div></header><output role="status" aria-live="polite"></output>
  <nav>${pages.map(p=>'<button>'+p[0]+'</button>').join('')}</nav>
  <main aria-live="polite"></main><footer><button>이전</button><button class="gold"></button></footer>
  </article>`
  const q=s=>ui.querySelector(s),tabs=[...ui.querySelectorAll('nav button')]
  let frame,elapsed=0,playing=false,prev=0,step=-1
  const still=matchMedia('(prefers-reduced-motion: reduce)').matches
  const cues=[
   [['던전','마을에서 던전을 열어요.'],['태초의 숲','초보자의 숲을 선택해요.'],['노멀','아이템을 얻으려면 노멀 이상으로 출발해요.']],
   [['→','오른쪽으로 이동해요.'],['Space × 2','공중에서 한 번 더 눌러 발판에 올라요.'],['↓ + Space','아래 발판으로 내려가요.']],
   [['D','길게 눌러 연속 공격해요.'],['F','모인 적을 한 번에 공격해요.'],['E','MP를 사용해 체력을 회복해요.']],
   [['경고','발밑의 붉은 표시를 확인해요.'],['←','공격이 떨어지기 전에 벗어나요.'],['D','보스가 멈춘 틈에 반격해요.']],
   [['EXP','던전을 깨면 경험치가 쌓여요.'],['Lv.20','첫 전직으로 듀듀미가 돼요.'],['Lv.40 → 60','튜미를 거쳐 듀미크로 성장해요.']],
   [['전용 소환서','1장으로 듀젤리 소환 도전 · 성공률 30%'],['소환 성공 예시','성공하면 몬스터 도감에 등록돼요.'],['뽑기','1,000 BP로 뽑아요. 꽝도 있어요.']]
  ]
  const art={}
  for(const [key,url] of Object.entries({...jobSprites,leaf:'v2/grove/2.webp',bug:'v2/grove/3.webp',boss:'v2/grove/8.webp',ledge:'assets/village/ledge.webp',loot:typeof battleDropArt==='string'?battleDropArt:''})){
   const im=art[key]=new Image()
   im.onload=()=>{if(d.open&&!playing)draw()}
   if(url)im.src=url
  }
  const duration=8400
  let ctx,bar,play,caption,keycap
  function draw(){
   const c=ctx,k=Math.min(2,Math.floor(elapsed/2800)),u=elapsed/2800-k
   const clamp=x=>Math.max(0,Math.min(1,x)),smooth=x=>{x=clamp(x);return x*x*(3-2*x)}
   if(step!==k){step=k;keycap.textContent=cues[i][k][0];caption.textContent=cues[i][k][1]}
   bar.style.transform='scaleX('+elapsed/duration+')'
   c.clearRect(0,0,600,220)
   function sprite(id,x,y,size,flip=false,alpha=1){
    const img=art[id];if(!img?.naturalWidth)return
    const scale=size/Math.max(img.naturalWidth,img.naturalHeight),w=img.naturalWidth*scale,h=img.naturalHeight*scale
    c.save();c.globalAlpha=alpha;c.translate(x,y);if(flip)c.scale(-1,1)
    c.drawImage(img,-w/2,-h,w,h);c.restore()
   }
   function item(n,x,y,s){
    const a=art.loot;if(!a.naturalWidth)return
    const w=a.naturalWidth/5,h=a.naturalHeight/4
    c.drawImage(a,n%5*w,Math.floor(n/5)*h,w,h,x-s/2,y-s/2,s,s)
   }
   function block(x,y,w,h,fill,r=9){
    c.fillStyle=fill;c.beginPath();c.roundRect(x,y,w,h,r);c.fill()
   }
   function badge(str,x,y,active=true){
    c.font='bold 20px Pretendard, sans-serif';c.textAlign='center'
    const w=c.measureText(str).width+30
    block(x-w/2,y-18,w,36,active?'#ffe19a':'#092e2bea')
    c.fillStyle=active?'#133c30':'#fff5db';c.fillText(str,x,y+7)
   }
   function spark(x,y,t,col='#fff3a5'){
    if(t<0||t>1)return
    c.save();c.globalAlpha=1-t;c.fillStyle=col
    for(let a=0;a<12;a++){c.save();c.translate(x+Math.cos(a*2.618)*(12+t*57),y+Math.sin(a*2.618)*(12+t*57));c.rotate(.78);c.fillRect(-4,-4,8,8);c.restore()}
    c.restore()
   }
   function floor(x,y,w){
    if(art.ledge.naturalWidth)c.drawImage(art.ledge,x,y-w*.19,w,w*.51)
   }
   const bob=3*Math.sin(elapsed*.005),hero=(x,y=184,form=0)=>sprite(form,x,y+Math.min(0,bob),78,true)
   for(let j=0;j<3;j++)floor(j*204-8,184,222)
   if(i===0){
    hero(83+135*k+135*smooth(u))
    ;['던전','초보자의 숲','노멀 도전'].forEach((v,j)=>badge(v,120+j*180,53,k===j))
    spark(220+135*k,149,(u-.7)*3)
   }else if(i===1){
    floor(322,100,235)
    if(!k)hero(74+160*smooth(u))
    else if(k===1){const t=clamp(u*1.25);hero(234+t*185,184-84*t-41*Math.abs(Math.sin(t*2*Math.PI)))}
    else hero(419+78*smooth(u),100+84*smooth((u-.18)*2))
   }else if(i===2||i===3){
    const boss=i===3,x=boss?(k===0?250:k===1?250-134*smooth(u*2):116+100*smooth(u*3)):128
    const shoot=boss?k===2&&u>.3:k===0,phase=(u*4)%1
    if(boss){
     sprite('boss',452,184,149)
     if(k===0||k===1&&u<.58){
      c.fillStyle='#ff533aa8';c.beginPath();c.ellipse(250,179,78,12,0,0,7);c.fill();badge('!',250,65)
     }else if(k===1){const t=(u-.58)/.42;block(242,20,16,160,'#ffedac');spark(250,155,t,'#ff963e')}
    }else{
     for(let j=0;j<3;j++)sprite(j===1?'bug':'leaf',327+j*84,182,76,false,k===0?1:k===1?1-smooth((u-.42)*3):0)
     block(56,53,141,14,'#092f27');block(59,56,135*(k===2?.4+.6*smooth(u*2):.4),8,'#ff7662')
     if(k===1)for(const pos of [327,411,495]){sprite('leaf',pos,80+95*smooth(u*3),32,false,1-smooth((u-.42)*3));spark(pos,143,(u-.38)*2)}
     if(k===2){badge('HP +',315,98);spark(x,132,u,'#75ffb6')}
    }
    hero(x+(shoot?6*Math.sin(phase*6.28):0))
    if(shoot){const to=boss?405:300;item(11,x+30+(to-x-30)*phase,148,27);spark(to,148,phase)}
   }else if(i===4){
    const f=k===2?(u<.48?2:3):k
    const xp=k?1:.42+.58*smooth(u)
    block(128,38,344,16,'#082e27');block(132,42,336*xp,8,'#9dffb4')
    sprite(f,300,185+bob,116);badge(['Lv.19','Lv.20','Lv.40','Lv.60'][f],145,121)
    badge(['듀미','듀듀미','튜미','듀미크'][f],459,121,false)
    if(k)spark(300,132,(u-(f===3?.48:0))*2)
   }else{
    hero(106)
    if(k<2){
     const t=k?1:smooth(u)
     item(15,205+t*187,120-51*Math.sin(t*Math.PI),72-60*t)
     sprite('leaf',407,178,100,false,k?1:.42)
     badge(k?'도감 등록':'듀젤리 · 30%',405,48,k===1)
     if(k)spark(405,123,u*1.6)
    }else{
     item(0,224,125,64);badge('1,000 BP',210,56,false)
     if(u<.55)badge('?',424,129+7*Math.sin(u*30))
     else{item(2,424,124,85);badge('BP 획득 예시',424,55);spark(424,125,(u-.55)*2)}
    }
   }
  }
  function tick(now){
   elapsed=Math.min(duration,elapsed+(prev?Math.min(80,now-prev):0));prev=now;draw()
   if(elapsed>=duration){playing=false;play.textContent='다시 재생';return}
   frame=requestAnimationFrame(tick)
  }
  function toggle(){
   cancelAnimationFrame(frame);playing=!playing;prev=0
   if(elapsed>=duration)elapsed=0
   play.textContent=playing?'일시정지':'재생'
   if(playing)frame=requestAnimationFrame(tick)
  }
  let i=0
  function paint(n){
   i=n
   tabs.forEach((b,k)=>b.setAttribute('aria-current',String(k===i)))
   const [topic,title,...tips]=pages[i]
   cancelAnimationFrame(frame);playing=false;elapsed=0;step=-1
   q('main').innerHTML='<div class="controls"><h2>'+title+'</h2><button class="play">재생</button><button class="restart">처음부터</button></div><div class="scene"><canvas width="1200" height="440" aria-label="'+topic+' 시범"></canvas><div class="track"><i></i></div></div><div class="cue"><b></b><span></span></div><details><summary>'+(i===5?'소환·뽑기 확률 보기':'자세히 보기')+'</summary>'+tips.map(t=>'<p>'+t+'</p>').join('')+'</details>'
   if(i===0){
    const legend=document.createElement('div');legend.className='quest-colors';legend.innerHTML='<b>퀘스트 표시</b><span><i style="background:#168951"></i>초록 · 새 퀘스트</span><span><i style="background:#737d77"></i>회색 · 진행 중</span><span><i style="background:#dca02b"></i>금색 · 보상 받기</span>';q('main').append(legend)
   }
   ctx=q('canvas').getContext('2d');ctx.scale(2,2)
   play=q('.play');bar=q('.track i');caption=q('.cue span');keycap=q('.cue b')
   play.onclick=toggle
   q('.restart').onclick=()=>{elapsed=0;playing=false;toggle()}
   draw();if(!still)toggle()
   q('footer button').disabled=i===0;q('.gold').textContent=i===pages.length-1?(typeof onDone==='function'?'첫 퀘스트 받기':'마을로 가기'):'다음'
  }
  d.addEventListener('close',()=>cancelAnimationFrame(frame))
  const close=()=>{if(!d.open)return;cancelAnimationFrame(frame);dismissed=true;d.close();d.remove();if(typeof onDone==='function')onDone()}
  q('.guide-close').onclick=close;d.oncancel=e=>{e.preventDefault();close()}
  tabs.forEach((b,k)=>b.onclick=()=>paint(k))
  q('footer button').onclick=()=>paint(i-1)
  q('.gold').onclick=()=>i===pages.length-1?close():paint(i+1)
  q('.hide').onclick=()=>{
   try{localStorage.setItem(key,'1');close()}
   catch{q('output').textContent='브라우저에 설정을 저장할 수 없어요.'}
  }
  d.onkeydown=e=>{e.stopPropagation();if(e.key==='ArrowRight'&&i<pages.length-1)paint(i+1);if(e.key==='ArrowLeft'&&i)paint(i-1)}
  paint(0);document.body.append(d);d.showModal()
 }
 function mount(){
  const settings=document.getElementById('gameSettings')
  if(settings&&!settings.querySelector('#guideReplay')){
   const b=document.createElement('button');b.id='guideReplay';b.type='button';b.textContent='튜토리얼 다시 보기'
   b.style.cssText='width:100%;padding:10px;background:#155741;color:#ffebac;border:1px solid #bd9d5a;border-radius:9px;font-weight:700'
   settings.querySelector('.settings-body')?.append(b)
   const update=()=>{b.hidden=mode!=='ready'}
   new MutationObserver(update).observe(settings,{attributes:true,attributeFilter:['open']})
   b.onclick=()=>{settings.close();open()}
  }
  clearTimeout(timer)
  function tryOpen(){
   if(records.firstForestQuest==='active'||records.firstForestQuest==='done'||records.firstForestGuideDone||(!records.totalRuns&&!records.runs?.length))return
   if(dismissed||mode!=='ready'||hidden()||document.getElementById('villageGuide'))return
   if(!window.__dumiTownEntered||window.__dumiTownArriving||(typeof hasTownLevelUp==='function'&&hasTownLevelUp())||window.DumiSave?.isBusy()||window.DumiSave?.isRestoring?.()||document.querySelector('dialog[open]:not(#dialog)')){timer=setTimeout(tryOpen,350);return}
   open()
  }
  timer=setTimeout(tryOpen,150)
 }
 return {mount,open,questReady:()=>dismissed||hidden(),nextVisit(){dismissed=false}}
})()
