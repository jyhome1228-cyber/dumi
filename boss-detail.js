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
  },
  "22": {
  "index": 21,
  "name": "산호지기 펄레이",
  "region": "산호빛 여울",
  "element": "물 · 산호",
  "attacks": "대해일",
  "ultimate": "대해일",
  "story": "산호빛 여울을 날아다니는 거대한 가오리 수호자. 산호 왕관과 진주가 바다의 생명력을 품고, 오팔빛 지느러미로 해류를 움직인다.",
  "lore": "펄레이가 날개를 펼치면 산호초 사이로 새로운 물결이 흐른다."
},
  "23": {
  "index": 22,
  "name": "해무의 미르엘",
  "region": "물안개 해협",
  "element": "물 · 안개",
  "attacks": "물기둥",
  "ultimate": "물기둥",
  "story": "물안개 해협을 지키는 흰 사슴 형상의 수호자. 산호처럼 자란 뿔과 연꽃 장식이 안개를 모으고, 파도 꼬리가 길 잃은 생명을 인도한다.",
  "lore": "해무 속에서 반짝이는 진주빛이 안전한 물길을 알려 준다."
},
  "24": {
  "index": 23,
  "name": "항구의 듀라켄",
  "region": "침몰한 항구",
  "element": "물 · 심해",
  "attacks": "항구의 촉수 내려찍기",
  "ultimate": "항구의 촉수 내려찍기",
  "story": "침몰한 항구의 오래된 등불을 지키는 거대한 크라켄. 산호 뿔에 매달린 등불은 잊힌 항로를 비추며, 황금빛 흡반을 지닌 촉수가 항구의 경계를 지킨다.",
  "lore": "등불이 흔들리면 잠든 항구의 물살이 깨어난다."
},
  "25": {
  "index": 24,
  "name": "빙해의 듀미엘",
  "region": "빙하 해구",
  "element": "얼음 · 물",
  "attacks": "빙주 폭발 · 빙하 해류 · 해구 돌진",
  "ultimate": "빙하 해류",
  "story": "빙하 해구의 차가운 물살을 다스리는 거대한 고래 수호자. 푸른 얼음 결정과 은빛 갑주가 깊은 바다의 냉기를 품고, 지느러미가 해류를 얼린다.",
  "lore": "빙해의 듀미엘이 지나간 자리에는 푸른 빙정이 떠오른다."
},
  "26": {
  "index": 25,
  "name": "심연의 듀라켄",
  "region": "심연의 난파선",
  "element": "심해 · 어둠",
  "attacks": "심해 소용돌이",
  "ultimate": "심해 소용돌이",
  "story": "빛조차 닿지 않는 난파선을 지키는 심연의 크라켄. 보랏빛 촉수와 청록색 발광 결정은 깊은 바다의 마력을 응축하고, 거대한 소용돌이를 일으킨다.",
  "lore": "심연의 보석이 빛나면 난파선 주변의 해류가 거꾸로 흐른다."
},
  "27": {
  "index": 26,
  "name": "듀웨일",
  "region": "고래의 정원",
  "element": "물 · 생명",
  "attacks": "정원의 해일 · 하늘 폭포 · 시간의 소용돌이",
  "ultimate": "정원의 해일",
  "story": "등 위에 작은 숲과 폭포를 품은 하늘 고래. 정원에 흐르는 물은 시간의 흐름과 함께 순환하며, 거대한 지느러미는 숲에 물결을 전한다.",
  "lore": "듀웨일의 등 위에서는 계절이 바뀌어도 꽃이 피어난다."
},
  "28": {
  "index": 27,
  "name": "회귀의 미르엘",
  "region": "거꾸로 흐르는 개울",
  "element": "물 · 시간",
  "attacks": "되돌아오는 파도 · 역류하는 샘 · 회귀의 소용돌이",
  "ultimate": "되돌아오는 파도",
  "story": "거꾸로 흐르는 개울을 지키는 흰 털의 수호자. 보랏빛 꽃과 모래시계가 지나간 순간을 기억하며, 물결 꼬리는 흐르는 시간을 되돌린다.",
  "lore": "모래시계가 뒤집히면 지고 있던 꽃마저 다시 피어난다."
},
  "29": {
  "index": 28,
  "name": "듀베일",
  "region": "멈춰 선 정오",
  "element": "불꽃 · 어둠",
  "attacks": "검은 태양 · 일식의 낙인 · 흑염 숨결",
  "ultimate": "검은 태양",
  "story": "멈춰 선 정오에서 깨어난 흑룡. 검은 비늘 사이로 타오르는 열기와 황금빛 뿔은 일식의 힘을 품고, 불꽃 날개가 정오의 경계를 지킨다.",
  "lore": "듀베일이 날개를 펼치면 정오의 태양마저 어둠에 잠긴다."
},
  "30": {
  "index": 29,
  "name": "더듀웨일",
  "region": "어제의 노을",
  "element": "불꽃 · 시간",
  "attacks": "두 번 울리는 해일 · 노을 분수 · 어제의 잔상",
  "ultimate": "두 번 울리는 해일",
  "story": "어제의 노을을 등에 품은 붉은 하늘 고래. 루비빛 비늘과 태양의 보주가 사라진 햇빛을 간직하며, 두 번 울리는 해일로 지난 순간을 불러온다.",
  "lore": "더듀웨일이 지나간 하늘에는 저문 노을이 다시 떠오른다."
},
  "31": {
  "index": 30,
  "name": "더듀베일",
  "region": "영원의 고목",
  "element": "빛 · 시간",
  "attacks": "백룡의 숨결 · 시계추 낙하 · 영원의 파동",
  "ultimate": "백룡의 숨결",
  "story": "영원의 고목을 수호하는 백룡. 은백색 비늘과 청록빛 날개에는 오랜 시간의 마력이 깃들고, 황금 갑주와 보석이 고목의 기억을 간직한다.",
  "lore": "더듀베일의 숨결이 닿으면 오래된 숲의 시간이 잠시 멈춘다."
},
  "32": {
  "index": 31,
  "name": "듀기어",
  "region": "고철의 숲",
  "element": "기계 · 동력",
  "attacks": "양팔 강타 · 톱니바퀴 발사 · 동력 폭주",
  "ultimate": "톱니바퀴 발사",
  "story": "고철의 숲에서 깨어난 황동 갑주의 기계 수호자. 세 개의 톱니와 주황빛 동력핵이 오래된 문명의 힘을 전달하며, 거대한 강철 주먹으로 경계를 지킨다.",
  "lore": "톱니의 회전음은 멈춰 있던 기계 문명의 첫 숨결이다."
},
  "33": {
  "index": 32,
  "name": "듀포지",
  "region": "증기의 공장",
  "element": "기계 · 화염",
  "attacks": "화염 분출 · 강철 주먹 · 과열 폭주",
  "ultimate": "화염 분출",
  "story": "증기의 공장에서 열기를 품고 깨어난 용광로 수호자. 구리 배관과 굴뚝을 통해 뜨거운 증기가 흐르고, 가슴의 화로에서 강력한 동력이 생성된다.",
  "lore": "듀포지의 화로가 밝아지면 멈춰 있던 공장에 다시 열기가 흐른다."
},
  "34": {
  "index": 33,
  "name": "듀메가톤",
  "region": "잊혀진 조립소",
  "element": "기계 · 강철",
  "attacks": "피스톤 강타 · 연속 타격 · 회전 톱날",
  "ultimate": "피스톤 강타",
  "story": "잊혀진 조립소에서 만들어진 거대한 산업 기계 수호자. 단단한 강철 갑주와 유압 피스톤, 두 개의 보조 기계 팔이 고대 조립 장치의 힘을 드러낸다.",
  "lore": "듀메가톤이 움직이면 조립소의 모든 기계가 일제히 깨어난다."
},
  "35": {
  "index": 34,
  "name": "듀크로노스",
  "region": "멈춰버린 시계탑",
  "element": "기계 · 시간",
  "attacks": "진자 낙하 · 시간 왜곡 · 시계바늘 회전",
  "ultimate": "진자 낙하",
  "story": "멈춰버린 시계탑을 떠도는 황금빛 태엽 정령. 여러 겹의 시계와 톱니는 뒤틀린 시간을 조율하고, 거대한 진자가 순간의 흐름을 바꾼다.",
  "lore": "듀크로노스의 진자가 멈추면 시계탑 안의 시간도 정지한다."
},
  "36": {
  "index": 35,
  "name": "기간틱듀그네브",
  "region": "기계듐의 심장",
  "element": "기계 · 심장",
  "attacks": "강철 양팔 강타 · 붉은 심장 파동 · 동력 과부하 · 심장 폭주",
  "ultimate": "붉은 심장 파동",
  "story": "기계듐 문명의 마지막 동력으로 깨어난 거대 수호자. 백색 장갑과 금빛 갑주가 붉은 심장석을 감싸며, 심장에 모인 힘이 문명 전체를 움직인다.",
  "lore": "붉은 심장석이 울릴 때마다 기계의 숲 깊은 곳에서 동력이 되살아난다."
},
  "37": {
  "index": 36,
  "name": "듀모스",
  "region": "이끼의 정원",
  "element": "이끼 · 생명",
  "attacks": "이끼의 파동 · 꽃가루 폭발 · 뿌리 강타",
  "ultimate": "이끼의 파동",
  "story": "듀모스는 정원 곳곳에 이끼를 심어 메마른 땅을 덮는다. 뿌리를 두드려 물길을 열 때마다 꽃가루가 파도처럼 번진다.",
  "lore": "발자국에 물이 고이면 다음 날 그 자리에 새싹이 돋는다."
},
  "38": {
  "index": 37,
  "name": "듀가르드",
  "region": "잠들어 있는 유적",
  "element": "석재 · 고대 룬",
  "attacks": "고대 룬 충격 · 석문 강타 · 유적의 심판",
  "ultimate": "고대 룬 충격",
  "story": "듀가르드는 무너진 석문 앞에서 마지막 룬을 지킨다. 돌 틈의 문자가 하나씩 깨어나면 긴 회랑을 따라 묵직한 진동이 퍼진다.",
  "lore": "유적 입구의 두 돌기둥에는 듀가르드와 같은 문양이 새겨져 있다."
},
  "39": {
  "index": 38,
  "name": "듀마이코스",
  "region": "포자의 심연",
  "element": "균사 · 포자",
  "attacks": "포자 폭풍 · 균사 파동 · 심연의 확산",
  "ultimate": "포자 폭풍",
  "story": "듀마이코스는 땅속에 얽힌 균사로 숲의 움직임을 읽는다. 낯선 발소리를 감지하면 동굴 가득 포자를 피워 길을 감춘다.",
  "lore": "심연에서 길을 잃었다면 포자가 가라앉을 때까지 숨을 죽여야 한다."
},
  "40": {
  "index": 39,
  "name": "듀트레온",
  "region": "거인의 뿌리",
  "element": "고목 · 대지",
  "attacks": "거인의 뿌리 · 고목 강타 · 숲의 격진",
  "ultimate": "거인의 뿌리",
  "story": "듀트레온의 뿌리는 협곡 양편을 잇는 다리다. 고목에 위험이 닥치면 다리가 들려 올라가고, 깊이 박힌 뿌리가 땅을 뒤흔든다.",
  "lore": "이 숲에서 가장 오래된 길은 가끔 자리를 옮긴다."
},
  "41": {
  "index": 40,
  "name": "테라듀모르",
  "region": "태고의 생명석",
  "element": "태고 · 생명",
  "attacks": "생명의 심장 · 태고의 격진 · 생명석 폭발",
  "ultimate": "생명의 심장",
  "story": "테라듀모르는 생명석의 박동을 뿌리에 실어 숲 끝까지 전한다. 박동이 빨라질수록 잠들어 있던 돌과 나무가 차례로 깨어난다.",
  "lore": "숲의 모든 잎이 한꺼번에 떨리는 순간, 생명석이 다시 숨을 쉰다."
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
