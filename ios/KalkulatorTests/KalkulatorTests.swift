import PDFKit
import SwiftUI
import WebKit
import XCTest
@testable import Kalkulator

/// Zkouší kalkulátor přímo v prostředí iPhonu (WebKit), ne v prohlížeči na počítači.
@MainActor
final class KalkulatorTests: XCTestCase {
    private var slozka: URL!
    private var okno: UIWindow!

    override func setUp() async throws {
        slozka = FileManager.default.temporaryDirectory.appending(path: UUID().uuidString)
    }

    override func tearDown() async throws {
        okno?.isHidden = true
        okno = nil
        try? FileManager.default.removeItem(at: slozka)
    }

    private func spust(_ u: Uloziste? = nil, data: WKWebsiteDataStore? = nil, predem: String? = nil) async -> KalkulatorVC {
        let vc = KalkulatorVC(uloziste: u ?? Uloziste(slozka: slozka), webData: data ?? .nonPersistent())
        vc.skriptPredem = predem
        let scena = UIApplication.shared.connectedScenes.first as! UIWindowScene
        okno = UIWindow(windowScene: scena)
        okno.frame = scena.screen.bounds
        await withCheckedContinuation { c in
            var hotovo = false
            vc.poNacteni = { if !hotovo { hotovo = true; c.resume() } }
            okno.rootViewController = vc
            okno.isHidden = false
        }
        return vc
    }

    private func js(_ vc: KalkulatorVC, _ s: String, _ a: [String: Any] = [:]) async throws -> Any? {
        try await vc.web.callAsyncJavaScript(s, arguments: a, contentWorld: .page)
    }

    private func pockej(_ co: String, _ podminka: () -> Bool) async {
        for _ in 0..<100 where !podminka() { try? await Task.sleep(for: .milliseconds(50)) }
        XCTAssertTrue(podminka(), co)
    }

    /// 1552 vzorových zadání musí dát stejnou dávku, rozpis i upozornění jako webová verze.
    func testDavkyStejneJakoNaWebu() async throws {
        // Pevný čas jako při uložení vzoru: 15. 1. 2026 12:00 v Praze.
        let cas = "{const D=Date,T=Date.UTC(2026,0,15,11);window.Date=class extends D{constructor(...a){a.length?super(...a):super(T)}static now(){return T}}}"
        let vc = await spust(predem: cas)
        let url = try XCTUnwrap(Bundle(for: Self.self).url(forResource: "vzor-davky", withExtension: "json"))
        let vzor = try String(contentsOf: url, encoding: .utf8)
        let v = try await js(vc, """
        const V=JSON.parse(vzor),zaklad=Object.assign({},S),ruzne=[];let davek=0;
        for(const {z,o} of V){
          Object.keys(S).forEach(k=>delete S[k]);Object.assign(S,zaklad,{blocks:[],useBlocks:false,iobMode:'vse',sportDruh:false,tpj:false,nov39:false},JSON.parse(JSON.stringify(z.s)));rebuild();
          L=z.l.map((d,i)=>({id:'x'+i,type:'bolus',t:Date.now()-d.m*6e4,u:d.u,carbs:d.c}));
          $('bg').value=String(z.bg).replace('.',',');$('cb').value=String(z.cb).replace('.',',');
          adj=null;sport=z.sport;trend=z.sip;hypoM=z.hypo;hmG=z.hg;typeT=0;GOK=z.ano?gKey():null;calc();
          const n={stav:GUARD?GUARD.s+(GUARD.max?'-max':''):lastRec==null?'prazdne':'ok',d:lastRec,iob:bolusIOB(Date.now()),
            r:[...document.querySelectorAll('#bk>div')].map(e=>e.textContent),u:[...document.querySelectorAll('#msg>div.e,#msg>div.w,#msg>div.f')].map(e=>e.textContent)};
          if(n.d!=null)davek++;
          const stejne=n.stav===o.stav&&n.d===o.d&&Math.abs(n.iob-o.iob)<1e-9&&JSON.stringify([n.r,n.u])===JSON.stringify([o.r,o.u]);
          if(!stejne)ruzne.push(JSON.stringify({z,o,n}));
        }
        return {pocet:V.length,davek,ruzne:ruzne.length,priklad:ruzne[0]||''}
        """, ["vzor": vzor]) as? [String: Any]
        let r = try XCTUnwrap(v)
        print("DAVKY", r["pocet"]!, "s dávkou", r["davek"]!, "rozdílů", r["ruzne"]!)
        XCTAssertEqual(r["pocet"] as? Int, 1552)
        XCTAssertGreaterThan(r["davek"] as? Int ?? 0, 300)
        XCTAssertEqual(r["ruzne"] as? Int, 0, r["priklad"] as? String ?? "")
    }

