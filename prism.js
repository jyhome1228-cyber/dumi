// Presentation only. Both entry points save the completed draw before playing this scene.
const prism=(()=>{
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const art='assets/crystal.webp',num=n=>n.toLocaleString('ko-KR');
 const character=c=>DumiCollection.image(c.stage,1,c.color);
 const halo='<svg class="pr-orbit" viewBox="-145 -145 290 290" aria-hidden="true"><g fill="none" stroke="currentColor"><circle r="115" opacity=".42"/><circle r="121" stroke-dasharray="1 7"/><path d="M-133 0Q0 -240 133 0Q0 240 -133 0Z" opacity=".27"/>'+
 Array.from({length:8},(_,i)=>'<path transform="rotate('+i*45+')" d="M0 -134 L5 -118 0 -107 -5 -118Z" fill="#ffe8a0"/>').join('')+'</g></svg>';
 const stars=Array.from({length:24},(_,i)=>'<i style="--x:'+(3+i*37%94)+'%;--y:'+(4+i*59%88)+'%;--d:-'+i*.31+'s;--w:'+(3+i%5*2)+'px"></i>').join('');
 const shards=Array.from({length:16},(_,i)=>'<i style="--a:'+i*22.5+'deg;--r:'+(83+i%5*16)+'px"></i>').join('');
 function theatre(actors='',breaking=false){
  return '<div aria-hidden="true" class="pr-scene"><div class="pr-stars">'+stars+'</div>'+halo+'<div class="pr-plinth"></div>'+(actors||'<img class="pr-gem" src="'+art+'" alt="">')+(breaking?'<div class="pr-split">'+shards+'</div>':'')+'</div>'
 }
 function mount(panel,cls,body){
  panel.innerHTML='<section class="pr-stage '+cls+'" aria-live="polite">'+body+'</section>';
  panel.scrollTop=0;
  panel.querySelector('button')?.focus({preventScroll:true})
 }
 function intro(panel,n){
  mount(panel,'pr-start',theatre()+'<div class="pr-copy"><small>숲의 보물</small><h1>듀미의 수정체 <em>'+num(n)+'개</em></h1><p>수정체를 녹여 잠든 듀미를 깨워 보세요.</p><div class="pr-chance">다음 구출 '+DumiCollection.chance(records)+'% · 실패 시 생명의 가루 +1, 확률 +15%p</div></div><div class="pr-actions"><button class="pr-main" id="meltCrystal">모두 개봉하기</button><button class="pr-later" id="skipCrystal">나중에 개봉</button></div>');
  panel.querySelector('#meltCrystal').onclick=meltCrystal;
  panel.querySelector('#skipCrystal').onclick=leaveCrystal
 }
 function opening(panel,batch,done){
  const order=sorted(batch);
  for(const c of order.slice(0,3)){const im=new Image();im.src=character(c)}
  mount(panel,'pr-opening',theatre('',true)+'<div class="pr-copy"><small>수정체 '+num(batch.opened)+'개</small><h1>수정체가 녹고 있어요</h1></div><button class="pr-later" type="button">연출 건너뛰기</button>');
  const scene=panel.firstElementChild;
  let played=false;
  function finish(){
   if(played||!scene.isConnected)return;
   played=true;clearTimeout(timer);done()
  }
  const timer=setTimeout(finish,reduced.matches?140:2050);
  scene.querySelector('button').onclick=finish;
  window.DumiAudio?.play('prism-open')
 }
 function sorted(batch){
  return [...batch.items].sort((a,b)=>Number(b.rare)-Number(a.rare)||Number(a.duplicate)-Number(b.duplicate)||b.stage-a.stage)
 }
 function result(panel,batch,back){
  const list=sorted(batch),rare=list.some(c=>c.rare),alive=batch.alive;
  const actors=list.slice(0,3).map((c,i)=>'<div class="pr-actor a'+i+'"><img alt="" src="'+character(c)+'"></div>').join('');
  const title=alive?'듀미 <em>'+num(alive)+'마리</em>를 구출했어요':'이번에는 구출하지 못했어요';
  const cards=list.map((c,i)=>'<div class="pr-card'+(c.rare?' rare':'')+'" style="--delay:'+Math.min(600,i*95+230)+'ms"><img src="'+character(c)+'" alt=""><div><b>'+c.name+'</b><span>'+(c.rare?'희귀 · ':'')+(!c.duplicate?'첫 구출 · ':'')+'보유 '+num(c.count)+'마리</span></div><strong>×'+num(c.quantity)+'</strong></div>').join('');
  mount(panel,'pr-result'+(rare?' pr-rare':'')+(alive?'':' pr-empty'),theatre(actors)+'<div class="pr-copy"><small>'+(rare?'희귀 듀미 구출':'수정체 개봉 결과')+'</small><h1>'+title+'</h1><div class="pr-summary">개봉 '+num(batch.opened)+'개　·　구출 성공 '+num(alive)+'마리　·　실패 '+num(batch.failed)+'개</div><p>생명의 가루 +'+batch.failed+' · 보유 '+num(batch.dust)+'개 · 다음 구출 '+batch.nextChance+'%</p></div>'+(cards?'<div class="pr-cards" tabindex="0" aria-label="구출한 듀미">'+cards+'</div>':'<div class="pr-again">마을 재화함에서 가루 5개로 듀미 한 마리를 구출할 수 있어요.</div>')+'<div class="pr-actions"><button class="pr-main" id="doneCrystal">돌아가기</button></div>');
  panel.querySelector('#doneCrystal').onclick=back;
  window.DumiAudio?.play(rare?'prism-rare':alive?'prism-rescue':'prism-quiet')
 }
 function challenge(parent,batch){
  const modal=document.createElement('dialog');modal.className='pr-modal';modal.setAttribute('aria-label','수정체 개봉');
  document.body.append(modal);modal.showModal();
  const back=()=>modal.close();
  modal.onclose=()=>{modal.remove();parent.querySelector('[data-menu]')?.focus()};
  modal.addEventListener('cancel',e=>{if(modal.querySelector('.pr-opening')){e.preventDefault();modal.querySelector('button').click()}});
  modal.addEventListener('keydown',e=>e.stopPropagation(),true);
  opening(modal,batch,()=>result(modal,batch,back))
 }
 return {intro,opening,result,challenge}
})();

