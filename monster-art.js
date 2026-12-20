// Shared Canvas art. Rows are optically aligned to the painted silhouettes.
window.MonsterArt=(()=>{
 const root=new URL('.',document.currentScript.src)
 const sheets=[8,0].map(n=>{const image=new Image();image.src=new URL('assets/skill-'+n+'.webp?v=facet32',root);return image})
 const stages=[0,1,2,3,4,5,6,7,8,9,10,11,12,13,10,14,4,0,9,10,15,2,2,7,6,7,2,2,14,3,12]
 const accents={0:1,1:0,2:1,3:1,4:3,5:10,6:13,7:2,8:4,9:10,10:5,11:5,12:3,13:6,14:13,15:5,16:8,17:13,18:6,19:9,20:10,21:13,22:9,23:2,24:2,25:2,26:1,27:13,28:8,29:4,30:0}
 function theme(stage,i,kind){
  if(stage>=31&&stage<=35)return [3,8,9,12,4][stage-31]
  if(stage===6)return i===5?13:6
  if(stage===16)return i===5?8:4
  if(stage===17)return 0
  if(stage===18)return i===5?6:9
  if(stage===30)return i===8?13:9
  if(kind==='clock')return 12
  if(kind==='sand')return 9
  if(kind==='star')return 10
  if(kind==='spore'||kind==='slime')return 11
  if(kind==='lightning')return 15
  if(kind==='root')return 0
  if(kind==='honey'||kind==='pollen')return 1
  if(kind==='feather')return 4
  if(stage===29)return i===2||kind==='drop'?3:4
  if(stage===7&&kind==='wave')return 2
  return (i===3||i===5?accents[stage]:stages[stage])??0
 }
 function stamp(ctx,row,id,x,y,w,h,angle,alpha){
  const img=sheets[row]
  if(!img.naturalWidth||!Number.isFinite(x+y+w+h+angle+alpha)||w<=0||h<=0)return false
  const col=id%4,line=id>>2
  const sx=90+180*col
  const sy=row?90+180*line:[96,266,444,625][line]
  const sh=row?178:142
  ctx.save();ctx.translate(x,y);ctx.rotate(angle);ctx.globalAlpha*=Math.min(1,Math.max(0,alpha))
  ctx.drawImage(img,sx-89,sy-sh/2,178,sh,-w/2,-h/2,w,h);ctx.restore()
  return true
 }
 function shot(ctx,id,x,y,angle,w,alpha=1){
  // Offset the painted head onto the collision center.
  return stamp(ctx,0,id,x-w*.23*Math.cos(angle),y-w*.23*Math.sin(angle),w,w*.84,angle,alpha)
 }
 function rise(ctx,id,x,y,w,h,age,left,still){
  const k=still?1:Math.min(1,age*13),fade=still?1:Math.min(1,left*13)
  const height=h*(.72+.28*(1-(1-k)**3))*(still?1:1+.055*Math.sin(age*21))
  return stamp(ctx,1,id,x,y-height*.47,Math.min(w,h*1.35)*(.78+.22*k),height,0,.96*fade)
 }
 function gather(ctx,id,x,y,size,charge,clock,large){
  const r=size*(.64-.24*charge),n=large?3:1
  for(let j=0;j<n;j++){
   const a=clock*3+j*2*Math.PI/n
   shot(ctx,id,x+Math.cos(a)*r,y+Math.sin(a)*r*.48,a+2.2,Math.min(64,size*.39)*(.68+.32*charge),.48+.48*charge)
  }
 }
 return {theme,shot,rise,gather,sheets,ready:()=>sheets.every(s=>s.naturalWidth>0)}
})()
