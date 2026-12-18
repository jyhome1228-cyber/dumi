// Articulated village companions. Combat mounts keep their own rider sprites.
function villageFlyer(id){
 const elder=id==='theDragon',whale=id==='whale';
 const body=elder?'#105337':'#45965f',light=elder?'#9be8ae':'#bcf5ba',horn=elder?'#ffe278':'#d5ffd2';
 const wing='<path fill="'+body+'" d="M50 55 Q73 -4 113 17 Q101 20 101 34 Q93 32 90 44 Q80 41 77 54 Q65 50 56 61Z"/>'+
 '<path fill="'+light+'" d="M56 50 Q80 5 106 17 Q95 20 97 30 Q78 24 56 50M58 53 Q76 29 96 33 Q90 34 88 41 Q75 36 58 53M57 56 Q74 40 86 43 Q79 43 76 50 Q65 48 57 56"/>';
 const tail=whale?
 '<path fill="#459365" d="M73 43 Q102 54 108 30 Q94 26 96 15 Q106 15 111 24 Q116 14 126 14 Q125 27 114 30 Q110 61 74 62Z"/><path fill="#c3f9d7" d="M74 55 Q100 59 108 43 Q101 59 78 62Z"/>':
 '<path fill="'+body+'" d="M65 47 Q97 67 114 43 Q99 75 64 59Z"/><path fill="'+light+'" d="M71 57 Q97 68 110 51 Q99 68 69 60Z"/>'+
 (elder?'<path fill="#ffad30" d="M106 51 Q101 40 115 32 L113 40 Q121 37 124 23 Q131 43 106 51"/><path fill="#fff687" d="M107 50 L112 42 L112 46 L122 36 Q118 48 107 50"/>':'<path fill="#7ace78" d="M107 51 Q106 37 124 35 Q121 48 107 51"/>');
 const creature=whale?
 '<path fill="#49976a" d="M7 51 C8 28 38 21 59 30 Q76 34 89 48 Q89 71 53 73 Q14 74 7 51"/><path fill="#d1fae0" d="M7 51 C37 44 52 67 84 58 Q72 74 43 73 Q14 71 7 51"/><path fill="#b6f3cc" d="M39 40 Q53 34 68 43 L81 49 Q65 47 57 43 Q48 40 39 40M19 34 L25 28 L24 34 L19 38Z"/><ellipse fill="#082817" cx="18" cy="44" rx="2.7" ry="4"/><g class="pond-fin"><path fill="#387f59" d="M43 50 Q58 53 75 69 Q56 79 43 50"/><path fill="#bcf6d5" d="M45 54 Q59 69 75 69 Q57 77 45 54"/></g>':
 '<g class="far-wing" opacity=".8" transform="translate(-6 5) scale(.9)">'+wing+'</g><path fill="'+body+'" d="M8 48 Q9 36 23 32 Q22 24 17 21 Q28 20 32 30 Q42 29 49 39 Q69 36 80 53 Q78 68 46 64 Q37 62 32 53 Q9 61 8 48Z"/><path fill="'+light+'" d="M9 51 Q21 54 32 47 Q53 65 78 58 Q64 70 46 64 Q37 62 32 54 Q16 60 9 51"/><path fill="'+body+'" d="M39 53 Q39 70 49 69 L52 58 M62 56 Q64 70 72 67 L71 57"/><path fill="'+horn+'" d="M26 35 Q43 18 47 14 Q46 34 26 35M12 41 L18 34 L17 39Z"/><ellipse fill="#072b1b" cx="20" cy="46" rx="2.3" ry="3.6"/><g class="pond-wing">'+wing+'</g>';
 return '<svg viewBox="0 0 130 85" aria-hidden="true"><g class="pond-tail">'+tail+'</g>'+creature+'</svg>';
}

