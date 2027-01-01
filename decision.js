// Use the browser's modal focus management, with a single game-owned confirmation.
window.DumiDecision=(()=>{
 let current=null;
 function ask({action,title,subject,image,lines=[],note,delta,balance,info=false}){
  if(current)return Promise.resolve(false);
  const dialog=document.createElement('dialog');
  current=dialog;
  dialog.id='dumiDecision';
  dialog.setAttribute('aria-labelledby','decisionTitle');
  dialog.setAttribute('aria-describedby','decisionBody');
  const add=(parent,tag,text)=>{
   const node=document.createElement(tag);
   if(text!=null)node.textContent=text;
   parent.append(node);return node
  };
  const head=add(dialog,'header');
  if(image){const icon=add(head,'img');icon.alt='';icon.onerror=()=>icon.remove();icon.src=image}
  const heading=add(head,'div');
  add(heading,'small',subject||'듀미의 숲');
  add(heading,'h2',title||action+'하시겠습니까?').id='decisionTitle';
  const close=add(head,'button','×');
  close.className='dialog-dismiss';close.setAttribute('aria-label','닫기');
  const body=add(dialog,'section');body.id='decisionBody';
  if(lines.length){
   const list=add(body,'ul');if(lines.length>3)list.tabIndex=0;
   for(const [name,amount] of lines){
    const row=add(list,'li');add(row,'span',name);add(row,'b',amount)
   }
  }
  if(Number.isFinite(delta)){
   const fmt=v=>v.toLocaleString('ko-KR')+' BP';
   const total=add(body,'div');total.className='decision-total';
   add(total,'span',delta>0?'받을 금액':'사용 금액');
   add(total,'strong',(delta>0?'+':'−')+fmt(Math.abs(delta)));
   if(Number.isFinite(balance)){
    add(total,'span',action+' 후 보유액');add(total,'b',fmt(balance+delta))
   }
  }
  if(note)add(body,'p',note);
  const controls=add(dialog,'footer');
  const cancel=info?null:add(controls,'button','취소');
  const accept=add(controls,'button',info?'확인':action+(action==='로그아웃'?'':'하기'));
  accept.className='decision-accept';
  return new Promise(resolve=>{
   function finish(ok){
    if(current!==dialog)return;
    current=null;dialog.close();dialog.remove();resolve(ok)
   }
   close.onclick=()=>finish(false);
   if(cancel)cancel.onclick=()=>finish(false);
   accept.onclick=()=>finish(true);
   dialog.oncancel=e=>{e.preventDefault();finish(false)};
   dialog.onclose=()=>finish(false);
   dialog.onkeydown=e=>{e.stopPropagation();if(e.repeat&&['Enter','Space'].includes(e.code))e.preventDefault()};
   document.body.append(dialog);dialog.showModal();(cancel||accept).focus({preventScroll:true})
  })
 }
 return {ask,notice:note=>ask({title:'알림',note,info:true}),get active(){return !!current}}
})();
