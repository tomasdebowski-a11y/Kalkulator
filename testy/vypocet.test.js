// Rychlá kontrola samotného výpočtu, bez prohlížeče. Spuštění: node --test testy/vypocet.test.js
const test=require('node:test'),assert=require('node:assert/strict');
const V=require('../vypocet.js'),{slozeny}=require('./vloz'),{CAS}=require('./porovnani'),vzor=require('./vzor-davky.json');
const S=(x={})=>Object.assign({},V.DEF,{bins:'fiasp',basins:'toujeo',hypoMode:'both',blocks:[],sick:false},x);
const D=(bg,cb,x={})=>V.davka(Object.assign({bg,cb,iob:0,S:S(),blok:null,sipka:0,jidlo4h:false,sport:false,hypo:false,hypoG:null,potvrzeno:false},x));
const blizko=(a,b)=>assert.ok(Math.abs(a-b)<1e-9,a+' není '+b);
const pred=o=>o.rozpis.at(-1)[1];

test('index.html obsahuje stejný výpočet jako vypocet.js',()=>{const{ted,nove}=slozeny();assert.ok(ted===nove,'spusť node testy/vloz.js')});

test('vzorové dávky z verze 3.8.1 vycházejí stejně ('+vzor.length+')',()=>{
  const text=([a,b,,last])=>a+(b>0&&!last?'+':'')+V.fmt(b)+' j.',cislo=x=>V.strictNum(String(x).replace('.',','));
  vzor.forEach(({z,o},i)=>{const s=S(z.s),l=z.l.map(d=>({type:'bolus',t:CAS-d.m*6e4,u:d.u,carbs:d.c})),iob=V.aktivniBolus(l,CAS,V.bolusModel(s));
    const v=V.davka({bg:cislo(z.bg),cb:cislo(z.cb),iob,S:s,blok:s.useBlocks?V.blokV(s.blocks,720):null,sipka:z.sip,jidlo4h:V.nedavneJidlo(l,CAS),sport:z.sport,hypo:z.hypo,hypoG:z.hg,potvrzeno:z.ano});
    const kde='zadání č. '+i+' '+JSON.stringify(z);
    assert.ok(Math.abs(iob-o.iob)<1e-9,kde); // prohlížeč a Node se můžou lišit až na 16. místě
    assert.equal(v.stav+(v.max?'-max':''),o.stav,kde);assert.ok(v.davka===o.d||Math.abs(v.davka-o.d)<1e-9,kde);
    if(v.stav==='ok'){assert.deepEqual(v.rozpis.map(text),o.r,kde);assert.deepEqual(v.upozorneni.map(x=>x[1]),o.u,kde)}})});

test('ručně spočítané příklady (poměr 10, citlivost 2,5, cíl 6, max 15)',()=>{
  assert.equal(D(6,60).davka,6);
  assert.equal(D(8.4,60).davka,7);blizko(pred(D(8.4,60)),6.96);
  assert.equal(D(10,null).davka,1.5);
  assert.equal(D(null,60).davka,6);
  assert.equal(D(6,30,{iob:4.2}).davka,0);
  assert.equal(D(10,30,{iob:4.2}).davka,.5);
  assert.equal(D(6,60,{sport:true}).davka,4.5);
  blizko(pred(D(6,60,{S:S({sick:true})})),6.6);
  assert.equal(D(6,60,{blok:{icr:5,isf:2.5}}).davka,12);
  assert.equal(D(6,60,{sipka:2}).davka,8.5);                    // citlivost 2,5 = 45 mg/dl, šipka ↑ +2,5
  assert.equal(D(6,60,{sipka:2,jidlo4h:true}).davka,6)});

test('nízká glykémie',()=>{
  assert.equal(D(3.5,null).davka,0);assert.equal(D(3.5,60).davka,0);
  const h=D(3.5,60,{hypo:true});assert.equal(h.davka,3.5);assert.deepEqual(h.hypo,{g:15,bg:3.5}); // 45/10 − 1
  assert.equal(D(3.5,60,{hypo:true,hypoG:20}).davka,3);
  assert.equal(D(3.5,10,{hypo:true}).davka,0)});

