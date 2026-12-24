// High-resolution artwork supplied for the stage 34 cast. Static portraits remain a fallback.
(function(root,factory){
 const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;
 else root.DumiClockMotion=api;
})(typeof window==='object'?window:globalThis,function(){
 const frames={
 "2": {
  "idle": [
   8,
   8,
   330,
   448,
   165,
   441,
   -1
  ],
  "move": [
   648,
   8,
   446,
   395,
   301,
   393,
   1
  ],
  "attack": [
   1288,
   8,
   500,
   427,
   172,
   425,
   1
  ],
  "hit": [
   1928,
   8,
   395,
   402,
   228,
   401,
   -1
  ],
  "jump": [
   8,
   648,
   347,
   438,
   183,
   424,
   -1
  ],
  "down": [
   648,
   648,
   342,
   374,
   168,
   369,
   -1
  ],
  "skill": [
   1288,
   648,
   490,
   446,
   247,
   444,
   0
  ],
  "celebrate": [
   1928,
   648,
   354,
   438,
   192,
   438,
   -1
  ]
 },
 "3": {
  "idle": [
   8,
   8,
   405,
   443,
   188,
   436,
   -1
  ],
  "move": [
   648,
   8,
   459,
   439,
   268,
   389,
   1
  ],
  "attack": [
   1288,
   8,
   500,
   449,
   187,
   448,
   1
  ],
  "hit": [
   1928,
   8,
   413,
   435,
   207,
   431,
   -1
  ],
  "jump": [
   8,
   648,
   390,
   452,
   179,
   433,
   -1
  ],
  "down": [
   648,
   648,
   430,
   335,
   232,
   330,
   -1
  ],
  "skill": [
   1288,
   648,
   481,
   484,
   244,
   473,
   -1
  ],
  "celebrate": [
   1928,
   648,
   380,
   484,
   196,
   482,
   0
  ]
 },
 "4": {
  "idle": [
   8,
   8,
   445,
   368,
   205,
   365,
   -1
  ],
  "move": [
   648,
   8,
   436,
   352,
   263,
   351,
   1
  ],
  "attack": [
   1288,
   8,
   516,
   379,
   244,
   376,
   0
  ],
  "hit": [
   1928,
   8,
   422,
   353,
   205,
   351,
   -1
  ],
  "jump": [
   8,
   648,
   456,
   414,
   228,
   412,
   1
  ],
  "down": [
   648,
   648,
   458,
   309,
   245,
   302,
   0
  ],
  "skill": [
   1288,
   648,
   526,
   434,
   279,
   433,
   0
  ],
  "celebrate": [
   1928,
   648,
   437,
   413,
   237,
   409,
   0
  ]
 },
 "5": {
  "idle": [
   8,
   8,
   491,
   452,
   241,
   446,
   -1
  ],
  "move": [
   648,
   8,
   477,
   459,
   270,
   417,
   1
  ],
  "attack": [
   1288,
   8,
   510,
   463,
   241,
   440,
   1
  ],
  "hit": [
   1928,
   8,
   436,
   447,
   223,
   444,
   -1
  ],
  "jump": [
   8,
   648,
   481,
   448,
   216,
   416,
   1
  ],
  "down": [
   648,
   648,
   430,
   404,
   216,
   402,
   -1
  ],
  "skill": [
   1288,
   648,
   522,
   474,
   262,
   472,
   -1
  ],
  "celebrate": [
   1928,
   648,
   425,
   475,
   223,
   477,
   0
  ]
 },
 "8": {
  "idle": [
   8,
   8,
   497,
   445,
   230,
   435,
   -1
  ],
  "move": [
   648,
   8,
   460,
   394,
   248,
   392,
   1
  ],
  "attack": [
   1288,
   8,
   562,
   432,
   210,
   431,
   1
  ],
  "hit": [
   1928,
   8,
   400,
   413,
   199,
   412,
   -1
  ],
  "jump": [
   8,
   648,
   473,
   437,
   238,
   436,
   1
  ],
  "down": [
   648,
   648,
   400,
   353,
   199,
   353,
   -1
  ],
  "skill": [
   1288,
   648,
   557,
   455,
   276,
   454,
   0
  ],
  "celebrate": [
   1928,
   648,
   461,
   440,
   242,
   439,
   0
  ]
 }
};
 const ids=[2,3,4,5,8],names=['idle','move','attack','hit','jump','down','skill','celebrate'];
 const base=typeof document!=='undefined'?new URL('v2/clock/renewal/',document.currentScript.src):null;
 function pose(e,t,defeated=false){
  if(e.hp<=0)return 'down';
  if(defeated)return 'celebrate';
  if(e.hit>t)return 'hit';
  // Existing machineFight timestamps control the visual impact; no damage or AI changes.
  if(e.impact>t||(Number.isFinite(e.contactFX)&&t>=e.contactFX&&t-e.contactFX<.20))return 'attack';
  // The spring rabbit's anticipation uses the provided jump pose without changing its physics.
  if(e.i===3&&e.slam>t&&e.slam-t>.32)return 'jump';
  if(e.slam>t)return 'skill';
  if((e.lift||0)>20)return 'jump';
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
