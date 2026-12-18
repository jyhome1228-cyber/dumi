// Shared, non-interactive encounter VFX. All actor transforms remain owned by gameplay.
const DumiEncounter=(()=>{
 const g=()=>document.getElementById('game');
 const timers=new Set();
 const later=(fn,ms)=>{const t={fn,left:ms/1000};timers.add(t);return t};
 function tick(dt){for(const t of timers){t.left-=dt;if(t.left<=0){timers.delete(t);t.fn()}}}
 function ensure(){const game=g();if(!game.querySelector('.encounter-shade')){const shade=document.createElement('div');shade.className='encounter-shade';shade.setAttribute('aria-hidden','true');game.prepend(shade)}}
 function effects(at,vertical,color,heavy=false){ensure();const game=g(),px=Math.max(.07,Math.min(.93,at))*100,py=Math.max(.12,Math.min(.92,vertical))*100;
  for(const type of ['ripple','dust','flare']){const el=document.createElement('div');el.className='encounter-'+type;el.setAttribute('aria-hidden','true');el.style.setProperty('--encounter-color',color||'#f7dda0');
   if(type==='flare'){el.style.setProperty('--flare-x',px+'%')}else{el.style.left=px+'%';el.style.top=py+'%'}
   if(type==='dust'){for(let i=0;i<(heavy?20:12);i++){const p=document.createElement('i'),angle=i*2.39996,r=28+Math.random()*(heavy?124:68);p.style.setProperty('--dx',Math.cos(angle)*r+'px');p.style.setProperty('--dy',(-25-Math.abs(Math.sin(angle))*r)+'px');p.style.setProperty('--s',(3+Math.random()*7)+'px');p.style.setProperty('--delay',Math.random()*.18+'s');p.style.setProperty('--rot',(i%2?-1:1)*120+'deg');p.style.setProperty('--r',i%3?'50%':'2px');el.append(p)}}
   game.append(el);later(()=>el.remove(),1550)}
 }
 function entrance(b,at,vertical,final=false){ensure();const game=g();game.classList.remove('encounter-transition');game.classList.toggle('encounter-final',final);b.el.classList.add('encounter-emerge');effects(at,vertical,b.c.hex,final);window.DumiAudio?.play(final?'final-arrival':'boss-arrival');later(()=>b.el.classList.remove('encounter-emerge'),1280)}
 function defeat(b,at,vertical,heavy=false){ensure();b.el.classList.remove('boss-hurt','encounter-emerge','boss-aiming');if(b.motionKind)battleDepth.fall(b);else b.el.classList.add('encounter-break');effects(at,vertical,b.c.hex,heavy);window.DumiAudio?.play(heavy?'boss-fall':'machine-break');later(()=>b.el.remove(),1430)}
 function phase(b,at,vertical,final){ensure();g().classList.toggle('encounter-final',!!final);effects(at,vertical,b.c.hex,!!final);window.DumiAudio?.play(final?'final-arrival':'boss-phase')}
 function ship(on){const game=g(),el=document.getElementById('shipEvent');ensure();if(on){game.classList.add('ship-warning');el.classList.remove('encounter-ship-exit');el.classList.add('encounter-ship-enter');window.DumiAudio?.setEncounter('ship');window.DumiAudio?.play('ship-arrival')}else if(game.classList.contains('ship-warning')||el.classList.contains('encounter-ship-enter')||el.classList.contains('encounter-ship-exit')){game.classList.remove('ship-warning');el.classList.remove('encounter-ship-enter','encounter-ship-exit');window.DumiAudio?.setEncounter('')}}
 function reset(){const game=g();game.classList.remove('encounter-final','encounter-transition');timers.clear();game.querySelectorAll('.encounter-dust,.encounter-ripple,.encounter-flare,.encounter-break').forEach(e=>e.remove());ship(false)}
 return {entrance,defeat,phase,ship,reset,effects,tick}
})();

// One cue per boss identity, even when the HUD refreshes or a phase changes.
const battleCues=(()=>{
 let current=null,banner=null;
 function dismiss(){clearTimeout(banner?.fallback);banner?.remove();banner=null}
 function announce(title,detail,won=false){
  dismiss();
  const el=document.createElement('div');
  el.className='battle-cue'+(won?' won':'');
  el.setAttribute('role','status');
  const caption=document.createElement('small'),heading=document.createElement('strong');
  caption.textContent=detail;heading.textContent=title;
  el.append(caption,heading);
  el.addEventListener('animationend',event=>{
   if(event.target===el&&banner===el)dismiss()
  });
  document.getElementById('game').append(el);banner=el;
  el.fallback=setTimeout(()=>{if(banner===el)dismiss()},4000)
 }
 function sync(target,name,playSound=true){
  if(current===target)return;
  current=target;
  const game=document.getElementById('game');
  game.classList.toggle('battle-active',!!target);
  window.DumiAudio?.setBoss(!!target);
  if(!target){dismiss();return}
  if(playSound)window.DumiAudio?.play('boss-arrival');
  announce(name,'보스 출현')
 }
 function reset(){sync(null);dismiss()}
 function victory(label){
  reset();
  announce('클리어!',label,true);
  window.DumiAudio?.play('win')
 }
 return {sync,reset,victory,active:()=>!!current}
})();
