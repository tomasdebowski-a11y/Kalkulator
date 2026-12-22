// Vloží vypocet.js do index.html. S parametrem --kontrola jen ověří, že je tam stejný text.
const fs=require('fs'),path=require('path'),K=path.join(__dirname,'..');
const Z='/* VYPOCET-ZACATEK (vkládá testy/vloz.js ze souboru vypocet.js, tady nic neupravuj) */\n',E='/* VYPOCET-KONEC */';
function slozeny(){const h=fs.readFileSync(path.join(K,'index.html'),'utf8'),v=fs.readFileSync(path.join(K,'vypocet.js'),'utf8');
  if(h.split(Z).length!==2||h.split(E).length!==2)throw new Error('V index.html chybí značky pro vložení výpočtu.');
  if(v.includes('</script'))throw new Error('vypocet.js nesmí obsahovat značku konce skriptu.');
  return{ted:h,nove:h.slice(0,h.indexOf(Z)+Z.length)+v+h.slice(h.indexOf(E))}}
module.exports={slozeny};
if(require.main===module){const {ted,nove}=slozeny();
  if(process.argv[2]==='--kontrola'){const ok=ted===nove;console.log(ok?'V pořádku: index.html obsahuje aktuální výpočet.':'CHYBA: spusť node testy/vloz.js');process.exitCode=ok?0:1}
  else{fs.writeFileSync(path.join(K,'index.html'),nove);console.log(ted===nove?'Beze změny.':'Výpočet vložen do index.html.')}}
