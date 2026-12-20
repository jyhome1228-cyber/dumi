// Positions are foot anchors in local CSS pixels. Map coordinates follow center/cover.
function arenaFloor(u,v,back,corner=32){
 const edge=Math.abs(u-800)/752;
 return edge<=1&&v>=back+54*edge**6&&v<=866-corner*edge**6
}
function villageTerrain(w,h,size,blocks,bounds=null,combat=false){
 const scale=Math.max(w/1672,h/941),r=size*.32;
 // Top edge of the clearing, including tree roots, rocks and pond.
 const edge=[[0,.62],[.13,.53],[.23,.44],[.24,.36],[.26,.32],[.36,.285],[.49,.27],[.62,.225],[.66,.33],[.76,.34],[.8,.325],[.94,.345],[1,.39]];
 function free(x,y){
  if(bounds)return bounds(x,y);
  if(x<r||x>w-r||y<size*.88||y>h-7)return false;
  const v=.5+(y-h/2-r*.35)/(941*scale);
  for(const dx of [-r,0,r]){
   const u=.5+(x+dx-w/2)/(1672*scale);
   if(combat){
    if(!arenaFloor(x,y,0,42))return false
   }else if(u<.07||u>.93||v>.92||v>.83&&(u<.18||u>.74)||v>.69&&u>.87)return false;
   for(let i=1;i<edge.length;i++){
    if(u>edge[i][0])continue;
    const [a,b]=edge[i-1],[c,d]=edge[i];
    if(v<b+(u-a)*(d-b)/(c-a))return false;
    break;
   }
  }
  return !blocks.some(([l,t,right,b])=>x>l-r&&x<right+r&&y>t&&y<b);
 }
 function clear(x,y,a,b){
  const steps=Math.ceil(Math.hypot(a-x,b-y)/4);
  for(let i=1;i<=steps;i++)if(!free(x+(a-x)*i/steps,y+(b-y)*i/steps))return false;
  return true;
 }
 const step=Math.max(7,Math.round(w/120)),cols=Math.ceil(w/step),rows=Math.ceil(h/step);
 const cells=new Uint8Array(cols*rows),point=i=>[i%cols*step,Math.floor(i/cols)*step];
 for(let i=0;i<cells.length;i++)cells[i]=+free(...point(i));
 // Static terrain. Reuse verified grid edges between pursuers.
 const adjacent=[],prev=new Int32Array(cells.length);
 function neighbors(i,u,v){
  if(adjacent[i])return adjacent[i];
  const links=[];
  for(const j of [i-1,i+1,i-cols,i+cols]){
   if(cells[j]&&clear(u,v,...point(j)))links.push(j)
  }
  return adjacent[i]=links
 }
 function nearest(x,y){
  const cx=Math.round(x/step),cy=Math.round(y/step);
  if(cx>=0&&cx<cols&&cells[cy*cols+cx])return cy*cols+cx;
  let best=-1,dist=Infinity;
  for(let i=0;i<cells.length;i++)if(cells[i]){
   const [a,b]=point(i),d=(a-x)**2+(b-y)**2;
   if(d<dist){dist=d;best=i}
  }
  return best;
 }
 // Flood only reachable grass, then remove intermediate corners with direct sight.
 function route(x,y,a,b){
  if(free(a,b)&&clear(x,y,a,b))return [[a,b]];
  const start=nearest(x,y),queue=[start];prev.fill(-1);
  if(start<0||!clear(x,y,...point(start)))return [];
  prev[start]=start;
  let best=start,dist=Infinity;
  for(const i of queue){
   const [u,v]=point(i),d=(u-a)**2+(v-b)**2;
   if(d<dist){dist=d;best=i}
   if(d<step*step/2)break;
   for(const j of neighbors(i,u,v))if(prev[j]===-1){
    prev[j]=i;queue.push(j)
   }
  }
  const path=[];
  for(let i=best;;i=prev[i]){path.push(point(i));if(i===start)break}
  const result=[];
  for(let k=path.length-1;k>=0;){
   let next=0;while(next<k&&!clear(x,y,...path[next]))next++;
   [x,y]=path[next];result.push([x,y]);k=next-1
  }
  return result;
 }
 return {free,clear,route,spawn(x,y){const i=nearest(x,y);return i<0?null:point(i)}};
}
// Always mount the current side-scrolling village; never restore the retired 2.5D village.
function mountVillage(world,images,active,party){
 DumiTown.mount(world,images,party);
 return mountStreet(world,images,active,party)
}

// Side-view main village. All destinations delegate to the existing account-aware buttons.

// Draw the selected permanent job from the existing 1120x560 lineup.
function streetPortrait(form){return Promise.resolve(DumiCollection.image(form,1))}
let streetPosition=.5;
const VillageMissions=(()=>{
 const stories=[["성장의 숲","듀베리","두 번 열린 열매에 묶인 실을 따라간다"],["이슬의 숲","듀플로","마르지 않는 이슬에서 시곗바늘을 발견한다"],["황금빛 숲","듀로","낙엽이 거슬러 오르는 길을 조사한다"],["노을의 숲","듀베리","어제의 배달 표식을 찾는다"],["달빛의 숲","듀루나","첫 기록에서 사라진 하루를 확인한다"],["서리의 설산","듀로","눈밭에 겹쳐 찍힌 발자국을 쫓는다"],["물빛 심해","듀플로","얼음 속에 갇힌 물살을 깨운다"],["불꽃의 협곡","듀베리","열기에 드러난 배달지 이름을 읽는다"],["구름의 왕국","듀로","구름 위에 비친 길을 그린다"],["별빛의 성역","듀루나","별자리의 빈칸을 지도에 옮긴다"],["환각의 버섯숲","듀플로","포자 속에서 진짜 길을 가려낸다"],["시간의 사막","듀로","멈춘 모래시계의 방향을 확인한다"],["거울의 미궁","듀베리","거울에만 보이는 열매를 찾는다"],["무중력의 균열","듀루나","떠다니는 바늘을 별빛으로 맞춘다"],["태초의 어둠","듀루나","반복의 시작이 된 그림자를 기록한다"],["영원의 불꽃","듀베리","꺼지지 않는 등불을 빌린다"],["대지의 신전","듀플로","뿌리에 새겨진 고대 문양을 읽는다"],["폭풍의 황야","듀로","바람을 거슬러 제단을 찾는다"],["천공의 제단","듀루나","문양에 등불을 비춘다"],["뇌명의 성전","듀로","천둥이 가리킨 바닷길을 그린다"],["산호빛 여울","듀플로","산호에 남은 물때를 살핀다"],["물안개 해협","듀로","같은 신호를 반복하는 등대를 찾는다"],["침몰한 항구","듀베리","도착하지 못한 화물의 주인을 찾는다"],["빙하 해구","듀플로","얼어붙은 항해일지를 녹인다"],["심연의 난파선","듀루나","일지에서 시계의 출발지를 읽는다"],["고래의 정원","듀루나","고래가 기억한 시간을 듣는다"],["거꾸로 흐르는 개울","듀플로","역류의 시작점을 찾는다"],["멈춰 선 정오","듀로","그림자가 사라진 자리를 표시한다"],["어제의 노을","듀베리","첫 열매의 배달 시간을 확인한다"],["영원의 고목","듀루나","나이테 속에서 기계 소리를 듣는다"]]
 const names=['듀베리','듀플로','듀로','듀루나']
 const period=(now=Date.now())=>{
  const d=new Date(now+32400000),day=d.toISOString().slice(0,10)
  d.setUTCDate(d.getUTCDate()-(d.getUTCDay()+6)%7)
  return [day,d.toISOString().slice(0,10)]
 }
 function state(r,now){
  const q=r.villageMissions??={index:0,active:false,count:0}
  if(!q.stageGoals){if(q.index%2&&q.active)q.count=Number(q.count>=10+5*Math.floor(q.index/20));q.stageGoals=true}
  for(const [i,key] of period(now).entries()){
   const k=i?'week':'day'
   if(q[k]?.key!==key)q[k]={key,wins:0,kills:0,claimed:0}
  }
  return q
 }
 function ensureFirst(r,storage){
  if(r.firstForestQuest!=null||DumiRecords.journey(r).total!==0||r.totalRuns||r.runs?.length||r.clears||r.clearedStages||DumiRecords.clearedCount(r)||DumiRecords.stageCleared(r,0)||r.villageMissions?.index)return false
  const copy={...r,firstForestQuest:'active'}
  if(!DumiRecords.save(storage,copy))return false
  Object.assign(r,copy)
  return true
 }
 function list(r,now){
  const q=state(r,now),level=DumiRecords.journey(r).level,rows=[]
  if(['active','done'].includes(r.firstForestQuest)){
   rows.push({id:'firstForest',owner:0,stage:0,tag:'첫 퀘스트 · 듀미',title:'초보자의 숲 한 번 모험하기',hint:'초보자의 숲 사냥 던전에 도전하세요. 모험을 마치면 완료돼요. 중간에 나가면 다시 도전해야 해요.',goal:1,count:Number(r.firstForestQuest==='done'),active:true,bp:100})
  }else if(q.index<Math.min(60,level)*2){
   const lv=1+Math.floor(q.index/2),stage=(lv-1)%30+1,[map,npc,line]=stories[stage-1]
   const second=q.index%2,owner=second?(names.indexOf(npc)+1)%4:names.indexOf(npc)
   const difficulty=second&&lv%5===0?(lv%10?'hero':'legend'):null,goal=second?1:lv>30?2:1
   const known=!second&&lv<=30&&DumiRecords.stageCleared(r,stage)
   rows.push({id:'story:'+q.index,owner,stage,tag:'Lv.'+lv+' · '+(second+1)+'/2 · '+names[owner],
    difficulty,title:(difficulty?'특수 의뢰 · ':'')+'STAGE '+stage+' · '+map+(difficulty?(difficulty==='hero'?' 히어로':' 레전드')+' 1회 도전':' '+goal+'회 클리어'),
    hint:difficulty?'승리 또는 패배 시 인정돼요. 중도 이탈은 제외돼요.':second?'수락 후 이 던전을 한 번 더 클리어하세요.':line,
    goal,count:known?goal:q.count,active:q.active,bp:second?150:stage%5?300:1000})
  }
  for(const k of ['day','week']){
   const weekly=k==='week',p=q[k]
   for(const [bit,stat,goal,bp,title] of [[1,'wins',weekly?12:2,weekly?1800:400,'던전 완료'],[2,'kills',weekly?250:40,weekly?1200:300,'몬스터 처치'],[4,'forges',weekly?3:1,weekly?900:200,'듐임팩터 강화 시도']]){
    rows.push({id:k+p.key+bit,owner:bit===4?3:(weekly?2:0)+bit-1,p,bit,tag:weekly?'위클리':'데일리',title,goal,bp,count:p[stat]||0,active:true,paid:!!(p.claimed&bit)})
   }
  }
  for(const x of rows){
   const pct=x.p?(x.id.startsWith('week')?15:5):x.difficulty?15:10
   x.xp=Math.min(DumiRecords.stepXP*pct/100,59*DumiRecords.stepXP-DumiRecords.journey(r).total)
  }
  return rows
 }
 function run(r,s,result,now){
  if(!['cleared','dead','hunt'].includes(result)||s.fieldSession||!(s.mapStage>=0&&s.mapStage<=30))return
  const q=state(r,now),wins=Number(result==='cleared'),kills=Math.max(0,Math.floor(s.kills||0))
  for(const p of [q.day,q.week]){p.wins+=wins;p.kills+=kills}
  if(r.firstForestQuest==='active'&&Number(s.mapStage)===0)r.firstForestQuest='done';
  const row=list(r,now)[0]
  if(!s.hunting&&q.active&&row.id.startsWith('story:')&&row.stage===Number(s.mapStage)&&(!row.difficulty||row.difficulty===s.difficulty))q.count=Math.min(row.goal,q.count+(row.difficulty?1:wins))
 }
 function act(r,id,storage,now){
  const row=list(r,now).find(x=>x.id===id)
  if(!row||row.paid)return false
  const copy={...r,villageMissions:JSON.parse(JSON.stringify(r.villageMissions))}
  const q=copy.villageMissions
  if(!row.active)q.active=true
  else{
   if(row.count<row.goal)return false
   if(id==='firstForest'){
    copy.firstForestQuest='claimed'
    copy.fieldBag={...r.fieldBag};copy.fieldSeen={...r.fieldSeen}
    DumiRecords.addItem(copy,'rareGem1',1)
    if(!DumiGrowth.read(r,'0',Number(r.forestWins?.[0])||0).owned){
     copy.guardianRosterV2={...r.guardianRosterV2,'0':{...r.guardianRosterV2?.[0],wild:false,summoned:true,xp:0,bond:0,awake:false}}
    }
   }
   else if(row.p)q[id.startsWith('week')?'week':'day'].claimed|=row.bit
   else {q.index++;q.active=false;q.count=0}
   copy.bp+=row.bp
   copy.journeyXP=DumiRecords.journey(r).total+row.xp
  }
  if(!DumiRecords.save(storage,copy))return false
  Object.assign(r,copy)
  return true
 }
 // Completed missions outrank new missions; active, unfinished missions stay dim.
 function indicator(rows,owner){
  const tasks=rows.filter(x=>x.owner===owner&&!x.paid);
  const done=tasks.find(x=>x.active&&x.count>=x.goal);
  if(done)return {task:done,status:'complete'};
  const fresh=tasks.find(x=>!x.active||x.id==='firstForest');
  if(fresh)return {task:fresh,status:'new'};
  return tasks.length?{task:tasks[0],status:'progress'}:null
 }
 return {run,list,act,indicator,ensureFirst}
})()