test('překlepy a potvrzení',()=>{
  for(const [bg,cb,stav] of [[84,60,'block'],[8.4,600,'block'],[.9,20,'block'],[33.4,20,'block'],[NaN,20,'block'],[6,NaN,'block'],[25,60,'ask'],[2.1,20,'ask'],[1,20,'ask'],[33.3,20,'ask'],[6,121,'ask'],[2.2,20,'ok'],[22.2,20,'ok'],[6,120,'ok'],[null,null,'prazdne'],[null,0,'prazdne']]){
    const v=D(bg,cb);assert.equal(v.stav,stav,bg+' / '+cb);if(stav!=='ok')assert.equal(v.davka,null)}
  blizko(pred(D(25,60,{potvrzeno:true})),13.6);assert.equal(D(84,60,{potvrzeno:true}).stav,'block');
  const m=D(20,110);assert.equal(m.stav,'ask');assert.equal(m.max,true);assert.equal(m.davka,null);
  const p=D(20,110,{potvrzeno:true});assert.equal(p.davka,15);assert.equal(p.omezeno,true);
  assert.equal(V.strictNum('8,4'),8.4);assert.equal(V.strictNum('8.4'),8.4);assert.equal(V.strictNum(''),null);assert.ok(Number.isNaN(V.strictNum('8,4,2')));assert.ok(Number.isNaN(V.strictNum('-5')))});

test('bazál a nastavení',()=>{
  assert.equal(V.kontrolaBazalu(28,30),null);assert.equal(V.kontrolaBazalu(10,30)[0],'ask');assert.equal(V.kontrolaBazalu(81,30)[0],'block');assert.equal(V.kontrolaBazalu(NaN,30)[0],'block');
  assert.equal(V.obvyklyBazal([{type:'basal',t:1,u:10},{type:'basal',t:2,u:12},{type:'basal',t:3,u:11},{type:'bolus',t:4,u:3}]),11);assert.equal(V.obvyklyBazal([]),null);
  assert.equal(V.kontrolaNastaveni('icr',1,10)[0],'block');assert.equal(V.kontrolaNastaveni('icr',11,10),null);assert.equal(V.kontrolaNastaveni('icr',20,10)[0],'ask')});

test('aktivní inzulín',()=>{const M=V.bolusModel(S()),l=h=>[{type:'bolus',t:CAS-h*36e5,u:10}];
  assert.equal(V.aktivniBolus(l(0),CAS,M),10);assert.equal(V.aktivniBolus(l(5),CAS,M),0);assert.equal(V.aktivniBolus(l(-1),CAS,M),0);
  let p=10;for(let h=.25;h<=5;h+=.25){const x=V.aktivniBolus(l(h),CAS,M);assert.ok(x<=p&&x>=0);p=x}});

test('pravidla, která musí platit vždy (30 000 náhodných zadání)',()=>{
  let x=7;const R=()=>{x=(x*1103515245+12345)%2147483648;return x/2147483648},v=a=>a[Math.floor(R()*a.length)];
  for(let i=0;i<30000;i++){
    const s=S({icr:3+R()*27,isf:.6+R()*7,target:4.5+R()*4,step:v([.5,1,.1]),max:v([5,10,15,25]),sick:R()<.2,sportPct:v([10,25,50,75])});
    const z={S:s,iob:R()*8,sipka:v([-3,-2,-1,0,1,2,3]),sport:R()<.3,hypo:R()<.5,jidlo4h:R()<.5,potvrzeno:true},bg=1+R()*30,cb=Math.round(R()*200),o=D(bg,cb,z),kde=JSON.stringify([bg,cb,z]);
    assert.equal(o.stav,'ok',kde);assert.ok(o.davka>=0&&o.davka<=s.max,'mimo 0 až maximum '+kde);
    assert.ok(Math.abs(o.davka/s.step-Math.round(o.davka/s.step))<1e-6||o.davka===s.max,'krok '+kde);
    if(bg<s.low&&!(z.hypo&&cb>0))assert.equal(o.davka,0,'hypo '+kde);
    assert.ok(D(bg,cb,Object.assign({},z,{iob:z.iob+1})).davka<=o.davka,'víc aktivního inzulínu nesmí zvýšit dávku '+kde);
    if(bg>=s.low||z.hypo)assert.ok(D(bg,cb+10,z).davka>=o.davka,'víc sacharidů nesmí snížit dávku '+kde);
    if(bg>=s.low&&bg<30)assert.ok(D(bg+1,cb,z).davka>=o.davka,'vyšší glykémie nesmí snížit dávku '+kde)}});

/* ===== 3.9 ===== */
const K=(x={})=>S(Object.assign({iobMode:'korekce'},x));
test('dezert: aktivní inzulín se odečte jen od korekce',()=>{
  const d=(bg,x={})=>D(bg,30,Object.assign({S:K(),iob:1.94,jidlo4h:true},x));
  assert.equal(d(8).davka,3);assert.equal(d(6).davka,3);assert.equal(d(5.9).davka,3);assert.equal(d(5).davka,2.5);
  assert.equal(d(14).davka,4.5);blizko(pred(d(14)),3+3.2-1.94);
  assert.equal(d(8,{sipka:-1}).davka,2);assert.equal(d(5,{sipka:-1}).davka,.5);assert.equal(d(5,{sipka:-3}).davka,.5); // klesá: odečte se vše
  assert.equal(d(8,{sipka:2}).davka,3);assert.equal(d(null).davka,1);
  assert.equal(D(8,30,{iob:1.94}).davka,2);                                                      // vypnuto = jako dřív
  assert.equal(D(3.5,60,{S:K(),iob:1,hypo:true}).davka,D(3.5,60,{iob:1,hypo:true}).davka);         // hypo beze změny
  assert.match(d(8).upozorneni.map(x=>x[1]).join(),/ještě působí 1,9 j/);assert.match(d(8,{sipka:-1}).upozorneni.map(x=>x[1]).join(),/odečetl všechen/)});

