// Shared adventure exit confirmation for the lobby and battle iframe.
window.dumiAskExit=function askExit(done,{rewardWarning=false,hiddenStage=false,practice=false}={}){
 if(document.getElementById('dumiExit'))return
 const d=document.createElement('dialog')
 d.id='dumiExit'
 d.setAttribute('aria-labelledby','exitTitle')
 if(rewardWarning||hiddenStage)d.setAttribute('aria-describedby','exitNote')
 d.innerHTML=`<style>
 @layer popup-chrome{
 dialog#dumiExit{position:fixed!important;inset:0!important;margin:auto!important;box-sizing:border-box!important;width:min(390px,calc(100vw - 32px))!important;max-width:calc(100vw - 32px)!important;height:fit-content!important;min-height:0!important;max-height:calc(100dvh - 24px)!important;overflow:auto!important;padding:clamp(20px,4vw,28px)!important;text-align:center!important;background:linear-gradient(155deg,#1a5142,#082c28)!important;border:1px solid #cdb575!important;border-radius:16px!important;color:#fff5da!important;box-shadow:0 16px 40px #001d1b80!important;font:600 15px/1.5 Pretendard,-apple-system,BlinkMacSystemFont,"Noto Sans KR",system-ui,sans-serif!important;letter-spacing:-.03em!important;word-break:keep-all!important}
 #dumiExit[open]{display:flex!important;flex-direction:column!important;gap:0!important}
 #dumiExit::backdrop{background:#041d1ab0!important;backdrop-filter:blur(4px)!important}
 #dumiExit #exitTitle{display:block!important;margin:0!important;color:#ffe6a1!important;font-size:clamp(19px,4.5vw,22px)!important;font-weight:800!important;line-height:1.35!important;letter-spacing:-.04em!important;background:none!important;border:0!important;box-shadow:none!important}
 #dumiExit #exitNote{margin:12px 0 0!important;padding:0!important;color:#d9e8dc!important;font-size:14px!important;font-weight:500!important;line-height:1.65!important;word-break:keep-all!important;overflow-wrap:normal!important;text-wrap:balance!important;background:none!important;border:0!important;box-shadow:none!important}
 #dumiExit #exitNote span{display:block!important}
 #dumiExit #exitNote b{color:#ffe0a1!important;font-weight:700!important}
 #dumiExit footer{display:grid!important;grid-template-columns:minmax(0,1fr) minmax(0,1fr)!important;gap:10px!important;margin:22px 0 0!important;padding:0!important;position:static!important;inset:auto!important;width:100%!important;height:auto!important;transform:none!important;align-items:stretch!important;background:none!important;border:0!important;box-shadow:none!important}
 #dumiExit footer button{appearance:none!important;-webkit-appearance:none!important;-webkit-tap-highlight-color:transparent!important;position:static!important;box-sizing:border-box!important;min-width:0!important;width:100%!important;height:auto!important;min-height:44px!important;padding:10px 8px!important;border:1px solid #729388!important;border-radius:9px!important;font:700 15px/1.2 Pretendard,-apple-system,BlinkMacSystemFont,"Noto Sans KR",system-ui,sans-serif!important;color:#fff5da!important;background:#224941!important;box-shadow:none!important;text-shadow:none!important;cursor:pointer!important;white-space:nowrap!important;touch-action:manipulation!important;outline:none!important}
 #dumiExit footer .exit-stay{color:#253c30!important;background:linear-gradient(#fff0bb,#efc46d)!important;border-color:#ffe6a1!important}
 #dumiExit footer button:focus-visible{outline:2px solid #ffe6a1!important;outline-offset:3px!important}
 #dumiExit footer button:hover{filter:brightness(1.08)!important}
 #dumiExit footer button:active{transform:translateY(1px)!important}
 @media(max-height:400px){dialog#dumiExit{padding:16px 20px!important}#dumiExit #exitNote{margin-top:8px!important}#dumiExit footer{margin-top:14px!important}}
 @media(max-width:360px){dialog#dumiExit{padding-inline:18px!important}#dumiExit #exitNote{font-size:13px!important}}
 }
 </style><h2 id="exitTitle">${hiddenStage?'히든 스테이지를 포기할까요?':'모험을 종료할까요?'}</h2>${hiddenStage?'<p id="exitNote">'+(practice?'테스트를 끝내고 마을로 돌아갑니다.':'히든 보상 없이 진행하던 던전으로 돌아갑니다.')+'</p>':rewardWarning?'<p id="exitNote"><span>이번 모험에서 획득한 <b>BP와 소환서</b>는</span><span>저장되지 않아요.</span></p>':''}<footer><button type="button" class="exit-stay" autofocus>계속하기</button><button type="button" class="exit-leave">${hiddenStage?(practice?"마을로 돌아가기":"던전으로 복귀"):"나가기"}</button></footer>`
 const finish=ok=>{if(!d.open)return;d.close();d.remove();done(ok)}
 d.querySelector('.exit-stay').onclick=()=>finish(false)
 d.querySelector('.exit-leave').onclick=()=>finish(true)
 d.oncancel=e=>{e.preventDefault();finish(false)}
 d.onkeydown=e=>e.stopPropagation()
 document.body.append(d);d.showModal()
}