// Only actionable tasks are shown, not general affordability or automatic evolution.
function townMenuAlerts(r,album={scrolls:0,exchanges:0}){
 const stats=DumiStats.points(r).left;
 const guardians=Array.from({length:36},(_,id)=>DumiGuardians.info(r,id)).filter(Boolean);
 const exchange=guardians.filter(g=>g.pieces>=g.need).length;
 return {
  stats:{n:stats,description:'배분할 스탯 포인트'},
  draw:{n:album.scrolls+exchange,description:'소환할 수 있는 몬스터 및 보스'},
  bosses:{n:exchange,description:'전리품 교환 가능한 보스'},
  album:{n:album.exchanges,description:'재료로 교환 가능한 몬스터'}
 };
}
function mountStreet(world,images,active,party){
 const host=document.createElement('div');
 host.style.cssText='display:block!important;position:absolute!important;inset:0!important;z-index:100!important;width:100%!important;height:100%!important;pointer-events:auto!important;overflow:hidden!important';
 const root=host.attachShadow({mode:'open'});
 const touchQuery=window.matchMedia('(pointer:coarse), (any-pointer:coarse) and (hover:none)');
 const tabletTouch=/iPad/i.test(navigator.userAgent)||(/Mac/i.test(navigator.platform||navigator.userAgent)&&navigator.maxTouchPoints>1);
 const forceTouch=new URLSearchParams(location.search).get('touch')==='1';
 const syncVillageControls=()=>host.toggleAttribute('data-touch-controls',forceTouch||tabletTouch||touchQuery.matches);
 syncVillageControls();
 const doors=[[.106,'의뢰 게시판','missions'],[.284,'스탯','stats'],[.5,'던전 탐험','chooseStage'],[.709,'보스 도감','hubBoss'],[.905,'선물함','lobbyGift']];
 const hero=DumiRecords.journey(records);
 const xp=hero.level===60?100:parseFloat(hero.pct),nextJob=[20,40,60][hero.form];
 const emblems=[
 'M2 5L9 2 15 5 22 2V19L15 22 9 19 2 22Z M9 2V19 M15 5V22',
 'M6 9V6Q12 0 18 6V9 M4 9L20 9 22 19 19 22H5L2 19Z M12 12L15 15 12 18 9 15Z',
 'M12 21V12 M12 15Q3 16 2 6Q11 5 12 15 M12 12Q12 3 22 3Q22 13 12 12 M6 21H18',
 'M3 20V13H7V20Z M10 20V8H14V20Z M17 20V3H21V20Z',
 'M12 2L15 9 22 12 15 15 12 22 9 15 2 12 9 9Z M4 3V7 M2 5H6 M20 17V21 M18 19H22',
 'M2 6L7 11 12 3 17 11 22 6 19 17H5Z M6 21H18 M12 11V13',
 'M12 7Q7 3 2 5V20Q7 18 12 22Q17 18 22 20V5Q17 3 12 7V22 M5 10L9 11 M5 14L9 15 M15 11L19 10 M15 15L19 14'
 ];
 emblems.push('M3 10H21V21H3Z M2 6H22V10H2Z M12 6V21 M12 6C1 6 7 -3 12 6C17 -3 23 6 12 6')
 emblems.splice(6,0,'M12 2L20 8 17 17 12 22 7 17 4 8Z M4 8H20 M12 2L9 8 12 22 15 8Z M2 17H5 M19 17H22')
 function emblem(i){return '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+emblems[i]+'"/></svg>'}
 const quick=[['chooseStage','던전'],['bag','아이템'],['jobs','전직'],['stats','스탯'],['draw','소환'],['bosses','보스 도감'],['impact','듐임팩터'],['album','몬스터 도감'],['luck','뽑기']];
 root.innerHTML=`<style>
${document.getElementById('fortune-close-skin')?.textContent || ''}

 :host{font:700 15px Pretendard,system-ui,sans-serif;color:#fff6d4;letter-spacing:-.03em;touch-action:none;user-select:none}
 *{box-sizing:border-box}button{cursor:pointer;font:inherit;color:inherit;letter-spacing:inherit;border:1px solid #e3c37c;border-radius:10px;background:linear-gradient(#1b5346f7,#082f29f7);box-shadow:inset 0 0 0 2px #ffffff14,0 3px 8px #162a2855;padding:10px 16px;min-height:42px;white-space:nowrap}
 button:hover,button:focus-visible,.near{color:#fff4bf;background:linear-gradient(#0e995f,#07583c);outline:2px solid #ffe39c;outline-offset:1px}
 .view,.scene,.sky,.shade{position:absolute;inset:0;overflow:hidden}
 .view{background:#234f34 url('assets/village/canopy.webp?v=sideview1') center/cover no-repeat}.scene{inset:auto;top:0;left:0;will-change:transform}
 .sky{width:100%;height:100%;pointer-events:none;image-rendering:auto;filter:none}
 .shade{pointer-events:none;background:linear-gradient(#04261e4a,transparent 17%,transparent 81%,#04281ed9)}
 .door{position:absolute;top:49%;transform:translate(-50%,-100%);border-radius:24px;font-size:clamp(13px,1.2vw,18px)}
 .door:after{content:'';position:absolute;left:50%;top:100%;margin-left:-7px;border:7px solid transparent;border-top-color:#f6da8a}
 .door.near{top:46%}.door.near:before{content:'✦ ';color:#ffdb74}
 .actor,.shadow{position:absolute;top:80%;left:0;transform:translate(-50%,-100%);padding:0;background:none!important;border:0;outline:none!important;box-shadow:none;aspect-ratio:1}
 .actor img{position:absolute;inset:0;width:100%;height:100%;object-fit:contain;pointer-events:none}
 .shadow{background:#36231354!important;filter:blur(3px);height:1.8%;border-radius:50%}
 .actor .town-level-up{position:absolute;inset:0;z-index:5;isolation:isolate;pointer-events:none;overflow:visible;color:#fff8cb}
 .actor .town-level-up .level-beam{position:absolute;z-index:-1;bottom:0;left:50%;width:175%;height:330%;transform:translateX(-50%);background:linear-gradient(0deg,#f8d36a77,transparent 87%);clip-path:polygon(38% 0,62% 0,100% 100%,0 100%);filter:drop-shadow(0 0 12px #ffed9a);animation:townBeam 2.35s ease-out both}
 .actor .town-level-up .level-ring{position:absolute;z-index:-1;bottom:-6%;left:50%;width:174%;height:32%;border:2px solid #fff1aa;border-radius:50%;box-shadow:0 0 13px #ffe78b,inset 0 0 13px #fbde8f;animation:townRing 2.35s ease-out both}
 .actor .town-level-up .level-caption{position:absolute;bottom:116%;left:50%;width:max-content;max-width:72vw;display:grid;gap:3px;text-align:center;transform:translateX(-50%);animation:townRise 2.35s cubic-bezier(.18,.72,.22,1) both;text-shadow:0 2px 2px #17382b,0 0 12px #684a1b}
 .level-caption b{font-size:clamp(24px,3.6vw,42px);letter-spacing:-.04em;font-weight:950;color:#ffe3a1;line-height:1.05;-webkit-text-stroke:.6px #835a2b}
 .level-caption strong{font-size:clamp(15px,2vw,22px);color:#fffdf0;line-height:1.3}
 .level-caption small{font-size:clamp(11px,1.2vw,14px);color:#fff0b4;font-weight:800}
 .actor .town-level-up .level-spark{position:absolute;left:50%;bottom:25%;color:#fff0a5;filter:drop-shadow(0 0 5px #fff6c4);font-size:16px;animation:townSpark 1.2s ease-out both;animation-delay:var(--delay)}
 .actor.level-celebrating img{filter:drop-shadow(0 0 11px #ffe5a0);animation:townHeroGlow 2.3s ease-out both}
 @keyframes townBeam{0%{opacity:0;scale:.55 .1}18%{opacity:1;scale:1 1}65%{opacity:.7}100%{opacity:0;scale:1.1 1}}
 @keyframes townRing{0%{opacity:0;transform:translateX(-50%) scale(.4)}25%{opacity:1;transform:translateX(-50%) scale(1)}100%{opacity:0;transform:translateX(-50%) scale(1.65)}}
 @keyframes townRise{0%{opacity:0;transform:translate(-50%,30px) scale(.6)}20%{opacity:1;transform:translate(-50%,-12px) scale(1.08)}34%,75%{opacity:1;transform:translate(-50%,-18px) scale(1)}100%{opacity:0;transform:translate(-50%,-45px) scale(.97)}}
 @keyframes townSpark{0%{opacity:0;transform:translate(0,0) scale(.4)}20%{opacity:1}100%{opacity:0;transform:translate(var(--dx),var(--dy)) scale(.6)}}
 @keyframes townHeroGlow{0%,100%{filter:none}20%,45%{filter:drop-shadow(0 0 13px #fff0a7) brightness(1.3)}}
 @media(prefers-reduced-motion:reduce){.actor .town-level-up :is(.level-beam,.level-ring,.level-spark),.actor.level-celebrating img{animation:none!important}.actor .town-level-up .level-caption{animation:none!important}.actor .town-level-up :is(.level-beam,.level-ring,.level-spark){display:none}}
 .actor output{position:absolute;top:-20%;left:50%;transform:translateX(-50%);text-shadow:0 2px 3px #14201c;font-size:20px}
 header,footer,.move{position:absolute;display:flex;gap:7px;align-items:center}
 header{inset:15px 16px auto;justify-content:space-between}header div{display:flex;gap:6px}
 footer{bottom:14px;left:50%;transform:translateX(-50%);padding:5px;background:#07352bc9;border:1px solid #c8ab68;border-radius:14px}
 footer button{background:transparent;border:none;box-shadow:none;padding:8px 13px}
 .move{bottom:14px;left:16px}.move button{padding:6px;min-width:44px;font-size:18px}
 .enter{position:absolute;right:16px;bottom:14px;background:linear-gradient(#14a76b,#006743);border:2px solid #fdda82;min-width:136px}
 .light{position:absolute;left:50%;top:57%;width:7%;height:19%;transform:translate(-50%,-50%);background:radial-gradient(#ccfff6a8,transparent 70%);animation:shine 2.5s ease-in-out infinite alternate;pointer-events:none}
 .seed{position:absolute;pointer-events:none;animation:drift 6s infinite alternate ease-in-out;color:#fffac6;text-shadow:0 0 6px gold}
 @keyframes drift{to{translate:42px -55px;opacity:.1}}@keyframes shine{to{opacity:.2}}
 @media(max-width:1040px){footer button:nth-child(4),footer button:nth-child(5){display:none}}
 @media(max-width:930px),(max-height:450px){:host{font-size:13px}header{inset:7px 8px auto}button{padding:6px 10px;min-height:38px}footer{left:auto;right:8px;top:54px;bottom:auto;transform:none;padding:0}footer button:not(:last-child){display:none}.move,.enter{bottom:7px}.move{left:8px}.enter{right:8px;min-width:112px}.door{top:47%}}
 @media(prefers-reduced-motion:reduce){*{animation:none!important}}
  
 .hero{display:grid;grid-template-columns:40px auto;text-align:left;padding:5px 10px;column-gap:7px;align-items:center}
 .hero img{width:40px;height:40px;object-fit:contain;grid-row:span 2}
 .hero small{color:#ffe099;font-size:12px}
 header{align-items:flex-start}
 .move{left:max(14px,env(safe-area-inset-left));bottom:12px}
 .move button,.jump{width:54px;height:54px;border-radius:50%;padding:0}
 .jump{position:absolute;right:166px;bottom:14px}
 .enter{height:56px}
 .stick{cursor:grab}.stick:active{cursor:grabbing}
 @media all{
 .move button{display:none}
 .stick{display:grid;place-items:center;width:clamp(88px,21vh,126px);aspect-ratio:1;border-radius:50%;background:#092b2c99;border:2px solid #ffe4a8bf;touch-action:none;position:relative;color:#fff2cb;font-size:20px}
 .stick span{text-align:center;white-space:nowrap;position:absolute;inset:0;display:grid;place-items:center}
 .stick i{width:44%;aspect-ratio:1;border:2px solid #ffe6ae;border-radius:50%;background:radial-gradient(circle at 40% 28%,#86deba,#16725e 60%,#0e403c);box-shadow:0 4px 9px #09282080}
 .jump{right:130px;bottom:12px}.enter{right:10px;bottom:12px;min-width:110px;padding:6px}
 }
 @media(max-width:1040px){footer button:last-child{display:block}footer button:nth-child(3){display:none}}
 @media(max-width:790px),(max-height:450px){footer{top:64px}header button{padding:6px 8px}.hero{padding:4px 7px;grid-template-columns:32px auto}.hero img{width:32px;height:32px}}
 @media(max-width:600px){header div{flex-direction:column}footer{top:141px}header div button{min-width:82px}.move{left:9px}.hero{font-size:12px}}
 @media(max-width:375px){.hero img{display:none}.hero{grid-template-columns:auto}.jump{right:116px;width:46px;height:46px}.enter{min-width:100px;height:48px}}
 footer{left:50%;right:auto;top:auto;bottom:max(12px,env(safe-area-inset-bottom));transform:translateX(-50%);display:grid;grid-template-columns:repeat(9,auto);gap:2px;padding:4px}
 footer button:nth-child(n){display:block;white-space:nowrap;min-height:42px;padding:6px clamp(8px,1.1vw,18px)}
 footer button:hover{background:#246750}
 @media(max-width:800px){footer{left:auto;right:9px;transform:none}footer button:nth-child(n){padding:4px 7px}}
 @media(max-width:620px){ .stick{width:82px}.move{left:6px}footer{grid-template-columns:repeat(3,1fr);width:calc(100% - 102px)}footer button:nth-child(n){font-size:12px;padding:2px;min-height:39px}}
 @media(max-width:370px){footer{width:calc(100% - 102px)}footer button:nth-child(n){font-size:11px}}
 .ledge{position:absolute;aspect-ratio:2.55;transform:translate(-50%,-40%);background:url(assets/village/ledge.webp) center/100% 100% no-repeat;pointer-events:none;filter:drop-shadow(0 4px 3px #10291965)}
 .actor{z-index:2}.door{z-index:1}.shadow{z-index:1}.light{top:60%}
 .fieldJump{position:absolute;right:16px;bottom:16px;border-radius:50%;width:64px;height:64px;padding:0}
 @media(max-width:900px){.fieldJump{bottom:74px;right:10px;width:50px;height:50px}}
 @media(max-width:620px){.fieldJump{bottom:108px}}
 footer{isolation:isolate;border:2px solid #ebc778;border-radius:16px;padding:5px;gap:3px;background:linear-gradient(#235448,#092a27);box-shadow:0 0 0 2px #342516,inset 0 0 0 2px #775329,0 6px 16px #03171699}
 footer:before,footer:after{content:"";position:absolute;top:50%;width:10px;height:10px;transform:translateY(-50%) rotate(45deg);border:2px solid #ffdf8a;background:linear-gradient(120deg,#b7ffe1,#18b58b 50%,#055049);box-shadow:0 0 0 2px #694324;pointer-events:none}
 footer:before{left:-7px}footer:after{right:-7px}
 footer button:nth-child(n){display:flex;align-items:center;justify-content:center;flex-direction:column;gap:4px;font-size:13px;line-height:1.2;min-width:0;width:clamp(78px,6.4vw,98px);min-height:61px;padding:5px 3px;border-radius:10px;background:linear-gradient(#34705a77,#123c3477);box-shadow:inset 0 1px #c8ffda35,0 2px #031f1b}
 footer button svg{width:24px;height:24px;fill:#48dba62e;stroke:#ffe398;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round;filter:drop-shadow(0 2px 1px #052420);pointer-events:none}
 footer button:is(:hover,:focus-visible,:active){background:linear-gradient(#398963,#12604c);box-shadow:inset 0 0 0 1px #ffe1a0;outline:none}
 footer button:hover svg{stroke:#b2ffe0;transform:translateY(-1px)}
 @media(max-width:900px){footer{right:14px;left:auto;transform:none;width:min(560px,calc(100% - 136px));grid-template-columns:repeat(9,1fr)}footer button:nth-child(n){width:auto;font-size:12px;min-height:48px}footer button svg{width:19px;height:19px}.fieldJump{bottom:84px}}
 @media(max-width:620px){footer{width:calc(100% - 112px);grid-template-columns:repeat(3,1fr);bottom:8px}footer button:nth-child(n){font-size:11px;min-height:44px;padding:2px;gap:2px}.fieldJump{bottom:121px}}
 @media(max-height:470px) and (min-width:621px){footer button:nth-child(n){min-height:40px;padding:2px;gap:2px;font-size:11px}footer button svg{width:17px;height:17px}}
 @media(max-width:620px){footer{grid-template-columns:repeat(3,1fr);width:calc(100% - 106px)}footer button:first-child{grid-row:auto}footer button:nth-child(n){font-size:clamp(9px,2.75vw,12px);letter-spacing:-.055em}}
 @media(min-width:621px) and (max-width:740px){footer button:nth-child(n){font-size:11px;letter-spacing:-.06em}}

 footer{border:2px solid #b69b5b;background:var(--jade-shell);box-shadow:inset 0 0 0 2px #ffdc9044,0 5px 15px #01251e55;border-radius:16px}
 footer button,header button,.door{background:var(--jade-tile);border:1px solid #517164;border-radius:10px;color:#fff6d5;box-shadow:none}
 footer button:is(:hover,:focus-visible),.door.near{background:var(--jade-honey);color:#213b2b;text-shadow:0 1px #fff7c4;border-color:#fff0a5;box-shadow:var(--jade-bevel)}
 footer button:is(:hover,:focus-visible) svg{stroke:currentColor;color:inherit}
 .door.near{outline:1px solid #ffe49a;outline-offset:2px}
 .door.near:before{color:#11614a}
 .door.near:after{border-top-color:#efae43;top:calc(100% + 2px)}
 .door.near:active{filter:brightness(.94);box-shadow:inset 0 2px 4px #ac691e77}
 .hero{grid-template-columns:42px minmax(130px,1fr);row-gap:3px;padding:9px 13px;background:linear-gradient(120deg,#092d29f5,#154b37ef);border:1px solid #dfc67f;box-shadow:0 3px 9px #05271d55,inset 0 0 0 3px #092d2980}
 .hero img{grid-row:1/5;width:42px;height:46px}.hero b,.hero small{display:flex;justify-content:space-between;align-items:center;line-height:1.25}.hero b span{color:#ffe39b;font-size:12px}.hero small{color:#b6ffdb;font-size:11px}.hero i{height:6px;background:#061f1b;border-radius:8px;overflow:hidden}.hero u{display:block;height:100%;background:linear-gradient(90deg,#42dc9e,#dbff85);border-radius:inherit}.hero em{font-weight:600;line-height:1.4;font-style:normal;font-size:11px;color:#f8eac0}
 @media(max-width:790px),(max-height:450px){.hero{grid-template-columns:30px 110px;gap:2px 6px;padding:6px 8px}.hero img{width:30px;height:36px}}

 header .hero{--size:62px;grid-template-columns:var(--size) 148px;gap:4px 12px;padding:10px 15px 10px 11px;border-radius:14px;border-color:#f4d696;background:linear-gradient(117deg,#21594bfa,#092e29fa 60%,#113f35fa);box-shadow:0 3px 12px #03191577,inset 0 0 0 3px #082d28,inset 0 0 0 4px #ffda872c}
 .hero .portrait{grid-row:1/5;position:relative;display:grid;place-items:center;height:var(--size);border-radius:50%;background:radial-gradient(#fff4a8,#68b790 46%,#13453c 71%);box-shadow:0 0 0 2px #082c28,0 0 0 3px #ebc67d}
 .portrait:after{content:"";position:absolute;bottom:-5px;width:8px;height:8px;background:#83ffc1;transform:rotate(45deg);border:2px solid #ffe198;box-shadow:0 0 0 1px #18563d}
 .hero .portrait img{display:block;grid-row:auto;width:95%;height:calc(var(--size) * .94);filter:drop-shadow(0 2px 2px #092c29aa)}
 .hero b{font-size:17px;color:#fff6d7}
 .hero b span{font-size:12px;background:#ffdf92;color:#273d2a;border-radius:9px;padding:1px 7px}
 .hero i{height:8px;box-shadow:0 0 0 1px #83b79d55}
 .hero u{box-shadow:inset 0 2px #ffffff55,0 0 7px #73ffd891}
 .hero em{color:#ebdbb6}
 .hero em:after{content:"›";float:right;color:#ffe198}
 @media(max-width:790px),(max-height:450px){header .hero{--size:40px;grid-template-columns:var(--size) 110px;gap:2px 9px;padding:6px 9px}.hero b{font-size:13px}.hero b span,.hero small,.hero em{font-size:10px}.hero i{height:6px}}
 @media(max-width:340px){header .hero{grid-template-columns:110px}.hero .portrait{display:none}}
 .stick span{position:absolute;inset:auto;display:block;pointer-events:none;font-size:22px;line-height:1.1;text-shadow:0 2px 4px #061e19}
 .stick .dirUp{top:1px;left:50%;translate:-50% 0}
 .stick .dirDown{bottom:2px;left:50%;translate:-50% 0}
 .stick .dirLeft{left:5px;top:50%;translate:0 -50%}
 .stick .dirRight{right:5px;top:50%;translate:0 -50%}
 .stick i{pointer-events:none;will-change:translate}
 .stick[data-up] .dirUp,.stick[data-down] .dirDown,.stick[data-left] .dirLeft,.stick[data-right] .dirRight{color:#a6ffcb;text-shadow:0 0 6px #60ffbb}
 .fieldJump span{display:none}
 @media(pointer:coarse),(max-width:850px){
  .view{--edge: max(10px,env(safe-area-inset-left,0px));--right:max(10px,env(safe-area-inset-right,0px));--bottom:max(8px,env(safe-area-inset-bottom,0px));--stick:clamp(80px,22vw,104px);--menu-height:148px}
  .view>header{inset:8px var(--right) auto var(--edge);gap:8px;z-index:5}
  .view>header .hero{--size:40px;grid-template-columns:var(--size) minmax(0,1fr);width:min(190px,57%);min-width:0;gap:2px 7px;padding:7px 9px;min-height:70px}
  .view>header .hero b{font-size:13px;gap:4px}
  .view>header .hero :is(small,em){font-size:10px}
  .view>header>div{gap:4px;flex-shrink:0}
  .view>header>div button{min-height:44px;padding:6px 10px;min-width:84px;font-size:12px;touch-action:manipulation}
  .view>header>div button:last-child{background:linear-gradient(#287353,#14513c);border-color:#d5bd80;color:#fff7d7}
  .view>footer{left:var(--edge);right:var(--right);bottom:var(--bottom);width:auto;transform:none;top:auto;grid-template-columns:repeat(3,minmax(0,1fr));padding:4px;gap:3px;z-index:5;border-radius:12px}
  .view>footer:before,.view>footer:after{display:none}
  .view>footer button:nth-child(n){width:100%;min-height:44px;height:44px;padding:3px 1px;gap:2px;font-size:clamp(10px,2.8vw,12px);border-radius:7px;letter-spacing:-.045em;touch-action:manipulation}
  .view>footer button svg{width:18px;height:18px;flex:none}
  .view>.move{bottom:calc(var(--bottom) + var(--menu-height) + 8px);left:var(--edge);z-index:6}
  .view .stick{width:var(--stick);background:radial-gradient(circle,#1d6553a8,#092b2ce0);box-shadow:0 3px 10px #04221e88,inset 0 0 0 3px #c6c99022}
  .view>.fieldJump{right:var(--right);bottom:calc(var(--bottom) + var(--menu-height) + 8px);width:var(--stick);height:var(--stick);min-height:44px;display:grid;place-content:center;gap:0;font-size:13px;background:radial-gradient(circle at 35% 22%,#419a70,#0b5340 70%);border:2px solid #efd091;box-shadow:inset 0 0 0 3px #153d32,0 4px 10px #062a215e;touch-action:none}
  .fieldJump span{display:block;font-size:26px;line-height:1.05;color:#ffe7a8}
  .fieldJump.pressed{filter:brightness(1.25);transform:scale(.96)}
 }
 @media(max-width:340px){.view>header .hero{grid-template-columns:minmax(0,1fr);width:min(164px,54%)}.view>header .hero .portrait{display:none}}
 @media(pointer:coarse) and (orientation:landscape), (max-width:850px) and (orientation:landscape){
  .view{--stick:clamp(70px,22dvh,96px)}
  .view>header .hero{width:178px}
  .view>header>div{flex-direction:row}
  .view>header>div button{min-width:74px}
  .view>footer{left:calc(var(--edge) + var(--stick) + 10px);right:calc(var(--right) + var(--stick) + 10px);grid-template-columns:repeat(3,minmax(0,1fr))}
  .view>.move,.view>.fieldJump{bottom:var(--bottom)}
 }
 @media(pointer:coarse) and (orientation:landscape) and (min-width:900px){
  .view>footer{grid-template-columns:repeat(9,minmax(0,1fr))}
 }
  :host(:not([data-touch-controls])) .view> :is(.move,.fieldJump){display:none!important}
 @media(max-width:850px){:host(:not([data-touch-controls])) .view>footer{left:50%;right:auto;transform:translateX(-50%);width:calc(100% - 24px);max-width:680px}}

 @media(max-width:900px){.view>footer button[data-open]:nth-child(n){min-width:0;padding-inline:1px;font-size:clamp(9px,1.5vw,12px)}}
 .view>footer button[data-open]{position:relative;overflow:visible}
 .view>footer .menu-notice{position:absolute;z-index:2;top:4px;right:4px;width:19px;height:19px;border-radius:50%;background:#e36b48;border:1px solid #ffe5b0;color:#fffaf0;box-shadow:0 1px 4px #08261990;display:grid;place-items:center;font:800 10px/1 system-ui;letter-spacing:-.06em;pointer-events:none;text-shadow:none;font-variant-numeric:tabular-nums}
 .view>footer .menu-notice[hidden]{display:none!important}
 @media(pointer:coarse),(max-width:850px){.view>footer .menu-notice{top:2px;right:2px;width:16px;height:16px;font-size:9px}}
 </style>
 <div class="view"><button type="button" class="fieldJump" aria-label="점프, 다시 누르면 이단 점프" style="z-index:4"><span aria-hidden="true">↑</span>점프</button><div class="scene"><img class="sky" alt=""><div class="light"></div>
 ${doors.map(([x,label,id])=>'<button class="door" style="left:'+100*x+'%" data-open="'+id+'">'+label+'</button>').join('')}
 <div class="shadow"></div><button class="actor" aria-label="듀미 쓰다듬기"><output></output><img alt="듀미"></button></div>
 <div class="shade"></div>
 <header><button class="hero" data-open="dialogCollection"><span class="portrait"><img src="${images[1]}" alt=""></span><b>${hero.name} <span>Lv.${hero.level}</span></b><small>EXP <strong>${hero.pct}</strong></small><i><u style="width:${xp}%"></u></i><em>${nextJob?'다음 전직 · Lv.'+nextJob:'최고 레벨 · 전직 완료'}</em></button><div><button data-open="townOpen">마을 지도</button><button data-open="chooseStage">던전 선택</button><button data-open="start">모험 시작</button></div></header>
 <footer>${quick.map(([id,label],i)=>'<button data-open="'+id+'" data-menu-label="'+label+'">'+emblem(i)+label+'<span class="menu-notice" aria-hidden="true" hidden></span></button>').join('')}</footer>
 <div class="move"><button data-dir="-1" aria-label="왼쪽 이동">◀</button><button data-dir="1" aria-label="오른쪽 이동">▶</button><div class="stick" aria-label="좌우 이동, 위 또는 대각선 위로 점프, 아래로 내려가기" role="group"><span class="dirUp">⌃</span><span class="dirLeft">‹</span><span class="dirRight">›</span><span class="dirDown">⌄</span><i></i></div></div>
 </div>`;
 const q=s=>root.querySelector(s),scene=q('.scene'),actor=q('.actor'),sprite=q('.actor img'),shade=q('.shadow'),signs=root.querySelectorAll('.door');
 let jobArt=false;
 sprite.src=q('.hero img').src=DumiCollection.image(hero.form,1);
 streetPortrait(hero.form).then(url=>{
  jobArt=true;
  sprite.src=q('.hero img').src=url;
  sprite.alt=hero.name;
  actor.setAttribute('aria-label',hero.name+' 쓰다듬기')
 }).catch(()=>{sprite.src=images[1]});
 const locals=[
  [.181,'배달부','듀베리','오늘은 어느 던전으로 갈까? 의뢰를 확인해 봐.','던전 탐험','chooseStage'],
  [.317,'약초사','듀플로','먼 길을 떠나기 전에 몸 상태부터 살펴볼까?','스탯 확인','stats'],
  [.454,'탐험가','듀로','지도에 다음 길을 표시해 뒀어. 어느 숲부터 가 볼까?','던전 탐험','chooseStage'],
  [.672,'학자','듀루나','어젯밤에도 별빛 아래서 수호자들을 기록했어. 함께 펼쳐 볼래?','보스 도감','bosses']
 ];
 const talk=document.createElement('dialog');
 talk.className='localTalk';talk.setAttribute('aria-labelledby','localName');
 talk.innerHTML='<img alt=""><strong id="localName"></strong><p></p><button class="bye" aria-label="닫기">×</button><button class="visit"></button>';
 const localStyle=document.createElement('style');
 localStyle.textContent=`
 .scene .local{outline:none!important;-webkit-tap-highlight-color:transparent;position:absolute;top:77.9%;transform:translate(-50%,-100%);width:clamp(46px,3.45%,104px);height:clamp(46px,10.4%,108px);padding:0;background:none;border:0;box-shadow:none;z-index:1;touch-action:manipulation;overflow:visible}
 .local img{width:100%;height:100%;object-fit:contain;object-position:center bottom;transform-origin:center bottom;filter:drop-shadow(0 3px 2px #10281a85);animation:localBreath 3.4s ease-in-out var(--delay) infinite;pointer-events:none}
 .local span{position:absolute;top:103%;left:50%;transform:translateX(-50%);white-space:nowrap;border:1px solid #cda968;border-radius:12px;color:#fff2c8;background:#082e2bf2;font:bold clamp(11px,1vw,14px)/1.4 system-ui;padding:1px 8px}
 .local:is(:hover,:focus-visible) span{color:#382412;background:#ffe59a}
 @media(prefers-reduced-motion:no-preference){
 .local[data-job="0"] img{animation:berryRock 3.6s ease-in-out infinite}
 .local[data-job="1"] img{animation:herbFloat 3.1s ease-in-out infinite}
 .local[data-job="2"] img{animation:scoutLook 4.6s ease-in-out infinite}
 .local[data-job="3"] img{animation:moonDrift 4.2s ease-in-out infinite}
 .local[data-job]:is(:hover,:focus-visible) img{animation:localHello .62s ease-out both}
 .local:after{content:"";pointer-events:none;position:absolute;width:13%;aspect-ratio:1;left:var(--px);bottom:var(--py);background:#ffec93;clip-path:polygon(50% 0,62% 37%,100% 50%,62% 63%,50% 100%,38% 63%,0 50%,38% 37%);animation:localSpark 3.6s var(--delay) infinite}
 .local[data-job="0"]{--px:17%;--py:24%}
 .local[data-job="1"]{--px:68%;--py:17%}
 .local[data-job="1"]:after{background:#aaffbf;clip-path:none;border-radius:90% 0;width:10%;animation:herbLeaf 3.1s infinite}
 .local[data-job="2"]{--px:26%;--py:10%}
 .local[data-job="3"]{--px:81%;--py:75%}
 .local[data-job="3"]:after{background:#fff8d1;animation-duration:2.1s}
 .localTalk[open] img{transform-origin:50% 95%;animation:localHello .62s ease-out,localBreath 2.8s .62s ease-in-out infinite}
 .localTalk[open] p{animation:localSpeak .32s ease-out}
 @keyframes berryRock{0%,100%{transform:rotate(-2deg)}50%{transform:rotate(3deg) scale(.99,1.035)}}
 @keyframes herbFloat{50%{transform:translateY(-5%) rotate(-2deg)}}
 @keyframes scoutLook{0%,55%,100%{transform:none}65%,78%{transform:translateX(4%) rotate(6deg)}87%{transform:rotate(-3deg)}}
 @keyframes moonDrift{50%{transform:translateY(-9%) rotate(3deg)}}
 @keyframes localHello{20%{transform:scale(1.06,.9)}52%{transform:translateY(-15%) rotate(-5deg)}80%{transform:scale(1.04,.96)}100%{transform:rotate(3deg)}}
 @keyframes localSpark{0%,48%,100%{opacity:0;transform:scale(0)}65%{opacity:1;transform:scale(1.25) rotate(90deg)}88%{opacity:0;transform:translateY(-110%) rotate(160deg)}}
 @keyframes herbLeaf{0%,28%,100%{opacity:0;transform:scale(.2)}45%{opacity:1}90%{opacity:0;transform:translate(170%,-380%) rotate(85deg)}}
 @keyframes localSpeak{from{opacity:0;transform:translateY(5px)}}
 }
.questLamp{position:absolute;bottom:103%;left:50%;transform:translateX(-50%);width:clamp(24px,4.1vh,36px);pointer-events:none;color:#fff2bd;text-shadow:0 1px 3px #002c1a;font:800 17px/1 system-ui;display:flex;align-items:center;gap:3px;z-index:3;--gem-edge:#123829;--gem-base:#009761;--gem-light:#7affaf;--gem-reflect:#ebfff1;--gem-glow:#79ffab}
.questLamp svg{display:block;width:100%;flex:none;overflow:visible;filter:drop-shadow(0 0 6px var(--gem-glow))}
.questLamp .questCheck{font-style:normal;color:#fff0aa;text-shadow:0 0 7px #ffce55,0 2px 2px #54320b;flex:none;font-size:clamp(17px,2.6vh,24px)}
.questLamp[data-state="progress"] svg{filter:grayscale(.6) brightness(.62);opacity:.86}
.questLamp[data-state="complete"]{--gem-edge:#7d4c12;--gem-base:#eaa42b;--gem-light:#ffdf6e;--gem-reflect:#fff4bd;--gem-glow:#ffd65c}
.questLamp[data-state="complete"] svg{filter:drop-shadow(0 0 5px #fff1a7) drop-shadow(0 0 12px #ffb928)}
@media(prefers-reduced-motion:no-preference){
 .questLamp[data-state="new"] svg{animation:questBlink 1.5s ease-in-out infinite}
 .questLamp[data-state="complete"] svg{animation:questGoldGlow 2.1s ease-in-out infinite}
 @keyframes questBlink{0%,100%{opacity:1;filter:drop-shadow(0 0 4px #75ffa3) drop-shadow(0 0 10px #39ed7b);transform:translateY(-3px)}50%{opacity:.40;filter:drop-shadow(0 0 1px #43d878);transform:translateY(1px)}}
 @keyframes questGoldGlow{0%,100%{filter:drop-shadow(0 0 5px #fff1a7) drop-shadow(0 0 10px #ffb928)}50%{filter:drop-shadow(0 0 8px #fff8c4) drop-shadow(0 0 16px #ffce4e);transform:translateY(-2px)}}
}
.questTab,.localTalk .questLink,.questBody button{background:#114638;color:#fff1bb;border:1px solid #dfba69;padding:9px 14px;border-radius:10px;font:bold 14px system-ui;cursor:pointer}
.questActions{position:absolute;top:14px;left:50%;transform:translateX(-50%);z-index:9;display:flex;flex-direction:column;gap:4px;align-items:center}
.questTab{position:static;white-space:nowrap;min-height:40px}
.questTab[hidden],.firstTask[hidden]{display:none}
.firstTask{display:grid;gap:3px;text-align:left;min-width:210px;max-width:100%;padding:10px 14px;border:1px solid #e3ca85;border-radius:10px;background:linear-gradient(145deg,#164b3d,#10372d);color:#fff4c8;box-shadow:0 3px 14px #08241b80;cursor:pointer;font:inherit}
.firstTask small{font-size:11px;color:#e1cd8c;letter-spacing:0}.firstTask strong{font-size:13px;line-height:1.4;word-break:keep-all}.firstTask span{font-size:12px;font-weight:800;color:#ffdd83}.firstTask:hover,.firstTask:focus-visible{border-color:#fff1b6;background:#215d48}.firstTask[data-done=true]{box-shadow:0 0 14px #ffd86b88}
@media(pointer:coarse),(max-width:850px){.firstTask{min-width:0;padding:7px 10px;gap:2px}.firstTask strong{font-size:12px}.firstTask span{font-size:11px}}
.localTalk .questLink{grid-column:1/-1}
@media(pointer:coarse),(max-width:850px){.questActions{top:86px;left:max(10px,env(safe-area-inset-left,0px));transform:none;flex-direction:row;flex-wrap:wrap;justify-content:flex-start;max-width:calc(100% - 108px);gap:4px}.questTab{font-size:11px;padding:5px 8px;min-height:44px;touch-action:manipulation}}
@media(pointer:coarse) and (orientation:landscape),(max-width:850px) and (orientation:landscape){.questActions{top:86px;max-width:calc(100% - 20px)}}

 @keyframes localBreath{50%{transform:scale(.987,1.027)}}
 @media(prefers-reduced-motion:reduce){.local img{animation:none}}
 .localTalk{position:fixed;inset:0;margin:auto;width:min(390px,92vw);max-height:90dvh;border:2px solid #e4c37e;border-radius:18px;background:linear-gradient(145deg,#1b5343,#062c29);box-shadow:inset 0 0 0 4px #0d352c,inset 0 0 0 5px #9b8755;color:#fff5dc;padding:24px;display:none;grid-template-columns:27% 1fr;gap:10px 16px;align-items:center;text-align:left;letter-spacing:-.03em}
 .localTalk[open]{display:grid}.localTalk::backdrop{background:#021b1aa8}
 .localTalk img{width:100%;grid-row:1/3}.localTalk strong{color:#ffe192;font-size:18px;padding-right:30px}
 .localTalk p{font:500 15px/1.55 system-ui;margin:0;word-break:keep-all}
 .localTalk .bye{position:absolute;top:9px;right:9px;width:44px;height:44px;background:none;border:none;box-shadow:none;font-size:23px;padding:0}
 .localTalk .visit{grid-column:1/-1;background:linear-gradient(#fff2b3,#f3b945);color:#273521;min-height:44px;margin-top:6px;text-shadow:none}

.localTalk.quests{width:min(610px,95vw);padding:20px;grid-template-columns:1fr;gap:12px;overflow:auto;background:linear-gradient(145deg,#194f43,#082925 82%);border-radius:22px}
.localTalk.quests>:is(img,p,.visit,.questLink){display:none}
.localTalk.quests .bye{position:sticky;grid-area:1/1;justify-self:end;top:0;right:0;background:#0a302b;z-index:4;border-radius:12px;width:36px;height:36px;min-height:36px}
.quests #localName{grid-area:1/1;padding-left:5px;color:#ffe5a4;font-size:19px}
.questBody{display:grid;gap:12px;min-width:0;font:600 15px/1.5 system-ui;word-break:keep-all}
.questBody nav,.questBody footer{display:flex;position:static;transform:none;inset:auto;gap:6px;background:none;border:0;padding:0;width:100%;box-shadow:none;flex-wrap:wrap}
.questBody button{flex:1;padding:9px 4px;font:bold 14px system-ui;min-height:42px;border:1px solid #537e70;background:#103e35;color:#ecf7ec;box-shadow:none;text-shadow:none;white-space:normal}
.questBody button[aria-pressed=true]{color:#ffe49a;border-color:#ffd980;background:#216451}
.questBody .primary{background:linear-gradient(#fff1b4,#ffc657);color:#15382e;border-color:#fff0ab;flex:1.55}
.questBody .story{display:grid;grid-template-columns:28% 1fr;align-items:center;gap:12px;padding:14px;background:radial-gradient(circle at 12% 54%,#418463,transparent 32%),#0a302a;border-radius:16px;border:1px solid #598671}
.localTalk .story img{grid-row:auto;width:100%;height:clamp(85px,19vh,152px);object-fit:contain;filter:drop-shadow(0 5px 4px #001e18aa)}
.questBody .story b{font-size:18px;color:#ffdf8b}
.questBody .story p{margin-top:6px;color:#fff8e0}
.questBody .objective{background:#071f1e99;padding:14px;border-radius:12px;display:grid;gap:6px}
.questBody small{color:#acd8c6;font-size:12px}
.questBody .line{display:flex;justify-content:space-between;gap:8px}
.questBody progress{width:100%;height:7px;accent-color:#70edba}
.questBody output{color:#ffdf91;font-weight:800}
.questBody .note{color:#95f4c9}
.welcomeBody{text-align:center;gap:13px}
.welcomeBody .welcomeHero{display:grid;grid-template-columns:100px 1fr;align-items:center;gap:14px;text-align:left}
.localTalk .welcomeHero img{grid-row:auto;width:100%;height:100px;object-fit:contain;filter:drop-shadow(0 5px 10px #071c16)}
.welcomeBody .welcomeHero b{font-size:19px;color:#ffecad}.welcomeBody .welcomeHero p{display:block;color:#eff8e9;margin-top:5px}
.welcomeBody .startGift{display:flex;align-items:center;justify-content:center;gap:10px;padding:10px 0;border-block:1px solid #a7b88a55;color:#ffe6a2}
.localTalk .startGift img{grid-row:auto;width:35px;height:35px;object-fit:contain}.welcomeBody .startGift b{font-size:23px}
.welcomeBody .bossPreview{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}
.welcomeBody .bossPreview>div{min-width:0;display:grid;gap:4px;justify-items:center}
.localTalk .bossPreview img{grid-row:auto;width:100%;height:clamp(60px,13vh,104px);object-fit:contain;animation:none}
.welcomeBody .bossPreview span{font-size:12px;color:#fff1bd}
.welcomeBody .welcomeHint{display:block;color:#e2f0e6;font-size:13px;margin:0;line-height:1.5}
@media(max-height:510px){.welcomeBody{gap:8px}.welcomeBody .welcomeHero{grid-template-columns:64px 1fr}.localTalk .welcomeHero img{height:64px}.welcomeBody .startGift{padding:4px 0}}
@media(max-width:500px),(max-height:510px){.localTalk.quests{padding:13px;gap:6px}.questBody{gap:7px;font-size:14px}.questBody .story,.questBody .objective{padding:10px}.questBody .story p{font-size:14px}.questBody button{font-size:13px}}
@media(prefers-reduced-motion:reduce){.localTalk.quests *{animation:none!important}}


.questDetail .story{grid-template-columns:88px 1fr;padding:12px;gap:12px;border-radius:10px}.localTalk .questDetail .story img{height:88px;animation:none}.questDetail .story p{font-size:14px}.questDetail .objective{padding:12px;gap:8px}.questDetail .objective output{display:flex;gap:10px;align-items:center;flex-wrap:wrap}.questDetail .questBreadcrumb{display:flex;justify-content:space-between;align-items:center;gap:10px}.questDetail .questBreadcrumb button{flex:none;border:0;background:transparent;color:#b9dfcb;padding:4px 6px;min-height:36px}.questDetail .quest-meta{display:flex;align-items:center}.questBody footer button{min-height:44px}.missionBody{gap:10px}.missionList{display:grid;gap:14px;max-height:min(54dvh,440px);overflow:auto;overscroll-behavior:contain;padding-right:3px}.missionGroup{display:grid;gap:5px}.missionGroup h3{font-size:13px;color:#d4c38e;margin:3px 0}.missionBody .missionRow{display:grid;grid-template-columns:46px minmax(0,1fr) auto;align-items:center;text-align:left;gap:10px;width:100%;padding:10px;background:#0d302a;border:1px solid #52786a;border-radius:8px}.missionBody .missionRow:hover{border-color:#e0c67e}.localTalk .missionRow img{height:42px;width:46px;object-fit:contain;grid-row:auto;animation:none}.missionInfo,.missionStatus{display:grid;gap:4px;min-width:0}.missionInfo b{font-size:14px;line-height:1.35}.missionInfo small{font-size:11px}.missionStatus{text-align:right;font-size:12px;color:#a5b0aa;white-space:nowrap}.missionStatus[data-state=new]{color:#80efad}.missionStatus[data-state=complete]{color:#ffda79}.missionStatus[data-state=paid]{color:#a1b9ad}.missionRow progress{height:4px;max-width:200px}.missionEmpty{padding:22px;color:#b5d3c1;text-align:center}.questLegend{display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:8px 12px;padding:9px;border:1px solid #6c9983;border-radius:8px;font-size:12px;color:#e3f4e5}.questLegend b{flex:0 0 100%;font-size:12px;color:#ffe6a2}.questLegend i{display:inline-block;width:9px;height:9px;transform:rotate(45deg);background:#47e895;margin:0 4px 1px 0}.questLegend i[data-state=progress]{background:#8a9690}.questLegend i[data-state=complete]{background:#ffcf65}.questLamp[data-state="progress"] svg{filter:grayscale(1) brightness(.78);opacity:.95}
@media(max-width:500px){.missionBody .missionRow{grid-template-columns:36px minmax(0,1fr) auto;gap:6px;padding:8px}.localTalk .missionRow img{width:36px;height:36px}.missionInfo b{font-size:13px}.missionStatus{font-size:11px}.questDetail .story{grid-template-columns:64px 1fr}.localTalk .questDetail .story img{height:64px}.questLegend{font-size:11px;gap:6px}}

/* Mobile finishing: real street (shadow DOM), not the hidden legacy lobby. */
@media(pointer:coarse),(max-width:850px){
 .view{--edge:max(9px,env(safe-area-inset-left,0px));--right:max(9px,env(safe-area-inset-right,0px));
  --bottom:max(8px,env(safe-area-inset-bottom,0px));--stick:clamp(74px,20vw,94px);--jump:clamp(50px,14vw,66px);--menu-height:148px;
 }
 .view>header{box-sizing:border-box;inset:8px var(--right) auto var(--edge);display:grid;grid-template-columns:minmax(0,1.05fr) minmax(0,1fr);gap:7px;align-items:center}
 .view>header .hero{--size:34px;grid-template-columns:var(--size) minmax(0,1fr);width:100%;max-width:190px;min-width:0;min-height:64px;gap:2px 6px;padding:6px 8px;border-radius:9px;border-color:#b2c39b;box-shadow:0 2px 7px #04271d66}
 .view>header .hero .portrait{display:grid;height:var(--size);box-shadow:0 0 0 1px #284c3c,0 0 0 2px #c8b77e}
 .view>header .hero .portrait:after{display:none}
 .view>header .hero b{font-size:12px;min-width:0;gap:3px}
 .view>header .hero b span{font-size:10px;padding:1px 4px}
 .view>header .hero :is(small,em){font-size:10px;line-height:1.2}
 .view>header .hero i{height:5px;box-shadow:none}
 .view>header>div{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:5px;min-width:0;width:100%}
 .view>header>div button{display:flex;align-items:center;justify-content:center;width:100%;min-width:0;min-height:44px;height:44px;padding:4px 3px;gap:2px;border-radius:7px;border-color:#87a995;box-shadow:none;font-size:11px;line-height:1.2;white-space:normal;word-break:keep-all}
 .view>header>div button[data-open="chooseStage"]{display:none}
 .view>header>div button[data-open="start"]{background:linear-gradient(#287353,#14513c);border-color:#e3cb88;color:#fff7d7}
 .questActions{top:80px;left:max(9px,env(safe-area-inset-left,0px));right:max(9px,env(safe-area-inset-right,0px));max-width:none;transform:none;align-items:center;justify-content:flex-start;gap:5px;flex-wrap:wrap}
 .questActions .questTab{min-height:44px;padding:5px 10px;font-size:11px;border-radius:7px;border-color:#9eb496;background:#173e32e8;box-shadow:none;touch-action:manipulation}
 .questActions .firstTask:not([hidden]){max-width:min(210px,70%);min-width:0;gap:1px;padding:5px 8px;border-radius:7px}
 .questActions .firstTask strong{font-size:11px}
 .questActions .firstTask :is(small,span){font-size:10px}
 .view>footer{padding:4px;gap:3px;border:1px solid #bda96f;border-radius:9px;box-shadow:0 2px 8px #062b2366}
 .view>footer button:nth-child(n){min-height:44px;height:44px;border-radius:6px;border:1px solid #73938655;background:#174437b8;box-shadow:none;gap:3px;font-weight:700;font-size:clamp(10px,2.75vw,12px)}
 .view>footer button svg{width:18px;height:18px;stroke:#e8d8a4;stroke-width:1.65;filter:none}
 .view>footer button[data-open="chooseStage"]{border-color:#c4ad72;background:#245741}
 .view .stick{width:var(--stick);border-color:#d1c391;box-shadow:0 2px 6px #082b2266}
 .view .stick span{font-size:19px}
 .view>.fieldJump{width:var(--jump);height:var(--jump);bottom:calc(var(--bottom) + var(--menu-height) + 8px + (var(--stick) - var(--jump))/2);font-size:11px;min-height:44px;border-width:1.5px;box-shadow:0 2px 6px #082b2266}
 .view>.fieldJump span{font-size:21px}
}
@media(pointer:coarse) and (orientation:landscape),(max-width:850px) and (orientation:landscape){
 .view{--stick:clamp(70px,21dvh,90px);--jump:clamp(48px,15dvh,62px)}
 .view>header{grid-template-columns:minmax(0,170px) minmax(0,170px);justify-content:space-between}
 .view>header .hero{min-height:60px}
 .questActions{top:76px}
 .view>.fieldJump{bottom:calc(var(--bottom) + (var(--stick) - var(--jump))/2)}
}
@media(pointer:coarse) and (orientation:landscape) and (min-width:720px),(max-width:850px) and (orientation:landscape) and (min-width:720px){
 .questActions{top:12px;left:50%;right:auto;transform:translateX(-50%);max-width:calc(100% - 370px);justify-content:center;flex-wrap:wrap}
 .questActions .firstTask:not([hidden]){max-width:100%}
}
@media(max-width:360px) and (orientation:portrait){
 .view>header .hero{--size:28px;padding:5px 6px;gap:2px 4px}
 .view>header .hero b{font-size:11px}
 .view>header .hero b span{font-size:9px}
 .view>header>div button{font-size:10px}
}

 `;
 root.append(localStyle,talk);
 talk.querySelector('.bye').onclick=()=>talk.close();
 talk.onkeydown=e=>e.stopPropagation();
 const arrival=document.createElement('div')
 arrival.className='arrival'
 arrival.innerHTML='<div role="status"><span>✦</span><h2>듀미의 숲속 마을</h2><i></i><small>마을을 불러오는 중…</small></div>'
 const arrivalStyle=document.createElement('style')
 arrivalStyle.textContent=`
 .arrival{position:absolute;inset:0;z-index:9999;display:grid;place-items:center;text-align:center;background:radial-gradient(ellipse,#155642cf,#031a17fc 80%);color:#fff3cb;transition:opacity .55s;pointer-events:auto}
 .arrival span{font-size:25px;color:#ffe095;text-shadow:0 0 22px #ffd359}
 .arrival h2{font:900 clamp(25px,3vw,46px) Pretendard,sans-serif;letter-spacing:-.035em;margin:12px 0 24px;text-shadow:0 3px 15px #00150f}
 .arrival i{display:block;width:min(64vw,310px);margin:auto;height:5px;background:#021f19;border:1px solid #bba369;border-radius:9px;overflow:hidden}
 .arrival i:before{content:'';display:block;height:100%;background:linear-gradient(90deg,#42dcaf,#fff3ad);transform-origin:left;animation:townLoad 1.65s ease-out forwards}
 .arrival small{display:block;margin-top:12px;color:#c6eadb;font-weight:700}
 @keyframes townLoad{from{transform:scaleX(.03)}to{transform:scaleX(1)}}
 @media(prefers-reduced-motion:reduce){.arrival{transition:none}.arrival i:before{animation:none}}
 `
 let arriving=false
 function enterTown(){
  if(window.__dumiTownEntered||window.__dumiTownArriving||!window.DumiSave?.hasEntered?.()||!active()||!host.clientWidth||!host.clientHeight||document.hidden||document.querySelector('dialog[open]:not(#dialog)'))return
  window.__dumiTownArriving=true
  arriving=true
  const cover=document.createElement('div');cover.id='townArrivalCover';cover.style.cssText='position:fixed;inset:0;z-index:2147483000;pointer-events:auto';
  const shadeRoot=cover.attachShadow({mode:'open'});shadeRoot.append(arrivalStyle,arrival);document.body.append(cover)
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
  const ready=Promise.allSettled([...root.querySelectorAll('img')].map(img=>img.decode?.()))
  Promise.all([new Promise(r=>setTimeout(r,reduced?350:1700)),Promise.race([ready,new Promise(r=>setTimeout(r,3000))])]).then(()=>{
   arrival.querySelector('small').textContent='마을에 오신 걸 환영해요!'
   setTimeout(()=>{arrival.style.opacity='0';setTimeout(()=>{cover.remove();arriving=false;window.__dumiTownArriving=false;window.__dumiTownEntered=true},reduced?0:550)},reduced?0:370)
  })
 }
 const bg=q('.sky');
 bg.style.visibility='hidden';
 bg.onload=()=>{bg.style.visibility='visible'};
 // Mount controls and the 2D scene immediately, independently of image decoding.
 const mount=()=>{
  if(!world.isConnected)return;
  for(const el of world.children)el.style.setProperty('display','none','important');
  world.setAttribute('aria-label','듀미 마을 · 좌우 이동 · 스페이스 점프 · 아래 방향키로 하강 · 위 방향키로 입장');
  world.append(host);
  function fitStreet(){
   const bounds=world.getBoundingClientRect();
   const left=Math.max(0,-bounds.left),right=Math.max(0,bounds.right-document.documentElement.clientWidth);
   host.style.setProperty('left',left+'px','important');
   host.style.setProperty('width','calc(100% - '+(left+right)+'px)','important')
  }
  fitStreet();
  const ctrl=new AbortController(),opt={signal:ctrl.signal},held=new Set();
  touchQuery.addEventListener?.('change',syncVillageControls,opt);
  window.addEventListener('resize',fitStreet,opt);
  requestAnimationFrame(fitStreet);
  const tiers=[[.5,.46,.106]];
  for(const side of [-1,1]){
   for(const [offset,z,width] of [[.078,.115,.078],[.151,.23,.067],[.222,.345,.083],[.136,.46,.09],[.326,.345,.086],[.4,.23,.075],[.457,.115,.06]]){
    tiers.push([.5+side*offset,z,width])
   }
  }
  const shelves=tiers.map(([cx,z,width],i)=>{
   const el=document.createElement('div');
   el.className='ledge';
   el.style.cssText='width:'+width*100+'%;top:'+(78-z*100)+'%;left:'+cx*100+'%';
   scene.insertBefore(el,shade);
   return {cx,z,width,el,drift:i===0?.047:0,pos:cx}
  });
  let floor=null,clock=0,down=false;
  function descend(){
   if(!floor||!can())return;
   y=floor.z-.009;vy=-.28;floor=null;jumps=1
  }
  function stepField(dt){
   clock+=dt;
   for(const p of shelves){
    if(!p.drift)continue;
    const next=p.cx+p.drift*Math.sin(clock*1.45);
    if(floor===p)x+=next-p.pos;
    p.pos=next;p.el.style.left=next*100+'%'
   }
   const old=y;
   y+=vy*dt-1.65*dt*dt;vy-=3.3*dt;
   floor=null;
   if(vy<=0){
    for(const p of shelves){
     if(old>=p.z&&y<=p.z&&Math.abs(x-p.pos)<=p.width/2+.005){
      floor=p;y=p.z
     }
    }
    if(floor||y<=0){y=floor?floor.z:0;vy=0;jumps=0}
    else if(!jumps)jumps=1
   }
   if(y>.61){y=.61;vy=Math.min(0,vy)}
  }
  let x=streetPosition,goal=null,dir=0,y=0,vy=0,jumps=0,cam=null,last=performance.now(),face=1,nearest=2,petAt=-Infinity;
  const can=()=>!arriving&&!window.__dumiTownArriving&&!!window.__dumiTownEntered&&!talk.open&&active()&&!document.querySelector('dialog[open]:not(#dialog)');
  let townLevelReadyAt=0;
  function celebrateLevelUp(j){
   const fx=document.createElement('span');fx.className='town-level-up';fx.setAttribute('role','status');
   fx.innerHTML='<i class="level-beam" aria-hidden="true"></i><i class="level-ring" aria-hidden="true"></i><span class="level-caption"><b>'+(j.evolved?'전직 완료!':'LEVEL UP!')+'</b><strong>Lv. '+j.previous+' → '+j.level+'</strong><small>'+(j.evolved?j.name+' · ':'')+'스탯 포인트 +'+(j.level-j.previous)+'</small></span>';
   for(let i=0;i<12;i++){const spark=document.createElement('i');spark.className='level-spark';spark.setAttribute('aria-hidden','true');spark.textContent='✦';spark.style.cssText='--dx:'+Math.round(Math.cos(i*Math.PI/6)*85)+'px;--dy:'+Math.round(-35-Math.sin(i*Math.PI/6)*90)+'px;--delay:'+(i%4)*.06+'s';fx.append(spark)}
   actor.append(fx);actor.classList.add('level-celebrating');window.DumiAudio?.play('level');
   setTimeout(()=>{fx.remove();actor.classList.remove('level-celebrating')},2400);
  }
  const clamp=(v,l,h)=>Math.max(l,Math.min(h,v));
  const stick=q('.stick'),thumb=q('.stick i');
  let pointer=null,up=false;
  function release(){const id=pointer;pointer=null;up=false;down=false;dir=0;thumb.style.translate='';for(const k of ['up','down','left','right'])delete stick.dataset[k];if(id!==null&&stick.hasPointerCapture?.(id))stick.releasePointerCapture(id)}
  const stop=()=>{held.clear();release();goal=null};
  function steer(e){
   if(pointer!==e.pointerId)return;
   const r=stick.getBoundingClientRect(),radius=Math.max(16,r.width*.32);
   let dx=(e.clientX-r.left-r.width/2)/radius,dy=(e.clientY-r.top-r.height/2)/radius;
   const n=Math.max(1,Math.hypot(dx,dy));dx/=n;dy/=n;
   thumb.style.translate=dx*radius+'px '+dy*radius+'px';
   dir=Math.abs(dx)<.16?0:Math.sign(dx)*Math.min(1,(Math.abs(dx)-.16)/.54);
   if(dy<-.43&&!up){jump();up=true}
   if(dy>-.22)up=false;
   if(dy>.52&&!down){descend();down=true}if(dy<.25)down=false;
   for(const [k,on] of [['left',dir<0],['right',dir>0],['up',up],['down',down]]){if(on)stick.dataset[k]='';else delete stick.dataset[k]}
  }
  stick.onpointerdown=e=>{if((e.pointerType==='mouse'&&e.button!==0)||!can()||pointer!==null)return;e.preventDefault();pointer=e.pointerId;goal=null;stick.setPointerCapture(pointer);steer(e)};
  stick.onpointermove=e=>{if(pointer===e.pointerId){e.preventDefault();steer(e)}};
  stick.onpointerup=stick.onpointercancel=stick.onlostpointercapture=e=>{if(pointer===e.pointerId)release()};
  window.addEventListener('resize',release,opt);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()},opt);
  function open(id){
   if(!can())return
   stop()
   if(id==='missions')return missionBoard()
   if(id==='bag')return window.DumiBag.open()
   if(id==='jobs')return openRecords('collection')
   if(id==='bosses'||id==='stats')return openRecords(id)
   if(id==='impact')return window.DumiImpact.open()
   if(id==='luck')return forestAlbum.luckyDraw()
   if(id==='draw'||id==='album')return forestAlbum.open(id==='draw')
   document.getElementById(id)?.click()
  }
  locals.forEach(([u,role,name,line,action,id],i)=>{
   const el=document.createElement('button');
   el.className='local';el.dataset.job=i;el.type='button';el.style.left=u*100+'%';el.style.setProperty('--delay',(-i*.7)+'s');
   el.dataset.baseLabel=role+' '+name+'와 대화';el.setAttribute('aria-label',el.dataset.baseLabel);
   el.innerHTML='<img alt="" draggable="false" src="assets/village/npc'+i+'.webp"><span>'+name+'</span>';
   if(i===0||i===2)el.querySelector('img').style.scale='-1 1';
   el.onclick=()=>{
    if(!can())return;
    stop();board('',i)
   };
   scene.insertBefore(el,shade)
  });
  const journal=document.createElement('button')
  journal.className='questTab'
  const travel=document.createElement('button');travel.className='questTab';travel.textContent='퀘스트 하러 가기';travel.hidden=true
  const firstTask=document.createElement('button');firstTask.type='button';firstTask.className='firstTask';firstTask.hidden=true
  firstTask.innerHTML='<small>첫 퀘스트</small><strong>초보자의 숲 한 번 모험하기</strong><span></span>'
  const questActions=document.createElement('div');questActions.className='questActions';questActions.append(journal,firstTask,travel);root.append(questActions)
  function go(x){if(window.DumiSave?.isBusy())return board('저장 중이에요. 잠시 후 다시 눌러 주세요.');if(x.stage===0){if(talk.open)talk.close();return startFirstForest()}if(!DumiRecords.stageAvailable(records,x.stage))return board('먼저 이전 던전을 완료하고 입장 레벨을 확인하세요.');if(talk.open)talk.close();openStageBrief(x.stage,'ready',x.difficulty||'normal')}
  const crystal='<svg viewBox="0 0 36 46" aria-hidden="true"><path d="M12 35h12v6l-6 4-6-4Z" fill="#f7c567" stroke="#573c1b" stroke-width="2"/><path d="M18 2 31 10 33 21 24 34H12L3 21 5 10Z" style="fill:var(--gem-base);stroke:var(--gem-edge)" stroke-width="2"/><path d="M18 3 25 13 18 32 10 13Z" style="fill:var(--gem-light)"/><path d="M5 11 18 3 10 14ZM18 3 31 11 25 13Z" style="fill:var(--gem-reflect)"/><path d="M18 9 23 16 18 25 13 16Z" fill="#fff"/></svg>'
  function refreshMenuNotices(){
   const counts=townMenuAlerts(records,window.forestAlbum?.actionCounts?.()||{scrolls:0,exchanges:0});
   root.querySelectorAll('.view>footer button[data-open]').forEach(button=>{
    const badge=button.querySelector('.menu-notice'),action=counts[button.dataset.open],n=Math.max(0,Math.floor(action?.n||0));
    const text=n>99?'99+':String(n),label=button.dataset.menuLabel+(n?' · '+action.description+' '+n+'개':'');
    if(badge.hidden!==(n===0))badge.hidden=n===0;
    if(badge.textContent!==text)badge.textContent=text;
    if(button.getAttribute('aria-label')!==label){button.setAttribute('aria-label',label);button.title=label}
   })
  }
  function mark(){
   refreshMenuNotices();
   const rows=VillageMissions.list(records),first=rows[0],pending=rows.filter(x=>!x.paid&&x.active&&x.count>=x.goal).length
   const starter=first.id==='firstForest',done=starter&&first.count>=first.goal;
   firstTask.hidden=!starter
   if(starter){
    firstTask.dataset.done=String(done)
    firstTask.querySelector('span').textContent=done?'완료 · 보상 받기 ›':'이지 · 모험 시작 ›'
    firstTask.onclick=()=>{if(can()){board('',first.owner,first.id)}}
   }
   travel.hidden=starter||!(first.stage!=null&&first.active&&first.count<first.goal);travel.onclick=()=>{if(can())go(first)};travel.title=first.title;
   journal.textContent='미션'+(pending>0?' · 보상 '+pending:'')
   scene.querySelectorAll('.local').forEach((el,i)=>{
    const current=el.querySelector('.questLamp'),info=VillageMissions.indicator(rows,i);
    if(!info){current?.remove();el.setAttribute('aria-label',el.dataset.baseLabel);return}
    const {task,status}=info,key=task.id+':'+status;
    if(current?.dataset.key===key)return;
    current?.remove();
    const lamp=document.createElement('i'),done=status==='complete';
    lamp.className='questLamp';lamp.dataset.state=status;lamp.dataset.key=key;
    lamp.innerHTML=crystal+(done?'<b class="questCheck">✓</b>':'');
    lamp.title=done?'퀘스트 완료 · 보상 받기':status==='new'?'새 퀘스트':'퀘스트 진행 중';
    lamp.setAttribute('aria-hidden','true');
    el.setAttribute('aria-label',el.dataset.baseLabel+' · '+lamp.title);
    el.append(lamp)
   })
  }
  function syncQuestHero(){
   const old=hero.form
   Object.assign(hero,DumiRecords.journey(records))
   q('.hero b').innerHTML=hero.name+' <span>Lv.'+hero.level+'</span>'
   q('.hero strong').textContent=hero.pct
   q('.hero u').style.width=(hero.level===60?100:parseFloat(hero.pct))+'%'
   q('.hero em').textContent=hero.level===60?'최고 레벨 · 전직 완료':'다음 전직 · Lv.'+[20,40,60][hero.form]
   if(old!==hero.form){
    sprite.alt=hero.name;actor.setAttribute('aria-label',hero.name+' 쓰다듬기')
    streetPortrait(hero.form).then(url=>{jobArt=true;sprite.src=q('.hero img').src=url}).catch(()=>{sprite.src=q('.hero img').src=DumiCollection.image(hero.form,1)})
   }
   const bp=document.getElementById('bpCount');if(bp)bp.textContent=records.bp.toLocaleString('ko-KR')
   mark()
  }
  const questState=x=>x.paid?'paid':x.active&&x.count>=x.goal?'complete':!x.active?'new':'progress'
  const questStateText=x=>({paid:'수령 완료',complete:'보상 받기',new:'수락 가능',progress:'진행 중'})[questState(x)]
  const questGoal=x=>x.stage!=null?x.title:x.bit===4?'듐임팩터 강화 '+x.goal+'회 시도':x.bit===1?'던전 '+x.goal+'회 클리어':'몬스터 '+x.goal+'마리 처치'
  let missionFilter='all'
  function missionBoard(){
   const rows=VillageMissions.list(records)
   talk.classList.add('quests');talk.querySelector('#localName').textContent='미션'
   let body=talk.querySelector('.questBody')
   if(!body){body=document.createElement('section');talk.append(body)}
   body.className='questBody missionBody'
   body.onclick=e=>{if(e.target.matches('[data-forge]')){talk.close();window.DumiImpact.open()}};const filters=[['all','전체'],['new','수락 가능'],['active','진행 중'],['claim','보상 받기'],['paid','완료']]
   const matches=x=>missionFilter==='all'||missionFilter==='new'&&questState(x)==='new'||missionFilter==='active'&&questState(x)==='progress'||missionFilter==='claim'&&questState(x)==='complete'||missionFilter==='paid'&&x.paid
   const visible=rows.filter(matches)
   const accountGroups=['missions','weekly'].map(tab=>[tab,DumiProgress.entries(records,tab).map(x=>({...x,active:true,paid:x.claimed,count:x.value})).filter(matches)])
   const groups=[['모험 퀘스트',x=>x.stage!=null],['일일 미션',x=>x.id.startsWith('day')],['주간 미션',x=>x.id.startsWith('week')]]
   body.innerHTML='<button data-forge>✦ 듐임팩터 · 몬스터 강화</button><nav class="missionFilters" aria-label="미션 상태">'+filters.map(([key,label])=>'<button data-filter="'+key+'" aria-pressed="'+(missionFilter===key)+'">'+label+'</button>').join('')+'</nav><div class="missionList">'+groups.map(([label,filter])=>{
    const group=visible.filter(filter);if(!group.length)return ''
    return '<section class="missionGroup"><h3>'+label+'</h3>'+group.map(x=>'<button class="missionRow" data-task="'+x.id+'"><img src="assets/village/npc'+x.owner+'.webp" alt=""><span class="missionInfo"><b>'+questGoal(x)+'</b><small>'+locals[x.owner][2]+' · '+x.bp.toLocaleString()+' BP</small><progress value="'+Math.min(x.count,x.goal)+'" max="'+x.goal+'"></progress></span><span class="missionStatus" data-state="'+questState(x)+'"><b>'+questStateText(x)+'</b><small>'+Math.min(x.count,x.goal)+' / '+x.goal+'</small></span></button>').join('')+'</section>'
   }).join('')+accountGroups.map(([tab,group])=>group.length?'<section class="missionGroup"><h3>'+(tab==='weekly'?'주간 추가 보상':'일일 추가 보상')+'</h3>'+group.map(x=>'<button class="missionRow" data-account-mission="'+tab+'"><img src="assets/rewards/29.webp" alt=""><span class="missionInfo"><b>'+x.desc+'</b><small>'+x.name+' · '+(x.bp?x.bp.toLocaleString()+' BP':'아이템 보상')+'</small><progress value="'+Math.min(x.value,x.goal)+'" max="'+x.goal+'"></progress></span><span class="missionStatus" data-state="'+questState(x)+'"><b>'+questStateText(x)+'</b><small>'+Math.min(x.value,x.goal)+' / '+x.goal+'</small></span></button>').join('')+'</section>':'').join('')+(visible.length||accountGroups.some(([,g])=>g.length)?'':'<p class="missionEmpty">해당하는 미션이 없어요.</p>')+'</div><footer><button data-extra>일일·주간 추가 보상</button><button class="primary" data-close>닫기</button></footer>'
   body.querySelectorAll('[data-filter]').forEach(b=>b.onclick=()=>{missionFilter=b.dataset.filter;missionBoard()})
   body.querySelectorAll('[data-task]').forEach(b=>b.onclick=()=>{const x=rows.find(x=>x.id===b.dataset.task);if(x)board('',x.owner,x.id)})
   body.querySelectorAll('[data-account-mission]').forEach(b=>b.onclick=()=>{talk.close();openMissions(b.dataset.accountMission)})
   body.querySelector('[data-close]').onclick=()=>talk.close()
   body.querySelector('[data-extra]').onclick=()=>{talk.close();openMissions()}
   if(!talk.open){stop();talk.showModal()}talk.scrollTop=0
  }
  function board(message='',who=null,id=null,receipt=null){
   const rows=VillageMissions.list(records)
   const oldBody=talk.querySelector('.questBody');if(oldBody)oldBody.onclick=null
   const ready=x=>!x.paid&&x.active&&x.count>=x.goal
   const owner=who??(rows.find(ready)||rows[0]).owner
   const [_,role,name,line,action,service]=locals[owner]
   const tasks=rows.filter(x=>x.owner===owner)
   const x=receipt?.task||tasks.find(v=>v.id===id)||tasks.find(ready)||tasks[0]
   const done=ready(x),story=x.stage!=null,weekly=x.id.startsWith('week')
   const label=v=>v.stage!=null?(v.difficulty?'특수 의뢰':'마을 의뢰'):v.id.startsWith('week')?'주간 미션':'일일 미션'
   const reward=x.bp.toLocaleString()+' BP　·　'+(x.xp?'EXP +'+Number((x.xp*100/DumiRecords.stepXP).toFixed(3))+'%':'최고 레벨')+(x.id==='firstForest'?' · 숲빛 페리도트 1개 · 듀포레온':'')
   const map=story?mapConfig(x.stage).name:''
   const goal=story?x.title:x.bit===4?'듐임팩터 강화 '+x.goal+'회 시도':x.bit===1?'던전 '+x.goal+'회 클리어':'몬스터 '+x.goal+'마리 처치'
   const request=[
    '마을에 보낼 꾸러미가 쌓였어. 오늘 던전 두 곳을 다녀와 줄래? 같은 곳을 두 번 가도 돼.',
    '약초를 캘 길에 몬스터가 몰려들었어. 오늘 40마리만 물리쳐 줄래?',
    '이번 주에는 숲길 지도를 완성하려고 해. 던전을 열두 번 돌고 돌아와 줘.',
    '몬스터의 흔적을 기록하고 있어. 이번 주에 250마리를 물리치면 연구에 큰 도움이 될 거야.'
   ][owner]
   const speech=receipt?'고마워! 덕분에 마을에 큰 도움이 됐어. 약속한 보상을 챙겨 뒀어.':
    x.paid?'이번 부탁은 이미 마쳤어. 다음에 또 만나자!':
    done?'무사히 돌아왔구나! 부탁한 일을 다 해냈네. 보상을 받아 줘.':
    x.bit===4?'도안을 골라 수집한 몬스터를 강화해 봐. 실패해도 도전으로 인정할게!':!story?request:x.stage===0?'어서 와, 듀미! 초보자의 숲에서 첫 모험을 시작해 보자. 쓰러져도 괜찮아. 끝까지 도전하고 돌아와 줘.':
    x.difficulty?map+'에 '+(x.difficulty==='hero'?'히어로':'레전드')+' 난이도로 도전해 볼래? 승패와 관계없이 끝까지 싸우면 돼.':
    !x.active&&x.count>=x.goal?map+'에 벌써 다녀왔구나! 의뢰를 수락하면 바로 보상을 줄게.':
    [map+'에 전할 소식이 있어. 길을 막고 있는 보스를 물리쳐 줄래?',map+'에 약초를 구하러 가야 해. 보스를 물리쳐 길을 열어 줄래?',map+'의 길을 조사하고 있어. 보스를 쓰러뜨린 뒤 내게 돌아와 줘.',map+'의 수호자를 기록하려고 해. 전투를 마치고 이야기를 들려줄래?'][owner]
   talk.classList.add('quests')
   talk.querySelector('#localName').textContent=x.id==='firstForest'?'첫 퀘스트':'마을 의뢰'
   let body=talk.querySelector('.questBody')
   if(!body){body=document.createElement('section');talk.append(body)}
   body.className='questBody questDetail';
   body.innerHTML=`
    <div class="questBreadcrumb"><button data-missions>‹ 전체 미션</button><span class="missionStatus" data-state="${receipt?'paid':questState(x)}">${receipt?'수령 완료':questStateText(x)}</span></div>
    <div class="story"><img src="assets/village/npc${owner}.webp" alt=""><div><small>${role}</small> <b>${name}</b><p>${speech}</p></div></div>
    ${!receipt&&tasks.length>1?'<nav aria-label="대화 주제">'+tasks.map((v,i)=>'<button data-topic="'+i+'" aria-pressed="'+(x===v)+'">'+label(v)+(v.paid?' · 완료':ready(v)?' · 보상 받기':'')+'</button>').join('')+'</nav>':''}
    <div class="objective" aria-live="polite">
     <div class="quest-meta"><small>${story?x.tag:label(x)+' · '+(weekly?'월요일':'매일')+' 0시 갱신 (한국 시간)'}</small></div>
     <div class="line"><b>${goal}</b><span>${Math.min(x.count,x.goal)} / ${x.goal}</span></div>
     <progress value="${Math.min(x.count,x.goal)}" max="${x.goal}"></progress>
     ${receipt?'':x.paid?'<small>보상 수령 완료</small>':'<small>'+(story?(x.difficulty?'중도 이탈 제외':x.stage===0?x.hint:(!x.active&&x.count<x.goal?'수락 후 진행 · ':'')+'모든 난이도'):'자동 진행 · 자유 사냥 제외')+'</small>'}
     ${x.paid&&!receipt?'':'<output><small>의뢰 보상</small><b>'+reward+'</b></output>'}
     ${message?'<div class="note">'+message+'</div>':''}
    </div>
    <footer>${owner===3?'<button data-forge>듐임팩터</button>':''}<button data-service>전체 미션</button><button class="primary" data-next>${receipt?'확인':x.paid?'대화 마치기':!x.active?'의뢰 수락하기':done?'보상 받기':story?(x.id==='firstForest'?'첫 모험 시작하기':'퀘스트 하러 가기'):'던전 선택하기'}</button></footer>`
   body.querySelector('[data-missions]').onclick=()=>missionBoard()
   body.querySelectorAll('[data-topic]').forEach(b=>b.onclick=()=>board('',owner,tasks[+b.dataset.topic].id))
   if(owner===3)body.querySelector('[data-forge]').onclick=()=>{talk.close();window.DumiImpact.open()}
   body.querySelector('[data-service]').onclick=()=>missionBoard()
   const next=body.querySelector('[data-next]')
   next.onclick=()=>{
    if(!next.isConnected||!talk.open)return
    if(receipt||x.paid){missionFilter='all';missionBoard();return}
    if(window.DumiSave?.isBusy())return board('저장 중이에요. 잠시 후 다시 시도해 주세요.',owner,x.id)
    if(x.active&&!done){if(story)return go(x);talk.close();open('chooseStage');return}
    const fresh=VillageMissions.list(records).find(v=>v.id===x.id)
    if(!fresh||fresh.active!==x.active||fresh.paid||fresh.xp!==x.xp)return board('의뢰 정보가 바뀌었어요.',owner)
    if(!VillageMissions.act(records,x.id,gameStorage))return board('저장하지 못했어요. 다시 시도해 주세요.',owner,x.id)
    const lv=hero.level
    syncQuestHero()
    if(!x.active)return board('의뢰를 수락했어요.',owner,x.id)
    window.DumiAudio?.play(hero.level>lv?'level':'gift-pick')
    if(x.id==='firstForest')return showFirstForestReceipt(x)
    board((hero.level>lv?'레벨 업! ':'')+hero.name+' Lv.'+hero.level+' · '+hero.pct,owner,x.id,{task:x})
   }
   if(!talk.open){stop();talk.showModal()}
   talk.scrollTop=0
  }
  journal.onclick=()=>{if(can()){missionFilter='all';missionBoard()}}
  talk.addEventListener('close',()=>{talk.classList.remove('quests');talk.querySelector('.questBody')?.remove()})
  mark()
  let firstQuestPresented=false,firstRewardPresented=false
  function showFirstForestReceipt(task){
   talk.classList.add('quests');talk.querySelector('#localName').textContent='첫 퀘스트 완료!'
   const body=talk.querySelector('.questBody')||document.createElement('section')
   body.className='questBody welcomeBody';if(!body.isConnected)talk.append(body)
   const guest=!window.DumiSave?.isSignedIn()
   body.innerHTML='<div class="welcomeHero"><img src="v2/grove/8.webp" alt="듀포레온"><div><b>듀포레온 · 수집 완료!</b><p>초보자의 숲 수호자가 보스 도감에 등록되었어요. 수집 효과도 적용돼요.</p></div></div><div class="startGift"><img src="assets/rewards/29.webp" alt=""><div><small>획득한 보상</small><b>+'+task.bp.toLocaleString()+' BP</b><p>EXP +'+Number((task.xp*100/DumiRecords.stepXP).toFixed(3))+'%</p></div></div><div class="startGift"><img src="' +window.DumiTreasure.art[1]+'" alt=""><div><small>아이템 획득 · 보관함에 추가</small><b>숲빛 페리도트 × 1</b></div></div><p class="welcomeHint">'+(guest?'회원가입하면 지금까지의 레벨, BP, 아이템과 듀포레온을 계정에 저장해 다른 기기에서도 이어서 모험할 수 있어요.':'새로운 숲에 도전하고 더 많은 수호자를 모아 보세요.')+'</p><footer><button data-later>계속 모험하기</button>'+(guest?'<button class="primary" data-signup>회원가입하고 저장하기</button>':'')+'</footer>'
   body.querySelector('[data-later]').onclick=()=>talk.close()
   body.querySelector('[data-signup]')?.addEventListener('click',()=>{talk.close();window.DumiSave?.openGuestGate(true)})
   if(!talk.open){stop();talk.showModal()}talk.scrollTop=0
  }
  function showAdventureWelcome(){
   talk.classList.add('quests');talk.querySelector('#localName').textContent='모험의 시작'
   const body=document.createElement('section');body.className='questBody welcomeBody'
   body.innerHTML='<div class="welcomeHero"><img src="assets/dumi/forest0.webp?v=leaf107" alt=""><div><b>듀미의 숲에 온 걸 환영해!</b><p>듀미와 함께 숲을 탐험하고 나만의 수호자 도감을 완성해 봐.</p></div></div><div class="startGift"><img src="assets/rewards/29.webp" alt=""><div><small>모험의 시작 선물 · 지급 완료</small><b>2,000 BP</b></div></div><div class="bossPreview"><div><img src="v2/grove/8.webp" alt=""><span>듀포레온</span></div><div><img src="v2/orchardBloom/8.webp" alt=""><span>듀실바론</span></div><div><img src="v2/lotus/8.webp" alt=""><span>듀미르엘</span></div></div><div class="questLegend"><b>NPC 위 퀘스트 표시</b><span><i data-state="new"></i> 초록 · 새 퀘스트</span><span><i data-state="progress"></i> 회색 · 진행 중</span><span><i data-state="complete"></i> 금색 · 보상 받기</span></div><p class="welcomeHint">던전을 탐험해 경험치와 BP를 모으고, 노멀 이상에서 전리품과 수호자를 수집해요. 먼저 간단한 조작법을 알아볼까요?</p><footer><button class="primary" data-start>튜토리얼 시작하기</button></footer>'
   talk.append(body);body.querySelector('[data-start]').onclick=()=>talk.close()
   const owner=records
   talk.addEventListener('close',()=>{
    if(records!==owner||!host.isConnected)return
    const copy={...records,adventureWelcomeSeen:true}
    if(DumiRecords.save(gameStorage,copy))Object.assign(records,copy)
   },{once:true})
   stop();talk.showModal();talk.scrollTop=0
  }
  function maybeFirstQuest(){
   if(!active()||document.hidden||window.DumiSave?.isBusy()||window.DumiSave?.isRestoring?.()||party.hasLevelUp?.()||!can())return
   if(VillageMissions.ensureFirst(records,gameStorage))mark()
   if(records.firstForestQuest==='done'){
    if(!firstRewardPresented){firstRewardPresented=true;board('',0,'firstForest')}
    return
   }
   if(records.firstForestQuest!=='active'||records.totalRuns||records.runs?.length)return
   if(!records.progression?.welcome){
    const copy={...records};DumiProgress.welcome(copy)
    if(!DumiRecords.save(gameStorage,copy))return
    Object.assign(records,copy);syncQuestHero()
   }
   if(!records.adventureWelcomeSeen){showAdventureWelcome();return}
   if(!records.firstForestGuideDone){
    const owner=records
    forestGuide.open(()=>{
     if(records!==owner||!host.isConnected)return
     const copy={...records,firstForestGuideDone:true}
     if(DumiRecords.save(gameStorage,copy))Object.assign(records,copy)
    })
    return
   }
   if(!firstQuestPresented){firstQuestPresented=true;board('',0,'firstForest')}
  }
  let nextQuestCheck=0;
  function interact(){
   // NPCs stand on the street, directly below some facility signs.
   if(Math.abs(y)<=.04){
    let closest=-1,range=.035;
    locals.forEach(([u],i)=>{const delta=Math.abs(x-u);if(delta<range){closest=i;range=delta}});
    if(closest>=0){
     const npc=scene.querySelector('.local[data-job="'+closest+'"]');
     if(npc){npc.click();return}
    }
   }
   if(nearest>=0)open(doors[nearest][2]);else open('chooseStage')
  }
  function jump(){if(can()&&jumps<2){floor=null;vy=1.01;jumps++;window.DumiAudio?.play('jump')}}
  world.addEventListener('villagejump',jump,opt);
  const jumpButton=q('.fieldJump');let jumpPointer=null;
  jumpButton.onpointerdown=e=>{if(!can()||jumpPointer!==null||(e.pointerType==='mouse'&&e.button!==0))return;e.preventDefault();e.stopPropagation();jumpPointer=e.pointerId;jumpButton.setPointerCapture(e.pointerId);jumpButton.classList.add('pressed');jump()};
  const stopJump=e=>{if(e.pointerId===jumpPointer){jumpPointer=null;jumpButton.classList.remove('pressed')}};
  jumpButton.onpointerup=jumpButton.onpointercancel=jumpButton.onlostpointercapture=stopJump;
  window.addEventListener('blur',()=>{const id=jumpPointer;jumpPointer=null;jumpButton.classList.remove('pressed');if(id!==null&&jumpButton.hasPointerCapture(id))jumpButton.releasePointerCapture(id)},opt);
  jumpButton.onclick=e=>{if(e.detail===0)jump()};

  root.querySelectorAll('[data-open]').forEach(b=>b.onclick=()=>open(b.dataset.open));
  root.querySelectorAll('[data-dir]').forEach(b=>{
   b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);dir=+b.dataset.dir;goal=null};
   b.onlostpointercapture=()=>dir=0
  });
  scene.onpointerdown=e=>{if(!e.target.closest('button'))goal=clamp((e.clientX-scene.getBoundingClientRect().left)/scene.getBoundingClientRect().width,.04,.96)};
  actor.onclick=()=>{let now=performance.now();if(!can()||now-petAt<500)return;petAt=now;let n=party.petReward();if(n){q('output').textContent='+'+n+' BP';jump();setTimeout(()=>q('output').textContent='',460)}};
  window.addEventListener('keydown',e=>{
   if(!can()||e.metaKey||e.ctrlKey||e.altKey||/INPUT|TEXTAREA|SELECT/.test(e.target.tagName))return;
   if(['ArrowLeft','ArrowRight','KeyA','KeyD'].includes(e.code)){held.add(e.code);goal=null;e.preventDefault()}
   if(['ArrowDown','KeyS'].includes(e.code)&&!e.repeat){e.preventDefault();descend()}
   if(['ArrowUp','KeyW','KeyE'].includes(e.code)&&!e.repeat){e.preventDefault();interact()}
  },opt);
  window.addEventListener('keyup',e=>held.delete(e.code),opt);window.addEventListener('blur',stop,opt);
  for(let i=0;i<25;i++){let dot=document.createElement('span');dot.className='seed';dot.textContent='✦';dot.style.cssText='left:'+((i*47)%99)+'%;top:'+(30+i*17%46)+'%;animation-delay:-'+i*.71+'s;font-size:'+(7+i%6)+'px';scene.append(dot)}
  function frame(now){
   if(!host.isConnected){ctrl.abort();return}
   const dt=Math.min(.05,(now-last)/1000);last=now;
   const w=host.clientWidth,h=host.clientHeight,H=Math.max(h,w/2.32),W=H*3,top=(h-H)*Math.max(.12,.78-y*1.25);
   if(!window.__dumiTownEntered)enterTown();if(!can())stop();
   if(can()&&!document.hidden&&party.hasLevelUp?.()){
    townLevelReadyAt ||= now+350;
    if(now>=townLevelReadyAt){const levelUp=party.takeLevelUp?.();if(levelUp)celebrateLevelUp(levelUp)}
   }else townLevelReadyAt=0;
   if(now>=nextQuestCheck&&active()&&!document.hidden){nextQuestCheck=now+1000;mark();maybeFirstQuest()}
   const d=dir||Number(held.has('ArrowRight')||held.has('KeyD'))-Number(held.has('ArrowLeft')||held.has('KeyA'));
   const prev=x,speed=dt*.176;
   if(d)x+=d*speed;else if(goal!==null){x+=clamp(goal-x,-speed,speed);if(Math.abs(goal-x)<.001)goal=null}
   x=streetPosition=clamp(x,.04,.96);
   if(can())stepField(dt);
   const move=x!==prev,a=move?(x<prev?2:5):face;
   if(a!==face){if(!jobArt)sprite.src=images[a];face=a}
   if(jobArt)sprite.style.scale=a===5?'-1 1':'1 1'
   const aim=clamp(x*W-w/2,0,W-w);cam=cam===null?aim:clamp(cam+(aim-cam)*(1-Math.exp(-dt*10)),0,W-w);
   signs.forEach(b=>b.style.top=Math.max(80-top,H*.545)+'px');
   scene.style.width=W+'px';scene.style.height=H+'px';scene.style.transform='translate3d('+(-Math.round(cam))+'px,'+Math.round(top)+'px,0)';
   const size=.70*.7*clamp(h*(.14+.015*hero.form),54,150+hero.form*10);
   actor.style.width=size+'px';actor.style.left=shade.style.left=x*100+'%';shade.style.width=size*.68+'px';
   shade.style.top=(78-(floor?.z||0)*100)+'%';actor.style.top=(78-y*100)+'%';actor.style.marginTop=move&&!y?-Math.abs(Math.sin(now*.014))*size*.065+'px':'0';
   party.wear?.(sprite,jobArt?1:a);
   nearest=doors.findIndex(([u])=>Math.abs(u-x)<.071);
   signs.forEach((b,i)=>b.classList.toggle('near',i===nearest));

   requestAnimationFrame(frame)
  }
  frame(last)
 };
 bg.onerror=()=>{
  bg.onerror=()=>{bg.style.visibility='hidden';bg.removeAttribute('src')};
  bg.src='assets/village/canopy.webp?v=sideview1';
 };
 bg.src='assets/village/canopy-hd.webp?v=sideview1';
 mount();
}

