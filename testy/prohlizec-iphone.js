// Spojení s telefonem (ios/Kalkulator/most.js) vyzkoušené v prohlížeči s napodobeným telefonem.
const {spust}=require('./pomocne'),fs=require('fs'),path=require('path');
const MOST=fs.readFileSync(path.join(__dirname,'../ios/Kalkulator/most.js'),'utf8');
spust(async({b,url})=>{let ok=0,ch=0;const t=(n,p,x='')=>{p?ok++:ch++;console.log((p?'✓ ':'✗ ')+n,p?'':x)};
  const telefon=async(start={verze:0,data:{}},ctx)=>{const c=ctx||await b.newContext({locale:'cs-CZ',timezoneId:'Europe/Prague',serviceWorkers:'block',viewport:{width:390,height:844}}),p=await c.newPage();p.chyby=[];p.dialogy=[];
    p.on('pageerror',e=>p.chyby.push(e.message));p.on('dialog',d=>{p.dialogy.push(d.message());d.accept()});
    await p.addInitScript(()=>{window.__u=[];window.__p=[];window.webkit={messageHandlers:{uloz:{postMessage:z=>__u.push(JSON.parse(JSON.stringify(z)))},telefon:{postMessage:async z=>{__p.push(JSON.parse(JSON.stringify(z)));return true}}}}});
    await p.addInitScript({content:MOST.replace('= __START__;','= '+JSON.stringify(start)+';')});
    await p.goto(url+'/index.html');await p.waitForTimeout(500);return{p,c}};
  const soubor=async p=>p.evaluate(()=>{const o={verze:0,data:{}};for(const z of __u){if(z.co==='vse'){o.data=z.data}else if(z.hodnota===null)delete o.data[z.klic];else o.data[z.klic]=z.hodnota;o.verze=z.verze}return o});
  // první spuštění a zápis
  let {p,c}=await telefon();
  await p.evaluate(()=>{S.nov39=true;S.icr=8.5;S.accent='#2f6fd0';save('bc_s',S);L=[{id:'a',type:'bolus',t:Date.now()-36e5,u:4,carbs:40,bg:6},{id:'z',type:'basal',t:Date.now()-14*36e5,u:20}];saveL();refresh()});
  await p.waitForTimeout(500);
  const F=await soubor(p);
  t('zápis jde do telefonu',F.data.bc_l&&JSON.parse(F.data.bc_l).length===2&&JSON.parse(F.data.bc_s).icr===8.5,JSON.stringify(F).slice(0,300));
  t('číslo verze roste',F.verze>=2,F.verze);
  t('telefon má totéž co stránka',await p.evaluate(D=>Object.keys(D).every(k=>localStorage.getItem(k)===D[k])&&localStorage.length-1===Object.keys(D).length,F.data));
  // widget
  const W=await p.evaluate(()=>{const z=__p.filter(z=>z.co==='widget').pop();const s=JSON.parse(z.snimek);return{s,iob:bolusIOB(s.od),za2:bolusIOB(s.od+2*36e5),vkruhu:document.querySelector('.iobTop .ring .v b').textContent,konecT:(s.konec-s.od)/36e5}});
  t('widget: aktivní bolus jako v aplikaci',Math.abs(W.s.iob[0]-W.iob)<1e-3&&Math.abs(W.s.iob[120]-W.za2)<1e-3,JSON.stringify([W.s.iob[0],W.iob]));
  t('widget: číslo v kolečku sedí',String(+W.s.iob[0].toFixed(1)).replace('.',',')===W.vkruhu,W.vkruhu);
  t('widget: konec za 4 hodiny',Math.abs(W.konecT-4)<.01,W.konecT);
  t('widget: průběh končí nulou',W.s.iob[W.s.iob.length-1]===0&&W.s.podily.length===W.s.iob.length);
  t('widget: poslední bolus, bazál a barva',W.s.bolus.u===4&&W.s.bazal.u===20&&W.s.bazalNazev==='Toujeo'&&W.s.barva==='#2f6fd0',JSON.stringify(W.s).slice(-200));
  await p.evaluate(()=>{L=[];saveL()});await p.waitForTimeout(400);
  t('widget: bez bolusu nic nepůsobí',await p.evaluate(()=>{const s=JSON.parse(__p.filter(z=>z.co==='widget').pop().snimek);return s.konec===null&&s.iob.length===0&&s.bolus===null}));
  t('widget: při sledování někoho jiného se nemění',await p.evaluate(async()=>{const n=__p.length;WATCH=true;L=[{id:'x',type:'bolus',t:Date.now(),u:9}];NATIV.snimek();await 0;WATCH=false;return __p.length===n}));
  t('bez chyb skriptu',!p.chyby.length,p.chyby.join());await c.close();
  // systém smazal data stránky
  ({p,c}=await telefon(F));
  t('po smazání stránky se data vrátí',await p.evaluate(()=>L.length===2&&S.icr===8.5));
  // stránka má novější data než soubor
  const G=await p.evaluate(()=>{S.icr=7;save('bc_s',S);return 1});await p.close();
  ({p}=await telefon(F,c));
  t('novější stránka vyhraje nad starším souborem',await p.evaluate(()=>S.icr===7));
  t('a soubor se podle ní doplní',JSON.parse((await soubor(p)).data.bc_s).icr===7&&(await soubor(p)).verze>F.verze);
  // obnovení stránky se starými daty ze startu
  await p.evaluate(()=>{S.icr=6;save('bc_s',S)});await p.reload();await p.waitForTimeout(300);
  t('obnovení stránky nevrátí stará data',await p.evaluate(()=>S.icr===6));
  t('smazání klíče dojde do telefonu',await p.evaluate(()=>{localStorage.setItem('zk','1');localStorage.removeItem('zk');return __u[__u.length-1].klic==='zk'&&__u[__u.length-1].hodnota===null}));
  // obnova ze zálohy vypne odesílání
  const zal={S:{icr:9,share:{on:true,db:'https://x.invalid',id:'i',key:'k'},bk:{on:true,id:'b',code:'c',k:'k'},aw:{on:true,id:'w'}},L:[{id:'q',type:'bolus',t:Date.now()-864e5,u:3}],F:[]};
  await p.setInputFiles('#rstFile',{name:'z.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(zal))});await p.waitForTimeout(900);
  t('obnova ze souboru: data jsou zpět',await p.evaluate(()=>S.icr===9&&L.length===1&&L[0].u===3));
  t('obnova: sdílení, záloha i hodinky vypnuté',await p.evaluate(()=>!S.share.on&&!S.bk.on&&!S.aw.on&&S.share.id==='i'));
  t('obnova: řekne se to',p.dialogy.some(d=>d.includes('vypnuté')),p.dialogy.join('|'));
  // telefon místo Safari
  t('sdílení předá soubor',await p.evaluate(async()=>{await share('zkouška.csv','ěšč;1','text/csv');const z=__p.filter(z=>z.co==='sdilej').pop();return z.soubory[0].nazev==='zkouška.csv'&&new TextDecoder().decode(Uint8Array.from(atob(z.soubory[0].b64),c=>c.charCodeAt(0)))==='ěšč;1'}));
  t('odkaz pro rodinu vede na web',await p.evaluate(()=>shareLink().startsWith('https://tomasdebowski-a11y.github.io/Kalkulator/#sledovat=')));
  t('zpráva jde přes telefon',await p.evaluate(()=>{print();return __p[__p.length-1].co==='pdf'}));
  t('displej nezhasíná při odpočtu',await p.evaluate(async()=>{const z=await navigator.wakeLock.request('screen');let r=0;z.addEventListener('release',()=>r++);await z.release();const q=__p.filter(z=>z.co==='nezhasinat');return q.length===2&&q[0].ano&&!q[1].ano&&r===1}));
  t('bez chyb skriptu',!p.chyby.length,p.chyby.join());
  console.log('OK',ok,'CHYB',ch);return ch});
