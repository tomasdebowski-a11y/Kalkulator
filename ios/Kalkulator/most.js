// Spojení stránky s telefonem. Spouští se před kalkulátorem.
// __START__ nahradí aplikace daty uloženými v telefonu.
(() => {
  'use strict';
  const M = window.webkit.messageHandlers, start = __START__;
  const posli = z => M.uloz.postMessage(z), pozadej = z => M.telefon.postMessage(z);

  /* ---- uložení: každá změna jde hned i do souboru v telefonu ---- */
  const LS = window.localStorage, V = '_verze', P = Storage.prototype;
  const dej = P.setItem, vem = P.getItem, smaz = P.removeItem;
  let v = +vem.call(LS, V) || 0;
  if (start.verze > v) {            // telefon má novější data (stránce je systém smazal)
    LS.clear();
    for (const k in start.data) dej.call(LS, k, start.data[k]);
    v = start.verze; dej.call(LS, V, String(v));
  } else if (v > start.verze) {     // stránka má novější data (soubor se nestihl zapsat)
    const data = {};
    for (let i = 0; i < LS.length; i++) { const k = LS.key(i); if (k !== V) data[k] = vem.call(LS, k); }
    posli({ co: 'vse', verze: v, data });
  }
  const zmena = (k, h) => { v++; posli({ co: 'jedno', klic: k, hodnota: h, verze: v }); dej.call(LS, V, String(v)); if (k === 'bc_l' || k === 'bc_s') widget(); };
  P.setItem = function (k, h) {
    k = String(k); h = String(h);
    if (this !== LS) return dej.call(this, k, h);
    if (vem.call(LS, k) === h) return;
    dej.call(LS, k, h); zmena(k, h);
  };
  P.removeItem = function (k) {
    k = String(k);
    const byl = this === LS && vem.call(LS, k) !== null;
    smaz.call(this, k); if (byl) zmena(k, null);
  };

  /* ---- co dělá telefon místo Safari ---- */
  const def = (o, k, h) => Object.defineProperty(o, k, { value: h, configurable: true });
  const b64 = f => new Promise((ok, ne) => { const r = new FileReader(); r.onload = () => ok(r.result.split(',')[1] || ''); r.onerror = ne; r.readAsDataURL(f); });
  def(navigator, 'canShare', () => true);
  def(navigator, 'share', async d => {
    const soubory = [];
    for (const f of d.files || []) soubory.push({ nazev: f.name, b64: await b64(f) });
    if (!await pozadej({ co: 'sdilej', text: d.text || '', url: d.url || '', soubory })) throw new DOMException('Zrušeno', 'AbortError');
  });
  window.print = () => { pozadej({ co: 'pdf' }).catch(() => alert('Zprávu se nepodařilo připravit.')); };
  def(navigator, 'wakeLock', { request: async () => {
    await pozadej({ co: 'nezhasinat', ano: true });
    const z = new EventTarget(); z.released = false;
    z.release = async () => { if (z.released) return; z.released = true; await pozadej({ co: 'nezhasinat', ano: false }); z.dispatchEvent(new Event('release')); };
    return z;
  } });

  /* ---- podklad pro widget: průběh aktivního bolusu spočítaný tímhle kalkulátorem ---- */
  let wT = null;
  const snimek = () => {
    clearTimeout(wT);
    try {
      if (WATCH) return;            // při sledování někoho z rodiny jsou na obrazovce cizí data
      const ted = Date.now(), krok = 3e5, h = 36e5;
      const posl = t => L.filter(d => d.type === t && d.t <= ted).reduce((a, d) => !a || d.t > a.t ? d : a, null);
      const bol = L.filter(d => d.type === 'bolus' && d.t <= ted && ted - d.t < MB.td * h);
      const pusobi = bol.length && bolusIOB(ted) >= .05;
      const konec = pusobi ? Math.max(...bol.map(d => d.t + MB.td * h)) : null;
      const iob = [], podily = [];
      for (let t = ted; konec && t < konec + 2 * krok; t += krok) {
        const I = bolusIOB(t), c = bol.reduce((s, d) => s + (t - d.t < MB.td * h ? d.u : 0), 0);
        iob.push(+I.toFixed(4)); podily.push(c ? +(I / c).toFixed(4) : 0);
      }
      const b = posl('bolus'), z = S.basins === 'none' ? null : posl('basal'), zaznam = d => d && { t: d.t, u: d.u };
      pozadej({ co: 'widget', snimek: JSON.stringify({ v: 1, od: ted, krok, iob, podily, konec, bolus: zaznam(b), bazal: zaznam(z),
        bazalNazev: S.basins === 'none' ? '' : (BAS[S.basins] || {}).sn || '', barva: S.accent || null }) }).catch(() => {});
    } catch (e) { /* stránka s návodem kalkulátor nemá */ }
  };
  const widget = () => { clearTimeout(wT); wT = setTimeout(snimek, 250); };
  addEventListener('load', widget);
  document.addEventListener('visibilitychange', snimek);

  window.NATIV = {
    snimek,
    web: 'https://tomasdebowski-a11y.github.io/Kalkulator/',
    // Po obnovení ze zálohy se v aplikaci vypne odesílání. Jinak by aplikace a web
    // přepisovaly jedna druhé stejnou zálohu a stejné sdílení s rodinou.
    poObnove(S) {
      const bylo = ['share', 'bk', 'aw'].filter(k => S[k] && S[k].on);
      bylo.forEach(k => { S[k].on = false; });
      if (bylo.length) alert('Sdílení s rodinou, automatická záloha a Apple Watch jsou v téhle aplikaci vypnuté, aby nepřepisovaly data z webové verze.');
    },
  };
})();
