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
const DEF={icr:10,isf:2.5,target:6,dia:5,step:0.5,max:15,low:4,high:10,basInt:24,pre:8,hypoG:15,sportPct:25,sickPct:10,tr1:1.5,tr2:2.5,tr3:3.5,trAuto:true};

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
  low:['Hranice hypo',3,3.5,4.5,5.5],high:['Horní hranice rozmezí',7,8,14,20],basInt:['Interval bazálu (h)',6,12,36,48],pre:['Předstih (min)',1,1,30,60],hypoG:['Gramy na hypo',3,8,25,40],sportPct:['Sport (%)',1,5,75,90],sickPct:['Nemoc (%)',1,5,30,50],tr1:['Šipka ↗ / ↘',.1,.1,4,6],tr2:['Šipka ↑ / ↓',.1,.1,4,6],tr3:['Šipka ⇈ / ⇊',.1,.1,5,6]};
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

/* ---------- dávka ----------
   z = {bg, cb       glykémie a sacharidy; null = nevyplněno, NaN = neplatný zápis
        iob          aktivní bolus v jednotkách
        S, blok      nastavení a platný časový blok (nebo null)
        sipka        -3 až 3, jidlo4h = bolus k jídlu za poslední 4 h
        sport        true / false (nemoc je v S.sick)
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
  const base=carb+corr-I+(hmOn?Math.min(0,tu):tu),warn=o.upozorneni,mods=o.upravy;let raw=base;
  if(hmOn){o.hypo={g:hg,bg};mods.push('hypo + jídlo: '+fmt(hg,0)+' g bez inzulínu')}
  if(raw>0&&sport){raw*=1-S.sportPct/100;mods.push('sport −'+fmt(S.sportPct,0)+' %')}
  if(raw>0&&S.sick&&!hmOn){raw*=1+S.sickPct/100;mods.push('nemoc +'+fmt(S.sickPct,0)+' %')}
  if(tu)mods.unshift('trend '+TR[sipka+3][1]+' '+(tu>0?'+':'')+fmt(tu)+' j.');
  if(sipka&&bg!==null&&meal4)warn.push(['w','Šipka se nepoužije: do 4 hodin po bolusu k jídlu se podle trendu dávka neupravuje.']);
  if(sipka<=-2&&bg!==null&&bg>=S.low)warn.push(['w','Glykémie rychle klesá. Zvaž odložení bolusu a glykémii za chvíli zkontroluj.']);
  if(nizka&&!hmOn){raw=0;warn.push(['e','Nízká glykémie: nejdřív řeš hypo, bolus se nedoporučuje.'])}
  if(hmOn){warn.push(['e','Nízká glykémie: začni jídlem, prvních '+fmt(hg,0)+' g řeší hypo a inzulín se na ně nepočítá.']);warn.push(['w','Píchni až během jídla nebo po jídle (Fiasp lze až 20 min po začátku jídla). Za 15 min zkontroluj glykémii.'])}
  if(bg===null)warn.push(['w','Chybí glykémie, počítá se jen na sacharidy.']);
  raw=Math.max(0,raw);
  let rec=Math.round(raw/S.step)*S.step;
  if(rec>S.max){
    if(!z.potvrzeno)return Object.assign(o,{stav:'ask',max:true,hypo:null,upravy:[],upozorneni:[]});
    rec=S.max;o.omezeno=true}
  if(cbEmpty&&bg!==null&&!nizka)warn.push(['f','Sacharidy nejsou zadané, počítá se jen korekce.']);
  if(I>0&&carb+corr>0&&raw===0&&!nizka)warn.push(['w','Aktivní bolusový inzulin pokrývá potřebu.']);
  o.davka=rec;
  /* rozpis: [popis, jednotky, třída, poslední řádek] */
  const R=o.rozpis;
  R.push([hmOn&&mCarb!==cb?'Na sacharidy ('+fmt(mCarb,0)+' z '+fmt(cb,0)+' g)':'Na sacharidy',carb],['Korekce',corr],['Aktivní bolus (IOB)',-I]);
  if(tu)R.push(['Trend '+TR[sipka+3][1],tu,'mod']);
  if(sport&&base>0)R.push(['Sport −'+fmt(S.sportPct,0)+' %',-base*S.sportPct/100,'mod']);
  if(S.sick&&base>0)R.push(['Nemoc +'+fmt(S.sickPct,0)+' %',raw-(sport?base*(1-S.sportPct/100):base),'mod']);
  R.push(['Před zaokrouhlením',raw,'',1]);
  return o}

return{fmt,H,BOL,BAS,DEF,LIM,strictNum,chkBg,chkCb,obvyklyBazal,kontrolaBazalu,SLIM,kontrolaNastaveni,bolusModel,bazalModel,aktivniBolus,inb,blokV,TR,esTable,sipkaJednotky,nedavneJidlo,davka};
})();
if(typeof module!=='undefined')module.exports=Vypocet;
