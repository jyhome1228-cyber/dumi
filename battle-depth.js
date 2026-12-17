// A small, evictable display cache. SVGs stay vector, bitmaps are reconstructed
// once at display density, with a mild luminance sharpen inside opaque regions.
const battleDepth=(()=>{
 const cache=new Map(), reduced=matchMedia('(prefers-reduced-motion: reduce)');
 function texture(img,source,size){
  if(!source||source.startsWith('data:image/svg')||/\.svg($|\?)/.test(source))return;
  const density=Math.min(2,Math.max(1.5,devicePixelRatio||1)),target=Math.min(896,Math.ceil(size*density*1.25));
  const key=target+'|'+source;
  let pending=cache.get(key);
  if(!pending){
   const im=new Image();im.src=source;
   pending=im.decode().then(()=>new Promise(resolve=>{
    const render=()=>{
     try{
      const factor=Math.min(2.5,target/Math.max(im.naturalWidth,im.naturalHeight));
      if(factor<=1.04)return resolve(source);
      const canvas=document.createElement('canvas'),w=canvas.width=Math.round(im.naturalWidth*factor),h=canvas.height=Math.round(im.naturalHeight*factor);
      const g=canvas.getContext('2d',{willReadFrequently:true});g.imageSmoothingQuality='high';g.drawImage(im,0,0,w,h);
      const pixels=g.getImageData(0,0,w,h),p=pixels.data,old=p.slice(),row=w*4;
      for(let y=1;y<h-1;y++)for(let i=y*row+4,end=(y+1)*row-4;i<end;i+=4){
       if(old[i+3]<245||old[i+7]<240||old[i-1]<240||old[i+row+3]<240||old[i-row+3]<240)continue;
       for(let j=i;j<i+3;j++)p[j]+=Math.max(-16,Math.min(16,(4*old[j]-old[j+4]-old[j-4]-old[j-row]-old[j+row])*.28))
      }
      g.putImageData(pixels,0,0);
      canvas.toBlob(blob=>resolve(blob?URL.createObjectURL(blob):source),'image/png')
     }catch{resolve(source)}
    };
    if(window.requestIdleCallback)requestIdleCallback(render,{timeout:550});else setTimeout(render,30)
   })).catch(()=>source);
   cache.set(key,pending);
   if(cache.size>16){const first=cache.keys().next().value;cache.get(first).then(url=>{if(url.startsWith('blob:'))URL.revokeObjectURL(url)});cache.delete(first)}
  }
  pending.then(async url=>{
   if(!img.isConnected||img.getAttribute('src')!==source||url===source)return;
   const next=new Image();next.src=url;
   try{await next.decode()}catch{return}
   if(img.isConnected&&img.getAttribute('src')===source)img.src=url
  })
 }
 function attach(q){
  q.el.classList.add('depth-boss');
  q.img.decoding='async';
  texture(q.img,q.img.getAttribute('src'),q.size)
 }
 function face(b,me,engine,charge,stunned){
  const frames=window.DumiExpansionArt?.[engine.stage]?.boss;
  const active=engine.active;
  if(!stunned&&(!active||active!==b.aiming)&&elapsed>=(b.turnAt||0)&&frames?.length>=3){
   const dx=me.u-b.u,dy=(me.v-b.v)*1.32;
   const angle=Math.atan2(Math.abs(dx),dy),back=frames.length>=5;
   let f=angle<.48?0:angle<1.24?1:angle<1.98||!back?2:angle<2.73?3:4;
   const flip=dx>0&&f!==0&&f!==4;
   if(f!==b.faceIndex||flip!==b.facingRight){
    b.turnAt=elapsed+.18;b.facingRight=flip;b.faceIndex=f;
    b.img.style.scale=flip?'-1 1':'1 1';
    if(frames[f]){
     const im=new Image();im.src=frames[f];
     im.decode().then(()=>{
      if(b.el.isConnected&&b.faceIndex===f){
       b.img.src=frames[f];texture(b.img,frames[f],b.size)
      }
     }).catch(()=>{})
    }
   }
  }
  if(b.aiming&&!active&&!stunned)kick(b,1);
  b.aiming=active;
  b.el.classList.toggle('depth-wind',!!active&&!stunned);
  b.el.classList.toggle('depth-stun',stunned);
  b.el.style.setProperty('--wind',Math.max(0,Math.min(1,charge)).toFixed(2))
 }
 function kick(q,cast=0){
  if(!q?.img||reduced.matches||q.img.getAttribute('aria-hidden')==='true')return;
  if(!cast&&q.lastDepthHit>elapsed-.13)return;
  if(!cast)q.lastDepthHit=elapsed;
  q.depthMotion?.cancel();
  q.depthMotion=q.img.animate([{translate:'0 0'},{translate:cast?'0 10px':'0 -8px',offset:.24},{translate:'0 0'}],{duration:cast?310:190,easing:'ease-out'})
 }
 function spark(q,color,node){
  if(reduced.matches||!q?.img||q.sparkAt>elapsed-.09)return;
  q.sparkAt=elapsed;
  const el=node('depth-spark');
  Object.assign(el.style,{left:q.u+'px',top:q.v+'px',zIndex:Math.round(q.v)+2,color});
  const h=Math.min(110,(q.size||84)*.42);
  for(let i=0;i<5;i++){
   const a=i*1.257+.35,d=44+i%3*14;
   const part=node('spark-bit',el);
   part.animate([{transform:'translateY(-'+h+'px) scale(.4)'},{transform:'translate('+Math.cos(a)*d+'px,'+(-h+Math.sin(a)*d*.64-34)+'px)',offset:.52},{transform:'translate('+Math.cos(a)*d*1.38+'px,'+(-h+Math.sin(a)*d+13)+'px) scale(.1)',opacity:0}],{duration:350+i*18,fill:'forwards'})
  }
  setTimeout(()=>el.remove(),470)
 }
 function contact(q,me,node,field,heavy){
  const strong=heavy||q.big;
  const now=performance.now();
  if(now-(field.lastSound||-500)>(strong?115:145)){
   window.DumiAudio?.play(strong?'impact-heavy':'impact-light');field.lastSound=now
  }
  if(reduced.matches||now-(q.contactTime||-500)<95)return;
  q.contactTime=now;
  const angle=Math.atan2(q.v-me.v,q.u-me.u),dx=Math.cos(angle),dy=Math.sin(angle);
  const force=heavy?6:strong?3.5:1.8;
  if(strong&&now-(field.lastShake||-500)>180){
   field.lastShake=now;
   field.animate([{translate:'0 0'},{translate:(force*dx)+'px '+(dy*force-2)+'px',offset:.18},{translate:(-force*dx*.6)+'px 1px',offset:.48},{translate:'0 0'}],{duration:heavy?155:106,easing:'ease-out'})
  }
  if(q.img){
   q.img.animate([{opacity:1},{opacity:.65,offset:.28},{opacity:1}],{duration:112});
   if(!q.big)kick(q)
  }
  const fan=node('contact-fan'),h=Math.min(118,(q.size||80)*.42);
  Object.assign(fan.style,{left:(q.u-dx*16)+'px',top:(q.v-h)+'px',zIndex:Math.round(q.v)+4});
  for(let i=-2;i<=2;i++){
   const ray=document.createElement('i');fan.append(ray);
   ray.style.setProperty('--ray',(angle+i*.55)+'rad');
   ray.style.setProperty('--len',((strong?78:49)-Math.abs(i)*12)+'px')
  }
  setTimeout(()=>fan.remove(),270)
 }
 return {attach,face,kick,spark,contact}
})();
function createThunderPattern({zone,b,me,dist,move,paint,hurt,shoot,say,land,slow,bolts}){
 const depth=1.32;
 function scatter(a,n,r,delay){
  const points=[{u:me.u,v:me.v}];
  const start=Math.atan2((555-me.v)*depth,800-me.u);
  for(const radius of [205,372,550,710]){
   for(let i=0;i<16&&points.length<n;i++){
    const theta=start+i*7*Math.PI/8;
    const p={u:me.u+Math.cos(theta)*radius,v:me.v+Math.sin(theta)*radius/depth};
    if(land.free(p.u,p.v)&&points.every(q=>dist(p,q)>r*1.5))points.push(p)
   }
  }
  points.forEach((p,i)=>zone(p,r,{...a,order:i+1},delay*i))
 }
 function warn(a){
  const phase=b.engine.phase;
  switch(a.kind){
   case 'chain':
    if(a.ultimate){
     const double=b.engine.hero||phase===3;
     say('뇌명의 심판  ·  '+(double?'전기 고리 2회':'전기 고리')+'  ·  점프 또는 공중 발판으로 회피');
     zone(b,92,{...a,kind:'groundWave',double});
     break
    }
    say(a.name+' · 숫자 순서대로 번개가 떨어져요');scatter(a,a.zones+phase-1,108,.29);break;
   case 'zones':say('감전 폭발 · 금빛 원 밖으로!');scatter(a,a.zones+phase-1,140,.14);break;
   case 'teleport':say('뇌전 순간이동 · 표식에서 멀어지세요');zone(me,164,a);break;
   case 'crown':say('뇌광 탄환 · 기둥 뒤로 숨으세요');zone(me,68,a)
  }
 }
 function pose(clock,charge){
  const lift=Math.abs(Math.sin(5*clock))*13+charge*10;
  b.img.style.transform='translateY(-'+lift+'px) rotate('+Math.sin(clock*2)*4+'deg) scale('+(1+.08*charge)+')'
 }
 function stalk(dt,clock){
  const u=800+215*Math.sin(clock)-b.u,v=559-75*Math.cos(clock*2)-b.v;
  const k=Math.min(1,dt*270/Math.max(1,Math.hypot(u,v*depth)));
  move(b,u*k,v*k)
 }
 function decorate(el,a){
  if(a.kind==='teleport')b.el.classList.remove('thunder-arrival');
  if(a.kind==='groundWave')el.innerHTML='<strong>'+(a.double?'×2':'×1')+'</strong>';
  if(a.kind==='chain')el.innerHTML='<strong>'+a.order+'</strong>';

 }
 function cast(z,t,dt){
  const {a,r,el}=z,d=dist(me,z);
  function damage(){if(hurt(a.damage)&&a.shock)slow(a.shock)}
  switch(a.kind){
   case 'groundWave':{
    // Match the screen ellipse to the same ground distance used for damage.
    const speed=b.engine.hero?624:547,span=1.48;
    const radius=36+speed*t;
    if(!z.started){
     z.started=true;
     if(a.double)zone(z,r,{...a,double:false,warning:span,echo:true});
    }
    el.style.setProperty('--radius',radius+'px');
    if(!z.hit&&d<=radius&&d>=radius-36&&hurt(a.damage)){
     z.hit=true;slow(.72)
    }
    b.engine.nextAt=Math.max(b.engine.nextAt,elapsed+.52);
    return radius<Math.hypot(Math.max(z.u-105,1495-z.u),Math.max(z.v-360,815-z.v)*depth)+40
   }
   case 'crown':{
    const n=a.count+2*(b.engine.phase-1);
    for(let j=0;j<n;j++){
     shoot(b,z,true,a.damage,(j-(n-1)/2)*.24);
     const shot=bolts.at(-1);shot.dx*=1.26;shot.dy*=1.26;shot.shock=a.shock
    }
    return false
   }
   case 'teleport':
    if(!z.moved){z.moved=true;b.u=z.u;b.v=z.v;paint(b);b.el.classList.add('thunder-arrival')}
    if(t>=.4)b.el.classList.remove('thunder-arrival')
    if(d<r)damage();return t<.44;
   default:if(d<r)damage();return t<.42
  }
 }
 return {pose,stalk,warn,decorate,cast}
}
