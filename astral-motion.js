// Original user-supplied starlight sanctuary sprite poses; collision and combat remain unchanged.
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.DumiAstralMotion=api;})(typeof window==='object'?window:globalThis,function(){
const frames={"2":{"idle":[0,52,384,319,197,315,0,313],"move":[384,54,384,300,218,296,1,287],"attack":[768,54,395,299,162,296,1,275],"hit":[1163,57,373,310,188,306,0,293],"celebrate":[0,463,383,322,192,318,0,298],"down":[383,518,381,289,201,285,0,296],"skill":[764,446,388,365,196,318,0,311],"special":[1152,458,384,367,168,285,0,266]},"3":{"idle":[0,78,384,308,209,305,-1,318],"move":[384,96,384,272,197,268,1,332],"attack":[768,87,395,299,163,295,1,264],"hit":[1163,107,373,283,186,279,-1,287],"celebrate":[0,458,383,312,210,308,-1,296],"down":[383,607,381,187,191,184,-1,366],"skill":[764,459,388,386,189,339,-1,275],"special":[1152,464,384,355,159,309,1,284]},"4":{"idle":[0,124,384,238,210,234,-1,311],"move":[384,120,384,242,212,238,1,295],"attack":[768,74,395,313,169,276,1,293],"hit":[1163,141,373,227,183,223,-1,285],"celebrate":[0,483,383,268,211,264,1,263],"down":[383,566,381,216,197,212,-1,334],"skill":[764,447,388,374,189,328,-1,289],"special":[1152,474,384,335,164,288,1,293]},"5":{"idle":[0,52,384,342,210,338,-1,319],"move":[384,71,384,320,206,316,1,341],"attack":[768,59,395,331,170,327,1,326],"hit":[1163,125,373,271,177,267,-1,314],"celebrate":[0,463,383,325,212,321,-1,314],"down":[383,624,381,190,203,186,-1,330],"skill":[764,458,388,406,192,364,-1,307],"special":[1152,465,384,393,183,347,-1,299]},"8":{"idle":[0,50,384,351,203,347,-1,341],"move":[384,63,384,305,205,302,1,349],"attack":[768,56,395,342,181,338,1,315],"hit":[1163,77,373,316,174,312,-1,330],"celebrate":[0,459,383,326,206,323,1,329],"down":[383,559,381,248,198,244,-1,332],"skill":[764,451,388,404,196,358,0,356],"special":[1152,452,384,390,179,343,-1,330]}};
const ids=[2,3,4,5,8],names=["idle","move","attack","hit","celebrate","down","skill","special"];
const base=typeof document!=='undefined'?new URL('assets/astral-motion/',document.currentScript.src):null;
function pose(e,t,defeated=false,shot=false){
 if(e.hp<=0)return 'down';
 if(defeated)return 'celebrate';
 if(e.hit>t)return 'hit';
 if(e.impact>t)return e.i>=5&&e.skill>0?'special':'attack';
 if(shot)return 'attack';
 if(Number.isFinite(e.cast)&&e.cast>0&&t>=e.cast&&t-e.cast<.28)return 'attack';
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
