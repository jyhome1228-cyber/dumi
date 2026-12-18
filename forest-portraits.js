// The same two atlas cells are used by the dungeon list, preview and battle.
const forestNames=['새싹','고목','이슬','황금빛','노을','달빛'];
function forestPair(n,small=false){
 if(n===4)return '<figure role="img" aria-label="단풍이와 노을새 아리아" class="forest-pair bloom-pair sunset-pair '+(small?'forest-tile':'forest-wide')+'" style="background-image:url(v2/sunset/forest.webp)"></figure>'
 if(n===3)return '<figure role="img" aria-label="은행부엉과 금여우 루아" class="forest-pair bloom-pair gold-pair '+(small?'forest-tile':'forest-wide')+'" style="background-image:url(v2/gold/forest.webp)"></figure>'
 if(n===2)return '<figure role="img" aria-label="물토리와 미르엘" class="forest-pair bloom-pair dew-pair '+(small?'forest-tile':'forest-wide')+'" style="background-image:url(v2/dew/forest.webp)"></figure>'
 if(n===1)return '<figure role="img" aria-label="블루미와 실바론" class="forest-pair bloom-pair '+(small?'forest-tile':'forest-wide')+'" style="background-image:url(v2/bloom/forest.webp)"></figure>'
 const name=forestNames[n];
 return '<figure role="img" aria-label="'+name+' 듀미와 성장한 '+name+' 튜미" class="forest-pair '+(small?'forest-tile':'forest-wide')+'" style="--cell:'+n%3*50+'% '+Math.floor(n/3)*100+'%;background-image:url(assets/forest-banners/stage-'+n+'.webp)"></figure>'
}
function forestStory(n){if(n===4)return '단풍이가 꼬리를 휘두르자 동백꽃이 흩날려요. 노을 너머로 아리아의 불꽃 깃털이 쏟아져요.';if(n===3)return '은행부엉이 날개를 펼치면 황금빛 잎이 쏟아져요. 낙엽 너머로 금여우 루아의 꼬리 셋이 보여요.';if(n===2)return '연잎 사이로 물토리가 뛰어올라요. 폭포 너머에선 미르엘이 꼬리로 파도를 일으켜요.';if(n===1)return '꽃길을 지키는 블루미를 지나 만개한 숲의 실바론을 만나세요.';
 return forestNames[n]+' 듀미를 쓰러뜨리면 성장한 '+forestNames[n]+' 튜미가 깨어나요.'
}
