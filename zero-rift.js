function riftCrystal(){
 return `<svg viewBox="0 0 160 130" aria-hidden="true">
 <ellipse fill="#081739" opacity=".65" cx="80" cy="115" rx="77" ry="15"/>
 <path fill="#182748" stroke="#5692ba" stroke-width="4" d="M4 103L30 73 89 61 133 77 156 109 85 127Z"/>
 <path fill="#526da0" d="M6 102L33 74 82 65 131 79 103 94 66 91Z"/>
 <path fill="#ffcf76" d="M10 108L50 102 68 114 122 101 85 118 48 106Z"/>
 <g stroke="#9cffff" stroke-width="3" fill="#0ec6f2"><path d="M47 50L83 2 119 38 86 101Z"/><path d="M12 68L18 40 38 60 33 86Z M122 61L149 36 145 70 125 88Z"/></g>
 <path fill="#1666be" d="M48 50L88 56 118 38 86 101Z"/><path fill="#eaffff" d="M48 50L83 2 69 43 88 56Z"/><path fill="#6ff" d="M88 56L119 38 86 101Z"/></svg>`
}
function createRiftPattern({zone,me,b,dist,hurt,shoot,say,land,move,canPull,paint}){
 const depth=1.32;
 function warn(a){
  const phase=b.engine.phase;
  if(a.kind==='crown'){
   say('중력 탄환 · 수정 뒤로 숨으세요');zone(me,61,a)
  }else if(a.kind==='dash'){
   say('공간 돌진 · 화살표 옆으로 피하세요');
   zone(b,99,{...a,du:me.u-b.u,dv:me.v-b.v})
  }else if(a.kind==='pullZone'){
   say('중력장 · 점프해서 중심을 벗어나세요');zone(me,227+phase*12,a)
  }else{
   const burst=a.kind==='burst',count=burst?a.zones+phase-1:a.count+phase-1;
   say(burst?'균열 폭발 · 먼저 터진 자리로 이동하세요':'공간 낙석 · 주황색 원을 피하세요');
   const r=burst?166:84,points=[{u:me.u,v:me.v}];
   const start=Math.atan2((560-me.v)*depth,800-me.u);
   for(const radius of [r*1.64,r*2.9,r*4.4]){
    for(let i=0;i<12&&points.length<count;i++){
     const angle=start+Math.PI*i*5/6;
     const p={u:me.u+radius*Math.cos(angle),v:me.v+radius*Math.sin(angle)/depth};
     if(land.free(p.u,p.v)&&points.every(q=>dist(p,q)>r*1.42))points.push(p)
    }
   }
   points.forEach((p,i)=>zone(p,r,{...a,order:i+1},i*(burst ? .47 : .13)))
  }
 }
 function decorate(el,a){
  if(a.kind==='dash'){
   const len=Math.hypot(a.du,a.dv*depth);
   el.style.width=len+'px';el.style.height='198px';
   el.style.transform='translateY(-50%) scaleY('+(1/depth)+') rotate('+Math.atan2(a.dv*depth,a.du)+'rad)'
  }
  if(a.kind==='burst')el.innerHTML='<strong>'+a.order+'</strong>'
 }
 function cast(z,t,dt){
  const {el,a,r}=z,d=dist(z,me);
  switch(a.kind){
   case 'crown':{
    const n=a.count+2*(b.engine.phase-1);
    for(let i=0;i<n;i++)shoot(b,z,true,a.damage,(i-(n-1)/2)*.25);
    return false
   }
   case 'dash':{
    const k=t<.45?Math.sin(t/.45*Math.PI/2):Math.cos(Math.min(1,(t-.45)/.68)*Math.PI/2);
    b.u=z.u+k*a.du;b.v=z.v+k*a.dv;paint(b);
    if(t<.5&&dist(b,me)<99)hurt(a.damage);
    return t<1.13
   }
   case 'pullZone':
    if(d<r&&canPull()){
     const k=Math.min(1,dt*(210-80*d/r)/Math.max(1,d));
     move(me,(z.u-me.u)*k,(z.v-me.v)*k);
     if(d<r*.31)hurt(a.damage)
    }
    return t<a.duration;
   default:
    if(d<r)hurt(a.damage);
    return t<.32
  }
 }
 return {warn,decorate,cast}
}
