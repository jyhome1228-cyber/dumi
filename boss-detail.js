(()=>{
 const {profiles,panel,no,rank}=GuardianFolio;
 const dialog=document.createElement('dialog');
 dialog.className='boss-detail-dialog';dialog.setAttribute('aria-labelledby','gf-name');
 document.body.append(dialog);
 const cards=[...document.querySelectorAll('.boss-card[data-boss]')];
 let active,i;
 function show(index){
  i=(index+profiles.length)%profiles.length;
  const p=profiles[i];
  dialog.innerHTML=`<button class="gf-close" aria-label="닫기" autofocus>×</button>
  <div class="gf-shell"><div class="gf-left">
   <div class="gf-frame"><div class="gf-paint"><img src="/assets/raid-art/${i}.webp" alt="${p.name} 원화"></div>
   <div class="gf-plate"><small>${rank(i)}　✦　${no(i)}</small><strong>${p.name}</strong></div></div>
   <div class="gf-turn"><button data-turn="-1" aria-label="이전 수호자">‹</button><span>${no(i+1)}　/　41</span><button data-turn="1" aria-label="다음 수호자">›</button></div>
  </div>${panel(i)}</div>`;
  const img=dialog.querySelector('.gf-paint img');
  img.onerror=()=>{img.onerror=null;const fallback=cards.find(c=>+c.dataset.boss===i+1)?.querySelector('img');if(fallback)img.src=fallback.src};
  if(!dialog.open)dialog.showModal();
  dialog.scrollTop=0;
 }
 dialog.onclick=e=>{
  if(e.target===dialog||e.target.closest('.gf-close'))dialog.close();
  const b=e.target.closest('[data-turn]');
  if(b){const dir=b.dataset.turn;show(i+Number(dir));dialog.querySelector('[data-turn="'+dir+'"]').focus({preventScroll:true})}
 };
 dialog.onkeydown=e=>{if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();show(i+(e.key==='ArrowLeft'?-1:1));dialog.querySelector('.gf-close').focus({preventScroll:true})}};
 dialog.onclose=()=>active?.focus({preventScroll:true});
 for(const card of cards){
  const n=Number(card.dataset.boss)-1;if(!profiles[n])continue;
  card.setAttribute('role','button');card.tabIndex=0;card.setAttribute('aria-haspopup','dialog');
  card.onclick=()=>{active=card;show(n)};
  card.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();card.click()}};
 }
})();
