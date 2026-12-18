// Ground-plane targeting and camera-relative effects for forests and the wreck.
function createFieldSkills({node,me,targets,dist,strike,wreck,raid}){
 const effects=[],shield=node('field-shell',me.el);
 const ordered=(list,r)=>list.filter(e=>dist(me,e)<=r).sort((a,b)=>dist(me,a)-dist(me,b));
 function fx(cls,p,life,color){
  const el=node('field-cast '+cls);
  Object.assign(el.style,{left:p.u+'px',top:p.v+'px',color,zIndex:Math.round(p.v)+1});
  effects.push({el,end:elapsed+life});return el
 }
 function pulse(color,r){
  const el=fx('field-pulse',me,.9,color);
  Object.assign(el.style,{width:2*r+'px',height:2*r/1.32+'px',zIndex:4});
  el.innerHTML='<i></i><i></i><span class="depth-ring"></span>';
  if(r>=400&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
   for(let j=0;j<8;j++){
    const angle=j*Math.PI/4,u=me.u+Math.cos(angle)*r*.74,v=me.v+Math.sin(angle)*r*.74/1.32;
    const spire=fx('depth-spire',{u,v},.77,color);
    spire.style.setProperty('--s',.69+.39*v/900)
   }
  }
  for(let i=0;i<12;i++){
   const a=i*Math.PI/6,leaf=node('pulse-leaf',el);
   leaf.style.setProperty('--dx',Math.cos(a)*r+'px');
   leaf.style.setProperty('--dy',Math.sin(a)*r/1.32+'px');
   leaf.style.setProperty('--angle',a+'rad')
  }
 }
 function flare(p,color){
  const el=fx('field-flare',p,.62,color);el.style.scale=.69+.39*p.v/900;
  el.innerHTML='<i></i><i></i><i></i>'
 }
 function flash(kind){
  if(kind==='damage'||kind==='down'){flare(me,'#ff9074');return}
  const heal=kind==='heal',color=heal?'#74ffbb':'#fff19a';
  pulse(color,heal?122:192);
  if(heal)fx('field-heal',me,.8,color).textContent='+';
  else flare(me,color)
 }
 function ultimate(){
  if(!sceneInputReady()||playerStunned()||state.hp<=0||(!wreck&&!state.fieldSession&&state.level<6)||elapsed<ultimateAt||raid?.transitionAt||raid?.clearPending)return false;
  const range=wreck?560:500,list=targets(),b=list.find(e=>e.big&&(wreck||dist(me,e)<=range));
  const group=ordered(list.filter(e=>!e.big),range).slice(0,ULTIMATE_TARGET_LIMIT);
  if(!group.length&&(!b||elapsed<(b.introUntil||0))){popup('공격 범위에 적이 없어요.','#fff0bd');return false}
  if(!DumiStats.spend(40))return false;
  ultimateAt=elapsed+ULTIMATE_COOLDOWN;
  const color=wreck?'#7adeff':({red:'#ff9863',cyan:'#83edff',purple:'#d5acff',yellow:'#ffdc69'})[state.color]||'#94ff9c';
  pulse(color,range);window.DumiAudio?.play('slam');
  for(const e of group){flare(e,color);strike(e,e.hp??2,'stomp')}
  const protectedBoss=b&&elapsed<(b.introUntil||0);
  if(b&&!protectedBoss){flare(b,'#ffe488');strike(b,ULTIMATE_DAMAGE,'stomp')}
  popup(['듐 이펙트',group.length?group.length+'마리 처치':'',b&&!protectedBoss?'보스 50 피해':''].filter(Boolean).join(' · '),'#fff2ae');
  ui();return true
 }
 function follow(height,riding){
  for(let i=effects.length-1;i>=0;i--)if(elapsed>=effects[i].end){effects[i].el.remove();effects.splice(i,1)}
  shield.hidden=!(spiritActive()||elapsed<immuneUntil&&!riding);
  shield.style.bottom=height+'px';
 }
 return {pulse,ultimate,follow,flash}
}
