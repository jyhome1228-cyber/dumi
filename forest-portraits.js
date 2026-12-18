// The same two atlas cells are used by the dungeon list, preview and battle.
const forestNames=['새싹','고목','이슬','황금빛','노을','달빛'];
function forestPair(n,small=false){
 if(n===5)return '<figure role="img" aria-label="듀녹티스와 듀루나리스" class="forest-pair bloom-pair moon-pair '+(small?'forest-tile':'forest-wide')+'" style="background-image:url(v2/moon/forest.webp)"></figure>'
 if(n===4)return '<figure role="img" aria-label="듀단비와 듀아리아" class="forest-pair bloom-pair sunset-pair '+(small?'forest-tile':'forest-wide')+'" style="background-image:url(v2/sunset/forest.webp)"></figure>'
 if(n===3)return '<figure role="img" aria-label="듀오르비스와 듀아우렐" class="forest-pair bloom-pair gold-pair '+(small?'forest-tile':'forest-wide')+'" style="background-image:url(v2/gold/forest.webp)"></figure>'
 if(n===2)return '<figure role="img" aria-label="듀플로아와 듀미르엘" class="forest-pair bloom-pair dew-pair '+(small?'forest-tile':'forest-wide')+'" style="background-image:url(v2/dew/forest.webp)"></figure>'
 if(n===1)return '<figure role="img" aria-label="듀블리에와 듀실바론" class="forest-pair bloom-pair '+(small?'forest-tile':'forest-wide')+'" style="background-image:url(v2/bloom/forest.webp)"></figure>'
 if(n===0)return '<figure role="img" aria-label="듀모르와 듀포레온" class="forest-pair bloom-pair grove-pair '+(small?'forest-tile':'forest-wide')+'" style="background-image:url(v2/forest.webp)"></figure>'
 const name=forestNames[n];
 return '<figure role="img" aria-label="'+name+' 듀미와 성장한 '+name+' 튜미" class="forest-pair '+(small?'forest-tile':'forest-wide')+'" style="--cell:'+n%3*50+'% '+Math.floor(n/3)*100+'%;background-image:url(assets/forest-banners/stage-'+n+'.webp)"></figure>'
}
function forestStory(n){if(n===0)return '이끼를 뒤집어쓴 듀모르가 숲길을 막고 있어요. 듀모르를 지나면 등에 나무를 키우는 듀포레온이 기다려요.';if(n===5)return '듀녹티스가 날개를 펼치자 숲에 초음파가 울려요. 듀루나리스의 뿔 사이로 달이 차오르면 월식이 시작돼요.';if(n===4)return '듀단비가 꼬리를 휘두르자 동백꽃이 흩날려요. 노을 너머로 듀아리아의 불꽃 깃털이 쏟아져요.';if(n===3)return '듀오르비스가 날개를 펼치면 황금빛 잎이 쏟아져요. 낙엽 너머로 듀아우렐의 꼬리 셋이 보여요.';if(n===2)return '연잎 사이로 듀플로아가 뛰어올라요. 폭포 너머에선 듀미르엘이 꼬리로 파도를 일으켜요.';if(n===1)return '꽃길을 지키는 듀블리에를 지나 만개한 숲의 듀실바론을 만나세요.';
 return forestNames[n]+' 듀미를 쓰러뜨리면 성장한 '+forestNames[n]+' 튜미가 깨어나요.'
}
