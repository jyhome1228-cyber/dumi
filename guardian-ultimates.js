/* Guardian signature arts. Existing boss portraits + MonsterArt's painted attack sheets.
 * Each entry is a distinct signature choreography, not an item tier. */
const DumiUltimates=(()=>{
 const rows=[
 // name, effect, motion, target count, reach, attack multiplier, seconds, MP, strikes, status, color, art theme
 ['세 갈래 내려찍기','tripleRoot','slam',5,480,5.6,20,35,3,'','#b3ed77',0],
 ['뿌리 솟기','rootRise','rise',6,540,5.0,20,35,3,'bind','#a8e177',0],
 ['너울 파도','surf','sweep',5,630,5.4,20,35,2,'','#87e6ff',2],
 ['삼중 돌진','goldRush','dash',3,690,7.0,20,40,3,'','#ffe28a',1],
 ['화염 깃털비','emberRain','hover',6,640,5.4,20,40,4,'','#ff9959',4],
 ['월식 폭발','eclipseRing','orbit',7,590,5.1,20,40,2,'','#d0b4ff',10],
 ['빙주 폭발','icePillars','rise',5,550,5.0,20,35,2,'freeze','#a0e9ff',6],
 ['촉수 내려찍기','tentacle','slam',4,650,6.4,20,40,3,'','#60d7e7',2],
 ['화산 폭발','volcano','recoil',7,620,5.7,20,40,3,'','#ff804f',8],
 ['바람 칼날','windBlade','sweep',5,720,5.7,20,35,3,'','#b7e7ff',9],
 ['심판의 광선','judgmentBeam','charge',2,730,8.1,20,40,3,'','#f7dcff',10],
 ['포자 폭발','sporeCloud','pulse',7,510,4.8,20,35,4,'','#c5e78a',11],
 ['시간 정지','timeClock','phase',5,550,4.7,20,40,2,'freeze','#f8d493',12],
 ['반사 광선','mirrorRay','reflect',4,680,6.3,20,40,3,'','#c3e0ff',6],
 ['블랙홀','blackHole','orbit',7,660,5.3,20,40,4,'bind','#af9aff',13],
 ['심연 광선','shadowBeam','charge',2,730,8.3,20,45,3,'','#c88af5',5],
 ['불꽃의 재생','phoenix','ascend',4,550,4.5,20,40,3,'heal','#ffb65d',8],
 ['대지의 지진','earthquake','slam',7,610,5.9,20,40,3,'','#d5d68d',0],
 ['연속 돌진','wolfDash','dash',3,730,7.2,20,40,4,'','#aadec9',9],
 ['천공의 급강하','griffinDive','dive',4,680,7.0,20,40,2,'','#ffe3a0',4],
 ['연쇄 번개','lightning','recoil',6,720,5.8,20,40,4,'','#e4dbff',15],
 ['대해일','coralTide','sweep',7,660,5.0,20,40,2,'','#64e6d0',2],
 ['물기둥','mistFountain','rise',5,600,5.2,20,35,3,'','#a4e3ed',2],
 ['항구의 촉수 내려찍기','anchor','drop',2,680,8.0,20,40,2,'bind','#90c7d0',2],
 ['빙하 해류','glacialCurrent','sweep',6,650,5.1,20,40,3,'freeze','#9ceaff',6],
 ['심해 소용돌이','abyssVortex','orbit',6,680,5.7,20,40,4,'','#749bff',2],
 ['정원의 해일','gardenWave','glide',7,690,5.2,20,40,3,'','#91efc0',2],
 ['되돌아오는 파도','returnWave','reverse',5,700,6.0,20,40,2,'','#92d9ff',2],
 ['검은 태양','blackSun','hover',6,650,6.1,20,45,3,'','#ff9477',8],
 ['두 번 울리는 해일','doubleWave','double',6,720,5.9,20,40,2,'','#ffbd8b',2],
 ['백룡의 숨결','whiteBreath','glide',4,740,7.1,20,45,4,'','#ddffff',13],
 ['톱니바퀴 발사','gearThrow','spin',5,680,6.1,20,40,3,'','#dfc48d',3],
 ['화염 분출','steamJet','recoil',5,640,6.0,20,40,3,'','#ffca8d',8],
 ['피스톤 강타','piston','slam',3,640,7.8,20,40,4,'','#9ce5e2',9],
 ['진자 낙하','pendulum','swing',4,680,6.8,20,40,3,'bind','#ffe1a6',12],
 ['붉은 심장 파동','heartPulse','pulse',7,710,6.4,20,45,4,'','#ff7279',4],
 ['이끼의 파동','mossRipple','rise',6,540,5.0,20,35,3,'bind','#a7c572',0],
 ['고대 룬 충격','runeImpact','slam',7,610,5.9,20,40,3,'','#c8be86',0],
 ['포자 폭풍','sporeStorm','pulse',7,510,4.8,20,35,4,'','#b7e879',11],
 ['거인의 뿌리','giantRoots','slam',5,480,5.6,20,35,3,'bind','#95b96b',0],
 ['생명의 심장','lifeHeart','ascend',4,550,4.5,20,40,3,'heal','#78e9ad',0]
 ];
 const hidden={
 abyss:['심해의 소용돌이','deepMaelstrom','orbit',7,710,5.9,20,40,4,'','#76dcff',2],
 machine:['동력포','powerCannon','charge',2,750,8.3,20,45,3,'','#a5ffe9',15],
 giant:['암석 봉인','ancientStone','drop',5,610,6.2,20,40,3,'bind','#d5efad',0],
 liquid:['침식 전류','oozeChain','reflect',6,690,5.8,20,40,3,'','#ffb3ef',11]
 };
 function get(id){
  const r=rows[String(id)]||hidden[id];if(!r)return null;
  const [name,effect,motion,targets,range,mult,cooldown,cost,hits,status,color,theme]=r;
  return {id:String(id),name,effect,motion,targets,range,mult,cooldown,cost,hits,status,color,theme,duration:hits>3?1.65:hits>2?1.4:1.22};
 }
 function build(g){const p=g&&get(g.id);if(!p)return null;
  const level=Math.max(1,Math.min(10,Number(g.level)||1));
  return {...p,boss:g.name,art:g.art,level,mult:p.mult*(1+(level-1)*.035),heal:p.status==='heal'?.20:0,freeze:p.status==='freeze'?1.8:p.status==='bind'?1.2:0,type:p.targets<=2?'strike':p.status==='heal'?'heal':p.status==='freeze'?'ice':'burst'}
 }
 // Total budget across all ticks, including critical hits. Separate from auto-area's per-volley curve.
 function damage(u,{max,boss,difficulty,attack,form=0}){
  const grade={easy:[.17,.041,.98],normal:[.105,.023,.86],hero:[.052,.013,.58],legend:[.031,.007,.40]}[difficulty]||[.105,.023,.86];
  const [bossCap,bossFloor,mobCap]=grade;
  const focus=u.targets<=2?1:u.targets<=4?.90:u.targets<=6?.80:.70;
  const utility=u.status ? .92 : 1;
  const cap=Math.max(1,Math.floor(max*(boss?bossCap*focus*utility:mobCap)));
  const raw=Math.min(cap,Math.max(1,Math.round(attack*(form+1)*u.mult*(boss?(.7+bossCap*2):1)),boss?Math.round(max*bossFloor*focus*utility):1));
  return {raw,cap};
 }
 function slices(total,count){return Array.from({length:count},(_,i)=>Math.floor(total*(i+1)/count)-Math.floor(total*i/count))}
 function delays(u){return Array.from({length:u.hits},(_,i)=>.30+i*(u.duration-.49)/Math.max(1,u.hits-1))}
 function select(u,list,x,y){return list.filter(e=>Math.hypot(e.x-x,e.y-y)<=u.range).sort((a,b)=>(u.targets<=2?Number(b.i>=5)-Number(a.i>=5):0)||Math.hypot(a.x-x,a.y-y)-Math.hypot(b.x-x,b.y-y)).slice(0,u.targets)}
 function describe(u){return '최대 '+u.targets+'마리 · '+u.hits+'연타'+(u.freeze?' · 일반 적 '+u.freeze+'초 '+(u.status==='freeze'?'빙결':'속박'):'')+(u.heal?' · 최대 체력 20% 회복':'')+' · 공격 배율 '+u.mult.toFixed(1)+'×'}
 // Signature renderer: the existing painted sheets supply projectiles and impact sprites.
 // Individual attack names choose separate choreographies and motion paths.
 // Compress only oversized painted art; keep small hits and all attack geometry intact.
 function artScale(w,h,mobile=false){
  const size=Math.max(w,h),threshold=72,limit=mobile?112:144;
  if(size<=threshold)return 1;
  return Math.min(limit,threshold+(size-threshold)*(mobile?.52:.68))/size;
 }
 function paint(c,o,t,art,sprite,reduced=false,mobile=false){
  const u=o.u,a=(t-o.at)/u.duration;if(a<0||a>=1)return;
  const x=o.x,y=o.y,targets=o.targets.length?o.targets:[{x:x+o.dir*100,y:y-30}],q=targets[0],dir=Math.sign(q.x-x)||o.dir||1;
  const fade=Math.min(1,a*8,(1-a)*5),s=Math.sin(Math.PI*a),R=u.range*.43,theme=u.theme;
  const g=(f)=>Math.max(0,Math.min(1,f));
  c.save();c.globalAlpha=fade;c.strokeStyle=u.color;c.fillStyle=u.color;c.lineWidth=3;
  const ring=(xx,yy,rx,ry,alpha=1)=>{c.save();c.globalAlpha*=alpha;c.beginPath();c.ellipse(xx,yy,Math.max(2,rx),Math.max(2,ry),0,0,Math.PI*2);c.stroke();c.restore()};
  const trace=(pts,w=3,alpha=1)=>{c.save();c.globalAlpha*=alpha;c.lineWidth=w;c.beginPath();pts.forEach(([xx,yy],i)=>i?c.lineTo(xx,yy):c.moveTo(xx,yy));c.stroke();c.restore()};
  const shot=(xx,yy,angle,size=55,alpha=1)=>art?.shot(c,theme,xx,yy,angle,size*artScale(size,size,mobile),fade*alpha);
  const rise=(xx,yy,size=120,k=a)=>art?.rise(c,theme,xx,yy,size*artScale(size,size*1.1,mobile),size*1.1*artScale(size,size*1.1,mobile),g(k)*.3,(1-g(k))*.4,reduced);
  const pulse=(xx,yy,n=3)=>{for(let i=0;i<n;i++)ring(xx,yy,15+R*g(a*1.5-i*.14),8+R*.24*g(a*1.5-i*.14),1-i*.2)};
  const rain=(n,kind,offset=0)=>{for(let i=0;i<n;i++){const k=g(a*1.7-i*.055);if(!k)continue;const v=targets[i%targets.length],xx=v.x+Math.sin(i*2.4)*35+offset,yy=v.y-300*(1-k);shot(xx,yy,Math.PI/2,kind);if(k>.8)rise(xx,v.y+25,kind*1.25,k-.7)}};
  const wave=(reverse=false,count=1)=>{for(let j=0;j<count;j++){let k=g(a*1.45-j*.25);if(reverse&&k>.5)k=1-k;const xx=x+dir*k*u.range;for(let i=0;i<6;i++){let v=i/5;shot(xx-dir*i*22,y-20-Math.sin(v*Math.PI)*57,dir>0?0:Math.PI,80,1-v*.4)}ring(xx,y-10,90,32)}};
  const beam=(originX,originY,thick=12,bounce=false)=>{let px=originX,py=originY;for(let i=0;i<targets.length;i++){const v=targets[i];const k=g(a*2-i*.08),xx=px+(v.x-px)*k,yy=py+(v.y-py)*k;trace([[px,py],[xx,yy]],thick,.25);trace([[px,py],[xx,yy]],thick*.36,1);shot(xx,yy,Math.atan2(yy-py,xx-px),52);if(bounce){px=v.x;py=v.y}}};
  switch(u.effect){
  case 'tripleRoot': for(let i=-1;i<=1;i++){const k=g(a*2-(i+1)*.2);rise(q.x+i*110,y,130,k);ring(q.x+i*110,y,45+k*50,13+k*10)}break;
  case 'rootRise':targets.forEach((v,i)=>{rise(v.x,v.y+25,155,g(a*1.7-i*.08));trace([[v.x-40,v.y+20],[v.x,v.y-60],[v.x+35,v.y+20]],5)});break;
  case 'surf':wave(false,1);break;
  case 'goldRush':for(let i=0;i<3;i++){const k=g(a*3-i);shot(x+dir*k*u.range,y-38-i*12,dir>0?0:Math.PI,90);trace([[x,y-38-i*12],[x+dir*k*u.range,y-38-i*12]],5,.35)}break;
  case 'emberRain':rain(11,56);break;
  case 'eclipseRing':ring(x,y-150,58+22*s,58+22*s);pulse(x,y-18,3);for(let i=0;i<8;i++)shot(x+Math.cos(i*.785)*R*a,y-50+Math.sin(i*.785)*80*a,i*.785,64);break;
  case 'icePillars':targets.forEach((v,i)=>{rise(v.x,v.y+20,175,g(a*1.8-i*.09));ring(v.x,v.y+20,55,18)});break;
  case 'tentacle':targets.forEach((v,i)=>{const k=g(a*1.8-i*.11);trace([[x,y-30],[v.x-50,v.y-160*k],[v.x,v.y]],16,.65);rise(v.x,v.y+25,130,k)});break;
  case 'volcano':targets.forEach((v,i)=>rise(v.x,v.y+35,165,g(a*1.7-i*.08)));rain(6,65,25);break;
  case 'windBlade':for(let i=0;i<5;i++){const k=g(a*1.9-i*.15);shot(x+dir*k*u.range,y-30-i*15,dir>0?-.15:Math.PI+.15,112);trace([[x+dir*k*u.range-65*dir,y-30-i*15],[x+dir*k*u.range,y-45-i*15]],4)}break;
  case 'judgmentBeam':beam(x,y-165,24);targets.forEach(v=>rise(v.x,v.y+30,125));break;
  case 'sporeCloud':targets.forEach((v,i)=>{for(let j=0;j<5;j++){let b=j*1.257+i;shot(v.x+Math.cos(b)*65*a,v.y-30+Math.sin(b)*43*a,b,45,.65)}ring(v.x,v.y,70*a,40*a,.7)});break;
  case 'timeClock':targets.forEach(v=>{ring(v.x,v.y-35,56,56);for(let i=0;i<12;i++){const b=i*Math.PI/6;trace([[v.x+Math.cos(b)*44,v.y-35+Math.sin(b)*44],[v.x+Math.cos(b)*54,v.y-35+Math.sin(b)*54]],2)}trace([[v.x,v.y-35],[v.x+Math.cos(-a*6)*43,v.y-35+Math.sin(-a*6)*43]],4)});break;
  case 'mirrorRay':targets.forEach(v=>{trace([[v.x-26,v.y-85],[v.x+26,v.y-85],[v.x+26,v.y+8],[v.x-26,v.y+8],[v.x-26,v.y-85]],2)});beam(x,y-65,12,true);break;
  case 'blackHole':for(let i=0;i<12;i++){const b=i*.524+a*7,r=R*(1-a)*(.6+i%3*.18);shot(q.x+Math.cos(b)*r,q.y+Math.sin(b)*r*.55,b+Math.PI,55)}ring(q.x,q.y,25+60*s,25+60*s);break;
  case 'shadowBeam':beam(x,y-100,34);targets.forEach(v=>rise(v.x,v.y+30,190));break;
  case 'phoenix':for(let i=-1;i<=1;i++)shot(x+i*95*s,y-70-105*s,Math.PI*1.5,110);rain(7,58);pulse(x,y,2);break;
  case 'earthquake':for(let i=-3;i<=3;i++){let k=g(a*1.7-Math.abs(i)*.13);rise(x+i*R/3,y+25,130,k);trace([[x+i*R/3-35,y],[x+i*R/3,y-12*k],[x+i*R/3+35,y]],5,.7)}break;
  case 'wolfDash':for(let i=0;i<4;i++){const k=g(a*4-i);shot(x+dir*k*u.range,y-35-(i%2)*30,dir>0?0:Math.PI,80);trace([[x+dir*k*u.range,y-60],[x+dir*k*u.range-dir*80,y-12]],4)}break;
  case 'griffinDive':rain(8,46);rise(q.x,q.y+30,190,g(a*1.5-.18));ring(q.x,q.y+30,160*a,40*a);break;
  case 'lightning':{let xx=x,yy=y-80;targets.forEach((v,i)=>{const k=g(a*2-i*.09);trace([[xx,yy],[xx+(v.x-xx)*k*.35,yy-40],[xx+(v.x-xx)*k*.7,v.y-50],[xx+(v.x-xx)*k,yy+(v.y-yy)*k]],5);xx=v.x;yy=v.y;rise(xx,yy+25,85,k)})}break;
  case 'coralTide':wave(false,2);targets.forEach(v=>rise(v.x,v.y+30,100));break;
  case 'mistFountain':targets.forEach((v,i)=>{rise(v.x,v.y+20,145,g(a*1.7-i*.1));for(let j=-1;j<=1;j++)shot(v.x+j*35*s,v.y-110*s,Math.PI*1.5,46,.6)});break;
  case 'anchor':rain(2,125);targets.forEach(v=>{trace([[v.x,v.y-240],[v.x,v.y-30]],8);ring(v.x,v.y+22,100*a,27*a)});break;
  case 'glacialCurrent':wave(false,2);targets.forEach(v=>rise(v.x,v.y+20,120));break;
  case 'abyssVortex':for(let i=0;i<10;i++){let b=i*.628-a*8;shot(q.x+Math.cos(b)*R*s,q.y+Math.sin(b)*85*s,b,76)}ring(q.x,q.y,100*s,44*s);break;
  case 'gardenWave':wave(false,1);rain(8,45);break;
  case 'returnWave':wave(true,1);wave(false,1);break;
  case 'blackSun':ring(q.x,q.y-170,65+26*s,65+26*s);for(let i=0;i<10;i++){let b=i*.628;trace([[q.x,q.y-170],[q.x+Math.cos(b)*R*s,q.y-170+Math.sin(b)*R*s]],5,.65);shot(q.x+Math.cos(b)*R*s,q.y-170+Math.sin(b)*R*s,b,68)}break;
  case 'doubleWave':wave(false,2);break;
  case 'whiteBreath':beam(x+dir*48,y-75,27);for(let i=0;i<6;i++)shot(x+dir*g(a*1.5-i*.12)*u.range,y-56+i*6,dir>0?0:Math.PI,100);break;
  case 'gearThrow':targets.forEach((v,i)=>{let k=g(a*1.6-i*.1),xx=x+(v.x-x)*k,yy=y-55+(v.y-y+55)*k;ring(xx,yy,34,34);for(let j=0;j<8;j++){const b=j*.785+a*9;trace([[xx+Math.cos(b)*28,yy+Math.sin(b)*28],[xx+Math.cos(b)*44,yy+Math.sin(b)*44]],5)}shot(xx,yy,a*7,60)});break;
  case 'steamJet':for(let j=0;j<8;j++){const k=g(a*1.6-j*.1);shot(x+dir*k*u.range,y-30-j*10,dir>0?0:Math.PI,80+k*40,.7)}break;
  case 'piston':targets.forEach((v,i)=>{for(let j=0;j<4;j++){const k=g(a*4-j);trace([[v.x,v.y-200],[v.x,v.y-200+k*195]],15,.65);if(k>.7)rise(v.x,v.y+20,125,k)}});break;
  case 'pendulum':targets.forEach((v,i)=>{const b=Math.sin(a*Math.PI*3+i)*.7,xx=v.x+Math.sin(b)*110,yy=v.y-120+Math.cos(b)*90;trace([[v.x,v.y-170],[xx,yy]],5);shot(xx,yy,b,95);ring(v.x,v.y+10,65*s,20*s)});break;
  case 'heartPulse':pulse(x,y-25,4);targets.forEach(v=>{trace([[x,y-75],[(x+v.x)/2,y-90],[v.x,v.y]],5,.7);rise(v.x,v.y+25,135)});break;
  case 'mossRipple':targets.forEach((v,i)=>{const k=g(a*1.8-i*.12);rise(v.x,v.y+25,115,k);for(let j=0;j<4;j++)shot(v.x+Math.cos(j*1.57)*88*k,v.y-20+Math.sin(j*1.57)*32*k,j*1.57,46);ring(v.x,v.y+15,88*k,24*k)});break;
  case 'runeImpact':targets.forEach((v,i)=>{const k=g(a*2-i*.13),r=65+45*k;ring(v.x,v.y+8,r,r*.32);for(let j=0;j<4;j++){const b=j*Math.PI/2;shot(v.x+Math.cos(b)*r,v.y+Math.sin(b)*r*.32,b,58)}rise(v.x,v.y+30,145,k)});break;
  case 'sporeStorm':targets.forEach((v,i)=>{for(let j=0;j<7;j++){const b=j*.897+i-a*5,r=(35+j*11)*s;shot(v.x+Math.cos(b)*r,v.y-50+Math.sin(b)*r*.72,b,50,.8)}ring(v.x,v.y-20,95*s,45*s)});break;
  case 'giantRoots':for(let i=-2;i<=2;i++){const k=g(a*1.8-Math.abs(i)*.15);rise(q.x+i*82,y+20,160,k);trace([[q.x+i*82-52,y],[q.x+i*82,y-80*k],[q.x+i*82+52,y]],6)}break;
  case 'lifeHeart':pulse(x,y-35,4);for(let i=0;i<8;i++){const b=i*.785+a*4;shot(x+Math.cos(b)*R*s,y-65+Math.sin(b)*80*s,b,55)}targets.forEach(v=>{rise(v.x,v.y+25,110);ring(v.x,v.y-20,60*s,24*s)});break;
  case 'deepMaelstrom':for(let i=0;i<12;i++){const b=i*.524+a*9;shot(q.x+Math.cos(b)*R*(1-a),q.y+Math.sin(b)*90*(1-a),b+Math.PI,82)}pulse(q.x,q.y,2);break;
  case 'powerCannon':beam(x,y-105,40);targets.forEach(v=>rise(v.x,v.y+30,160));break;
  case 'ancientStone':rain(7,104);targets.forEach(v=>rise(v.x,v.y+25,130));break;
  case 'oozeChain':beam(x,y-55,18,true);targets.forEach(v=>{ring(v.x,v.y,80*s,26*s);shot(v.x,v.y+8,0,80)});break;
  }
  if(sprite?.naturalWidth){
   let xx=x,yy=y-80,rot=0,scale=1;
   if(!reduced)switch(u.motion){
    case 'slam':yy-=Math.sin(Math.PI*Math.min(1,a*2))*105;scale=1+.23*Math.sin(Math.PI*a);break;
    case 'rise':yy-=105*s;break;case 'sweep':xx+=dir*140*s;rot=dir*.13*s;break;
    case 'dash':xx+=dir*R*Math.sin(a*Math.PI*2);rot=dir*.2*s;break;
    case 'hover':yy-=150*s;rot=.04*Math.sin(a*10);break;case 'orbit':xx+=Math.sin(a*6.28)*80;yy-=85*s;break;
    case 'recoil':xx-=dir*60*s;rot=-dir*.12*s;break;case 'charge':xx-=dir*35*s;scale=1+.28*s;break;
    case 'pulse':scale=1+.22*Math.abs(Math.sin(a*12));break;case 'phase':yy-=40*s;scale=.85+.4*s;rot=.12*Math.sin(a*8);break;
    case 'reflect':xx+=dir*95*Math.sin(a*9);break;case 'ascend':yy-=190*s;scale=1+.18*s;break;
    case 'dive':xx+=(q.x-x)*g(a*1.5);yy-=200*Math.sin(a*Math.PI*1.5);rot=dir*.22*s;break;
    case 'drop':yy-=190*(1-g(a*1.8));xx+=(q.x-x)*s;break;case 'glide':xx+=dir*190*s;yy-=70*s;break;
    case 'reverse':xx+=dir*150*Math.sin(a*6.28);break;case 'double':xx+=dir*95*Math.sin(a*12.56);break;
    case 'spin':rot=a*Math.PI*2;scale=.85+.2*s;break;case 'swing':rot=Math.sin(a*9)*.37;xx+=55*Math.sin(a*9);break;
   }
   const baseH=144*scale,baseW=Math.min(255,baseH*sprite.naturalWidth/sprite.naturalHeight),fit=artScale(baseW,baseH,mobile),h=baseH*fit,w=baseW*fit;
   c.save();c.translate(xx,yy);c.rotate(rot);c.globalAlpha*=.8;c.drawImage(sprite,-w/2,-h,w,h);c.restore()
  }
  c.restore()
 }
 return {get,build,describe,damage,slices,delays,select,paint,artScale,ids:[...rows.map((_,i)=>String(i)),...Object.keys(hidden)]}
})();
if(typeof module!=='undefined')module.exports=DumiUltimates;
