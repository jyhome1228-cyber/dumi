function mirrorCover(){
 return `<svg viewBox="0 0 160 130" aria-hidden="true">
 <ellipse cx="80" cy="113" rx="76" ry="16" fill="#242751" opacity=".6"/>
 <path fill="#433e71" d="M9 95L80 77 151 95V109L80 126 9 109Z"/>
 <path fill="#f2c886" d="M9 95L80 76 151 95 80 114Z"/>
 <path fill="#6a699e" d="M23 93L80 80 138 93 80 107Z"/>
 <path d="M30 94V40Q80 -29 130 40V94L80 104Z" fill="#474477" stroke="#402e4d" stroke-width="4"/>
 <path d="M37 91V41Q80 -20 123 41V91L80 99Z" fill="#8ccdfa" stroke="#ffda99" stroke-width="7"/>
 <path fill="#4966ad" d="M43 47L58 30 62 86 119 63 119 88 80 95 43 88Z"/>
 <path fill="#ddffff" d="M43 59L83 18 95 24 43 78ZM71 77L107 34 113 40Z"/>
 <path fill="#6b56ad" stroke="#fff0bf" stroke-width="3" d="M80 0L95 16 80 32 65 16Z"/>
 <path fill="#feffff" d="M103 47L106 57 116 60 106 63 103 73 100 63 90 60 100 57Z"/></svg>`
}
function reflectMirrorShot(q,dt,land,impact){
 const u=q.u+q.dx*dt,v=q.v+q.dy*dt;
 if(land.clear(q.u,q.v,u,v))return;
 const hitU=!land.clear(q.u,q.v,u,q.v),hitV=!land.clear(q.u,q.v,q.u,v);
 if(hitU||!hitV)q.dx=-q.dx;
 if(hitV||!hitU)q.dy=-q.dy;
 q.reflect=false;q.el.classList.add('reflected');
 q.el.style.setProperty('--bearing',Math.atan2(q.dy,q.dx)+'rad');
 impact(q,'#ffe0fa')
}
function createMirrorPattern({zone,me,b,dist,hurt,shoot,say,land,bolts}){
 const depth=1.32,point=(u,v)=>({u,v});
 let side=1;
 // Mirror the target across the back or front edge, then clip the return ray.
 function beam(a,edge){
  const ratio=(edge-b.v)/(2*edge-me.v-b.v);
  const hit=point(b.u+(me.u-b.u)*ratio,edge);
  const du=hit.u-b.u,dv=b.v-edge;
  const k=Math.min((du>0?1490-hit.u:hit.u-110)/Math.max(.01,Math.abs(du)),(dv>0?818-edge:edge-296)/Math.abs(dv));
  const end=point(hit.u+du*k,hit.v+dv*k);
  const pts=[point(b.u,b.v),hit,end];
  for(let i=0;i<2;i++)zone(pts[i],32,{...a,to:pts[i+1],returning:i===1})
 }
 function sanctuary(a){
  // Prefer a reachable refuge within a second of walking, away from the boss.
  const candidates=[],rot=Math.atan2((555-me.v)*depth,800-me.u);
  for(const length of [310,230,165])for(let i=0;i<16;i++){
   const angle=rot+Math.PI*i/8,p=point(me.u+length*Math.cos(angle),me.v+length*Math.sin(angle)/depth);
   if(p.v<375||p.v>750||!land.clear(me.u,me.v,p.u,p.v)||dist(p,b)<175)continue;
   if(candidates.every(q=>dist(q,p)>235))candidates.push(p)
  }
  const safe=candidates[0]||point(me.u,me.v);
  zone(safe,139,{...a,safe:true});
  const decoys=candidates.slice(1);
  for(const p of [point(562,422),point(1038,706),point(1050,422),point(552,700)]){
   if(dist(safe,p)>258&&dist(b,p)>156&&decoys.every(q=>dist(q,p)>240))decoys.push(p)
  }
  for(const p of decoys.slice(0,a.zones-1))zone(p,107,{...a,safe:false})
 }
 function warn(a){
  switch(a.kind){
   case 'crown':
    say('반사 탄환 · 분홍색으로 바뀌면 다시 튕기지 않아요');zone(me,59,a);break;
   case 'fan':
    say('거울 칼날 · 칼날 사이로 피하세요');zone(b,98,{...a,aim:point(me.u,me.v)});break;
   case 'groundWave':
    say('결정 파동 · 점프로 넘으세요');zone(b,99,a);
    if(b.engine.phase===3)zone(b,99,a,1.03);
    break;
   case 'sweep':
    say('반사 광선 · 꺾인 선 밖으로 이동하세요');
    side*=-1;beam(a,side<0?296:818);
    if(b.engine.phase===3)beam(a,side<0?818:296);
    break;
   case 'burst':
    say('거울 붕괴 · 푸른 거울 안으로!');sanctuary(a);break
  }
 }
 function decorate(el,a){
  if(a.kind==='sweep'){
   const dx=a.to.u-parseFloat(el.style.left),dy=a.to.v-parseFloat(el.style.top);
   el.style.width=Math.hypot(dx,dy*depth)+'px';
   el.style.height='56px';
   el.style.transform='translateY(-50%) scaleY('+(1/depth)+') rotate('+Math.atan2(dy*depth,dx)+'rad)';
   if(a.returning)el.classList.add('bounce')
  }
  if(a.kind==='burst'){
   el.classList.add(a.safe?'refuge':'cracked');
   el.innerHTML=a.safe?'<strong>안전</strong>':'<strong>×</strong>'
  }
 }
 function cast(z,t){
  const {el,a,r}=z,phase=b.engine.phase;
  if(a.kind==='crown'||a.kind==='fan'){
   const bounce=a.kind==='crown',n=a.count+2*(phase-1);
   for(let j=0;j<n;j++){
    const spread=bounce?.33:.25;
    shoot(b,bounce?z:a.aim,true,a.damage,(j-(n-1)*.5)*spread);
    const shot=bolts.at(-1);
    if(bounce){shot.reflect=true;shot.end=elapsed+4;shot.el.classList.add('prism')}
    else{shot.dx*=1.28;shot.dy*=1.28;shot.el.classList.add('mirror-blade')}
   }
   return false
  }
  if(a.kind==='groundWave'){
   const radius=r+t*(515+phase*22);
   el.style.width=2*radius+'px';el.style.height=2*radius/depth+'px';
   if(Math.abs(dist(me,z)-radius)<32)hurt(a.damage);
   return radius<1390
  }
  if(a.kind==='sweep'){
   const dx=a.to.u-z.u,dy=(a.to.v-z.v)*depth;
   const u=me.u-z.u,v=(me.v-z.v)*depth;
   const k=Math.min(1,Math.max(0,(u*dx+v*dy)/(dx*dx+dy*dy||1)));
   if(Math.hypot(u-k*dx,v-k*dy)<r)hurt(a.damage);
   return t<.65
  }
  if(a.kind==='burst'){
   if(a.safe&&dist(me,z)>r)hurt(a.damage);
   return t<.68
  }
  return false
 }
 return {warn,decorate,cast}
}
