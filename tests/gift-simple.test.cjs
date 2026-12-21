const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const game=fs.readFileSync('game.js','utf8');
const source=game.slice(game.indexOf('function onlineClock('),game.indexOf('let onlineTick='));
function harness(status,{daily=true,missions=2,busy=false}={}){
 const elements={};
 function el(){return {style:{},dataset:{},classList:{toggle(){}},setAttribute(k,v){this[k]=v},textContent:'',disabled:false}}
 for(const name of ['onlineRewardOpen','onlineGiftCard','claimOnlineGift','onlineNext','onlineTotal','onlineRewardSlots','giftReadySummary','giftOpen'])elements[name]=el();
 for(const name of ['onlineRewardOpen','onlineGiftCard']){
  const label=el(),fill=el();fill.parentElement=el();
  elements[name].querySelector=s=>s==='.online-label'?label:fill;
  elements[name].fill=fill;
 }
 const ctx={hasMemberAccess:()=>true,DumiRecords:{giftBP:require("../records.js").giftBP,onlineStatus:()=>status,dailyAvailable:()=>daily},records:{},readyMissions:()=>missions,giftBusy:busy,$:id=>elements[id]};
 vm.createContext(ctx);vm.runInContext(source+'\nupdateOnlineUI()',ctx);return {ctx,elements}
}
test('inbox counts each available reward and displays cumulative progress consistently',()=>{
 const {elements}=harness({total:1320,progress:1320,claimed:0,earned:0,readyCount:0,complete:false});
 assert.equal(elements.giftReadySummary.textContent,'받을 보상 3개');
 assert.equal(elements.onlineGiftCard.fill.style.width,1320/7200*100+'%');
 assert.equal(elements.onlineGiftCard.fill.parentElement['aria-valuenow'],1320);
 assert.equal(elements.onlineRewardOpen.fill.style.width,1320/1800*100+'%');
 assert.equal(elements.claimOnlineGift.disabled,true);
 assert.equal(elements.onlineNext.textContent,'다음 보상까지 08:00');
 assert.equal(elements.onlineTotal.textContent,'누적 22:00 / 120:00');
});
test('earned online reward is actionable; claimed and busy states remain locked',()=>{
 let {elements}=harness({total:3600,progress:1800,claimed:1,earned:2,readyCount:1,complete:false});
 assert.equal(elements.claimOnlineGift.disabled,false);
 assert.match(elements.onlineRewardSlots.innerHTML,/received/);
 assert.match(elements.onlineRewardSlots.innerHTML,/ready/);
 ({elements}=harness({total:7200,progress:1800,claimed:4,earned:4,readyCount:0,complete:true},{daily:false,missions:0}));
 assert.equal(elements.claimOnlineGift.textContent,'수령 완료');
 assert.equal(elements.giftReadySummary.textContent,'받을 보상 없음');
 ({elements}=harness({total:1800,progress:1800,claimed:0,earned:1,readyCount:1,complete:false},{busy:true}));
 assert.equal(elements.claimOnlineGift.disabled,true);
});
test('all existing claim and mission navigation actions are retained',()=>{
 const gift=game.slice(game.indexOf('function renderGift(){'),game.indexOf('// The abyss uses'));
 assert.match(gift,/id="claimGift"/);assert.match(gift,/id="claimOnlineGift"/);
 assert.match(gift,/id="missionOpen"/);assert.match(gift,/DumiSave.claimOnlineReward/);
 assert.match(gift,/DumiSave.claimDailyReward/);assert.match(gift,/aria-valuemax="7200"/);
});
