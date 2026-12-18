// One shared surface for the active boss. All pivots use coordinates inside the
// original art, before object-fit, facing, perspective and the parent pose.
window.DumiRig=(()=>{
 const lite=(navigator.deviceMemory||8)<=4||(navigator.hardwareConcurrency||8)<=4;
 const N=lite?28:40,PAD=1.36,slow=matchMedia('(prefers-reduced-motion: reduce)');
 const clamp=x=>Math.max(0,Math.min(x,1));
 const smooth=x=>{const f=clamp(x);return f*f*(3-2*f)};
 const {sin,cos,PI}=Math;
 let renderer,owner,disabled=false;
 function skeleton(id,face,w,h){
  const bones=[],side=face===2,angled=face===1||face===3,back=face===4;
  const center=side?.32:angled?.4:.5;
  // End joints inherit the rotation and depth of their parent. Soft boundaries
  // share vertices with the torso so that no transparent seams open.
  function joint(type,x,y,dx,dy,r,s,amp,parent=-1,mask=()=>1,delay=0){
   const axis=dx*dx+dy*dy;
   const weights=[];
   for(let j=0;j<=N;j++)for(let i=0;i<=N;i++){
    const u=i/N,v=j/N,a=u-x,b=v-y,t=(a*dx+b*dy)/axis;
    const dist=Math.hypot(a-dx*clamp(t),b-dy*clamp(t));
    const weight=smooth((t+.16)/.68)*smooth((r-dist)/(r*.64))*mask(u,v);
    if(weight>.001)weights.push((j*(N+1)+i)*3,weight)
   }
   bones.push({type,x:x*w,y:y*h,s,amp,parent,delay,weights});
   return bones.length-1
  }
  function crown(y,spread,amp=1){
   for(const s of side?[1]:[-1,1]){
    const x=side?.46:center+s*spread;
    joint('horn',x,y,s*(side?.22:.135),-y*.77,.205,s,amp,-1,(_,v)=>smooth((y-v)/.13))
   }
  }
  function wings(y,amp=1){
   for(const s of side?[1]:[-1,1]){
    const x=side?.36:center+s*.13,len=s>0?1-x:x;
    const mask=(u,v)=>smooth((s*(u-x)+.018)/.11)*smooth((y+.23-v)/.15);
    const k=joint('wing',x,y,s*len*.82,-.115,.36,s,amp,-1,mask);
    joint('tip',x+s*len*.49,y-.06,s*len*.46,-.14,.26,s,amp,k,mask,.56)
   }
  }
  function feet(y,amp=1){
   for(const s of [-1,1]){
    const x=.5+s*(side?.24:.19);
    const k=joint('leg',x,y,s*.025,1-y,.22,s,amp,-1,(_,v)=>smooth((v-y+.05)/.17));
    joint('paw',x,y+(1-y)*.55,0,(1-y)*.45,.17,s,amp,k)
   }
  }
  function coils(y,amp=1){
   for(const s of [-1,1]){
    const x=.5+s*.16;
    const k=joint('curl',x,y,s*.28,-.085,.19,s,amp,-1,(u,v)=>smooth((s*(u-x)+.02)/.13));
    const tip=joint('curl',x+s*.208,y-.05,s*.085,-.20,.16,s,amp,k,undefined,.82);
    joint('curl',x+s*.28,y-.18,-s*.092,-.09,.125,s,amp,tip,undefined,1.65);
    joint('curl',x,y+.04,s*.265,.135,.175,s,amp*.7,-1,undefined,2.1)
   }
  }
  switch(id){
   case 6:crown(.39,.106);feet(.7,.44);break;
   case 7:crown(.36,.16,.82);coils(.69,.88);break;
   case 8:crown(.4,.15,1.15);feet(.68,.75);break;
   case 9:crown(.28,.10,.62);wings(.42,.92);break;
   case 10:crown(.34,.135);feet(.74,.7);
    for(const s of [-1,1])joint('veil',.5+s*.15,.47,s*.298,.14,.18,s,1);
    break;
   case 11:for(const s of [-1,1])joint('cap',.5,.47,s*.44,-.13,.29,s,.85);feet(.79,.6);break;
   case 12:crown(.35,.12);wings(.58,.44);break;
   case 13:crown(.39,.12);wings(.69,.38);break;
   case 14:crown(.31,.105);coils(.55,.53);feet(.83,.6);break;
   case 15:crown(.38,.15);coils(.71,.72);break;
   case 16:wings(.43,1.12);for(const s of [-1,1])joint('tail',center,.58,s*.22,.31,.23,s,1);break;
   case 17:
    joint('neck',.405,.68,-.29,-.109,.20,-1,1,-1,(u,v)=>smooth((.42-u)/.14)*smooth((.83-v)/.12));
    for(const s of [-1,1])joint('leg',s<0?.5:.82,.69,s*.045,.26,.16,s,.86);
    break;
   case 18:if(side||angled)joint('tail',.62,.51,.32,-.21,.2,1,1.16);else crown(.35,.13,.6);feet(.66);break;
   case 19:wings(.445);feet(.69,.9);break;
   case 20:crown(.36,.108,1.16);feet(.66);break;
   case 'abyss':crown(.38,.1,.8);coils(.70,1.24);break;
   case 'machine':crown(.305,.1,.45);for(const s of [-1,1])joint('cannon',.48+s*.11,.55,s*.19,-.03,.22,s,1);feet(.69,.74);break;
   case 'giant':crown(.34,.12,.65);feet(.605,1.27);break;
   case 'liquid':coils(.64,1.18);joint('cap',.48,.33,0,-.26,.21,1,1.45);break
  }
  return bones
 }
 function skin(r,t,c,burst,stride,speed,slump,id,age,deep,wind,hit){
  const out=r.vertices;out.set(r.rest);
  for(const b of r.bones){
   const {s,delay,amp,x,y,weights}=b;
   const step=sin(stride+(s===1?PI:0)),lift=Math.max(0,step);
   let a=0,z=0,tx=0,ty=0;
   switch(b.type){
    case 'neck':a=.033*sin(t*2.3)+.145*c-.113*burst;tx=r.w*(.031*c-.038*burst);break;
    case 'veil':a=s*(.103*sin(t*3.9+s)-.18*c+.2*burst);ty=.024*r.h*sin(t*4+s);z=s*.23*cos(t*3);break;
    case 'wing':a=s*(.27*sin(t*5.3)+.09*sin(t*10.6)-.27*c+.39*burst);z=s*(.31+.29*cos(t*5.3));break;
    case 'tip':a=s*(.22*sin(t*5.3-delay)-.13*c+.16*burst);z=s*.26*cos(t*5.3-delay);break;
    case 'horn':a=s*(.055*sin(t*2.9+s*.28)-.14*c+.18*burst);z=s*.15*sin(t*2);break;
    case 'curl':a=s*(.215*sin(t*3.7-delay+s*.45)-.21*c+.27*burst);z=.29*sin(t*3.7-delay+1.2);break;
    case 'tail':a=.24*sin(t*3.7+s*.61)+.17*c-.18*burst;break;
    case 'leg':a=.16*speed*cos(stride+s*PI/2)+s*(.052*c-.06*burst);ty=r.h*(-.072*lift*speed+.012*c);break;
    case 'paw':a=-.21*speed*step;ty=-r.h*.017*speed*lift;break;
    case 'cap':a=s*(.095*sin(t*3.3)+.13*burst);ty=r.h*(.023*cos(t*3)+.044*c-.047*burst);break;
    case 'cannon':a=s*(.05*sin(t*2.5)-.17*c+.13*burst);tx=r.w*s*(.019*c-.047*burst);break
   }
   // Follow-through travels outwards. The limb, not the root, absorbs the stop.
   const wave=clamp((age-delay*.048)/.38);
   const snap=sin(PI*wave)*Math.exp(-wave*1.6);
   if(b.type==='wing'||b.type==='tip'){
    const tip=b.type==='tip';
    a+=s*((tip?.13:.08)*snap+.19*slump);
    z+=s*(.24*c-.21*snap);
   }else if(b.type==='curl'){
    a+=s*(.24*snap-.125*slump);
    ty+=r.h*(.046*slump-.035*snap)
   }else if(b.type==='leg'||b.type==='paw'){
    const heavy=id===17||id==='giant';
    ty+=r.h*((heavy?-.104:-.026)*c+(heavy?.052:.014)*burst+.022*slump);
    a+=s*(.12*slump-(heavy?.12:.04)*c)
   }else if(b.type==='horn'){
    a+=s*(.11*slump+.066*snap);
    ty+=r.h*.056*slump
   }else if(b.type==='cannon'){
    tx-=r.w*s*.051*snap;ty+=r.h*.08*slump;a+=s*.17*slump
   }
   if(id==='machine'&&b.type==='cannon'){
    const aim=wind==='machine-rockets'?1:.35;
    ty-=r.h*(aim*.087*c+.028*burst);
    tx+=r.w*((hit==='machine-beam'?.084:.036)*burst-.026*c);
    z+=s*.13*c
   }
   if(id==='machine'&&b.type==='paw'){
    ty-=r.h*.08*c*Number(wind==='machine-punch');
    tx-=r.w*.088*burst*Number(hit==='machine-punch')
   }
   if(id==='giant'&&b.type==='leg'){
    const lead=s===1?1:.32;
    ty+=r.h*lead*((wind==='giant-fist'||wind==='giant-stomp'?-.042:.045)*c-.02*burst);
    a+=s*.062*sin(t*2)*speed
   }
   if(id==='giant'&&b.type==='horn')ty-=r.h*(wind==='giant-burst'?.083:.035)*c;
   if(id==='liquid'&&b.type==='curl'){
    const vortex=wind==='liquid-vortex'||wind==='liquid-ring';
    tx+=r.w*s*(.032*sin(t*4+delay)-.075*c+.068*burst);
    ty-=r.h*(.054*c+.044*sin(t*4+s*1.4));
    a+=s*(vortex?.34:.15)*c;z+=s*.25*burst
   }
   if(id==='liquid'&&b.type==='cap')ty+=r.h*(.068*c-.09*burst);
   if(id===11&&b.type==='cap'){ty+=r.h*(.032*c-.046*burst);tx+=s*r.w*.043*burst}
   if(id===12&&b.type==='horn')a+=s*(.22*c-.3*burst);
   if(id===13&&b.type==='wing'){tx+=s*r.w*(.08*burst-.04*c);z*=.6;a*=.55}
   if(id===14&&b.type==='curl')ty+=r.h*(.047*sin(t*3+s*1.57)-.08*c+.09*burst);
   if(id===15&&b.type==='curl'){tx+=s*r.w*(.05*c-.07*burst);a+=s*.16*burst}
   if(id==='abyss'&&deep&&b.type==='curl'){ty+=r.h*(.03*sin(t*4-delay)-.042*c+.054*burst)}
   if(id===6&&b.type==='leg'){ty+=r.h*(-.16*c+.065*burst);a+=s*.13*c}
   if(id===7&&b.type==='curl'){ty-=r.h*.063*c;tx+=s*r.w*(.054*burst-.028*c);a+=s*.13*sin(t*4-delay)}
   if(id===8&&b.type==='horn'){a+=s*(.13*c-.18*burst);ty+=r.h*(.048*c-.037*burst)}
   if(id===8&&b.type==='leg')tx+=r.w*s*.046*burst;
   if(id===9&&b.type==='wing'){ty-=r.h*.055*c;z+=s*.26*sin(t*5.3);a+=s*.18*snap}
   const p=r.bones[b.parent];
   a*=amp;z*=amp;
   // Orthographic projection of a hinged blade, with the elbow pivot carried
   // through the shoulder transform. Displacements sum along each kinematic chain.
   const angle=b.angle=(p?.angle||0)+a,depth=b.depth=(p?.depth||0)+z;
   const xx=b.xx=cos(angle)*cos(depth),xy=b.xy=-sin(angle),yx=b.yx=sin(angle)*cos(depth),yy=b.yy=cos(angle);
   const ax=xx-(p?.xx??1),ay=xy-(p?.xy??0),bx=yx-(p?.yx??0),by=yy-(p?.yy??1);
   const shine=(sin(depth)-sin(p?.depth||0))*.19;
   for(let j=0;j<weights.length;j+=2){
    const k=weights[j],f=weights[j+1],u=r.rest[k]-x,v=r.rest[k+1]-y;
    out[k]+=f*(ax*u+ay*v+tx*amp);out[k+1]+=f*(bx*u+by*v+ty*amp);out[k+2]+=f*shine
   }
  }
 }
 function create(){
  const canvas=document.createElement('canvas');
  canvas.className='joint-body';canvas.setAttribute('aria-hidden','true');
  const gl=canvas.getContext('webgl',{alpha:true,preserveDrawingBuffer:true,antialias:false,depth:false,stencil:false,premultipliedAlpha:true});
  if(!gl)throw Error('WebGL unavailable');
  canvas.addEventListener('webglcontextlost',fallback);
  const prog=gl.createProgram();
  function shader(kind,code){
   const sh=gl.createShader(kind);gl.shaderSource(sh,code);gl.compileShader(sh);
   if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh));
   gl.attachShader(prog,sh);gl.deleteShader(sh)
  }
  shader(gl.VERTEX_SHADER,`
   attribute vec3 pos; attribute vec2 uv; uniform vec2 size;
   varying vec2 coord; varying float shine;
   void main(){coord=uv;shine=pos.z;
    vec2 pt=pos.xy+vec2(.5-size.x*.5,1.-size.y);
    gl_Position=vec4((pt-.5)*vec2(2.,-2.)/1.36,0.,1.);
   }`);
  shader(gl.FRAGMENT_SHADER,`
   precision mediump float;
   uniform sampler2D art; varying vec2 coord; varying float shine;
   void main(){vec4 c=texture2D(art,coord);gl_FragColor=vec4(min(vec3(c.a),c.rgb*(1.+shine)),c.a);}
  `);
  gl.linkProgram(prog);if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(prog));
  gl.useProgram(prog);
  const rest=new Float32Array((N+1)**2*3),vertices=rest.slice(),uv=[],indices=[];
  for(let j=0;j<=N;j++)for(let i=0;i<=N;i++){
   uv.push(i/N,j/N);
   if(i<N&&j<N){const k=j*(N+1)+i;indices.push(k,k+1,k+N+1,k+1,k+N+2,k+N+1)}
  }
  function attribute(name,d,data,usage){
   const loc=gl.getAttribLocation(prog,name);
   gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,data,usage);
   gl.vertexAttribPointer(loc,d,gl.FLOAT,false,0,0);gl.enableVertexAttribArray(loc)
  }
  attribute('uv',2,new Float32Array(uv),gl.STATIC_DRAW);attribute('pos',3,vertices,gl.DYNAMIC_DRAW);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(indices),gl.STATIC_DRAW);
  gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
  for(const k of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,k,gl.CLAMP_TO_EDGE);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);
  const size=gl.getUniformLocation(prog,'size'),bake=document.createElement('canvas');
  const ctx=bake.getContext('2d');
  return {canvas,vertices,rest,
   clear(){
    this.src=null;this.bones=null;
    canvas.width=canvas.height=bake.width=bake.height=1;
    if(!gl.isContextLost())gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,null)
   },
   load(q,id,face,compact){
    const im=q.img,longest=Math.max(im.naturalWidth,im.naturalHeight);
    // Bound GPU work by the short screen edge when the arena is saturated.
    const limit=compact?Math.max(320,Math.round(Math.min(innerWidth,innerHeight)*devicePixelRatio*.48)):768;
    const res=Math.min(limit,lite?512:768,Math.ceil(q.size*Math.min(2,devicePixelRatio||1.6)*1.48));
    const dim=Math.ceil(res*PAD);
    if(canvas.width!==dim){canvas.width=canvas.height=dim;gl.viewport(0,0,dim,dim)}
    this.w=im.naturalWidth/longest;this.h=im.naturalHeight/longest;
    bake.width=Math.round(this.w*res);bake.height=Math.round(this.h*res);
    ctx.imageSmoothingQuality='high';ctx.drawImage(im,0,0,bake.width,bake.height);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,bake);
    if(gl.getError()!==gl.NO_ERROR)throw Error('sprite upload');
    gl.uniform2f(size,this.w,this.h);
    const key=[id,face,this.w,this.h].join('/');
    const cache=q.skinState.poses;
    if(!cache.has(key))cache.set(key,skeleton(id,face,this.w,this.h));
    this.bones=cache.get(key);
    for(let i=0;i<uv.length/2;i++){rest[i*3]=uv[i*2]*this.w;rest[i*3+1]=uv[i*2+1]*this.h}
    this.src=im.currentSrc
   },
   draw(check){
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.bufferSubData(gl.ARRAY_BUFFER,0,vertices);
    gl.drawElements(gl.TRIANGLES,indices.length,gl.UNSIGNED_SHORT,0);
    // Probe the body on upload only, never on the animation loop.
    if(check){
     const pixels=new Uint8Array(16*16*4);
     gl.readPixels(Math.floor(canvas.width/2)-8,Math.floor(canvas.height*(.5-(1-this.h)/(2*PAD)))-8,16,16,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
     if(gl.getError()!==gl.NO_ERROR||!pixels.some((a,i)=>i%4===3&&a>16))throw Error('empty boss surface')
    }
   }}
 }
 function release(){
  if(!owner)return;
  owner.img.style.visibility='';
  renderer.canvas.getAnimations().forEach(a=>a.cancel());
  renderer.canvas.remove();owner=null;renderer.clear()
 }
 function fallback(){release();disabled=true}
 slow.addEventListener?.('change',()=>{if(slow.matches)release()});
 function update(q){
  if(owner&&(q!==owner||!renderer.canvas.isConnected||q?.falling))release();
  if(q?.directSprite||q?.el?.classList.contains('sky-lord')||q?.el?.classList.contains("altar-lord")||q?.falling||q?.rigFailed||disabled||slow.matches||!q?.motes||!q.el.isConnected)return;
  const id=q.stageConfig?.id??(q.el.classList.contains('wreck-king')?'abyss':q.el.classList.contains('factory-chief')?'machine':q.el.classList.contains('gorge-titan')?'giant':'liquid');
  const im=q.img;
  if(!im.complete||!im.naturalWidth||!im.currentSrc){if(q===owner)release();return}
  try{
   const r=renderer||(renderer=create()),canvas=r.canvas;
   if(q!==owner){
    release();owner=q;
    q.el.insertBefore(canvas,im.nextSibling);canvas.style.cssText='';
    q.skinState={poses:new Map(),u:q.u,v:q.v,t:elapsed,stride:0,speed:0,time:0};
   }
   const state=q.skinState;
   const lean=q.el.closest('.lean-fx');
   const changed=r.src!==im.currentSrc||state.compact!==!!lean;
   state.compact=!!lean;
   if(changed)r.load(q,id,(id>=6&&id<=15||id===17)?0:(q.drawFace||0),state.compact);
   const dt=Math.max(0,Math.min(.075,elapsed-state.t));
   const distance=Math.min(.055,Math.hypot(q.u-state.u,q.v-state.v)/q.size);
   const frozen=q.el.classList.contains('depth-stun')||elapsed<(q.stunnedUntil||0);
   if(!frozen){
    state.time+=dt;state.stride+=distance*10;
    state.speed+=(Math.min(1,distance/Math.max(.001,dt)*1.8)-state.speed)*Math.min(1,dt*11)
   }
   state.t=elapsed;state.u=q.u;state.v=q.v;
   const age=elapsed-(q.burstAt??-1);
   const burst=age<0||age>.42?0:sin(PI*age/.42)*Math.exp(-age*2);
   if(changed||!lean||elapsed-state.drawAt>=.045||state.drawAt==null||state.frozen!==frozen||state.burst!==q.burstAt){
   state.drawAt=elapsed;state.frozen=frozen;state.burst=q.burstAt;
   skin(r,state.time,frozen?0:q.jointCharge||0,frozen?0:burst,state.stride,frozen?0:state.speed,q.slump||0,id,frozen?-1:age,q.deep,q.chargeKey,q.impactKey);
   r.draw(changed);
   }
   canvas.style.transform=im.style.transform;canvas.style.scale=im.style.scale;
   canvas.style.translate=im.style.translate;canvas.style.rotate=im.style.rotate;
   const fx=q.el.className+q.el.dataset.phase+!!lean;
   if(fx!==state.fx){state.fx=fx;canvas.style.filter=lean?'none':getComputedStyle(im).filter}
   im.style.visibility='hidden'
  }catch(err){if(renderer){release();q.rigFailed=true}else disabled=true;console.warn('Dumi sprite fallback',err)}
 }
 function surface(q){return q===owner?renderer.canvas:q.img}
 return {update,surface,release}
})();
