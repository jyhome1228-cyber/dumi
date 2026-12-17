// Coordinates match the 110-unit, bottom-aligned character frames.
const Wardrobe=(()=>{
 const cache=new Map();
 const metal=['#458c42','#703e20','#4e6276','#64bc9f','#0d5b38','#c49338'];
 const mid=['#79b447','#975c35','#8598af','#9ee5c6','#18855a','#f2d478'];
 const light=['#b9df62','#c68c55','#c2d6e6','#ddffec','#58b872','#fff7bc'];
 const cords=['#688c16','#924c19','#217877','#87283d','#135d35','#d9ad43'];
 const gems=['#9fcf32','#dd9c4e','#17e7e1','#ff6166','#43ee93','#9effdf'];
 const shade=['#447809','#80411b','#078a9a','#911737','#007550','#31be95'];
 const path=(d,c)=>'<path fill="'+c+'" d="'+d+'"/>';
 const group=(t,body)=>'<g transform="'+t+'">'+body+'</g>';
 const flip=s=>group('translate(110 0) scale(-1 1)',s);
 const both=s=>s+flip(s);
 const gold='#ecc65e',shine='#fff4a6';
 function jewel(i,x,y,w,h){
  return group('translate('+x+' '+y+') scale('+w/10+' '+h/16+')',
   path('M0 -16 10 0 0 16 -10 0Z',shade[i])+path('M0 -16 10 0 0 7 -10 0Z',gems[i])+path('M0 -16 0 7 -6 0Z','#ffffffa8')+path('M0 7 10 0 0 16Z','#082e443d'))
 }
 function crest(i){
  if(i===0)return both(path('M55 20Q15 19 4 49Q43 45 55 29Z','#388b46')+path('M55 20Q23 21 4 49Q37 39 55 20Z','#71bc55')).replace('#388b46','#7cb540').replace('#71bc55','#a5d452');
  if(i===1)return path('M46 28V15H64V28Z','#663621')+path('M48 18H62V28H48Z M50 20V26H60V20Z',gold).replace('<path','<path fill-rule="evenodd"');
  if(i===2)return path('M47 32V24Q49 20 51 24V32ZM53 32V21Q55 17 57 21V32ZM59 32V24Q61 20 63 24V32Z','#30455b');
  if(i===3)return both(path('M55 42 18 24 7 31Q32 29 55 42Z','#cdf8df'))+jewel(3,55,24,9,20).replaceAll('#ff6166','#95edc8').replaceAll('#911737','#60bf9c');
  const blades=both(path('M55 41Q48 30 32 30Q21 29 15 18Q20 22 32 21Q45 21 55 36Z',gold)+path('M15 18Q31 22 40 24L55 36Q45 28 32 27Q21 26 15 18Z',shine));
  if(i===4)return blades+path('M55 3 63 21 55 37 47 21Z',gold)+path('M55 3V37L47 21Z',shine);
  return blades+both(path('M42 25Q5 35 10 8Q-6 23 17 36Q8 39 1 33Q5 46 27 42L46 32Z',gold)+path('M42 25Q5 35 10 8Q-2 26 22 34L40 30Q10 42 1 33Q12 51 42 32Z',shine))+path('M55 6 69 24 55 40 41 24Z',gold)+jewel(5,55,23,8,12)
 }
 function helm(i,a,stage){
  const base=metal[i],m=mid[i],hi=light[i],rim=i>=4?gold:i===3?'#81cfb2':hi;
  const rear=a===4||a===3,side=a===2||a===5,slant=a===1||a===3;
  const y=stage===0?0:stage===1?-3:3;
  const top=stage>=2?15:0;
  let body='';
  if(rear){
   body=path('M6 57Q3 17 55 18Q105 17 104 57Q56 40 6 57Z',base)+path('M7 51Q14 17 55 18Q96 18 103 51Q55 33 7 51Z',m)+path('M6 56Q55 39 104 56L104 60Q55 44 6 60Z',rim);
   if(i===0)body=both(path('M55 22Q10 15 3 53Q35 49 55 31Z',m));
   if(i>=3)body+=jewel(i,55,35,6,10)
  }else if(side){
   body=path('M8 40Q25 12 63 24L80 38Q48 32 32 64L22 66Q29 37 8 40Z',base)+path('M8 38Q33 10 63 24L75 33Q37 25 26 56Q30 30 8 38Z',m)+path('M7 39Q41 12 74 32Q35 20 7 42Z',rim);
   if(i===0)body=path('M7 37Q31 9 75 36Q43 43 27 28Z',m);
   if(i>=3)body+=path('M28 60Q32 32 71 34Q39 38 33 61Z',rim);
   if(i===1)body+=jewel(1,29,55,3,4);
   if(i>=3)body+=group('translate(16 25) rotate(-28) scale(.57 .62) translate(-55 -26)',crest(i))
  }else{
   const shell=path('M3 48Q12 17 55 18Q98 17 107 48L103 71L91 76L92 52Q89 36 55 40Q21 36 18 52L19 76L7 71Z',base)
    +path('M4 45Q13 12 55 18Q96 12 106 45Q55 20 4 45Z',m)
    +path('M2 46Q54 13 108 46L106 51Q55 21 4 51Z',rim)
    +both(path('M13 43 22 40Q15 48 19 76L14 74Z',rim));
   body=(i===0?'':shell)+crest(i);
   if(i===1)body+=both(jewel(1,11,64,3,4));
   if(i===2)body+=both(path('M6 39Q0 39 3 51Q11 55 11 43Z',hi));
   if(slant){
    body=group('translate(-3 3) scale(.82 .98) skewY(4)',body);
    if(i>0)body+=path('M52 24Q79 29 87 58L69 72Q78 39 52 24Z',base)
   }
  }
  if(stage===0){
   const horns=side?[[43,12]]:slant?[[32,12],[66,17]]:[[37,12],[74,12]];
   for(const [x,y] of horns)body+=group('translate('+x+' '+y+')',path('M-8 17Q-3 -5 2 0Q8 6 8 17Q3 24 -8 17Z','currentColor'))
  }
  return group('translate(0 '+y+')',stage>=2?group('translate(10 '+top+') scale(.82 .69)',body):body)
 }
 function pendant(i){
  if(i===0)return path('M0 -9Q15 0 0 13Q-16 0 0 -9Z','#639307')+path('M-1 -8H1V-3L5 0 1 -1V3L4 6 1 5V10H-1V3L-5 5 -1 1Z','#c9e35a');
  if(i===1)return path('M-8 -3Q-9 6 0 10Q9 6 8 -3Z','#864519')+path('M-10 -1Q-9 -12 0 -10Q10 -12 10 -1Z','#d09140')+path('M-8 -5Q-4 -10 6 -8L-3 -5Z','#f3c870');
  let ornament='';
  if(i===4){const wing=path('M-5 4Q-31 10 -34 -12Q-22 -5 -4 -5Z','#154827')+path('M-6 2Q-22 6 -29 -3L-22 -1Q-30 -4 -32 -9Q-16 -3 -8 -4Z','#adf3ca');ornament=wing+group('scale(-1 1)',wing)}
  if(i===5)ornament=path('M0 12Q-25 2 -10 -14Q-15 -1 0 3Q15 -1 10 -14Q25 2 0 12Z',gold);
  return ornament+path('M0 -13 11 0 0 13 -11 0Z',i===2?'#28978d':gold)+jewel(i,0,0,7,9)
 }
 function necklace(i,a,stage){
  const side=a===2||a===5,rear=a===3||a===4,slant=a===1;
  const rope=side?'M16 76Q33 84 57 62':slant?'M8 71Q33 92 74 67':rear?'M14 76Q55 89 96 76':'M11 73Q55 91 99 73';
  const cord='<path d="'+rope+'" fill="none" stroke="'+cords[i]+'" stroke-width="4" stroke-linecap="round"/>';
  return group('translate(0 '+(stage>1?-4:0)+')',cord+(rear?'':group('translate('+(side?'20 88':slant?'34 91':'55 94')+') scale('+(side?'.53 .78':'.93 .94')+')',path('M-2 -15H2V-7H-2Z',gold)+pendant(i))))
 }
 function url(h,n,a,s,horn){
  const key=[h,n,a,s,horn].join('/');
  if(!cache.has(key)){
   let body=(n>=0?necklace(n,a,s):'')+(h>=0?helm(h,a,s):'');
   if(a===5)body=flip(body);
   const svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 110 110" color="'+horn+'">'+body+'</svg>';
   if(cache.size>250)cache.clear();
   cache.set(key,'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg))
  }
  return cache.get(key)
 }
 function layer(h,n,a,s,color){
  return url(h,n,a,s,({green:'#d3f9e5',blue:'#dcf8ff',yellow:'#fff2be',red:'#ffe1e3',purple:'#eddbff','hidden-pearl':'#fff3d6'})[color]||'#fff4d9')
 }
 function pair(override){
  return ['defense','attack'].map(slot=>(override?.slot===slot?override:DumiMarket.equipped(records,slot))?.tier??-1)
 }
 function portrait(o,stage,color,preview=false){
  const [h,n]=preview?pair(o):o.slot==='defense'?[o.tier,-1]:[-1,o.tier];
  return '<span class="fit-art"><img src="'+src(stage,0,false,color)+'" alt=""><img src="'+layer(h,n,0,stage,color)+'" alt=""></span>'
 }
 function dress(base,a,s,color,hidden=false){
  const [h,n]=pair();
  let el=base.worn;
  if(hidden||h<0&&n<0){if(el)el.style.setProperty('display','none','important');return}
  if(!el){el=base.worn=document.createElement('img');el.alt='';el.className='worn-layer';el.draggable=false;base.after(el)}
  el.style.removeProperty('display');
  if(base.id==="lobbySprite"&&el.style.width!==base.style.width)el.style.setProperty("width",base.style.width,"important");
  const link=layer(h,n,a,s,color);
  if(el.getAttribute('src')!==link)el.src=link;
  el.style.scale=base.style.scale;el.style.transform=base.style.transform
 }
 return {portrait,dress,worn(a,s,color){const [h,n]=pair();return h<0&&n<0?null:layer(h,n,a,s,color)}}
})();
