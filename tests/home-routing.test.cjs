const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const root=path.resolve(__dirname,'..');
const read=p=>fs.readFileSync(path.join(root,p),'utf8');
test('homepage and guide launch the original game in a separate tab',()=>{
 for(const p of ['index.html','guide.html']){
  const html=read(p);
  assert.match(html,/href="\/game\/" target="_blank" rel="noopener"/);
  assert.doesNotMatch(html,/id="accountDialog"/);
 }
});
test('game remains a full same-origin page with all root dependencies intact',()=>{
 const html=read('game/index.html');
 assert.match(html,/<base href="\/">/);
 assert.match(html,/<link rel="canonical" href="https:\/\/dyumi.site\/game\/">/);
 for(const id of ['accountDialog','accountId','accountPassword','accountEmail','accountConfirm','accountMigrate','accountSubmit','accountGuest','accountToggle','game']){
  assert.match(html,new RegExp('id="'+id+'"'));
 }
 const refs=[...html.matchAll(/<(?:script|link|img)\b[^>]*\b(?:src|href)="([^"]+)"/g)].map(m=>m[1]);
 for(const ref of refs){if(/^(https?:|data:|#)/.test(ref))continue;const p=new URL(ref,'https://dyumi.site/').pathname.replace(/^\//,'');assert.ok(fs.existsSync(path.join(root,p)),p);}
});
test('homepage images and stylesheet exist',()=>{
 for(const f of ['index.html','guide.html']){
  for(const m of read(f).matchAll(/(?:src|href)="(\/[^"]+)"/g)){
   const ref=m[1].split(/[?#]/)[0];if(!ref||ref==='/')continue;
   assert.ok(fs.existsSync(path.join(root,ref.replace(/^\//,''))),ref);
  }
 }
});
