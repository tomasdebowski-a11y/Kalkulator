// Společné věci pro testy v prohlížeči: malý místní server a spuštění prohlížeče.
const http=require('http'),fs=require('fs'),path=require('path');
const KOREN=path.join(__dirname,'..');
const TYP={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.png':'image/png','.jpg':'image/jpeg'};
function server(koren=KOREN){return new Promise(ok=>{const s=http.createServer((q,o)=>{
  let c=decodeURIComponent(q.url.split('?')[0]);if(c.endsWith('/'))c+='index.html';
  const f=path.normalize(path.join(koren,c));
  if(!f.startsWith(koren)||!fs.existsSync(f)){o.writeHead(404);o.end();return}
  o.writeHead(200,{'content-type':TYP[path.extname(f)]||'application/octet-stream'});o.end(fs.readFileSync(f))});
  s.listen(0,'127.0.0.1',()=>ok({url:'http://127.0.0.1:'+s.address().port,zavri:()=>s.close()}))})}
// test vrátí počet chyb; při chybě skončí program neúspěchem
async function spust(test){const {chromium}=require('playwright');const s=await server(),b=await chromium.launch();let ch=1;
  try{ch=await test({b,url:s.url})}catch(e){console.error(e)}
  await b.close();s.zavri();process.exitCode=ch?1:0}
module.exports={server,spust,KOREN};
