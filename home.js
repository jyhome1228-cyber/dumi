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

/* Public website menu, collection search and guide navigation */
const menu = document.querySelector(".menu-toggle");
const links = document.querySelector("#site-menu");
function setMenu(open){
 if(!menu||!links)return;
 menu.setAttribute("aria-expanded",String(open)); menu.setAttribute("aria-label",open?"메뉴 닫기":"메뉴 열기"); links.classList.toggle("open",open);
}
menu?.addEventListener("click",()=>setMenu(menu.getAttribute("aria-expanded")!=="true"));
links?.addEventListener("click",e=>{if(e.target.closest("a"))setMenu(false)});
document.addEventListener("keydown",e=>{if(e.key==="Escape"&&menu?.getAttribute("aria-expanded")==="true"){setMenu(false);menu.focus()}});
const search = document.querySelector("#boss-search");
search?.addEventListener("input",()=>{
 const query=search.value.trim().toLocaleLowerCase("ko");let count=0;
 document.querySelectorAll(".catalog-group").forEach(group=>{
  let visible=0;group.querySelectorAll(".boss-card").forEach(card=>{
   const match=card.textContent.toLocaleLowerCase("ko").includes(query);card.hidden=!match;if(match){visible++;count++}
  });group.hidden=visible===0;
 });
 document.querySelector("#boss-count").textContent=count?count+"명의 수호자":"검색 결과가 없습니다.";
});
const guideLinks=[...document.querySelectorAll(".guide-side a")];
function activeGuide(){
 let active=guideLinks[0];for(const link of guideLinks){if(document.querySelector(link.hash)?.getBoundingClientRect().top<=150)active=link}
 guideLinks.forEach(link=>{link.classList.toggle("active",link===active);if(link===active)link.setAttribute("aria-current","location");else link.removeAttribute("aria-current")});
}
if(guideLinks.length){activeGuide();window.addEventListener("scroll",activeGuide,{passive:true})}

/* Close the mobile menu when tapping outside it or switching to desktop. */
document.addEventListener("pointerdown",event=>{
 if(menu?.getAttribute("aria-expanded")==="true"&&!event.target.closest(".site-header"))setMenu(false);
});
window.matchMedia("(min-width:761px)").addEventListener("change",event=>{if(event.matches)setMenu(false)});
