// Porovná dvě verze kalkulátoru: stejné zadání musí dát stejnou dávku, rozpis i upozornění.
//   node testy/porovnani.js [stará verze v gitu] [počet náhodných zadání]
//   např. node testy/porovnani.js origin/main 20000
//   node testy/porovnani.js --vzor   uloží vzorové dávky z rozpracované verze do vzor-davky.json
const {server,KOREN}=require('./pomocne'),{execFileSync}=require('child_process'),fs=require('fs'),os=require('os'),path=require('path');
const CAS=Date.UTC(2026,0,15,11,0,0); // pevný čas, ať je výsledek vždy stejný
// 552 běžných zadání + náhodná zadání (pevné semínko)
function zadani(n){
  const z=[],zakl={icr:10,isf:2.5,target:6,low:4,step:.5,max:40};
  for(let g=22;g<=220;g+=9)for(const c of['',0,15,45,72,120])for(const m of[0,1,2,3])
    z.push({s:Object.assign({},zakl,{sick:m===2}),l:[{m:100,u:4,c:0}],bg:g/10,cb:c,sport:m===1,sip:m===3?1:0,hypo:false,hg:null,ano:false});
  let x=20261222;const R=()=>{x|=0;x=x+0x6D2B79F5|0;let t=Math.imul(x^x>>>15,1|x);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
  const r=(a,b,d=1)=>+(a+R()*(b-a)).toFixed(d),v=a=>a[Math.floor(R()*a.length)];
  for(let i=0;i<n;i++){
    const s={icr:r(3,30),isf:r(.6,8),target:r(4.5,9),low:v([3.5,3.9,4,4.5]),step:v([.5,.5,1,.1]),max:v([5,10,15,25,40]),dia:v([3,4,5,5,6.5]),bins:v(['fiasp','fiasp','novorapid','humalog','apidra','custom']),
      sick:R()<.2,sportPct:v([10,25,50]),sickPct:v([10,20]),hypoG:v([10,15,20]),hypoMode:v(['both','both','carbs','corr']),trAuto:R()<.7,tr1:1,tr2:2,tr3:3};
    if(R()<.35){s.useBlocks=true;s.blocks=[{m:v([0,360,600]),e:v([660,780,900]),icr:r(3,30),isf:r(.6,8)}];if(R()<.5)s.blocks[0].tg=r(5,8)}
    const l=[];for(let k=Math.floor(R()*5);k>0;k--)l.push({m:Math.round(R()*420)-5,u:r(.5,9),c:R()<.6?Math.round(R()*90):0});
    const p=R();
    z.push({s,l,bg:p<.08?'':p<.3?r(1,4.4):p<.9?r(3.5,18):r(.2,60),cb:R()<.2?'':R()<.9?Math.round(R()*110):Math.round(R()*400),sport:R()<.25,sip:R()<.5?0:v([-3,-2,-1,1,2,3]),hypo:R()<.6,hg:R()<.5?null:v([10,15,20]),ano:R()<.6});
  }return z}
async function spocitej(b,url,Z){const c=await b.newContext({serviceWorkers:'block',timezoneId:'Europe/Prague'}),p=await c.newPage();const chyby=[];p.on('pageerror',e=>chyby.push(e.message));
  await p.clock.setFixedTime(CAS);await p.goto(url+'/index.html');
  const o=await p.evaluate(Z=>{const zaklad=Object.assign({},S);return Z.map(z=>{
    Object.keys(S).forEach(k=>delete S[k]);Object.assign(S,zaklad,{blocks:[],useBlocks:false,iobMode:'vse',sportDruh:false,tpj:false,nov39:false},JSON.parse(JSON.stringify(z.s)));rebuild();
    L=z.l.map((d,i)=>({id:'x'+i,type:'bolus',t:Date.now()-d.m*6e4,u:d.u,carbs:d.c}));
    $('bg').value=String(z.bg).replace('.',',');$('cb').value=String(z.cb).replace('.',',');
    adj=null;sport=z.sport;trend=z.sip;hypoM=z.hypo;hmG=z.hg;typeT=0;GOK=z.ano?gKey():null;calc();
    return{d:lastRec,iob:bolusIOB(Date.now()),stav:GUARD?GUARD.s+(GUARD.max?'-max':''):lastRec==null?'prazdne':'ok',r:[...document.querySelectorAll('#bk>div')].map(e=>e.textContent),
      u:[...document.querySelectorAll('#msg>div.e,#msg>div.w,#msg>div.f')].map(e=>e.textContent),
      cele:[$('tot').value,$('iob').textContent,$('blk').textContent,$('logBol').disabled,$('bk').innerHTML,$('msg').innerHTML,$('guard').innerHTML,$('qsick').innerHTML,JSON.stringify([lastMods,lastHM,hypoM,hmG,adj])].join('¦')}})},Z);
  await c.close();if(chyby.length)throw new Error('Chyba skriptu: '+chyby.join('; '));return o}
module.exports={zadani,CAS};
if(require.main===module)(async()=>{
  const {chromium}=require('playwright'),b=await chromium.launch(),nova=await server();let chyb=0;
  try{
    if(process.argv[2]==='--vzor'){const Z=zadani(1000),O=await spocitej(b,nova.url,Z);
      fs.writeFileSync(path.join(__dirname,'vzor-davky.json'),'[\n'+Z.map((z,i)=>JSON.stringify({z,o:{stav:O[i].stav,d:O[i].d,iob:O[i].iob,r:O[i].r,u:O[i].u}})).join(',\n')+'\n]\n');
      console.log('Uloženo vzorových dávek:',Z.length)}
    else{const verze=process.argv[2]||'origin/main',Z=zadani(+process.argv[3]||20000),dir=fs.mkdtempSync(path.join(os.tmpdir(),'kalk-'));
      for(const f of execFileSync('git',['ls-tree','--name-only',verze],{cwd:KOREN}).toString().split('\n').filter(f=>/\.(html|js)$/.test(f)))
        fs.writeFileSync(path.join(dir,f),execFileSync('git',['show',verze+':'+f],{cwd:KOREN,maxBuffer:1e8}));
      const stara=await server(dir),A=await spocitej(b,stara.url,Z),B=await spocitej(b,nova.url,Z);stara.zavri();
      const n={};A.forEach((a,i)=>{n[a.stav]=(n[a.stav]||0)+1;if(a.cele!==B[i].cele||a.iob!==B[i].iob){if(++chyb<=5)console.log('ROZDÍL',JSON.stringify(Z[i]),'\n  '+verze+':',a.cele.slice(0,400),'\n  nová:',B[i].cele.slice(0,400))}});
      console.log('Porovnáno s '+verze+':',Z.length,JSON.stringify(n),'rozdílů:',chyb)}
  }catch(e){console.error(e);chyb=1}
  await b.close();nova.zavri();process.exitCode=chyb?1:0})();
