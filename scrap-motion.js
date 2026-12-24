// High-resolution artwork supplied for the stage 31 cast. Static portraits remain a fallback.
(function(root,factory){
 const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;
 else root.DumiScrapMotion=api;
})(typeof window==='object'?window:globalThis,function(){
 const frames={
 "2": {
  "idle": [
   8,
   8,
   380,
   426,
   193,
   423,
   -1
  ],
  "move": [
   584,
   8,
   451,
   359,
   288,
   355,
   1
  ],
  "attack": [
   1160,
   8,
   450,
   422,
   208,
   410,
   1
  ],
  "hit": [
   1736,
   8,
   433,
   394,
   226,
   390,
   -1
  ],
  "jump": [
   8,
   584,
   461,
   340,
   220,
   339,
   1
  ],
  "down": [
   584,
   584,
   368,
   358,
   175,
   354,
   1
  ],
  "skill": [
   1160,
   584,
   505,
   396,
   258,
   381,
   0
  ],
  "celebrate": [
   1736,
   584,
   456,
   353,
   238,
   353,
   -1
  ]
 },
 "3": {
  "idle": [
   8,
   8,
   400,
   327,
   202,
   323,
   -1
  ],
  "move": [
   584,
   8,
   480,
   338,
   276,
   322,
   1
  ],
  "attack": [
   1160,
   8,
   477,
   353,
   232,
   322,
   1
  ],
  "hit": [
   1736,
   8,
   451,
   336,
   244,
   327,
   -1
  ],
  "jump": [
   8,
   584,
   445,
   359,
   223,
   320,
   -1
  ],
  "down": [
   584,
   584,
   448,
   295,
   243,
   297,
   -1
  ],
  "skill": [
   1160,
   584,
   466,
   404,
   232,
   393,
   -1
  ],
  "celebrate": [
   1736,
   584,
   431,
   369,
   226,
   375,
   -1
  ]
 },
 "4": {
  "idle": [
   8,
   8,
   437,
   433,
   226,
   431,
   -1
  ],
  "move": [
   584,
   8,
   432,
   435,
   246,
   434,
   1
  ],
  "attack": [
   1160,
   8,
   487,
   433,
   176,
   433,
   1
  ],
  "hit": [
   1736,
   8,
   428,
   412,
   229,
   409,
   -1
  ],
  "jump": [
   8,
   584,
   421,
   441,
   208,
   433,
   -1
  ],
  "down": [
   584,
   584,
   378,
   411,
   224,
   409,
   1
  ],
  "skill": [
   1160,
   584,
   502,
   462,
   270,
   451,
   -1
  ],
  "celebrate": [
   1736,
   584,
   436,
   440,
   236,
   440,
   -1
  ]
 },
 "5": {
  "idle": [
   8,
   8,
   483,
   503,
   246,
   497,
   -1
  ],
  "move": [
   584,
   8,
   474,
   456,
   256,
   443,
   1
  ],
  "attack": [
   1160,
   8,
   519,
   468,
   232,
   468,
   1
  ],
  "hit": [
   1736,
   8,
   445,
   470,
   233,
   477,
   -1
  ],
  "jump": [
   8,
   584,
   429,
   501,
   220,
   463,
   1
  ],
  "down": [
   584,
   584,
   440,
   410,
   252,
   405,
   -1
  ],
  "skill": [
   1160,
   584,
   505,
   506,
   245,
   500,
   -1
  ],
  "celebrate": [
   1736,
   584,
   421,
   513,
   220,
   508,
   -1
  ]
 },
 "8": {
  "idle": [
   8,
   8,
   503,
   424,
   251,
   422,
   0
  ],
  "move": [
   584,
   8,
   496,
   438,
   236,
   437,
   1
  ],
  "attack": [
   1160,
   8,
   464,
   430,
   203,
   428,
   1
  ],
  "hit": [
   1736,
   8,
   476,
   448,
   248,
   453,
   -1
  ],
  "jump": [
   8,
   584,
   482,
   449,
   238,
   447,
   0
  ],
  "down": [
   584,
   584,
   506,
   383,
   264,
   384,
   0
  ],
  "skill": [
   1160,
   584,
   528,
   462,
   260,
   463,
   0
  ],
  "celebrate": [
   1736,
   584,
   470,
   454,
   249,
   454,
   0
  ]
 }
};
 const ids=[2,3,4,5,8],names=['idle','move','attack','hit','jump','down','skill','celebrate'];
 const base=typeof document!=='undefined'?new URL('v2/scrap/renewal/',document.currentScript.src):null;
 function pose(e,t,defeated=false){
  if(e.hp<=0)return 'down';
  if(defeated)return 'celebrate';
  if(e.hit>t)return 'hit';
  // Existing machineFight timestamps control the visual impact; no damage or AI changes.
  if(e.impact>t||(Number.isFinite(e.contactFX)&&t-e.contactFX<.20))return 'attack';
  if(e.i===3&&e.slam>t&&(e.lift||0)>5)return 'jump';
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
