function createAltarPattern({zone,me,b,dist,hurt,say,land,paint,move,canPull}){
 const depth=1.32;
 function glide(dt,clock){
  const x=800+285*Math.sin(clock)-b.u,y=541-89*Math.cos(clock*2)-b.v;
  const k=Math.min(1,dt*(237+b.engine.phase*25)/(Math.hypot(x,y*depth)||1));
  b.u+=k*x;b.v+=k*y
 }
 function pose(charge){
  const lift=34+14*Math.sin(elapsed*4.6)+charge*45;
  b.img.style.transform='translateY(-'+lift+'px) rotate('+3*Math.sin(elapsed*2)+'deg)'
 }
 // Sample a clear run from the player's feet to the sanctuary.
 function sanctuary(){
  for(const radius of [287,235,184]){
   for(let i=0;i<24;i++){
    const theta=Math.atan2((575-me.v)*depth,800-me.u)+Math.ceil(i/2)*(i%2?1:-1)*Math.PI/12;
    const u=me.u+radius*Math.cos(theta),v=me.v+radius*Math.sin(theta)/depth;
    if(dist({u,v},b)>270&&land.free(u,v)&&land.clear(me.u,me.v,u,v))return {u,v}
   }
  }
  return me
 }
 function warn(a){
  const phase=b.engine.phase;
  if(a.kind==='burst'){
   say('신성한 심판  ·  푸른 별 안으로 이동하세요');
   zone(sanctuary(),134-phase*9,a)
  }else if(a.kind==='dive'){
   say('천공의 급강하  ·  붉은 표식 밖으로 피하세요');
   zone(me,139+phase*8,{...a,x:b.u,y:b.v})
  }else if(a.kind==='movingZone'){
   const dir=me.u<361?-1:me.u>1239?1:me.u<800?1:-1;
   say('황금 회오리  ·  위아래로 피하세요');
   for(let i=0;i<phase;i++){
    const offset=[0,-142,142][i];
    const v=Math.max(388,Math.min(774,me.v+offset));
    zone({u:me.u-dir*255,v},112,{...a,dir},i*.34)
   }
  }else if(a.kind==='pullZone'){
   say('천공의 회오리  ·  중심에서 멀어지세요');
   zone(me,177,a)
  }else{
   say('깃털 폭격  ·  문양 사이로 이동하세요');
   const n=a.count+phase-2;
   zone(me,88,a);
   for(let i=0;i<n;i++){
    const angle=i*2*Math.PI/n+elapsed;
    zone({u:me.u+262*Math.cos(angle),v:me.v+196*Math.sin(angle)},87,a,.25+i*.055)
   }
  }
 }
 function preview(z,t){
  if(z.a.kind!=='dive')return;
  if(t<-.74){
   z.u=me.u;z.v=me.v;z.el.style.left=z.u+'px';z.el.style.top=z.v+'px'
  }else{
   z.el.classList.add('locked');
   const k=Math.min(1,1+t/.74);
   b.u=z.a.x+(z.u-z.a.x)*k;b.v=z.a.y+(z.v-z.a.y)*k;
   paint(b);b.img.style.transform='translateY(-'+(55+87*Math.sin(k*Math.PI)-55*k)+'px) rotate('+((z.u-z.a.x)*.035*Math.sin(k*Math.PI))+'deg)'
  }
 }
 function cast(z,t,dt){
  const {a,r}=z;
  b.engine.nextAt=Math.max(b.engine.nextAt,elapsed+.52);
  if(a.kind==='burst'){
   if(!z.judged){z.judged=true;b.contactAfter=elapsed+1.25;if(dist(z,me)>r)hurt(a.damage)}
   return t<.48
  }
  if(a.kind==='movingZone'){
   z.u+=dt*a.dir*(289+24*b.engine.phase);z.el.style.left=z.u+'px'
  }
  const d=dist(z,me);
  if(a.kind==='pullZone'&&canPull()&&d<450&&d>1){
   const k=Math.min(1,dt*168/d);
   move(me,(z.u-me.u)*k,(z.v-me.v)*k);paint(me)
  }
  if(a.kind==='dive'){
   b.u=z.u;b.v=z.v;paint(b);
   b.img.style.transform='translateY('+(-28*Math.min(1,t/.5))+'px)'
  }
  if(d<r)hurt(a.damage);
  return t<(a.duration||.38)
 }
 return {warn,cast,preview,glide,pose}
}
