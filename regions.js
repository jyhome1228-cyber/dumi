// Shared by the atlas and the side-scrolling battle frame.
const newMaps=Object.fromEntries([
 ['산호빛 여울',7,'assets/deepsea','산호지기 펄레이','v2/reef/8',-23,'산호등 듀거북을 지나 산호지기 펄레이를 만나세요.'],
 ['물안개 해협',2,'assets/wreck','해무의 미르엘','v2/mist22/8',17,'물안개 너머로 솟구치는 물기둥을 피하세요.'],
 ['침몰한 항구',7,'assets/wreck','항구의 듀라켄','v2/harbor/8',-32,'부두를 지키는 듀앵커를 지나 항구의 듀라켄을 만나세요.'],
 ['빙하 해구',6,'assets/deepsea','빙해의 듀미엘','v2/trench/8',32,'차가운 해류가 얼어붙은 해구를 건너세요.'],
 ['심연의 난파선',7,'v2/wreck25/bg','심연의 듀라켄','v2/wreck25/8',0,'등불을 따라 부서진 선체로 들어가세요. 닻을 든 듀앵커 너머에 듀라켄이 숨어 있어요.'],
 ['고래의 정원',2,'v2/garden/canopy','듀웨일','v2/garden/8',0,'은방울꽃이 피면 하늘에 물길이 열려요. 듀세이론을 지나 등에 정원을 품은 듀웨일을 만나세요.'],
 ['거꾸로 흐르는 개울',2,'v2/brook/forest','회귀의 미르엘','v2/brook/8',0,'듀리온을 지나 시간의 샘으로 향하세요. 미르엘의 파도는 지나간 길을 되짚어 돌아와요.'],
 ['멈춰 선 정오',8,'v2/eclipse/forest','듀베일','v2/noon/8',0,'검은 태양 아래 듀베일이 깨어났어요. 발밑의 금빛 고리가 차오르기 전에 불길을 피하세요.'],
 ['어제의 노을',2,'v2/dusk/forest','더듀웨일','v2/dusk/r2/8',0,'붉은 해가 질 때 더듀웨일의 등에 노을빛 구슬이 떠올라요. 첫 파도를 넘은 뒤 두 번째 파도에 대비하세요.'],
 ['영원의 고목',8,'v2/eternal/forest','더듀베일','v2/eternal/8',0,'영원의 고목을 지키는 백룡 더듀베일을 만나세요. 시곗바늘이 한 바퀴 돌면 빛의 결정이 솟아올라요.']
].map(([name,base,bg,boss,art,hue,tip],i)=>[21+i,{name,base,bg:bg+'.webp',boss,art:art+'.webp',hue,tip,hp:4200+i*320}]))

// Three roaming monsters and one mid-boss per forest map.
const timeCreatures=[
 ['듀웨일','whaleFly-v3','whaleStill-v3'],
 ['듀베일','dragonFly-v2','dragonStill-v2'],
 ['더듀웨일','theWhale-v1','theWhale-v1'],
 ['더듀베일','theDragonFly-v2','theDragonStill-v2']
].map(([name,fly,still])=>({name,src:'assets/duvk/'+still,fly:'assets/duvk/'+fly}))
;[[1,2,3,0],[0,3,2,1],[3,0,1,2],[2,1,0,3],[0,1,2,3]].forEach((ids,i)=>{
 newMaps[26+i].mobs=ids.map(j=>timeCreatures[j])
})
newMaps[26].mobs=['듀벨리온','듀아줄','듀레이','듀세이론'].map((name,i)=>{
 const src='v2/garden/'+(i+2)
 return {name,src,fly:src}
})

newMaps[27].mobs=['듀아쿠엔','듀소라','듀비늘','듀리온'].map((name,i)=>{
 const src='v2/brook/'+(i+2)
 return {name,src,fly:src}
})

newMaps[28].mobs=['듀알','듀카본','듀배트','듀블랙혼'].map((name,i)=>{
 const src='v2/noon/'+(i+2)
 return {name,src,fly:src}
})

