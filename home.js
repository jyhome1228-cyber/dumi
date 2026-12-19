/* Open the independent game in a dedicated desktop window; preserve normal links on mobile or when popups are blocked. */
document.addEventListener('click',event=>{
 const link=event.target.closest?.('a.play[href="/game/"]');
 if(!link||event.defaultPrevented||event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
 if(window.matchMedia('(pointer: coarse), (max-width: 760px)').matches)return;
 const sw=screen.availWidth||window.innerWidth,sh=screen.availHeight||window.innerHeight;
 const width=Math.min(1600,Math.max(640,sw-48),sw),height=Math.min(1000,Math.max(480,sh-80),sh);
 const left=(screen.availLeft||0)+Math.max(0,Math.round((sw-width)/2)),top=(screen.availTop||0)+Math.max(0,Math.round((sh-height)/2));
 try{
  const game=window.open(link.href,'_blank','popup=yes,resizable=yes,scrollbars=yes,width='+width+',height='+height+',left='+left+',top='+top);
  if(game){event.preventDefault();game.opener=null;game.focus();}
 }catch(_){/* The native new-tab link remains the fallback when opening fails. */}
});