    /// Když systém smaže data stránky, deník se vrátí ze souboru v telefonu.
    func testDataPrezijiSmazaniStranky() async throws {
        let u = Uloziste(slozka: slozka)
        let vc = await spust(u)
        _ = try await js(vc, "L=[{id:'a',type:'bolus',t:Date.now()-6e5,u:4.5,carbs:45,bg:6,note:'oběd \\u2028 \"</script>'}];S.icr=8.5;save('bc_s',S);saveL()")
        await pockej("uloženo") { u.obsah.data["bc_l"]?.contains("4.5") == true && u.obsah.data["bc_s"]?.contains("8.5") == true }
        // nové spuštění, prázdná stránka, jen soubor
        let vc2 = await spust(Uloziste(slozka: slozka))
        let r = try await js(vc2, "return [L.length,L[0].u,S.icr,L[0].note].join('|')") as? String
        XCTAssertEqual(r, "1|4.5|8.5|oběd \u{2028} \"</script>")
        // smazání klíče se uloží také
        let u3 = Uloziste(slozka: slozka)
        let vc3 = await spust(u3)
        _ = try await js(vc3, "localStorage.setItem('x','1');localStorage.removeItem('x')")
        await pockej("smazáno") { u3.obsah.data["x"] == nil && u3.obsah.verze > u.obsah.verze + 1 }
    }

    /// Opačně: když se nestihl zapsat soubor, vyhraje novější stránka.
    func testNovejsiStrankaVyhraje() async throws {
        let data = WKWebsiteDataStore.nonPersistent()
        let u = Uloziste(slozka: slozka)
        let vc = await spust(u, data: data)
        _ = try await js(vc, "S.icr=7;save('bc_s',S)")
        await pockej("uloženo") { u.obsah.data["bc_s"]?.contains("\"icr\":7") == true }
        // obnovení stránky: vložená data jsou ze startu, tedy starší
        await withCheckedContinuation { c in
            var h = false
            vc.poNacteni = { if !h { h = true; c.resume() } }
            vc.web.reload()
        }
        let icr = try await js(vc, "return S.icr") as? Int
        XCTAssertEqual(icr, 7)
        // prázdný soubor (jako by se nezapsal) a stránka s daty
        let prazdne = Uloziste(slozka: slozka.appending(path: "jine"))
        _ = await spust(prazdne, data: data)
        await pockej("doplněno ze stránky") { prazdne.obsah.data["bc_s"]?.contains("\"icr\":7") == true }
    }

    /// Poškozený hlavní soubor: použije se denní kopie.
    func testPoskozenySoubor() throws {
        let u = Uloziste(slozka: slozka)
        u.zmen(klic: "bc_l", hodnota: "první", verze: 1)
        u.zmen(klic: "bc_l", hodnota: "druhá", verze: 2)
        XCTAssertNil(u.chyba)
        XCTAssertEqual(u.denniKopie().count, 1)
        try Data("{rozbité".utf8).write(to: slozka.appending(path: "kalkulator.json"))
        XCTAssertEqual(Uloziste(slozka: slozka).obsah.data["bc_l"], "první")
    }

    /// Šifrování pro sdílení a zálohu, sdílení, schránka a odkaz pro rodinu.
    func testFunkceTelefonu() async throws {
        let vc = await spust()
        let r = try await js(vc, """
        const k=rnd(32),e=await encObj({a:'ěšč'},k),d=await decObj(e,k);
        shEnsure();
        return [isSecureContext,d.a,typeof navigator.share,!!(navigator.clipboard&&navigator.clipboard.writeText),shareLink().split('#')[0]].join('|')
        """) as? String
        XCTAssertEqual(r, "true|ěšč|function|true|https://tomasdebowski-a11y.github.io/Kalkulator/")
        let s = try await js(vc, "const o={share:{on:true},bk:{on:false},aw:{on:false}};const a=window.alert;window.alert=()=>{};NATIV.poObnove(o);window.alert=a;return o.share.on") as? Bool
        XCTAssertEqual(s, false)
    }