newMaps[29].mobs=['듀메이론','듀소라게','듀아비르','듀레이아'].map((name,i)=>{
 const src='v2/dusk/r2/'+(i+2)
 return {name,src,fly:src}
})

newMaps[22].mobs=['듀미스트','듀포르네','듀네리스','듀벨'].map((name,i)=>{
 const src='v2/mist22/'+(i+2)
 return {name,src,fly:src}
})

newMaps[30].mobs=['듀실베른','듀비늘갑','듀백익','듀엘크'].map((name,i)=>{
 const src='v2/eternal/'+(i+2)
 return {name,src,fly:src}
})

newMaps[23].mobs=['듀퍼핀','듀루미','듀쉘리','듀앵커'].map((name,i)=>{
 const src='v2/harbor/'+(i+2)
 return {name,src,fly:src}
})

newMaps[25].mobs=['듀네블','듀랜턴','듀체스트','듀앵커'].map((name,i)=>{
 const src='v2/wreck25/'+(i+2)
 return {name,src,fly:src}
})

newMaps[24].mobs=['듀젤린','듀쉘','듀씰','빙갑의 크라벨'].map((name,i)=>{
 const src='v2/trench/'+(i+2)
 return {name,src,fly:src}
})

// Side-scrolling encounters and collection sheets share the same portraits and move names.
const fieldSkills={"0":["세 갈래 내려찍기","주변 내려찍기","새싹 부르기"],
 "1":["뿌리 솟기","숲의 질주","생명의 숨결"],
 "2":["너울 파도","물기둥","소용돌이"],
 "3":["황금 불꽃","낙엽 소용돌이","삼중 돌진"],
 "4":["화염 깃털비","불꽃 폭풍","공중 급강하"],
 "5":["달빛 기둥","별똥별","월식 폭발"],
 "6":["빙주 폭발","눈보라","빙하 돌진"],
 "7":["대해일","촉수 내려찍기","심해 소용돌이"],
 "8":["용암 분출","화산 폭발","대지 균열"],
 "9":["돌풍","바람 칼날","천공의 폭풍"],
 "10":["별빛 파동","심판의 광선","창세의 폭발"],
 "11":["환각 폭발","포자 폭발"],
 "12":["시간 붕괴","시간 정지"],
 "13":["거울 붕괴","반사 광선"],
 "14":["블랙홀","중력 반전"],
 "15":["그림자 기둥","심연 광선","혼돈 폭발"],
 "16":["화염 기둥","화염 폭발","불꽃의 재생"],
 "17":["대지의 지진","절대 방어","바위 낙하"],
 "18":["추적 돌진","칼바람","연속 돌진"],
 "19":["천공의 급강하","깃털 폭격","황금 회오리","신성한 심판"],
 "20":["섬광 이동","연쇄 번개","뇌명의 심판"],
 "24":["빙주 폭발","빙하 해류","해구 돌진"],
 "26":["정원의 해일","하늘 폭포","시간의 소용돌이"],
 "27":["되돌아오는 파도","역류하는 샘","회귀의 소용돌이"],
 "28":["검은 태양","일식의 낙인","흑염 숨결"],
 "29":["두 번 울리는 해일","노을 분수","어제의 잔상"],
 "30":["백룡의 숨결","시계추 낙하","영원의 파동"]}; 
function fieldBossArt(stage){
 const n=Number(stage),folder=['grove','orchardBloom','lotus','ginkgo','ember','moon','frost','sea','lava','aerie','astral'][n]||(n===15?'eclipse':'')
 const path=n===7?'v2/sea/renewal/8.webp':n===8?'v2/lava/renewal/8.webp':n===9?'v2/aerie/renewal/8.webp':newMaps[n]?.art||(folder?'v2/'+folder+'/8.webp':n>=11&&n<=20?'assets/guardians/ancient-'+n+'.webp':'')
 return path?path+'?v='+(n>=36&&n<=40?'teatorSharp1':n>=31&&n<=35?'dugnesSharp2':'field126'):''
}

