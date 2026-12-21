const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
test('quest dialog footers do not inherit absolute village toolbar ornaments',()=>{
 const v=fs.readFileSync('village.js','utf8'),html=fs.readFileSync('game/index.html','utf8');
 assert.match(v,/\.questBody footer::before,\.questBody footer::after\{content:none;display:none\}/);
 assert.match(v,/\.missionBody,\.missionBody nav,\.missionBody footer,\.missionList,\.missionGroup,\.missionBody \.missionRow\{min-width:0;max-width:100%\}/);
 assert.match(v,/\.missionInfo b,\.missionInfo small\{overflow-wrap:anywhere\}/);
 assert.match(html,/village\.js\?v=missionOverflow1/);
});
