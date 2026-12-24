// Original user-supplied volcanic canyon sprite poses; collision and combat remain unchanged.
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.DumiLavaMotion=api;})(typeof window==='object'?window:globalThis,function(){
const frames={"2":{"idle":[0,64,384,321,197,317,-1,263],"move":[384,56,384,306,209,303,1,244],"attack":[768,60,384,344,155,317,1,238],"hit":[1152,62,384,324,206,320,0,285],"celebrate":[0,460,384,326,200,322,0,259],"down":[384,521,384,287,191,283,0,285],"skill":[768,447,384,415,188,351,0,244],"special":[1152,466,384,382,177,319,0,233]},"3":{"idle":[0,123,392,215,198,212,-1,341],"move":[392,126,374,210,197,206,-1,330],"attack":[766,92,391,261,181,228,1,281],"hit":[1157,91,379,277,180,273,0,308],"celebrate":[0,491,384,267,197,263,0,318],"down":[384,587,384,205,196,201,1,351],"skill":[768,452,384,315,192,298,0,319],"special":[1152,469,384,352,174,288,0,266]},"4":{"idle":[0,131,384,240,201,236,-1,319],"move":[384,128,384,236,209,232,1,312],"attack":[768,76,384,317,181,291,1,330],"hit":[1152,74,384,302,191,298,0,253],"celebrate":[0,450,384,320,200,317,0,242],"down":[384,577,384,225,195,221,-1,338],"skill":[768,452,384,411,183,347,0,308],"special":[1152,510,384,324,187,260,-1,302]},"5":{"idle":[0,79,373,307,200,303,-1,315],"move":[373,74,392,288,216,285,1,360],"attack":[765,54,394,349,173,323,1,319],"hit":[1159,69,377,317,187,314,-1,326],"celebrate":[0,469,384,319,195,315,0,334],"down":[384,565,384,252,198,248,-1,328],"skill":[768,466,384,398,193,347,0,347],"special":[1152,464,384,366,191,303,-1,308]},"8":{"idle":[0,100,384,286,209,283,-1,338],"move":[384,105,384,263,209,259,1,333],"attack":[768,94,384,319,177,292,1,315],"hit":[1152,149,384,249,191,245,-1,330],"celebrate":[0,474,384,284,203,281,0,279],"down":[384,563,384,220,190,216,-1,368],"skill":[768,447,384,398,192,335,0,308],"special":[1152,496,384,343,179,280,-1,315]}};
const ids=[2,3,4,5,8],names=["idle","move","attack","hit","celebrate","down","skill","special"];
const base=typeof document!=='undefined'?new URL('assets/lava-motion-v2/',document.currentScript.src):null;
function pose(e,t,defeated=false){
 if(e.hp<=0)return 'down';
 if(defeated)return 'celebrate';
 if(e.hit>t)return 'hit';
 if(e.impact>t)return e.i>=5&&e.skill>0?'special':'attack';
 if(Number.isFinite(e.cast)&&e.cast>0&&t>=e.cast&&t-e.cast<.28)return e.i===4?'special':'attack';
 if(e.rush>t&&!(e.wind>t))return 'attack';
 if(Number.isFinite(e.contactFX)&&t>=e.contactFX&&t-e.contactFX<.20)return 'attack';
 if(e.slam>t||e.wind>t||e.cast>t||e.guard>t)return 'skill';
 if((e.moving||0)>.15||e.leap>t)return 'move';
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