window.addEventListener('DOMContentLoaded',()=>{
const forestAlbum=(()=>{
 const names=['초보자의 숲','성장의 숲','이슬의 숲','황금빛 숲','노을의 숲','달빛의 숲','서리의 설산','물빛 심해','불꽃의 협곡']
 const folders=['grove','orchard','ripple','ginkgo','ember','moon','frost','sea','lava']
 const entries=new Map(), routes={}
 const labels=['듀젤리 듀리프 듀코른','듀플리 듀비니 듀헤지','듀드롭 듀프리 듀셀린','듀루미엘 듀리안 듀브론','듀나비 듀냥 듀꼬북','듀셀리아 듀루네 듀크레센','서리날개 눈솔이 빙갑이','복실핀 루미앙 소라칸','듀플릿 듀드라 듀볼칸']
 Object.assign(labels,{9:'듀클라우 듀에어린 듀레오',10:'듀엘피 듀오르빗 듀루체',12:'듀스카라 듀네프 듀스콜피',13:'듀루미 듀미호 듀실드',14:'듀메테오 듀젤리 듀그래비',15:'듀배트 듀펜릴 듀타우로',11:'듀뱃 듀프로그 듀비틀',16:'듀파이어 듀플레임 듀타이거',17:'듀스톤 듀아머 듀라이노',18:'듀호크 듀울프 듀매머드',19:'듀엔젤 듀피콕 듀페가수스',20:'듀볼트 듀코브라 듀고릴라'})
 for(const stage of new Set([...Array.from({length:21},(_,i)=>i),...Object.keys(newMaps).map(Number)])){
  const zone=newMaps[stage], area=zone?.name||names[stage]||mapConfig(stage).name
  routes[stage]=[2,3,4].map(i=>{
   const m=zone?.mobs?.[i-2],base=zone?.base??stage
   const id=(stage===28?'v2/eclipse/'+i:m?.src)||(stage>=9&&stage<=20?'assets/mobs/'+stage+'-'+(i-1):folders[base]?'v2/'+folders[base]+'/'+i:'v2/wood/'+(i-1))
   if(!entries.has(id))entries.set(id,{id,name:m?.name||labels[base]?.split(' ')[i-2]||(stage===0?['새싹젤리','꼬물잎','도토리콩'][i-2]:area+' · 0'+(i-1)),areas:[]})
   const entry=entries.get(id);entry.areas.push(area);return entry
  })
 }
 const pool=[...entries.values()]
 const read=m=>({tries:0,pieces:0,owned:false,...records.mobAlbum?.[m.id]})
 const palette=['#72eda5','#ffab59','#83ccff','#f69aca','#bca5ff','#f7df76']
 for(const [index,m] of pool.entries()){
  m.hue=(index*137)%360
  m.color=palette[index%palette.length]
  // Keep existing album and scroll IDs when changing portraits.
  m.art=m.id.replace('v2/orchard/','v2/orchardBloom/').replace('v2/ripple/','v2/lotus/').replace('v2/eclipse/','v2/noon/').replace(/^assets\/mobs\/(9|10|15)-(\d)$/,(_,n,k)=>'v2/'+({9:'aerie',10:'astral',15:'eclipse'})[n]+'/'+(+k+1))+'.webp'
 }
 function source(stage,i){
  const m=routes[stage]?.[i-2]
  if(!m||state.mapStage!==stage||!['forest-run','running'].includes(mode))return null
  return {id:m.id,hue:m.hue,name:m.name}
 }
 function collect(scroll){
  const m=entries.get(scroll?.id)
  if(!m||!routes[state.mapStage]?.includes(m)||!['forest-run','running'].includes(mode))return '소환서 확인 실패'
  if(state.pendingForest&&!state.fieldSession){
   const pending=state.pendingForest.scrolls
   pending[m.id]=(pending[m.id]||0)+1
   state.pickedItems[m.id]=(state.pickedItems[m.id]||0)+1
   return m.name+' 소환서 +1'
  }
  const a=read(m);a.tries=Number(a.tries)+1
  const copy={...records,mobAlbum:{...records.mobAlbum,[m.id]:a}}
  if(!DumiRecords.save(gameStorage,copy))return '소환서 저장 실패'
  records.mobAlbum=copy.mobAlbum
  const run=state.pickedItems??={};run[m.id]=(run[m.id]||0)+1
  return m.name+' 소환서 +1'
 }
 function actionCounts(){
  return {scrolls:pool.filter(m=>read(m).tries>0).length,exchanges:pool.filter(m=>read(m).pieces>=20).length}
 }
 function inventory(){
  const amount=m=>Number(read(m).tries)+(state.pendingForest?.scrolls[m.id]||0);return pool.filter(m=>amount(m)>0).map(m=>({name:m.name+' 소환서',n:amount(m),i:m.id,hue:m.hue,group:'소환서',desc:'마을 소환대에서 '+m.name+' 소환 · 성공률 30%',got:state.pickedItems?.[m.id]}))
 }
 const sets=Object.values(routes).filter(team=>new Set(team).size===3)
 const setCount=(team,r)=>team.filter(m=>r.mobAlbum?.[m.id]?.owned).length
 const setAttack=r=>sets.filter(team=>setCount(team,r)===3).length
 const duplicateMonsterBP=1000,maxMonsterBP=100000000;
 function rewardDuplicateMonster(copy){const before=Math.max(0,Math.min(maxMonsterBP,Number(copy.bp)||0));copy.bp=Math.min(maxMonsterBP,before+duplicateMonsterBP);return copy.bp-before}
 const duplicateNote=amount=>amount===duplicateMonsterBP?'중복 소환 · +1,000 BP 지급':amount>0?'중복 소환 · +'+amount.toLocaleString('ko-KR')+' BP 지급 (보유 한도 1억 BP)':'중복 소환 · BP 보유 한도 도달';
 function setInfo(m,pic){
  const team=sets.find(group=>group.includes(m))
  if(!team)return ''
  const n=setCount(team,records)
  return '<div class="team"><b>던전 세트 '+n+'/3 · '+(n===3?'공격력 +1 적용 중':'완성 시 공격력 +1')+'</b><div>'+team.map(o=>'<button type="button" data-member="'+pool.indexOf(o)+'" aria-label="'+o.name+(read(o).owned?' 수집 완료':' 미수집')+'">'+pic(o)+(read(o).owned?'✓ ':'')+o.name+'</button>').join('')+'</div></div>'
 }
 function open(draw=false){
  if(document.getElementById('forestAlbum'))return
  const d=document.createElement('dialog');d.id='forestAlbum'
  d.style.cssText='position:fixed;inset:0;margin:auto;box-sizing:border-box;width:min(680px,96vw);max-height:94dvh;padding:0;border:clamp(14px,3vw,24px) solid transparent;border-image:var(--dumi-frame) 68 fill stretch;border-radius:0;background:transparent;color:#13422e;overflow:auto;overscroll-behavior:contain;filter:drop-shadow(0 8px 12px #062b2066)'
  document.body.append(d);const root=d.appendChild(document.createElement('div')).attachShadow({mode:'open'})
  let pendingPublish=null
  d.onclose=()=>{pendingPublish?.();pendingPublish=null;d.remove()}
  d.oncancel=e=>{if(busy)e.preventDefault()}
  let bossTab=draw==="boss",bossId=null,filter=0,bookScroll=0,selected=null,msg='',busy=false,scroll=0,result=null
  const pic=m=>'<img alt="" src="'+m.art+'">'
  const outcome=()=>result?`<output role="status" aria-atomic="true" class="summon-outcome ${result.win?'success':'failure'}"><span class="outcome-icon" aria-hidden="true">${result.win?'✓':'×'}</span><span class="outcome-copy"><strong>${result.win&&result.duplicate?(result.reward>0?'+'+result.reward.toLocaleString('ko-KR')+' BP 획득!':'중복 소환'):result.exchange?'교환 완료!':result.win?'소환 성공!':'소환 실패'}</strong><small>${result.detail}</small>${result.set?'<small class="outcome-bonus">세트 완성 · 공격력 +1</small>':''}</span></output>`:'';
  const seal=()=>result?`<span class="summon-seal ${result.win?'success':'failure'}" aria-hidden="true">${result.win?'✓':'×'}</span>`:'';
  const altarState=()=>result?(result.win?'summon-won':'summon-lost'):busy?'casting':'';
  function act(){
   if(!selected||busy||!d.open)return
   result=null;msg='';
   const a=read(selected),copy={...records},exchange=!draw&&a.pieces>=20
   if(window.DumiSave?.isBusy()){msg='저장 중이에요. 잠시 후 다시 시도해 주세요.';return render()}
   if(exchange)a.pieces-=20
   else{if(!(a.tries>0))return;a.tries--}
   const previous=setAttack(records),duplicate=a.owned,win=exchange||Math.random()<.30;
   let reward=0;
   if(win){
    if(a.owned)reward=rewardDuplicateMonster(copy)
    else a.owned=true
   }
   copy.mobAlbum={...records.mobAlbum,[selected.id]:a}
   pendingPublish=DumiRecords.stageReward(gameStorage,records,copy)
   if(!pendingPublish){msg='저장 실패 · 소모되지 않았어요.';return render()}
   busy=true;render()
   const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches
   setTimeout(()=>{
    if(!d.open){pendingPublish?.();pendingPublish=null;return}
    result={win,exchange,duplicate,reward,detail:!win?'소환서 1장 소모 · 획득한 몬스터 없음':duplicate?duplicateNote(reward):'몬스터 도감 등록 완료',set:setAttack(copy)>previous}
    render()
    if(win)window.DumiAudio?.play(duplicate||exchange?'gift-pick':'gift-fever')
    setTimeout(()=>{
     pendingPublish?.();pendingPublish=null;busy=false;if(d.open)render()
    },reduced?120:650)
   },reduced?100:760)
  }
  function render(){
   const gallery=!draw
   d.style.width='min(1180px,96vw)'
   if(gallery&&!selected)selected=pool.find(m=>read(m).owned)||pool[0]
   const list=draw&&!bossTab?pool.filter(m=>read(m).tries>0):pool
   // Keep the last scroll target visible with its inline result.
   if(draw&&!bossTab&&selected&&(busy||msg||result)&&!list.includes(selected))list.push(selected)
   if(draw&&!bossTab&&!list.includes(selected))selected=list[0]||null
   const got=pool.filter(m=>read(m).owned).length,a=selected&&read(selected)
   const title=draw?'소환대':'몬스터 도감'
   const exchange=!draw&&a?.pieces>=20
   d.setAttribute('aria-label',title)
   root.innerHTML=`<style>
${document.getElementById('fortune-close-skin')?.textContent || ''}
*{box-sizing:border-box}
main{padding:0 8px 6px;text-align:center;font:600 14px/1.45 Pretendard,system-ui;color:#164431;letter-spacing:-.03em}
header{display:flex;align-items:center;gap:8px;justify-content:space-between}
header strong{width:min(46%,190px);height:58px;display:grid;place-items:center;padding-top:10px;font-size:19px;background:var(--dumi-plaque) center/100% 100% no-repeat}
small,p{font-size:13px}p{margin:8px auto}
button,select,header small{font:inherit;cursor:pointer;background:none;color:#fffae3;border:7px solid transparent;border-image:var(--dumi-secondary) 20 fill stretch;min-height:44px;padding:3px 10px;max-width:100%}
header small{cursor:default;min-height:0;font-size:12px;border-image-source:var(--dumi-badge)}
header button{font-size:22px;padding:0;width:44px;border-image:var(--dumi-icon) 19 fill stretch}
select{color:#184832;border-image:var(--dumi-input) 18 fill stretch}
button:disabled{cursor:default;border-image-source:var(--dumi-disabled)}
button:enabled:hover{filter:brightness(1.13)}
button:enabled:active{transform:translateY(1px)}
button:focus-visible{outline:3px solid #d78922}
section{isolation:isolate;position:relative;overflow:hidden;margin:10px 0;padding:10px;color:#fff8db;background:radial-gradient(ellipse at 50% 40%,#338861,#0a3e34 55%,#062820);border:4px double #e5c478;box-shadow:0 0 0 2px #18543e;border-radius:9px}
section:before,section:after{content:'✦';color:#ffe38e;position:absolute;top:9px;left:14px}
section:after{left:auto;right:14px}
.altar{position:relative;display:grid;place-items:center;margin:auto;width:min(210px,80%);height:clamp(98px,18dvh,150px);isolation:isolate}
.altar:before{content:'';position:absolute;bottom:11%;width:88%;height:26%;border:4px double #f7d988;border-radius:50%;background:radial-gradient(ellipse,#aefbd6,#288d65 55%,#124738);box-shadow:0 6px #092d25,0 0 24px var(--glow);z-index:-1}
.altar img{position:absolute;width:80%;height:84%;bottom:15%;object-fit:contain;filter:drop-shadow(0 0 9px var(--glow))}
i{display:block;width:46px;height:46px;margin:auto}.altar i{position:absolute;right:0;bottom:10px}
output{display:block;color:#ffe490;font-size:13px;margin:3px auto}output:empty{display:none}
#act,#book{margin-top:8px;min-width:155px;font-weight:800}
#act:enabled,.prize button{border-image:var(--dumi-primary) 16 49 fill stretch;border-width:7px 22px}
nav{display:grid;grid-template-columns:repeat(auto-fill,minmax(94px,1fr));gap:6px;max-height:28dvh;overflow:auto;overscroll-behavior:contain;padding:3px}
nav button{font-size:12px;padding:3px 0;position:relative;overflow-wrap:anywhere}
nav img{width:54px;height:52px;object-fit:contain;display:block;margin:auto}
nav i+img{position:absolute;width:30px;height:30px;right:3%;top:20px;filter:drop-shadow(0 1px 2px #042)}
nav small{display:block;font-size:11px;color:#ffecae}
.hidden img{filter:brightness(.35) saturate(.4)}
nav [aria-pressed=true]{border-image-source:var(--dumi-primary);outline:2px solid #f5b83a;outline-offset:1px}
.casting img{animation:charge .75s ease-in both}
@keyframes charge{60%{transform:translateY(-10px);filter:brightness(2)}100%{transform:scale(.15);opacity:0}}
.prize{padding:14px 6px;animation:dawn .55s ease-out}
.prize h2{font-size:clamp(21px,4vw,30px);color:#ffe39a;margin:6px 0;text-shadow:0 2px 5px #08311e}
.prize strong{display:block;font-size:21px}
.prize p{margin:3px auto 12px;color:#ffedb3}
.prize .altar{pointer-events:none;height:clamp(116px,30dvh,260px);width:min(320px,83%);margin:8px auto}
.prize img{animation:reveal .72s cubic-bezier(.18,.85,.32,1.35) both;filter:drop-shadow(0 0 12px #fff4bd) drop-shadow(0 0 22px var(--glow))}
.prize .altar:after{content:'';position:absolute;z-index:-2;width:154%;aspect-ratio:1;background:repeating-conic-gradient(#ffeb995c 0deg,transparent 8deg,transparent 18deg);mask-image:radial-gradient(#000 8%,transparent 69%);animation:rays 18s linear infinite}
.altar em{position:absolute;left:50%;top:50%;color:#ffefad;font-size:19px;text-shadow:0 0 7px #ffffbb;animation:star 1.7s ease-out var(--delay) 2 both;pointer-events:none}
@keyframes rays{to{transform:rotate(360deg)}}
@keyframes star{0%{opacity:0;transform:scale(.2)}30%{opacity:1}100%{opacity:0;transform:translate(var(--x),var(--y)) rotate(150deg) scale(.5)}}
@keyframes reveal{from{opacity:0;transform:scale(.18) translateY(45px);filter:brightness(4)}}
@keyframes dawn{from{box-shadow:inset 0 0 90px #ffdf87}}
.prize button{min-width:110px}
.prize.miss h2{color:#ffb7a7}
.prize.miss .altar:after{display:none}
.prize.miss img{animation:none;filter:saturate(.55);opacity:.78}
.prize .used{margin:10px auto 16px;padding:10px;background:#062c29;border-radius:10px;color:#ceeee4;font-size:15px}
.prize .used b{color:#ffe299}
.prize #retry{margin-left:8px}
.prize #accept:has(+button){background:#214c42;color:#ffecb3;border-color:#719789}
.album .facts small{font-size:13px;color:#c6e4dc}
@media(max-width:480px){main{padding:0;font-size:13px}header{gap:3px}header strong{font-size:16px;height:46px}header small{padding:2px;font-size:11px}nav{grid-template-columns:repeat(3,1fr)}}
@media(max-height:540px){.prize .altar{height:105px}.prize{padding:4px}.prize h2,.prize p{margin:0}.prize strong{font-size:16px}}
.album{height:min(74dvh,670px);display:grid;grid-template-rows:auto minmax(0,1fr);gap:13px;padding:0 8px 7px}
.album header{gap:16px}
.total{margin-left:auto;text-align:left;display:grid;gap:4px;font-size:13px}
.total progress{width:clamp(94px,16vw,210px);height:7px;border:none;appearance:none;background:#dbd9bc;border-radius:8px;overflow:hidden}
progress::-webkit-progress-bar{background:#dbd9bc}progress::-webkit-progress-value{background:linear-gradient(90deg,#11734b,#74bd65)}
.spread{display:grid;grid-template-columns:minmax(0,1.7fr) minmax(0,1fr);gap:18px;min-height:0}
.shelf{display:grid;grid-template-rows:auto minmax(0,1fr);gap:9px;min-height:0}
.tabs{display:flex;gap:5px;padding:3px;background:#e9e4ce;border-radius:10px}
.tabs button{border:0;color:#355748;flex:1;min-height:36px;padding:4px 0;font-size:13px;border-radius:8px}
.tabs button[aria-pressed=true]{background:linear-gradient(#276848,#104432);color:#fff4c6;box-shadow:0 2px 3px #23361433}
.album nav{grid-auto-rows:max-content;max-height:none;grid-template-columns:repeat(5,minmax(0,1fr));gap:9px;align-content:start;scrollbar-color:#8caa86 transparent;scrollbar-width:thin;touch-action:pan-y}
.album nav button{background:linear-gradient(#fffdf2,#f0e8cc);color:#184531;border:1px solid #cebc8c;border-radius:10px;padding:6px 2px;box-shadow:0 2px 0 #77652a22;font-size:13px}
.album nav button[aria-pressed=true]{outline:2px solid #d99f39;background:radial-gradient(ellipse at 50% 30%,#458668,#093c31);color:#fff4c2;border-color:#ffe7a3}
.album nav img{width:90%;height:clamp(66px,10.5dvh,105px);margin-bottom:4px;filter:drop-shadow(0 3px 2px #28392924)}
.album .hidden img{filter:grayscale(.7);opacity:.72}
.album nav small{color:inherit;opacity:.85;margin-top:2px}
.album nav .owned:before{content:'✓';position:absolute;background:#197052;color:white;top:4px;left:5px;border-radius:50%;width:18px;line-height:18px;z-index:1}
.album section{margin:2px;display:flex;flex-direction:column;align-items:center;gap:10px;padding:20px 14px;min-height:0;overflow:auto}
.album .altar{flex:1;width:100%;min-height:95px;max-height:340px;display:flex;justify-content:center}
.album .altar img{width:95%;height:87%;bottom:12%;filter:drop-shadow(0 6px 7px #031e24a6)}
.album .altar:before{width:70%;height:12%;bottom:6%}
.album h2{font-size:clamp(19px,2vw,26px);margin:0;color:#ffe7a2}
.album .area{color:#d1e9db;font-size:13px}
.album .facts{width:92%;border-block:1px solid #dfce8c66;padding:9px 0;color:#fff3c3}
.album #act{margin:0;width:87%}
.album .serial{color:#ffe4a0;letter-spacing:.08em;font-size:12px}
.album output{margin:0;line-height:1.4}
.album output.result,.album output.failed{font-weight:800;font-size:14px;color:#91ffce}
.album output.failed{color:#ffb6a3}
.team{width:100%;color:#ffdf99;font-size:13px}
.team div{display:flex;justify-content:center;gap:4px;margin-top:5px}
.album .team button{display:grid;justify-items:center;min-width:0;flex:1;background:#092926;border:1px solid #d8c58e55;padding:3px;color:#fff4cd;font-size:11px;line-height:1.35}
.team img{width:42px;height:36px;object-fit:contain}
.team button[aria-label$="미수집"] img{filter:grayscale(1);opacity:.58}
@media(max-width:620px) and (orientation:portrait){.album .team,.album section #act{grid-column:1/-1}.album section .altar{grid-row:1/4}.team img{height:25px}.album header .total{font-size:11px}}
@media(max-height:570px) and (orientation:landscape){.album section .altar{min-height:46px}.team img{display:none}.album .team{font-size:11px}.album section>*{flex-shrink:0}}
.album nav p{grid-column:1/-1;padding:30px 5px}
@media(max-width:1000px){.album nav{grid-template-columns:repeat(4,minmax(0,1fr))}.spread{gap:10px;grid-template-columns:1.45fr 1fr}}
@media(max-width:760px){.album nav{grid-template-columns:repeat(3,minmax(0,1fr))}.album{padding:0}.tabs button{font-size:11px}}
@media(max-height:600px){.album{height:calc(94dvh - 54px);gap:5px}.album header strong{height:39px;padding-top:5px;font-size:15px}.album header button{min-height:34px;width:36px;font-size:16px}.album section{padding:5px;gap:3px}.album .altar{min-height:56px}.album h2{font-size:17px}.album .facts{padding:3px}.album #act{min-height:32px;padding:0}.album .area,.album .facts{font-size:11px}.album .serial{display:none}.album nav img{height:57px}.tabs button{min-height:29px}}
@media(max-width:620px) and (orientation:portrait){.album{height:calc(92dvh - 36px);gap:6px}.album header{gap:6px}.spread{grid-template-columns:1fr;grid-template-rows:auto minmax(0,1fr)}.album section{grid-row:1;display:grid;grid-template-columns:40% 1fr;gap:4px;padding:10px 5px}.album .altar{grid-row:1/6;height:145px}.album section:before,.album section:after{display:none}.album .facts,.album .area{font-size:11px;padding:3px;width:100%}.album #act{font-size:12px;min-width:0;width:100%;padding:2px;min-height:36px}.album .serial{display:none}.album nav img{height:70px}.tabs{gap:1px}.album output{grid-column:1/-1}}
@media(prefers-reduced-motion:reduce){*,*:after{animation:none!important}.altar em{display:none}}
main{color:var(--jade-muted)}header strong{background:none;color:#ffe6a1;text-align:left;display:block;height:auto;padding:0;width:auto}header strong:before{content:'◆';color:#69eac4;margin-right:9px}
button,select,header small,nav button,button:disabled{background:var(--jade-tile);border:1px solid #517164;border-radius:10px;padding:7px;color:var(--jade-ink);box-shadow:none}
header button{background:#ffffff18;color:#ffe6a1;width:36px;height:36px;padding:0;font-size:20px}
section{border:1px solid #ad985c;background:#0a2827;border-radius:12px}
nav [aria-pressed=true]{outline:0;border-color:#ffdc83;box-shadow:inset 0 0 10px #ffdc8355}
#act:enabled,.prize button,#book{border:1px solid #ffdf91;background:#ffdf91;color:#173c34;padding:9px 16px}
button:disabled{opacity:.6}option{background:#143934}
.tray{overflow:auto;min-height:0}.tray nav{overflow:visible}.types{flex-wrap:wrap;margin-bottom:6px}.types button{flex:1 0 28%;font-size:12px}.album header #book{min-width:0;flex-shrink:0;margin-top:0;margin-left:auto;width:auto;padding:0 12px;min-height:34px;font-size:13px}.album progress{max-width:95%;accent-color:#f5cb65}
.album nav button{overflow-wrap:anywhere;min-height:max-content;line-height:1.3;display:flex;flex-direction:column;align-items:center;justify-content:center;min-width:0}
.album nav img{flex:none;margin:0 auto 5px;object-fit:contain}
.album nav small{display:block;font-size:11px}
.album .tabs{background:#072a25;border:1px solid #608574;padding:4px}
.album .tabs button{color:#e2f4e8;background:linear-gradient(#27574e,#163e38);border:1px solid #477167;word-break:keep-all}
.album .tabs button[aria-pressed=true],.album #act:enabled,.album header #book{background:linear-gradient(#fff5bb,#ffdb79 53%,#ecae40);color:#17392e;border:1px solid #ffe49c;box-shadow:inset 0 1px #fffbd3,0 2px 4px #001c1880}
.album header button[aria-label="닫기"]{display:grid;place-items:center;width:44px;height:44px;min-width:44px;min-height:44px;flex:0 0 44px;padding:0;border:1px solid #bda66d;border-image:none;border-radius:8px;background:#10352e;color:#ffedbd;font:650 26px/1 system-ui;box-shadow:inset 0 1px #f6dea326;touch-action:manipulation}.album header button[aria-label="닫기"]:hover{background:#29584b;border-color:#ffe1a1;filter:none}.album header button[aria-label="닫기"]:focus-visible{outline:2px solid #ffe1a1;outline-offset:3px}
.album section{background:radial-gradient(ellipse at 50% 36%,#215b4d,#092c29 65%)}
.album .altar img{width:82%;height:78%}
.album .tray nav button{position:relative}
.album .altar.summon-won:before{background:radial-gradient(ellipse,#fffac2,#e8b84f 48%,#8e652e);border-color:#fff1b0;box-shadow:0 0 22px #f6bc5fbb,0 6px #5e4c2c;animation:gold-ring .8s ease-out}
.album .altar.summon-won:after{content:'';position:absolute;inset:0;z-index:-2;pointer-events:none;background:repeating-conic-gradient(at 50% 65%,#ffe6a14d 0deg,transparent 7deg,transparent 24deg);mask-image:radial-gradient(ellipse,#000 5%,transparent 72%);animation:gold-burst .9s ease-out both}
.album .altar.summon-won img{filter:drop-shadow(0 0 13px #ffdf82aa) drop-shadow(0 5px 6px #06231d);animation:summon-rise .65s cubic-bezier(.2,.8,.3,1.25) both}
.album .altar.summon-lost:before{background:radial-gradient(ellipse,#7e7770,#3b4d49 55%,#153c35);border-color:#9f8b79;box-shadow:none;animation:dim-ring .55s ease-out}
.album .altar.summon-lost img{filter:grayscale(.85) brightness(.72) drop-shadow(0 5px 6px #06231d);opacity:.7;animation:summon-miss .5s ease-out}
.summon-seal{position:absolute;right:8%;top:8%;z-index:2;width:clamp(30px,4vw,43px);aspect-ratio:1;display:grid;place-items:center;border-radius:50%;font-size:clamp(20px,2.5vw,29px);font-weight:900;border:2px solid;line-height:1;animation:seal-in .4s ease-out both}
.summon-seal.success{background:#fce1a0;color:#31513a;border-color:#fff5c9;box-shadow:0 0 15px #ffdd80a8}
.summon-seal.failure{background:#633935;color:#ffd5cc;border-color:#e9a59a}
.album output.summon-outcome{display:flex;gap:10px;align-items:center;text-align:left;width:100%;border:1px solid;border-radius:10px;padding:9px 11px;flex-shrink:0;animation:outcome-in .3s ease-out both}
.album output.summon-outcome.success{background:linear-gradient(110deg,#51472f,#273e32);border-color:#dcc17a;color:#ffe4a0}
.album output.summon-outcome.failure{background:linear-gradient(110deg,#4f3332,#293936);border-color:#b77b72;color:#ffd0c3}
.outcome-icon{width:30px;height:30px;flex:0 0 30px;display:grid;place-items:center;border-radius:50%;border:1px solid currentColor;font-size:21px;font-weight:900;line-height:1}
.outcome-copy{min-width:0;display:grid;gap:2px}.outcome-copy strong{font-size:18px;font-weight:900;line-height:1.2;word-break:keep-all}.outcome-copy small{font-size:12px;color:inherit;line-height:1.35;word-break:keep-all;overflow-wrap:anywhere}.outcome-copy .outcome-bonus{color:#fff0ae;font-weight:800}
@keyframes gold-ring{from{opacity:.35;transform:scale(.75)}55%{transform:scale(1.14)}to{transform:scale(1);opacity:1}}
@keyframes gold-burst{from{opacity:0;transform:scale(.55) rotate(-10deg)}40%{opacity:1}to{opacity:.65;transform:scale(1.1) rotate(8deg)}}
@keyframes summon-rise{from{opacity:.2;transform:translateY(12px) scale(.82);filter:brightness(2)}to{opacity:1;transform:none}}
@keyframes dim-ring{from{filter:brightness(1.6)}to{filter:none}}
@keyframes summon-miss{0%,100%{transform:translateX(0)}25%{transform:translateX(-5px)}50%{transform:translateX(4px)}75%{transform:translateX(-2px)}}
@keyframes seal-in{from{opacity:0;transform:scale(1.4)}to{opacity:1;transform:scale(1)}}
@keyframes outcome-in{from{opacity:0;transform:translateY(5px)}to{opacity:1;transform:none}}
@media(max-width:620px) and (orientation:portrait){.album output.summon-outcome{grid-column:1/-1;padding:7px 10px}.outcome-copy strong{font-size:15px}.outcome-copy small{font-size:11px}.summon-seal{right:2%;top:5%}}
@media(max-height:600px){.album output.summon-outcome{padding:5px 8px;gap:6px}.outcome-icon{width:24px;height:24px;flex-basis:24px;font-size:17px}.outcome-copy strong{font-size:14px}.outcome-copy small{font-size:10px}}
 
.summon-simple .shelf>.tabs{grid-template-columns:1fr 1fr}
.summon-simple.no-target .spread{grid-template-columns:1fr}
.summon-simple.no-target .spread>section{display:none}
.summon-simple.no-target .tray{display:grid;min-height:180px;place-items:center}
.summon-empty{max-width:340px;color:#b9ded0;line-height:1.8;padding:24px}
.summon-empty b{font-size:17px;color:#ffe5a4}
.summon-simple .facts{padding:5px 0;border:0}
.summon-simple .altar{max-height:200px;min-height:76px}
@media(max-width:620px){.summon-simple.no-target .spread{display:block}}
</style><main></main>`
   if(draw){
    const main=root.querySelector('main')
    const bosses=bossTab?Array.from({length:36},(_,id)=>DumiGuardians.info(records,id)).filter(Boolean).sort((a,b)=>Number(b.pieces>=b.need)-Number(a.pieces>=a.need)||b.pieces/b.need-a.pieces/a.need):[]
    const rows=bossTab?bosses:list
    const g=bosses.find(g=>g.id===bossId)||bosses[0],m=g||selected
    if(g)bossId=g.id
    const ready=g?g.pieces>=g.need:!!m&&a.tries>0
    main.className='album summon-simple'+(!m?' no-target':'')
    main.innerHTML=`<header><strong>소환대</strong><button id="book">몬스터 도감</button><button aria-label="닫기">×</button></header>
    <div class="spread"><div class="shelf"><div class="tabs">${['몬스터 소환','보스 확정 소환'].map((t,i)=>'<button aria-pressed="'+(i===(bossTab?1:0))+'">'+t+'</button>').join('')}</div>
    <div class="tray"><nav>${rows.map(o=>'<button aria-pressed="'+(g?g.id===o.id:o===selected)+'">'+pic(o)+(g?'':'<i data-hue="'+o.hue+'" style="position:absolute;right:3px;top:4px;width:30px;height:30px"></i>')+o.name+'<small>'+(g?(o.pieces>=o.need?'✓ ':'')+o.pieces+' / '+o.need:'소환서 '+read(o).tries+'장')+'</small></button>').join('')||'<p class="summon-empty"><b>아직 소환할 몬스터가 없어요.</b><br>던전에서 몬스터 전용 소환서를 획득하면 여기에 표시돼요.</p>'}</nav></div></div>
    <section aria-live="polite"><span class="serial">${g?'보스 확정 소환':'몬스터 소환'}</span>
    <div class="altar ${altarState()}">${m?pic(m):'✦'}${seal()}</div>
    <h2>${m?.name||'소환할 몬스터 선택'}</h2>
    <div class="area">${g?'전리품을 모아 확정 소환할 수 있어요.':m?m.name+' 소환서 '+a.tries+'장 보유':'던전에서 소환서를 획득해 보세요.'}</div>
    <div class="facts">${g?g.material+' '+g.pieces+' / '+g.need+'개<br><progress value="'+g.pieces+'" max="'+g.need+'"></progress>':m?'성공 30% · 실패 70%<br><small>결과와 관계없이 소환서 1장을 사용해요.</small>':''}</div>
    ${result?outcome():`<output role="status" class="${!busy&&msg?'failed':''}">${busy?'소환 중…':msg||(m?(g?(g.owned?'중복 소환 시 영혼 조각 +1':''):a.owned?'중복 소환 성공 시 1,000 BP 지급':'성공 시 몬스터 도감에 등록돼요.'):'')}</output>`}
    <button id="act" ${ready?'':'disabled'}>${g?ready?'100% 확정 소환':'전리품 '+(g.need-g.pieces)+'개 부족':ready?(result&&!result.win?'다시 소환하기 · 1장 사용':'소환하기 · 1장 사용'):'전용 소환서 부족'}</button></section></div>`
    main.querySelector('[aria-label="닫기"]').onclick=()=>d.close()
    if(typeof lootIcon==='function'&&typeof battleDropArt!=='undefined'){
     main.querySelectorAll('[data-hue]').forEach(el=>{lootIcon(el,15);el.style.backgroundImage='url('+battleDropArt+')';el.style.filter='hue-rotate('+el.dataset.hue+'deg)'})
    }
    const tray=main.querySelector('.tray');tray.scrollTop=scroll
    if(busy){main.querySelectorAll('button,select').forEach(b=>b.disabled=true);return}
    main.querySelector('#book').onclick=()=>{draw=bossTab=false;filter=0;msg='';result=null;render();root.querySelector('nav [aria-pressed=true]')?.scrollIntoView({block:'nearest'})}
    main.querySelectorAll('.shelf>.tabs button').forEach((b,i)=>b.onclick=()=>{
     bossTab=i===1
     selected=null;scroll=0;msg='';result=null;render()
    })
    main.querySelectorAll('nav button').forEach((b,i)=>b.onclick=()=>{
     scroll=tray.scrollTop;if(g)bossId=rows[i].id;else selected=rows[i];msg='';result=null;render()
    })
    main.querySelector('#act').onclick=g?()=>{
     if(!main.isConnected||!d.open||busy||window.DumiSave?.isBusy()){msg='잠시 후 다시 시도해 주세요.';return render()}
     const copy=DumiGrowth.exchangeMaterials(records,g.id)
     const publish=copy&&DumiRecords.stageReward(gameStorage,records,copy)
     if(!publish){msg='소환하지 못했어요. 전리품은 그대로예요.';return render()}
     busy=true;render()
     DumiGuardians.reveal(DumiGuardians.info(copy,g.id),()=>{busy=false;msg='';result=null;scroll=0;if(d.open)render()},publish,copy)
    }:()=>{scroll=tray.scrollTop;act()}
    return
   }
   if(gallery){
    const filters=['전체','수집','미수집','소환서 보유']
    const groups=[pool,pool.filter(m=>read(m).owned),pool.filter(m=>!read(m).owned),pool.filter(m=>read(m).tries>0)]
    const shown=groups[filter]
    const main=root.querySelector('main')
    main.className='album'
    main.innerHTML=`<header><strong>몬스터 도감</strong><div class="total">수집 ${got} / ${pool.length}<br>세트 ${setAttack(records)}/${sets.length} · 공격력 +${setAttack(records)}<progress aria-label="수집 진행률" value="${got}" max="${pool.length}"></progress></div><button aria-label="닫기">×</button></header>
    <div class="spread"><div class="shelf"><div class="tabs">${filters.map((n,i)=>'<button aria-pressed="'+(filter===i)+'">'+n+' '+groups[i].length+'</button>').join('')}</div>
    <nav aria-label="몬스터 목록">${shown.map(m=>{const r=read(m);return '<button class="'+(r.owned?'owned':'hidden')+'" aria-pressed="'+(m===selected)+'">'+pic(m)+m.name+'<small>'+(r.tries?'소환서 '+r.tries+'장':r.owned?'수집 완료':'미수집')+'</small></button>'}).join('')||'<p>해당하는 몬스터가 없어요.</p>'}</nav></div>
    <section aria-live="polite"><span class="serial">No. ${String(pool.indexOf(selected)+1).padStart(3,'0')}</span>
    <div class="altar ${altarState()}">${pic(selected)}${seal()}</div>
    <h2>${selected.name}</h2><div class="area">${selected.areas.join(' · ')}</div>
    <div class="facts">${a.owned?'✓ 수집 완료':'미수집'}　·　소환서 ${a.tries}장${a.pieces?' · 재료 '+a.pieces+'/20':''}</div>
    ${setInfo(selected,pic)}
    ${result?outcome():`<output role="status">${busy?'교환 중…':msg}</output>`}
    ${'<button id="act">'+(exchange?'재료 20개 교환':'소환대 열기')+'</button>'}
    </section></div>`
    main.querySelector('header button').onclick=()=>{if(!busy)d.close()}
    if(busy){main.querySelectorAll('.spread button').forEach(b=>b.disabled=true);return}
    const nav=main.querySelector('nav')
    nav.scrollTop=bookScroll
    main.querySelectorAll('.tabs button').forEach((b,i)=>b.onclick=()=>{
     filter=i;bookScroll=0;msg='';result=null;selected=groups[i][0]||selected;render()
    })
    nav.querySelectorAll('button').forEach((b,i)=>b.onclick=()=>{
     bookScroll=nav.scrollTop;selected=shown[i];msg='';result=null;render()
     root.querySelector('nav [aria-pressed=true]')?.focus({preventScroll:true})
    })
    main.querySelectorAll('[data-member]').forEach(btn=>btn.onclick=()=>{
     selected=pool[Number(btn.dataset.member)];filter=0;msg='';result=null;render()
     root.querySelector('nav [aria-pressed=true]')?.scrollIntoView({block:'nearest'})
    })
    const action=main.querySelector('#act')
    if(action)action.onclick=exchange?act:()=>{bookScroll=nav.scrollTop;draw=true;if(!a.tries)selected=null;scroll=0;msg='';result=null;render()}
    return
   }

  }
  render();d.showModal()
 }
 function rollPrize(copy,random){
  const roll=Math.floor(random()*10000)
  if(roll<100){
   const hit=DumiGuardians.drawBoss(copy,random)
   if(hit==='full')return null
   const [type,id]=hit.split(':'),g=DumiGuardians.info(copy,id)
   return ['보스',g.name,g.art,type==='duplicate'?'중복 · 영혼 조각 +1':'보스 도감 등록 · '+DumiGuardians.perk(id),true]
  }
  if(roll<2400){
   const m=pool[Math.floor(random()*pool.length)],a={tries:0,pieces:0,...copy.mobAlbum?.[m.id]}
   const scroll=roll>=400,dup=a.owned;let reward=0;
   if(scroll)a.tries=Number(a.tries)+1
   else if(dup)reward=rewardDuplicateMonster(copy)
   else a.owned=true
   copy.mobAlbum={...copy.mobAlbum,[m.id]:a}
   return scroll?['소환서',m.name+' 소환서',m.art,'소환대에서 사용 가능 · 1장',true]:
    ['일반 몬스터',m.name,m.art,dup?duplicateNote(reward):'몬스터 도감에 등록했어요',true]
  }
  if(roll<7400){
   const [min,count]=roll<7300?[100,900]:roll<7395?[1000,2000]:[3000,7001]
   const amount=min+Math.floor(random()*count)
   copy.bp=Math.min(100000000,copy.bp+amount)
   return ['BP','+'+amount.toLocaleString('ko-KR')+' BP','',copy.bp===100000000?'보유 한도 1억 BP 도달':'보유 BP에 더했어요',amount>=1000]
  }
  return ['꽝','다음 기회에!','','이번에는 보상이 없어요',false]
 }
 function luckyDraw(){
  if(document.getElementById('forestLuck'))return
  const d=document.createElement('dialog');d.id='forestLuck'
  const root=document.createElement('div')
  d.append(root);const ui=root.attachShadow({mode:'open'})
  d.style.cssText='width:min(450px,94vw);max-width:94vw;max-height:92dvh;overflow:auto;padding:0;border:2px solid #dab971;border-radius:20px;background:linear-gradient(145deg,#185344,#082b26);color:#fff6d4;box-shadow:0 20px 70px #001a18aa;touch-action:pan-y'
  ui.innerHTML=`<style>
${document.getElementById('fortune-close-skin')?.textContent || ''}

  *{box-sizing:border-box}section{font:700 15px/1.45 Pretendard,system-ui,sans-serif;letter-spacing:-.03em;text-align:center;padding:17px;background:transparent;color:#fff7dd}
  header,aside{display:flex;justify-content:space-between;align-items:center;gap:6px}header{font-size:20px;color:#ffe6a4}button{cursor:pointer;font:inherit;color:inherit;border-radius:10px;border:1px solid #bfa36c;background:#12382e;min-height:40px}header button{width:40px}header span{margin-left:auto;font-size:14px}
  main{isolation:isolate;position:relative;overflow:hidden;margin:14px 0 10px;padding:12px 4px;border:1px solid #608678;border-radius:14px;background:radial-gradient(ellipse at 50% 39%,#429779,#103e36 57%,#082923)}
  main:before{content:"";position:absolute;inset:-100%;z-index:-1;background:repeating-conic-gradient(#fff3ac12 0deg 8deg,transparent 9deg 21deg);animation:spin 45s linear infinite}
  figure{margin:0;height:clamp(82px,20dvh,155px);display:grid;place-items:center}figure>*{height:inherit;width:85%;object-fit:contain;filter:drop-shadow(0 6px 6px #041c25aa)}
  b,strong,small{display:block}b{font-size:16px;color:#ffe59d}strong{font-size:22px}small{font-size:13px;color:#cae5d7}aside{font-size:12px;padding:4px 3px 10px}aside span{flex:1}aside b{font-size:15px}
  footer button{width:100%;font-size:18px;color:#372714;background:linear-gradient(#fff5b4,#ffcf55 60%,#eba332);border:2px solid #ffeaa1;min-height:52px;box-shadow:inset 0 -3px #b3693080,0 3px 0 #573917}button:disabled{opacity:.6;cursor:default}details{font-size:13px;margin-top:12px;color:#d8ecdd}summary{cursor:pointer}p{margin:8px 0 0}p:empty{display:none}
  :host{--glow:#67ffd2}
  main{background:radial-gradient(ellipse at 50% 48%,color-mix(in srgb,var(--glow) 42%,#08262c),transparent 56%),linear-gradient(#071e29e6,#08282ac9),url(v2/forest.webp) center/cover;border:1px solid #beac70;box-shadow:inset 0 0 22px #041623ab}
  main:before{inset:-180px;opacity:.65;mask-image:radial-gradient(closest-side,#000,transparent)}
  main b{display:flex;justify-content:center;align-items:center;gap:10px;font-size:15px;min-height:27px}
  main b:before,main b:after{content:"";width:48px;height:1px;background:linear-gradient(90deg,transparent,#e6bb63)}
  main b:after{transform:rotate(180deg)}
  figure{position:relative;height:clamp(100px,23dvh,178px);margin:3px 0}
  figure img{max-width:76%;object-fit:contain;filter:drop-shadow(0 6px 5px #00151caa) drop-shadow(0 0 10px color-mix(in srgb,var(--glow) 38%,transparent))}
  figure img.seal{position:absolute;right:14%;bottom:3%;width:27%;height:49%}
  main strong{line-height:1.3;text-wrap:balance;padding:0 9px;font-size:21px}
  main small{margin-top:3px}
  main[data-tier=empty]{--glow:#899eba}
  main[data-tier=empty] b{color:#d1dfea}
  main[data-tier=coin]{--glow:#ffe19a}
  main[data-tier=scroll]{--glow:#73ddff}
  main[data-tier=mob]{--glow:#d799ff}
  main[data-tier=jackpot],main[data-tier=boss]{--glow:#ffdb62;background:radial-gradient(ellipse,#ffd87b 0%,#a65a19 42%,#44202e 86%);border-color:#ffe595;text-shadow:0 2px 3px #532100}
  main:is([data-tier=jackpot],[data-tier=boss]) :is(b,small){color:#fff3be}
  main:is([data-tier=jackpot],[data-tier=boss]) b{font-size:19px}
  main[data-tier=jackpot] strong,main[data-tier=coin] strong{font-size:26px;color:#fff2bc}
  aside span{border-radius:6px;padding:3px 0;border:1px solid transparent}
  aside .hit{background:#ffe49115;border-color:#efd69788}
  footer button:active:not(:disabled){transform:translateY(2px)}
  .opening{--glow:#fff7b6}
  .opening:before{opacity:1;animation-duration:3s}
  .revealed:not([data-tier=empty]):after,.opening:after{content:"";position:absolute;inset:0;background:radial-gradient(ellipse,#fffce1,transparent 70%);animation:glint .48s ease-out both;pointer-events:none}
  .opening:after{animation:glint .39s .75s reverse both}
  main i{position:absolute;top:47%;left:50%;pointer-events:none;color:var(--glow);text-shadow:0 0 6px currentColor;animation:scatter .95s ease-out both;animation-delay:var(--delay)}
  .opening i{animation:gather .82s ease-in both;animation-delay:var(--delay)}
  @keyframes scatter{from{transform:rotate(var(--a)) translateY(-30px) scale(.1)}to{transform:rotate(var(--a)) translateY(var(--r));opacity:0}}
  @keyframes gather{from{transform:rotate(var(--a)) translateY(var(--r));opacity:0}50%{opacity:1}to{transform:rotate(calc(var(--a) + 100deg)) translateY(-28px) scale(.2)}}
  @keyframes glint{from{opacity:.93}to{opacity:0}}
  @media(prefers-reduced-motion:no-preference){
   main:not([class]) figure{animation:floatBox 3s ease-in-out infinite}
   .opening figure{animation:unlock 1.15s both}
   .revealed figure{animation:pop .53s ease-out}
   .revealed[data-tier=empty] figure{animation:settle .55s ease-out}
   .revealed strong{animation:rise .38s both}
   main:before{animation:spin 36s linear infinite}
  }
  @keyframes spin{to{transform:rotate(360deg)}}
  @keyframes floatBox{50%{transform:translateY(-5px)}}
  @keyframes unlock{0%{transform:scale(.93)}32%{transform:translateY(-8px) rotate(-5deg)}45%,65%,82%{transform:rotate(5deg)}55%,74%,88%{transform:rotate(-5deg)}94%{transform:scale(.9)}100%{transform:scale(1.15)}}
  @keyframes pop{0%{transform:scale(.46);opacity:.3}62%{transform:scale(1.09)}}
  @keyframes settle{0%{transform:translateY(-13px)}60%{transform:translateY(5px)}}
  @keyframes rise{from{opacity:0;transform:translateY(7px)}}
  @media(prefers-reduced-motion:reduce){main i,main:after{display:none}}
  @media(max-height:500px){section{padding:9px 14px}main{margin:5px 0;padding:5px}figure{height:82px}aside{padding:1px}footer button{min-height:42px}details{margin-top:5px}}
  main[data-tier=mob]{background:radial-gradient(ellipse,#b381fa,#472579 52%,#120f35);border-color:#d3adff}
  main[data-tier=boss]{background:radial-gradient(ellipse,#fff4aa,#c87623 37%,#652542 68%,#210e21)}
  main:is([data-tier=mob],[data-tier=boss]) figure:before{content:"";position:absolute;z-index:-1;height:99%;aspect-ratio:1;border:2px solid var(--glow);border-radius:50%;box-shadow:0 0 32px var(--glow),inset 0 0 22px var(--glow);outline:2px dashed var(--glow);outline-offset:9px}
  main:is([data-tier=mob],[data-tier=boss]) b{color:#fff6db;font-size:19px}
  main:is([data-tier=mob],[data-tier=boss]) small{color:white}
  main[data-tier=boss] figure:after{content:"";position:absolute;inset:-14% -5%;z-index:-2;background:repeating-conic-gradient(#ffe97b80 0deg,transparent 4deg 15deg);mask-image:radial-gradient(ellipse,black,transparent 69%)}
  @media(prefers-reduced-motion:no-preference){
   main.revealed:is([data-tier=mob],[data-tier=boss]) figure{animation:arrival .84s ease-out both}
   .revealed figure:before{animation:spin 18s linear infinite}
   .revealed figure:after{animation:spin 40s linear infinite reverse}
   main[data-tier=boss] i{animation-duration:1.65s}
   @keyframes arrival{0%{transform:scale(.36);filter:brightness(0)}30%{transform:scale(.94);filter:brightness(.12)}53%{transform:scale(1.12);filter:brightness(1.65)}100%{transform:scale(1);filter:brightness(1)}}
  }
  footer{display:grid;grid-template-columns:1fr 1fr;gap:8px}
  footer button{padding:6px 2px;font-size:clamp(12px,3.6vw,15px);min-width:0}
  footer button:first-child{background:linear-gradient(#327460,#17493f);color:#fff6d2;border-color:#8bb8a8}
  .batch[hidden],main figure[hidden]{display:none!important}
  .batch{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:7px;margin:10px 6px}
  .batch>div{padding:10px 5px;display:flex;align-items:center;flex-direction:column;gap:4px;border:1px solid #78988c77;border-radius:11px;background:#082820e6;color:#b7d7cd;font-size:12px;overflow-wrap:anywhere;word-break:keep-all}
  .batch .won{border-color:#c6b574;color:#ffe791}
  .batch [data-kind="보스"]{background:linear-gradient(#895323,#382816);box-shadow:inset 0 0 24px #ffdb6c70;border-color:#ffe6a9}
  .batch [data-kind="일반 몬스터"]{background:linear-gradient(#53356d,#282442);border-color:#e2b0ff}
  .batch img{width:100%;height:86px;object-fit:contain;filter:drop-shadow(0 4px 4px #0005)}
  .batch span:nth-child(3){font-size:15px;color:#fff6dc}
  .batch span:last-child{font-size:11px;color:#bdd9d3}
  @media(prefers-reduced-motion:no-preference){.batch>div{animation:deal .32s backwards ease-out}@keyframes deal{from{opacity:0;transform:translateY(12px) scale(.9)}}}
  @media(max-width:640px),(max-height:480px){.batch{grid-template-columns:1fr;gap:4px}.batch>div{display:grid;grid-template-columns:46px 1fr;text-align:left;gap:0 7px;padding:4px 7px}.batch img{height:44px;grid-row:1/4}.batch span:nth-child(3){font-size:13px}.batch span{font-size:10px}.multi>strong,.multi>small{display:none}}
  @media(max-height:480px) and (min-width:600px){.batch{grid-template-columns:repeat(5,minmax(0,1fr))}.batch>div{display:flex;text-align:center}}
  main.spotlight{border:2px solid var(--glow);box-shadow:inset 0 0 30px #11032388,0 0 17px color-mix(in srgb,var(--glow) 35%,transparent)}
  main.spotlight figure{height:clamp(94px,31dvh,240px);margin:12px 0;isolation:isolate}
  main.spotlight figure:before{border:5px double var(--glow);outline:1px dashed #fff8;outline-offset:8px;box-shadow:0 0 28px var(--glow),inset 0 0 24px var(--glow)}
  main.spotlight figure:after{content:'';position:absolute;z-index:-2;height:190%;aspect-ratio:1;inset:auto;background:repeating-conic-gradient(var(--glow) 0deg,transparent 5deg 15deg);opacity:.55;mask-image:radial-gradient(black 15%,transparent 66%)}
  main.spotlight>b,main.spotlight>strong,main.spotlight>small{position:relative;z-index:2;text-shadow:0 2px 5px #23092f}
  main.spotlight>strong{font-size:clamp(19px,5vw,28px)}
  .batch>div[data-kind="보스"]{--edge:#ffdf79;background:radial-gradient(ellipse at top,#ad6a20,#411532 80%)}
  .batch>div[data-kind="일반 몬스터"]{--edge:#e0b2ff;background:radial-gradient(ellipse at top,#8449be,#21143e 80%)}
  .batch>div:is([data-kind="보스"],[data-kind="일반 몬스터"]){border:2px solid var(--edge);box-shadow:inset 0 0 16px color-mix(in srgb,var(--edge) 32%,transparent)}
  .batch>div[data-kind] span:nth-child(2){color:var(--edge,#ffe793)}
  @media(prefers-reduced-motion:no-preference){
   .spotlight figure img{animation:rareRise 1.25s both}
   @keyframes rareRise{0%{opacity:0;transform:translateY(22%) scale(.5);filter:brightness(0)}25%{opacity:1;filter:brightness(.1)}43%{filter:brightness(2.3) drop-shadow(0 0 16px white);transform:scale(1.13)}80%{transform:scale(.98)}}
  }
  @media(max-height:500px){main.spotlight figure{margin:3px 0;height:90px}}
  </style><section><header>행운 뽑기<span></span><button aria-label="닫기">×</button></header>
  <main aria-live="polite"><b>숲의 선물</b><figure></figure><strong>무엇이 들어 있을까요?</strong><small>한 번에 1,000 BP가 필요해요</small></main>
  <aside>${['보스','일반몹','소환서','BP','꽝'].map((v,i)=>'<span>'+v+'<b>'+[1,3,20,50,26][i]+'%</b></span>').join('')}</aside>
  <footer><button>1회 · 1,000 BP</button><button>5회 · 5,000 BP</button></footer><p role="status"></p>
  <details><summary>상세 확률과 중복 보상</summary><p>전체 뽑기 기준<br>100~999 BP · 49%<br>1,000~2,999 BP · 0.95%<br>3,000~10,000 BP · 0.05%</p><p>구간 내 금액과 각 종류 내 대상은 균등 확률입니다.<br>소환서는 무작위 일반몹 전용 1장입니다.<br>중복 일반 몬스터는 1,000 BP를 지급합니다.<br>중복 보스는 영혼 조각 1개를 지급합니다.<br>꽝에도 비용이 차감됩니다. BP 보유 한도는 1억입니다.</p></details></section>`
  const q=s=>ui.querySelector(s),btn=q('footer button'),msg=q('p'),box=q('main')
  const figure=q('figure'),reduce=matchMedia('(prefers-reduced-motion: reduce)').matches
  const images=[0,1,2,3].map(i=>{const img=new Image();img.alt='';img.src='assets/luck-'+i+'.webp';return img})
  figure.replaceChildren(images[0])
  let busy=false,timer,finish,pendingPublish
  function sparks(count){
   box.querySelectorAll('i').forEach(el=>el.remove())
   if(reduce)return
   for(let i=0;i<count;i++){
    const s=document.createElement('i');s.textContent=i%3?'✦':'✧';s.setAttribute('aria-hidden','true')
    s.style.cssText='--a:'+i*137.5+'deg;--r:-'+(90+i*37%120)+'px;--delay:'+i%7*42+'ms;font-size:'+(8+i*7%15)+'px'
    box.append(s)
   }
  }
  const five=q('footer button:last-child')
  const batch=document.createElement('div')
  batch.className='batch';batch.hidden=true;box.append(batch)
  function revealBatch(prizes){
   batch.replaceChildren()
   for(const [i,[kind,name,art,note,win]] of prizes.entries()){
    const card=document.createElement('div'),pic=new Image(),label=document.createElement('span'),title=document.createElement('span'),desc=document.createElement('span')
    const fallback=images[kind==='꽝'?2:kind==='소환서'?3:1].src
    pic.alt='';pic.onerror=()=>{pic.onerror=null;pic.src=fallback};pic.src=art||fallback
    label.textContent=kind==='보스'?'✦ 보스 · 1%':kind==='일반 몬스터'?'✧ 몬스터 · 3%':kind==='BP'&&win?'대박!':kind;title.textContent=name;desc.textContent=note
    card.dataset.kind=kind;card.className=win?'won':'';card.style.animationDelay=(i*95)+'ms'
    card.append(pic,label,title,desc);batch.append(card)
    q('aside').children[['보스','일반 몬스터','소환서','BP','꽝'].indexOf(kind)].classList.add('hit')
   }
   figure.hidden=true;batch.hidden=false;box.classList.add('multi')
   d.style.width='min(780px,94vw)'
   q('b').textContent='5회 뽑기 결과'
   const count=prizes.filter(p=>p[0]!=='꽝').length
   q('strong').textContent=count?'보상 '+count+'개 획득':'다음 기회에!'
   q('small').textContent='5회 · 5,000 BP 사용'
  }
  function sync(){
   q('header span').textContent=(records.bp||0).toLocaleString('ko-KR')+' BP'
   btn.disabled=busy||!(records.bp>=1000);five.disabled=busy||!(records.bp>=5000)
   if(!busy&&btn.disabled)msg.textContent='BP가 부족해요'
  }
  btn.onclick=()=>drawCount(1);five.onclick=()=>drawCount(5)
  function drawCount(n){
   if(!d.open)return;if(busy){finish?.();return}
   if(window.DumiSave?.isBusy()){msg.textContent='저장 중이에요. 잠시 후 다시 시도해 주세요.';return}
   if(!Number.isSafeInteger(records.bp)||records.bp<1000*n)return sync()
   busy=true;sync();msg.textContent=''
   const copy={...records,bp:records.bp-1000*n}
   const prizes=Array.from({length:n},()=>rollPrize(copy,Math.random))
   const rank=([kind,,, ,win])=>kind==='보스'?5:kind==='일반 몬스터'?4:kind==='BP'&&win?3:kind==='소환서'?2:kind==='BP'?1:0
   const prize=prizes.every(Boolean)&&prizes.reduce((a,b)=>rank(a)>=rank(b)?a:b)
   pendingPublish=prize&&DumiRecords.stageReward(gameStorage,records,copy)
   if(!pendingPublish){
    busy=false;sync();msg.textContent=prize?'저장 실패 · BP를 차감하지 않았어요':'영혼 조각 보관함이 가득 찼어요';return
   }
   const [kind,name,art,note,win]=prize
   const tier=({'보스':'boss','일반 몬스터':'mob','소환서':'scroll','꽝':'empty'})[kind]||(win?'jackpot':'coin')
   const rare=tier==='boss'||tier==='mob'
   const portrait=new Image();portrait.alt=''
   if(art)portrait.src=art
   const play=k=>window.DumiAudio?.play(k)
   box.className='opening';delete box.dataset.tier
   d.style.width='min(450px,94vw)';batch.hidden=true;figure.hidden=false;figure.replaceChildren(images[0]);q('aside').querySelectorAll('.hit').forEach(x=>x.classList.remove('hit'))
   q('b').textContent='숲의 선물';q('strong').textContent='보물상자를 여는 중';q('small').textContent=n===5?'5,000 BP 사용':'1,000 BP 사용'
   btn.textContent='결과 바로 보기';sparks(19)
   finish=()=>{
    if(!finish)return
    finish=null;clearTimeout(timer)
    box.className=index&&n===1?'spotlight':'revealed';box.dataset.tier=tier
    if(!index||n===5){
    const fallback=images[tier==='empty'?2:tier==='scroll'?3:1]
    if(art&&(!portrait.complete||portrait.naturalWidth)){
     portrait.onerror=()=>{if(portrait.isConnected)figure.replaceChildren(fallback)}
     figure.replaceChildren(portrait)
     if(tier==='scroll'){const seal=images[3].cloneNode();seal.className='seal';figure.append(seal)}
    }else figure.replaceChildren(fallback)
    q('b').textContent=({boss:'✦ 보스 등장 · 1%',mob:'✧ 몬스터 등장 · 3%',coin:'BP 획득',jackpot:'황금 보물상자',scroll:'소환서 획득',empty:'빈 보물상자'})[tier]
    q('strong').textContent=tier==='empty'?'이번에는 꽝이에요':name
    q('small').textContent=note
    }
    q('aside').children[['보스','일반 몬스터','소환서','BP','꽝'].indexOf(kind)].classList.add('hit')
    if(n===5)revealBatch(prizes)
    if(!index)sparks(({boss:58,mob:36,scroll:10,coin:6,jackpot:23,empty:0})[tier])
    if(!index)play(({boss:'prize-legend',mob:'forge-win',scroll:'gift-chain',coin:'gift-pick',jackpot:'gift-fever',empty:'prism-quiet'})[tier])
    sync();btn.textContent='1회 · 1,000 BP';btn.disabled=true
    timer=setTimeout(()=>{pendingPublish?.();pendingPublish=null;busy=false;if(d.open)sync()},reduce?120:index?250:rare?1000:n===5?800:600)
   }
   const highlights=prizes.filter(p=>rank(p)>=4)
   for(const p of highlights)if(p[2])new Image().src=p[2]
   let index=0
   function spotlight(){
    const [type,title,src,detail]=highlights[index++],boss=type==='보스'
    box.className='spotlight';box.dataset.tier=boss?'boss':'mob'
    const img=new Image();img.alt=title;img.onerror=()=>{img.onerror=null;img.src=images[1].src};img.src=src||images[1].src
    figure.replaceChildren(img)
    q('b').textContent=(boss?'✦ 1% · 보스 등장 ✦':'✧ 3% · 몬스터 등장 ✧')+(highlights.length>1?'  '+index+' / '+highlights.length:'')
    q('strong').textContent=title;q('small').textContent=detail
    void box.offsetWidth
    box.classList.add('revealed');sparks(boss?68:43);play(boss?'prize-legend':'forge-win')
    d.scrollTop=0
    timer=setTimeout(index<highlights.length?spotlight:finish,boss?2600:2100)
   }
   if(reduce){finish();return}
   btn.disabled=false;play('prism-open');timer=setTimeout(rare?spotlight:finish,1150)
  }
  q('header button').onclick=()=>{if(busy){finish?.();return}d.close()}
  d.oncancel=e=>{if(busy){e.preventDefault();finish?.()}}
  d.onkeydown=e=>e.stopPropagation();d.onclose=()=>{clearTimeout(timer);finish=null;pendingPublish?.();pendingPublish=null;d.remove()}
  sync();document.body.append(d);d.showModal()
 }
 return {open,source,collect,inventory,actionCounts,luckyDraw,setAttack,ownedMobs:()=>pool.filter(m=>read(m).owned)}
})()
window.forestAlbum=forestAlbum

})