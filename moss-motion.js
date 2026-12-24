// High-resolution artwork supplied for the Moss Garden cast. Static portraits remain a fallback.
(function(root,factory){
 const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;
 else root.DumiMossMotion=api;
})(typeof window==='object'?window:globalThis,function(){
 const frames={
 "2": {
  "idle": [
   8,
   8,
   435,
   404,
   212,
   405,
   -1
  ],
  "move": [
   648,
   8,
   452,
   359,
   271,
   358,
   1
  ],
  "attack": [
   1288,
   8,
   483,
   434,
   210,
   390,
   1
  ],
  "hit": [
   1928,
   8,
   432,
   394,
   216,
   391,
   -1
  ],
  "jump": [
   8,
   648,
   431,
   418,
   222,
   382,
   1
  ],
  "down": [
   648,
   648,
   426,
   313,
   212,
   313,
   1
  ],
  "skill": [
   1288,
   648,
   503,
   465,
   252,
   439,
   0
  ],
  "celebrate": [
   1928,
   648,
   434,
   404,
   220,
   406,
   0
  ]
 },
 "3": {
  "idle": [
   8,
   8,
   442,
   327,
   218,
   326,
   -1
  ],
  "move": [
   648,
   8,
   476,
   333,
   283,
   322,
   1
  ],
  "attack": [
   1288,
   8,
   526,
   368,
   229,
   353,
   1
  ],
  "hit": [
   1928,
   8,
   400,
   360,
   206,
   361,
   -1
  ],
  "jump": [
   8,
   648,
   421,
   351,
   215,
   316,
   1
  ],
  "down": [
   648,
   648,
   456,
   290,
   223,
   290,
   1
  ],
  "skill": [
   1288,
   648,
   509,
   417,
   261,
   369,
   -1
  ],
  "celebrate": [
   1928,
   648,
   425,
   364,
   220,
   363,
   -1
  ]
 },
 "4": {
  "idle": [
   8,
   8,
   424,
   314,
   209,
   305,
   -1
  ],
  "move": [
   648,
   8,
   479,
   338,
   265,
   295,
   1
  ],
  "attack": [
   1288,
   8,
   511,
   386,
   216,
   356,
   1
  ],
  "hit": [
   1928,
   8,
   402,
   379,
   208,
   329,
   -1
  ],
  "jump": [
   8,
   648,
   392,
   432,
   197,
   350,
   1
  ],
  "down": [
   648,
   648,
   448,
   279,
   249,
   277,
   -1
  ],
  "skill": [
   1288,
   648,
   551,
   444,
   279,
   408,
   -1
  ],
  "celebrate": [
   1928,
   648,
   386,
   409,
   199,
   403,
   0
  ]
 },
 "5": {
  "idle": [
   8,
   8,
   418,
   497,
   205,
   492,
   -1
  ],
  "move": [
   648,
   8,
   488,
   436,
   264,
   398,
   1
  ],
  "attack": [
   1288,
   8,
   549,
   483,
   256,
   440,
   1
  ],
  "hit": [
   1928,
   8,
   426,
   461,
   220,
   463,
   -1
  ],
  "jump": [
   8,
   648,
   404,
   466,
   225,
   463,
   1
  ],
  "down": [
   648,
   648,
   444,
   375,
   231,
   373,
   -1
  ],
  "skill": [
   1288,
   648,
   526,
   500,
   251,
   470,
   -1
  ],
  "celebrate": [
   1928,
   648,
   380,
   502,
   201,
   502,
   -1
  ]
 },
 "8": {
  "idle": [
   8,
   8,
   477,
   426,
   231,
   423,
   -1
  ],
  "move": [
   648,
   8,
   486,
   424,
   265,
   416,
   1
  ],
  "attack": [
   1288,
   8,
   489,
   458,
   222,
   417,
   1
  ],
  "hit": [
   1928,
   8,
   448,
   396,
   238,
   395,
   -1
  ],
  "jump": [
   8,
   648,
   439,
   408,
   197,
   381,
   1
  ],
  "down": [
   648,
   648,
   445,
   339,
   239,
   333,
   -1
  ],
  "skill": [
   1288,
   648,
   544,
   480,
   274,
   438,
   -1
  ],
  "celebrate": [
   1928,
   648,
   426,
   421,
   220,
   419,
   0
  ]
 }
};
 const ids=[2,3,4,5,8],names=['idle','move','attack','hit','jump','down','skill','celebrate'];
 const base=typeof document!=='undefined'?new URL('v2/teator36/renewal/',document.currentScript.src):null;
 function pose(e,t,defeated=false){
  if(e.hp<=0)return 'down';
  if(defeated)return 'celebrate';
  if(e.hit>t)return 'hit';
  // Existing mossFight wind-up and impact timestamps control only the drawn pose.
  if(e.impact>t||(Number.isFinite(e.contactFX)&&t>=e.contactFX&&t-e.contactFX<.20)||(e.rush>t&&!(e.wind>t)))return 'attack';
  if(e.slam>t||e.wind>t||e.cast>t)return 'skill';
  if(e.leap>t||((e.lift||0)>15&&(e.moving||0)>.15))return 'jump';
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
