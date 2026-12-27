import UniformTypeIdentifiers
import WebKit

/// Podává stránce soubory uložené v aplikaci. Nic se nestahuje z internetu.
final class Soubory: NSObject, WKURLSchemeHandler {
    static let schema = "kalkulator"
    static let uvod = URL(string: "kalkulator://localhost/index.html")!

    /// Soubor v aplikaci k dané adrese. Pustí jen to, co ke kalkulátoru patří.
    static func soubor(_ url: URL) -> URL? {
        var cesta = url.path
        if cesta.isEmpty || cesta == "/" { cesta = "/index.html" }
        let casti = cesta.split(separator: "/").map(String.init)
        guard !casti.contains("..") else { return nil }
        let povolene = casti.count == 1
            ? ["index.html", "navod.html", "navod.pdf", "apple-touch-icon.png"].contains(casti[0])
            : casti.count == 2 && casti[0] == "navod"
        guard povolene else { return nil }
        let f = Bundle.main.bundleURL.appending(path: casti.joined(separator: "/"))
        return FileManager.default.fileExists(atPath: f.path) ? f : nil
    }

    func webView(_ webView: WKWebView, start task: any WKURLSchemeTask) {
        let url = task.request.url!
        guard let f = Self.soubor(url), let d = try? Data(contentsOf: f) else {
            task.didReceive(HTTPURLResponse(url: url, statusCode: 404, httpVersion: nil, headerFields: nil)!)
            task.didFinish()
            return
        }
        var typ = UTType(filenameExtension: f.pathExtension)?.preferredMIMEType ?? "application/octet-stream"
        if typ.hasPrefix("text/") { typ += "; charset=utf-8" }
        task.didReceive(HTTPURLResponse(url: url, statusCode: 200, httpVersion: "HTTP/1.1", headerFields: [
            "Content-Type": typ, "Content-Length": String(d.count), "Cache-Control": "no-store",
        ])!)
        task.didReceive(d)
        task.didFinish()
    }

    func webView(_ webView: WKWebView, stop task: any WKURLSchemeTask) {}
}
