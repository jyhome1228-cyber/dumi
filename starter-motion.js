// Original user-supplied starter forest sprite poses; collision and combat remain unchanged.
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.DumiStarterMotion=api;})(typeof window==='object'?window:globalThis,function(){
const frames={"2":{"idle":[0,62,383,329,207,327,-1,255],"move":[383,72,381,308,222,306,1,240],"attack":[764,68,401,321,165,318,1,248],"hit":[1165,53,371,308,178,306,0,240],"celebrate":[0,445,383,328,210,326,0,248],"down":[383,569,381,234,195,232,0,263],"skill":[764,432,401,409,207,361,0,255],"special":[1165,461,371,381,170,333,0,255]},"3":{"idle":[0,100,383,277,211,275,-1,315],"move":[383,100,381,264,226,262,1,315],"attack":[764,100,401,275,183,273,1,315],"hit":[1165,100,371,280,181,277,1,315],"celebrate":[0,479,383,294,210,292,-1,315],"down":[383,638,381,166,198,164,-1,315],"skill":[764,460,401,386,198,338,-1,315],"special":[1165,490,371,354,169,306,1,315]},"4":{"idle":[0,98,383,277,207,275,-1,330],"move":[383,100,381,267,219,265,1,330],"attack":[764,77,401,294,188,291,1,330],"hit":[1165,84,371,293,184,291,-1,330],"celebrate":[0,470,383,295,210,293,-1,330],"down":[383,560,381,207,201,204,-1,330],"skill":[764,471,401,344,201,296,-1,330],"special":[1165,472,371,332,169,284,1,330]},"5":{"idle":[0,54,383,343,206,341,-1,338],"move":[383,85,381,290,215,288,1,338],"attack":[764,59,401,330,187,328,1,338],"hit":[1165,62,371,335,188,333,-1,338],"celebrate":[0,456,383,317,209,314,-1,338],"down":[383,561,381,236,201,234,-1,338],"skill":[764,456,401,392,200,344,0,338],"special":[1165,472,371,370,172,322,1,338]},"8":{"idle":[0,89,383,288,200,285,-1,330],"move":[383,89,381,273,218,270,1,330],"attack":[764,89,401,288,189,286,1,330],"hit":[1165,86,371,294,184,292,0,330],"celebrate":[0,459,383,304,200,302,-1,330],"down":[383,566,381,209,201,207,-1,330],"skill":[764,464,401,364,198,316,0,330],"special":[1165,471,371,360,172,312,0,330]}};
const ids=[2,3,4,5,8],names=["idle","move","attack","hit","celebrate","down","skill","special"];
const base=typeof document!=='undefined'?new URL('assets/starter-motion/',document.currentScript.src):null;
function pose(e,t,defeated=false){
 if(e.hp<=0)return 'down';
 if(defeated)return 'celebrate';
 if(e.hit>t)return 'hit';
 if(e.impact>t)return e.i>=5&&e.skill===1?'special':'attack';
 if(e.rush>t&&!(e.wind>t))return e.i===4?'special':'attack';
 if(Number.isFinite(e.contactFX)&&t>=e.contactFX&&t-e.contactFX<.20)return 'attack';
 if(e.slam>t||e.wind>t||e.cast>t||e.guard>t)return 'skill';
 if((e.moving||0)>.15||(e.lift||0)>10)return 'move';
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
