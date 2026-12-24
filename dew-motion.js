// Original user-supplied dew forest sprite poses; collision and combat remain unchanged.
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.DumiDewMotion=api;})(typeof window==='object'?window:globalThis,function(){
const frames={"2":{"idle":[0,68,383,315,203,312,-1,296],"move":[383,96,381,281,225,279,1,264],"attack":[764,75,401,306,159,304,1,259],"hit":[1165,81,371,280,185,278,-1,270],"celebrate":[0,466,383,304,203,301,0,263],"down":[383,532,381,266,198,264,-1,278],"skill":[764,464,401,377,200,324,0,281],"special":[1165,463,371,360,170,307,0,263]},"3":{"idle":[0,96,383,274,203,272,-1,326],"move":[383,86,381,258,221,256,1,327],"attack":[764,88,401,278,189,276,1,323],"hit":[1165,94,371,281,185,279,-1,315],"celebrate":[0,465,383,306,206,304,0,263],"down":[383,572,381,217,201,215,-1,315],"skill":[764,486,401,354,196,302,-1,323],"special":[1165,483,371,345,170,293,1,323]},"4":{"idle":[0,117,383,255,204,253,-1,321],"move":[383,121,381,244,221,242,1,315],"attack":[764,100,401,269,192,267,1,315],"hit":[1165,88,371,288,179,286,-1,315],"celebrate":[0,475,383,280,206,278,-1,315],"down":[383,536,381,237,202,234,-1,323],"skill":[764,474,401,350,204,298,-1,317],"special":[1165,504,371,291,169,239,1,315]},"5":{"idle":[0,40,383,364,203,362,-1,330],"move":[383,80,381,306,222,304,1,330],"attack":[764,56,401,330,185,327,1,326],"hit":[1165,51,371,349,185,347,-1,326],"celebrate":[0,469,383,319,209,316,1,323],"down":[383,569,381,247,202,245,-1,330],"skill":[764,457,401,406,204,354,-1,330],"special":[1165,472,371,374,166,322,1,330]},"8":{"idle":[0,93,383,288,200,286,-1,338],"move":[383,100,381,265,218,263,1,338],"attack":[764,82,401,298,189,295,1,338],"hit":[1165,91,371,292,184,290,0,330],"celebrate":[0,468,383,303,200,301,0,323],"down":[383,573,381,215,201,213,-1,330],"skill":[764,449,401,390,198,337,0,338],"special":[1165,487,371,338,172,286,0,330]}};
const ids=[2,3,4,5,8],names=["idle","move","attack","hit","celebrate","down","skill","special"];
const base=typeof document!=='undefined'?new URL('assets/dew-motion/',document.currentScript.src):null;
function pose(e,t,defeated=false,trail=false){
 if(e.hp<=0)return 'down';
 if(defeated)return 'celebrate';
 if(e.hit>t)return 'hit';
 if(e.impact>t)return (e.i===8&&e.skill>0||e.i===5&&e.skill===1)?'special':'attack';
 if(trail&&e.i===4)return 'special';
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
