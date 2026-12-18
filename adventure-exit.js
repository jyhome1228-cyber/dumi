window.dumiAskExit=function askExit(done){
 if(document.getElementById('dumiExit'))return
 const d=document.createElement('dialog')
 d.id='dumiExit'
 d.setAttribute('aria-labelledby','exitTitle')
 d.innerHTML=`<style>
 dialog#dumiExit{position:fixed;inset:0;margin:auto;box-sizing:border-box;width:min(360px,92vw);height:fit-content;min-height:0;max-height:94dvh;overflow:auto;padding:26px 22px 20px;text-align:center;background:linear-gradient(155deg,#1a5142,#082c28);border:1px solid #ffdc89;border-radius:20px;color:#fff5da;box-shadow:inset 0 0 0 4px #0d322b,inset 0 0 0 5px #aa9258,0 16px 48px #001d1ba8;font:700 16px system-ui}
 #dumiExit::backdrop{background:#041d1aba;backdrop-filter:blur(3px)}
 #dumiExit strong{display:block;color:#ffe29e;font-size:19px;margin-bottom:10px}
 #dumiExit footer{display:flex;gap:10px;margin-top:22px;position:static;inset:auto;width:auto;height:auto;transform:none;align-items:center}
 #dumiExit button{position:static;min-width:0;flex:1;height:46px;padding:0;border:1px solid #8ab3a2;border-radius:10px;font:inherit;color:inherit;background:#204c42;cursor:pointer}
 #dumiExit button+button{color:#342413;background:linear-gradient(#ffe5a1,#e7b968);border-color:#ffefbb}
 </style><strong id="exitTitle">모험 종료</strong>모험을 나가시겠습니까?<footer><button autofocus>계속하기</button><button>나가기</button></footer>`
 const finish=ok=>{if(!d.open)return;d.close();d.remove();done(ok)}
 d.querySelector('button').onclick=()=>finish(false)
 d.querySelector('button+button').onclick=()=>finish(true)
 d.oncancel=e=>{e.preventDefault();finish(false)}
 d.onkeydown=e=>e.stopPropagation()
 document.body.append(d);d.showModal()
}
