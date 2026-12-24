// Original user-supplied water-depth sprite poses; collision and combat remain unchanged.
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.DumiSeaMotion=api;})(typeof window==='object'?window:globalThis,function(){
const frames={"2":{"idle":[0,63,386,317,206,314,-1,311],"move":[386,86,379,278,213,274,1,274],"attack":[765,61,398,318,169,314,1,274],"hit":[1163,63,373,308,184,305,0,278],"celebrate":[0,452,385,321,208,318,0,266],"down":[385,560,379,242,199,238,0,300],"skill":[764,453,382,406,185,342,0,308],"special":[1146,471,390,362,159,298,1,266]},"3":{"idle":[0,133,431,206,203,202,-1,379],"move":[431,131,355,209,169,205,-1,349],"attack":[786,91,377,221,152,217,1,263],"hit":[1163,101,373,253,180,249,0,251],"celebrate":[0,489,385,278,204,274,0,323],"down":[385,573,379,218,205,214,-1,338],"skill":[764,476,382,330,189,267,0,349],"special":[1146,461,390,351,167,235,1,255]},"4":{"idle":[0,143,386,229,203,225,-1,311],"move":[386,143,379,227,218,223,1,305],"attack":[765,96,398,274,176,270,1,319],"hit":[1163,118,373,253,183,250,0,270],"celebrate":[0,495,385,255,200,251,0,311],"down":[385,564,379,218,202,214,-1,315],"skill":[764,524,382,317,187,253,0,323],"special":[1146,523,390,297,169,233,1,281]},"5":{"idle":[0,81,386,294,197,290,-1,308],"move":[386,104,379,257,202,253,1,308],"attack":[765,94,398,274,187,271,1,319],"hit":[1163,71,373,306,171,303,0,263],"celebrate":[0,467,385,314,200,310,0,310],"down":[385,553,379,241,201,237,-1,360],"skill":[764,510,382,353,189,289,-1,330],"special":[1146,498,390,338,179,275,1,263]},"8":{"idle":[0,92,386,279,214,276,-1,340],"move":[386,95,379,254,210,250,1,329],"attack":[765,86,398,284,173,280,1,308],"hit":[1163,86,373,286,180,282,0,308],"celebrate":[0,476,385,302,205,298,0,289],"down":[385,555,379,247,194,243,1,330],"skill":[764,456,382,404,189,341,0,311],"special":[1146,494,390,336,178,273,1,320]}};
const ids=[2,3,4,5,8],names=["idle","move","attack","hit","celebrate","down","skill","special"];
const base=typeof document!=='undefined'?new URL('assets/sea-motion-v2/',document.currentScript.src):null;
function pose(e,t,defeated=false){
 if(e.hp<=0)return 'down';
 if(defeated)return 'celebrate';
 if(e.hit>t)return 'hit';
 if(e.impact>t)return e.i>=5&&e.skill>0?'special':'attack';
 if(e.i<4&&Number.isFinite(e.cast)&&t>=e.cast&&t-e.cast<.25)return 'attack';
 if(e.rush>t&&!(e.wind>t))return 'attack';
 if(Number.isFinite(e.contactFX)&&t>=e.contactFX&&t-e.contactFX<.20)return 'attack';
 if(e.slam>t||e.wind>t||e.cast>t||e.guard>t)return 'skill';
 if((e.moving||0)>.15)return 'move';
 return 'idle';
}
function create(){
 const images=Object.fromEntries(ids.map((i,n)=>{const img=new Image();img.decoding='async';img.src=new URL('motion-'+(n+1)+'.webp',base).href;return [i,img]}));
 function frame(i,name){return frames[i]?.[name]||frames[i]?.idle}
 function ready(i,name){const f=frame(i,name),im=images[i];return !!(f&&im?.naturalWidth&&im.naturalHeight&&f[0]+f[2]<=im.naturalWidth&&f[1]+f[3]<=im.naturalHeight)}
 function height(i,name,w){const f=frame(i,name);return ready(i,name)?f[5]*w/f[7]:null}
 function draw(ctx,i,name,w){
  if(!ready(i,name)||!(w>0&&Number.isFinite(w)))return false;
  const [sx,sy,sw,sh,ax,ay,face,bw]=frame(i,name),k=w/bw;
  ctx.save();if(face===1)ctx.scale(-1,1);
  ctx.drawImage(images[i],sx,sy,sw,sh,-ax*k,-ay*k,sw*k,sh*k);
  ctx.restore();return true;
 }
 return {images:Object.values(images),draw,height,ready};
}
return {frames,ids,names,pose,create};
});
