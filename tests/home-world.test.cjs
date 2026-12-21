const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const root=path.resolve(__dirname,'..'),read=p=>fs.readFileSync(path.join(root,p),'utf8');
test('public catalog lists each of the 41 stage bosses and all assets',()=>{
 for(const [file,attribute] of [['world.html','data-stage'],['boss.html','data-boss']]){
 const html=read(file);assert.deepEqual([...html.matchAll(new RegExp(attribute+'="(\\d+)"','g'))].map(m=>+m[1]),Array.from({length:41},(_,i)=>i+1));
 for(const m of html.matchAll(/(?:src="|url\()\/([^"\)]+)/g))assert.ok(fs.existsSync(path.join(root,m[1].split('?')[0])),m[1]);
 }
});
test('all public pages offer story, world, boss and independent game navigation',()=>{
 for(const page of ['index.html','guide.html','story.html','world.html','boss.html']){
 const html=read(page);for(const link of ['/story.html','/world.html','/boss.html','/game/'])assert.ok(html.includes('href="'+link+'"'));
 assert.match(html,/href="\/game\/" target="_blank" rel="noopener"/);assert.match(html,/src="\/home.js\?v=[^"]+"/);
 }
 assert.doesNotMatch(read('index.html'),/forest-banners\/stage-/);assert.match(read('story.html'),/<section class="section story-page">/);for(const h of ['모든 생명이 시작된 고목','작은 새싹의 첫 번째 모험','숲의 미래를 지키는 수호자'])assert.ok(read('story.html').includes(h));
 assert.doesNotMatch(read('game/index.html'),/<footer class="game-info-footer"/);
});
test('desktop game opens as separate popup; mobile and blocked popups use the native link',()=>{
 let cb,opened=0,canceled=0,coarse=false,blocked=false;
 const game={opener:{},focus(){}};const ctx={document:{addEventListener(type,f){if(type==="click")cb=f},querySelector:()=>null,querySelectorAll:()=>[]},screen:{availWidth:1920,availHeight:1080},window:{matchMedia(){return {matches:coarse,addEventListener(){}}},open(url,target,features){opened++;assert.match(url,/\/game\//);assert.equal(target,'_blank');assert.match(features,/popup=yes/);return blocked?null:game}}};
 vm.runInNewContext(read('home.js'),ctx);const event={button:0,target:{closest(){return {href:'https://dyumi.site/game/'}}},preventDefault(){canceled++}};
 cb(event);assert.equal(opened,1);assert.equal(canceled,1);assert.equal(game.opener,null);
 coarse=true;cb(event);assert.equal(opened,1);blocked=true;coarse=false;cb(event);assert.equal(opened,2);assert.equal(canceled,1);
});
