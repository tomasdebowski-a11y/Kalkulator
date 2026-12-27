import QuickLook
import UIKit
import WebKit
import WidgetKit

final class KalkulatorVC: UIViewController {
    private let uloziste: Uloziste
    private let webData: WKWebsiteDataStore
    private(set) var web: WKWebView!
    private var nahled: URL?
    /// Pro testy: skript spuštěný před kalkulátorem.
    var skriptPredem: String?
    var poNacteni: (() -> Void)?
    /// Naposledy předaný podklad pro widget.
    private(set) var snimek: Snimek?

    init(uloziste: Uloziste? = nil, webData: WKWebsiteDataStore? = nil) {
        self.uloziste = uloziste ?? .spolecne
        self.webData = webData ?? .default()
        super.init(nibName: nil, bundle: nil)
    }

    required init?(coder: NSCoder) { fatalError("nepoužívá se") }

    override func viewDidLoad() {
        super.viewDidLoad()
        view.backgroundColor = UIColor(named: "Pozadi")

        let k = WKWebViewConfiguration()
        k.websiteDataStore = webData
        k.setURLSchemeHandler(Soubory(), forURLScheme: Soubory.schema)
        k.mediaTypesRequiringUserActionForPlayback = []
        k.allowsInlineMediaPlayback = true
        let prostrednik = Prostrednik(self)
        k.userContentController.add(prostrednik, name: "uloz")
        k.userContentController.addScriptMessageHandler(prostrednik, contentWorld: .page, name: "telefon")
        if let skriptPredem { k.userContentController.addUserScript(.init(source: skriptPredem, injectionTime: .atDocumentStart, forMainFrameOnly: true)) }
        k.userContentController.addUserScript(.init(source: most(), injectionTime: .atDocumentStart, forMainFrameOnly: true))

        web = WKWebView(frame: view.bounds, configuration: k)
        web.autoresizingMask = [.flexibleWidth, .flexibleHeight]
        web.isOpaque = false
        web.backgroundColor = .clear
        web.scrollView.contentInsetAdjustmentBehavior = .never
        web.scrollView.keyboardDismissMode = .interactive // tažením dolů se klávesnice zavře
        web.allowsLinkPreview = false
        web.navigationDelegate = self
        web.uiDelegate = self
        #if DEBUG
        web.isInspectable = true
        #endif
        view.addSubview(web)
        web.load(URLRequest(url: Soubory.uvod))
    }

    private func most() -> String {
        let zdroj = try! String(contentsOf: Bundle.main.url(forResource: "most", withExtension: "js")!, encoding: .utf8)
        let data = try! JSONEncoder().encode(uloziste.obsah)
        return zdroj.replacingOccurrences(of: "= __START__;", with: "= " + String(decoding: data, as: UTF8.self) + ";")
    }

    // MARK: zprávy ze stránky

    fileprivate func uloz(_ z: [String: Any]) {
        guard let verze = z["verze"] as? Int else { return }
        if let data = z["data"] as? [String: String] {
            uloziste.nahrad(.init(verze: verze, data: data))
        } else if let klic = z["klic"] as? String {
            uloziste.zmen(klic: klic, hodnota: z["hodnota"] as? String, verze: verze)
        }
    }

    fileprivate func pozadavek(_ z: [String: Any]) async throws -> Bool {
        switch z["co"] as? String {
        case "sdilej": return try await sdilej(z)
        case "pdf":
            ukaz(try zprava())
            return true
        case "nezhasinat":
            UIApplication.shared.isIdleTimerDisabled = z["ano"] as? Bool ?? false
            return true
        case "widget":
            let s = try JSONDecoder().decode(Snimek.self, from: Data((z["snimek"] as? String ?? "").utf8))
            snimek = s
            try s.uloz()
            WidgetCenter.shared.reloadAllTimelines()
            return true
        default: return false
        }
    }

    private func docasny(_ nazev: String) throws -> URL {
        let dir = FileManager.default.temporaryDirectory.appending(path: UUID().uuidString)
        try FileManager.default.createDirectory(at: dir, withIntermediateDirectories: true)
        return dir.appending(path: (nazev as NSString).lastPathComponent)
    }

    private func sdilej(_ z: [String: Any]) async throws -> Bool {
        var veci: [Any] = []
        for s in z["soubory"] as? [[String: String]] ?? [] {
            guard let n = s["nazev"], let d = Data(base64Encoded: s["b64"] ?? "") else { continue }
            let u = try docasny(n)
            try d.write(to: u, options: .completeFileProtection)
            veci.append(u)
        }
        if let t = z["text"] as? String, !t.isEmpty { veci.append(t) }
        if let u = (z["url"] as? String).flatMap(URL.init(string:)) { veci.append(u) }
        guard !veci.isEmpty else { return false }
        return await withCheckedContinuation { hotovo in
            let a = UIActivityViewController(activityItems: veci, applicationActivities: nil)
            a.completionWithItemsHandler = { _, ok, _, _ in hotovo.resume(returning: ok) }
            a.popoverPresentationController?.sourceView = view
            nahore.present(a, animated: true)
        }
    }

