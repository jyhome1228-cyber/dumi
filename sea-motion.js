// High-resolution artwork supplied for the stage 7 cast. Static portraits remain a fallback.
(function(root,factory){
 const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;
 else root.DumiSeaMotion=api;
})(typeof window==='object'?window:globalThis,function(){
 const frames={
  "2": {
    "idle": [
      8,
      8,
      410,
      318,
      195,
      316,
      -1
    ],
    "move": [
      648,
      8,
      476,
      306,
      292,
      305,
      1
    ],
    "attack": [
      1288,
      8,
      531,
      390,
      202,
      342,
      1
    ],
    "hit": [
      1928,
      8,
      387,
      395,
      192,
      392,
      0
    ],
    "jump": [
      8,
      648,
      385,
      461,
      202,
      426,
      1
    ],
    "down": [
      648,
      648,
      455,
      261,
      250,
      262,
      1
    ],
    "skill": [
      1288,
      648,
      554,
      521,
      288,
      462,
      0
    ],
    "celebrate": [
      1928,
      648,
      406,
      420,
      210,
      421,
      0
    ]
  },
  "3": {
    "idle": [
      8,
      8,
      440,
      260,
      218,
      256,
      -1
    ],
    "move": [
      648,
      8,
      499,
      277,
      265,
      273,
      1
    ],
    "attack": [
      1288,
      8,
      525,
      364,
      198,
      303,
      1
    ],
    "hit": [
      1928,
      8,
      409,
      402,
      216,
      399,
      0
    ],
    "jump": [
      8,
      648,
      352,
      431,
      163,
      430,
      1
    ],
    "down": [
      648,
      648,
      467,
      260,
      247,
      261,
      -1
    ],
    "skill": [
      1288,
      648,
      565,
      506,
      288,
      458,
      -1
    ],
    "celebrate": [
      1928,
      648,
      368,
      423,
      198,
      423,
      0
    ]
  },
  "4": {
    "idle": [
      8,
      8,
      420,
      379,
      208,
      377,
      -1
    ],
    "move": [
      648,
      8,
      489,
      381,
      277,
      372,
      1
    ],
    "attack": [
      1288,
      8,
      475,
      385,
      212,
      377,
      1
    ],
    "hit": [
      1928,
      8,
      443,
      368,
      243,
      367,
      0
    ],
    "jump": [
      8,
      648,
      415,
      428,
      205,
      432,
      0
    ],
    "down": [
      648,
      648,
      420,
      370,
      226,
      367,
      -1
    ],
    "skill": [
      1288,
      648,
      523,
      442,
      273,
      426,
      0
    ],
    "celebrate": [
      1928,
      648,
      422,
      400,
      225,
      398,
      0
    ]
  },
  "5": {
    "idle": [
      8,
      8,
      446,
      396,
      223,
      394,
      -1
    ],
    "move": [
      648,
      8,
      501,
      356,
      269,
      350,
      1
    ],
    "attack": [
      1288,
      8,
      521,
      394,
      221,
      390,
      1
    ],
    "hit": [
      1928,
      8,
      407,
      412,
      206,
      408,
      0
    ],
    "jump": [
      8,
      648,
      419,
      431,
      210,
      435,
      0
    ],
    "down": [
      648,
      648,
      454,
      315,
      232,
      314,
      -1
    ],
    "skill": [
      1288,
      648,
      531,
      462,
      273,
      455,
      0
    ],
    "celebrate": [
      1928,
      648,
      411,
      437,
      208,
      436,
      0
    ]
  },
  "8": {
    "idle": [
      8,
      8,
      458,
      383,
      224,
      378,
      -1
    ],
    "move": [
      648,
      8,
      473,
      386,
      259,
      382,
      1
    ],
    "attack": [
      1288,
      8,
      504,
      382,
      232,
      375,
      1
    ],
    "hit": [
      1928,
      8,
      451,
      392,
      233,
      388,
      0
    ],
    "surge": [
      8,
      648,
      462,
      454,
      233,
      428,
      0
    ],
    "down": [
      648,
      648,
      471,
      299,
      248,
      296,
      0
    ],
    "skill": [
      1288,
      648,
      500,
      441,
      255,
      423,
      0
    ],
    "celebrate": [
      1928,
      648,
      452,
      411,
      223,
      410,
      0
    ]
  }
};
 const ids=[2,3,4,5,8],names=['idle','move','attack','hit','jump','down','skill','celebrate'];
 const base=typeof document!=='undefined'?new URL('v2/sea/renewal/',document.currentScript.src):null;
 function pose(e,t,defeated=false){
  if(e.hp<=0)return 'down';
  if(defeated)return 'celebrate';
  if(e.hit>t)return 'hit';
  if(e.impact>t||(Number.isFinite(e.cast)&&t>=e.cast&&t-e.cast<.25))return 'attack';
  if(e.rush>t&&!(e.wind>t))return 'attack';
  if(e.cast>t||e.wind>t)return 'skill';
  if(e.i===5&&e.slam>t&&e.skill===1)return 'jump';
  if(e.i===8&&e.slam>t&&e.skill===2)return 'surge';
  if(e.slam>t)return 'skill';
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
