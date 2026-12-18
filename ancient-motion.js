(()=>{
// Joint coordinates in a 280-unit-wide local space. Each part rotates around its root.
const rigs={
17:[[103,122,'M0 60H62L88 88 111 113 93 147 68 134 52 128 0 125Z']],
16:[
 [100,99,'M0 0H104L97 55 105 91 94 107 80 113 72 153 0 165Z'],
 [165,99,'M171 0H280V165L189 150 177 116 159 102 174 84Z'],
 [132,143,'M48 155L105 149 133 138 167 148 224 150V230H48Z']],
18:[
 [184,116,'M195 0H280V170L211 174 183 132 191 98 177 78Z'],
 [139,127,'M116 120L153 106 179 133 156 163 145 203H89L94 171 111 155Z']],
19:[
 [90,86,'M0 0H96L78 46 87 77 98 84 70 96 57 127 24 182H0Z'],
 [176,83,'M170 0H280V185L238 189 233 148 210 108 169 90 182 70Z']],
20:[
 [88,109,'M0 0H280V65L168 80 127 78 112 95 86 113 57 97 0 104Z'],
 [165,111,'M165 79L280 76V202L213 178 193 137Z']]
};
const style=document.createElement('style');
style.textContent=`
.ancient-motion{position:absolute;left:0;top:0;width:100%;height:100%;pointer-events:none;transform-origin:center bottom}
.guardian-pet .ancient-motion{object-fit:contain;animation:guardianHover 2.2s ease-in-out infinite;filter:drop-shadow(0 2px 4px #052325a6) drop-shadow(0 0 6px var(--aura))}
.hidden-boss.boss-aiming .ancient-motion{filter:brightness(1.18)}
@media(prefers-reduced-motion:reduce){.ancient-motion{animation:none!important}}
`;
document.head.append(style);
function layer(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;return c}
function rig(img,id,pet){
 const w=pet?168:560,h=Math.round(w*img.naturalHeight/img.naturalWidth),scale=w/280;
 const body=layer(w,h),ctx=body.getContext('2d');
 ctx.drawImage(img,0,0,w,h);ctx.scale(scale,scale);
 const limbs=rigs[id].map(([x,y,d])=>{
  const part=layer(w,h),p=part.getContext('2d'),path=new Path2D(d);
  p.scale(scale,scale);p.clip(path);p.drawImage(body,0,0,280,h/scale);
  // Leave a narrow overlap along each joint to hide seams during rotation.
  ctx.save();ctx.clip(path);ctx.clearRect(0,0,280,h/scale);ctx.restore();
  ctx.save();ctx.lineWidth=16;ctx.beginPath();ctx.arc(x,y,id===19?52:38,0,7);ctx.clip();ctx.stroke(path);ctx.globalCompositeOperation='source-in';
  ctx.drawImage(img,0,0,280,h/scale);ctx.restore();
  return {part,x,y};
 });
 return {body,limbs,w,h,scale}
}
function draw(c,r,id,t,charge,phase){
 const {body,limbs,w,h,scale}=r,H=h/scale;
 const beat=Math.sin(t*3.1),hit=Math.sin(Math.PI*phase)**2,wind=charge;
 const flap=(id===16?.13:.065)*Math.sin(t*(id===16?5:2.6))+.09*wind-.17*hit;
 c.clearRect(0,0,c.canvas.width,c.canvas.height);c.save();c.scale(scale,scale);c.translate(28,H*.2);
 c.translate(140,H);
 if(id===16)c.translate(0,-6+5*beat+5*hit);
 if(id===19)c.translate(0,-12*wind-4*beat-4+10*hit);
 if(id===20)c.transform(1,0,.06*hit-.025*wind,1,0,0);
 c.scale(1, .979+.014*beat-.035*wind-(id===19?.05:0)*hit);
 c.translate(-140,-H);
 function limb(i,a,dy=0){
  const {part,x,y}=limbs[i];c.save();c.translate(x,y+dy);c.rotate(a);c.translate(-x,-y);
  c.drawImage(part,0,0,280,H);c.restore()
 }
 if(id===16||id===19){limb(0,flap);limb(1,-flap)}
 if(id===16)limb(2,.09*Math.sin(t*4-.7)+.12*hit);
 if(id===17)limb(0,.028*beat+.067*wind-.087*hit);
 if(id===18)limb(0,.052*Math.sin(t*3.6)-.09*wind);
 if(id===20)limb(1,.038*Math.sin(t*3.7));
 c.drawImage(body,0,0,280,H);
 if(id===18)limb(1,.078*wind+.018*beat-.03*hit,-4*wind-2+2*hit);
 if(id===20)limb(0,-.035*beat-.075*wind-.105*hit,3*wind+4*hit);
 const color={16:'#ff972e',17:'#6bffc0',18:'#7deaff',19:'#fff1ab',20:'#fff168'}[id];
 function flare(x,y,r){
  const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,'#fff');g.addColorStop(.28,color);g.addColorStop(1,color+'00');
  c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r)
 }
 c.globalCompositeOperation='lighter';c.globalAlpha=.18+.10*beat+.28*wind+.42*hit;
 if(id===18){flare(81,107,18);flare(145,50,20);flare(115,21,12)}
 if(id===17){flare(176,24,21);flare(197,95,12)}
 if(id===19)flare(110,111,17);
 if(id===16)for(let i=0;i<7;i++){const v=(t*.65+i*.143)%1;flare(135+Math.sin(i*14+t)*86,H-60*v,5*(1-v))}
 if(id===20){
  flare(53,44,22);flare(165,39,24);
  if(wind||hit>.25){c.strokeStyle=color;c.lineWidth=2;c.beginPath();c.moveTo(44,43);
   for(let i=1;i<=8;i++)c.lineTo(44+i*15,41+Math.sin(Math.floor(t*14)+i*4)*10);
   c.stroke()}
 }
 if(hit&&id===18){c.globalAlpha=hit;c.strokeStyle=color;c.lineWidth=3;c.beginPath();c.ellipse(116,H-3,55*phase,7*phase,0,0,7);c.stroke()}
 c.restore()
}
window.ancientMotion=function(img){
 const id=Number(img.src.match(/ancient-(16|17|18|19|20)\.webp/)?.[1]);
 if(!id||!window.Path2D||matchMedia('(prefers-reduced-motion: reduce)').matches)return img;
 const el=img.parentElement,pet=el.classList.contains('guardian-pet');
 const c=document.createElement('canvas'),p=c.getContext('2d');if(!p)return img;
 c.className='ancient-motion';c.setAttribute('aria-hidden','true');
 let start=-Infinity,last=-Infinity,t=0,r;
 img.strike=()=>{start=performance.now()};
 function frame(now){
  if(!el.isConnected||!img.isConnected)return;
  if((typeof mode==="undefined"||mode==="running"||pet)&&now-last>=(pet?49:32)&&!document.hidden&&el.getClientRects().length){
   t+=Math.min(.08,(now-last)/1000);last=now;
   if(c.style.scale!==img.style.scale)c.style.scale=img.style.scale;
   const phase=Math.min(1,(now-start)/520);
   draw(p,r,id,t,+el.classList.contains('boss-aiming'),phase)
  }
  requestAnimationFrame(frame)
 }
 function ready(){
  if(!img.naturalWidth||!img.src.includes('ancient-')||!el.isConnected)return;
  r=rig(img,id,pet);c.width=Math.round(r.w*1.2);c.height=Math.round(r.h*1.4);c.style.cssText='width:120%;height:140%;left:-10%;top:-20%';
  draw(p,r,id,0,0,1);el.append(c);img.style.visibility='hidden';requestAnimationFrame(frame)
 }
 if(img.complete)queueMicrotask(ready);else img.addEventListener('load',ready,{once:true});
 return c
}
})();
