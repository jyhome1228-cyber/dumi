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
 const archive=[
 [
  "초보자의 숲",
  "대지 · 생명",
  "세 갈래 내려찍기 · 주변 내려찍기 · 새싹 부르기",
  "태초의 숲 가장자리에서 오랜 세월을 견뎌 온 거대한 나무 수호자. 등 위에 자란 꽃나무는 숲의 계절과 기억을 품고 있다. 오래된 뿌리가 대지를 깨우면 숲의 생명력이 다시 흐르기 시작한다.",
  "잎사귀가 모두 떨어지는 계절에도 듀포레온의 등 위에서는 작은 꽃이 피어난다. 숲의 첫 숨결을 기억하는 존재이자, 새로운 모험가를 가장 먼저 맞이하는 수호자다."
 ],
 [
  "성장의 숲",
  "대지 · 성장",
  "뿌리 솟기 · 숲의 질주 · 생명의 숨결",
  "성장의 숲을 지키는 사슴 형상의 수호자. 가지마다 맺힌 꽃과 열매는 숲의 생명력을 상징한다. 듀실바론은 위협이 다가오면 땅속 깊은 뿌리를 일으켜 침입자를 막아낸다.",
  "듀실바론의 발굽이 닿은 자리에는 새싹이 돋아난다. 하지만 숲의 균형을 해치는 자에게는 거대한 뿌리의 심판을 내린다."
 ],
 [
  "이슬의 숲",
  "물 · 치유",
  "너울 파도 · 물기둥 · 소용돌이",
  "이슬의 숲과 맑은 샘을 돌보는 물의 수호자. 연꽃과 푸른 꽃잎 사이로 흐르는 물결은 상처를 씻고, 꼬리에 맺힌 파도는 숲의 물길을 지켜낸다.",
  "샘물이 마르지 않는 한 듀미르엘은 잠들지 않는다. 물방울 하나에도 숲의 기억을 담아, 메마른 땅에 생명을 돌려준다."
 ],
 [
  "황금빛 숲",
  "바람 · 황금",
  "황금 불꽃 · 낙엽 소용돌이 · 삼중 돌진",
  "황금빛 숲의 계절을 이끄는 여우 수호자. 은행잎처럼 펼쳐진 꼬리는 가을의 기운을 모으고, 황금빛 잎이 흩날릴 때 숲 전체에 따뜻한 빛이 번진다.",
  "듀아우렐이 꼬리를 크게 휘두르면 오래된 잎들이 황금빛 궤적을 그리며 춤춘다. 그 빛은 숲의 계절이 바뀌는 신호다."
 ],
 [
  "노을의 숲",
  "불꽃 · 재생",
  "화염 깃털비 · 불꽃 폭풍 · 공중 급강하",
  "노을의 숲에서 불꽃의 순환을 지키는 불사조. 타오르는 깃털은 파괴가 아닌 재생의 약속이며, 마지막 불씨가 꺼지기 전에 스스로를 다시 일으켜 세운다.",
  "해가 지고 숲이 어둠에 잠길 때 듀아리아의 깃털 끝에서 첫 불꽃이 피어난다. 그 불꽃은 길을 밝히고, 쓰러진 생명에 다시 숨을 불어넣는다."
 ],
 [
  "달빛의 숲",
  "달빛 · 별",
  "달빛 기둥 · 별똥별 · 월식 폭발",
  "달빛의 숲 가장 깊은 밤을 지키는 월광의 수호자. 뿔 사이에 떠오른 달은 길 잃은 생명을 인도하고, 보랏빛 갈기는 밤의 별빛을 모아 고요한 장막을 펼친다.",
  "듀루나리스가 눈을 뜨면 숲 위의 별자리가 천천히 움직인다. 달빛이 닿지 않는 곳에서도 길을 잃지 않도록, 밤의 경계를 지키는 존재다."
 ],
 [
  "서리의 설산",
  "얼음 · 대지",
  "빙주 폭발 · 눈보라 · 빙하 돌진",
  "만년설이 쌓인 산맥을 등에 짊어진 거대한 수호자. 얼음 결정으로 된 발이 대지를 디딜 때마다 빙하가 울리고, 흰 갈기에 깃든 서리가 설산의 고요를 지킨다.",
  "폭풍이 걷힌 뒤에도 듀미엘의 숨결이 닿은 곳에는 푸른 얼음 결정이 남는다."
 ],
 [
  "물빛 심해",
  "물 · 심해",
  "대해일 · 촉수 내려찍기 · 심해 소용돌이",
  "빛이 닿지 않는 심해에서 오랜 세월 잠들어 온 고대 수호자. 산호 뿔과 진주가 바다의 기억을 품고 있으며 거대한 촉수는 해류의 흐름을 조율한다.",
  "심해의 균형이 흔들릴 때 푸른 가슴 보석이 밝아지며, 바다는 거대한 소용돌이로 응답한다."
 ],
 [
  "불꽃의 협곡",
  "불꽃 · 대지",
  "용암 분출 · 화산 폭발 · 대지 균열",
  "불꽃의 협곡 깊은 용암에서 태어난 암석 수호자. 검은 현무암 사이로 흐르는 붉은 열기는 대지의 생명력을 품고 있으며, 거대한 불꽃 뿔은 잠든 화산의 힘을 드러낸다.",
  "듀레인이 깨어나면 협곡의 땅이 갈라지고 새로운 암석이 태어난다."
 ],
 [
  "구름의 왕국",
  "바람 · 천공",
  "돌풍 · 바람 칼날 · 천공의 폭풍",
  "구름 위 왕국을 수호하는 천공의 신수. 금빛 초승달 뿔과 푸른 보석은 하늘의 질서를 상징하며, 거대한 날개는 구름과 바람을 자유롭게 움직인다.",
  "듀엘이 날개를 펼치는 날, 천공을 가로지르는 바람이 왕국의 경계를 지킨다."
 ],
 [
  "별빛의 성역",
  "별빛 · 창조",
  "별빛 파동 · 심판의 광선 · 창세의 폭발",
  "별빛의 성역에서 고대의 별과 마력을 품은 수호자. 자수정 결정의 몸체와 오팔빛 갈기는 우주의 기억을 담고 있으며, 성역을 위협하는 존재 앞에서 별빛의 심판을 내린다.",
  "더듀미의 뿔에 모든 별빛이 모일 때 성역의 오래된 창조력이 깨어난다."
 ],
 [
  "환각의 버섯숲",
  "자연 · 환각",
  "환각 폭발 · 포자 폭발",
  "환각의 버섯숲 깊숙한 곳에 자리한 거대한 균류 수호자. 붉은 갓 아래에서 피어나는 보랏빛 포자는 숲에 들어선 이들의 감각과 기억을 뒤섞는다.",
  "듀미코의 포자가 흩날리면 익숙한 길조차 낯선 환영으로 변한다."
 ],
 [
  "시간의 사막",
  "시간 · 모래",
  "시간 붕괴 · 시간 정지",
  "시간의 사막에서 끝없이 흐르는 모래를 지켜 온 고대 수호자. 금빛 두건 아래 가슴에 품은 모래시계는 지나간 순간과 아직 오지 않은 순간을 연결한다.",
  "듀크로노가 모래시계를 뒤집으면 사막의 모든 시간이 잠시 숨을 멈춘다."
 ],
 [
  "거울의 미궁",
  "수정 · 반사",
  "거울 붕괴 · 반사 광선",
  "거울의 미궁에서 자라난 자수정 수호수. 몸을 감싸는 거대한 결정의 면마다 빛과 기억이 반사되며, 침입자의 공격마저 새로운 광선으로 되돌려 보낸다.",
  "미궁의 거울이 깨지는 순간, 듀미러의 수정은 또 하나의 진실을 비춘다."
 ],
 [
  "무중력의 균열",
  "중력 · 우주",
  "블랙홀 · 중력 반전",
  "무중력의 균열을 떠도는 천체 정령. 은하를 품은 구형의 몸체와 그 주위를 도는 금빛 궤도는 뒤틀린 중력을 다스리는 고대 장치다.",
  "듀비온의 궤도가 회전하면 땅과 하늘의 경계가 사라지고 모든 것이 별빛을 향해 끌려간다."
 ],
 [
  "태초의 어둠",
  "어둠 · 혼돈",
  "그림자 기둥 · 심연 광선 · 혼돈 폭발",
  "태초의 어둠에서 깨어난 거대한 흑요석 수호자. 검붉은 월식과 자홍빛 결정은 오래된 혼돈의 힘을 품고 있으며, 몸을 감싼 날카로운 갑각은 빛마저 삼킨다.",
  "듀카오스의 머리 위에 검은 달이 뜨면 비밀의 숲 전역에 깊은 어둠이 드리운다."
 ],
 [
  "영원의 불꽃",
  "화염 · 재생",
  "화염 기둥 · 화염 폭발 · 불꽃의 재생",
  "영원의 불꽃에서 태어난 신화의 불사조. 불타는 붉은 깃털은 오랜 세월 쌓인 생명의 열기를 품고 있으며, 잿더미 속에서도 다시 날개를 펼친다.",
  "듀피닉스의 마지막 깃털이 타오를 때 새로운 생명이 불꽃 사이에서 깨어난다."
 ],
 [
  "대지의 신전",
  "대지 · 방어",
  "대지의 지진 · 절대 방어 · 바위 낙하",
  "고대 문명의 신전을 등에 짊어진 거대한 석갑 수호자. 이끼와 나무가 자라난 사원은 잊힌 시대의 기억을 간직하며, 돌로 이루어진 거대한 발은 대지와 하나가 되어 있다.",
  "듀타이탄이 한 걸음 내딛으면 오랫동안 잠들어 있던 신전과 대지가 함께 울린다."
 ],
 [
  "폭풍의 황야",
  "폭풍 · 얼음",
  "추적 돌진 · 칼바람 · 연속 돌진",
  "폭풍의 황야를 가로지르는 고대 늑대 수호자. 차가운 수정과 짙푸른 갈기는 폭풍의 기운을 모으며, 거센 바람을 타고 침입자를 추적한다.",
  "듀펜리르가 황야를 질주하면 발자국마다 푸른 서리와 날카로운 칼바람이 남는다."
 ],
 [
  "천공의 제단",
  "천공 · 신성",
  "천공의 급강하 · 깃털 폭격 · 황금 회오리 · 신성한 심판",
  "천공의 제단을 수호하는 고대 그리폰. 흰 깃털과 금빛 갑주, 청록색 보석은 하늘의 신성한 힘을 담고 있으며, 거대한 날개로 제단의 경계를 지킨다.",
  "듀그리폰이 날개를 펼치는 순간 제단 위에 황금빛 회오리가 일어난다."
 ],
 [
  "뇌명의 성전",
  "번개 · 천둥",
  "섬광 이동 · 연쇄 번개 · 뇌명의 심판",
  "뇌명의 성전에서 폭풍과 번개의 힘을 지키는 신수. 금빛 번개 모양의 뿔에 모인 전류는 보랏빛 갈기를 타고 흐르며, 황금 보석에 고대 천둥의 힘을 응축한다.",
  "듀라이오의 뿔이 빛나면 뇌명의 성전 전체가 천둥의 울림으로 가득 찬다."
 ],
 [
  "산호빛 여울",
  "물 · 산호",
  "대해일",
  "산호빛 여울을 날아다니는 거대한 가오리 수호자. 산호 왕관과 진주가 바다의 생명력을 품고, 오팔빛 지느러미로 해류를 움직인다.",
  "펄레이가 날개를 펼치면 산호초 사이로 새로운 물결이 흐른다."
 ],
 [
  "물안개 해협",
  "물 · 안개",
  "물기둥",
  "물안개 해협을 지키는 흰 사슴 형상의 수호자. 산호처럼 자란 뿔과 연꽃 장식이 안개를 모으고, 파도 꼬리가 길 잃은 생명을 인도한다.",
  "해무 속에서 반짝이는 진주빛이 안전한 물길을 알려 준다."
 ],
 [
  "침몰한 항구",
  "물 · 심해",
  "항구의 촉수 내려찍기",
  "침몰한 항구의 오래된 등불을 지키는 거대한 크라켄. 산호 뿔에 매달린 등불은 잊힌 항로를 비추며, 황금빛 흡반을 지닌 촉수가 항구의 경계를 지킨다.",
  "등불이 흔들리면 잠든 항구의 물살이 깨어난다."
 ],
 [
  "빙하 해구",
  "얼음 · 물",
  "빙주 폭발 · 빙하 해류 · 해구 돌진",
  "빙하 해구의 차가운 물살을 다스리는 거대한 고래 수호자. 푸른 얼음 결정과 은빛 갑주가 깊은 바다의 냉기를 품고, 지느러미가 해류를 얼린다.",
  "빙해의 듀미엘이 지나간 자리에는 푸른 빙정이 떠오른다."
 ],
 [
  "심연의 난파선",
  "심해 · 어둠",
  "심해 소용돌이",
  "빛조차 닿지 않는 난파선을 지키는 심연의 크라켄. 보랏빛 촉수와 청록색 발광 결정은 깊은 바다의 마력을 응축하고, 거대한 소용돌이를 일으킨다.",
  "심연의 보석이 빛나면 난파선 주변의 해류가 거꾸로 흐른다."
 ],
 [
  "고래의 정원",
  "물 · 생명",
  "정원의 해일 · 하늘 폭포 · 시간의 소용돌이",
  "등 위에 작은 숲과 폭포를 품은 하늘 고래. 정원에 흐르는 물은 시간의 흐름과 함께 순환하며, 거대한 지느러미는 숲에 물결을 전한다.",
  "듀웨일의 등 위에서는 계절이 바뀌어도 꽃이 피어난다."
 ],
 [
  "거꾸로 흐르는 개울",
  "물 · 시간",
  "되돌아오는 파도 · 역류하는 샘 · 회귀의 소용돌이",
  "거꾸로 흐르는 개울을 지키는 흰 털의 수호자. 보랏빛 꽃과 모래시계가 지나간 순간을 기억하며, 물결 꼬리는 흐르는 시간을 되돌린다.",
  "모래시계가 뒤집히면 지고 있던 꽃마저 다시 피어난다."
 ],
 [
  "멈춰 선 정오",
  "불꽃 · 어둠",
  "검은 태양 · 일식의 낙인 · 흑염 숨결",
  "멈춰 선 정오에서 깨어난 흑룡. 검은 비늘 사이로 타오르는 열기와 황금빛 뿔은 일식의 힘을 품고, 불꽃 날개가 정오의 경계를 지킨다.",
  "듀베일이 날개를 펼치면 정오의 태양마저 어둠에 잠긴다."
 ],
 [
  "어제의 노을",
  "불꽃 · 시간",
  "두 번 울리는 해일 · 노을 분수 · 어제의 잔상",
  "어제의 노을을 등에 품은 붉은 하늘 고래. 루비빛 비늘과 태양의 보주가 사라진 햇빛을 간직하며, 두 번 울리는 해일로 지난 순간을 불러온다.",
  "더듀웨일이 지나간 하늘에는 저문 노을이 다시 떠오른다."
 ],
 [
  "영원의 고목",
  "빛 · 시간",
  "백룡의 숨결 · 시계추 낙하 · 영원의 파동",
  "영원의 고목을 수호하는 백룡. 은백색 비늘과 청록빛 날개에는 오랜 시간의 마력이 깃들고, 황금 갑주와 보석이 고목의 기억을 간직한다.",
  "더듀베일의 숨결이 닿으면 오래된 숲의 시간이 잠시 멈춘다."
 ],
 [
  "고철의 숲",
  "기계 · 동력",
  "양팔 강타 · 톱니바퀴 발사 · 동력 폭주",
  "고철의 숲에서 깨어난 황동 갑주의 기계 수호자. 세 개의 톱니와 주황빛 동력핵이 오래된 문명의 힘을 전달하며, 거대한 강철 주먹으로 경계를 지킨다.",
  "톱니의 회전음은 멈춰 있던 기계 문명의 첫 숨결이다."
 ],
 [
  "증기의 공장",
  "기계 · 화염",
  "화염 분출 · 강철 주먹 · 과열 폭주",
  "듀포지는 증기의 공장에 남은 마지막 용광로다. 가슴속 화로가 달아오르면 구리 배관을 따라 열기가 번지고, 굳어 있던 강철 주먹이 천천히 펴진다.",
  "공장 문이 닫힌 뒤에도 굴뚝에서 가느다란 연기가 피어오른다. 듀포지가 밤새 불씨를 지키고 있다는 신호다."
 ],
 [
  "잊혀진 조립소",
  "기계 · 강철",
  "피스톤 강타 · 연속 타격 · 회전 톱날",
  "잊혀진 조립소에서 만들어진 거대한 산업 기계 수호자. 단단한 강철 갑주와 유압 피스톤, 두 개의 보조 기계 팔이 고대 조립 장치의 힘을 드러낸다.",
  "듀메가톤이 움직이면 조립소의 모든 기계가 일제히 깨어난다."
 ],
 [
  "멈춰버린 시계탑",
  "기계 · 시간",
  "진자 낙하 · 시간 왜곡 · 시계바늘 회전",
  "멈춰버린 시계탑을 떠도는 황금빛 태엽 정령. 여러 겹의 시계와 톱니는 뒤틀린 시간을 조율하고, 거대한 진자가 순간의 흐름을 바꾼다.",
  "듀크로노스의 진자가 멈추면 시계탑 안의 시간도 정지한다."
 ],
 [
  "기계듐의 심장",
  "기계 · 심장",
  "강철 양팔 강타 · 붉은 심장 파동 · 동력 과부하 · 심장 폭주",
  "기계듐 문명의 마지막 동력으로 깨어난 거대 수호자. 백색 장갑과 금빛 갑주가 붉은 심장석을 감싸며, 심장에 모인 힘이 문명 전체를 움직인다.",
  "붉은 심장석이 울릴 때마다 기계의 숲 깊은 곳에서 동력이 되살아난다."
 ],
 [
  "이끼의 정원",
  "이끼 · 생명",
  "이끼의 파동 · 꽃가루 폭발 · 뿌리 강타",
  "듀모스는 정원 곳곳에 이끼를 심어 메마른 땅을 덮는다. 뿌리를 두드려 물길을 열 때마다 꽃가루가 파도처럼 번진다.",
  "발자국에 물이 고이면 다음 날 그 자리에 새싹이 돋는다."
 ],
 [
  "잠들어 있는 유적",
  "석재 · 고대 룬",
  "고대 룬 충격 · 석문 강타 · 유적의 심판",
  "듀가르드는 무너진 석문 앞에서 마지막 룬을 지킨다. 돌 틈의 문자가 하나씩 깨어나면 긴 회랑을 따라 묵직한 진동이 퍼진다.",
  "유적 입구의 두 돌기둥에는 듀가르드와 같은 문양이 새겨져 있다."
 ],
 [
  "포자의 심연",
  "균사 · 포자",
  "포자 폭풍 · 균사 파동 · 심연의 확산",
  "듀마이코스는 땅속에 얽힌 균사로 숲의 움직임을 읽는다. 낯선 발소리를 감지하면 동굴 가득 포자를 피워 길을 감춘다.",
  "심연에서 길을 잃었다면 포자가 가라앉을 때까지 숨을 죽여야 한다."
 ],
 [
  "거인의 뿌리",
  "고목 · 대지",
  "거인의 뿌리 · 고목 강타 · 숲의 격진",
  "듀트레온의 뿌리는 협곡 양편을 잇는 다리다. 고목에 위험이 닥치면 다리가 들려 올라가고, 깊이 박힌 뿌리가 땅을 뒤흔든다.",
  "이 숲에서 가장 오래된 길은 가끔 자리를 옮긴다."
 ],
 [
  "태고의 생명석",
  "태고 · 생명",
  "생명의 심장 · 태고의 격진 · 생명석 폭발",
  "테라듀모르는 생명석의 박동을 뿌리에 실어 숲 끝까지 전한다. 박동이 빨라질수록 잠들어 있던 돌과 나무가 차례로 깨어난다.",
  "숲의 모든 잎이 한꺼번에 떨리는 순간, 생명석이 다시 숨을 쉰다."
 ]
];
 let savedScroll=0;
 const shell=()=>dlg.querySelector('.raid-cards-shell');
 const serial=id=>String(id).padStart(2,'0');
 function card(g,compact){
  const [region]=archive[g.id],n=qty(rec(),g.id);
  const src=+g.id<36?'/assets/raid-art/'+g.id+'.webp':'/v2/teator'+g.id+'/8.webp';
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
  const [region,element,attacks,story,lore]=archive[g.id];
  const skill=typeof DumiUltimates!=='undefined'&&DumiUltimates.get(g.id);
  return `<div class="rc-bar"><button class="raid-back" data-back>← 카드 목록</button><span></span><button data-step="-1" aria-label="이전 카드">‹</button><b>${+g.id+1} / 41</b><button data-step="1" aria-label="다음 카드">›</button></div>
  <div class="raid-card-detail"><div class="rc-piece">${card(g,false)}<small>카드를 누르면 일러스트를 크게 볼 수 있어요</small></div>
  <article class="rc-story"><small>${g.rarity}　·　STAGE ${serial(g.id)}</small><h3>${esc(g.name)}</h3>
  <div class="rc-place"><span>서식지 <b>${esc(region)}</b></span><span>속성 <b>${esc(element)}</b></span></div>
  <p>${esc(story)}</p><blockquote>${esc(lore)}</blockquote>
  <dl><div><dt>공격 패턴</dt><dd>${esc(attacks)}</dd></div><div><dt>궁극기</dt><dd>${esc(skill?.name||g.skill)}${skill?' <small>MP '+skill.cost+' · 재사용 '+skill.cooldown+'초</small>':''}</dd></div>
  <div><dt>강화 재료</dt><dd>${esc(g.material||'—')}</dd></div><div><dt>수집 기록</dt><dd>보유 ${fmt(qty(rec(),g.id))}장　·　격파 ${fmt(g.wins)}회</dd></div></dl>
  <footer>카드 능력치는 수집용으로, 전투에 적용되지 않습니다.</footer></article></div>`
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