    /// Spojení s databází pro sdílení funguje i z aplikace. Jen čte neexistující záznam.
    func testSpojeniSDatabazi() async throws {
        let vc = await spust()
        let r = try await js(vc, "try{const r=await fetch(DEFAULT_DB+'/watch/zkouska-neexistuje.json',{cache:'no-store'});return 'odpoved '+r.status}catch(e){return 'chyba '+e.message}") as? String
        print("DATABAZE", r ?? "-")
        XCTAssertTrue(r?.hasPrefix("odpoved") == true, r ?? "")
    }

    func testZpravaPDF() async throws {
        let vc = await spust()
        _ = try await js(vc, """
        L=[];for(let d=1;d<=10;d++)for(const [h,u,c,g] of [[7,4.5,45,6.1],[12,8,70,8.3],[18,6,60,6.6]])L.push({id:d+'-'+h,type:'bolus',t:Date.now()-d*864e5-(18-h)*36e5,u,carbs:c,bg:g});
        L.sort((a,b)=>b.t-a.t);buildReport()
        """)
        let u = try vc.zprava()
        let pdf = try XCTUnwrap(PDFDocument(url: u))
        print("PDF stran", pdf.pageCount)
        XCTAssertGreaterThan(pdf.pageCount, 0)
        XCTAssertTrue(pdf.string?.contains("Záznamy deníku") == true, "text zprávy")
        XCTAssertFalse(pdf.string?.contains("Zapsat bolus") == true, "ve zprávě nemá být obrazovka")
        if let cil = ProcessInfo.processInfo.environment["VYSTUP"] { try? FileManager.default.copyItem(at: u, to: URL(filePath: cil).appending(path: "zprava.pdf")) }
    }

    /// Widget musí ukazovat stejné číslo jako aplikace, teď i později.
    func testWidgetJakoAplikace() async throws {
        let vc = await spust()
        _ = try await js(vc, "S.basins='toujeo';L=[{id:'a',type:'bolus',t:Date.now()-36e5,u:4.5,carbs:45,bg:6},{id:'b',type:'bolus',t:Date.now()-4*36e5,u:6,carbs:60},{id:'c',type:'basal',t:Date.now()-14*36e5,u:20}];save('bc_s',S);saveL();")
        await pockej("podklad pro widget") { vc.snimek?.bazal?.u == 20 }
        let s = try XCTUnwrap(vc.snimek)
        for min in stride(from: 0.0, through: 300, by: 7) {
            let web = try await js(vc, "return bolusIOB(t)", ["t": s.od + min * 60_000]) as? Double ?? -1
            XCTAssertEqual(s.aktivni(Date(timeIntervalSince1970: s.od / 1000 + min * 60 + 20)), web, accuracy: 0.0001, "za \(min) min")
        }
        XCTAssertEqual(try XCTUnwrap(s.konec), s.od + 4 * 3_600_000, accuracy: 5000)
        // zápis a čtení souboru, který si widget bere
        let f = slozka.appending(path: "w.json")
        try FileManager.default.createDirectory(at: slozka, withIntermediateDirectories: true)
        try s.uloz(f)
        XCTAssertEqual(Snimek.nacti(f), s)
        XCTAssertNotNil(Snimek.soubor, "společná složka s widgetem")
    }

    func testWidgetCasyATexty() throws {
        let k = Calendar.current
        let ted = k.date(from: DateComponents(year: 2026, month: 12, day: 27, hour: 14, minute: 3))!
        let ms = { (h: Double) in (ted.timeIntervalSince1970 + h * 3600) * 1000 }
        XCTAssertEqual(Snimek.kdy(ms(-1), ted), "13:03")
        XCTAssertEqual(Snimek.kdy(ms(-15), ted), "včera 23:03")
        XCTAssertEqual(Snimek.kdy(ms(-39), ted), "25. 12. 23:03")
        XCTAssertEqual(Snimek.kdy(ms(10), ted), "zítra 0:03")
        XCTAssertEqual(Snimek.cislo(2.84), "2,8")
        XCTAssertEqual(Snimek.cislo(3.0), "3")
        XCTAssertEqual(Snimek.cislo(0.04), "0")
        XCTAssertEqual(Snimek.cislo(4.5, 2), "4,5")
        var s = Snimek.ukazka
        s.od = ms(0); s.konec = ms(4)
        let casy = s.casy(od: ted)
        XCTAssertEqual(casy.first, ted)
        XCTAssertTrue(casy.count > 48 && casy.count < 60, "\(casy.count)")
        XCTAssertEqual(s.aktivni(ted.addingTimeInterval(5 * 3600)), 0)
        XCTAssertFalse(s.pusobi(ted.addingTimeInterval(5 * 3600)))
        // starý nebo cizí zápis widget neukáže
        let f = slozka.appending(path: "x.json")
        try FileManager.default.createDirectory(at: slozka, withIntermediateDirectories: true)
        s.v = 2
        try s.uloz(f)
        XCTAssertNil(Snimek.nacti(f))
    }

