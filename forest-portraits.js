// Forest portraits share one 3 by 2 transparent atlas. Keep the original banner on load failure.
(()=>{
 const cache=new Map();
 let sheet;
 function portrait(img,n,small){
  const key=n+'-'+small;
  if(cache.has(key))return cache.get(key);
  if(!sheet){
   const atlas=new Image();
   atlas.src='assets/forest-banners/spirits-v1.webp';
   sheet=atlas.decode().then(()=>atlas)
  }
  const work=sheet.then(atlas=>{
   const c=document.createElement('canvas');
   c.width=small?360:1260;c.height=small?270:600;
   const g=c.getContext('2d'),w=c.width,h=c.height;
   g.imageSmoothingQuality='high';
   // The old mascot occupies the right side of the source panorama.
   const sw=img.naturalWidth*.61,sh=Math.min(img.naturalHeight,sw*h/w);
   g.drawImage(img,0,(img.naturalHeight-sh)/2,sw,sh,0,0,w,h);
   const size=h*(small?.98:.90),cx=w*(small?.59:.765),base=h*.91;
   g.save();g.translate(cx,base-size*.06);g.scale(size*.37,size*.064);
   const shadow=g.createRadialGradient(0,0,0,0,0,1);
   shadow.addColorStop(0,'rgba(8,17,18,.68)');shadow.addColorStop(1,'rgba(8,17,18,0)');
   g.fillStyle=shadow;g.fillRect(-1,-1,2,2);g.restore();
   const tw=atlas.naturalWidth/3,th=atlas.naturalHeight/2;
   g.drawImage(atlas,n%3*tw,Math.floor(n/3)*th,tw,th,cx-size/2,base-size*.91,size,size);
   return new Promise((resolve,reject)=>c.toBlob(b=>b?resolve(URL.createObjectURL(b)):reject(),'image/webp',.94))
  });
  cache.set(key,work);return work
 }
 document.addEventListener('load',e=>{
  const img=e.target;
  if(!(img instanceof HTMLImageElement))return;
  const src=img.src,m=src.match(/\/forest-banners\/stage-([0-5])\.webp(?:\?|$)/);
  if(!m)return;
  portrait(img,+m[1],!!img.closest('[data-map]')).then(url=>{
   if(img.isConnected&&img.src===src)img.src=url
  }).catch(()=>{})
 },true)
})();