// The same light direction is used on SVG paths and transparent bitmap sprites.
// Composite atop the original alpha so the silhouette and transparent holes stay intact.
(()=>{
 const ns='http://www.w3.org/2000/svg';
 const svg=document.createElementNS(ns,'svg');
 svg.setAttribute('width',0);svg.setAttribute('height',0);svg.setAttribute('aria-hidden','true');
 svg.style.cssText='position:absolute;pointer-events:none;overflow:hidden';
 const paint='<svg xmlns="'+ns+'" width="256" height="256" viewBox="0 0 256 256"><defs><radialGradient id="l" cx=".33" cy=".24" r=".83"><stop stop-color="#fffad8" stop-opacity=".28"/><stop offset=".36" stop-color="#ffffef" stop-opacity=".025"/><stop offset=".58" stop-color="#1d325c" stop-opacity=".025"/><stop offset=".9" stop-color="#152047" stop-opacity=".26"/><stop offset="1" stop-color="#082138" stop-opacity=".32"/></radialGradient></defs><rect width="256" height="256" fill="url(#l)"/></svg>';
 svg.innerHTML='<defs><filter id="dumi-light" color-interpolation-filters="sRGB" x="0" y="0" width="100%" height="100%"><feImage preserveAspectRatio="none" href="data:image/svg+xml,'+encodeURIComponent(paint)+'" result="light"/><feComposite in="light" in2="SourceGraphic" operator="atop"/></filter></defs>';
 document.body.append(svg)
})();
