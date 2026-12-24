// Original user-supplied growth forest sprite poses; collision and combat remain unchanged.
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.DumiGrowthMotion=api;})(typeof window==='object'?window:globalThis,function(){
const frames={"2":{"idle":[0,46,383,348,203,346,-1,263],"move":[383,72,381,305,225,303,1,255],"attack":[764,48,401,341,159,339,1,263],"hit":[1165,65,371,301,185,299,-1,255],"celebrate":[0,452,383,330,203,328,0,263],"down":[383,563,381,240,198,237,0,274],"skill":[764,435,401,417,200,366,0,263],"special":[1165,452,371,387,170,336,0,263]},"3":{"idle":[0,104,383,278,203,276,-1,330],"move":[383,84,381,275,221,272,1,330],"attack":[764,77,401,300,189,298,1,330],"hit":[1165,70,371,315,185,313,-1,330],"celebrate":[0,460,383,337,206,335,0,330],"down":[383,602,381,202,201,200,-1,330],"skill":[764,462,401,386,196,335,0,330],"special":[1165,471,371,374,170,323,1,330]},"4":{"idle":[0,119,383,248,204,246,-1,315],"move":[383,115,381,245,221,243,1,315],"attack":[764,79,401,295,192,292,1,315],"hit":[1165,65,371,315,179,313,-1,315],"celebrate":[0,462,383,308,206,305,1,315],"down":[383,569,381,210,202,208,-1,315],"skill":[764,473,401,355,204,304,-1,315],"special":[1165,488,371,322,169,271,1,315]},"5":{"idle":[0,29,383,378,203,376,-1,323],"move":[383,66,381,315,222,313,1,323],"attack":[764,47,401,353,185,351,1,323],"hit":[1165,74,371,325,185,323,-1,323],"celebrate":[0,449,383,351,209,349,-1,323],"down":[383,575,381,230,202,228,-1,323],"skill":[764,446,401,418,204,372,0,323],"special":[1165,453,371,391,166,340,1,323]},"8":{"idle":[0,65,383,320,200,318,-1,330],"move":[383,62,381,306,218,303,1,330],"attack":[764,61,401,337,189,334,1,330],"hit":[1165,59,371,322,184,320,-1,330],"celebrate":[0,456,383,322,200,320,1,330],"down":[383,561,381,244,201,242,-1,330],"skill":[764,462,401,401,198,350,0,330],"special":[1165,461,371,378,172,327,0,330]}};
const ids=[2,3,4,5,8],names=["idle","move","attack","hit","celebrate","down","skill","special"];
const base=typeof document!=='undefined'?new URL('assets/growth-motion/',document.currentScript.src):null;
function pose(e,t,defeated=false){
 if(e.hp<=0)return 'down';
 if(defeated)return 'celebrate';
 if(e.hit>t)return 'hit';
 if(e.impact>t)return (e.i===8&&e.skill===0||e.i===5&&e.skill===2)?'special':'attack';
 if(e.lunge&&e.slam>0&&t>=e.slam)return 'special';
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
