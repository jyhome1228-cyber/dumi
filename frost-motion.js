// Original user-supplied frost mountain sprite poses; collision and combat remain unchanged.
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.DumiFrostMotion=api;})(typeof window==='object'?window:globalThis,function(){
const frames={"2":{"idle":[0,66,383,320,203,318,-1,289],"move":[383,60,381,302,217,300,1,255],"attack":[764,81,401,286,159,284,1,259],"hit":[1165,66,371,301,178,299,0,263],"celebrate":[0,461,383,300,203,298,0,255],"down":[383,533,381,258,198,256,0,278],"skill":[764,464,401,376,196,324,0,263],"special":[1165,492,371,333,170,281,0,263]},"3":{"idle":[0,70,383,324,203,322,-1,308],"move":[383,89,381,285,221,283,1,315],"attack":[764,62,401,328,189,326,1,315],"hit":[1165,81,371,313,185,311,-1,293],"celebrate":[0,460,383,313,206,311,0,285],"down":[383,610,381,178,201,175,-1,315],"skill":[764,464,401,382,196,330,-1,315],"special":[1165,477,371,348,170,296,1,315]},"4":{"idle":[0,89,383,291,203,289,-1,274],"move":[383,92,381,267,221,264,1,274],"attack":[764,74,401,285,189,283,1,274],"hit":[1165,78,371,304,185,302,-1,274],"celebrate":[0,470,383,300,206,297,0,274],"down":[383,554,381,222,201,220,-1,300],"skill":[764,479,401,360,196,308,-1,274],"special":[1165,477,371,344,170,292,1,274]},"5":{"idle":[0,70,383,328,203,325,-1,323],"move":[383,100,381,274,221,271,1,323],"attack":[764,98,401,291,185,289,1,323],"hit":[1165,81,371,316,185,314,-1,323],"celebrate":[0,471,383,317,209,315,-1,323],"down":[383,596,381,212,202,210,-1,330],"skill":[764,465,401,399,204,350,-1,323],"special":[1165,468,371,377,166,324,-1,323]},"8":{"idle":[0,92,383,297,200,294,-1,330],"move":[383,96,381,272,218,270,1,330],"attack":[764,75,401,309,189,307,1,330],"hit":[1165,85,371,305,184,303,-1,330],"celebrate":[0,464,383,309,200,306,0,330],"down":[383,578,381,226,201,224,-1,330],"skill":[764,473,401,383,198,330,-1,330],"special":[1165,482,371,347,172,294,1,330]}};
const ids=[2,3,4,5,8],names=["idle","move","attack","hit","celebrate","down","skill","special"];
const base=typeof document!=='undefined'?new URL('assets/frost-motion/',document.currentScript.src):null;
function pose(e,t,defeated=false,shot=false){
 if(e.hp<=0)return 'down';
 if(defeated)return 'celebrate';
 if(e.hit>t)return 'hit';
 if(e.impact>t)return e.i>=5&&e.skill>0?'special':'attack';
 if(e.i===8&&e.skill===2&&e.slam>0&&t>=e.slam)return 'attack';
 if(shot)return 'attack';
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
