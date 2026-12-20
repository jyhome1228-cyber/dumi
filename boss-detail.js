(()=> {
 const entries={
  "1": {
    "index": 0,
    "name": "듀포레온",
    "region": "초보자의 숲 · 대지",
    "element": "대지 · 생명",
    "attacks": "세 갈래 내려찍기 · 주변 내려찍기 · 새싹 부르기",
    "ultimate": "세 갈래 내려찍기",
    "story": "태초의 숲 가장자리에서 오랜 세월을 견뎌 온 거대한 나무 수호자. 등 위에 자란 꽃나무는 숲의 계절과 기억을 품고 있다. 오래된 뿌리가 대지를 깨우면 숲의 생명력이 다시 흐르기 시작한다.",
    "lore": "잎사귀가 모두 떨어지는 계절에도 듀포레온의 등 위에서는 작은 꽃이 피어난다. 숲의 첫 숨결을 기억하는 존재이자, 새로운 모험가를 가장 먼저 맞이하는 수호자다."
  },
  "2": {
    "index": 1,
    "name": "듀실바론",
    "region": "성장의 숲 · 대지",
    "element": "대지 · 성장",
    "attacks": "뿌리 솟기 · 숲의 질주 · 생명의 숨결",
    "ultimate": "뿌리 솟기",
    "story": "성장의 숲을 지키는 사슴 형상의 수호자. 가지마다 맺힌 꽃과 열매는 숲의 생명력을 상징한다. 듀실바론은 위협이 다가오면 땅속 깊은 뿌리를 일으켜 침입자를 막아낸다.",
    "lore": "듀실바론의 발굽이 닿은 자리에는 새싹이 돋아난다. 하지만 숲의 균형을 해치는 자에게는 거대한 뿌리의 심판을 내린다."
  },
  "3": {
    "index": 2,
    "name": "듀미르엘",
    "region": "이슬의 숲 · 물",
    "element": "물 · 치유",
    "attacks": "너울 파도 · 물기둥 · 소용돌이",
    "ultimate": "너울 파도",
    "story": "이슬의 숲과 맑은 샘을 돌보는 물의 수호자. 연꽃과 푸른 꽃잎 사이로 흐르는 물결은 상처를 씻고, 꼬리에 맺힌 파도는 숲의 물길을 지켜낸다.",
    "lore": "샘물이 마르지 않는 한 듀미르엘은 잠들지 않는다. 물방울 하나에도 숲의 기억을 담아, 메마른 땅에 생명을 돌려준다."
  },
  "4": {
    "index": 3,
    "name": "듀아우렐",
    "region": "황금빛 숲 · 바람",
    "element": "바람 · 황금",
    "attacks": "황금 불꽃 · 낙엽 소용돌이 · 삼중 돌진",
    "ultimate": "삼중 돌진",
    "story": "황금빛 숲의 계절을 이끄는 여우 수호자. 은행잎처럼 펼쳐진 꼬리는 가을의 기운을 모으고, 황금빛 잎이 흩날릴 때 숲 전체에 따뜻한 빛이 번진다.",
    "lore": "듀아우렐이 꼬리를 크게 휘두르면 오래된 잎들이 황금빛 궤적을 그리며 춤춘다. 그 빛은 숲의 계절이 바뀌는 신호다."
  },
  "5": {
    "index": 4,
    "name": "듀아리아",
    "region": "노을의 숲 · 불꽃",
    "element": "불꽃 · 재생",
    "attacks": "화염 깃털비 · 불꽃 폭풍 · 공중 급강하",
    "ultimate": "화염 깃털비",
    "story": "노을의 숲에서 불꽃의 순환을 지키는 불사조. 타오르는 깃털은 파괴가 아닌 재생의 약속이며, 마지막 불씨가 꺼지기 전에 스스로를 다시 일으켜 세운다.",
    "lore": "해가 지고 숲이 어둠에 잠길 때 듀아리아의 깃털 끝에서 첫 불꽃이 피어난다. 그 불꽃은 길을 밝히고, 쓰러진 생명에 다시 숨을 불어넣는다."
  },
  "6": {
    "index": 5,
    "name": "듀루나리스",
    "region": "달빛의 숲 · 달",
    "element": "달빛 · 별",
    "attacks": "달빛 기둥 · 별똥별 · 월식 폭발",
    "ultimate": "월식 폭발",
    "story": "달빛의 숲 가장 깊은 밤을 지키는 월광의 수호자. 뿔 사이에 떠오른 달은 길 잃은 생명을 인도하고, 보랏빛 갈기는 밤의 별빛을 모아 고요한 장막을 펼친다.",
    "lore": "듀루나리스가 눈을 뜨면 숲 위의 별자리가 천천히 움직인다. 달빛이 닿지 않는 곳에서도 길을 잃지 않도록, 밤의 경계를 지키는 존재다."
  },
  "7": {
    "index": 6,
    "name": "듀미엘",
    "region": "서리의 설산",
    "element": "얼음 · 대지",
    "attacks": "빙주 폭발 · 눈보라 · 빙하 돌진",
    "ultimate": "빙주 폭발",
    "story": "만년설이 쌓인 산맥을 등에 짊어진 거대한 수호자. 얼음 결정으로 된 발이 대지를 디딜 때마다 빙하가 울리고, 흰 갈기에 깃든 서리가 설산의 고요를 지킨다.",
    "lore": "폭풍이 걷힌 뒤에도 듀미엘의 숨결이 닿은 곳에는 푸른 얼음 결정이 남는다."
  },
  "8": {
    "index": 7,
    "name": "듀라켄",
    "region": "물빛 심해",
    "element": "물 · 심해",
    "attacks": "대해일 · 촉수 내려찍기 · 심해 소용돌이",
    "ultimate": "촉수 내려찍기",
    "story": "빛이 닿지 않는 심해에서 오랜 세월 잠들어 온 고대 수호자. 산호 뿔과 진주가 바다의 기억을 품고 있으며 거대한 촉수는 해류의 흐름을 조율한다.",
    "lore": "심해의 균형이 흔들릴 때 푸른 가슴 보석이 밝아지며, 바다는 거대한 소용돌이로 응답한다."
  },
  "9": {
    "index": 8,
    "name": "듀레인",
    "region": "불꽃의 협곡",
    "element": "불꽃 · 대지",
    "attacks": "용암 분출 · 화산 폭발 · 대지 균열",
    "ultimate": "화산 폭발",
    "story": "불꽃의 협곡 깊은 용암에서 태어난 암석 수호자. 검은 현무암 사이로 흐르는 붉은 열기는 대지의 생명력을 품고 있으며, 거대한 불꽃 뿔은 잠든 화산의 힘을 드러낸다.",
    "lore": "듀레인이 깨어나면 협곡의 땅이 갈라지고 새로운 암석이 태어난다."
  },
  "10": {
    "index": 9,
    "name": "듀엘",
    "region": "구름의 왕국",
    "element": "바람 · 천공",
    "attacks": "돌풍 · 바람 칼날 · 천공의 폭풍",
    "ultimate": "바람 칼날",
    "story": "구름 위 왕국을 수호하는 천공의 신수. 금빛 초승달 뿔과 푸른 보석은 하늘의 질서를 상징하며, 거대한 날개는 구름과 바람을 자유롭게 움직인다.",
    "lore": "듀엘이 날개를 펼치는 날, 천공을 가로지르는 바람이 왕국의 경계를 지킨다."
  },
  "11": {
    "index": 10,
    "name": "더듀미",
    "region": "별빛의 성역",
    "element": "별빛 · 창조",
    "attacks": "별빛 파동 · 심판의 광선 · 창세의 폭발",
    "ultimate": "심판의 광선",
    "story": "별빛의 성역에서 고대의 별과 마력을 품은 수호자. 자수정 결정의 몸체와 오팔빛 갈기는 우주의 기억을 담고 있으며, 성역을 위협하는 존재 앞에서 별빛의 심판을 내린다.",
    "lore": "더듀미의 뿔에 모든 별빛이 모일 때 성역의 오래된 창조력이 깨어난다."
  },
  "12": {
    "index": 11,
    "name": "듀미코",
    "region": "환각의 버섯숲",
    "element": "자연 · 환각",
    "attacks": "환각 폭발 · 포자 폭발",
    "ultimate": "포자 폭발",
    "story": "환각의 버섯숲 깊숙한 곳에 자리한 거대한 균류 수호자. 붉은 갓 아래에서 피어나는 보랏빛 포자는 숲에 들어선 이들의 감각과 기억을 뒤섞는다.",
    "lore": "듀미코의 포자가 흩날리면 익숙한 길조차 낯선 환영으로 변한다."
  },
  "13": {
    "index": 12,
    "name": "듀크로노",
    "region": "시간의 사막",
    "element": "시간 · 모래",
    "attacks": "시간 붕괴 · 시간 정지",
    "ultimate": "시간 정지",
    "story": "시간의 사막에서 끝없이 흐르는 모래를 지켜 온 고대 수호자. 금빛 두건 아래 가슴에 품은 모래시계는 지나간 순간과 아직 오지 않은 순간을 연결한다.",
    "lore": "듀크로노가 모래시계를 뒤집으면 사막의 모든 시간이 잠시 숨을 멈춘다."
  },
  "14": {
    "index": 13,
    "name": "듀미러",
    "region": "거울의 미궁",
    "element": "수정 · 반사",
    "attacks": "거울 붕괴 · 반사 광선",
    "ultimate": "반사 광선",
    "story": "거울의 미궁에서 자라난 자수정 수호수. 몸을 감싸는 거대한 결정의 면마다 빛과 기억이 반사되며, 침입자의 공격마저 새로운 광선으로 되돌려 보낸다.",
    "lore": "미궁의 거울이 깨지는 순간, 듀미러의 수정은 또 하나의 진실을 비춘다."
  },
  "15": {
    "index": 14,
    "name": "듀비온",
    "region": "무중력의 균열",
    "element": "중력 · 우주",
    "attacks": "블랙홀 · 중력 반전",
    "ultimate": "블랙홀",
    "story": "무중력의 균열을 떠도는 천체 정령. 은하를 품은 구형의 몸체와 그 주위를 도는 금빛 궤도는 뒤틀린 중력을 다스리는 고대 장치다.",
    "lore": "듀비온의 궤도가 회전하면 땅과 하늘의 경계가 사라지고 모든 것이 별빛을 향해 끌려간다."
  },
  "16": {
    "index": 15,
    "name": "듀카오스",
    "region": "태초의 어둠",
    "element": "어둠 · 혼돈",
    "attacks": "그림자 기둥 · 심연 광선 · 혼돈 폭발",
    "ultimate": "심연 광선",
    "story": "태초의 어둠에서 깨어난 거대한 흑요석 수호자. 검붉은 월식과 자홍빛 결정은 오래된 혼돈의 힘을 품고 있으며, 몸을 감싼 날카로운 갑각은 빛마저 삼킨다.",
    "lore": "듀카오스의 머리 위에 검은 달이 뜨면 비밀의 숲 전역에 깊은 어둠이 드리운다."
  },
  "17": {
    "index": 16,
    "name": "듀피닉스",
    "region": "영원의 불꽃",
    "element": "화염 · 재생",
    "attacks": "화염 기둥 · 화염 폭발 · 불꽃의 재생",
    "ultimate": "불꽃의 재생",
    "story": "영원의 불꽃에서 태어난 신화의 불사조. 불타는 붉은 깃털은 오랜 세월 쌓인 생명의 열기를 품고 있으며, 잿더미 속에서도 다시 날개를 펼친다.",
    "lore": "듀피닉스의 마지막 깃털이 타오를 때 새로운 생명이 불꽃 사이에서 깨어난다."
  },
  "18": {
    "index": 17,
    "name": "듀타이탄",
    "region": "대지의 신전",
    "element": "대지 · 방어",
    "attacks": "대지의 지진 · 절대 방어 · 바위 낙하",
    "ultimate": "대지의 지진",
    "story": "고대 문명의 신전을 등에 짊어진 거대한 석갑 수호자. 이끼와 나무가 자라난 사원은 잊힌 시대의 기억을 간직하며, 돌로 이루어진 거대한 발은 대지와 하나가 되어 있다.",
    "lore": "듀타이탄이 한 걸음 내딛으면 오랫동안 잠들어 있던 신전과 대지가 함께 울린다."
  },
  "19": {
    "index": 18,
    "name": "듀펜리르",
    "region": "폭풍의 황야",
    "element": "폭풍 · 얼음",
    "attacks": "추적 돌진 · 칼바람 · 연속 돌진",
    "ultimate": "연속 돌진",
    "story": "폭풍의 황야를 가로지르는 고대 늑대 수호자. 차가운 수정과 짙푸른 갈기는 폭풍의 기운을 모으며, 거센 바람을 타고 침입자를 추적한다.",
    "lore": "듀펜리르가 황야를 질주하면 발자국마다 푸른 서리와 날카로운 칼바람이 남는다."
  },
  "20": {
    "index": 19,
    "name": "듀그리폰",
    "region": "천공의 제단",
    "element": "천공 · 신성",
    "attacks": "천공의 급강하 · 깃털 폭격 · 황금 회오리 · 신성한 심판",
    "ultimate": "천공의 급강하",
    "story": "천공의 제단을 수호하는 고대 그리폰. 흰 깃털과 금빛 갑주, 청록색 보석은 하늘의 신성한 힘을 담고 있으며, 거대한 날개로 제단의 경계를 지킨다.",
    "lore": "듀그리폰이 날개를 펼치는 순간 제단 위에 황금빛 회오리가 일어난다."
  },
  "21": {
    "index": 20,
    "name": "듀라이오",
    "region": "뇌명의 성전",
    "element": "번개 · 천둥",
    "attacks": "섬광 이동 · 연쇄 번개 · 뇌명의 심판",
    "ultimate": "연쇄 번개",
    "story": "뇌명의 성전에서 폭풍과 번개의 힘을 지키는 신수. 금빛 번개 모양의 뿔에 모인 전류는 보랏빛 갈기를 타고 흐르며, 황금 보석에 고대 천둥의 힘을 응축한다.",
    "lore": "듀라이오의 뿔이 빛나면 뇌명의 성전 전체가 천둥의 울림으로 가득 찬다."
  }
};
 // The catalogue always shows original in-game monsters.
 const art=i=>'/assets/raid-art/'+i+'.webp';
 const dialog=document.createElement('dialog');
 dialog.className='boss-detail-dialog';
 dialog.setAttribute('aria-labelledby','boss-detail-title');
 dialog.innerHTML=`
  <button class="boss-detail-close" type="button" aria-label="닫기" autofocus>×</button>
  <div class="boss-detail-shell">
   <figure class="boss-detail-art"><img alt="" decoding="async"></figure>
   <div class="boss-detail-copy">
    <header class="boss-detail-heading"><p class="boss-detail-region"></p><h2 id="boss-detail-title"></h2></header>
    <p class="boss-detail-story"></p>
    <dl class="boss-detail-stats">
     <div><dt>속성</dt><dd class="boss-detail-element"></dd></div>
     <div><dt>공격 패턴</dt><dd class="boss-detail-attacks"></dd></div>
     <div><dt>고유 궁극기</dt><dd class="boss-detail-ultimate"></dd></div>
    </dl>
    <p class="boss-detail-foot"></p>
   </div>
  </div>`;
 document.body.append(dialog);
 const close=()=>dialog.close();
 dialog.querySelector('.boss-detail-close').addEventListener('click',close);
 dialog.addEventListener('click',e=>{if(e.target===dialog)close()});
 let activeCard=null;
 dialog.addEventListener('close',()=>{activeCard?.focus({preventScroll:true});activeCard=null});
 document.querySelectorAll('.boss-card[data-boss]').forEach(card=>{
  const d=entries[card.dataset.boss]; if(!d)return;
  const thumb=card.querySelector('.boss-image img');
  const fallback=thumb?.getAttribute('src')||'';
  card.setAttribute('role','button');card.setAttribute('tabindex','0');card.setAttribute('aria-haspopup','dialog');
  const open=()=>{
   const img=dialog.querySelector('.boss-detail-art img');
   img.alt=d.name+' 레이드 원화';
   img.onerror=()=>{img.onerror=null;if(fallback)img.src=fallback;};
   img.src=art(d.index);
   for(const [selector,value] of Object.entries({'h2':d.name,'.boss-detail-region':d.region,'.boss-detail-story':d.story,'.boss-detail-element':d.element,'.boss-detail-attacks':d.attacks,'.boss-detail-ultimate':d.ultimate,'.boss-detail-foot':d.lore}))dialog.querySelector(selector).textContent=value;
   activeCard=card;
   if(!dialog.open)dialog.showModal();
  };
  card.addEventListener('click',open);card.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();open()}});
 });
})();
