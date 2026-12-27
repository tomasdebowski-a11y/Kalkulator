import Foundation

/// Trvalé uložení deníku a nastavení do souboru v telefonu.
/// Stránka má data i u sebe. Tady je druhá, spolehlivá kopie, kterou systém sám nemaže.
@MainActor
final class Uloziste {
    struct Obsah: Codable, Equatable {
        /// Roste s každou změnou. Podle něj se pozná, která kopie je novější.
        var verze = 0
        var data: [String: String] = [:]
    }

    static let spolecne = Uloziste(slozka: URL.applicationSupportDirectory.appending(path: "Data"))

    let slozka: URL
    private(set) var obsah = Obsah()
    /// Vyplní se, když se zápis nepovede (například plný telefon).
    private(set) var chyba: String?

    private var hlavni: URL { slozka.appending(path: "kalkulator.json") }

    init(slozka: URL) {
        self.slozka = slozka
        try? FileManager.default.createDirectory(at: slozka, withIntermediateDirectories: true)
        // Hlavní soubor, a když je poškozený, nejnovější denní kopie.
        for url in [hlavni] + denniKopie() {
            if let d = try? Data(contentsOf: url), let o = try? JSONDecoder().decode(Obsah.self, from: d) {
                obsah = o
                break
            }
        }
    }

    func zmen(klic: String, hodnota: String?, verze: Int) {
        obsah.data[klic] = hodnota
        obsah.verze = max(obsah.verze, verze)
        zapis()
    }

    func nahrad(_ novy: Obsah) {
        obsah = novy
        zapis()
    }

    /// Denní kopie, nejnovější první.
    func denniKopie() -> [URL] {
        let vse = (try? FileManager.default.contentsOfDirectory(at: slozka, includingPropertiesForKeys: nil)) ?? []
        return vse.filter { $0.lastPathComponent.hasPrefix("kopie-") }
            .sorted { $0.lastPathComponent > $1.lastPathComponent }
    }

    private func zapis() {
        do {
            try denniKopieKdyzChybi()
            // Celý soubor najednou, aby po pádu nezůstal napůl zapsaný. Zašifrovaný do prvního odemčení telefonu.
            try JSONEncoder().encode(obsah).write(to: hlavni, options: [.atomic, .completeFileProtectionUntilFirstUserAuthentication])
            chyba = nil
        } catch {
            chyba = error.localizedDescription
        }
    }

    /// Před první změnou dne si schová předchozí stav. Drží posledních 7 kopií.
    private func denniKopieKdyzChybi() throws {
        let f = DateFormatter()
        f.locale = Locale(identifier: "en_US_POSIX")
        f.dateFormat = "yyyy-MM-dd"
        let dnes = slozka.appending(path: "kopie-\(f.string(from: Date())).json")
        let fm = FileManager.default
        guard fm.fileExists(atPath: hlavni.path), !fm.fileExists(atPath: dnes.path) else { return }
        // Poškozený soubor se nekopíruje, aby nepřepsal dobré kopie.
        guard let d = try? Data(contentsOf: hlavni), (try? JSONDecoder().decode(Obsah.self, from: d)) != nil else { return }
        try fm.copyItem(at: hlavni, to: dnes)
        for stara in denniKopie().dropFirst(7) { try? fm.removeItem(at: stara) }
    }
}
