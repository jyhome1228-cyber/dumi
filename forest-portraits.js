// The same two atlas cells are used by the dungeon list, preview and battle.
const forestNames=['새싹','고목','이슬','황금빛','노을','달빛'];
function forestPair(n,small=false){
 if(n===1)return '<figure role="img" aria-label="블루미와 실바론" class="forest-pair bloom-pair '+(small?'forest-tile':'forest-wide')+'" style="background-image:url(v2/bloom/forest.webp)"></figure>'
 const name=forestNames[n];
 return '<figure role="img" aria-label="'+name+' 듀미와 성장한 '+name+' 튜미" class="forest-pair '+(small?'forest-tile':'forest-wide')+'" style="--cell:'+n%3*50+'% '+Math.floor(n/3)*100+'%;background-image:url(assets/forest-banners/stage-'+n+'.webp)"></figure>'
}
function forestStory(n){if(n===1)return '꽃길을 지키는 블루미를 지나 만개한 숲의 실바론을 만나세요.';
 return forestNames[n]+' 듀미를 쓰러뜨리면 성장한 '+forestNames[n]+' 튜미가 깨어나요.'
}
