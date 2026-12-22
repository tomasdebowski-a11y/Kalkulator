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
