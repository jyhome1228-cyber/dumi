function openTutorial(){return forestGuide.open()}
const forestGuide=(()=>{
 const key='dumi.hideVillageGuide'
 let dismissed=false,timer
 function hidden(){try{return localStorage.getItem(key)==='1'}catch{return false}}
 const chapters=[
 ['첫 모험','듀베리의 편지','배달부 <b>듀베리</b>의 의뢰 「도착하지 못한 편지」를 수락해요. 첫 목적지는 <b>1-1 새싹의 오솔길</b>이에요.','필드몬스터 <b>15마리</b>를 모두 물리치고 <b>모험 종료하기</b>를 눌러요. 마을로 돌아가 듀베리에게 의뢰 보상을 받아요.','다음 길은 하단 <b>모험</b> 메뉴에서 선택해요. 1-2와 1-3을 지나면 1-4에 수호자 듀포레온이 기다려요.'],
 ['이동','이단 점프','<b>← →</b>로 이동하고 <b>Space</b>, <b>Z</b> 또는 <b>↑</b>로 점프해요. 공중에서 한 번 더 누르면 이단 점프가 돼요.','높은 발판에서 <b>↓ + Space</b>를 누르면 아래층으로 내려가요.','모바일은 왼쪽 스틱으로 움직여요. 오른쪽 점프 버튼을 공중에서 한 번 더 눌러 보세요.'],
 ['전투','공격과 회복','<b>D</b> 또는 모바일 <b>공격</b> 버튼을 길게 눌러요. 자동 사냥을 켜면 적을 따라가며 공격해요.','<b>F</b>는 보스 도감에서 장착한 <b>궁극기</b>예요. 미장착 상태에서는 사용할 수 없어요. 장착하면 모바일에도 궁극기 버튼이 나타나요.','<b>E</b>로 MP를 써서 회복해요. PC는 <b>회복 AUTO</b>, 모바일은 <b>자동 회복</b>을 켜 두면 체력이 낮아질 때 회복해요.'],
 ['보스전','공격 신호 읽기','1-2 이끼빛 산책로에서 중간 보스 <b>듀모르</b>를 만나요. 1-4 숲의 수호지까지 가면 <b>듀포레온</b>이 나타나요.','바닥에 경고 표시가 생기면 옆으로 빠져나오세요. 낮게 오는 파동은 점프로 넘어요.','폭발 전에 안전 지대가 나타나면 안으로 이동하세요. 보스의 공격이 끝난 틈에 다가가 반격해요.'],
 ['성장','레벨과 전직','모험에서 경험치와 BP를 모아요. 마을 왼쪽 위에서 다음 전직까지 남은 경험치를 확인해요.','<b>전직</b>은 Lv.20, 40, 60에 열려요. 듀미에서 듀듀미, 튜미를 거쳐 듀미크가 돼요.','<b>스탯</b>에서 포인트를 배분하고 <b>아이템</b>에서 모은 전리품과 소환서를 확인해요.'],
 ['수호자','궁극기 장착','<b>1-4 숲의 수호지</b>를 처음 완료하면 듀포레온의 궁극기를 쓸 수 있어요. 이지에서도 만날 수 있어요.','마을 하단의 <b>보스 도감</b>에서 듀포레온을 선택하고 <b>궁극기 장착</b>을 눌러요. 다른 수호자를 선택해 바꿀 수도 있어요.','적이 가까이 오면 <b>F</b> 또는 모바일 <b>궁극기</b> 버튼을 눌러요. MP가 충분하고 재사용 대기시간이 끝나야 해요.','<b>소환</b>은 몬스터 전용 소환서를 사용해요. <b>뽑기</b>는 BP를 사용해요. 보상과 확률은 각 메뉴에서 확인할 수 있어요.']
 ]
 function open(onDone=null){
  if(document.getElementById('villageGuide'))return
  // Keep the complete six demonstrations available in Settings.
  const first=typeof onDone==='function'
  const pages=first?chapters.slice(0,3):chapters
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
  @media(max-height:520px) and (min-width:500px){article{padding:8px}header,nav button,footer button{min-height:28px;padding:2px;font-size:13px}header .guide-actions button{min-height:44px}nav,footer{margin:3px 0}main{display:grid;grid-template-columns:57% 1fr;gap:5px 10px;padding:6px}.scene{grid-column:1;grid-row:1/4;align-self:center}.controls,.cue,details{grid-column:2;margin:0;flex-wrap:wrap}.controls h2{width:100%;font-size:14px}.cue{font-size:12px;min-height:35px}.cue b{padding:4px;font-size:11px}}
  @media(max-width:390px){header{font-size:13px;gap:5px}header .guide-actions{gap:4px}header .guide-actions .hide{font-size:12px;padding:5px 7px}header .guide-close{width:44px;min-width:44px;height:44px}}
  article{word-break:keep-all;overflow-wrap:anywhere}
  .cue span{flex:1;min-width:0}.controls h2{min-width:0}
  .tip{color:#164837;font-size:13px;line-height:1.45;padding:8px 0}
  .guide-title{display:flex;align-items:center;gap:7px}.step{font-size:12px;color:#fff6dc}
  .skip{background:transparent;color:#ffedb2;border-color:transparent;font-size:13px;margin-left:auto}
  footer .gold{flex:1;line-height:1.3}
  @media(max-width:420px){header .guide-title{font-size:13px}footer button{padding:6px 8px;font-size:13px}.controls{gap:4px}.controls h2{font-size:14px}.controls button{min-height:38px}.step{font-size:11px}nav button{min-height:36px}.quest-colors{gap:4px 8px}.tip{font-size:12px}}
  @media(max-height:520px) and (min-width:500px){main{grid-template-columns:50% 1fr}.scene{grid-row:1/5}.tip{grid-column:2;font-size:12px;padding:2px 0}.quest-colors{padding:0}.quest-colors b{width:auto}.cue{flex-wrap:nowrap}header{padding:0}.controls h2{width:auto}.controls button{padding:3px 5px}footer button{min-height:36px}}
  @media(max-width:360px) and (max-height:610px){article{padding:8px}nav{margin:5px 0}.quest-colors{padding:3px 0 0}.tip{padding:5px 0}.cue{min-height:48px}footer{margin-top:5px}}
  @media(max-height:355px) and (min-width:500px){article{padding:5px}main{padding:4px;gap:2px 8px}.quest-colors{display:none}.controls button{min-height:29px}.controls h2{font-size:13px}.cue{padding:3px 0}.scene{grid-row:1/5}summary{padding:3px 0}.controls{flex-wrap:nowrap}header .guide-actions button{min-height:36px;height:36px}footer button{min-height:34px}}
  nav button{flex:1}footer .gold{background:linear-gradient(#ffedba,#e6bd6b);color:#39280f}
  @media(min-height:540px){footer button,nav button{min-height:44px}}
  </style><article><header><strong class="guide-title">${first?'첫 모험':'모험 안내'} <span class="step"></span></strong><div class="guide-actions"><button type="button" class="hide">다시 보지 않기</button><button type="button" class="guide-close" aria-label="이번만 닫기">×</button></div></header><output role="status" aria-live="polite"></output>
  <nav>${pages.map(p=>'<button>'+p[0]+'</button>').join('')}</nav>
  <main aria-live="polite"></main><footer><button>이전</button><button class="skip">건너뛰기</button><button class="gold"></button></footer>
  </article>`
  const q=s=>ui.querySelector(s),tabs=[...ui.querySelectorAll('nav button')]
  let frame,elapsed=0,playing=false,prev=0,step=-1
  const still=matchMedia('(prefers-reduced-motion: reduce)').matches
  const mobile=matchMedia('(pointer: coarse)').matches
  const skill=DumiUltimates.get('0')
  const current=DumiGuardians.current(records)
  const equipped=current&&DumiGuardians.ultimate(current)
  const cues=[
   [['듀베리','「도착하지 못한 편지」 의뢰를 수락해요.'],['모험','1-1 새싹의 오솔길에서 필드몬스터 15마리를 물리쳐요.'],['보상','모험을 종료하고 마을에서 듀베리에게 100 BP와 재료를 받아요.']],
   [[mobile?'스틱':'→','오른쪽으로 이동해요.'],[mobile?'점프 × 2':'Space × 2','공중에서 한 번 더 눌러 발판에 올라요.'],[mobile?'스틱 아래':'↓ + Space','아래 발판으로 내려가요.']],
   [[mobile?'공격':'D','길게 눌러 연속 공격해요.'],['범위 공격','자동 사용을 켜면 가까운 적들을 함께 공격해요.'],[mobile?'자동 회복':'E',mobile?'자동 회복을 켜면 체력이 낮을 때 MP를 써서 회복해요.':'E 키로 회복하거나 회복 AUTO를 켜 두세요.']],
   [['경고','발밑의 붉은 표시를 확인해요.'],[mobile?'스틱':'←','공격이 떨어지기 전에 벗어나요.'],[mobile?'공격':'D','보스가 멈춘 틈에 반격해요.']],
   [['EXP','모험을 하면서 경험치를 쌓아요.'],['Lv.20','첫 전직으로 듀듀미가 돼요.'],['Lv.40 → 60','튜미를 거쳐 듀미크로 성장해요.']],
   [['1-4','숲의 수호지를 완료하고 듀포레온의 궁극기를 확인해요.'],['보스 도감','듀포레온을 선택하고 궁극기 장착을 눌러요.'],[mobile?'궁극기':'F',skill.name+' · MP '+skill.cost+' · 재사용 '+skill.cooldown+'초']]
  ]
  const art={}
  for(const [key,url] of Object.entries({...jobSprites,berry:'assets/village/forest-npc0.webp?v=1',leaf:'v2/grove/2.webp',bug:'v2/grove/3.webp',boss:'v2/grove/8.webp',ledge:'assets/village/ledge.webp',loot:typeof battleDropArt==='string'?battleDropArt:''})){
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
    const x=[100,300,500][k]
    ;['의뢰 수락','모험 · 1-1','보상 받기'].forEach((v,j)=>badge(v,100+j*200,41,k===j))
    sprite('berry',100,182,86)
    sprite('leaf',300,182,77,false,k===1?1-smooth((u-.46)*4):1)
    sprite('berry',503,182,86,true)
    hero(30+200*k+41*smooth(u))
    if(k===1){item(11,x-39+37*smooth(u*2),134,28);spark(x,139,(u-.45)*2)}
    else if(!k)badge('!',100,82,false)
    else{badge('+100 BP',495,81);spark(501,116,(u-.4)*2)}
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
    if(k<2){
     const shine=k?smooth(u*2):0
     sprite('boss',300,189+bob,126+shine*10)
     badge(k?'보스 도감 · 궁극기 장착':'1-4 · 듀포레온',300,32)
     spark(300,114,u*1.5)
    }else{
     hero(85)
     sprite('boss',174,175,110,true)
     badge(skill.name,300,37)
     for(let j=0;j<3;j++){
      const x=301+j*91,t=clamp((u-.1-j*.17)*5)
      sprite(j===1?'bug':'leaf',x,181-Math.sin(t*Math.PI)*13,74)
      if(t>0&&t<1){block(x-6,70+82*t,12,30,'#ffeda2');spark(x,152,(t-.5)*2,'#d3ff8a')}
     }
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
   q('main').innerHTML='<div class="controls"><h2>'+title+'</h2><button class="play">재생</button><button class="restart">처음부터</button></div><div class="scene"><canvas width="1200" height="440" aria-label="'+topic+' 시범"></canvas><div class="track"><i></i></div></div><div class="cue"><b></b><span></span></div><details><summary>자세히 보기</summary>'+tips.map(t=>'<p>'+t+'</p>').join('')+'</details>'
   q('.step').textContent=(i+1)+' / '+pages.length
   const tip=[
    '<b>1-1 새싹의 오솔길</b> · 15마리 처치 후 모험 종료하기',
    mobile?'왼쪽 스틱으로 이동하고 오른쪽 점프 버튼을 눌러요.':'← → 이동 · Space 점프 · 공중에서 한 번 더 점프',
    first?(mobile?'공격 버튼을 길게 누르거나 자동 사냥을 켜세요.':'D 키를 길게 누르세요. 체력이 낮으면 E 키로 회복해요.'):equipped?'<b>'+(mobile?'궁극기':'F 키')+' · '+current.name+'</b>　'+equipped.name+' · MP '+equipped.cost:'<b>궁극기 미장착</b> · 보스 도감에서 장착하면 '+(mobile?'궁극기 버튼이 나타나요.':'F 키를 사용할 수 있어요.'),
    '<b>1-2 듀모르</b>를 지나 <b>1-4 듀포레온</b>에게 도전해요.',
    '마을의 <b>전직</b> 메뉴에서 다음 모습을 확인해요.',
    '<b>보스 도감</b>에서 장착한 뒤 적이 가까울 때 <b>'+(mobile?'궁극기 버튼을':'F 키를')+'</b> 눌러요.'
   ][i]
   q('details').insertAdjacentHTML('beforebegin','<p class="tip">'+tip+'</p>')
   q('.skip').hidden=typeof onDone!=='function'||i===pages.length-1
   if(i===0){
    const legend=document.createElement('div');legend.className='quest-colors';legend.innerHTML='<b>퀘스트 표시</b><span><i style="background:#168951"></i>초록 · 새 퀘스트</span><span><i style="background:#737d77"></i>회색 · 진행 중</span><span><i style="background:#dca02b"></i>금색 · 보상 받기</span>';q('main').append(legend)
   }
   ctx=q('canvas').getContext('2d');ctx.scale(2,2)
   play=q('.play');bar=q('.track i');caption=q('.cue span');keycap=q('.cue b')
   play.onclick=toggle
   q('.restart').onclick=()=>{elapsed=0;playing=false;toggle()}
   draw();if(!still)toggle()
   q('footer button').disabled=i===0;q('.gold').textContent=i===pages.length-1?(typeof onDone==='function'?'첫 의뢰 보기':'마을로 가기'):'다음'
   d.scrollTop=0
  }
  d.addEventListener('close',()=>cancelAnimationFrame(frame))
  const close=()=>{if(!d.open)return;cancelAnimationFrame(frame);dismissed=true;d.close();d.remove();if(typeof onDone==='function')onDone()}
  q('.skip').onclick=close
  q('.guide-close').onclick=close;d.oncancel=e=>{e.preventDefault();close()}
  tabs.forEach((b,k)=>b.onclick=()=>paint(k))
  q('footer button').onclick=()=>paint(i-1)
  q('.gold').onclick=()=>i===pages.length-1?close():paint(i+1)
  q('.hide').onclick=()=>{
   try{localStorage.setItem(key,'1');close()}
   catch{q('output').textContent='설정을 저장할 수 없어요. 닫기를 눌러 계속해 주세요.'}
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
