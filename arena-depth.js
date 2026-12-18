// Coordinates are measured at the feet. Elevation and depth affect projection only.
function createArenaDepth(field,stage,raid,calm){
 const plane=document.createElement('canvas'),ctx=plane.getContext('2d');
 const noop=()=>{};
 if(!ctx)return {dispose:noop,begin:noop,guardian:noop,cast:noop,bolt:noop,mob:noop,zone:noop,ring:noop,wall:noop,shatter:noop};
 plane.className='arena-depth';plane.setAttribute('aria-hidden','true');
 Object.assign(plane.style,{position:'absolute',inset:'0',width:'100%',height:'100%',pointerEvents:'none',zIndex:'899'});
 field.append(plane);
 const colors=['#fff297','#a6f474','#60ebff','#ffe187','#ff774e','#a99aff','#8deaff','#41e3ff','#ff863a','#c6fffa','#ff99dc','#da8aff','#ffcf65','#8cdfff','#79ffef','#db78ff','#ff7736','#ffc362','#88bcff','#ffeba4','#ffe065'];
 const tint=raid?({machine:'#79ffd2',liquid:'#ff6bcb',giant:'#ffbf63'}[raid.kind]||'#43e7ff'):colors[stage]||'#97eaff';
 const tau=2*Math.PI,cos=Math.cos,sin=Math.sin,clamp=n=>Math.max(0,Math.min(n,1)),depth=y=>.69+.39*y/900;
 let time=0,clock=0,dirty=false,density=0;
 const sparks=[];
 const paint=window.MonsterArt;
 const element=raid?({machine:12,giant:8,liquid:11}[raid.kind]??7):paint?.theme(stage);
 function crest(x,y,size,charge,big){
  if(!paint||!(charge>0))return;
  dirty=true;paint.gather(ctx,element,x,y,size,clamp(charge),clock,big)
 }
 let flash=null;

 // Load only the active stage's spell. The original floor indicators stay visible.
 const elementIndex=[6,7,8,9,10,17].indexOf(stage);
 const spell=!raid&&!calm&&elementIndex>=0?new Image():null;
 if(spell)spell.src='assets/guardians/fx'+elementIndex+'.webp';
 function stamp(x,y,size,alpha,rotation=0){
  if(!spell?.naturalWidth||alpha<=0||size<=0)return;
  dirty=true;
  ctx.save();ctx.translate(x,y);ctx.rotate(rotation);ctx.globalAlpha*=clamp(alpha);
  ctx.drawImage(spell,-size/2,-size*.89,size,size);ctx.restore()
 }
 function elemental(z,k,t){
  if(!spell?.naturalWidth)return;
  const {u:x,v:y,r,el}=z;
  if(k==='groundWave'){
   if(t<0)return;
   if(stage===7){
    const row=parseFloat(el.style.top);
    if(Number.isFinite(row))for(let i=0;i<9;i++)stamp(80+i*180,row,156+13*sin(i+clock*8),.63);
   }else{
    const radius=stage===6?105+505*t:parseFloat(el.style.width)/2;
    if(!(radius>0))return;
    for(let i=0;i<12;i++){
     const a=i*tau/12;
     const u=x+cos(a)*radius,v=y+sin(a)*radius/1.32;
     if(u>0&&u<1600&&v>0&&v<940)stamp(u,v,Math.min(radius*.4,68),.68,.14*sin(i+clock*5))
    }
   }
   return
  }
  if(k==='sweep'&&t>=0){for(let j=0;j<5;j++)stamp(x,320+j*118,102,.7);return}
  if(stage===17&&k==='columns'){
   if(t>=0)for(let j=0;j<5;j++)stamp(x,340+j*104,Math.min(2*r,154)*clamp((t+.04)*7),.85*clamp((.68-t)*7));
   return
  }
  if(!['zones','rain','columns','burst','slowZone','pullZone','movingZone'].includes(k))return;
  const size=Math.min(208,r*1.62),fall=k==='rain'&&[8,10].includes(stage);
  if(t<0){
   if(fall&&t>-.48){const f=1+t/.48;stamp(x,y-318*(1-f*f),size*.87,f*.9)}
   return
  }
  const lasting=['slowZone','pullZone','movingZone'].includes(k);
  const p=clamp(t/(lasting?1:stage===7?.62:stage===17?1.05:.44));
  const lift=fall?1:1-Math.pow(1-clamp(t*7+.1),3);
  const alpha=lasting?.58:.91*clamp((1-p)*3);
  stamp(x,y+size*.06,size*lift,alpha,lasting?.13*sin(clock*6):0);
  if(t<.36)discharge(x,y,r*.77,t)
 }
 function cast(b){
  // One flash per volley, including fan attacks. Never advance on pause.
  if(calm||flash?.at===time)return;
  flash={at:time,x:b.u,y:b.v-Math.min(90,(b.size||160)*.35)}
 }
 function begin(now,scale,lean){
  time=now;clock=calm?0:now;
  // Camera zoom must not continuously reallocate the backing store.
  const requested=scale*(devicePixelRatio||1);
  const quality=lean?.6:density>=.75&&Math.abs(requested-density)<.24?density:Math.max(.75,Math.min(1.25,Math.round(requested*4)/4));
  if(density!==quality){density=quality;plane.width=Math.round(1600*density);plane.height=Math.round(900*density);ctx.setTransform(density,0,0,density,0,0)}
  if(dirty)ctx.clearRect(0,0,1600,900);
  dirty=false;
  if(flash){
   const p=(time-flash.at)/.22;
   if(p>=1)flash=null;
   else {
    const {x,y}=flash;
    ctx.save();ctx.globalAlpha=1-p;
    paint?.shot(ctx,element,x,y,0,74*(1-p));
    glow(x,y,78,60,tint);dot(x,y,14*(1-p),'#fff9da');
    for(let i=0;i<8;i++){
     const angle=i*tau/8+.24,r=12+45*p;
     dot(x+r*cos(angle),y+r*.72*sin(angle),4*(1-p),'#ffefba')
    }
    ctx.restore()
   }
  }
  for(let i=sparks.length-1;i>=0;i--){
   const s=sparks[i],p=(time-s.start)/.31;
   if(p>=1){sparks.splice(i,1);continue}
   for(let j=0;j<6;j++){
    const a=j*2.4+s.x,d=p*(27+3*j);
    dot(s.x+d*cos(a),s.y+.758*d*sin(a)-18-95*p*(1-p),3*(1-p),s.color)
   }
  }
 }
 function dot(x,y,r,color){
  if(r<=0)return;
  dirty=true;ctx.fillStyle=color;ctx.beginPath();ctx.arc(x,y,r,0,tau);ctx.fill()
 }
 function line(x,y,u,v,w,color){
  dirty=true;ctx.strokeStyle=color;ctx.lineWidth=w;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(u,v);ctx.stroke()
 }
 const glows=new Map();
 function glow(x,y,w,h,col){
  if(!glows.has(col)){
   const tex=document.createElement('canvas');tex.width=tex.height=96;
   const c=tex.getContext('2d'),grad=c.createRadialGradient(48,48,0,48,48,48);
   grad.addColorStop(0,col+'bc');grad.addColorStop(.52,col+'45');grad.addColorStop(1,col+'00');
   c.fillStyle=grad;c.fillRect(0,0,96,96);glows.set(col,tex)
  }
  dirty=true;ctx.drawImage(glows.get(col),x-w,y-h,w*2,h*2)
 }
 function shatter(x,y,color=tint){
  if(!calm&&sparks.length<22)sparks.push({x,y,color,start:time})
 }
 const ancient=!raid&&stage>=16&&stage<=20;
 // Local +X follows velocity. Two curved faces meet at the illuminated spine.
 function plume(x,y,a,length,width,bend,col=tint){
  dirty=true;ctx.save();ctx.translate(x,y);ctx.rotate(a);
  const g=ctx.createLinearGradient(-length,0,0,0);
  g.addColorStop(0,col+'00');g.addColorStop(.56,col+'bd');g.addColorStop(1,'#fffce0');
  ctx.fillStyle=g;ctx.beginPath();ctx.moveTo(0,0);
  ctx.quadraticCurveTo(-length*.34,bend-width,-length,bend);
  ctx.quadraticCurveTo(-length*.26,bend+width,0,0);ctx.fill();
  ctx.beginPath();ctx.moveTo(0,0);ctx.quadraticCurveTo(-length*.32,bend,-length*.8,bend);
  ctx.strokeStyle=g;ctx.lineWidth=2;ctx.stroke();ctx.restore()
 }
 function stone(x,y,h,w){
  glow(x,y,w*2,w*.55,'#382020');
  ctx.save();ctx.translate(x,y);ctx.scale(w,h);
  for(const [color,points] of [['#563f30',[-1,0,-.74,-.74,.18,-1,1,-.56,.84,0]],['#bf8c4c',[-1,0,-.74,-.74,.18,-1,-.1,-.08]],['#ffe096',[-.74,-.74,.18,-1,1,-.56,.05,-.69]]]){
   ctx.beginPath();for(let j=0;j<points.length;j+=2)ctx.lineTo(points[j],points[j+1]);
   ctx.fillStyle=color;ctx.fill()
  }
  ctx.restore()
 }
 function discharge(x,y,r,t){
  const p=clamp(t/.46);
  if(p>=1||calm)return;
  ctx.save();ctx.globalAlpha=1-p*p;
  for(let i=0;i<9;i++){
   const a=i*2.4,d=r*(.4+i%3*.22)*p,H=(42+i%4*21)*4*p*(1-p);
   const u=x+cos(a)*d,v=y+sin(a)*d*.72;
   glow(u,v,15,5,tint);
   if(stage===17)stone(u,v-H,14,8);
   else plume(u,v-H,Math.atan2(sin(a)*r*.6-(1-2*p)*300,cos(a)*r),22+25*(1-p),8,i%2?8:-8)
  }
  ctx.restore()
 }
 // Charge converges on the caster. The follow-through starts at the combat event.
 function riftCast(b,charge){
  const p=clamp(charge),f=p?0:clamp((time-(b.releaseTime??-1))/.48);
  if(!p&&f===1)return;
  const h=b.size*depth(b.v),r=h*(.45+.19*(p?1-p:0)+.38*f),n=density<.7?6:12;
  ctx.save();ctx.translate(b.u,b.v-h*.43);
  ctx.globalAlpha=.88*(p||1-f);dirty=true;
  if(stage===11){
   // Spores lift clear of the cap, then drift apart.
   for(let i=0;i<n;i++){
    const a=tau*i/n+clock*.7,u=cos(a)*r,v=h*(-.3+.18*sin(a)-.25*f);
    glow(u,v,18,18,tint);dot(u,v,4+i%3,'#ffe4ff');dot(u-4,v+11,2,tint)
   }
  }else if(stage===12){
   ctx.rotate(clock*.55+f);
   ctx.strokeStyle=tint;ctx.lineWidth=2;ctx.beginPath();ctx.arc(0,0,r,0,tau);ctx.stroke();
   for(let i=0;i<12;i++){ctx.rotate(tau/12);line(r,0,r-(i%3?8:18),0,i%3?3:6,'#fff3b0')}
   ctx.rotate(p*p*tau);line(.64*r,0,r,0,5,'#fffad9');dot(r,0,6,tint)
  }else if(stage===13){
   ctx.rotate(clock*.65+p);
   for(let i=0;i<6;i++){
    ctx.rotate(tau/6);ctx.save();ctx.translate(r+f*65,0);ctx.rotate(.65*(1-p)*(1-f));
    for(const s of [-1,1]){
     ctx.fillStyle=s>0?'#efffff':'#78bcff';ctx.beginPath();ctx.moveTo(-16,0);ctx.lineTo(0,s*9);ctx.lineTo(29,0);ctx.fill()
    }
    ctx.restore()
   }
  }else if(stage===14){
   for(const s of [-1,1]){
    ctx.save();ctx.rotate(s*.49);ctx.scale(1,.39);
    for(let i=0;i<n;i++){
     const a=tau*i/n+s*clock*(1+3*p),u=cos(a)*r*1.28,v=sin(a)*r*1.28;
     line(u,v,cos(a-s*.23)*r*1.28,sin(a-s*.23)*r*1.28,3,tint);dot(u,v,5,'#ddfff7')
    }
    ctx.restore()
   }
  }else{
   for(const s of [-1,1]){
    ctx.save();ctx.scale(s,1);ctx.rotate(.45*p-1.1*f);
    for(let i=0;i<2;i++){
     ctx.translate(18,-8);ctx.fillStyle=i?'#ff647e':'#ac6aff';ctx.beginPath();
     ctx.moveTo(.21*r,-r);ctx.quadraticCurveTo(1.6*r,-.28*r,.54*r,.84*r);
     ctx.quadraticCurveTo(1.27*r,-.23*r,.21*r,-r);ctx.fill()
    }
    ctx.restore()
   }
  }
  ctx.restore()
 }
 function abyss(b,rage,shield,until,zones){
  if(calm)return;
  const lean=density<.7,h=b.size*depth(b.v),c=shield?1:clamp(1-until/.55);
  const col=rage?'#ef82ff':'#64ecff',steps=lean?10:18;
  ctx.save();ctx.globalAlpha=.87;
  // The detailed tentacles belong to the body sprite. Highlight the casting gems.
  if(c>0)for(const s of [-1,1])glow(b.u+s*h*.32,b.v-h*.38,12+c*18,14+c*18,col);
  if(shield){
   const r=139+clamp((shield.end-time)/2)*105;
   for(let i=0;i<12;i++){
    const a=i*tau/12+clock;
    line(shield.u+r*cos(a),shield.v+r*.76*sin(a),shield.u+(r+15)*cos(a),shield.v+(r+15)*.76*sin(a),4,'#93ffdb')
   }
  }
  for(const q of zones){
   const t=time-q.fire;
   if(t<-.5)continue;
   if(t>=0&&t<.45)paint?.rise(ctx,element,q.u,q.v,q.r*1.6,120,t,.45-t,calm);
   const spin=q.type==='vortex'||q.type==='cloud';
   if(!spin&&(t<0||t>.48))continue;
   for(let i=0;i<(lean?5:10);i++){
    const a=i*2.4+clock*(spin?3:0);
    if(spin){
     const r=q.r*(1-((clock+i*.31)%1));
     dot(q.u+r*cos(a),q.v+r*.76*sin(a),3+i%3,q.type==='cloud'?'#c791ff':col)
    }else{
     const f=t/.48,x=q.u+q.r*cos(a)*(.25+.68*f),y=q.v+q.r*.35*sin(a)-4*f*(1-f)*(38+i*7);
     line(x,y,x-6*cos(a),y+12*(1-2*f),4*(1-f)+1,'#bbfaff')
    }
   }
  }
  ctx.restore()
 }
 function guardian(b,charge,stunned){
  if(!stunned)crest(b.u,b.v-b.size*.36,b.size,charge,true);
  if(!raid&&!calm&&!stunned&&stage>=11&&stage<=15)riftCast(b,charge);
  if(spell?.naturalWidth&&!stunned){
   const h=b.size*depth(b.v),power=clamp(charge);
   if(stage===17&&b.guardUntil>time){
    for(let i=0;i<6;i++){const a=clock*1.9+i*tau/6;dot(b.u+cos(a)*h*.49,b.v-h*.28+sin(a)*h*.16,5,'#97ffcd')}
   }
   if(power>.03){
    for(let i=0;i<5;i++){
     const a=i*tau/5+clock*2.7,d=h*(.56-.31*power);
     const u=b.u+cos(a)*d,v=b.v-h*.32+sin(a)*d*.45;glow(u,v,8+power*9,6+power*7,tint);dot(u,v,2+power*2,"#fffde9")
    }
   }
  }
  if(!ancient||stunned||calm)return;
  const x=b.u,y=b.v,s=b.size*depth(y),air=stage===16||stage===19;
  const pulse=clamp(charge),beat=sin(clock*(stage===16?4:4.6));
  const h=s*.43+(air?27+beat*14+pulse*36:0);
  const age=time-b.releaseTime;
  if(age>=0&&age<.46)discharge(x,y,s*.64,age);
  if(!air&&!pulse&&stage!==20)return;
  ctx.save();ctx.globalAlpha=.52+pulse*.46;
  for(let i=0;i<8;i++){
   const f=(clock*(.76+pulse*.7)+i*.375)%1,side=i%2?1:-1;
   const u=x+side*s*(.35+.16*f-.23*pulse),v=y-h+(f-.4)*82+beat*15;
   if(stage===20){
    const j=sin(i*19+Math.floor(clock*12))*12;
    if(i<4&&pulse>.1){line(u,v,u+j,v-18,3,tint);line(u+j,v-18,u-6,v-30,2,'#ffffdc')}
   }else if(stage===17)stone(u,v,9+f*10,6);
   else plume(u,v,stage===16?-1.45:1.3*side+1.6,26+f*30,6+4*pulse,side*14);
   glow(u,v,15,12,tint)
  }
  ctx.restore()
 }
 function bolt(b,z,scale){
  const {u:x,v:y,dx,dy,el}=b;
  const mirror=el.classList.contains('mirror-blade'),rebound=el.classList.contains('reflected');
  const col=rebound?'#ff69b3':ancient?tint:b.color||tint;
  const r=(b.large?15:11)*scale,top=y-z*scale;
  if(!paint?.ready?.()&&spell&&b.large&&!rebound)stamp(x,top,3.5*r,.85,Math.atan2(dy,dx)-Math.PI/2);
  const theta=Math.atan2(dy,dx),age=Math.max(0,time-b.born);
  const tail=calm?16:Math.min(1,age*8)*(b.large?87:58)*scale;
  if(!el.hidden){el.hidden=true;el.style.display='none'}
  glow(x,y,2.1*r,.76*r,'#0b1029');
  glow(x,y,1.32*r,.48*r,col);
  ctx.save();ctx.translate(x,top);ctx.rotate(theta);
  for(let i=1;i<=4;i++){
   const k=i/4,skew=calm?0:sin(clock*16-i)*r*k*.78;
   line(0,0,-tail*k,skew,Math.max(1,r*(1.3-k)),col+'48')
  }
  glow(0,0,r*2.1,r*2.1,col);
  if(!rebound&&paint?.shot(ctx,element,0,0,0,r*4.55)){ctx.restore();return}
  if(ancient&&!rebound&&!mirror){
   const len=tail+r*1.6;
   if(stage===17&&b.large)stone(0,r,r*2,r);
   else{
    const count=b.large?1:0;
    for(let j=-count;j<=count;j++)plume(r,0,j*.18,len*(j?.78:1),r*(j?.74:1.4),j*(stage===18?34:14)+(calm?0:sin(clock*17)*4),col);
    if(stage===20){line(0,0,-len*.4,r,3,'#fff');line(-len*.4,r,-len*.7,-r,2,col)}
    dot(0,0,r*.51,'#fffadd')
   }
  }else if(mirror||(!raid&&[6,9,13,19].includes(stage)&&b.large&&!rebound)){
   const h=r*(.7+.23*cos(clock*13));
   for(const [sign,c] of [[-1,'#fffef5'],[1,col]]){
    ctx.fillStyle=c;ctx.beginPath();ctx.moveTo(r*1.62,0);ctx.lineTo(-r*.74,h*sign);ctx.lineTo(-r*1.4,0);ctx.fill()
   }
   line(-r,0,r,0,2,'#fff')
  }else{
   ctx.rotate(-theta);
   const g=ctx.createRadialGradient(-r*.32,-r*.42,0,0,0,r);
   g.addColorStop(0,'white');g.addColorStop(.32,col);g.addColorStop(.85,'#371e56');g.addColorStop(1,col);
   dot(0,0,r,g);
   if(b.large){
    ctx.rotate(clock*3);ctx.strokeStyle='#fffad9';ctx.lineWidth=1.7;ctx.beginPath();ctx.ellipse(0,0,r*1.37,r*.58,0,0,3.2);ctx.stroke()
   }
  }
  ctx.restore()
 }
 function mob(e){
  if(!(e.wind||e.charging||e.cast||e.charge>time))return;
  const col=e.cast?'#e7a0ff':e.charging?tint:'#ff9f5c';
  const y=e.v-e.size*.4*depth(e.v),x=e.u;
  crest(x,y,e.size,e.charge>time?1:.7,e.big);
  if(e.charge>time){
   for(let j=-1;j<=1;j++){
    const u=x-e.ay*j*16,v=y+e.ax*j*16;
    if(ancient&&!calm)plume(u,v,Math.atan2(e.ay,e.ax),j?65:97,j?6:14,j*12,tint);
    else line(u,v,u-e.ax*(j?60:86),v-e.ay*(j?60:86),j?3:8,col+'99')
   }
  }else{
   const r=(e.big?44:21)*(1+.12*sin(clock*17));
   glow(x,y,r,r,col);
   for(let i=0;i<5;i++){
    const a=clock*7+i*tau/5;
    dot(x+cos(a)*r,y+sin(a)*r*.59,2.8,col)
   }
  }
 }
 // Submit the raised rim as two paths instead of one draw per particle.
 const rim=new Float32Array(88*3);
 function ring(x,y,r,col=tint,safe=false){
  if(!(r>0))return;
  const n=Math.min(88,Math.max(18,Math.ceil(r*.21)));
  let count=0;
  ctx.beginPath();
  for(let i=0;i<n;i++){
   const a=tau*i/n,u=x+cos(a)*r,v=y+sin(a)*r/1.32;
   if(u<0||v<200||u>1600||v>925)continue;
   const lift=(safe?11:17)+9*sin(a*7+clock*6);
   ctx.moveTo(u,v);ctx.lineTo(u,v-lift);
   rim[count++]=u;rim[count++]=v-lift
  }
  ctx.lineWidth=3;ctx.strokeStyle=col+'73';ctx.stroke();
  ctx.beginPath();
  for(let i=0;i<count;i+=2){
   const u=rim[i],v=rim[i+1];ctx.moveTo(u+2.4,v);ctx.arc(u,v,2.4,0,tau)
  }
  ctx.fillStyle=col;ctx.fill();
  dirty=true;ctx.beginPath();ctx.ellipse(x,y,r,r/1.32,0,0,tau);
  ctx.strokeStyle=col;ctx.lineWidth=3;ctx.stroke()
 }
 // Keep the moving crest over the same +/-39 floor band as createTide.
 function surge(y,dir){
  if(y<175||y>940)return;
  dirty=true;ctx.save();
  const d=depth(y),phase=clock*6;
  for(let band=0;band<3;band++){
   const base=y+(band-1)*dir*22;
   const crest=x=>base-d*(14+band*5+7*sin(x*.028+phase+band)+5*cos(x*.058-phase*.7)+3*sin(x*.117+phase*2));
   const g=ctx.createLinearGradient(0,base-40*d,0,base+12);
   g.addColorStop(0,'#edffffee');g.addColorStop(.39,'#38d4ffc0');
   g.addColorStop(.74,'#1166bf92');g.addColorStop(1,'#0b2b6b00');
   ctx.beginPath();ctx.moveTo(0,base+12);
   for(let x=0;x<=1600;x+=8)ctx.lineTo(x,crest(x));
   ctx.lineTo(1600,base+12);ctx.fillStyle=g;ctx.fill();
   ctx.beginPath();
   for(let x=0;x<=1600;x+=8)ctx.lineTo(x,crest(x));
   ctx.strokeStyle=band===2?'#edffffdc':'#97efff9e';ctx.lineWidth=band+1;ctx.stroke();
   if(!calm)for(let i=0;i<38;i++){
    const f=(clock*1.7+i*.618+band*.35)%1,x=42*i+21+sin(i*47)*17;
    dot(x+11*f,crest(x)-4*f*(1-f)*(9+18*cos(i)**2),2.6*(1-f),'#e2ffffcf')
   }
  }
  ctx.restore()
 }
 function wall(x,y,u,v,col=tint){
  const len=Math.hypot(x-u,y-v),steps=Math.max(1,Math.min(75,Math.ceil(len/22)));
  if(!len)return;
  // A translucent curtain follows the projected hazard. The bright base is the hit line.
  const g=ctx.createLinearGradient(x,y,x-(v-y)/len*32,y+(u-x)/len*32);
  g.addColorStop(0,col+'94');g.addColorStop(1,col+'00');
  line(x,y,u,v,19,col+'32');line(x,y,u,v,3,'#fffce3');
  ctx.save();ctx.beginPath();ctx.moveTo(x,y);
  for(let i=0;i<=steps;i++){
   const k=i/steps,a=x+(u-x)*k,b=y+(v-y)*k;
   const h=depth(b)*(22+9*sin(i*.67+clock*7)+5*sin(i*1.84-clock*4));
   ctx.lineTo(a+(v-y)/len*h*.55,b-h)
  }
  ctx.lineTo(u,v);ctx.fillStyle=g;ctx.fill();ctx.restore();
  if(!calm)for(let i=0;i<steps;i++){
   const k=(i+(clock*3)%1)/steps,a=x+(u-x)*k,b=y+(v-y)*k;
   if(a<0||a>1600||b<140||b>950)continue;
   const p=(i*.618+clock*1.9)%1;
   dot(a+sin(i)*8*p,b-depth(b)*p*41,2.6*(1-p),'#fffbdc')
  }
 }
 function zone(z,b){
  const {a,el,u:x,v:y,r}=z,t=time-z.at,k=a.kind;
  if(el.hidden||a.echo&&stage===11||t<-.62)return;
  const safe=a.safe||k==='haven'||k==='burst'&&[8,9,10,17,19].includes(stage);
  const painted=paint?.ready?.()&&!safe&&!el.classList.contains('refuge')&&!a.inner&&['columns','rain','zones','burst','slowZone','movingZone','pullZone','teleport','chain'].includes(k);
  if(!safe&&!(painted&&t>=0&&t<.46))elemental(z,k,t);
  if(!safe&&!el.classList.contains('refuge')&&t>=0&&t<.46&&['columns','rain','zones','burst','slowZone','movingZone','pullZone','teleport','chain'].includes(k)&&!a.inner){
   dirty=true;if(paint?.rise(ctx,element,x,y,Math.min(212,r*1.9),Math.min(178,r*1.55),t,.46-t,calm))return
  }
  if(ancient&&!calm&&!safe){
   if(stage===16&&['rain','burst'].includes(k)&&t<0){
    const p=clamp(1+t/.62),u=x+95*(1-p),v=y-305*(1-p*p);
    glow(x,y,14+48*p,8+20*p,tint);glow(u,v,31,44,tint);
    plume(u,v,1.83,55+85*p,27,12);return
   }
   if(stage===19&&(k==='movingZone'||k==='pullZone')&&t>=0){
    for(let i=0;i<22;i++){
     const f=i/22,a=f*17+clock*6,d=r*(.23+.74*f);
     const X=x+cos(a)*d,Y=y+sin(a)*d*.48-f*126;
     plume(X,Y,Math.atan2(.48*cos(a),-sin(a)),26+34*f,6+6*f,-8)
    }
    return
   }
   if(stage===19&&k==='zones'&&t<0){
    const f=clamp(-t/.62),X=x+sin(f*5)*42*f,Y=y-f*236;
    plume(X,Y,1.6+f,82,24,16);glow(X,Y,21,32,tint)
   }
   if(stage===18&&k==='multiDash'&&t>=0){
    const a0=Math.atan2(a.y,a.x);
    for(let i=-1;i<=1;i++)plume(b.u-i*sin(a0)*22,b.v-47+i*cos(a0)*22,a0,Math.min(195,Math.hypot(b.u-x,b.v-y)),20,i*28);
    return
   }
   if(t>=0&&['rain','burst','zones','dive','dash','chain','teleport'].includes(k))discharge(x,y,r,t);
   if(stage===17&&k==='columns'&&t>=0){
    for(let i=0;i<9;i++){
     const p=clamp((t-i*.027)*8)*clamp((.68-t)*6);
     if(p>0)stone(x+sin(i*8)*34,315+i*60,96*p,35*p)
    }
   }
   if(stage===20&&['chain','teleport'].includes(k)&&t>=0){
    const p=clamp(t/.095);
    ctx.save();ctx.globalAlpha=clamp(1-t*2.4);
    let u=x,v=y-364;
    for(let i=1;i<=14;i++){
     const X=x+(i===14?0:sin(i*27+Math.floor(clock*17))*24),Y=y-364+i*26;
     line(u,v,X,Y,14,'#ffbf3944');line(u,v,X,Y,4,'#fffce3');
     if(i%4===0)plume(X,Y,-2,52,5,12);
     u=X;v=Y
    }
    glow(x,y,135*p,72*p,tint);ctx.restore();return
   }
  }
  if(k==='groundWave'){
   if(t<0)return;
   if(stage===7)return surge(parseFloat(el.style.top),y<500?1:-1);
   const radius=stage===20?parseFloat(el.style.getPropertyValue('--radius')):stage===6?105+505*t:parseFloat(el.style.width)*.5;
   ring(x,y,radius);return
  }
  if(k==='sweep'){
   if(t<0)return;
   if(stage===10)return wall(x,275,x,815);
   if(a.to)return wall(x,y,a.to.u,a.to.v);
   const angle=parseFloat(el.style.getPropertyValue('--angle'))||a.angle||0;
   const dx=cos(angle)*1550,dy=sin(angle)*1550/1.32;
   return wall(stage===12?x:x-dx,stage===12?y:y-dy,x+dx,y+dy)
  }
  if(stage===17&&['burst','columns'].includes(k)){
   if(t>=0)for(const d of [-r,r])wall(x+d,270,x+d,810,safe?'#86ffca':tint);
   return
  }
  if(safe){ring(x,y,r,'#80ffba',true);return}
  if(k==='burst'&&stage===15){ring(x,y,a.inner,'#ffdf78',true);ring(x,y,r,'#ffdf78',true);return}
  if(k==='burst'&&stage===13)return;
  if(k==='multiDash'||k==='dash'&&a.du!=null){
   if(t>=0)wall(x,y,b.u,b.v);
   return
  }
  if(['guard','regen','crown','fan'].includes(k)){
   const h=b.size*.45,ratio=clamp(1+t/.62);
   glow(b.u,b.v-h,64*ratio,51*ratio,tint);
   for(let i=0;i<7;i++){
    const a=clock*6+i*tau/7;
    dot(b.u+cos(a)*(90-52*ratio),b.v-h+sin(a)*32,3,tint)
   }
   return
  }
  if(k==='chain'||k==='teleport'){
   if(t>=0){
    for(let i=0;i<9;i++){
     const jitter=j=>j===0?0:sin(j*27+Math.floor(clock*13))*16;
     line(x+jitter(i),y-i*27,x+jitter(i+1),y-(i+1)*27,9,tint+'99');
     line(x+jitter(i),y-i*27,x+jitter(i+1),y-(i+1)*27,3,'#fff')
    }
   }
   return
  }
  if(!calm&&stage>=11&&stage<=15&&r>0&&t>=0&&t<.36){
   const f=t/.36,n=density<.7?5:10;
   ctx.save();ctx.globalAlpha=1-f;
   for(let j=0;j<n;j++){
    const a=j*tau/n+f*(stage===14?2:.45),d=r*(stage===14?1-f:.45+.55*f);
    const u=x+cos(a)*d,v=y+sin(a)*d*.76;
    if(stage===11)dot(u,v-65*f,4+j%4,'#ffd7ff');
    else if(stage===12)line(u,v,u-14*cos(a),v-11*sin(a),4,tint);
    else if(stage===13)line(u,v,u+8,v-37*f,5,'#cffaff');
    else if(stage===14)line(u,v,u+18*sin(a),v-14*cos(a),4,tint);
    else line(u,v,u+19,v-42,4,'#ff698c')
   }
   ctx.restore()
  }
  if(k==='pullZone'||k==='movingZone'||k==='slowZone'){
   if(t<0)return;
   const count=28;
   for(let i=0;i<count;i++){
    const f=i/count,a=f*13+clock*5,rad=r*(1-f*.8);
    const X=x+cos(a)*rad,Y=y+sin(a)*rad/1.32-f*83;
    line(X,Y,X-sin(a)*rad*.24,Y+cos(a)*rad*.18,6*(1-f)+2,tint+'bb')
   }
   return
  }
  if(['rain','zones','columns'].includes(k)&&t>=0&&t<.36){
   const p=t/.36;glow(x,y,r*(1-p),r*.76*(1-p),tint);ring(x,y,r*p);return
  }
  if(k==='burst'||k==='dive'||k==='dash'){
   if(t>=0){glow(x,y,r,r*.76,tint);ring(x,y,r*clamp(t*4.2))}
  }
 }
 function dispose(){
  sparks.length=0;flash=null;
  plane.width=plane.height=0;plane.remove()
 }
 return {elementReady:()=>!!spell?.naturalWidth,dispose,begin,abyss,guardian,cast,bolt,mob,zone,ring,wall,shatter}
}
