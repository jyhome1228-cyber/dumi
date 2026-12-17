// Per-hazard camera: x/y on the arena floor, z is height above that floor.
// Repaint from the same clock and radius used for collision checks.
const DumiKinetic=(()=>{
 const tau=Math.PI*2,clamp=x=>Math.min(1,Math.max(0,x)),calm=matchMedia('(prefers-reduced-motion:reduce)');
 const palettes={
  sea:['#092556','#146eab','#54e7f8','#deffff'],ink:['#251342','#512685','#bb80ff','#eedbff'],
  iron:['#173333','#478273','#7ff9d3','#fff7b2'],stone:['#30302d','#956240','#ffb855','#ffedb2'],
  leaf:['#0b372e','#347755','#8edd69','#ffffa7'],slime:['#460f4a','#a41b77','#ff59b9','#ffe3ff'],
  ice:['#203670','#5676c8','#a3edff','#fff'],fire:['#511535','#d84224','#ffac42','#fff7cd']
 };
 function paint(el,key,t,life,theme){
  if(t<-.68||t>=life){
   if(el._kinetic){el._kinetic.canvas.remove();delete el._kinetic;el.classList.remove('kinetic-host')}
   return
  }
  let fx=el._kinetic;
  if(!fx){
   const canvas=document.createElement('canvas'),w=Math.min(520,Math.max(180,Math.round((parseFloat(el.style.width)||180)*1.4)));
   canvas.width=w;canvas.height=Math.round(w*1.4);canvas.className='kinetic-cast';canvas.setAttribute('aria-hidden','true');
   const ctx=canvas.getContext('2d');if(!ctx)return;
   el.append(canvas);el.classList.add('kinetic-host');
   fx=el._kinetic={canvas,ctx,last:-1}
  }
  const frame=Math.floor((t+1)*(calm.matches?12:40));if(fx.last===frame)return;fx.last=frame;
  const {canvas,ctx:c}=fx,w=canvas.width;
  c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,w,canvas.height);
  c.setTransform(w/260,0,0,w/260,w/2,w);
  const [dark,mid,bright,white]=palettes[theme]||palettes.sea;
  const phase=clamp(1+t/.68),age=Math.max(0,t),p=age/life,end=clamp((life-t)/Math.min(.22,life*.33));
  const clock=calm.matches?0:t,spin=clock*4;
  c.globalAlpha=end;
  function oval(x,y,rx,ry,color){
   c.fillStyle=color;c.beginPath();c.ellipse(x,y,Math.max(.01,rx),Math.max(.01,ry),0,0,tau);c.fill()
  }
  function arc(x,y,r,a,b,col,width,flat=.758){
   c.strokeStyle=col;c.lineWidth=width;c.lineCap='round';c.beginPath();c.ellipse(x,y,r,r*flat,0,a,b);c.stroke()
  }
  function face(points,col){
   c.fillStyle=col;c.beginPath();for(const [x,y] of points)c.lineTo(x,y);c.closePath();c.fill()
  }
  function gem(x,y,z,r,stretch=1){
   const h=y*.758-z;
   const g=c.createRadialGradient(x-r*.31,h-r*.4,0,x,h,r*1.09);
   [[0,white],[.22,bright],[.6,mid],[.89,dark],[1,bright]].forEach(([s,col])=>g.addColorStop(s,col));
   oval(x,h,r,r*stretch,g);oval(x-r*.29,h-r*.37,r*.21,r*.095,white)
  }
  function spike(x,y,h,r,sway){
   const v=.758*y;
   face([[x-r,v],[x+sway,v-h],[x+r,v],[x,v+r*.43]],dark);
   face([[x-r,v],[x+sway,v-h],[x,v-h*.22],[x,v+r*.43]],mid);
   face([[x-r,v],[x+sway,v-h],[x-r*.38,v-h*.24]],bright);
   face([[x+sway,v-h],[x+r*.53,v-h*.39],[x+sway*.82,v-h*.71]],white)
  }
  const falling=/rockfall|drops|rockets|slam|rain|fist|punch/.test(key);
  const wheel=/saw|gear-wave/.test(key);
  const swirl=/vortex|cloud|ring|puddle/.test(key);
  const jet=/beam|pillar|shield|core|punch|rockets/.test(key);
  const tentacle=/tentacles|roots/.test(key);
  const base=t<0?.22+.5*phase:.9;
  oval(0,3,83*base,49*base,dark+'88');
  for(let i=0;i<3;i++)arc(0,0,94-(i%2)*6,spin+i*tau/3,spin+i*tau/3+1.1,bright,2.8);
  if(t<0){
   for(let i=0;i<8;i++){
    const a=tau*i/8+spin*.45,r=(1-phase)*73+14;
    oval(Math.cos(a)*r,Math.sin(a)*r*.758,2+phase,2,white)
   }
   if(/fist|punch/.test(key)){
    const z=(calm.matches?38:152)*(1-phase*phase);
    c.save();c.translate(0,-z);c.rotate(-.2*(1-phase));
    face([[-45,-74],[26,-82],[48,-53],[39,-14],[-46,-14]],dark);
    face([[-42,-70],[23,-78],[36,-56],[-42,-41]],mid);
    for(let i=0;i<4;i++){
     const x=i*23-47,y=-39+Math.abs(i-1.5)*4;
     face([[x,y],[x+18,y-5],[x+21,-8],[x+3,-2]],mid);
     face([[x,y],[x+18,y-5],[x+15,y+2],[x+3,y+6]],bright);
     face([[x+18,y-5],[x+21,-8],[x+15,-5],[x+15,y+2]],dark)
    }
    c.restore()
   }else if(falling){
    const z=(calm.matches?50:186)*(1-phase*phase);
    if(theme==='stone')spike(0,-z*1.32,57,37,-14);else gem(0,0,z+17,24)
   }else if(jet)arc(0,0,16+phase*31,-spin,5-spin,white,3);
   return
  }
  const ramp=calm.matches?1:1-Math.pow(1-clamp(age/.14),3),h=ramp*(1-.35*p);
  oval(0,0,95,70,mid+'9c');
  arc(0,0,Math.min(102,18+age*280),0,tau,bright,5*(1-p)+1);
  if(wheel){
   const a=clock*7;
   for(let i=0;i<12;i++){
    const s=a+i*tau/12;
    const pt=(r,d)=>[r*Math.cos(s+d),r*.7*Math.sin(s+d)-27];
    face([pt(50,-.22),pt(87,0),pt(88,.21),pt(50,.28)],i%2?bright:white)
   }
   oval(0,-20,62,45,dark);oval(0,-29,61,43,mid);arc(0,-29,51,0,tau,bright,4,.7);
   for(let i=0;i<6;i++)oval(Math.cos(a+i*tau/6)*37,Math.sin(a+i*tau/6)*26-29,7,5,dark);
   gem(0,0,30,20)
  }else if(tentacle){
   for(let i=-1;i<=1;i++){
    const dir=i||-1,base=i*45;
    const center=n=>base+dir*Math.sin(n*4+clock*4)*n*37;
    const y=n=>i*12-n*(i?106:151)*h;
    const fill=c.createLinearGradient(base-24,0,base+21,0);
    [dark,mid,bright,mid,dark].forEach((col,k)=>fill.addColorStop(k/4,col));
    const pts=[];
    for(let j=0;j<=24;j++){const n=j/24;pts.push([center(n)-20*(1-n),y(n)])}
    for(let j=24;j>=0;j--){const n=j/24;pts.push([center(n)+20*(1-n),y(n)])}
    face(pts,fill);
    c.beginPath();c.strokeStyle=bright;c.lineWidth=2;
    for(let j=0;j<=24;j++){const n=j/24;c.lineTo(center(n)-17*(1-n),y(n))}
    c.stroke();
    if(theme==='sea')for(let j=1;j<8;j++){
     const n=j/9,x=center(n)+dir*10*(1-n),r=5*(1-n);
     oval(x,y(n),r,r*.8,white);oval(x,y(n),r*.58,r*.45,mid)
    }
   }
  }else if(key==='liquid-wave'||key==='wave'||key==='liquid-splash'){
   const g=c.createLinearGradient(0,-99,0,32);
   [white,bright,mid,dark].forEach((col,i)=>g.addColorStop(i/3,col));
   for(let row=0;row<2;row++){
    const pts=[];
    for(let i=-45;i<=45;i++){
     const x=i*1.94,curve=Math.sqrt(1-(i/45)**2);
     const y=27*row-curve*h*(78-21*row+19*Math.sin(i*.16+clock*9)+10*Math.cos(i*.28-clock*6));
     pts.push([x,y])
    }
    c.beginPath();for(const [x,y] of pts)c.lineTo(x,y);
    c.bezierCurveTo(64,61+row*12,-64,61+row*12,-87,27*row);
    c.fillStyle=g;c.fill();c.beginPath();for(const [x,y] of pts)c.lineTo(x,y);
    c.strokeStyle=row?bright:white;c.lineWidth=4;c.stroke();
    for(let i=0;i<6;i++){
     const [x,y]=pts[7+i*14],n=(age*2.2+i*.37)%1;
     gem(x,0,-y+4*n*(1-n)*40,6*(1-n)+2)
    }
   }
  }else if(jet){
   const height=(key==='machine-beam'?88:155)*h;
   const g=c.createLinearGradient(-54,0,54,0);
   [dark+'00',bright+'ae',white,bright+'ae',dark+'00'].forEach((col,i)=>g.addColorStop(i/4,col));
   c.fillStyle=g;c.fillRect(-54,-height,108,height);
   for(let i=0;i<4;i++){
    const z=((clock*2+i*.25)%1)*height;
    arc(0,-z,49-z*.18,spin+i,spin+i+4.7,bright,3,.35)
   }
  }else if(swirl){
   for(let i=0;i<7;i++){
    const a=i*2.4+spin,r=12+i*12;
    arc(0,-(6-i)*3,r,a,a+4, i%2?bright:mid,8);
    gem(Math.cos(a)*r,Math.sin(a)*r,10+7*Math.sin(a),5+i)
   }
  }else if(theme==='stone'||theme==='ice'||theme==='leaf'){
   for(let i=0;i<7;i++){
    const x=(i-3)*24;
    spike(x,25*Math.sin(i*5),(145-Math.abs(x))*h,20,x*.55)
   }
  }else{
   for(let i=0;i<12;i++){
    const a=i*tau/12+spin*.25;
    gem(Math.cos(a)*63,Math.sin(a)*63,(18+23*Math.sin(i*4+spin)+31)*h,16,1.25)
   }
   gem(0,0,h*50,36)
  }
  if(!calm.matches)for(let i=0;i<18;i++){
   const n=clamp(age/(.34+.032*(i%7))),a=i*2.4,r=20+85*n;
   if(n<1)oval(Math.cos(a)*r,Math.sin(a)*r*.758-4*n*(1-n)*(50+i%5*19),4*(1-n)+1,6*(1-n)+1,i%2?bright:white)
  }
 }
 const region=i=>['leaf','leaf','leaf','fire','fire','ink','ice','sea','fire','ice','ink','slime','stone','ice','ink','ink','fire','stone','ice','fire','iron'][i]||'ice';return {paint,region}
})();
