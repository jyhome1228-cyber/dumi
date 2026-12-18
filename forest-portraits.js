// The same two atlas cells are used by the dungeon list, preview and battle.
const forestNames=['새싹','고목','이슬','황금빛','노을','달빛'];
function forestPair(n,small=false){
 const name=forestNames[n];
 return '<figure role="img" aria-label="'+name+' 듀미와 성장한 '+name+' 튜미" class="forest-pair '+(small?'forest-tile':'forest-wide')+'" style="--cell:'+n%3*50+'% '+Math.floor(n/3)*100+'%;background-image:url(assets/forest-banners/stage-'+n+'.webp)"></figure>'
}
function forestStory(n){
 return forestNames[n]+' 듀미를 쓰러뜨리면 성장한 '+forestNames[n]+' 튜미가 깨어나요.'
}
