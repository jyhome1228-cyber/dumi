function obsidianCover(){
 return '<svg viewBox="0 0 160 130"><path fill="#21192f" d="M4 106L24 58 48 56 76 6 114 29 151 100 115 119 51 123Z"/><path fill="#604055" d="M4 106L24 58 48 56 76 6 80 51 57 105Z"/><path fill="#382943" d="M80 51L114 29 124 77 94 110 57 105Z"/><path fill="#91606a" d="M24 58L54 42 34 79 4 106ZM76 6L114 29 80 51Z"/><path fill="#ff7541" d="M48 56L76 6 109 26 77 13 68 35 62 30ZM63 96L84 68 102 65 116 41 104 71 87 74Z"/><path fill="#c62340" d="M95 115L100 93 119 74 121 97 145 55 152 79 133 114Z"/><path fill="#ff914d" d="M100 93L119 74 111 96 95 115ZM121 97L145 55 136 91 115 110Z"/><path fill="#ffcf71" d="M136 72L145 55 142 72 135 87Z"/></svg>'
}
// Short ground eruptions before the duel. All timing uses the battle clock.
function createVents({node,me,dist,hurt,land}){
 const config=DumiExpansion.byStage(8).field,vents=[];
 let next=config.flameEvery;
 function tick(){
  if(elapsed>=next){
   next=elapsed+config.flameEvery;
   for(const offset of [-200,0,200]){
    const u=me.u+offset,v=me.v;
    if(!land.free(u,v))continue;
    const el=node('lava-zone vent');
    Object.assign(el.style,{left:u+'px',top:v+'px',width:'180px',height:180/1.32+'px'});
    vents.push({u,v,el,at:elapsed+config.warning})
   }
  }
  for(let i=vents.length-1;i>=0;i--){
   const z=vents[i],t=elapsed-z.at;
   DumiKinetic.paint(z.el,'pillar',t,.7,'fire');
   if(t<0)z.el.style.setProperty('--fill',1+t/config.warning);
   else if(t<.7){
    z.el.classList.add('active');
    if(dist(me,z)<90)hurt(12)
   }else{z.el.remove();vents.splice(i,1)}
  }
 }
 return {tick,clear(){for(const z of vents)z.el.remove();vents.length=0}}
}
function createCaldera({zone,me,b,dist,hurt,shoot,say,land}){
 // Pick a reachable refuge, including when the player is pinned against cover.
 function refuge(){
  const start=Math.atan2((545-me.v)*1.32,800-me.u);
  for(const d of [280,218,156]){
   for(let n=0;n<24;n++){
    const angle=start+(n%2?1:-1)*Math.ceil(n/2)*Math.PI/12;
    const p={u:me.u+d*Math.cos(angle),v:me.v+d*Math.sin(angle)/1.32};
    if(dist(p,b)>175&&land.clear(me.u,me.v,p.u,p.v))return p
   }
  }
  return me
 }
 function warn(a){
  switch(a.kind){
   case 'crown':
    say('화염구  ·  흑요석 뒤로 숨으세요');zone(me,64,a);break;
   case 'rain':
    say('용암 낙석  ·  붉은 그림자를 피하세요');
    zone(me,95,a);
    for(let i=0;i<4;i++){
     const angle=i*Math.PI/2+elapsed;
     zone({u:me.u+212*Math.cos(angle),v:me.v+160*Math.sin(angle)},92,a,.12*(1+i))
    }
    break;
   case 'groundWave':
    say('화염 충격파  ·  불길을 뛰어넘으세요');zone(b,102,a);break;
   case 'columns':
    say('불기둥  ·  불길이 꺼질 때까지 피하세요');
    for(const dx of [-206,0,206])zone({u:me.u+dx,v:me.v},111,a);
    break;
   case 'burst':
    say('화산 대폭발  ·  푸른 원 안으로!');zone(refuge(),143,a);break
  }
 }
 function cast(z,t){
  const {a,el,r}=z,d=dist(me,z);
  if(a.kind==='crown'){
   const n=b.engine.phase+2;
   for(let i=-n;i<=n;i++)shoot(b,z,true,a.damage,i*.165);
   return false
  }
  if(a.kind==='groundWave'){
   const radius=r+t*545;
   el.style.width=radius*2+'px';el.style.height=radius*2/1.32+'px';
   if(Math.abs(d-radius)<32)hurt(a.damage);
   return radius<1200
  }
  if(t>=(a.duration||.52))return false;
  if(a.kind==='burst'?d>r:d<r)hurt(a.damage);
  return true
 }
 return {warn,cast}
}