newMaps[21].mobs=['듀코랄핀','루미앙','소라칸'].map((name,i)=>{const src='v2/reef/'+(i+2);return {name,src,fly:src}})
newMaps[21].mid={name:'산호등 듀거북',src:'v2/reef/5',fly:'v2/reef/5'}

// Shared dungeon health and damage budget. Grade does not change reward multipliers.
function forestFinalHP(stage,difficulty,base){
 const n=Number(stage)
 // Ramp up through Frost, then taper as later stages gain base HP.
 const frostCurve=Math.min(1,Math.max(0,n/6))*Math.pow(.95,Math.max(0,n-6))
 const factor=difficulty==='legend'?4.2*(1+1.6*frostCurve):({easy:.70,normal:1,hero:1.85})[difficulty]||1
 if(n<6)return Math.round(360*1.1**n*factor)
 const raw=base??newMaps[n]?.hp??[600,610,630,660,700,710,730,750,770,800,840,880,920,960,1000][n-6]
 const normal=n<=20?raw*(1.5+1.5*(n-6)/14):raw*.75
 // Ease the transition from the opening six regions to expansion HP.
 // Full base health resumes at region 10. Grade multipliers stay intact.
 const transition=n<9?1-(9-n)*.075:1
 return Math.round(normal*transition*factor)
}
function forestMidHP(stage,difficulty){
 const factor=({easy:.7,normal:1,hero:1.85,legend:4.2})[difficulty]||1
 return Math.round((stage<=20?210*1.1**stage:210*1.1**20*1.06**(stage-20))*factor)
}
// Side-view dungeon balance: use the real route, not the reused scenery/map index.
function forestMobScale(stage){const n=Math.max(0,Math.min(40,Number(stage)||0));return 1.1**Math.min(n,20)*1.065**Math.max(0,n-20)}
function forestEnemyArmor(stage,i,grade){
 const n=Math.max(0,Math.min(40,Number(stage)||0));
 const max=({easy:.055,normal:.10,hero:.135,legend:.17})[grade]||.10;
 return max*(n/40)*(i>=5?1:i===4?.85:i===3?.7:.55)
}
function forestIncomingDamage(points,grade,defense,stage,i,maxHP=Infinity){
 const n=Math.max(0,Math.min(40,Number(stage)||0)),d=Math.max(0,Number(defense)||0);
 const difficulty=({easy:.8,normal:1,hero:2,legend:4})[grade]||1;
 const type=i>=5?(i===8?1.12:1.06):i===4?1.15:i===3?1.08:1;
 const raw=Math.max(0,points)*1.25*(1+n*.025)*difficulty*type;
 if(!raw)return 0;
 // Every defense point contributes, but cannot make enemies harmless.
 const reduced=raw*(1-.58*d/(d+raw*.65))*(grade==='legend'?1.5:1);
 const maxFraction=({easy:.43,normal:.5,hero:.65,legend:.80})[grade]||.5;
 return Math.max(1,Math.min(Math.round(reduced),Math.floor(maxHP*maxFraction)))
}
// A damage budget applies after criticals and is shared by every projectile of a cast.
// An overlevelled adventurer can clear early easy/normal stages faster; high grades
// keep their limits even when gear, collection and evolution bonuses accumulate.
function forestHitFraction(i,grade,skill,level,stage){
 const rules=({
  easy:{mob:[.82,.70,.60],area:.95,mid:.12,final:.085,bossArea:.19},
  normal:{mob:[.50,.40,.34],area:.72,mid:.075,final:.05,bossArea:.10},
  hero:{mob:[.28,.23,.19],area:.47,mid:.04,final:.024,bossArea:.054},
  legend:{mob:[.17,.145,.11],area:.32,mid:.025,final:.014,bossArea:.034}
 })[grade]||{mob:[.50,.40,.34],area:.72,mid:.075,final:.05,bossArea:.10}
 const reference=stage>=36?30+2*(stage-36):stage>=31?20+2*(stage-31):stage<6?5+stage:Math.min(50,5*Math.ceil(stage/5))
 const growth=grade==='easy'||grade==='normal'?1+Math.min(1.5,Math.max(0,level-reference-5)/16):1
 const fraction=i>=5?(skill?rules.bossArea:i===5?rules.mid:rules.final):skill?rules.area:rules.mob[i-2]||rules.mob[0]
 return Math.min(1,fraction*growth)
}
function forestHitCap(max,i,grade,skill,level,stage,hits=1){
 const budget=max*forestHitFraction(i,grade,skill,level,stage);
 return Math.max(1,hits===1?Math.ceil(budget):Math.floor(budget/Math.max(1,hits)))
}