test('sport podle druhu',()=>{
  const d=(bg,cb,sport,x={})=>D(bg,cb,Object.assign({S:K(),sport},x));
  assert.equal(d(6,60,'L').davka,4.5);assert.equal(d(6,60,'V').davka,3);assert.equal(d(6,60,'S').davka,6);
  assert.equal(d(4.5,60,'V').davka,1.5);assert.equal(d(4.5,60,'L').davka,2.5);assert.equal(d(4.5,60,'S').davka,5.5);  // pod 5 o 25 % víc
  assert.equal(d(16,60,'V').davka,7.5);assert.equal(d(16,60,'L').davka,10);assert.match(d(16,60,'V').upozorneni.map(x=>x[1]).join(),/ketony/);
  assert.deepEqual([40,60,80,30,5].map(c=>d(6,c,'P').davka),[3,4.5,6,2,0]);                        // −25 %, nejméně 1 j.
  assert.equal(d(3.5,30,'V').davka,0)});

test('svačina před sportem je bez inzulínu',()=>{
  const d=(bg,x={})=>D(bg,20,Object.assign({S:K(),sport:'B'},x));
  assert.deepEqual([4.5,5,6.9,7,10,10.1,15].map(g=>[d(g).davka,d(g).svac.g]),[[0,15],[0,25],[0,25],[0,20],[0,20],[0,0],[0,0]]);
  assert.equal(d(18).davka,2.5);assert.equal(d(18,{iob:2}).davka,1.5);assert.match(d(18).svac.t,/ketony/);
  assert.equal(d(3.5).davka,0);assert.match(d(3.5).upozorneni.map(x=>x[1]).join(),/nad 5/);assert.match(d(2.9).upozorneni.map(x=>x[1]).join(),/nesportuj/);
  assert.equal(D(null,20,{S:K(),sport:'B'}).davka,0);assert.match(d(8,{iob:1.5}).upozorneni[0][1],/1,5 j/)});

test('tučné jídlo: polovina po 3 h, druhá po dalších 2 h',()=>{
  blizko(V.tpj(36,52),5.32);
  const s=K({tpjPct:100}),t=(bg,x={})=>V.tukDavka(Object.assign({bg,iob:0,S:s,blok:null,sipka:0,tpj:5.3},x));
  assert.equal(t(9.5,{iob:1.5}).davka,2.5);assert.equal(t(9.5,{iob:.81}).davka,3);assert.equal(t(9.5).davka,4);     // příklad s pizzou
  assert.equal(t(9.5,{iob:1.5,S:K()}).davka,1.5);                                                                    // síla 50 %
  assert.equal(t(8.9).davka,0);assert.equal(t(9).davka>0,true);assert.equal(t(12,{sipka:-1}).davka,0);assert.equal(t(3.5).davka,0);
  assert.equal(t(18).davka,4);assert.equal(t(18).omezeno,true);assert.equal(t(18,{S:K({tpjPct:100,max:2})}).davka,2);
  assert.equal(t(null).stav,'prazdne');assert.equal(t(95).stav,'block');assert.equal(t(25).stav,'ask');assert.equal(t(25).davka,0);assert.equal(t(25,{potvrzeno:true}).davka,4);
  assert.equal(t(9.5,{iob:9,blok:{icr:5,isf:2.5}}).davka,4)});

test('kontrola před spaním',()=>{const p=(bg,iob=0)=>V.predSpanim({bg,iob,S:K(),blok:null});
  assert.deepEqual([3.9,6.9,7,9.9,10].map(g=>p(g).g),[0,20,20,20,0]);assert.match(p(6.9).t,/bílkoviny/);assert.equal(p(3.9).typ,'e');
  assert.equal(p(10).kor,.5);assert.equal(p(16).kor,2);assert.equal(p(16,4).kor,0)});

