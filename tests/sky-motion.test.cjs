const assert=require('node:assert/strict'),{test}=require('node:test');
const motion=require('../sky-motion.js');
test('all five original enemy IDs have all eight source poses within the atlas',()=>{
 assert.deepEqual(motion.ids,[2,3,4,5,8]);
 for(const id of motion.ids)for(const name of motion.names){
  const [x,y,w,h,ax,ay,face]=motion.frames[id][name];
  assert.ok(x>=0&&y>=0&&w>0&&h>0&&x+w<=2560&&y+h<=1280);
  assert.ok(ax>=0&&ax<=w&&ay>=0&&ay<=h+5&&[-1,0,1].includes(face));
 }
});
test('existing gameplay state determines appearance, not vice versa',()=>{
 const t=10,base={hp:100,i:3};
 for(const [state,defeated,expected] of [
  [{},false,'idle'],[{moving:.7},false,'move'],[{moving:.7,lift:30},false,'jump'],
  [{hit:11,moving:1},false,'hit'],[{impact:11},false,'attack'],[{contactFX:9.9},false,'attack'],
  [{wind:11,rush:12},false,'skill'],[{rush:11},false,'attack'],[{slam:12},false,'skill'],
  [{},true,'celebrate'],[{hp:0},true,'down'],
 ])assert.equal(motion.pose({...base,...state},t,defeated),expected);
});
