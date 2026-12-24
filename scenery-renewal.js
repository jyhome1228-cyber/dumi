/* Optional scenery-only renderer. Collision, actors and progression remain owned by the field. */
(function(root){
'use strict';
const groups=[
[0,5,'태초의 숲 · 더듀므'],[6,10,'미지의 땅 · 더멜브'],[11,15,'비밀의 숲 · 테라리아'],[16,20,'고대의 숲 · 모하른'],[21,25,'심해의 난파선 · 오렐리아'],[26,30,'시간의 숲 · 테더른'],[31,35,'낡은 기계의 숲 · 듀그네스'],[36,40,'이끼의 숲 · 테어토르']];
const specs=[
['초보자의 숲','v2/forest.webp','#81ad61','따뜻한 햇살, 열린 숲길','잔디와 흙','꽃잎','큰 수호목'],
['성장의 숲','v2/bloom/forest.webp','#659e53','울창한 수관, 어린 거목','뿌리와 풀','씨앗','거목의 원형 공터'],
['이슬의 숲','v2/dew/forest.webp','#64b4ad','새벽 안개, 이슬 맺힌 잎','젖은 이끼와 돌','이슬','안개 속 수호목'],
['황금빛 숲','v2/gold/forest.webp','#d6ad53','황금 단풍, 햇살','낙엽과 황토','황금 잎','빛나는 고목'],
['노을의 숲','v2/sunset/forest.webp','#ce7651','붉은 노을, 긴 그림자','붉은 낙엽과 바위','불그스름한 잎','노을빛 공터'],
['달빛의 숲','v2/moon/forest.webp','#8177b6','은빛 달, 푸른 숲','은빛 잔디와 바위','반딧불','달빛 제단'],
['서리의 설산','assets/frost.webp','#93cee1','설산 능선, 빙벽','눈 덮인 얼음 암반','눈송이','빙하 왕좌'],
['물빛 심해','assets/deepsea.webp','#42b6bd','진주빛 해저 신전, 산호와 수중 광선','청록빛 해저 석조 발판','기포','심해 신전의 광원'],
['불꽃의 협곡','assets/canyon.webp','#e26c38','용암 폭포, 현무암 절벽','검은 용암 암반','불씨','용암 분화구'],
['구름의 왕국','assets/sky-court.webp','#84badc','떠 있는 섬, 구름과 궁전','흰 석조 공중 발판','구름 안개','하늘 궁전'],
['별빛의 성역','assets/starlight.webp','#a18de2','은하, 별빛 성전','빛나는 성역 석재','별가루','별의 성소'],
['환각의 버섯숲','assets/mushroom.webp','#b58ebf','대형 발광 버섯, 신비한 안개','버섯 군락과 이끼','포자','거대 발광 버섯'],
['시간의 사막','assets/time-sands.webp','#c99b62','모래 언덕, 풍화된 시계 유적','사암과 문양','모래먼지','모래시계 제단'],
['거울의 미궁','assets/mirror-hall.webp','#94aace','반사 수정, 기하학적 회랑','수정 석재','미세 반짝임','거울 왕좌'],
['무중력의 균열','assets/zero-rift.webp','#6bb5c8','우주 균열, 부유 파편','부유 암석','부유 먼지','균열 중심'],
['태초의 어둠','assets/first-dark.webp','#936ca0','깊은 암흑, 고대 실루엣','검은 석재','희미한 빛','어둠 봉인'],
['영원의 불꽃','assets/eternal-fire.webp','#e88940','불의 성전, 영원한 화염','불꽃 문양 암석','불씨','화염 성소'],
['대지의 신전','assets/earth-temple.webp','#a6a36e','광활한 석재 신전, 덩굴','거석과 흙','먼지','대지 제단'],
['폭풍의 황야','assets/storm-wilds.webp','#7895ab','바람 휘몰아치는 바위 평원','갈라진 바위','바람 먼지','폭풍의 눈'],
['천공의 제단','assets/high-altar.webp','#b1b6d3','고공 제단, 기둥과 구름','백색 성전 발판','구름','천공의 왕좌'],
['뇌명의 성전','assets/thunder-hall.webp','#9c8ad5','폭풍 구름, 번개의 성전','보라빛 석재','전기 광점','뇌명 제단'],
['산호빛 여울','assets/deepsea.webp','#4fbcae','분홍 산호, 밝은 해저 초원','조개석과 산호','기포','산호 원형 공터'],
['물안개 해협','assets/wreck.webp','#7db3c0','물안개, 좁은 수로, 해식 절벽','젖은 해식 바위','물안개','안개 수문'],
['침몰한 항구','assets/wreck.webp','#62989e','허물어진 부두, 닻과 선체','부서진 부두 석재','기포','침몰한 선창'],
['빙하 해구','assets/deepsea.webp','#6fa8d5','푸른 해저 빙벽, 깊은 협곡','얼음과 해저 바위','얼음 입자','빙하 심장'],
['심연의 난파선','v2/wreck25/bg.webp','#49799b','거대한 난파선, 짙은 심해','선체 잔해와 돌','심해 기포','난파선 선장실'],
['고래의 정원','v2/garden/canopy.webp','#77b0a1','고래 실루엣, 수중 꽃정원','정원 석재와 뿌리','빛가루','고래의 정원 중심'],
['거꾸로 흐르는 개울','v2/brook/forest.webp','#6faaca','역류하는 물줄기, 물빛 숲','물에 닳은 돌','역류 물방울','시간의 개울'],
['멈춰 선 정오','v2/eclipse/forest.webp','#b4a0c6','정지한 햇살, 멈춘 그림자','시간 문양 석재','정지한 광점','정오의 시계'],
['어제의 노을','v2/dusk/forest.webp','#c78a69','잊힌 노을, 오래된 수관','마른 뿌리와 붉은 흙','낙엽','기억의 노을'],
['영원의 고목','v2/eternal/forest.webp','#719b85','거대한 고목, 시간의 나이테','고목 뿌리와 암석','빛의 잎','영원의 심장'],
['고철의 숲','v2/scrap/bg-hd.webp','#b3976b','고철 더미, 기어와 폐기물','녹슨 금속 발판','금속 먼지','고철 왕좌'],
['증기의 공장','v2/steam/bg-hd.webp','#c89256','보일러, 황동 파이프, 증기','리벳 금속 발판','증기','압력 기관'],
['잊혀진 조립소','v2/assembly/bg-hd.webp','#879ea1','정지된 조립 팔, 컨베이어','철제 조립 발판','미세 불꽃','조립 핵심실'],
['멈춰버린 시계탑','v2/clock/bg-hd.webp','#c7a65e','대형 시계판, 황동 톱니','황동 문양 발판','빛가루','거대 시계 중심'],
['기계듐의 심장','v2/heart/bg-hd.webp','#b57e67','기계 코어, 붉은 에너지','강화 금속 발판','에너지 광점','중앙 기계 코어'],
['이끼의 정원','v2/bloom/forest.webp','#88a95c','이끼와 흰 꽃, 작은 석상','이끼 덮인 바위','꽃잎','고대 정원 제단'],
['잠들어 있는 유적','assets/earth-temple.webp','#a1a87b','이끼 낀 아치, 무너진 사원','고대 석조 발판','먼지','봉인된 유적 문'],
['포자의 심연','assets/mushroom.webp','#92a66e','짙은 이끼, 발광 포자와 협곡','이끼 암반','포자','심연 버섯 군락'],
['거인의 뿌리','v2/eternal/forest.webp','#789b56','거대한 얽힌 뿌리, 숲의 지하','나무뿌리와 돌','잎가루','거인의 뿌리 중심'],
['태고의 생명석','v2/garden/canopy.webp','#70bc8a','거대한 녹색 생명석, 이끼 신전','생명석 문양 암반','녹색 빛가루','생명석 제단']
];
const released=new Set([0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24,25,26,27,28,29,30,31,32,33,34,35,36,37,38,39,40]), pilotIds=new Set(), priorityIds=new Set([21,22,23,24,36,37,38,39,40]);
const maps=Object.freeze(specs.map((s,id)=>Object.freeze({
 id,name:s[0],legacy:s[1],color:s[2],backdrop:s[3],terrain:s[4],ambient:s[5],arena:s[6],
 group:groups.find(g=>id>=g[0]&&id<=g[1])[2],priority:priorityIds.has(id),
 released:released.has(id),
 assets:released.has(id)?Object.freeze({back:'assets/scenery/'+String(id).padStart(2,'0')+'/back.'+((id>=3&&id<=40)?'svg':'webp'),terrain:'assets/scenery/'+String(id).padStart(2,'0')+'/terrain.'+((id>=3&&id<=40)?'svg':'webp'),...(id<=1?{front:'assets/scenery/00/front.webp'}:{}),platform:'assets/scenery/'+String(id).padStart(2,'0')+'/platform.'+((id>=3&&id<=40)?'svg':'webp')}):pilotIds.has(id)?Object.freeze({back:'assets/scenery/07/back.webp',terrain:'assets/scenery/07/terrain.webp'}):null
})));
const base=typeof document!=='undefined'&&document.currentScript?new URL('.',document.currentScript.src):null;
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
function create(id,{ImageClass=root.Image,assetBase=base}={}){
 const spec=maps[id];if(!spec?.assets||!ImageClass||!assetBase)return null;
 const make=path=>{const im=new ImageClass();im.src=new URL(path,assetBase).href;return im};
 const back=make(spec.assets.back),deck=make(spec.assets.terrain),front=spec.assets.front?make(spec.assets.front):null,platform=spec.assets.platform?make(spec.assets.platform):null;
 let active=false,deckReady=false,frontReady=false,platformReady=false;
 const loaded=im=>im.complete&&im.naturalWidth>0&&im.naturalHeight>0;
 async function prepare(ms=900){
  const wait=im=>loaded(im)?Promise.resolve():typeof im.decode==='function'?im.decode().catch(()=>{}):new Promise(resolve=>{im.addEventListener('load',resolve,{once:true});im.addEventListener('error',resolve,{once:true})});
  let timer;await Promise.race([Promise.allSettled([wait(back),wait(deck),...(front?[wait(front)]:[]),...(platform?[wait(platform)]:[])]),new Promise(r=>{timer=setTimeout(r,ms)})]);clearTimeout(timer);
  active=loaded(back)&&loaded(deck);deckReady=active;frontReady=active&&front&&loaded(front);platformReady=active&&platform&&loaded(platform);return active;
 }
 function drawBackdrop(c,{W,H,cam,L}){
  if(!active)return false;
  const w=Math.max(W,H*back.naturalWidth/back.naturalHeight),h=w*back.naturalHeight/back.naturalWidth;
  const x=-(w-W)*clamp(cam/Math.max(1,L-W),0,1);
  c.drawImage(back,x,(H-h)/2,w,h);return true;
 }
 function drawAtmosphere(c,{W,H,cam,camY=0,t,mobile,reduced,boss}){
  if(!active)return;
  if(spec.id<=6){
   if(frontReady){
    const iw=front.naturalWidth,ih=front.naturalHeight,sw=iw*.23,sh=ih*.26,w=Math.min(W*.27,220),h=w*sh/sw,baseY=584-camY+10,shift=11*Math.sin(cam*.0015);
    c.save();c.globalAlpha=.70;c.drawImage(front,0,ih-sh,sw,sh,-12+shift,baseY-h,w,h);c.drawImage(front,iw-sw,ih-sh,sw,sh,W-w+12+shift,baseY-h,w,h);c.restore();
   }
   if(boss){const glow=c.createRadialGradient(W*.71,H*.38,0,W*.71,H*.38,Math.max(W,H)*.72);glow.addColorStop(0,spec.id===6?'#c9f3ff38':spec.id===5?'#a5c8ff37':spec.id===4?'#ff9b8935':spec.id===3?'#ffe7a735':spec.id===2?'#c2faff32':spec.id===1?'#c7ed932b':'#fae09b24');glow.addColorStop(1,spec.id===6?'#315e8a24':spec.id===5?'#122b6124':spec.id===4?'#3d2a4726':'#20432d22');c.fillStyle=glow;c.fillRect(0,0,W,H)}
   if(reduced)return;
   c.save();
   for(let i=0;i<(mobile?8:22);i++){
    const u=(i*.618+t*(.018+i%3*.005))%1,x=((i*193-cam*.27+t*(3+i%4)+W*100)%W+W)%W+Math.sin(t*.6+i)*9,y=H*u,r=1.1+i%3*.55;
    c.fillStyle=spec.id===6?(i%5===0?'#f8ffffd4':'#d3f1ffc0'):spec.id===5?(i%5===0?'#e3fff5c9':'#9eddd9a5'):spec.id===4?(i%4===0?'#efb29a9c':'#cc657b8a'):spec.id===3?(i%4===0?'#fff1b39e':'#d5a3568a'):spec.id===2?(i%4===0?'#ecfcffb5':'#b4e8f180'):spec.id===1?(i%4===0?'#d8f6a79c':'#b9e98270'):(i%4===0?'#f4e9a99c':'#e5f7bc70');c.beginPath();if(spec.id===5){c.shadowColor='#bdfaf0';c.shadowBlur=mobile?3:5}c.ellipse(x,y,spec.id===2||spec.id===5||spec.id===6?r:r*1.55,spec.id===2||spec.id===5?r*1.3:r,i+t*.5,0,Math.PI*2);c.fill();if(spec.id===5)c.shadowBlur=0;
   }c.restore();return;
  }
  if(spec.id===8){
   if(boss){const g=c.createRadialGradient(W*.72,H*.4,0,W*.72,H*.4,Math.max(W,H)*.75);g.addColorStop(0,'#ffad4d30');g.addColorStop(1,'#461d2424');c.fillStyle=g;c.fillRect(0,0,W,H)}
   if(reduced)return;
   c.save();
   for(let i=0;i<(mobile?8:22);i++){
    const u=(i*.618+t*(.027+i%4*.006))%1,x=((i*181-cam*.29+t*(4+i%5)+W*100)%W+W)%W+Math.sin(t*.8+i)*11,y=H*(1-u);
    const r=.85+i%3*.55; c.globalAlpha=(.35+.55*Math.sin(Math.PI*u))*(.85+.15*Math.sin(t*2+i));c.fillStyle=i%5===0?'#ffda87':i%3===0?'#ffac56':'#e96e3e';c.beginPath();c.ellipse(x,y,r,r*1.5,.2,0,Math.PI*2);c.fill();
   }c.restore();return;
  }
  if(spec.id===9){
   if(boss){const g=c.createRadialGradient(W*.72,H*.32,0,W*.72,H*.32,Math.max(W,H)*.72);g.addColorStop(0,'#fff5c938');g.addColorStop(1,'#8fbfee12');c.fillStyle=g;c.fillRect(0,0,W,H)}
   if(reduced)return;
   c.save();
   for(let i=0;i<(mobile?3:6);i++){
    const r=Math.max(44,Math.min(110,W*.13))*(.8+i%3*.18),span=W+r*4;
    const x=((i*span*.618+t*(10+i%3*4)-cam*.14)%span+span)%span-r*2,y=H*(.45+(i%4)*.104)+Math.sin(t*.18+i)*8;
    c.save();c.translate(x,y);c.scale(1,.32);
    const mist=c.createRadialGradient(0,0,0,0,0,r);mist.addColorStop(0,'#fffdf049');mist.addColorStop(.44,'#eaf5ff24');mist.addColorStop(1,'#eaf5ff00');
    c.fillStyle=mist;c.fillRect(-r,-r,r*2,r*2);c.restore();
   }
   c.restore();return;
  }
  if(spec.id===10){
   if(boss){const g=c.createRadialGradient(W*.72,H*.33,0,W*.72,H*.33,Math.max(W,H)*.72);g.addColorStop(0,'#e2c7ff33');g.addColorStop(1,'#24174a2a');c.fillStyle=g;c.fillRect(0,0,W,H)}
   if(reduced)return;
   c.save();
   for(let i=0;i<(mobile?8:24);i++){
    const u=(i*.618+t*(.012+i%3*.003))%1,x=((i*211-cam*.22+t*(2+i%4)+W*100)%W+W)%W,y=H*(.08+.74*u),r=.8+i%3*.55;
    c.globalAlpha=.24+.65*(.5+.5*Math.sin(t*1.7+i*2.11));c.fillStyle=i%4===0?'#f4e5ff':'#c7c9ff';c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill();
    if(i%5===0){c.fillRect(x-r*.3,y-r*2.6,r*.6,r*5.2);c.fillRect(x-r*2.6,y-r*.3,r*5.2,r*.6)}
   }c.restore();return;
  }
  if(spec.id===11){
   if(boss){const g=c.createRadialGradient(W*.68,H*.42,0,W*.68,H*.42,Math.max(W,H)*.7);g.addColorStop(0,'#a7ffdc24');g.addColorStop(.46,'#c993ed16');g.addColorStop(1,'#3525422c');c.fillStyle=g;c.fillRect(0,0,W,H)}
   if(reduced)return;
   c.save();
   for(let i=0;i<(mobile?8:21);i++){
    const u=(i*.618+t*(.012+i%4*.004))%1,x=((i*199-cam*.24+t*(2+i%3)+W*100)%W+W)%W+Math.sin(t*.5+i)*13,y=H*(.82-.74*u)+Math.sin(t*.7+i)*8,r=1.0+i%3*.55;
    c.globalAlpha=.28+.5*(.5+.5*Math.sin(t*.8+i));c.fillStyle=i%4===0?'#b9fce4':i%3===0?'#e2c3f5':'#a6d5ca';c.beginPath();c.ellipse(x,y,r,r*1.2,.4,0,Math.PI*2);c.fill();
   }
   c.restore();return;
  }
  if(spec.id===12){
   if(boss){const g=c.createRadialGradient(W*.72,H*.38,0,W*.72,H*.38,Math.max(W,H)*.72);g.addColorStop(0,'#ffdb9330');g.addColorStop(1,'#8b593024');c.fillStyle=g;c.fillRect(0,0,W,H)}
   if(reduced)return;
   c.save();
   for(let i=0;i<(mobile?8:24);i++){
    const x=((i*193+t*(36+i%4*11)-cam*.31)%W+W)%W,u=(i*.618)%1,y=H*(.44+.53*u)+Math.sin(t*.6+i)*9,r=.65+i%3*.42;
    c.globalAlpha=.22+.48*(.5+.5*Math.sin(t*.9+i));c.fillStyle=i%4===0?'#fff0ba':'#dcc096';c.beginPath();c.ellipse(x,y,r*2.2,r*.74,-.12,0,Math.PI*2);c.fill();
   }
   c.restore();return;
  }
  if(spec.id===13){
   if(boss){const g=c.createRadialGradient(W*.72,H*.39,0,W*.72,H*.39,Math.max(W,H)*.72);g.addColorStop(0,'#e7f5ff35');g.addColorStop(1,'#5b719e20');c.fillStyle=g;c.fillRect(0,0,W,H)}
   if(reduced)return;
   c.save();
   for(let i=0;i<(mobile?6:16);i++){
    const x=((i*217-cam*.2)%W+W)%W,y=H*(.13+.67*((i*.618)%1)),pulse=Math.pow(.5+.5*Math.sin(t*.95+i*2.1),4),r=1.4+i%3*.6;
    c.globalAlpha=.13+.66*pulse;c.fillStyle=i%4===0?'#e2d6ff':'#edfaff';c.beginPath();c.moveTo(x,y-r*2.7);c.lineTo(x+r*.65,y-r*.65);c.lineTo(x+r*2.2,y);c.lineTo(x+r*.65,y+r*.65);c.lineTo(x,y+r*2.7);c.lineTo(x-r*.65,y+r*.65);c.lineTo(x-r*2.2,y);c.lineTo(x-r*.65,y-r*.65);c.closePath();c.fill();
   }
   c.restore();return;
  }
  if(spec.id===14){
   if(boss){const g=c.createRadialGradient(W*.72,H*.43,0,W*.72,H*.43,Math.max(W,H)*.72);g.addColorStop(0,'#80f7f43c');g.addColorStop(1,'#183e5b25');c.fillStyle=g;c.fillRect(0,0,W,H)}
   if(reduced)return;
   c.save();
   for(let i=0;i<(mobile?6:16);i++){
    const x=((i*181-cam*.24+t*(2+i%4))%W+W)%W,y=H*(.12+.76*((i*.618)%1))+Math.sin(t*.43+i)*14,r=1.8+i%4*.8;
    c.save();c.translate(x,y);c.rotate(i+t*(.12+i%3*.035));c.globalAlpha=.48+.14*Math.sin(t*.8+i);c.fillStyle=i%3===0?'#8fcfdb':'#587d96';c.beginPath();c.moveTo(-r,-r*.4);c.lineTo(r*.25,-r);c.lineTo(r,r*.15);c.lineTo(r*.1,r);c.lineTo(-r*.7,r*.6);c.closePath();c.fill();c.strokeStyle='#a1e0e7';c.lineWidth=.65;c.stroke();c.restore();
   }
   c.restore();return;
  }
  if(spec.id===15){
   if(boss){const g=c.createRadialGradient(W*.72,H*.38,0,W*.72,H*.38,Math.max(W,H)*.72);g.addColorStop(0,'#d5a3ef2a');g.addColorStop(1,'#1e182b23');c.fillStyle=g;c.fillRect(0,0,W,H)}
   if(reduced)return;
   c.save();
   for(let i=0;i<(mobile?6:18);i++){
    const u=(i*.618+t*(.009+i%3*.003))%1,x=((i*213-cam*.22+t*(2+i%4))%W+W)%W+Math.sin(t*.6+i)*9,y=H*(.87-.72*u),r=.7+i%3*.42;
    c.globalAlpha=.17+.48*(.5+.5*Math.sin(t*.65+i));c.fillStyle=i%4===0?'#d7b8e9':'#9d91b5';c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill();
   }c.restore();return;
  }
  if(spec.id===16){
   if(boss){const g=c.createRadialGradient(W*.72,H*.4,0,W*.72,H*.4,Math.max(W,H)*.68);g.addColorStop(0,'#ffce7836');g.addColorStop(1,'#7139211d');c.fillStyle=g;c.fillRect(0,0,W,H)}
   if(reduced)return;
   c.save();
   for(let i=0;i<(mobile?8:24);i++){
    const u=(i*.618+t*(.035+i%4*.008))%1,x=((i*197-cam*.25+t*(5+i%4*2))%W+W)%W+Math.sin(t*.9+i)*9,y=H*(1-u),r=.8+i%3*.45;
    c.globalAlpha=(.2+.7*Math.sin(Math.PI*u))*(.8+.2*Math.sin(t*1.7+i));c.fillStyle=i%5===0?'#ffe3a3':i%3===0?'#f4b766':'#e27e40';c.beginPath();c.ellipse(x,y,r*.8,r*1.5,.2,0,Math.PI*2);c.fill();
   }c.restore();return;
  }
  if(spec.id===17){
   if(boss){const g=c.createRadialGradient(W*.72,H*.41,0,W*.72,H*.41,Math.max(W,H)*.73);g.addColorStop(0,'#e4dfa12a');g.addColorStop(1,'#40533a20');c.fillStyle=g;c.fillRect(0,0,W,H)}
   if(reduced)return;
   c.save();
   for(let i=0;i<(mobile?7:20);i++){
    const u=(i*.618+t*(.012+i%3*.004))%1,x=((i*199-cam*.24+t*(3+i%4))%W+W)%W+Math.sin(t*.5+i)*10,y=H*(.13+.77*u),r=.8+i%3*.48;
    c.globalAlpha=.2+.52*(.5+.5*Math.sin(t*.7+i));c.fillStyle=i%4===0?'#e3dca9':i%3===0?'#bdc18c':'#aa9e75';c.beginPath();c.ellipse(x,y,r*1.3,r,.5,0,Math.PI*2);c.fill();
   }c.restore();return;
  }
  if(spec.id===18){
   if(boss){const g=c.createRadialGradient(W*.72,H*.38,0,W*.72,H*.38,Math.max(W,H)*.75);g.addColorStop(0,'#c8dde426');g.addColorStop(1,'#344b6028');c.fillStyle=g;c.fillRect(0,0,W,H)}
   if(reduced)return;
   c.save();
   for(let i=0;i<(mobile?8:22);i++){
    const span=W+80,x=((i*197+t*(74+i%4*18)-cam*.29)%span+span)%span-40,y=H*(.23+.73*((i*.618)%1))+Math.sin(t*.75+i)*10,len=7+i%5*4;
    c.globalAlpha=.14+.28*(.5+.5*Math.sin(t*.8+i));c.strokeStyle=i%4===0?'#e5d6b0':'#d0e2e7';c.lineWidth=.8+i%3*.24;c.beginPath();c.moveTo(x,y);c.lineTo(x+len,y-2-i%3);c.stroke();
   }c.restore();return;
  }
  if(spec.id===19){
   if(boss){const g=c.createRadialGradient(W*.65,H*.25,0,W*.65,H*.25,Math.max(W,H)*.75);g.addColorStop(0,'#fff2c63b');g.addColorStop(1,'#b6d2e814');c.fillStyle=g;c.fillRect(0,0,W,H)}
   if(reduced)return;
   c.save();
   for(let i=0;i<(mobile?7:20);i++){
    const u=(i*.618+t*(.009+i%4*.003))%1,x=((i*203-cam*.18+t*(1+i%3))%W+W)%W+Math.sin(t*.38+i)*8,y=H*(.08+.78*u),r=.8+i%3*.6;
    c.globalAlpha=.22+.55*(.5+.5*Math.sin(t*.7+i));c.fillStyle=i%4===0?'#ffedbf':'#fffdf0';c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill();
   }c.restore();return;
  }
  if(spec.id===20){
   if(boss){const g=c.createRadialGradient(W*.72,H*.38,0,W*.72,H*.38,Math.max(W,H)*.72);g.addColorStop(0,'#c5b7ff32');g.addColorStop(1,'#34406325');c.fillStyle=g;c.fillRect(0,0,W,H)}
   if(reduced)return;
   c.save();
   for(let i=0;i<(mobile?6:18);i++){
    const u=(i*.618+t*(.018+i%3*.005))%1,x=((i*203-cam*.22+t*(4+i%3))%W+W)%W,y=H*(.12+.72*u)+Math.sin(t*.6+i)*8,r=.8+i%3*.45;
    c.globalAlpha=.16+.49*(.5+.5*Math.sin(t*1.4+i));c.fillStyle=i%3===0?'#ececff':'#b7bcf7';c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill();
   }c.restore();return;
  }
  if(spec.id===40){
   if(boss){const g=c.createRadialGradient(W*.52,H*.30,0,W*.52,H*.30,Math.max(W,H)*.78);g.addColorStop(0,'#f4efb34a');g.addColorStop(1,'#34755540');c.fillStyle=g;c.fillRect(0,0,W,H)}
   if(reduced)return;
   c.save();
   for(let i=0;i<(mobile?8:20);i++){
    const u=(i*.618+t*(.012+i%4*.002))%1,x=((i*173-cam*.12)%W+W)%W+Math.sin(t*.5+i)*12,y=H*(.93-u*.76),r=1+i%4*.65;
    c.globalAlpha=.45+.2*Math.sin(t*.9+i);c.fillStyle=i%3===0?'#fff0a9':'#b2ffd5';c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill();
   }c.restore();return;
  }
  if(spec.id===39){
   if(boss){const g=c.createRadialGradient(W*.63,H*.35,0,W*.63,H*.35,Math.max(W,H)*.78);g.addColorStop(0,'#bde1a53b');g.addColorStop(1,'#354d3b42');c.fillStyle=g;c.fillRect(0,0,W,H)}
   if(reduced)return;
   c.save();
   for(let i=0;i<(mobile?7:18);i++){
    const u=(i*.618+t*(.009+i%4*.002))%1,x=((i*173-cam*.12)%W+W)%W+Math.sin(t*.5+i)*9,y=H*(.93-u*.76),r=1+i%4*.55;
    c.globalAlpha=.4+.18*Math.sin(t*.85+i);c.fillStyle=i%3===0?'#e5cd82':'#a2ebaf';c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill();
   }c.restore();return;
  }
  if(spec.id===38){
   if(boss){const g=c.createRadialGradient(W*.63,H*.36,0,W*.63,H*.36,Math.max(W,H)*.78);g.addColorStop(0,'#b198fa3b');g.addColorStop(1,'#33356844');c.fillStyle=g;c.fillRect(0,0,W,H)}
   if(reduced)return;
   c.save();
   for(let i=0;i<(mobile?8:20);i++){
    const u=(i*.618+t*(.009+i%4*.002))%1,x=((i*173+t*3-cam*.12)%W+W)%W+Math.sin(t*.5+i)*9,y=H*(.9-u*.76),r=1+i%4*.55;
    c.globalAlpha=.38+.2*Math.sin(t*.85+i);c.fillStyle=i%3===0?'#90f2ee':'#d4aaff';c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill();
   }c.restore();return;
  }
  if(spec.id===37){
   if(boss){const g=c.createRadialGradient(W*.60,H*.31,0,W*.60,H*.31,Math.max(W,H)*.78);g.addColorStop(0,'#ead7a139');g.addColorStop(1,'#3d685c36');c.fillStyle=g;c.fillRect(0,0,W,H)}
   if(reduced)return;
   c.save();
   for(let i=0;i<(mobile?7:18);i++){
    const u=(i*.618+t*(.006+i%4*.001))%1,x=((i*173-cam*.12)%W+W)%W+Math.sin(t*.4+i)*6,y=H*(.88-u*.72),r=1+i%4*.5;
    c.globalAlpha=.38+.12*Math.sin(t*.65+i);c.fillStyle=i%4===0?'#e7f1d1':'#e9cc87';c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill();
   }c.restore();return;
  }
  if(spec.id===36){
   if(boss){const g=c.createRadialGradient(W*.63,H*.33,0,W*.63,H*.33,Math.max(W,H)*.78);g.addColorStop(0,'#d5ecad35');g.addColorStop(1,'#34684a36');c.fillStyle=g;c.fillRect(0,0,W,H)}
   if(reduced)return;
   c.save();
   for(let i=0;i<(mobile?7:18);i++){
    const u=(i*.618+t*(.012+i%4*.002))%1,x=((i*173-cam*.12)%W+W)%W+Math.sin(t*.6+i)*9,y=H*(.9-u*.72),r=1+i%4*.5;
    c.globalAlpha=.48+.16*Math.sin(t*.8+i);c.fillStyle=i%4===0?'#fff4c6':'#d3f4bc';c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill();
   }c.restore();return;
  }
  if(spec.id===35){
   if(boss){const g=c.createRadialGradient(W*.52,H*.31,0,W*.52,H*.31,Math.max(W,H)*.78);g.addColorStop(0,'#55e8ef43');g.addColorStop(1,'#38476e40');c.fillStyle=g;c.fillRect(0,0,W,H)}
   if(reduced)return;
   c.save();c.lineWidth=1.2;
   for(let i=0;i<(mobile?6:16);i++){
    const u=(i*.618+t*(.025+i%4*.003))%1,x=((i*173+t*9-cam*.13)%W+W)%W,y=H*(.84-u*.69);
    c.globalAlpha=.3+.25*Math.sin(t*2+i);c.strokeStyle=i%4===0?'#ffd99d':'#74f7ff';c.beginPath();c.moveTo(x,y);c.lineTo(x+4,y-4);c.lineTo(x+2,y-7);c.lineTo(x+7,y-12);c.stroke();
   }c.restore();return;
  }
  if(spec.id===34){
   if(boss){const g=c.createRadialGradient(W*.54,H*.27,0,W*.54,H*.27,Math.max(W,H)*.78);g.addColorStop(0,'#d9ccff35');g.addColorStop(1,'#3d345840');c.fillStyle=g;c.fillRect(0,0,W,H)}
   if(reduced)return;
   c.save();
   for(let i=0;i<(mobile?7:18);i++){
    const x=((i*173-cam*.09)%W+W)%W,y=H*(.15+((i*.618)%1)*.64),r=1+i%4*.5;
    c.globalAlpha=.38+.08*Math.sin(t*.5+i);c.fillStyle=i%4===0?'#dfc393':'#d8d7f7';c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill();
   }c.restore();return;
  }
  if(spec.id===33){
   if(boss){const g=c.createRadialGradient(W*.64,H*.34,0,W*.64,H*.34,Math.max(W,H)*.78);g.addColorStop(0,'#d9e2e733');g.addColorStop(1,'#35424d40');c.fillStyle=g;c.fillRect(0,0,W,H)}
   if(reduced)return;
   c.save();
   for(let i=0;i<(mobile?7:18);i++){
    const u=(i*.618+t*(.008+i%4*.001))%1,x=((i*173+t*2-cam*.13)%W+W)%W+Math.sin(t*.5+i)*5,y=H*(.16+u*.68),r=.8+i%4*.38;
    c.fillStyle=i%4===0?'#e7d8b96b':'#c9d8dc62';c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill();
   }c.restore();return;
  }
  if(spec.id===32){
   if(boss){const g=c.createRadialGradient(W*.64,H*.44,0,W*.64,H*.44,Math.max(W,H)*.78);g.addColorStop(0,'#df9e6b36');g.addColorStop(1,'#303c5740');c.fillStyle=g;c.fillRect(0,0,W,H)}
   if(reduced)return;
   c.save();
   for(let i=0;i<(mobile?5:12);i++){
    const u=(i*.618+t*(.026+i%3*.003))%1,x=((i*197-cam*.15)%W+W)%W+Math.sin(u*4+i)*14,y=H*(.86-u*.4),r=7+u*20;
    c.globalAlpha=(1-u)*.055;c.fillStyle='#d8e4ea';c.beginPath();c.ellipse(x,y,r*1.5,r,0,0,Math.PI*2);c.fill();
   }c.restore();return;
  }
  if(spec.id===31){
   if(boss){const g=c.createRadialGradient(W*.68,H*.36,0,W*.68,H*.36,Math.max(W,H)*.78);g.addColorStop(0,'#e8af7939');g.addColorStop(1,'#3e4b4a40');c.fillStyle=g;c.fillRect(0,0,W,H)}
   if(reduced)return;
   c.save();c.lineWidth=1.4;
   for(let i=0;i<(mobile?7:18);i++){
    const u=(i*.618+t*(.015+i%4*.003))%1,x=((i*173+t*7-cam*.13)%W+W)%W,y=H*(.9-u*.65);
    c.globalAlpha=(1-u)*.48+.14;c.strokeStyle=i%4===0?'#e9d2aa':'#e6a269';c.beginPath();c.moveTo(x,y);c.lineTo(x+3+i%4,y-4-i%3);c.stroke();
   }c.restore();return;
  }
  if(spec.id===30){
   if(boss){const g=c.createRadialGradient(W*.68,H*.35,0,W*.68,H*.35,Math.max(W,H)*.78);g.addColorStop(0,'#ffe4a642');g.addColorStop(1,'#2c605236');c.fillStyle=g;c.fillRect(0,0,W,H)}
   if(reduced)return;
   c.save();
   for(let i=0;i<(mobile?7:18);i++){
    const u=(i*.618+t*(.01+i%4*.002))%1,x=((i*173-cam*.12)%W+W)%W+Math.sin(t*.5+i)*11,y=H*(.88-u*.72),r=1+i%4*.65;
    c.globalAlpha=.45+.24*Math.sin(t*.8+i);c.fillStyle=i%4===0?'#dcf4b2':'#ffdfa0';c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill();
   }c.restore();return;
  }
  if(spec.id===29){
   if(boss){const g=c.createRadialGradient(W*.55,H*.37,0,W*.55,H*.37,Math.max(W,H)*.78);g.addColorStop(0,'#ffb27d36');g.addColorStop(1,'#83465b40');c.fillStyle=g;c.fillRect(0,0,W,H)}
   if(reduced)return;
   c.save();
   for(let i=0;i<(mobile?7:18);i++){
    const u=(i*.618+t*(.018+i%4*.002))%1,x=((i*173+t*9-cam*.16)%W+W)%W+Math.sin(u*8+i)*12,y=H*(.06+u*.82),r=1.8+i%4*.55;
    c.fillStyle=['#e5a272b0','#f2bf8eab','#c76c67b5','#ad6476a0'][i%4];c.beginPath();c.ellipse(x,y,r*1.65,r,Math.sin(t*.8+i),0,Math.PI*2);c.fill();
   }c.restore();return;
  }
  if(spec.id===28){
   if(boss){const g=c.createRadialGradient(W*.55,H*.16,0,W*.55,H*.16,Math.max(W,H)*.78);g.addColorStop(0,'#fff3bd42');g.addColorStop(1,'#b89c5630');c.fillStyle=g;c.fillRect(0,0,W,H)}
   if(reduced)return;
   c.save();
   for(let i=0;i<(mobile?7:18);i++){
    const x=((i*173-cam*.12)%W+W)%W,y=H*(.14+((i*.618)%1)*.58),r=1+i%4*.55;
    c.globalAlpha=.55+.06*Math.sin(t*.6+i);c.fillStyle=i%4===0?'#f2d06a':'#fff4cb';c.beginPath();c.ellipse(x,y,r*1.6,r,.6+i%3*.3,0,Math.PI*2);c.fill();
   }c.restore();return;
  }
  if(spec.id===27){
   if(boss){const g=c.createRadialGradient(W*.66,H*.27,0,W*.66,H*.27,Math.max(W,H)*.78);g.addColorStop(0,'#fff2bf33');g.addColorStop(1,'#3a7c8b35');c.fillStyle=g;c.fillRect(0,0,W,H)}
   if(reduced)return;
   c.save();
   for(let i=0;i<(mobile?7:18);i++){
    const u=(i*.618+t*(.03+i%4*.003))%1,x=((i*173-cam*.2)%W+W)%W+Math.sin(u*6+i)*11,y=H*(.83-u*.72),r=1+i%4*.52;
    c.fillStyle=i%4===0?'#fff0cda0':'#c8f5f4b0';c.beginPath();c.ellipse(x,y,r,r*1.55,.1,0,Math.PI*2);c.fill();
   }c.restore();return;
  }
  if(spec.id===26){
   if(boss){const g=c.createRadialGradient(W*.66,H*.28,0,W*.66,H*.28,Math.max(W,H)*.78);g.addColorStop(0,'#f4f9c635');g.addColorStop(1,'#327f8e36');c.fillStyle=g;c.fillRect(0,0,W,H)}
   if(reduced)return;
   c.save();c.lineWidth=1;
   for(let i=0;i<(mobile?7:18);i++){
    const x=((i*173+t*(3+i%3)-cam*.15)%W+W)%W+Math.sin(t*.7+i)*6,y=H*(1-((i*.618+t*(.013+i%4*.002))%1)),r=1+i%4*.65;
    c.strokeStyle=i%4===0?'#f6e8ffb0':'#e6fff2a0';c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.stroke();
   }c.restore();return;
  }
  if(spec.id===25){
   if(boss){const g=c.createRadialGradient(W*.68,H*.40,0,W*.68,H*.40,Math.max(W,H)*.78);g.addColorStop(0,'#66deed30');g.addColorStop(1,'#27224f54');c.fillStyle=g;c.fillRect(0,0,W,H)}
   if(reduced)return;
   c.save();
   for(let i=0;i<(mobile?7:18);i++){
    const x=((i*173+t*(4+i%3)-cam*.15)%W+W)%W,y=H*(1-((i*.618+t*(.008+i%4*.002))%1)),r=1+i%4*.65;
    c.globalAlpha=.32+.22*Math.sin(t*1.5+i);c.fillStyle=i%4===0?'#c0a2ff':'#70efff';c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill();
   }c.restore();return;
  }
  if(spec.id===24){
   if(boss){const g=c.createRadialGradient(W*.66,H*.25,0,W*.66,H*.25,Math.max(W,H)*.78);g.addColorStop(0,'#d0f6ff33');g.addColorStop(1,'#163f7b50');c.fillStyle=g;c.fillRect(0,0,W,H)}
   if(reduced)return;
   c.save();
   for(let i=0;i<(mobile?7:18);i++){
    const x=((i*173+t*(7+i%3*2)-cam*.15)%W+W)%W,y=H*((i*.618+t*(.009+i%4*.002))%1),r=1+i%4*.65;
    c.fillStyle=i%4===0?'#e3fbffab':'#9fe7f46b';c.beginPath();c.moveTo(x,y-r*1.5);c.lineTo(x+r,y);c.lineTo(x,y+r*1.5);c.lineTo(x-r,y);c.closePath();c.fill();
   }c.restore();return;
  }
  if(spec.id===23){
   if(boss){const g=c.createRadialGradient(W*.68,H*.35,0,W*.68,H*.35,Math.max(W,H)*.76);g.addColorStop(0,'#ecd3a326');g.addColorStop(1,'#193a4650');c.fillStyle=g;c.fillRect(0,0,W,H)}
   if(reduced)return;
   c.save();
   for(let i=0;i<(mobile?7:19);i++){
    const x=((i*173+t*(5+i%3*2)-cam*.18)%W+W)%W,y=H*(1-((i*.618+t*(.012+i%4*.003))%1)),r=1+i%4*.5;
    c.fillStyle=i%4===0?'#e7d8a660':'#c5e4db46';c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill();
   }c.restore();return;
  }
  if(spec.id===22){
   if(boss){const g=c.createRadialGradient(W*.68,H*.35,0,W*.68,H*.35,Math.max(W,H)*.76);g.addColorStop(0,'#bfe9f229');g.addColorStop(1,'#24465944');c.fillStyle=g;c.fillRect(0,0,W,H)}
   if(reduced)return;
   c.save();c.lineWidth=1;
   for(let i=0;i<(mobile?6:14);i++){
    const x=((i*191+t*(12+i%4*3)-cam*.13)%(W+80)+(W+80))%(W+80)-40,y=H*(.28+((i*.381)%1)*.57)+Math.sin(t*.6+i)*8;
    c.strokeStyle=i%3===0?'#c5f5f04c':'#c9e4ec29';c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+15,y-4,x+32+i%3*9,y+1);c.stroke();
   }c.restore();return;
  }
  if(spec.id===21){
   if(boss){const g=c.createRadialGradient(W*.72,H*.38,0,W*.72,H*.38,Math.max(W,H)*.72);g.addColorStop(0,'#fff1d92b');g.addColorStop(1,'#2f929a20');c.fillStyle=g;c.fillRect(0,0,W,H)}
   if(reduced)return;
   c.save();c.lineWidth=1;
   for(let i=0;i<(mobile?7:18);i++){
    const u=(i*.618+t*(.019+i%4*.003))%1,x=((i*173-cam*.3+W*100)%W+W)%W+Math.sin(t+i)*7,y=H*(1-u),r=1.2+i%4*.65;
    c.strokeStyle=i%4===0?'#ffe7e0bb':'#ddfff0ad';c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.stroke();
   }c.restore();return;
  }
  if(boss){
   const g=c.createRadialGradient(W*.72,H*.46,1,W*.72,H*.46,Math.max(W,H)*.7);
   g.addColorStop(0,'#c0ffff16');g.addColorStop(1,'#072c4b30');c.fillStyle=g;c.fillRect(0,0,W,H);
  }
  if(reduced)return;
  c.save();c.strokeStyle=spec.id===7?'#d5fff5a0':'#d0ffff75';c.fillStyle=spec.id===7?'#c2f9f06e':'#e0ffff70';c.lineWidth=1;
  for(let i=0;i<(mobile?7:18);i++){
   const u=(i*.618+t*(spec.id===7?.019+i%4*.003:.025+i%4*.004))%1;
   const x=((i*173-cam*.34+W*100)%W+W)%W+Math.sin(t+i)*7,y=H*(1-u),r=1.2+i%4*.65;
   c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.stroke();
  }c.restore();
 }
 function drawFloor(c,{a,b,y,cam,W}){
  if(!deckReady)return false;
  const left=Math.max(a,cam-40),right=Math.min(b,cam+W+40);if(right<=left)return true;
  const ground=y===584;
  if(!ground&&platformReady){const h=Math.min(112,Math.max(52,(b-a)*.155)),offset=h*.147,pad=Math.min(14,(b-a)*.025);c.drawImage(platform,a-pad,y-offset,b-a+pad*2,h);return true;}
  const h=ground?(spec.id<=6?142:156):Math.min(spec.id<=6?86:79,Math.max(34,(b-a)*.2)),w=h*deck.naturalWidth/deck.naturalHeight;
  const offset=spec.id<=6?h*.103:3;
  c.save();c.beginPath();c.rect(left,y-offset,right-left,h);c.clip();
  for(let x=a+Math.floor((left-a)/w)*w;x<right;x+=w)c.drawImage(deck,x,y-offset,w+1,h);
  c.restore();return true;
 }
 return {spec,prepare,drawBackdrop,drawAtmosphere,drawFloor};
}
const enabled=(id,mode)=>Boolean(maps[id]?.assets)&&(mode==="1"||(mode!=="0"&&released.has(id)));
const api={maps,create,enabled};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.DumiScenery=api;
})(typeof window!=='undefined'?window:globalThis);
