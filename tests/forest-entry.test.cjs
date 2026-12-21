// Simulated DOM/image environment: verifies battle initialization, not rendering.
const fs=require('fs'),vm=require('vm');
process.chdir(require('path').resolve(__dirname,'..'));
const html=fs.readFileSync('v2/index.html','utf8')
const scripts=[...html.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/g)].map(m=>m[1]).filter(s=>s.trim())
const dependencies=['adventure-exit.js','guardian-ultimates.js','skill-icons.js','monster-art.js','regional-monster-fx.js','records.js','regions.js'].map(f=>[f,fs.readFileSync(f,'utf8')])
const ctx2d=new Proxy({globalAlpha:1,measureText:s=>({width:String(s).length*8}),getImageData:()=>({data:new Uint8ClampedArray(4)}),createLinearGradient:()=>({addColorStop(){}}),createRadialGradient:()=>({addColorStop(){}}),createPattern:()=>({})},{get(o,k){return k in o?o[k]:()=>{}}})
class El {
 constructor(name='div'){this.tagName=name.toUpperCase();this.children=[];this.style={setProperty(){}};this.classList={add(){},remove(){},toggle(){},contains(){return false}};this.dataset={};this.clientWidth=760;this.clientHeight=350;this.elements=new Map;this.firstChild={textContent:'Map'};this.lastChild={textContent:''};this.firstElementChild={textContent:'',style:{}};this.lastElementChild={textContent:'',style:{}};this.hidden=false}
 querySelector(s){if(!this.elements.has(s))this.elements.set(s,new El(s));return this.elements.get(s)}
 querySelectorAll(s){return ['#skills button[data-k]','[data-k]'].includes(s)?['KeyD','KeyF','KeyE'].map(k=>Object.assign(this.querySelector('#skills [data-k="'+k+'"]'),{dataset:{k}})):[]}
 append(...c){this.children.push(...c)}
 appendChild(c){this.append(c);return c}
 prepend(...c){this.children.unshift(...c)}
 replaceChildren(...c){this.children=c}
 getContext(){return ctx2d}
 setAttribute(){}
 removeAttribute(){}
 addEventListener(){}
 removeEventListener(){}
 remove(){}
 blur(){}
 focus(){}
 getBoundingClientRect(){return {top:0,bottom:350,left:0,right:760,width:760,height:350}}
}
class Img extends El {constructor(){super('img');this.complete=true;this.naturalWidth=800;this.naturalHeight=600;this.width=800;this.height=600;this.src=''}}
async function run(stage,linked,mobile,free,hunt=false){
 let signals=[],errors=[],frames=[]
 let doc=new El('document');doc.body=new El('body');doc.createElement=n=>new El(n);doc.getElementById=id=>doc.querySelector('#'+id);doc.getElementsByTagName=()=>[];doc.currentScript={src:'https://dyumi.site/monster-art.js'}
 let search='?run=normal&stage='+stage+'&free='+Number(free)+'&hunt='+Number(hunt)+'&hp=100&mp=100&lv=1'
 const location={search,href:'https://dyumi.site/v2/index.html'+search,origin:'https://dyumi.site',reload(){}}
 const context={document:doc,location,console:{warn(...args){errors.push(['warn',...args])},error(...args){errors.push(['error',...args])},log(){}},URL,URLSearchParams,Image:Img,devicePixelRatio:mobile?3:1,innerWidth:mobile?760:1440,innerHeight:mobile?350:800,navigator:{userAgent:mobile?'iPhone':'Chrome',platform:mobile?'iPhone':'Linux',maxTouchPoints:mobile?5:0},matchMedia:s=>({matches:mobile&&s.includes('pointer')}),performance,localStorage:{getItem(){return null},setItem(){}},setTimeout:(f,d)=>setTimeout(f,0),clearTimeout,requestAnimationFrame:f=>{frames.push(f)},cancelAnimationFrame(){},addEventListener(){},removeEventListener(){},frameElement:{forestBridge(next){signals.push(next)},fieldKill(){}},Event:class{}}
 context.window=context;context.parent=linked?{postMessage(){},document:doc,DumiAudio:{muted:()=>false,toggle(){},unlock(){},play(){}},Event:class{}}:context
 doc.getElementById('settingsMusic').value='52'
 vm.createContext(context)
 try{
  vm.runInContext(scripts[0],context,{filename:'bootstrap.js'})
  for(let [name,code] of dependencies)vm.runInContext(code,context,{filename:name})
  vm.runInContext(scripts.at(-1),context,{filename:'main.js'})
  for(let retry=0;retry<30&&(!frames.length||context.__dumiForestStage!=='forest-ready');retry++)await new Promise(r=>setTimeout(r,10))
 }catch(e){errors.push(['top-level',e])}
 if(context.__dumiForestStage!=='forest-ready'||!frames.length||errors.some(e=>e[0]!=='warn'||e[1]==='Battle music unavailable')||(linked&&doc.querySelector('#battleMusic').hidden)){
 console.log(stage,linked,mobile,free,signals,errors.map(e=>e.map(x=>x?.stack||String(x)).join(' ')).join('\n'))
 return false
 }
 return true
}
(async()=>{let passed=0,fail=0;for(let s=0;s<=40;s++)for(const mobile of [false,true])for(const hunt of [false,true]){if(await run(s,true,mobile,false,hunt))passed++;else fail++}for(let [s,l,m,f] of [[0,true,true,true],[0,false,true,false],[0,true,false,false]]){if(await run(s,l,m,f))passed++;else fail++}console.log({passed,fail});if(fail)process.exitCode=1})()