    /// Zpráva pro lékaře jako PDF na papír A4 (stránka ji připraví, telefon ji vytiskne do souboru).
    func zprava() throws -> URL {
        let r = PapirA4()
        r.addPrintFormatter(web.viewPrintFormatter(), startingAtPageAt: 0)
        let data = NSMutableData()
        UIGraphicsBeginPDFContextToData(data, r.paperRect, nil)
        r.prepare(forDrawingPages: NSRange(location: 0, length: r.numberOfPages))
        for i in 0..<r.numberOfPages {
            UIGraphicsBeginPDFPage()
            r.drawPage(at: i, in: UIGraphicsGetPDFContextBounds())
        }
        UIGraphicsEndPDFContext()
        let f = DateFormatter()
        f.locale = Locale(identifier: "en_US_POSIX")
        f.dateFormat = "yyyyMMdd"
        let u = try docasny("bolus-zprava-\(f.string(from: Date())).pdf")
        try data.write(to: u, options: .completeFileProtection)
        return u
    }

    private func ukaz(_ url: URL) {
        nahled = url
        let q = QLPreviewController()
        q.dataSource = self
        nahore.present(q, animated: true)
    }

    private var nahore: UIViewController {
        var v: UIViewController = self
        while let d = v.presentedViewController, !d.isBeingDismissed { v = d }
        return v
    }

    private func dialog(_ text: String, _ tlacitka: [UIAlertAction], pole: String? = nil) -> UIAlertController {
        let a = UIAlertController(title: nil, message: text, preferredStyle: .alert)
        if let pole { a.addTextField { $0.text = pole; $0.clearButtonMode = .always } }
        tlacitka.forEach(a.addAction)
        nahore.present(a, animated: true)
        return a
    }
}

/// Drží spojení se stránkou, aniž by v paměti držel celou obrazovku.
private final class Prostrednik: NSObject, WKScriptMessageHandler, WKScriptMessageHandlerWithReply {
    weak var vc: KalkulatorVC?
    init(_ vc: KalkulatorVC) { self.vc = vc }

    func userContentController(_ c: WKUserContentController, didReceive m: WKScriptMessage) {
        if let z = m.body as? [String: Any] { vc?.uloz(z) }
    }

    func userContentController(_ c: WKUserContentController, didReceive m: WKScriptMessage) async -> (Any?, String?) {
        guard let vc, let z = m.body as? [String: Any] else { return (false, nil) }
        do { return (try await vc.pozadavek(z), nil) } catch { return (nil, error.localizedDescription) }
    }
}

private final class PapirA4: UIPrintPageRenderer {
    override var paperRect: CGRect { CGRect(x: 0, y: 0, width: 595.2, height: 841.8) }
    override var printableRect: CGRect { paperRect.insetBy(dx: 40, dy: 40) }
}

extension KalkulatorVC: WKNavigationDelegate {
    func webView(_ w: WKWebView, decidePolicyFor a: WKNavigationAction) async -> WKNavigationActionPolicy {
        guard let url = a.request.url else { return .cancel }
        if url.scheme == Soubory.schema {
            guard url.pathExtension == "pdf" else { return .allow }
            if let f = Soubory.soubor(url) { ukaz(f) }
            return .cancel
        }
        if url.scheme == "about" { return .allow }
        // Odkazy ven (web, Zkratky) otevře telefon.
        await UIApplication.shared.open(url)
        return .cancel
    }

    func webView(_ w: WKWebView, didStartProvisionalNavigation n: WKNavigation!) {
        // Nově otevřená stránka si o nezhasínání displeje řekne znovu, když běží odpočet.
        UIApplication.shared.isIdleTimerDisabled = false
    }

    func webView(_ w: WKWebView, didFinish n: WKNavigation!) {
        poNacteni?()
        #if DEBUG
        // Jen pro snímky při zkoušení: skript zadaný při spuštění ze simulátoru.
        if let s = ProcessInfo.processInfo.environment["KALK_SKRIPT"] { w.evaluateJavaScript(s) }
        #endif
    }

    func webViewWebContentProcessDidTerminate(_ w: WKWebView) { w.reload() }
}

extension KalkulatorVC: WKUIDelegate {
    func webView(_ w: WKWebView, runJavaScriptAlertPanelWithMessage t: String, initiatedByFrame f: WKFrameInfo) async {
        await withCheckedContinuation { c in
            _ = dialog(t, [.init(title: "OK", style: .default) { _ in c.resume() }])
        }
    }

    func webView(_ w: WKWebView, runJavaScriptConfirmPanelWithMessage t: String, initiatedByFrame f: WKFrameInfo) async -> Bool {
        await withCheckedContinuation { c in
            _ = dialog(t, [
                .init(title: "Zrušit", style: .cancel) { _ in c.resume(returning: false) },
                .init(title: "OK", style: .default) { _ in c.resume(returning: true) },
            ])
        }
    }

    func webView(_ w: WKWebView, runJavaScriptTextInputPanelWithPrompt t: String, defaultText d: String?, initiatedByFrame f: WKFrameInfo) async -> String? {
        await withCheckedContinuation { c in
            var a: UIAlertController?
            a = dialog(t, [
                .init(title: "Zrušit", style: .cancel) { _ in c.resume(returning: nil); a = nil },
                .init(title: "OK", style: .default) { _ in c.resume(returning: a?.textFields?.first?.text); a = nil },
            ], pole: d ?? "")
        }
    }
}

extension KalkulatorVC: QLPreviewControllerDataSource {
    func numberOfPreviewItems(in c: QLPreviewController) -> Int { nahled == nil ? 0 : 1 }
    func previewController(_ c: QLPreviewController, previewItemAt i: Int) -> any QLPreviewItem { nahled! as NSURL }
}
