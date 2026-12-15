let assetData,assetPalette,assetCache=new Map();
function assetPath(path){
 if(!path.startsWith('assets/'))return path;if(assetCache.has(path))return assetCache.get(path);
 let data=assetData[path],mime='image/svg+xml';
 if(path.startsWith('assets/vector/collection/')){let m=path.match(/collection\/([a-z]+)-(\d-\d)\.svg$/);if(m){data=assetData['assets/vector/dumi-'+m[2]+'.svg'];if(data)data=data.replace(/#[0-9A-Fa-f]{6}/g,c=>assetPalette[m[1]][c]||c)}}
 if(data===undefined)throw Error('Missing asset '+path);
 if(!path.endsWith('.svg')){mime='image/webp';data=Uint8Array.from(atob(data),c=>c.charCodeAt(0))}
 let url=URL.createObjectURL(new Blob([data],{type:mime}));assetCache.set(path,url);return url
}
async function startDumi(){try{
 const compressed=Uint8Array.from(atob(window.DumiAssetParts.join('')),c=>c.charCodeAt(0));const stream=new Blob([compressed]).stream().pipeThrough(new DecompressionStream('gzip'));let data=await new Response(stream).json();assetData=data.assets;assetPalette=data.palette;
 document.querySelectorAll('[data-asset]').forEach(el=>el.src=assetPath(el.dataset.asset));document.documentElement.style.setProperty('--field-image','url("'+assetPath('assets/vector/field.svg')+'")');
 const script=document.createElement('script');script.src='game.js';document.body.append(script)
 }catch(err){console.error(err);document.getElementById('dialog').textContent='게임 리소스를 불러오지 못했습니다. 브라우저를 새로고침해 주세요.'}}
startDumi();
