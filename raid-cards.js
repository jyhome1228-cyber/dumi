(function(){
 document.addEventListener("error",e=>{const img=e.target;if(img instanceof HTMLImageElement&&img.classList.contains("raid-illustration")){img.src=img.dataset.fallback||"v2/grove/8.webp";img.classList.remove("raid-illustration")}},true);
 const grades=[{id:"R",name:"RARE",weight:46},{id:"SR",name:"SUPER RARE",weight:30},{id:"SSR",name:"EPIC",weight:17},{id:"UR",name:"LEGEND",weight:7}];
 const ids=Array.from({length:41},(_,i)=>String(i)),rank=id=>+id<=5?"R":+id<=20?"SR":+id<=30?"SSR":"UR";
 const fmt=n=>Number(n||0).toLocaleString("ko-KR"),esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
 let dlg=null,tab="collection",selected="",notice="",busy=false;
 const rec=()=>typeof records!=="undefined"?records:null,store=()=>typeof gameStorage!=="undefined"?gameStorage:localStorage;
 const guardianAPI=()=>typeof DumiGuardians!=="undefined"?DumiGuardians:window.DumiGuardians;
 const list=()=>{const r=rec(),api=guardianAPI();return r&&api?ids.map(id=>api.info(r,id)).filter(Boolean).map(g=>({...g,rarity:rank(g.id)})):[]};
 const qty=(r,id)=>Math.max(0,Math.floor(Number(r.raidCards?.[id]||0)));
 const total=r=>Object.values(r.raidCards||{}).reduce((a,b)=>a+Math.max(0,Number(b)||0),0);
 let savedScroll=0;
 const shell=()=>dlg.querySelector('.raid-cards-shell');
 const serial=id=>String(id).padStart(2,'0');
 function card(g,compact){
  const {region}=GuardianFolio.profiles[g.id],n=qty(rec(),g.id);
  const src='/assets/raid-art/'+g.id+'.webp';
  return `<button type="button" class="raid-card ${g.rarity.toLowerCase()} ${n?'owned':'unowned'} ${compact?'compact':'portrait'}" data-card="${g.id}" aria-label="${esc(g.name)} ${compact?'카드 상세':'일러스트 확대'}">
   <span class="raid-card-frame">
    <span class="raid-card-top"><i>${g.rarity}</i><b>${esc(g.name)}</b><em>✦</em></span>
    <span class="raid-card-art"><img class="raid-illustration" data-fallback="${esc(g.art)}" src="${src}" alt="${esc(g.name)}" loading="${compact?'lazy':'eager'}" decoding="async"></span>
    <span class="raid-card-type">${esc(region)}</span>
    <span class="raid-card-stats">${['ATK','DEF','HP'].map((key,i)=>'<span><small>'+key+'</small><b>'+fmt(g.power*[12,10,24][i])+'</b></span>').join('')}</span>
    <span class="raid-card-bottom"><small>No. ${serial(g.id)}</small><b>${n?'보유 '+fmt(n)+'장':'미수집'}</b></span>
   </span></button>`
 }
 function detail(g){
  return `<div class="rc-bar"><button class="raid-back" data-back>← 카드 목록</button><span></span><button data-step="-1" aria-label="이전 카드">‹</button><b>${+g.id+1} / 41</b><button data-step="1" aria-label="다음 카드">›</button></div>
  <div class="raid-card-detail"><div class="rc-piece">${card(g,false)}<small>카드를 누르면 일러스트를 크게 볼 수 있어요</small></div>
  <div>${GuardianFolio.panel(g.id)}
  <div class="gf-record">강화 재료 <b>${esc(g.material)}</b>　 보유 ${fmt(qty(rec(),g.id))}장　 격파 ${fmt(g.wins)}회</div>
  <small class="gf-disclaimer">카드 능력치는 수집용이며 전투에 적용되지 않습니다.</small></div></div>`
 }
 function zoom(c){
  const box=document.createElement('dialog'),im=c.querySelector('img').cloneNode();
  box.className='rc-viewer';box.setAttribute('aria-label',im.alt+' 일러스트');
  box.innerHTML='<button type="button" aria-label="닫기">×</button>';box.append(im);
  dlg.append(box);box.onclick=e=>{e.stopPropagation();box.close()};box.onclose=()=>box.remove();box.showModal();
 }
 function ensure(){if(dlg?.isConnected)return dlg;dlg=document.createElement("dialog");dlg.id="raidCardsDialog";dlg.className="raid-cards-dialog";dlg.innerHTML='<div class="raid-cards-shell"><header class="raid-cards-head"><div><small>DUMI FOREST · COLLECTION</small><h2>레이드 카드</h2><p>수호자 41종의 서식지와 전투 기록</p></div><div class="raid-cards-wallet"><small>보유 BP</small><b id="raidCardBP">0</b><button type="button" class="raid-card-close" aria-label="닫기">×</button></div></header><nav class="raid-card-tabs"><button data-tab="collection">카드 도감</button><button data-tab="draw">카드 뽑기</button></nav><div class="raid-card-summary"><span>수집 카드 <b id="raidCardOwned">0</b> / <b id="raidCardTotal">41</b></span><span>총 보유 <b id="raidCardCopies">0</b>장</span><span>수집률 <b id="raidCardRate">0%</b></span></div><div class="raid-card-content" id="raidCardContent"></div><p class="raid-card-notice" id="raidCardNotice" role="status"></p></div>';
 document.body.append(dlg);dlg.querySelector(".raid-card-close").onclick=()=>dlg.close();dlg.addEventListener("click",e=>{if(e.target===dlg)dlg.close();const c=e.target.closest("[data-card]");if(c){
   if(c.closest('.raid-card-detail')){zoom(c);return}
   savedScroll=shell().scrollTop;selected=c.dataset.card;tab="collection";render()
  }
  const step=e.target.closest('[data-step]');
  if(step){selected=String((+selected+Number(step.dataset.step)+ids.length)%ids.length);render()}const a=e.target.closest("[data-draw]");if(a)draw(+a.dataset.draw);if(e.target.closest("[data-back]")){const id=selected;selected="";render();shell().scrollTop=savedScroll;dlg.querySelector('[data-card="'+id+'"]')?.focus({preventScroll:true})}});
 dlg.querySelectorAll("[data-tab]").forEach(b=>b.onclick=()=>{tab=b.dataset.tab;selected="";render()});dlg.addEventListener("close",()=>{dlg.remove();dlg=null});return dlg}
 function render(){const r=rec();if(!r)return;const d=ensure(),items=list(),owned=items.filter(g=>qty(r,g.id)>0).length;d.querySelector("#raidCardBP").textContent=fmt(r.bp);d.querySelector("#raidCardOwned").textContent=owned;d.querySelector("#raidCardTotal").textContent=items.length;d.querySelector("#raidCardCopies").textContent=fmt(total(r));d.querySelector("#raidCardRate").textContent=(items.length?Math.floor(owned/items.length*100):0)+"%";d.querySelectorAll("[data-tab]").forEach(b=>b.classList.toggle("active",b.dataset.tab===tab));const c=d.querySelector("#raidCardContent");
 if(tab==="draw"){c.innerHTML='<section class="raid-draw-hero"><div><small>GUARDIAN CARD PACK</small><h3>숲의 수호자 카드팩</h3><p>태초의 숲부터 미지의 영역까지, 수호자 카드를 무작위로 획득합니다.</p><div class="raid-odds">'+grades.map(x=>'<span class="'+x.id.toLowerCase()+'">'+x.name+' <b>'+x.weight+'%</b></span>').join("")+'</div></div><div class="raid-pack-art"><span>✦</span><b>DUMI<br>FOREST</b><small>RAID CARD PACK</small></div></section><section class="raid-draw-actions"><button data-draw="1"><b>1장 뽑기</b><span>1,000 BP</span></button><button data-draw="5"><b>5장 연속 뽑기</b><span>5,000 BP</span></button></section><p class="raid-draw-foot">중복 카드도 보유 수량에 누적됩니다. 카드는 현재 수집용이며 전투 능력치에는 영향을 주지 않습니다.</p>'}
 else if(selected&&items.some(g=>g.id===selected))c.innerHTML=detail(items.find(g=>g.id===selected));
 else{c.innerHTML=grades.map(x=>{const group=items.filter(g=>g.rarity===x.id);return group.length?'<section class="raid-card-group"><header><b>'+x.name+'</b><span>'+group.filter(g=>qty(r,g.id)>0).length+' / '+group.length+'</span></header><div class="raid-card-grid">'+group.map(g=>card(g,true)).join("")+'</div></section>':""}).join("")}
 shell().scrollTop=0;d.querySelector("#raidCardNotice").textContent=notice;notice=""}
 function draw(n){const r=rec();if(!r||busy)return;const cost=1000*n;if(Number(r.bp||0)<cost){notice="BP가 부족해요. 모험을 통해 BP를 모아주세요.";render();return}const items=list();if(!items.length){notice="카드 데이터를 불러오지 못했어요.";render();return}busy=true;const next=JSON.parse(JSON.stringify(r));next.raidCards??={};next.bp-=cost;const pulled=[];for(let i=0;i<n;i++){const roll=Math.random()*100;let sum=0,grade=grades.find(x=>(sum+=x.weight,roll<sum))?.id||"R";let pool=items.filter(g=>g.rarity===grade);if(!pool.length)pool=items;const g=pool[Math.floor(Math.random()*pool.length)];next.raidCards[g.id]=qty(next,g.id)+1;pulled.push(g)}if(window.DumiRecords.save(store(),next)){Object.assign(r,next);const bp=document.getElementById("bpCount");if(bp)bp.textContent=fmt(next.bp);notice=n+"장 획득! "+pulled.map(g=>g.name).join(" · ");savedScroll=0;selected=pulled[pulled.length-1].id;tab="collection"}else notice="저장에 실패했어요. 다시 시도해 주세요.";busy=false;render()}
 function open(){if(!rec()||!guardianAPI()||!window.DumiRecords){notice="게임 기록을 불러오는 중이에요.";return}selected="";tab="collection";render();if(!ensure().open)dlg.showModal()}
 window.DumiRaidCards={open,render};
})();