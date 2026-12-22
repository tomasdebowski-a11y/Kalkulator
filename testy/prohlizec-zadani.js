// Kontrola zadání čísel v kalkulátoru (překlepy, maximum, hypo, deník). Spuštění: node testy/prohlizec-zadani.js
const {spust}=require('./pomocne');
let ok=0,bad=0;const T=(n,c,x='')=>{c?ok++:bad++;console.log((c?'✓ ':'✗ CHYBA ')+n,x)};
spust(async({b,url})=>{const c=await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,locale:'cs-CZ',serviceWorkers:'block'});const p=await c.newPage();const dl=[];let acc=true;const errs=[];p.on('pageerror',e=>errs.push(e.message));
p.on('dialog',d=>{dl.push(d.message());acc?d.accept():d.dismiss()});
const U=url+'/index.html';
const init=async(L=[],set={},F=[])=>{await p.goto(U);await p.evaluate(([L,set,F])=>{localStorage.clear();const n=Date.now();localStorage.setItem('bc_s',JSON.stringify(Object.assign({icr:10,isf:2.5,target:6,low:4,step:.5,max:15,quick:false,nov39:true},set)));localStorage.setItem('bc_f',JSON.stringify(F));localStorage.setItem('bc_l',JSON.stringify(L.map((e,i)=>({id:'x'+i,type:e.y||'bolus',t:n-e.m*6e4,u:e.u,carbs:e.c,bg:e.g}))))},[L,set,F]);await p.reload();await p.waitForTimeout(250)};
const put=async(bg,cb,w=850)=>{await p.fill('#bg','');await p.fill('#cb','');if(cb)await p.locator('#cb').pressSequentially(cb);if(bg)await p.locator('#bg').pressSequentially(bg);await p.waitForTimeout(w)};
const st=async()=>({d:await p.inputValue('#tot'),off:await p.isDisabled('#logBol'),m:(await p.innerText('#guard')+' '+await p.innerText('#msg')).replace(/\n+/g,' '),n:await p.evaluate(()=>JSON.parse(localStorage.getItem('bc_l')||'[]').length),bk:(await p.textContent('#bk'))});
let s;
await init();await put('84','60');s=await st();T('1: 84 / 60 blokováno',s.d==='–'&&s.off&&/čárka/.test(s.m)&&/8,4/.test(s.m),s.m);
T('1: + − a pole dávky vypnuté',await p.isDisabled('#plus')&&await p.isDisabled('#minus')&&await p.isDisabled('#tot'));
await p.evaluate(()=>logDose('bolus'));T('1: nejde zapsat ani přímo',(await st()).n===0);