    /// Obrázky widgetů ke kontrole vzhledu.
    func testWidgetObrazky() throws {
        guard let cil = ProcessInfo.processInfo.environment["VYSTUP"] else { return }
        let ted = Date(), od = ted.timeIntervalSince1970 * 1000, h = 3_600_000.0
        var s = Snimek(od: od, krok: 300_000, iob: (0...48).map { 2.8 * (1 - Double($0) / 48) }, podily: (0...48).map { 0.7 * (1 - Double($0) / 48) },
                       konec: od + 4 * h, bolus: .init(t: od - h, u: 4.5), bazal: .init(t: od - 20 * h, u: 20), bazalNazev: "Toujeo")
        var nic = s
        nic.iob = []; nic.podily = []; nic.konec = nil
        func karta(_ v: some View, _ sirka: CGFloat, _ vyska: CGFloat) -> some View {
            v.padding(16).frame(width: sirka, height: vyska).background(.background, in: .rect(cornerRadius: 24))
        }
        func uloz(_ n: String, _ v: some View, _ schema: ColorScheme) throws {
            let r = ImageRenderer(content: v.environment(\.colorScheme, schema).environment(\.locale, Locale(identifier: "cs")))
            r.scale = 2
            try XCTUnwrap(r.uiImage?.pngData()).write(to: URL(filePath: cil).appending(path: n))
        }
        for (n, schema) in [("widget-svetly.png", ColorScheme.light), ("widget-tmavy.png", .dark)] {
            var modra = s
            modra.barva = "#2f6fd0"
            s.barva = nil
            // iPhone 13 Pro 158/338, iPhone 12 mini 155/329
            try uloz(n, VStack(spacing: 14) {
                HStack(spacing: 14) {
                    karta(MalyWidget(d: .init(snimek: s, cas: ted)), 158, 158)
                    karta(MalyWidget(d: .init(snimek: nic, cas: ted)), 158, 158)
                    karta(MalyWidget(d: .init(snimek: nil, cas: ted)), 158, 158)
                }
                HStack(spacing: 14) {
                    karta(StredniWidget(d: .init(snimek: modra, cas: ted)), 338, 158)
                    karta(StredniWidget(d: .init(snimek: nic, cas: ted)), 329, 155)
                }
                HStack(spacing: 14) {
                    ZamekKruh(d: .init(snimek: s, cas: ted)).frame(width: 72, height: 72)
                    ZamekObdelnik(d: .init(snimek: s, cas: ted)).frame(width: 160, height: 72)
                    ZamekRadek(d: .init(snimek: s, cas: ted))
                }.foregroundStyle(.white).padding().background(.black)
            }.padding(20).background(schema == .dark ? Color(white: 0.25) : Color(white: 0.8)), schema)
        }
    }

    func testJenVlastniSoubory() {
        XCTAssertNotNil(Soubory.soubor(URL(string: "kalkulator://localhost/")!))
        XCTAssertNotNil(Soubory.soubor(URL(string: "kalkulator://localhost/navod.pdf")!))
        XCTAssertNotNil(Soubory.soubor(URL(string: "kalkulator://localhost/navod/01-start.jpg")!))
        XCTAssertNil(Soubory.soubor(URL(string: "kalkulator://localhost/Info.plist")!))
        XCTAssertNil(Soubory.soubor(URL(string: "kalkulator://localhost/navod/../Info.plist")!))
        XCTAssertNil(Soubory.soubor(URL(string: "kalkulator://localhost/navod/%2e%2e/Info.plist")!))
    }
}
