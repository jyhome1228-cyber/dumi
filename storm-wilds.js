function stormCover(){
 return '<svg viewBox="0 0 160 130"><path fill="#101e36" d="M3 110L18 72 37 66 58 16 94 2 120 45 128 71 141 76 158 111 114 123 50 123Z"/><path fill="#537292" d="M3 110L18 72 37 66 58 16 94 2 74 42 58 86Z"/><path fill="#293f65" d="M74 42L94 2 107 59 82 106 33 120 58 86Z"/><path fill="#95c7ef" d="M37 66L58 16 94 2 65 24ZM97 60L128 71 141 76 106 71 85 109Z"/><path fill="#365880" d="M85 109L106 71 141 76 121 86 105 117Z"/><path fill="#73efff" d="M94 2L60 57 78 53 53 99 91 44 72 49Z"/><path fill="#bafaff" d="M18 72L37 66 28 73 5 106Z"/></svg>'
}
function createStormPattern({zone,me,b,dist,hurt,shoot,say,land,paint,move,canPull,slow}){
 const depth=1.32;
 function stalk(dt,clock){
  const speed=dt*(115+18*b.engine.phase)*(b.companionSlowUntil>elapsed?.5:1);
  const theta=clock*.92;
  const x=800+216*Math.sin(theta)-b.u,y=558-110*Math.cos(theta*2)-b.v;
  const k=Math.min(1,speed/(Math.hypot(x,y*depth)||1));
  move(b,x*k,y*k)
 }
 function pose(clock,charge){
  const hop=Math.abs(Math.sin(clock*5));
  b.img.style.transform='translateY('+(-13*hop)+'px) scale('+(1+charge*.12)+','+(1-charge*.16+hop*.04)+')'
 }
 // The warning and the lunge share a single clipped endpoint.
 function launch(a,left){
  const d=dist(me,b),x=d?(me.u-b.u)/d:1,y=d?(me.v-b.v)/d:0;
  let span=0;
  while(span+3<=Math.min(765,d+165)&&land.free(b.u+x*(span+3),b.v+y*(span+3)))span+=3;
  zone(b,82,{...a,left,span,x,y})
 }
 function warn(a){
  if(a.kind==='multiDash'){
   const count=a.ultimate?4:b.engine.phase===3?3:2;
   say(a.name+'  ·  '+count+'연속  ·  바위 뒤로 피하세요');launch(a,count)
  }else if(a.kind==='dash'){
   say('추적 바람칼  ·  붉게 변하면 피하세요');zone(me,125,a)
  }else if(a.kind==='slowZone'){
   say('폭풍의 포효  ·  둔화 영역을 벗어나세요');zone(b,238,a)
  }else{
   say('폭풍의 발톱  ·  바위 뒤로 피하세요');zone(me,64,a)
  }
 }
 function decorate(el,a){
  if(a.kind!=='multiDash')return;
  Object.assign(el.style,{width:(a.span+164)+'px',height:'164px',marginLeft:'-82px',transformOrigin:'82px center',transform:'translateY(-50%) scaleY('+1/depth+') rotate('+Math.atan2(a.y*depth,a.x)+'rad)'})
 }
 function preview(z,t){
  if(z.a.kind!=='dash')return;
  if(t>=-.48){z.el.classList.add('locked');return}
  z.u=me.u;z.v=me.v;z.el.style.left=z.u+'px';z.el.style.top=z.v+'px'
 }
 function cast(z,t){
  const {a,r}=z;
  if(a.kind==='multiDash'){
   const k=Math.min(1,t/.46),travel=a.span*k*(2-k);
   b.u=z.u+a.x*travel;b.v=z.v+a.y*travel;paint(b);
   b.img.style.transform='translateY('+(-32*Math.sin(k*Math.PI))+'px) rotate('+(a.x*8*Math.sin(k*Math.PI))+'deg)';
   if(!z.hit&&dist(me,b)<r&&land.clear(b.u,b.v,me.u,me.v)&&canPull()){hurt(a.damage);z.hit=true}
   b.engine.nextAt=Math.max(b.engine.nextAt,elapsed+1.28);
   if(k<1)return true;
   if(a.left>1)launch({...a,warning:.75},a.left-1);
   return false
  }
  if(a.kind==='fan'){
   const n=(a.count-1)/2+b.engine.phase-1;
   for(let i=-n;i<=n;i++)shoot(b,z,true,a.damage,i*.185);
   return false
  }
  if(dist(me,z)<r&&canPull()){
   hurt(a.damage);
   if(a.kind==='slowZone')slow()
  }
  return t<(a.duration||.31)
 }
 return {warn,cast,preview,decorate,stalk,pose}
}
