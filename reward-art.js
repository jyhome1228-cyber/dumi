// Stable reward art IDs follow the existing stage and hidden raid numbers.
(function(root){
 const ids={machine:21,giant:22,liquid:23,abyss:24,soul:25,fruit:26,ticket:27,shard:28,bp:29};
 const icon=key=>'assets/rewards/'+(ids[key]||Number(key))+'.webp';
 root.rewardIcon=icon;
 const relics={};
 for(let n=6;n<=24;n++)relics[n]=icon(n);
 relics.abyss=icon('abyss');
 root.DumiRelicArt=relics;
 root.DumiDuvkItems={...root.DumiDuvkItems,ticket:icon('ticket'),shard:icon('shard')};
})(window);
