/* =====================================================================
   VÝPOČET BOLUSOVÉHO KALKULÁTORU
   Jen čísla: žádné tlačítko, barva ani ukládání. Stejné zadání dá vždy stejný výsledek.

   Tenhle soubor je zdroj. Po každé změně spusť:  node testy/vloz.js
   Vloží ho do index.html, aby aplikace zůstala v jednom souboru a v telefonu
   se nikdy nesmíchala stará a nová verze. Pak spusť testy (testy/CTIMNE.md).
   ===================================================================== */
const Vypocet=(()=>{
const fmt=(x,d=2)=>x==null||isNaN(x)?'–':String(+(+x).toFixed(d)).replace('.',',');
const H=ms=>ms/36e5;

/* ---------- inzulíny a výchozí nastavení ---------- */
const BOL={
  fiasp:{n:'Fiasp (inzulin aspart, rychlejší nástup)',sn:'Fiasp',tp:1.0,td:5,src:'Fiasp, SPC: maximální účinek 1–3 h po aplikaci, účinek trvá 3–5 h.'},
  novorapid:{n:'NovoRapid (inzulin aspart)',sn:'NovoRapid',tp:1.25,td:5,src:'NovoRapid, SPC: nástup 10–20 min, maximum 1–3 h, účinek 3–5 h.'},
  humalog:{n:'Humalog / Liprolog (inzulin lispro)',sn:'Humalog',tp:1.0,td:5,src:'Humalog, SPC: nástup asi 15 min, maximum 30–70 min, účinek 2–5 h.'},
  apidra:{n:'Apidra (inzulin glulisin)',sn:'Apidra',tp:1.0,td:5,src:'Apidra, SPC: nástup 10–20 min, maximum asi 55 min, účinek 4–5 h.'},
  custom:{n:'Jiný (vlastní doba účinku)',sn:'jiný',tp:1.25,td:5,src:'Vlastní: vrchol nastaven na 75 min, dobu účinku zadej sám.'}
};
const BAS={
  toujeo:{n:'Toujeo (glargin 300 j./ml)',sn:'Toujeo',ramp:6,flat:24,td:36,src:'Toujeo, SPC: plochý profil, účinek přes 24 h (až 36 h), ustálený stav po 3–4 dnech.'},
  lantus:{n:'Lantus / Abasaglar / Semglee (glargin 100 j./ml)',sn:'glargin 100',ramp:3,flat:18,td:24,src:'Glargin 100 j./ml, SPC: účinek asi 24 h bez výrazného vrcholu.'},
  tresiba:{n:'Tresiba (degludek)',sn:'Tresiba',ramp:6,flat:30,td:42,src:'Tresiba, SPC: účinek přes 42 h, ustálený stav po 2–3 dnech.'},
  none:{n:'Nepoužívám / nezobrazovat',sn:'–',ramp:0.3,flat:0.6,td:1,src:''}
};
const DEF={icr:10,isf:2.5,target:6,dia:5,step:0.5,max:15,low:4,high:10,basInt:24,pre:8,hypoG:15,sportPct:25,sickPct:10,tr1:1.5,tr2:2.5,tr3:3.5,trAuto:true,
  spL:25,spV:50,spS:0,spPo:25,spPoMin:1,snackG:20,tpjPct:50,tpjOd:9,tpjMax:4};

/* ---------- kontrola překlepů: jediné místo s hranicemi (mmol/l a gramy) ---------- */
/* výsledek kontroly: null = v pořádku, ['block', text] = nejde použít, ['ask', text] = zeptat se */
const LIM={bg:{min:1,okMin:2.2,okMax:22.2,max:33.3},cb:{ok:120,max:250}};
/* prázdné = null, neplatný zápis = NaN, čárka i tečka platí */
function strictNum(v){const t=String(v==null?'':v).trim();if(t==='')return null;return/^\d+([.,]\d*)?$/.test(t)?parseFloat(t.replace(',','.')):NaN}
function chkBg(v){if(v===null||v===undefined)return null;if(Number.isNaN(v))return['block','Glykémie není platné číslo. Napiš ji třeba jako 8,4.'];
  const L0=LIM.bg;
  if(v>L0.max)return['block','Glykémie '+fmt(v,1)+' není možná. Nechybí desetinná čárka?'+(v<100?' Nemyslel(a) jsi '+fmt(v/10,2)+'?':' Zadává se v mmol/l.')];
  if(v<L0.min)return['block','Glykémie '+fmt(v,2)+' není možná. Zkontroluj číslo. Jestli ti není dobře, hned si vezmi rychlý cukr.'];
  return v<L0.okMin||v>L0.okMax?['ask','Glykémie '+fmt(v,1)+' mmol/l']:null}
function chkCb(v){if(v===null||v===undefined)return null;if(Number.isNaN(v))return['block','Sacharidy nejsou platné číslo. Napiš je třeba jako 60.'];
  if(v>LIM.cb.max)return['block','Sacharidy '+fmt(v,0)+' g jsou příliš mnoho. Není tam číslice navíc?'];
  return v>LIM.cb.ok?['ask','Sacharidy '+fmt(v,0)+' g']:null}
/* bazál: porovnává se s vlastními posledními zápisy, žádné osobní dávky nejsou v kódu */
const BASL={max:80,diff:.3,lo:4,hi:60};
/* obvyklá dávka = prostřední z posledních 7 zapsaných */
function obvyklyBazal(zapisy){const a=zapisy.filter(d=>d.type==='basal'&&d.u>0).sort((x,y)=>y.t-x.t).slice(0,7).map(d=>d.u).sort((x,y)=>x-y);return a.length?a[a.length>>1]:null}
function kontrolaBazalu(u,obvykle){if(u===null||Number.isNaN(u)||!(u>0))return['block','Zadej platnou dávku větší než 0.'];
  if(u>BASL.max)return['block','Dávka bazálu '+fmt(u)+' j. je příliš vysoká. Není tam číslice navíc?'];
  if(obvykle!=null)return Math.abs(u-obvykle)>obvykle*BASL.diff+1e-9?['ask','Bazál '+fmt(u)+' j., obvykle zapisuješ kolem '+fmt(obvykle)+' j.']:null;
  return u<BASL.lo||u>BASL.hi?['ask','Bazál '+fmt(u)+' j.']:null}
/* nastavení: [název, nejméně, běžně od, běžně do, nejvíc, hlídat i velkou změnu] */
const SLIM={icr:['Poměr (g na 1 j.)',2,4,30,60,1],isf:['Citlivost',.3,.8,7,15,1],target:['Cílová glykémie',4,5,8,12,1],dia:['Doba účinku bolusu (h)',2,4,6,8],step:['Krok dávky (j.)',.05,.1,1,2],max:['Maximální bolus (j.)',1,3,25,50,1],
  low:['Hranice hypo',3,3.5,4.5,5.5],high:['Horní hranice rozmezí',7,8,14,20],basInt:['Interval bazálu (h)',6,12,36,48],pre:['Předstih (min)',1,1,30,60],hypoG:['Gramy na hypo',3,8,25,40],sportPct:['Sport (%)',1,5,75,90],sickPct:['Nemoc (%)',1,5,30,30],tr1:['Šipka ↗ / ↘',.1,.1,4,6],tr2:['Šipka ↑ / ↓',.1,.1,4,6],tr3:['Šipka ⇈ / ⇊',.1,.1,5,6],
  spL:['Lehký pohyb (%)',0,0,50,90],spV:['Vytrvalostní sport (%)',0,25,75,90],spS:['Posilování (%)',0,0,50,90],spPo:['Po sportu (%)',0,10,50,75],spPoMin:['Po sportu nejméně (j.)',0,0,2,3],snackG:['Svačina před sportem (g)',5,10,40,60],
  tpjPct:['Síla výpočtu (%)',10,25,100,120],tpjOd:['Nabídnout od glykémie',7,8,12,15],tpjMax:['Nejvýš najednou (j.)',.5,1,5,8]};
/* old = dosavadní hodnota */
function kontrolaNastaveni(k,v,old){const [n,mi,a,b,mx,rel]=SLIM[k];
  if(v===null||Number.isNaN(v))return['block',n+': zadej platné číslo.'];
  if(v===old)return null;
  if(v<mi||v>mx)return['block',n+': '+fmt(v)+' je mimo možné hodnoty ('+fmt(mi)+' až '+fmt(mx)+'). Zkontroluj desetinnou čárku.'];
  return v<a||v>b||(rel&&old>0&&Math.abs(v-old)>old*.3+1e-9)?['ask',n+': '+(old!=null?fmt(old)+' → ':'')+fmt(v)]:null}

/* ---------- působení inzulínu ---------- */
const DT=0.05;
function table(f,td){
  const n=Math.ceil(td/DT),a=new Float64Array(n+1);let s=0;
  for(let i=0;i<=n;i++)a[i]=Math.max(0,f(i*DT));
  for(let i=1;i<=n;i++)s+=(a[i-1]+a[i])/2*DT;
  const c=new Float64Array(n+1);let acc=0;
  for(let i=0;i<=n;i++){a[i]/=s;if(i>0)acc+=(a[i-1]+a[i])/2*DT;c[i]=acc}
  return{td,act:t=>t<0||t>=td?0:a[Math.round(t/DT)],cum:t=>t<=0?0:t>=td?1:c[Math.round(t/DT)]};
}
/* bolus: exponenciální model (stejný jako aplikace Loop); bazál: náběh, rovina, doznění */
function bolusModel(S){const b=BOL[S.bins]||BOL.fiasp,td=S.dia,tp=Math.min(b.tp,td/2.2),tau=tp*(1-tp/td)/(1-2*tp/td);return table(t=>t*(1-t/td)*Math.exp(-t/tau),td)}
function bazalModel(S){const b=BAS[S.basins]||BAS.toujeo;return table(t=>t<b.ramp?t/b.ramp:t<b.flat?1:(b.td-t)/(b.td-b.flat),b.td)}
/* aktivní bolusový inzulín (IOB) v čase at */
function aktivniBolus(zapisy,at,model){return zapisy.filter(d=>d.type==='bolus').reduce((s,d)=>s+(d.t<=at?d.u*(1-model.cum(H(at-d.t))):0),0)}

/* ---------- časové bloky: m = začátek, e = konec v minutách od půlnoci ---------- */
const inb=(b,m)=>b.m<b.e?(m>=b.m&&m<b.e):(m>=b.m||m<b.e);
const blokV=(bloky,minuta)=>bloky.find(b=>inb(b,minuta))||null;

/* ---------- šipka trendu ---------- */
const TR=[[-3,'⇊'],[-2,'↓'],[-1,'↘'],[0,'→'],[1,'↗'],[2,'↑'],[3,'⇈']];
/* Endocrine Society 2017 (Aleppo a kol.), dospělí: úprava v jednotkách podle citlivosti (CF v mg/dl → mmol/l) */
function esTable(isf){const cf=isf*18.016;return cf<25?[2.5,3.5,4.5]:cf<50?[1.5,2.5,3.5]:cf<75?[1,1.5,2.5]:[0.5,1,1.5]}
function sipkaJednotky(k,isf,S){return k===0?0:Math.sign(k)*(S.trAuto?esTable(isf):[S.tr1,S.tr2,S.tr3])[Math.abs(k)-1]}
/* do 4 hodin po bolusu k jídlu se šipka nepoužívá */
function nedavneJidlo(zapisy,now){return zapisy.some(d=>d.type==='bolus'&&d.carbs>0&&d.t<=now&&now-d.t<4*36e5)}

/* ---------- sport podle druhu ----------
   L lehký pohyb, V vytrvalostní, S posilování, P po sportu, B svačina před sportem (bez inzulínu); true = starý jednotný Sport */
const SPORT={L:['🚶','Lehký pohyb','spL'],V:['🚴','Vytrvalostní sport','spV'],S:['🏋️','Posilování','spS'],P:['🌙','Po sportu','spPo'],B:['🍌','Svačina před sportem']};
/* o kolik procent dávku snížit; u lehkého a vytrvalostního pod 5 mmol/l o 25 víc, nad 15 o 25 méně (ISPAD 2022) */
function sportProc(k,bg,S){if(k===true)return S.sportPct;let p=S[SPORT[k][2]]||0;
  if((k==='L'||k==='V')&&bg!==null&&p>0)p+=bg<5?25:bg>15?-25:0;return Math.max(0,Math.min(90,p))}
/* svačina před sportem: kolik gramů bez inzulínu podle glykémie (základ = S.snackG při 7 až 10) */
function svacinaPred(bg,S){const g=k=>Math.round(S.snackG*k/5)*5;
  if(bg===null)return{g:0,typ:'f',t:'Zadej glykémii. Podle ní poradím, kolik sníst.'};
  if(bg<3)return{g:0,typ:'e',t:'Vyřeš hypo a dnes už nesportuj. Po takhle nízké glykémii tělo hůř pozná další hypo.'};
  if(bg<4)return{g:0,typ:'e',t:'Nejdřív vyřeš hypo. Sportovat (hlavně ve vodě) můžeš, až bude glykémie nad 5.'};
  if(bg<5)return{g:g(.75),typ:'w',t:'Sněz '+g(.75)+' g bez inzulínu, počkej 20 minut a změř znovu. Začni až nad 5.'};
  if(bg<7)return{g:g(1.25),typ:'ok',t:'Sněz '+g(1.25)+' g bez inzulínu.'};
  if(bg<=10)return{g:g(1),typ:'ok',t:'Sněz '+g(1)+' g bez inzulínu.'};
  if(bg<=15)return{g:0,typ:'ok',t:'Svačina teď není potřeba. Rychlý cukr měj po ruce.'};
  return{g:0,typ:'w',t:'Svačina není potřeba. Změř ketony: od 1,5 nesportuj. Když jsou nízké, stačí poloviční korekce.'}}

/* ---------- tučné jídlo: tukoproteinové jednotky (TPJ) ----------
   1 TPJ = 100 kcal z tuku a bílkovin = inzulín jako na 10 g sacharidů. K jídlu se píchne jen na sacharidy.
   Polovina dávky na TPJ se nabídne po 3 h, druhá po dalších 2 h, vždy jen od glykémie S.tpjOd a ne při klesající šipce. */
const tpj=(tuk,bil)=>(tuk*9+bil*4)/100;
function tukDavka(z){const{bg,iob:I,S,blok:B,sipka,tpj:t}=z,V=B||S,o={stav:'ok',davka:0,proc:'',rozpis:[],omezeno:false},k=chkBg(bg);
  if(bg===null||bg===undefined){o.stav='prazdne';return o}
  if(k&&k[0]==='block'){o.stav='block';o.proc=k[1];return o}
  if(k&&!z.potvrzeno){o.stav='ask';o.proc=k[1];return o}
  if(bg<S.low){o.proc='Nízká glykémie: nejdřív řeš hypo. Žádný inzulín.';return o}
  if(sipka<0){o.proc='Glykémie klesá, teď nic nepíchej. Změř znovu za půl hodiny.';return o}
  if(bg<S.tpjOd){o.proc='Glykémie je pod '+fmt(S.tpjOd,1)+', teď nic nepíchej.';return o}
  const tgt=(B&&B.tg>0)?B.tg:S.target,pul=t*10/V.icr*S.tpjPct/100/2,kor=Math.max(0,(bg-tgt)/V.isf-I),raw=pul+kor,strop=Math.min(S.tpjMax,S.max);
  o.rozpis=[['Na tuk a bílkoviny (polovina)',pul],['Korekce po odečtení aktivního inzulínu',kor]];
  let d=Math.round(raw/S.step)*S.step;if(d>strop){d=Math.floor(strop/S.step+1e-9)*S.step;o.omezeno=true}
  o.davka=d;return o}
/* kontrola před spaním po sportu */
function predSpanim(z){const{bg,iob:I,S,blok:B}=z,V=B||S,tgt=(B&&B.tg>0)?B.tg:S.target;
  if(bg<S.low)return{g:0,kor:0,typ:'e',t:'Nízká glykémie: nejdřív řeš hypo.'};
  if(bg<7)return{g:20,kor:0,typ:'w',t:'Sněz asi 20 g pomalejších sacharidů bez inzulínu (třeba chleba) a k tomu bílkoviny (šunka, tvaroh).'};
  if(bg<10)return{g:20,kor:0,typ:'ok',t:'Sněz asi 20 g pomalejších sacharidů bez inzulínu, třeba krajíc chleba.'};
  const k=Math.floor(Math.max(0,(bg-tgt)/V.isf-I)/2/S.step+1e-9)*S.step;
  return{g:0,kor:k,typ:'ok',t:'Nic nejez.'+(k>0?' Když budeš korigovat, tak nejvýš '+fmt(k)+' j. (polovina běžné korekce).':' Korekce teď není potřeba.')}}

/* ---------- noci: porovnání po sportu a bez sportu ----------
   večer = poslední glykémie mezi 20:00 a 2:00 (ne u jídla), ráno = první mezi 4:30 a 11:00 */
function noci(zapisy,odDne,pocet){const h=36e5,out=[];
  for(let i=0;i<pocet;i++){const x=new Date(odDne);x.setDate(x.getDate()-i);const d0=x.getTime();x.setDate(x.getDate()+1);const d1=x.getTime();
    const G=zapisy.filter(e=>e.bg!=null).sort((a,b)=>a.t-b.t);
    const ve=G.filter(e=>e.t>=d0+20*h&&e.t<d1+2*h&&!(e.type==='bolus'&&e.carbs>0)),vec=ve.filter(e=>e.sn).pop()||ve.pop()||null;
    const ran=G.find(e=>e.t>=d1+4.5*h&&e.t<d1+11*h)||null,od=vec?vec.t:d0+22*h,po=ran?ran.t:d1+7*h;
    const sport=zapisy.some(e=>e.t>=d0+4.5*h&&e.t<d1+2*h&&((e.sp&&e.sp!=='S')||(e.type==='svac'&&!e.sn)));
    const hypo=zapisy.some(e=>e.t>=od&&e.t<=po&&e.type==='hypo')||(ran!==null&&ran.bg<3.9);
    const kor=zapisy.filter(e=>e.type==='bolus'&&e.t>od&&e.t<po).reduce((s,e)=>s+e.u,0),jidlo=zapisy.filter(e=>e.carbs>0&&e.type!=='hypo'&&e.t>=od&&e.t<po).reduce((s,e)=>s+e.carbs,0);
    const ba=zapisy.filter(e=>e.type==='basal'&&e.t<d1+4.5*h&&e.t>=d1-26*h).sort((a,b)=>b.t-a.t)[0]||null;
    if(vec||ran||hypo)out.push({den:d0,sport,vecer:vec?vec.bg:null,vecerT:vec?vec.t:null,rano:ran?ran.bg:null,zmena:vec&&ran?ran.bg-vec.bg:null,hypo,kor,jidlo,bazal:ba?ba.u:null})}
  const sk=a=>{const m=a.filter(n=>n.zmena!==null&&!(n.kor>0));return{n:a.length,mer:m.length,zmena:m.length?m.reduce((s,n)=>s+n.zmena,0)/m.length:null,hypo:a.filter(n=>n.hypo).length}};
  return{noci:out,sport:sk(out.filter(n=>n.sport)),bez:sk(out.filter(n=>!n.sport))}}

/* ---------- dávka ----------
   z = {bg, cb       glykémie a sacharidy; null = nevyplněno, NaN = neplatný zápis
        iob          aktivní bolus v jednotkách
        S, blok      nastavení a platný časový blok (nebo null)
        sipka        -3 až 3, jidlo4h = bolus k jídlu za poslední 4 h
        sport        false, true (jednotně) nebo druh L V S P B (nemoc je v S.sick)
        hypo, hypoG  „Jím a řeším hypo“ a kolik gramů jde na hypo (null = podle nastavení)
        potvrzeno    uživatel potvrdil neobvyklá čísla}
   výsledek.stav: 'block' = nemožné číslo, 'ask' = nejdřív potvrdit (max = výpočet je nad maximem),
                  'prazdne' = není co počítat, 'ok' = dávka je v poli davka */
function davka(z){
  const {bg:bg0,cb:cb0,iob:I,S,blok:B,sipka,sport}=z,V=B||S;
  const bg=Number.isNaN(bg0)?null:bg0,cb=(Number.isNaN(cb0)?null:cb0)||0,cbEmpty=cb0===null||Number.isNaN(cb0);
  const nizka=bg!==null&&bg<S.low,o={stav:'ok',proc:[],max:false,omezeno:false,davka:null,nizka,hypo:null,upravy:[],rozpis:[],upozorneni:[]};
  const gc=[chkBg(bg0),chkCb(cb0)].filter(Boolean),gb=gc.filter(x=>x[0]==='block');
  if(gb.length){o.stav='block';o.proc=gb.map(x=>x[1]);return o}
  if(gc.length&&!z.potvrzeno){o.stav='ask';return o}
  if(bg===null&&!cb){o.stav='prazdne';return o}
  const tgt=(B&&B.tg>0)?B.tg:S.target,meal4=z.jidlo4h,tu=(sipka&&bg!==null&&!meal4)?sipkaJednotky(sipka,V.isf,S):0;
  const hmOn=nizka&&cb>0&&!!z.hypo,hg=hmOn?Math.min(cb,z.hypoG!=null?z.hypoG:S.hypoG):0,mCarb=hmOn&&S.hypoMode!=='corr'?Math.max(0,cb-hg):cb;
  const carb=mCarb/V.icr,corr=bg!==null?(hmOn&&S.hypoMode==='carbs'?0:(bg-tgt)/V.isf):0;
  /* S.iobMode 'korekce': aktivní inzulín patří předchozímu jídlu, odečte se jen od korekce. Při klesající šipce, bez glykémie a při hypu se odečte celý. */
  const klesa=sipka<0,jenKor=S.iobMode==='korekce'&&bg!==null&&!nizka&&!klesa,K=corr+tu,odec=jenKor?(K>0?Math.min(K,I):0):I;
  const base=jenKor?carb+K-odec:carb+corr-I+(hmOn?Math.min(0,tu):tu),warn=o.upozorneni,mods=o.upravy;let raw=base;
  if(sport==='B'&&!nizka){o.svac=svacinaPred(bg,S); // rada se ukáže u tlačítka Sport

    if(I>=1)warn.push(['w','V těle ještě působí '+fmt(I,1)+' j. z jídla. Při sportu může glykémii srazit rychleji, měř častěji.']);
    if(klesa)warn.push(['w','Glykémie klesá: změř znovu těsně před sportem.']);
    const k=bg!==null&&bg>15?Math.round(Math.max(0,corr-I)/2/S.step)*S.step:0;o.davka=Math.min(k,S.max);
    if(k>0)o.rozpis.push(['Poloviční korekce před sportem',k]);return o}
  if(hmOn){o.hypo={g:hg,bg};mods.push('hypo + jídlo: '+fmt(hg,0)+' g bez inzulínu')}
  const spP=sport&&sport!=='B'?sportProc(sport,bg,S):0;let spU=0;
  if(raw>0&&sport===true){raw*=1-S.sportPct/100;mods.push('sport −'+fmt(S.sportPct,0)+' %')}
  else if(raw>0&&sport&&sport!=='B'){spU=raw*spP/100;if(sport==='P')spU=Math.min(raw,Math.max(spU,S.spPoMin));raw-=spU;mods.push(SPORT[sport][1].toLowerCase()+(spU>0?' −'+fmt(spU,1)+' j.':''))}
  if(sport&&sport!==true&&bg!==null&&bg>15&&sport!=='P')warn.push(['w','Změř ketony. Od 1,5 mmol/l nesportuj.']);
  if(raw>0&&S.sick&&!hmOn){raw*=1+S.sickPct/100;mods.push('nemoc +'+fmt(S.sickPct,0)+' %')}
  if(tu)mods.unshift('trend '+TR[sipka+3][1]+' '+(tu>0?'+':'')+fmt(tu)+' j.');
  if(klesa&&S.iobMode==='korekce'&&bg!==null&&!nizka&&I>=.05)warn.push(['w','Glykémie klesá: pro jistotu se od dávky odečetl všechen aktivní inzulín.']);
  else if(sipka&&bg!==null&&meal4)warn.push(['w','Šipka se nepoužije: do 4 hodin po bolusu k jídlu se podle trendu dávka neupravuje.']);
  if(sipka<=-2&&bg!==null&&bg>=S.low)warn.push(['w','Glykémie rychle klesá. Zvaž odložení bolusu a glykémii za chvíli zkontroluj.']);
  if(nizka&&!hmOn){raw=0;warn.push(['e','Nízká glykémie: nejdřív řeš hypo, bolus se nedoporučuje.'])}
  if(nizka&&sport==='B')warn.push(['e',svacinaPred(bg,S).t]);
  if(hmOn){warn.push(['e','Nízká glykémie: začni jídlem, prvních '+fmt(hg,0)+' g řeší hypo a inzulín se na ně nepočítá.']);warn.push(['w','Píchni až během jídla nebo po jídle (Fiasp lze až 20 min po začátku jídla). Za 15 min zkontroluj glykémii.'])}
  if(bg===null)warn.push(['w','Chybí glykémie, počítá se jen na sacharidy.']);
  raw=Math.max(0,raw);
  let rec=Math.round(raw/S.step)*S.step;
  if(rec>S.max){
    if(!z.potvrzeno)return Object.assign(o,{stav:'ask',max:true,hypo:null,upravy:[],upozorneni:[]});
    rec=S.max;o.omezeno=true}
  if(cbEmpty&&bg!==null&&!nizka)warn.push(['f','Sacharidy nejsou zadané, počítá se jen korekce.']);
  if(I>0&&carb+corr>0&&raw===0&&!nizka)warn.push(['w','Aktivní bolusový inzulin pokrývá potřebu.']);
  if(jenKor&&carb>0&&I-odec>=.5)warn.push(['f','V těle ještě působí '+fmt(I,1)+' j. z dřívějška. Od sacharidů se neodečítá, jen od korekce.']);
  o.davka=rec;
  /* rozpis: [popis, jednotky, třída, poslední řádek] */
  const R=o.rozpis;
  R.push([hmOn&&mCarb!==cb?'Na sacharidy ('+fmt(mCarb,0)+' z '+fmt(cb,0)+' g)':'Na sacharidy',carb],['Korekce',corr],jenKor?['Aktivní bolus '+fmt(I,1)+' j. (jen od korekce)',odec?-odec:0]:['Aktivní bolus (IOB)',-I]);
  if(tu)R.push(['Trend '+TR[sipka+3][1],tu,'mod']);
  if(sport===true&&base>0)R.push(['Sport −'+fmt(S.sportPct,0)+' %',-base*S.sportPct/100,'mod']);
  else if(spU>0)R.push([SPORT[sport][1]+(sport==='P'&&spU>base*spP/100+1e-9?' (nejméně '+fmt(S.spPoMin)+' j.)':' −'+fmt(spP,0)+' %'),-spU,'mod']);
  if(S.sick&&base>0)R.push(['Nemoc +'+fmt(S.sickPct,0)+' %',raw-(sport===true?base*(1-S.sportPct/100):base-spU),'mod']);
  R.push(['Před zaokrouhlením',raw,'',1]);
  return o}

return{fmt,H,BOL,BAS,DEF,LIM,strictNum,chkBg,chkCb,obvyklyBazal,kontrolaBazalu,SLIM,kontrolaNastaveni,bolusModel,bazalModel,aktivniBolus,inb,blokV,TR,esTable,sipkaJednotky,nedavneJidlo,davka,SPORT,sportProc,svacinaPred,tpj,tukDavka,predSpanim,noci};
})();
if(typeof module!=='undefined')module.exports=Vypocet;
