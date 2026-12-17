// Ground-plane targeting and camera-relative effects for forests and the wreck.
function createFieldSkills({node,me,targets,dist,strike,bolts,items,wreck,raid,paint,entity}){
 const effects=[],shield=node('field-shell',me.el);
 let orb,ally,lastId;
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
  if(!sceneInputReady()||playerStunned()||state.hp<=0||(!wreck&&state.level<6)||elapsed<ultimateAt||raid?.transitionAt||raid?.clearPending)return false;
  const range=wreck?560:500,list=targets(),b=list.find(e=>e.big&&(wreck||dist(me,e)<=range));
  const group=ordered(list.filter(e=>!e.big),range).slice(0,ULTIMATE_TARGET_LIMIT);
  if(!group.length&&(!b||elapsed<(b.introUntil||0))){popup('공격 범위에 적이 없어요.','#fff0bd');return false}
  ultimateAt=elapsed+ULTIMATE_COOLDOWN;
  const color=wreck?'#7adeff':({red:'#ff9863',cyan:'#83edff',purple:'#d5acff',yellow:'#ffdc69'})[state.color]||'#94ff9c';
  pulse(color,range);window.DumiAudio?.play('slam');
  for(const e of group){flare(e,color);strike(e,wreck?e.hp:2,'stomp')}
  const protectedBoss=b&&elapsed<(b.introUntil||0);
  if(b&&!protectedBoss){flare(b,'#ffe488');strike(b,ULTIMATE_DAMAGE,'stomp')}
  popup(['듐 이펙트',group.length?group.length+'마리 적중':'',b&&!protectedBoss?'보스 50 피해':''].filter(Boolean).join(' · '),'#fff2ae');
  ui();return true
 }
 function clearShots(radius,count=Infinity){
  for(let i=bolts.length-1;i>=0&&count;i--){
   const b=bolts[i];if(!b.hostile||dist(b,me)>radius)continue;
   b.el.remove();bolts.splice(i,1);count--
  }
 }
 function relic(n,r){
  const defense=[9,13,17,22].includes(n),heal=n===7||n===16;
  const color=defense?'#9aeaff':heal?'#9effb5':'#ffce80';
  pulse(color,520);
  if(heal){state.hp=Math.min(stateHpCap(state),state.hp+(n===16?40:25));flash('heal')}
  if(defense){clearShots(Infinity);immuneUntil=Math.max(immuneUntil,elapsed+([17,22].includes(n)?5:3))}
  const limit=({6:2,8:5,10:8,11:4,14:6,15:8,18:5,19:8,21:4,23:5})[n]||0;
  for(const e of ordered(targets().filter(e=>!e.big),520).slice(0,limit)){
   flare(e,color);strike(e,e.hp,'companionKill')
  }
  const b=targets().find(e=>e.big);
  if(b){
   if([6,12,20].includes(n))b.companionStunUntil=elapsed+3;
   flare(b,color);strike(b,r.damage,'companionKill')
  }
  popup(r.skill+'!','#fff2ce');ui();return true
 }
 function companion(c,dt){
  if(c.id==='pearl')for(const o of items){
   if(!['xp','light','berry'].includes(o.id)||dist(o,me)>400)continue;
   o.u+=(me.u-o.u)*Math.min(1,dt*6);o.v+=(me.v-o.v)*Math.min(1,dt*6);paint(o)
  }
  if(elapsed+1e-8<state.companionPulse)return;
  state.companionPulse=elapsed+c.pulse;
  const nearby=ordered(targets(),c.id==='sun'?660:450),mobs=nearby.filter(e=>!e.big);
  const b=targets().find(e=>e.big&&dist(e,me)<640);
  const zap=(e,d)=>{if(e){flare(e,c.color);strike(e,d,'companionKill')}};
  if(c.id==='flame'||c.id==='sun')mobs.length?zap(mobs[0],1):zap(b,6);
  if(c.id==='aurora')b?zap(b,10):zap(mobs[0],1);
  if(c.id==='venom'){for(const e of mobs.slice(0,2))zap(e,.5);zap(b,5)}
  if(c.id==='shadow')clearShots(450,1);
  if(c.id==='frost'){
   for(const e of mobs.slice(0,3)){e.companionStunUntil=Math.min(state.companionUntil,elapsed+1.2);flare(e,c.color)}
   if(b&&!state.companionBossStun){state.companionBossStun=true;b.companionStunUntil=elapsed+1;flare(b,c.color)}
  }
  if(c.id==='cosmos')for(const e of nearby.slice(0,4)){e.companionSlowUntil=Math.min(state.companionUntil,elapsed+2);flare(e,c.color)}
 }
 function follow(height,riding){
  for(let i=effects.length-1;i>=0;i--)if(elapsed>=effects[i].end){effects[i].el.remove();effects.splice(i,1)}
  shield.hidden=!(spiritActive()||elapsed<immuneUntil&&!riding);
  shield.style.bottom=height+'px';
  if(!state.companionId||wreck)return;
  const active=elapsed<state.companionUntil;
  if(!orb||lastId!==state.companionId){
   const c=DumiRecords.companionById(state.companionId);if(!c)return;
   orb?.el.remove();orb=entity('plane-orb',me.u,me.v,33,c.art);lastId=c.id
  }
  const a=elapsed*(active?3:1.6);
  orb.u=me.u+Math.cos(a)*(active?94:60);orb.v=me.v+Math.sin(a)*29;
  orb.img.style.transform='translateY(-'+(height+70)+'px) scale('+(active?1:.62)+')';paint(orb);
  if(active&&lastId==='sun'){
   if(!ally)ally=entity('plane-ally',me.u,me.v,63,src(0,5,false,state.color));
   ally.u=me.u-85*attackDirection;ally.v=me.v-14;ally.img.style.scale=attackDirection<0?'-1 1':'1 1';paint(ally)
  }else if(ally){ally.el.remove();ally=null}
 }
 return {pulse,ultimate,relic,companion,follow,flash}
}
