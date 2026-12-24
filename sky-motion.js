// High-resolution artwork supplied for the Sky Court cast. Static portraits remain a fallback.
(function(root,factory){
 const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;
 else root.DumiSkyMotion=api;
})(typeof window==='object'?window:globalThis,function(){
 const frames={
 "2": {
  "idle": [
   8,
   8,
   441,
   353,
   198,
   349,
   -1
  ],
  "move": [
   648,
   8,
   451,
   329,
   262,
   320,
   1
  ],
  "attack": [
   1288,
   8,
   512,
   360,
   234,
   358,
   1
  ],
  "hit": [
   1928,
   8,
   416,
   328,
   207,
   327,
   -1
  ],
  "jump": [
   8,
   648,
   415,
   406,
   184,
   355,
   -1
  ],
  "down": [
   648,
   648,
   370,
   284,
   181,
   279,
   -1
  ],
  "skill": [
   1288,
   648,
   469,
   408,
   233,
   406,
   0
  ],
  "celebrate": [
   1928,
   648,
   431,
   416,
   217,
   414,
   0
  ]
 },
 "3": {
  "idle": [
   8,
   8,
   431,
   360,
   190,
   356,
   -1
  ],
  "move": [
   648,
   8,
   457,
   372,
   272,
   348,
   1
  ],
  "attack": [
   1288,
   8,
   554,
   399,
   214,
   394,
   1
  ],
  "hit": [
   1928,
   8,
   400,
   379,
   213,
   376,
   0
  ],
  "jump": [
   8,
   648,
   449,
   387,
   209,
   369,
   0
  ],
  "down": [
   648,
   648,
   392,
   308,
   196,
   307,
   -1
  ],
  "skill": [
   1288,
   648,
   493,
   421,
   254,
   405,
   0
  ],
  "celebrate": [
   1928,
   648,
   428,
   407,
   228,
   407,
   0
  ]
 },
 "4": {
  "idle": [
   8,
   8,
   458,
   346,
   206,
   342,
   -1
  ],
  "move": [
   648,
   8,
   488,
   338,
   268,
   316,
   1
  ],
  "attack": [
   1288,
   8,
   560,
   368,
   234,
   368,
   1
  ],
  "hit": [
   1928,
   8,
   399,
   401,
   197,
   400,
   -1
  ],
  "jump": [
   8,
   648,
   391,
   413,
   181,
   362,
   -1
  ],
  "down": [
   648,
   648,
   412,
   305,
   204,
   303,
   -1
  ],
  "skill": [
   1288,
   648,
   491,
   419,
   248,
   409,
   -1
  ],
  "celebrate": [
   1928,
   648,
   414,
   438,
   221,
   440,
   0
  ]
 },
 "5": {
  "idle": [
   8,
   8,
   456,
   371,
   221,
   371,
   -1
  ],
  "move": [
   648,
   8,
   502,
   413,
   288,
   390,
   1
  ],
  "attack": [
   1288,
   8,
   560,
   439,
   244,
   434,
   1
  ],
  "hit": [
   1928,
   8,
   427,
   394,
   212,
   395,
   -1
  ],
  "jump": [
   8,
   648,
   505,
   450,
   238,
   423,
   -1
  ],
  "down": [
   648,
   648,
   442,
   309,
   233,
   302,
   -1
  ],
  "skill": [
   1288,
   648,
   518,
   486,
   253,
   474,
   0
  ],
  "celebrate": [
   1928,
   648,
   446,
   464,
   225,
   461,
   0
  ]
 },
 "8": {
  "idle": [
   8,
   8,
   477,
   389,
   236,
   383,
   -1
  ],
  "move": [
   648,
   8,
   486,
   390,
   263,
   369,
   1
  ],
  "attack": [
   1288,
   8,
   538,
   425,
   219,
   422,
   1
  ],
  "hit": [
   1928,
   8,
   432,
   385,
   212,
   384,
   -1
  ],
  "jump": [
   8,
   648,
   508,
   413,
   237,
   393,
   1
  ],
  "down": [
   648,
   648,
   434,
   287,
   226,
   278,
   -1
  ],
  "skill": [
   1288,
   648,
   533,
   466,
   266,
   447,
   0
  ],
  "celebrate": [
   1928,
   648,
   438,
   430,
   218,
   429,
   0
  ]
 }
};
 const ids=[2,3,4,5,8],names=['idle','move','attack','hit','jump','down','skill','celebrate'];
 const base=typeof document!=='undefined'?new URL('v2/aerie/renewal/',document.currentScript.src):null;
 function pose(e,t,defeated=false){
  if(e.hp<=0)return 'down';
  if(defeated)return 'celebrate';
  if(e.hit>t)return 'hit';
  // Reuse existing combat and hover states without changing physics or damage.
  if(e.impact>t||(Number.isFinite(e.contactFX)&&t>=e.contactFX&&t-e.contactFX<.20)||(e.rush>t&&!(e.wind>t)))return 'attack';
  if(e.slam>t||e.wind>t||e.cast>t)return 'skill';
  if(e.i!==4&&(e.lift||0)>29&&((e.moving||0)>.15||e.i>=5))return 'jump';
  if((e.moving||0)>.15)return 'move';
  return 'idle';
 }
 function create(){
  const images=Object.fromEntries(ids.map(i=>{
   const img=new Image();img.decoding='async';img.src=new URL('motion-'+i+'.webp',base).href;return [i,img];
  }));
  function draw(ctx,i,name,w){
   const im=images[i],data=frames[i],f=data?.[name]||data?.idle;
   if(!f||!im?.naturalWidth||!im.naturalHeight)return false;
   const [sx,sy,sw,sh,ax,ay,face]=f;
   if(sx+sw>im.naturalWidth||sy+sh>im.naturalHeight)return false;
   const k=w/data.idle[2];
   if(!(k>0&&Number.isFinite(k)))return false;
   ctx.save();
   // Caller normalizes left-facing art; right-facing source poses are flipped here.
   if(face===1)ctx.scale(-1,1);
   ctx.drawImage(im,sx,sy,sw,sh,-ax*k,-ay*k,sw*k,sh*k);
   ctx.restore();return true;
  }
  return {images:Object.values(images),draw};
 }
 return {frames,ids,names,pose,create};
});
