/* Painted icon atlases: one entry per basic form/skill and guardian signature. */
const DumiSkillIcons=(()=>{
 const root=typeof document!=='undefined'&&document.currentScript?new URL('.',document.currentScript.src).href:'';
 const basic=root+'assets/ui/skill-icons-basic.webp?v=storybook2',boss=root+'assets/ui/skill-icons-ultimate.webp?v=storybook2';
 const legacy=['abyss','machine','giant','liquid'];
 function tile(form,slot,id){
  const n=id==null?-1:/^\d+$/.test(String(id))?Number(id):legacy.includes(String(id))?36+legacy.indexOf(String(id)):-1;
  if(slot===1&&/^\d+$/.test(String(id))&&n>=36&&n<=40)return {url:root+"v2/teator"+n+"/8.webp?v=teatorSharp1",cols:1,rows:1,x:0,y:0};
  if(slot===1&&id!=null&&((n>=0&&n<36)||legacy.includes(String(id)))){
   return {url:boss,cols:8,rows:5,x:n%8,y:Math.floor(n/8)};
  }
  return {url:basic,cols:4,rows:4,x:Math.min(3,Math.max(0,slot|0)),y:Math.min(3,Math.max(0,form|0))};
 }
 function css(form,slot,id){
  const q=tile(form,slot,id);
  if(q.cols===1&&q.rows===1)return 'background-image:url("'+q.url+'");background-size:contain;background-position:center;background-repeat:no-repeat;';
  return 'background-image:url("'+q.url+'");background-size:'+(q.cols*100)+'% '+(q.rows*100)+'%;background-position:'+(q.x*100/(q.cols-1))+'% '+(q.y*100/(q.rows-1))+'%;background-repeat:no-repeat;';
 }
 function apply(el,form,slot,id){el.style.cssText+=css(form,slot,id)}
 function markup(id){return '<i class="signature-icon" aria-hidden="true" style=\''+css(0,1,id)+'\'></i>'}
 return {tile,css,apply,markup}
})();
if(typeof module!=='undefined')module.exports=DumiSkillIcons;