test('noci: po sportu a bez sportu',()=>{
  const d=(den,h,m=0)=>new Date(2026,2,den,h,m).getTime(),l=[];
  // 10. 3. sport, večer 9, ráno 5; 11. 3. bez sportu 8 → 7; 12. 3. korekce v noci (do průměru ne); 13. 3. hypo v noci
  l.push({type:'bolus',t:d(10,17),u:2,carbs:40,bg:7,sp:'V'},{type:'svac',t:d(10,22),carbs:20,bg:9,sn:1},{type:'bolus',t:d(11,7),u:5,carbs:50,bg:5},
    {type:'bg',t:d(11,22),bg:8},{type:'basal',t:d(11,21),u:12},{type:'bolus',t:d(12,7),u:5,carbs:50,bg:7},
    {type:'bg',t:d(12,22),bg:14},{type:'bolus',t:d(12,23),u:2},{type:'bolus',t:d(13,7),u:5,carbs:50,bg:6},
    {type:'bolus',t:d(13,20,30),u:5,carbs:50,bg:12},{type:'bg',t:d(13,23),bg:9},{type:'hypo',t:d(14,3),bg:3.1,carbs:15},{type:'bolus',t:d(14,8),u:5,carbs:50,bg:9});
  const n=V.noci(l,d(13,0),14);assert.equal(n.noci.length,4);
  assert.deepEqual(n.noci.map(x=>[x.vecer,x.rano,x.sport,x.hypo,x.kor]),[[9,9,false,true,0],[14,6,false,false,2],[8,7,false,false,0],[9,5,true,false,0]]);
  assert.equal(V.noci([{type:'bolus',t:d(5,20,30),u:5,carbs:50,bg:12},{type:'bolus',t:d(6,7),u:5,carbs:50,bg:7}],d(5,0),1).noci[0].vecer,null); // glykémie u večeře se nepočítá
  assert.equal(n.sport.zmena,-4);assert.equal(n.bez.mer,2);assert.equal(n.bez.zmena,-.5);assert.equal(n.bez.hypo,1);assert.equal(n.noci[2].bazal,12);assert.equal(n.noci[3].jidlo,20)});

test('pravidla nových funkcí (30 000 náhodných zadání)',()=>{
  let x=11;const R=()=>{x=(x*1103515245+12345)%2147483648;return x/2147483648},v=a=>a[Math.floor(R()*a.length)];
  for(let i=0;i<30000;i++){
    const q={icr:3+R()*27,isf:.6+R()*7,target:4.5+R()*4,step:v([.5,1,.1]),max:v([5,10,15,25]),sick:R()<.2,sickPct:v([10,20,30]),tpjPct:v([50,100])},s=K(q);
    const z={S:s,iob:R()*8,sipka:v([-3,-2,-1,0,0,1,2,3]),sport:v([false,false,'L','V','S','P']),hypo:R()<.5,jidlo4h:R()<.6,potvrzeno:true},bg=1+R()*30,cb=Math.round(R()*200),o=D(bg,cb,z),kde=JSON.stringify([bg,cb,z]);
    assert.ok(o.davka>=0&&o.davka<=s.max,'mimo 0 až maximum '+kde);if(bg<s.low&&!(z.hypo&&cb>0))assert.equal(o.davka,0,'hypo '+kde);
    const stare=D(bg,cb,Object.assign({},z,{S:S(q)}));assert.ok(o.davka>=stare.davka-1e-9,'nový dezert nesmí dát méně než starý '+kde);if(z.sipka<0||bg<s.low)assert.equal(o.davka,stare.davka,'klesá nebo hypo: stejné jako dřív '+kde);
    blizko(D(bg,cb,Object.assign({},z,{iob:0})).davka,D(bg,cb,Object.assign({},z,{iob:0,S:S(q)})).davka);
    assert.ok(D(bg,cb,Object.assign({},z,{sport:false})).davka>=o.davka,'sport nesmí dávku zvýšit '+kde);
    assert.ok(D(bg,cb,Object.assign({},z,{iob:z.iob+1})).davka<=o.davka,'víc aktivního inzulínu '+kde);
    if(bg>=s.low||z.hypo)assert.ok(D(bg,cb+10,z).davka>=o.davka,'víc sacharidů '+kde);
    if(bg>=s.low&&bg<30)assert.ok(D(bg+1,cb,z).davka>=o.davka,'vyšší glykémie '+kde);
    const soucet=o.rozpis.slice(0,-1).reduce((a,r)=>a+r[1],0);if(o.rozpis.at(-1)[1]>0&&!(o.hypo&&z.sipka>0))assert.ok(Math.abs(soucet-o.rozpis.at(-1)[1])<1e-6,'rozpis sedí '+kde);
    const t=V.tukDavka({bg,iob:z.iob,S:s,blok:null,sipka:z.sipka,tpj:R()*9,potvrzeno:true});assert.ok(t.davka>=0&&t.davka<=Math.min(4,s.max)+1e-9);if(z.sipka<0||bg<s.tpjOd)assert.equal(t.davka,0);
    const b=D(bg,cb,Object.assign({},z,{sport:'B'}));if(bg<=15&&!(z.hypo&&bg<s.low))assert.equal(b.davka,0,'svačina bez inzulínu '+kde)}});