// Mechanical forest region and live routes.
const dugnesPlan = {
  "name": "듀그네스",
  "subtitle": "낡은 기계의 숲",
  "status": "open",
  "level": 20,
  "maps": [
    {
      "name": "고철의 숲",
      "stage": 31,
      "level": 20,
      "boss": "듀기어",
      "status": "open",
      "mobs": [
        {
          "name": "듀러스트",
          "src": "v2/scrap/renewal/2",
          "fly": "v2/scrap/renewal/2",
          "attack": "몸통 박치기"
        },
        {
          "name": "듀리벳",
          "src": "v2/scrap/renewal/3",
          "fly": "v2/scrap/renewal/3",
          "attack": "점프 내려찍기"
        },
        {
          "name": "듀그라크",
          "src": "v2/scrap/renewal/4",
          "fly": "v2/scrap/renewal/4",
          "attack": "에너지 포격"
        }
      ],
      "mid": {
        "name": "듀스카르",
        "src": "v2/scrap/renewal/5",
        "fly": "v2/scrap/renewal/5",
        "attack": "집게팔 내려찍기 · 고철 투척"
      },
      "art": "v2/scrap/renewal/8.webp",
      "bossAttack": "양팔 강타 · 톱니바퀴 발사 · 동력 폭주",
      "routes": [
        {
          "id": "hunt",
          "name": "몬스터 사냥",
          "goal": 20
        },
        {
          "id": "boss",
          "name": "보스 도전",
          "boss": "듀기어",
          "requires": "hunt"
        }
      ]
    },
    {
      "name": "증기의 공장",
      "stage": 32,
      "level": 22,
      "boss": "듀포지",
      "status": "open",
      "mobs": [
        {
          "name": "듀브렌",
          "attack": "증기 분사",
          "src": "v2/steam/renewal/2",
          "fly": "v2/steam/renewal/2"
        },
        {
          "name": "듀파르크",
          "attack": "압축 증기 발사",
          "src": "v2/steam/renewal/3",
          "fly": "v2/steam/renewal/3"
        },
        {
          "name": "듀보르칸",
          "attack": "압력 폭발",
          "src": "v2/steam/renewal/4",
          "fly": "v2/steam/renewal/4"
        }
      ],
      "mid": {
        "name": "듀브라스",
        "attack": "황소 돌진 · 고압 증기",
        "src": "v2/steam/renewal/5",
        "fly": "v2/steam/renewal/5"
      },
      "art": "v2/steam/renewal/8.webp",
      "bossAttack": "화염 분출 · 강철 주먹 · 과열 폭주",
      "routes": [
        {
          "id": "hunt",
          "name": "몬스터 사냥",
          "goal": 20
        },
        {
          "id": "boss",
          "name": "보스 도전",
          "boss": "듀포지",
          "requires": "hunt"
        }
      ]
    },
    {
      "name": "잊혀진 조립소",
      "stage": 33,
      "level": 24,
      "boss": "듀메가톤",
      "status": "open",
      "mobs": [
        {
          "name": "듀메카스",
          "attack": "기계 집게 공격",
          "src": "v2/assembly/2",
          "fly": "v2/assembly/2"
        },
        {
          "name": "듀코르벡",
          "attack": "에너지 방출",
          "src": "v2/assembly/3",
          "fly": "v2/assembly/3"
        },
        {
          "name": "듀발칸",
          "attack": "에너지 포탄",
          "src": "v2/assembly/4",
          "fly": "v2/assembly/4"
        }
      ],
      "mid": {
        "name": "듀갈바르",
        "attack": "쌍열 에너지 포격",
        "src": "v2/assembly/5",
        "fly": "v2/assembly/5"
      },
      "art": "v2/assembly/8.webp",
      "bossAttack": "피스톤 강타 · 연속 타격 · 회전 톱날",
      "routes": [
        {
          "id": "hunt",
          "name": "몬스터 사냥",
          "goal": 20
        },
        {
          "id": "boss",
          "name": "보스 도전",
          "boss": "듀메가톤",
          "requires": "hunt"
        }
      ]
    },
    {
      "name": "멈춰버린 시계탑",
      "stage": 34,
      "level": 26,
      "boss": "듀크로노스",
      "status": "open",
      "mobs": [
        {
          "name": "듀테르나",
          "attack": "시간의 파동",
          "src": "v2/clock/renewal/2",
          "fly": "v2/clock/renewal/2"
        },
        {
          "name": "듀제르크",
          "attack": "태엽 돌진",
          "src": "v2/clock/renewal/3",
          "fly": "v2/clock/renewal/3"
        },
        {
          "name": "듀크로벨",
          "attack": "시계바늘 투사체",
          "src": "v2/clock/renewal/4",
          "fly": "v2/clock/renewal/4"
        }
      ],
      "mid": {
        "name": "듀오르벨",
        "attack": "시간의 뿔 · 황금 충격파",
        "src": "v2/clock/renewal/5",
        "fly": "v2/clock/renewal/5"
      },
      "art": "v2/clock/renewal/8.webp",
      "bossAttack": "진자 낙하 · 시간 왜곡 · 시계바늘 회전",
      "routes": [
        {
          "id": "hunt",
          "name": "몬스터 사냥",
          "goal": 20
        },
        {
          "id": "boss",
          "name": "보스 도전",
          "boss": "듀크로노스",
          "requires": "hunt"
        }
      ]
    },
    {
      "name": "기계듐의 심장",
      "stage": 35,
      "level": 28,
      "boss": "기간틱듀그네브",
      "status": "open",
      "mobs": [
        {
          "name": "듀아르켄",
          "attack": "황금 날개 파동",
          "src": "v2/heart/2",
          "fly": "v2/heart/2"
        },
        {
          "name": "듀레온트",
          "attack": "장갑 돌진",
          "src": "v2/heart/3",
          "fly": "v2/heart/3"
        },
        {
          "name": "듀오르딘",
          "attack": "루비 동력 투사체",
          "src": "v2/heart/4",
          "fly": "v2/heart/4"
        }
      ],
      "mid": {
        "name": "듀아틀라스",
        "attack": "동력 고리 · 왕실 수호자의 돌진",
        "src": "v2/heart/5",
        "fly": "v2/heart/5"
      },
      "art": "v2/heart/8.webp",
      "bossAttack": "강철 양팔 강타 · 붉은 심장 파동 · 동력 과부하 · 심장 폭주",
      "routes": [
        {
          "id": "hunt",
          "name": "몬스터 사냥",
          "goal": 20
        },
        {
          "id": "boss",
          "name": "보스 도전",
          "boss": "기간틱듀그네브",
          "requires": "hunt"
        }
      ],
      "bossPhases": [
        {
          "name": "기본 형태",
          "hpAbove": 70,
          "attacks": [
            "강철 양팔 강타",
            "붉은 심장 파동"
          ]
        },
        {
          "name": "동력 과부하",
          "hpAbove": 30,
          "attacks": [
            "연속 피스톤 강타",
            "동력 코어 파동"
          ]
        },
        {
          "name": "심장 폭주",
          "hpAbove": 0,
          "attacks": [
            "폭주 양팔 강타",
            "심장 충격파"
          ]
        }
      ]
    }
  ]
};

