// High-resolution artwork supplied for the Flame Canyon cast. Static portraits remain a fallback.
(function(root,factory){
 const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;
 else root.DumiLavaMotion=api;
})(typeof window==='object'?window:globalThis,function(){
 const frames={
 "2": {
  "idle": [
   8,
   8,
   433,
   326,
   221,
   326,
   -1
  ],
  "move": [
   648,
   8,
   506,
   321,
   287,
   304,
   1
  ],
  "attack": [
   1288,
   8,
   488,
   389,
   212,
   364,
   1
  ],
  "hit": [
   1928,
   8,
   404,
   395,
   219,
   366,
   -1
  ],
  "jump": [
   8,
   648,
   425,
   401,
   223,
   327,
   -1
  ],
  "down": [
   648,
   648,
   469,
   279,
   236,
   245,
   -1
  ],
  "skill": [
   1288,
   648,
   512,
   460,
   250,
   422,
   -1
  ],
  "celebrate": [
   1928,
   648,
   401,
   368,
   199,
   366,
   0
  ]
 },
 "3": {
  "idle": [
   8,
   8,
   457,
   363,
   222,
   361,
   -1
  ],
  "move": [
   648,
   8,
   478,
   375,
   253,
   347,
   1
  ],
  "attack": [
   1288,
   8,
   488,
   390,
   204,
   370,
   1
  ],
  "hit": [
   1928,
   8,
   408,
   451,
   218,
   416,
   -1
  ],
  "jump": [
   8,
   648,
   440,
   418,
   219,
   392,
   -1
  ],
  "down": [
   648,
   648,
   484,
   308,
   249,
   269,
   -1
  ],
  "skill": [
   1288,
   648,
   510,
   465,
   229,
   432,
   -1
  ],
  "celebrate": [
   1928,
   648,
   381,
   460,
   195,
   457,
   0
  ]
 },
 "4": {
  "idle": [
   8,
   8,
   451,
   319,
   219,
   312,
   0
  ],
  "move": [
   648,
   8,
   492,
   371,
   259,
   347,
   1
  ],
  "attack": [
   1288,
   8,
   507,
   398,
   251,
   342,
   1
  ],
  "hit": [
   1928,
   8,
   431,
   392,
   228,
   393,
   -1
  ],
  "jump": [
   8,
   648,
   415,
   401,
   202,
   377,
   0
  ],
  "down": [
   648,
   648,
   440,
   296,
   239,
   293,
   0
  ],
  "skill": [
   1288,
   648,
   546,
   504,
   273,
   459,
   0
  ],
  "celebrate": [
   1928,
   648,
   422,
   428,
   212,
   423,
   0
  ]
 },
 "5": {
  "idle": [
   8,
   8,
   447,
   382,
   225,
   378,
   -1
  ],
  "move": [
   648,
   8,
   504,
   376,
   278,
   354,
   1
  ],
  "attack": [
   1288,
   8,
   517,
   421,
   227,
   405,
   1
  ],
  "hit": [
   1928,
   8,
   400,
   403,
   196,
   402,
   -1
  ],
  "jump": [
   8,
   648,
   414,
   455,
   203,
   390,
   1
  ],
  "down": [
   648,
   648,
   484,
   315,
   259,
   314,
   -1
  ],
  "skill": [
   1288,
   648,
   522,
   484,
   253,
   454,
   -1
  ],
  "celebrate": [
   1928,
   648,
   392,
   450,
   195,
   449,
   0
  ]
 },
 "8": {
  "idle": [
   8,
   8,
   465,
   364,
   232,
   363,
   0
  ],
  "move": [
   648,
   8,
   493,
   348,
   277,
   339,
   1
  ],
  "attack": [
   1288,
   8,
   507,
   403,
   240,
   387,
   1
  ],
  "hit": [
   1928,
   8,
   419,
   403,
   211,
   398,
   0
  ],
  "jump": [
   8,
   648,
   432,
   461,
   216,
   396,
   0
  ],
  "down": [
   648,
   648,
   448,
   312,
   247,
   309,
   1
  ],
  "skill": [
   1288,
   648,
   560,
   490,
   277,
   450,
   0
  ],
  "celebrate": [
   1928,
   648,
   432,
   428,
   228,
   424,
   0
  ]
 }
};
 const ids=[2,3,4,5,8],names=['idle','move','attack','hit','jump','down','skill','celebrate'];
 const base=typeof document!=='undefined'?new URL('v2/lava/renewal/',document.currentScript.src):null;
 function pose(e,t,defeated=false){
  if(e.hp<=0)return 'down';
  if(defeated)return 'celebrate';
  if(e.hit>t)return 'hit';
  // Existing canyonFight, cast, rush and impact timestamps control only the drawn pose.
  if(e.impact>t||(Number.isFinite(e.cast)&&e.cast>0&&t>=e.cast&&t-e.cast<.28)||(Number.isFinite(e.contactFX)&&t>=e.contactFX&&t-e.contactFX<.20)||(e.rush>t&&!(e.wind>t)))return 'attack';
  if(e.i===5&&e.slam>t&&e.skill===1&&(e.lift||0)>45)return 'jump';
  if(e.slam>t||e.wind>t||e.cast>t)return 'skill';
  if(e.leap>t||(e.i!==5&&(e.lift||0)>20))return 'jump';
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
