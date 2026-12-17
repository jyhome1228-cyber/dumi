// Additional patterns use the simulation clock and ground-plane coordinates.
function createBossPressure({fx,hero,wreck,node,me,dist,shoot,hurt,impact,root,stage}){
 let owner=null,phase=0,next=0,sequence=0;
 const pending=[],caption=node('pressure-tip',root);
 caption.hidden=true;
 const tier=wreck?2:Math.min(4,Math.floor(stage/5));
 const tint=wreck?'#ffc47e':['#ffb75c','#99eaff','#ffc367','#ef94ff','#91eaff'][tier];
 const damage=wreck?16:stage===0?10:12+tier*1.5;
 function clear(){
  for(const q of pending)q.el.remove();
  pending.length=0;caption.hidden=true
 }
 function mark(p,r,delay,kind,angle=0){
  const el=node('pressure-zone '+kind);
  Object.assign(el.style,{left:p.u+'px',top:p.v+'px',width:2*r+'px',height:2*r/1.32+'px'});
  el.style.setProperty('--tint',tint);
  el.innerHTML='<i></i><b></b>';
  if(kind==='fan')el.firstChild.style.transform='scaleY(.758) rotate('+Math.atan2(Math.sin(angle)*1.32,Math.cos(angle))+'rad)';
  pending.push({el,u:p.u,v:p.v,r,kind,angle,start:elapsed,at:elapsed+delay})
 }
 function cast(b){
  const kind=sequence++%(hero?3:2);
  const late=phase>=2;
  const wind=hero?.96:1.22;
  caption.hidden=false;
  if(kind===0){
   caption.textContent='추적 낙인 · 원 밖으로 이동';
   mark(me,hero?127:110,wind,'seal');
   if(late||hero){
    const angle=Math.atan2((me.v-b.v)*1.32,me.u-b.u);
    for(const side of [-1,1])mark({u:me.u-side*202*Math.sin(angle),v:me.v+side*153*Math.cos(angle)},95,wind+.32,'seal')
   }
  }else if(kind===1){
   caption.textContent='부채꼴 탄막 · 옆으로 피하거나 점프';
   mark(b,118,wind,'fan',Math.atan2(me.v-b.v,me.u-b.u))
  }else{
   caption.textContent='연쇄 폭발 · 중심을 피한 뒤 안으로';
   mark(me,132,wind,'seal');
   mark(me,330,wind+1.03,'ring')
  }
  window.DumiAudio?.play('pressure-warning')
 }
 return function tick(b){
  const live=b&&b.hp>0&&b.el.isConnected?b:null;
  const current=live?.engine?.phase||Number(live?.el.dataset.phase)||((live&&live.hp<live.maxHp*.5)?2:1);
  if(owner!==live||phase!==current){
   clear();
   if(owner!==live)sequence=0;
   owner=live;phase=current;next=elapsed+(hero?3.6:5.2)
  }
  if(!live)return;
  if(elapsed<Math.max(b.introUntil||0,b.rebirthUntil||0,b.companionStunUntil||0)||b.engine?.active?.attack.ultimate){
   clear();next=Math.max(next,elapsed+1.1);return
  }
  // Never force the player out of a mandatory refuge, including one spawned mid-windup.
  if((pending.length||elapsed>=next)&&root.querySelector('.wreck-safe,.gorge-mark.haven,.depth-zone.refuge,.depth-zone.haven,.depth-zone.sweep,.depth-zone.dash')){
   clear();next=Math.max(next,elapsed+.65);return
  }
  if(!pending.length&&elapsed>=next&&!b.wind&&!b.charging&&!(elapsed<b.charge)&&!root.querySelector('.depth-zone.burst')){
   cast(b);next=elapsed+(hero?6.6:9.2)-tier*.32-(phase-1)*.42
  }
  for(let i=pending.length-1;i>=0;i--){
   const q=pending[i],t=elapsed-q.at;
   if(q.kind==='ring'){fx.ring(q.u,q.v,156);fx.ring(q.u,q.v,q.r);if(t>=0)fx.ring(q.u,q.v,156+(q.r-156)*Math.min(1,t/.32))}
   if(q.kind==='fan'&&t<0)fx.ring(q.u,q.v,20+70*Math.min(1,-t))
   if(q.kind==='seal')DumiKinetic.paint(q.el,'seal',t,.32,wreck?(root.classList.contains('ooze')?'slime':root.classList.contains('factory')?'iron':root.classList.contains('gorge')?'stone':'sea'):DumiKinetic.region(stage));
   if(t<0){q.el.style.setProperty('--fill',1+t/(q.at-q.start));continue}
   if(!q.fired){
    q.fired=true;q.el.classList.add('fired');
    if(q.kind==='fan'){
     const count=hero?9:5;
     for(let j=0;j<count;j++){
      const angle=Math.atan2(Math.sin(q.angle)*1.32,Math.cos(q.angle))+(j-(count-1)/2)*(hero?.21:.32);
      shoot({...q,big:true},{u:q.u+Math.cos(angle),v:q.v+Math.sin(angle)/1.32},true,damage)
     }
    }else{
     impact(q,tint);
     const d=dist(me,q);
     if(q.kind==='ring'?d>=156&&d<=q.r:d<q.r)hurt(damage+3)
    }
   }
   if(t>.32){q.el.remove();pending.splice(i,1)}
  }
  if(!pending.length)caption.hidden=true
 }
}
