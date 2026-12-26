/* Original procedural, hand-tuned cartoon woodland combat audio.
 * One identity per stage and monster class. No network audio assets or extra AudioContext. */
const DumiCombatSfx=(()=>{
 const themes=['leaf','leaf','water','gold','fire','moon','ice','water','fire','wind','star','spore','stone','ice','void','void','fire','stone','wind','gold','thunder','water','wind','water','ice','void','leaf','water','fire','water','ice','metal','steam','metal','clock','core','leaf','stone','spore','wood','life'];
 const timbres={
  leaf:[1.00,'triangle',850,2400],water:[1.12,'sine',1050,950],gold:[1.10,'triangle',1800,3400],
  fire:[.85,'triangle',625,1450],moon:[.94,'sine',2100,2000],ice:[1.18,'triangle',2700,3800],
  wind:[1.20,'sine',1700,2650],star:[1.24,'sine',2300,3300],spore:[.93,'triangle',700,760],
  stone:[.75,'triangle',450,620],void:[.70,'sine',500,850],thunder:[.92,'triangle',1450,4200],
  metal:[.82,'triangle',1350,2800],steam:[.9,'triangle',800,2000],clock:[1.04,'triangle',2000,3800],core:[.67,'triangle',610,1600],
  wood:[.78,'triangle',710,1250],life:[1.08,'sine',1750,2200]
 };
 const types=['leaf','gold','water','metal','fire','void','ice','wind','fire','wind','star','spore','clock','void','water','thunder'];
 const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
 function profile(stage,index,variant=''){
  stage=clamp(Math.floor(Number(stage)||0),0,themes.length-1);index=clamp(Math.floor(Number(index)||2),2,8);
  const element=variant==='sanctuary'?(index>=5?'core':index===2?'star':index===3?'stone':'gold'):variant==='winter'?'ice':variant==='elder'?'leaf':themes[stage];
  const boss=index>=5, rank=boss?(index===8?0:1):index-2;
  const [scale,wave,formant,noise]=timbres[element];
  // Stable, different pitch and articulation for all 41 x 5 monster identities.
  const pitch=(boss?(rank?240:154):[535,410,315][rank]) * scale * 2**((stage*3+rank*.7)/120);
  return {element,pitch,wave,formant:formant*(.91+(stage%7)*.035),noise,boss,rank,tail:.10+(stage%5)*.014+(boss?.10:0),variant};
 }
 function create({ctx,output,noise,cleanup}){
  const active=new Set(),last=Object.create(null);
  function permitted(kind,gap){const now=ctx.currentTime;if(now-(last[kind]??-999)<gap||active.size>=14)return false;last[kind]=now;return true}
  function envelope(source,filter,t,d,vol){
   if(active.size>=14)return;
   const gain=ctx.createGain();gain.gain.setValueAtTime(.0001,t);
   gain.gain.linearRampToValueAtTime(Math.max(.0002,vol),t+.009);
   gain.gain.exponentialRampToValueAtTime(.0001,t+d);
   source.connect(filter||gain);if(filter)filter.connect(gain);gain.connect(output);
   active.add(source);cleanup?.(source,filter,gain);
   const ended=source.onended;source.onended=()=>{active.delete(source);if(ended)ended();else{source.disconnect();filter?.disconnect();gain.disconnect()}};
   source.start(t);source.stop(t+d+.015)
  }
  function sweep(t,p1,p2,d,v,wave='triangle',cut=0,q=.8){
   if(active.size>=14)return;
   const o=ctx.createOscillator();o.type=wave;
   o.frequency.setValueAtTime(clamp(p1,45,6000),t);
   o.frequency.exponentialRampToValueAtTime(clamp(p2,45,6000),t+d*.9);
   let filter=null;if(cut){filter=ctx.createBiquadFilter();filter.type='bandpass';filter.Q.value=q;filter.frequency.value=cut}
   envelope(o,filter,t,d,v)
  }
  function rustle(t,d,v,f){
   if(!noise||active.size>=14)return;
   const b=ctx.createBufferSource(),filter=ctx.createBiquadFilter();b.buffer=noise;filter.type='bandpass';filter.frequency.value=f;filter.Q.value=.8;
   envelope(b,filter,t,Math.min(.23,d),v)
  }
  function magic(t,theme,p,v,d=.3){
   const [scale,wave,cut,n]=timbres[theme]||timbres.leaf;
   const tier=Math.max(120,p*scale);
   if(['fire','steam','wind','thunder','stone','metal','core'].includes(theme))rustle(t,.16,v*.44,n);
   const falling=['fire','stone','void','metal','core'].includes(theme);
   sweep(t,tier*(falling?1.9:.8),tier*(falling?.45:1.7),d,v,wave,cut,1.2);
   sweep(t+.055,tier*(theme==='water'?1.6:2.02),tier*(falling?.7:2.6),d*.72,v*.55,'sine');
   if(['moon','ice','star','gold','clock'].includes(theme))sweep(t+.11,tier*3,tier*2.98,.21,v*.28,'sine');
  }
  function play(kind,opts={}){
   if(ctx.state!=='running')return false;
   // A 90ms volley alternates 84 and 96ms steps. Keep same-frame targets grouped.
   const gap={hit:.064,dead:.16,attack:.105,enemy:.17,ultimate:.28,area:.22,heal:.16,hurt:.18,slam:.16}[kind]||.16;
   if(!permitted(kind,gap))return false;
   const t=ctx.currentTime+.008,p=profile(opts.stage,opts.index,opts.variant);
   const gain=clamp(Number(opts.volume??1),0,1),v=(p.boss?.13:.105)*gain,form=clamp(Number(opts.form)||0,0,3);
   // A soft vowel-like falling chirp plus a short material impact, not human speech.
   if(kind==='hit'||kind==='dead'){
    const dead=kind==='dead',d=p.tail+(dead?.08:0);
    sweep(t,p.pitch*(dead?1.03:1.2),p.pitch*(dead?.44:.77),d,v,p.wave,p.formant,1.65);
    sweep(t+.018,p.pitch*(dead?1.5:1.78),p.pitch*(dead?.66:1.1),d*.7,v*.48,'sine');
    rustle(t,.055,v*.48,p.noise);
   }else if(kind==='attack'){
    rustle(t,.09,.095*gain,1800+form*220);
    sweep(t,700+form*160,235+form*70,.105,.115*gain,'triangle',1850,1.1);
   }else if(kind==='enemy'){
    const mode=Math.abs(Number(opts.attackVariant)||0)%5;
    magic(t,p.element,p.pitch*(1+mode*.12),v*.82,p.boss?.29+mode*.025:.16+mode*.018);
   }else if(kind==='ultimate'){
    const theme=types[clamp(Number(opts.theme)||0,0,15)],id=String(opts.id??0),identity=/^\d+$/.test(id)?Number(id):41+['abyss','machine','giant','liquid'].indexOf(id),pitch=175+clamp(identity,0,44)*5.2;
    magic(t,theme,pitch,.19*gain,.44);
    sweep(t+.08,pitch*.62,pitch*.32,.34,.11*gain,'triangle');
   }else if(kind==='area'){
    magic(t,'leaf',320+form*72,.115*gain,.27);
   }else if(kind==='heal'){
    [523.25,659.25,783.99,1046.5].forEach((f,i)=>sweep(t+i*.064,f,f*1.012,.28,.085*gain,'sine'));
   }else if(kind==='hurt'){
    sweep(t,550,300,.15,.16*gain,'triangle',1020,1.8);
    rustle(t,.07,.085*gain,750);
   }else if(kind==='slam'){
    sweep(t,154,52,.19,.16*gain,'triangle');rustle(t,.12,.09*gain,660);
   }else return false;
   return true;
  }
  return {play,size:()=>active.size}
 }
 return {profile,create,themes}
})();
if(typeof module!=='undefined')module.exports=DumiCombatSfx;

