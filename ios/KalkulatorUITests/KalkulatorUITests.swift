import XCTest

/// Projde aplikaci tak, jak ji používá člověk: klepnutím a psaním na telefonu. Ukládá i snímky obrazovky.
@MainActor
final class KalkulatorUITests: XCTestCase {
    private let app = XCUIApplication()
    private var web: XCUIElement { app.webViews.firstMatch }

    override func setUp() async throws { continueAfterFailure = true }

    private func snimek(_ n: String) {
        guard let cil = ProcessInfo.processInfo.environment["VYSTUP"] else { return }
        let z = ProcessInfo.processInfo.environment["ZARIZENI"] ?? "x"
        try? XCUIScreen.main.screenshot().pngRepresentation.write(to: URL(filePath: cil).appending(path: "\(z)-\(n).png"))
    }

    /// Je vidět kalkulátor (nic ho nepřekrývá)?
    private var vidno: Bool { web.exists && web.isHittable }

    private func tlacitko(_ text: String) -> XCUIElement {
        web.buttons.matching(NSPredicate(format: "label CONTAINS %@", text)).firstMatch
    }

    private func spust(_ skript: String = "") {
        app.launchArguments = ["-AppleLanguages", "(cs)", "-AppleLocale", "cs_CZ"]
        app.launchEnvironment["KALK_SKRIPT"] = skript
        app.launch()
        XCTAssertTrue(web.waitForExistence(timeout: 60), "aplikace se otevřela")
        XCTAssertTrue(tlacitko("Zapsat bolus").waitForExistence(timeout: 90), "kalkulátor se načetl")
        sleep(2)
    }

    func testCelyDen() {
        spust()
        snimek("1-prvni-spusteni")

        // Ukázková data, pak už jen klepání.
        spust("""
        if(!localStorage.getItem('zk')){localStorage.setItem('zk','1');const h=36e5,n=Date.now();
        Object.assign(S,{icr:10,isf:2.5,target:6,low:4,step:.5,max:15,nov39:true,accent:'#2f6fd0'});
        L=[{id:'a',type:'bolus',t:n-h,u:4,carbs:40,bg:6},{id:'b',type:'bolus',t:n-5*h,u:8,carbs:70,bg:8.3},{id:'c',type:'basal',t:n-14*h,u:20}];
        for(let d=1;d<8;d++)L.push({id:'d'+d,type:'bolus',t:n-d*24*h,u:5,carbs:50,bg:6+d/3});
        save('bc_s',S);saveL();applyMine();applyTheme();refresh();document.querySelectorAll('.modal').forEach(m=>m.remove())}
        """)
        snimek("2-uvod")

        let pole = web.textFields
        XCTAssertGreaterThanOrEqual(pole.count, 2, "pole pro glykémii a sacharidy")
        pole.element(boundBy: 0).tap()
        app.typeText("7,1")
        snimek("3-klavesnice")
        pole.element(boundBy: 1).tap()
        app.typeText("40")
        snimek("4a-pred-zavrenim")
        zavriKlavesnici()
        snimek("4-davka")
        tlacitko("Zapsat bolus").tap()
        sleep(1)
        // Když se kalkulátor na něco zeptá, objeví se české tlačítko z telefonu.
        if app.alerts.firstMatch.exists { snimek("4b-dotaz"); app.alerts.firstMatch.buttons["OK"].tap() }
        sleep(1)
        snimek("5-zapsano")

        // Zápis přežije vypnutí aplikace.
        app.terminate()
        spust()
        tlacitko("Deník").tap()
        sleep(1)
        snimek("6-denik-po-vypnuti")
        XCTAssertTrue(web.staticTexts.matching(NSPredicate(format: "label CONTAINS '7,1'")).firstMatch.exists, "nový zápis je v deníku i po vypnutí")

        tlacitko("Statistiky").tap()
        sleep(1)
        snimek("7-statistiky")
        tlacitko("Export CSV").tap()
        sleep(12)
        snimek("8-sdileni")
        zavriSdileni()

        tlacitko("Zpráva do PDF").tap()
        _ = app.navigationBars.firstMatch.waitForExistence(timeout: 20)
        sleep(3)
        snimek("9-zprava-pdf")
        zavriNahled()

        tlacitko("Nastavení").tap()
        sleep(1)
        snimek("10-nastaveni")
        web.links["Otevřít"].firstMatch.tap()
        sleep(3)
        snimek("11-navod")
        web.links.matching(NSPredicate(format: "label CONTAINS 'PDF'")).firstMatch.tap()
        sleep(4)
        snimek("12-navod-pdf")
        zavriNahled()
        web.links.matching(NSPredicate(format: "label CONTAINS 'Zpět'")).firstMatch.tap()
        XCTAssertTrue(tlacitko("Zapsat bolus").waitForExistence(timeout: 30), "návrat z návodu")

        XCUIDevice.shared.appearance = .dark
        sleep(2)
        snimek("13-tmavy")
        spust("S.theme='malba';S.accent='';applyMine();applyTheme()")
        snimek("14-malba-tmava")
        XCUIDevice.shared.appearance = .light
        sleep(2)
        snimek("15-malba")
    }

    private func zavriKlavesnici() {
        let hotovo = app.buttons.matching(NSPredicate(format: "label IN {'Hotovo','Done','OK','selected','checkmark'} OR identifier IN {'Done','checkmark'}")).firstMatch
        if hotovo.exists { hotovo.tap() } else {
            print("TLACITKA", app.buttons.allElementsBoundByIndex.map { "\($0.identifier)|\($0.label)" })
            app.coordinate(withNormalizedOffset: .init(dx: 0.94, dy: 0.6)).tap()
        }
        sleep(2)
        XCTAssertFalse(app.keyboards.firstMatch.exists, "klávesnice se zavřela")
    }

    private func zavriSdileni() {
        let list = app.otherElements["ActivityListView"]
        XCTAssertTrue(list.waitForExistence(timeout: 10), "nabídka sdílení se otevřela")
        let z = app.buttons.matching(NSPredicate(format: "identifier CONTAINS 'close' OR label IN {'Zavřít','Close','Zrušit','Cancel'}")).firstMatch
        if z.exists { z.tap() } else { app.coordinate(withNormalizedOffset: .init(dx: 0.5, dy: 0.06)).tap() }
        for _ in 0..<10 where list.exists { sleep(1) }
        XCTAssertFalse(list.exists, "nabídka sdílení se zavřela")
        sleep(1)
    }

    private func zavriNahled() {
        XCTAssertFalse(vidno, "náhled PDF je otevřený")
        // Křížek vlevo nahoře.
        app.coordinate(withNormalizedOffset: .init(dx: 0.12, dy: 0.082)).tap()
        for _ in 0..<10 where !vidno { sleep(1) }
        if !vidno { print("TLACITKA", app.buttons.allElementsBoundByIndex.map { "\($0.identifier)|\($0.label)" }) }
        XCTAssertTrue(vidno, "náhled PDF jde zavřít")
        sleep(1)
    }
}