await init();await put('8,4','600');s=await st();T('2: 600 g blokováno',s.d==='–'&&s.off&&/600/.test(s.m),s.m);
await init();await put('25','60');s=await st();T('3: 25 → Opravdu?',s.d==='–'&&s.off&&/Opravdu/.test(s.m),s.m);
await p.click('.gy');s=await st();T('3: po potvrzení 13,6 → 13,5',s.d==='13,5'&&/zaokrouhlením13,6/.test(s.bk),s.d);await p.click('#logBol');await p.waitForTimeout(200);T('3: zapsáno',(await st()).n===1);
await put('25','60');s=await st();T('3: po zápisu se ptá znovu',s.d==='–'&&/Opravdu/.test(s.m));
await init([{m:60,u:6,c:60,g:6}]);await put('6','30');s=await st();T('5: dezert jako nyní 0',s.d==='0',s.d+' '+s.m);
await init();await put('6','60');await p.click('#tSport');s=await st();T('10/11: sport nyní −25 % = 4,5',s.d==='4,5',s.d);
await init();await put('8,4','60');s=await st();T('běžné 8,4/60 bez dotazu = 7',s.d==='7',s.d+s.m);await put('8.4','60');T('tečka i čárka stejně',(await st()).d==='7');
for(const [g,e] of [['2,2','n'],['2,1','ask'],['1','ask'],['1,0','ask'],['0,9','block'],['0','block'],['22,2','n'],['22,3','ask'],['33,3','ask'],['33,4','block'],['8,4,2','block'],['-5','block'],['8,','n']]){await init();await put(g,'20');const r=await p.evaluate(()=>GUARD?GUARD.s:'n');T('hranice glykémie '+g,r===e,r);await p.evaluate(()=>closeModal())}
for(const [g,e] of [['120','n'],['121','ask'],['250','ask'],['251','block'],['0','n'],['12a','block']]){await init([],{max:40});await put('6',g);const r=await p.evaluate(()=>GUARD?GUARD.s:'n');T('hranice sacharidů '+g,r===e,r)}
await init();await put('20','110');s=await st();T('A2: nad maximem nejdřív potvrdit',s.d==='–'&&s.off&&/vysoko/.test(s.m)&&!/omezená/.test(s.m),s.m);
await p.click('.gy');s=await st();T('A2: pak maximum 15 s textem',s.d==='15'&&/vyšší než tvoje maximum/.test(s.m)&&!s.off,s.m);
await p.fill('#cb','111');await p.waitForTimeout(850);T('A2: změna čísla ruší potvrzení',(await st()).d==='–');
await init([],{quick:true});await put('84','60');s=await st();T('rychlý režim blokuje',s.d==='–'&&s.off&&/čárka/.test(s.m));await put('20','110');T('rychlý režim maximum',/vysoko/.test((await st()).m));
await init();await put('','60');s=await st();T('chybí glykémie: počítá sacharidy',s.d==='6'&&/Chybí glykémie/.test(s.m));await put('10','');s=await st();T('chybí sacharidy: jen korekce + upozornění',s.d==='1,5'&&/jen korekce/.test(s.m),s.m);
await init();await put('8,4','60');await p.click('#plus');T('ruční úprava',(await st()).d==='7,5');await p.click('#logBol');await p.waitForTimeout(150);T('uloženo 7,5 j. 8,4 60 g',await p.evaluate(()=>{const e=L[L.length-1];return e.u===7.5&&e.bg===8.4&&e.carbs===60}));
await init([],{},[{n:'Pizza',c:100}]);await put('6','',850);await p.click('#foods .chip');await p.click('#foods .chip');await p.waitForTimeout(100);s=await st();T('uložená jídla: 200 g → dotaz',/Opravdu/.test(s.m)&&s.d==='–');
// hypo
await init();await put('3,5','',1700);T('hypo okno při 3,5',await p.isVisible('.hpw')&&!(await p.isVisible('.hpq')));await p.click('#hpOnly');await p.click('#hpGo');await p.waitForTimeout(150);T('hypo zapsáno',await p.evaluate(()=>L.length===1&&L[0].type==='hypo'&&L[0].bg===3.5));
await init();await put('1,8','',1700);T('1,8: okno hned + kontrola čísla',await p.isVisible('.hpq'));await p.click('#hpMeal');await p.fill('#hpCb','60');await p.waitForTimeout(100);T('1,8 + jídlo: bez dávky do potvrzení',await p.isDisabled('#hpGo')&&/Opravdu/.test(await p.innerText('#hpRes')));await p.click('#hpY');T('1,8 + jídlo po potvrzení',!(await p.isDisabled('#hpGo')),await p.innerText('#hpGo'));
await p.fill('#hpCb','600');await p.waitForTimeout(100);T('hypo + 600 g blokováno',await p.isDisabled('#hpGo')&&/600/.test(await p.innerText('#hpRes')));
await init();await put('0,8','',1700);T('0,8: okno se neotevře, rada cukr',!(await p.isVisible('.hpw'))&&/rychlý cukr/.test((await st()).m));
await init();await put('3,5','60',1700);T('3,5 + 60 g v okně jako dřív',/Zapsat bolus/.test(await p.innerText('#hpGo')),await p.innerText('#hpGo'));await p.click('#hpGo');await p.waitForTimeout(200);T('zapsáno hypo + bolus',await p.evaluate(()=>L.length===2),await p.evaluate(()=>JSON.stringify(L.map(e=>[e.type,e.u,e.carbs,e.bg]))));
// deník
const ed=async(g,c)=>{await init([{m:60,u:3,c:30,g:7}]);await p.evaluate(()=>editEntry(L[0]));await p.fill('#eG',g);await p.fill('#eC',c);dl.length=0;await p.click('#eS');await p.waitForTimeout(100);return{e:await p.evaluate(()=>document.querySelector('#eE')?.textContent||''),v:await p.evaluate(()=>[L[0].bg,L[0].carbs]+''),dl:dl.slice()}};
let r=await ed('84','30');T('deník 84 blokováno',/čárka/.test(r.e)&&r.v==='7,30',r.e);r=await ed('7','600');T('deník 600 blokováno',/600/.test(r.e)&&r.v==='7,30');
acc=false;r=await ed('25','30');T('deník 25: Ne → neuloží',r.dl.length===1&&r.v==='7,30',r.dl[0]);acc=true;r=await ed('25','30');T('deník 25: Ano → uloží',r.v==='25,30');r=await ed('7,2','35');T('deník běžná oprava bez dotazu',r.dl.length===0&&r.v==='7.2,35',r.v);
// rozvržení
for(const w of [320,375,440]){await p.setViewportSize({width:w,height:800});await init();await put('25','200');const o=await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth);T('šířka '+w+' bez přetečení',o<=0,o)}
await p.setViewportSize({width:390,height:844});await p.emulateMedia({colorScheme:'dark'});await init();await put('84','60');
T('bez chyb skriptu',!errs.length,errs.join('|'));console.log('OK',ok,'CHYB',bad);return bad});
