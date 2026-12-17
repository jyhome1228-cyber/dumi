/* Stable presentation helpers; world physics and gameplay values remain independent. */
(function(root){
 const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
 function frameDelta(now,last){const d=now-last;return !Number.isFinite(d)||d<0||d>250?0:Math.min(.05,d/1000)}
 function followCamera(cam,x,dt,world,arena=false){
   if(!Number.isFinite(cam)||!Number.isFinite(x))return 0;
   const max=Math.max(0,world-1),screen=x-cam;
   // Keep idle actors still on screen. Only follow after crossing the soft dead zone.
   let desired=arena?4.3:screen>.58?x-.58:screen<.36?x-.36:cam;
   desired=clamp(desired,0,max);
   let next=cam+(desired-cam)*(1-Math.exp(-Math.max(0,dt)*(arena?10:7.5)));
   if(Math.abs(next-desired)<.0005)next=desired;
   // Large forced displacements must remain visible, without moving world coordinates.
   return clamp(clamp(next,x-.94,x-.06),0,max);
 }
 function launchDuration(fresh,reduced=false){return fresh?(reduced?160:420):140}
 function speedFromRest(current,target,dt){return current+(target-current)*(1-Math.exp(-8*Math.max(0,dt)))}
 function protectedMode(mode){return mode==='defeat'||mode==='encounter-clear'||mode==='raid-clear'}
 function keyCode(e){return e.code||e.key}
 const gameKey=e=>['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Space','KeyA','KeyD','KeyW','KeyS','KeyR','KeyH','KeyY','KeyE','KeyF','KeyQ','KeyT','KeyU'].includes(e.code)||/^(?:Arrow(?:Left|Right|Up|Down)|[adwsrhyefqtuADWSRHYEFQTU ])$/.test(e.key||'');
 const api={frameDelta,followCamera,launchDuration,speedFromRest,protectedMode,keyCode,gameKey};
 if(typeof module!=='undefined')module.exports=api;else root.DumiMotion=api;
})(typeof window!=='undefined'?window:globalThis);
