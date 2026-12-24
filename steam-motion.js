// High-resolution artwork supplied for the stage 32 cast. Static portraits remain a fallback.
(function(root,factory){
 const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;
 else root.DumiSteamMotion=api;
})(typeof window==='object'?window:globalThis,function(){
 const frames={
  "2": {
    "idle": [
      8,
      8,
      365,
      480,
      163,
      473,
      -1
    ],
    "move": [
      648,
      8,
      423,
      461,
      176,
      452,
      -1
    ],
    "attack": [
      1288,
      8,
      457,
      487,
      169,
      484,
      1
    ],
    "hit": [
      1928,
      8,
      394,
      465,
      197,
      461,
      -1
    ],
    "land": [
      8,
      648,
      472,
      496,
      256,
      473,
      -1
    ],
    "down": [
      648,
      648,
      367,
      440,
      191,
      435,
      -1
    ],
    "skill": [
      1288,
      648,
      413,
      532,
      199,
      526,
      -1
    ],
    "celebrate": [
      1928,
      648,
      411,
      456,
      195,
      454,
      -1
    ]
  },
  "3": {
    "idle": [
      8,
      8,
      432,
      374,
      218,
      364,
      -1
    ],
    "move": [
      648,
      8,
      494,
      396,
      275,
      371,
      1
    ],
    "attack": [
      1288,
      8,
      511,
      380,
      211,
      377,
      1
    ],
    "hit": [
      1928,
      8,
      389,
      391,
      193,
      391,
      1
    ],
    "jump": [
      8,
      648,
      400,
      364,
      205,
      363,
      -1
    ],
    "down": [
      648,
      648,
      431,
      336,
      226,
      328,
      -1
    ],
    "skill": [
      1288,
      648,
      473,
      449,
      240,
      445,
      -1
    ],
    "celebrate": [
      1928,
      648,
      415,
      427,
      227,
      417,
      -1
    ]
  },
  "4": {
    "idle": [
      8,
      8,
      366,
      464,
      182,
      455,
      -1
    ],
    "move": [
      648,
      8,
      468,
      459,
      241,
      447,
      1
    ],
    "attack": [
      1288,
      8,
      495,
      412,
      189,
      402,
      1
    ],
    "hit": [
      1928,
      8,
      431,
      428,
      216,
      432,
      1
    ],
    "jump": [
      8,
      648,
      412,
      417,
      208,
      421,
      0
    ],
    "down": [
      648,
      648,
      345,
      447,
      178,
      442,
      -1
    ],
    "skill": [
      1288,
      648,
      434,
      447,
      218,
      440,
      0
    ],
    "celebrate": [
      1928,
      648,
      442,
      414,
      218,
      404,
      0
    ]
  },
  "5": {
    "idle": [
      8,
      8,
      456,
      450,
      233,
      443,
      -1
    ],
    "move": [
      648,
      8,
      485,
      457,
      268,
      438,
      1
    ],
    "attack": [
      1288,
      8,
      508,
      450,
      213,
      443,
      1
    ],
    "hit": [
      1928,
      8,
      440,
      443,
      217,
      434,
      1
    ],
    "jump": [
      8,
      648,
      395,
      460,
      197,
      447,
      -1
    ],
    "down": [
      648,
      648,
      412,
      399,
      211,
      396,
      -1
    ],
    "skill": [
      1288,
      648,
      489,
      510,
      246,
      505,
      -1
    ],
    "celebrate": [
      1928,
      648,
      436,
      458,
      232,
      448,
      0
    ]
  },
  "8": {
    "idle": [
      8,
      8,
      463,
      399,
      233,
      396,
      0
    ],
    "move": [
      648,
      8,
      488,
      423,
      256,
      413,
      1
    ],
    "attack": [
      1288,
      8,
      529,
      413,
      212,
      407,
      1
    ],
    "hit": [
      1928,
      8,
      497,
      410,
      231,
      414,
      0
    ],
    "jump": [
      8,
      648,
      434,
      414,
      220,
      418,
      0
    ],
    "down": [
      648,
      648,
      392,
      380,
      196,
      375,
      0
    ],
    "skill": [
      1288,
      648,
      488,
      491,
      253,
      477,
      0
    ],
    "celebrate": [
      1928,
      648,
      483,
      424,
      243,
      418,
      0
    ]
  }
};
 const ids=[2,3,4,5,8],names=['idle','move','attack','hit','jump','down','skill','celebrate'];
 const base=typeof document!=='undefined'?new URL('v2/steam/renewal/',document.currentScript.src):null;
 function pose(e,t,defeated=false){
  if(e.hp<=0)return 'down';
  if(defeated)return 'celebrate';
  if(e.hit>t)return 'hit';
  // Existing machineFight timestamps control the visual impact; no damage or AI changes.
  if(e.i===2&&e.impact>t&&e.impact-t<.12)return 'land';
  if(e.impact>t||(Number.isFinite(e.contactFX)&&t>=e.contactFX&&t-e.contactFX<.20))return 'attack';
  // The steam quadruped's anticipation uses the provided jump pose without changing its physics.
  if(e.i===3&&e.slam>t&&e.slam-t>.32)return 'jump';
  if(e.slam>t)return 'skill';
  if((e.lift||0)>20)return e.i===2?'celebrate':'jump';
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
