// Golden Forest. Per-pose foot anchors preserve the battle position.
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.DumiGoldMotion=api;})(typeof window==='object'?window:globalThis,function(){
const frames={"2":{"hit":[1370,26,368,359,184,358,-1,352],"idle":[60,41,352,348,176,347,-1,352],"move":[487,43,369,345,185,344,-1,352],"attack":[907,48,403,332,202,331,-1,352],"celebrate":[35,468,377,355,189,354,-1,352],"special":[1348,468,406,363,203,362,-1,352],"skill":[920,476,376,347,188,346,-1,352],"down":[468,566,383,241,192,240,-1,352]},"3":{"move":[489,48,382,336,191,335,-1,381],"idle":[43,52,381,329,191,328,-1,381],"hit":[1380,61,372,328,186,327,-1,381],"attack":[901,64,419,316,210,315,-1,381],"special":[1371,459,378,363,189,362,-1,381],"celebrate":[56,471,367,348,184,347,-1,381],"skill":[924,500,384,320,192,319,-1,381],"down":[456,531,409,275,205,274,-1,381]},"4":{"hit":[1391,17,362,365,181,364,-1,394],"move":[462,24,406,364,203,363,-1,394],"idle":[26,28,394,348,197,347,-1,394],"attack":[886,62,420,326,210,325,-1,394],"celebrate":[57,455,342,367,171,366,-1,394],"special":[1340,456,408,351,204,350,-1,394],"skill":[911,500,394,320,197,319,-1,394],"down":[432,546,431,263,216,262,-1,394]},"5":{"idle":[32,28,379,368,190,367,-1,379],"move":[465,40,401,353,201,352,-1,379],"hit":[1358,42,382,334,191,333,-1,379],"attack":[894,66,418,315,209,314,-1,379],"special":[1348,460,409,382,205,381,-1,379],"celebrate":[29,464,387,381,194,380,-1,379],"skill":[911,546,389,261,195,260,-1,379],"down":[462,607,404,198,202,197,-1,379]},"8":{"hit":[1366,62,358,318,179,317,-1,374],"move":[480,63,388,320,194,319,-1,374],"idle":[41,68,374,308,187,307,-1,374],"attack":[905,83,408,272,204,271,-1,374],"special":[1353,461,405,330,203,329,-1,374],"celebrate":[73,470,326,366,163,365,-1,374],"skill":[915,523,387,296,194,295,-1,374],"down":[456,580,418,237,209,236,-1,374]}};
const ids=[2,3,4,5,8],names=["idle","move","attack","hit","celebrate","down","skill","special"];
const base=typeof document!=='undefined'?new URL('assets/gold-motion/',document.currentScript.src):null;
function pose(e,t,defeated=false,shot=false){
 if(e.hp<=0)return 'down';
 if(defeated)return 'celebrate';
 if(e.hit>t)return 'hit';
 if(shot)return 'special';
 if(e.impact>t)return e.i>=5&&e.skill===2?'special':'attack';
 if(e.slam && t>=e.slam && e.skill===2)return 'special';
 if(e.rush>t&&!(e.wind>t))return e.i===4&&e.lift>12?'special':'attack';
 if(Number.isFinite(e.contactFX)&&t>=e.contactFX&&t-e.contactFX<.20)return 'attack';
 if(e.slam>t||e.wind>t||e.cast>t||e.guard>t)return 'skill';
 if(e.i===4&&e.lift>18)return 'special';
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