function villageResidents(world,party){
 const layer=document.createElement('div');
 layer.className='village-residents';layer.setAttribute('aria-hidden','true');
 world.prepend(layer);
 const random=(a,b)=>a+Math.random()*(b-a);
 let walkers=[],flyers=[],queue=[],clock=0,width,height,field,unit,still,elapsed=0;
 function node(type){
  const el=document.createElement('div');el.className='resident '+type;layer.append(el);return el
 }
 function face(p,i){
  if(p.angle===i)return;
  p.angle=i;p.img.src=party.image(p.character,i);
 }
 function assign(p,c){
  DumiGrowth.decorate(p.img.parentNode,c.guardian);p.character=c;p.el.dataset.character=c.id;p.angle=-1;face(p,1);
 }
 function canStand(x,y){
  return (!party.mounts.length||y>height*(width<560?.31:.35)+unit*.65)&&field.free(x,y)
 }
 function place(px,py){
  let best=null,score=-1;
  for(let i=0;i<100;i++){
   const x=random(.09,.91)*width,y=random(.29,.9)*height;
   if(!canStand(x,y))continue;
   const room=Math.min(Math.hypot(px-x,py-y),...walkers.map(p=>Math.hypot(p.x-x,p.y-y)));
   if(room>score){score=room;best={x,y}}
  }
  return score>unit*.81?best:null;
 }
 function layout(w,h,size,terrain,x,y,reduced){
  width=w;height=h;field=terrain;unit=size*.74*DumiRules.actorScale;still=reduced;
  layer.replaceChildren();walkers=[];flyers=[];queue=party.friends.slice();
  for(let i=queue.length-1;i>0;i--){
   const j=Math.floor(Math.random()*(i+1));[queue[i],queue[j]]=[queue[j],queue[i]]
  }
  const firstPet=queue.findIndex(c=>c.guardian);
  if(firstPet>0)queue.unshift(...queue.splice(firstPet,1));
  const limit=Math.min(queue.length,w<560?4:h<420?5:w<1030?8:12);
  for(let i=0;i<limit;i++){
   const spot=place(x,y);if(!spot)break;
   const el=node('walker'),img=new Image();
   el.style.pointerEvents='auto';el.style.cursor='pointer';el.style.touchAction='manipulation';
   el.title='머리 쿵! +1 BP · 1% 확률로 +10 BP';
   // Keep the foot position and shadow on the outer node. Compress only the artwork.
   const body=document.createElement('div');
   body.style.cssText='position:absolute;inset:0;transform-origin:center bottom';
   img.alt='';img.draggable=false;body.append(img);el.append(body);
   const p={...spot,el,img,speed:random(.65,1.25)*unit,wait:random(0,1.7),phase:random(0,6),turn:0,swap:clock+random(18,36)};
   assign(p,queue.shift());el.style.width=unit+'px';walkers.push(p);
  }
  const ids=party.mounts;
  ids.forEach(({id,filter},i)=>{
   const el=node('flyer');el.dataset.species=id;el.innerHTML=villageFlyer(id);
   const art=el.firstElementChild;art.style.filter=filter;
   const span=DumiRules.actorScale*Math.min(size*1.56,w*.205,h*.19);
   el.style.width=span+'px';el.style.setProperty('--beat',random(.68,.96)+'s');
   const compact=w<560,low=h<425;
   const center=low && ids.length===1 ? .29 : low && i===2 ? .64 : ids.length===1 || i===2 ? .5 : i===0 ? (compact ? .18 : .265) : (compact ? .82 : .735);
   const range=low ? .046 : ids.length===1 ? .30 : i===2 ? (compact ? .075 : .13) : compact ? .045 : .095;
   flyers.push({el,art,span,center,range,phase:[-.6,2.6,0][i],speed:random(.32,.48)*(ids.length===1?.55:1),i})
  });
  draw(0,x,y)
 }
 function walk(p,dt,x,y){
  const near=Math.hypot(p.x-x,p.y-y)<unit*1.24;
  p.wait-=dt;
  if(!p.target&&(p.wait<=0||near)){
   for(let i=0;i<14;i++){
    const a=near?Math.atan2(p.y-y,p.x-x)+random(-1.35,1.35):random(0,Math.PI*2);
    const dist=unit*random(1.3,4.8),tx=p.x+Math.cos(a)*dist,ty=p.y+Math.sin(a)*dist*.68;
    if(!canStand(tx,ty)||!field.clear(p.x,p.y,tx,ty))continue;
    if(walkers.some(q=>q!==p&&Math.hypot(q.x-tx,q.y-ty)<unit))continue;
    p.target=[tx,ty];break;
   }
   p.wait=random(.5,1.7)
  }
  if(!p.target)return false;
  const dx=p.target[0]-p.x,dy=p.target[1]-p.y,d=Math.hypot(dx,dy);
  if(d<1){p.target=null;p.wait=random(.6,2.7);face(p,0);return false}
  const step=Math.min(dt*p.speed,d),nx=p.x+dx*step/d,ny=p.y+dy*step/d;
  const closing=(a,b,r)=>Math.hypot(nx-a,ny-b)<r&&Math.hypot(nx-a,ny-b)<Math.hypot(p.x-a,p.y-b);
  if(closing(x,y,unit*1.26)||walkers.some(q=>q!==p&&closing(q.x,q.y,unit*.87))||!field.free(nx,ny)){
   p.target=null;p.wait=random(.2,.75);return false
  }
  const side=Math.abs(dy)<Math.abs(dx)*.36,straight=Math.abs(dx)<Math.abs(dy)*.4;
  face(p,side?(dx<0?2:5):straight?(dy<0?4:0):dy<0?3:1);
  p.img.style.scale=!side&&!straight&&dx>0?'-1 1':'1 1';
  p.x=nx;p.y=ny;p.phase+=step/unit*12;return true
 }
 function impact(p){
  if(still)return;
  // Keep the current facing, route and ground anchor. Settle even a mid-step hit.
  p.resume=performance.now()+340;
  p.phase=0;
  const pose=p.img.style.transform;
  p.img.style.transform='none';
  p.img.animate([
   {transform:pose,easing:'ease-out'},
   {transform:'scale(1.14,.72)',offset:.20},
   {transform:'scale(1.14,.72)',offset:.37,easing:'cubic-bezier(.25,0,.24,1)'},
   {transform:'scale(1,1)'}
  ],{duration:320});
  for(const side of [-1,1]){
   const dust=document.createElement('i');
   dust.style.cssText='position:absolute;pointer-events:none;bottom:1%;left:'+(side<0?10:76)+'%;width:14%;height:8%;background:#fff1be;border-radius:50%;box-shadow:0 0 4px #ffe7a6';
   p.el.append(dust);
   const puff=dust.animate([
    {opacity:0,transform:'scale(.4)'},
    {opacity:.85,offset:.18},
    {opacity:0,transform:'translate('+side*190+'%,-85%) scale(1.6)'}
   ],{duration:230,delay:45,fill:'both',easing:'ease-out'});
   puff.onfinish=()=>dust.remove()
  }
 }
 function draw(dt,x,y){
  const now=performance.now();
  for(const p of walkers){
   if(now<p.resume)continue;
   const stride=p.resume?Math.min(1,(now-p.resume)/160):1;
   const moving=!p.fade&&dt&&walk(p,dt*stride,x,y);
   if((p.fade||!moving)&&queue.length&&clock>p.swap){
    if(!p.fade){p.fade=clock+.42;p.el.style.opacity='0'}
    else if(clock>=p.fade){
     queue.push(p.character);assign(p,queue.shift());p.swap=clock+random(20,38);p.fade=0;p.el.style.opacity='1'
    }
   }
   const hop=moving?Math.abs(Math.sin(p.phase))*unit*.095:0;
   p.el.style.transform='translate3d('+p.x+'px,'+p.y+'px,0) translate(-50%,-100%) scale('+(.81+.26*p.y/height)+')';
   p.el.style.zIndex=Math.round(p.y);
   p.img.style.transform='translateY(-'+hop+'px) rotate('+(moving?Math.sin(p.phase)*4:0)+'deg) scaleY('+(moving?1:1+stride*.023*Math.sin(clock*3+p.phase))+')';
  }
  for(const p of flyers){
   const a=p.phase+clock*p.speed,dir=Math.cos(a),u=Math.sin(a);
   const fx=width*(p.center+p.range*u);
   const middle=Math.max(0,1-Math.abs(fx/width-.5)*5);
   const altitude=height<425 ? (p.i===2 ? .13 : .30) :
    width<560 ? .18+.082*middle : p.i===2 ? .30 : .154+.14*Math.min(1,middle*2);
   const fy=height*altitude+p.span*(.095*Math.cos(a*2)+.065*Math.sin(clock*1.65+p.i));
   p.el.style.transform='translate3d('+fx+'px,'+fy+'px,0) translate(-50%,-50%)';
   p.art.style.transform='scaleX('+((dir>0?-1:1)*Math.max(.55,Math.min(1,Math.abs(dir)*9)))+') rotate('+(Math.sin(clock*1.65+p.i)*4)+'deg)';
  }
 }
 function headAt(x,y,el){
  let hit=null,best=1;
  for(const p of walkers){
   if(p.fade)continue;
   const size=unit*(.81+.26*p.y/height);
   const d=el?(el===p.el?0:Infinity):Math.hypot((p.x-x)/(size*.76),(p.y-y)/(size*.64));
   if(d<best){best=d;hit={x:p.x,y:p.y-size,impact:()=>impact(p)}}
  }
  return hit
 }
 return {layout,headAt,tick(dt,x,y){
  if(still||(!walkers.length&&!flyers.length))return;
  elapsed+=dt;if(elapsed<1/32)return;
  clock+=elapsed;draw(elapsed,x,y);elapsed=0
 }}
}