const dugnesFolders=['scrap','steam','assembly','clock','heart'];
dugnesPlan.maps.forEach((m,i)=>{
 newMaps[m.stage]={...m,base:0,bg:'v2/'+dugnesFolders[i]+'/bg-hd.webp',deckTop:[0.7676,0.7812,0.7646,0.7461,0.7256][i],deckFront:[0.8301,0.8545,0.8457,0.832,0.8018][i],hue:0,hp:7600+i*650,tint:['#aa986b','#d29a5c','#8ab9ba','#d7bc76','#ee694b'][i],tip:m.bossAttack,machine:true};
 fieldSkills[m.stage]=m.bossAttack.split(' · ');
 m.routes[0].goal=37;
});

// Teator character preview; shared nature scenery until dedicated landscapes are ready.
const teatorMaps=[
 {
  "stage": 36,
  "name": "이끼의 정원",
  "base": 1,
  "bg": "v2/bloom/forest.webp",
  "hue": 0,
  "hp": 10850,
  "tint": "#a7c572",
  "tip": "이끼의 파동 · 꽃가루 폭발 · 뿌리 강타",
  "boss": "듀모스",
  "art": "v2/teator36/renewal/8.webp",
  "mobs": [
   {
    "name": "듀모슬",
    "attack": "이끼 가루",
    "src": "v2/teator36/renewal/2",
    "fly": "v2/teator36/renewal/2"
   },
   {
    "name": "듀러블",
    "attack": "갑각 강타",
    "src": "v2/teator36/renewal/3",
    "fly": "v2/teator36/renewal/3"
   },
   {
    "name": "듀쏜",
    "attack": "뿔 돌진",
    "src": "v2/teator36/renewal/4",
    "fly": "v2/teator36/renewal/4"
   }
  ],
  "mid": {
   "name": "듀모록",
   "attack": "이끼 뿔 강타 · 뿌리 파동",
   "src": "v2/teator36/renewal/5",
   "fly": "v2/teator36/renewal/5"
  },
  "bossAttack": "이끼의 파동 · 꽃가루 폭발 · 뿌리 강타",
  "routes": [
   {
    "id": "hunt",
    "name": "몬스터 사냥",
    "goal": 37
   },
   {
    "id": "boss",
    "name": "보스 도전",
    "boss": "듀모스",
    "requires": "hunt"
   }
  ]
 },
 {
  "stage": 37,
  "name": "잠들어 있는 유적",
  "base": 1,
  "bg": "assets/earth-temple.webp",
  "hue": 0,
  "hp": 11500,
  "tint": "#c8be86",
  "tip": "고대 룬 충격 · 석문 강타 · 유적의 심판",
  "boss": "듀가르드",
  "art": "v2/teator37/8.webp",
  "mobs": [
   {
    "name": "듀룬",
    "attack": "룬 파동",
    "src": "v2/teator37/2",
    "fly": "v2/teator37/2"
   },
   {
    "name": "듀아르코",
    "attack": "바위 강타",
    "src": "v2/teator37/3",
    "fly": "v2/teator37/3"
   },
   {
    "name": "듀스텔",
    "attack": "석창 찌르기",
    "src": "v2/teator37/4",
    "fly": "v2/teator37/4"
   }
  ],
  "mid": {
   "name": "듀케르베르",
   "attack": "석상 돌진 · 룬 봉인",
   "src": "v2/teator37/5",
   "fly": "v2/teator37/5"
  },
  "bossAttack": "고대 룬 충격 · 석문 강타 · 유적의 심판",
  "routes": [
   {
    "id": "hunt",
    "name": "몬스터 사냥",
    "goal": 37
   },
   {
    "id": "boss",
    "name": "보스 도전",
    "boss": "듀가르드",
    "requires": "hunt"
   }
  ]
 },
 {
  "stage": 38,
  "name": "포자의 심연",
  "base": 1,
  "bg": "assets/mushroom.webp",
  "hue": 0,
  "hp": 12150,
  "tint": "#b7e879",
  "tip": "포자 폭풍 · 균사 파동 · 심연의 확산",
  "boss": "듀마이코스",
  "art": "v2/teator38/8.webp",
  "mobs": [
   {
    "name": "듀스포어",
    "attack": "포자 분출",
    "src": "v2/teator38/2",
    "fly": "v2/teator38/2"
   },
   {
    "name": "듀비트",
    "attack": "갑각 충격",
    "src": "v2/teator38/3",
    "fly": "v2/teator38/3"
   },
   {
    "name": "듀마이셀",
    "attack": "균사 폭발",
    "src": "v2/teator38/4",
    "fly": "v2/teator38/4"
   }
  ],
  "mid": {
   "name": "듀만티스",
   "attack": "균사 낫 · 포자 비",
   "src": "v2/teator38/5",
   "fly": "v2/teator38/5"
  },
  "bossAttack": "포자 폭풍 · 균사 파동 · 심연의 확산",
  "routes": [
   {
    "id": "hunt",
    "name": "몬스터 사냥",
    "goal": 37
   },
   {
    "id": "boss",
    "name": "보스 도전",
    "boss": "듀마이코스",
    "requires": "hunt"
   }
  ]
 },
 {
  "stage": 39,
  "name": "거인의 뿌리",
  "base": 1,
  "bg": "v2/eternal/forest.webp",
  "hue": 0,
  "hp": 12800,
  "tint": "#95b96b",
  "tip": "거인의 뿌리 · 고목 강타 · 숲의 격진",
  "boss": "듀트레온",
  "art": "v2/teator39/8.webp",
  "mobs": [
   {
    "name": "듀루트",
    "attack": "뿌리 덩굴",
    "src": "v2/teator39/2",
    "fly": "v2/teator39/2"
   },
   {
    "name": "듀브람",
    "attack": "나무껍질 강타",
    "src": "v2/teator39/3",
    "fly": "v2/teator39/3"
   },
   {
    "name": "듀로치",
    "attack": "덩굴 휘감기",
    "src": "v2/teator39/4",
    "fly": "v2/teator39/4"
   }
  ],
  "mid": {
   "name": "듀엘도른",
   "attack": "엄니 돌진 · 뿌리 강타",
   "src": "v2/teator39/5",
   "fly": "v2/teator39/5"
  },
  "bossAttack": "거인의 뿌리 · 고목 강타 · 숲의 격진",
  "routes": [
   {
    "id": "hunt",
    "name": "몬스터 사냥",
    "goal": 37
   },
   {
    "id": "boss",
    "name": "보스 도전",
    "boss": "듀트레온",
    "requires": "hunt"
   }
  ]
 },
 {
  "stage": 40,
  "name": "태고의 생명석",
  "base": 1,
  "bg": "v2/garden/canopy.webp",
  "hue": 0,
  "hp": 13450,
  "tint": "#78e9ad",
  "tip": "생명의 심장 · 태고의 격진 · 생명석 폭발",
  "boss": "테라듀모르",
  "art": "v2/teator40/8.webp",
  "mobs": [
   {
    "name": "듀에메르",
    "attack": "생명석 파편",
    "src": "v2/teator40/2",
    "fly": "v2/teator40/2"
   },
   {
    "name": "듀제이드",
    "attack": "수정 돌진",
    "src": "v2/teator40/3",
    "fly": "v2/teator40/3"
   },
   {
    "name": "듀베르드",
    "attack": "비취 날개",
    "src": "v2/teator40/4",
    "fly": "v2/teator40/4"
   }
  ],
  "mid": {
   "name": "듀아우리온",
   "attack": "생명석 급강하 · 비취 파동",
   "src": "v2/teator40/5",
   "fly": "v2/teator40/5"
  },
  "bossAttack": "생명의 심장 · 태고의 격진 · 생명석 폭발",
  "routes": [
   {
    "id": "hunt",
    "name": "몬스터 사냥",
    "goal": 37
   },
   {
    "id": "boss",
    "name": "보스 도전",
    "boss": "테라듀모르",
    "requires": "hunt"
   }
  ]
 }
];
teatorMaps.forEach(m=>{newMaps[m.stage]=m;fieldSkills[m.stage]=m.bossAttack.split(" · ")});
