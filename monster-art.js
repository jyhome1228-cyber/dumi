// Shared Canvas art. Rows are optically aligned to the painted silhouettes.
window.MonsterArt=(()=>{
 const root=new URL('.',document.currentScript.src)
 const sheets=[8,0].map(n=>{const image=new Image();image.src=new URL('assets/skill-'+n+'.webp',root);return image})
 const stages=[0,1,2,3,4,5,6,7,8,9,10,11,12,13,10,14,4,0,9,10,15,2,2,7,6,7,2,2,14,3,12]
 const accents={0:1,1:0,2:1,3:1,4:3,5:10,6:13,7:2,8:4,9:10,10:5,11:5,12:3,13:6,14:13,15:5,16:8,17:13,18:6,19:9,20:10,21:13,22:9,23:2,24:2,25:2,26:1,27:13,28:8,29:4,30:0}
 function theme(stage,i,kind){
  if(kind==='lightning')return 15
  if(kind==='root')return 0
  if(kind==='honey'||kind==='pollen')return 1
  if(kind==='feather')return 4
  if(stage===29&&kind==='wave')return 4
  if(stage===7&&kind==='wave')return 2
  return (i===3||i===5?accents[stage]:stages[stage])??0
 }
 function stamp(ctx,row,id,x,y,w,h,angle,alpha){
  const img=sheets[row]
  if(!img.naturalWidth||!Number.isFinite(x+y+w+h+angle+alpha)||w<=0||h<=0)return false
  const col=id%4,line=id>>2
  const sx=(row?[96,269,451,628]:[96,273,448,628])[col]
  const sy=(row?[97,270,440,612]:[89,266,439,617])[line]
  const sh=row?168:142
  ctx.save();ctx.translate(x,y);ctx.rotate(angle);ctx.globalAlpha*=Math.min(1,Math.max(0,alpha))
  ctx.drawImage(img,sx-84,sy-sh/2,168,sh,-w/2,-h/2,w,h);ctx.restore()
  return true
 }
 function shot(ctx,id,x,y,angle,w,alpha=1){
  // Offset the painted head onto the collision center.
  return stamp(ctx,0,id,x-w*.16*Math.cos(angle),y-w*.16*Math.sin(angle),w,w*.84,angle,alpha)
 }
 function rise(ctx,id,x,y,w,h,age,left,still){
  const k=still?1:Math.min(1,age*13),fade=still?1:Math.min(1,left*13)
  const height=h*(1-(1-k)**3)*(still?1:1+.055*Math.sin(age*21))
  return stamp(ctx,1,id,x,y-height*.47,w,height,0,.96*fade)
 }
 function gather(ctx,id,x,y,size,charge,clock,large){
  const r=size*(.64-.24*charge),n=large?3:1
  for(let j=0;j<n;j++){
   const a=clock*3+j*2*Math.PI/n
   shot(ctx,id,x+Math.cos(a)*r,y+Math.sin(a)*r*.48,a+2.2,Math.min(64,size*.39)*(.68+.32*charge),.48+.48*charge)
  }
 }
 return {theme,shot,rise,gather}
})()
