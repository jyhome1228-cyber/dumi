/* Minimal, append-only visit telemetry. No IP, account ID, email, full URL or fingerprint. */
(async()=>{
 const key='dumi-visit-session-v1',timeout=30*60*1000,now=Date.now();
 let previous;try{previous=JSON.parse(sessionStorage.getItem(key)||'null')}catch{}
 if(previous&&now-previous.at<timeout&&now>=previous.at){
  try{sessionStorage.setItem(key,JSON.stringify({at:now}))}catch{}
  return;
 }
 // Categorize locally; never transmit the raw user agent or referrer URL.
 const ua=navigator.userAgent||'',touch=navigator.maxTouchPoints||0;
 const device=/iPad|Tablet|Android(?!.*Mobile)/i.test(ua)||(/Macintosh/i.test(ua)&&touch>1)?'태블릿':/Mobile|iPhone|Android/i.test(ua)?'모바일':'PC';
 let source='직접 접속';
 try{if(document.referrer){const ref=new URL(document.referrer);if(ref.origin===location.origin)source='사이트 내부';else if(ref.protocol==='https:'||ref.protocol==='http:')source=ref.hostname.toLowerCase().slice(0,100)||source}}catch{}
 try{
  const sdk='https://www.gstatic.com/firebasejs/13.5.1/';
  const [app,F]=await Promise.all([import(sdk+'firebase-app.js'),import(sdk+'firebase-firestore.js')]);
  const config={apiKey:'AIzaSyBWh3gGr9uKs-ZW_BCHU0GPCYVLcCRIJh8',authDomain:'dumi-bddeb.firebaseapp.com',projectId:'dumi-bddeb',storageBucket:'dumi-bddeb.firebasestorage.app',messagingSenderId:'576110702205',appId:'1:576110702205:web:f2c6a3bd6a4a57527a4b14'};
  const db=F.getFirestore(app.initializeApp(config,'dumi-visit'));
  await F.addDoc(F.collection(db,'visitLogs'),{visitedAt:F.serverTimestamp(),device,source});
  try{sessionStorage.setItem(key,JSON.stringify({at:Date.now()}))}catch{}
 }catch(e){console.info('방문 기록 저장 불가:',e?.code||'connection');}
})();
