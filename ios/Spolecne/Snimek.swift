import Foundation

/// Podklad pro widget. Čísla spočítá sám kalkulátor, widget je jen ukazuje.
/// Průběh aktivního bolusu je předpočítaný dopředu po 5 minutách, proto widget nepotřebuje otevřenou aplikaci.
struct Snimek: Codable, Equatable {
    struct Davka: Codable, Equatable { var t: Double; var u: Double }
    /// Verze zápisu. Když ji widget nezná, raději neukáže nic.
    var v = 1
    /// Začátek průběhu a krok (milisekundy).
    var od: Double
    var krok: Double
    var iob: [Double]
    /// Jaká část doznívajících bolusů ještě působí (0 až 1), pro kolečko.
    var podily: [Double]
    /// Kdy dozní poslední bolus.
    var konec: Double?
    var bolus: Davka?
    var bazal: Davka?
    var bazalNazev = ""
    /// Barva „Můj motiv“ jako #rrggbb.
    var barva: String?

    static let klic = "widget.json"

    /// Aktivní bolus v daném čase. Mezi pětiminutovými body se dopočítá, po konci je nula.
    func aktivni(_ cas: Date) -> Double { hodnota(iob, cas) }
    func podil(_ cas: Date) -> Double { min(1, max(0, hodnota(podily, cas))) }

    private func hodnota(_ p: [Double], _ cas: Date) -> Double {
        let x = (cas.timeIntervalSince1970 * 1000 - od) / krok
        guard x >= 0 else { return p.first ?? 0 }
        guard x < Double(p.count - 1) else { return 0 }
        let i = Int(x)
        return p[i] + (p[i + 1] - p[i]) * (x - Double(i))
    }

    func pusobi(_ cas: Date) -> Bool { aktivni(cas) >= 0.05 }

    /// Kdy se má widget překreslit: každých 5 minut, dokud bolus působí, a o půlnoci (včera/dnes).
    func casy(od ted: Date) -> [Date] {
        var c = [ted]
        if let konec, pusobi(ted) {
            let k = Date(timeIntervalSince1970: konec / 1000)
            var t = ted.addingTimeInterval(300)
            while t < k, c.count < 120 { c.append(t); t += 300 }
            c.append(k.addingTimeInterval(1))
        }
        if let pul = Calendar.current.nextDate(after: ted, matching: DateComponents(hour: 0, minute: 0, second: 5), matchingPolicy: .nextTime) { c.append(pul) }
        return c.sorted()
    }

    // MARK: uložení ve společné složce aplikace a widgetu

    /// Skupina je v Info.plist, aby se dala změnit na jednom místě (Nastaveni.xcconfig).
    static var skupina: String? { Bundle.main.object(forInfoDictionaryKey: "SpolecnaSlozka") as? String }

    static var soubor: URL? {
        skupina.flatMap { FileManager.default.containerURL(forSecurityApplicationGroupIdentifier: $0) }?.appending(path: klic)
    }

    static func nacti(_ url: URL? = soubor) -> Snimek? {
        guard let url, let d = try? Data(contentsOf: url), let s = try? JSONDecoder().decode(Snimek.self, from: d), s.v == 1, s.krok > 0 else { return nil }
        return s
    }

    func uloz(_ url: URL? = soubor) throws {
        guard let url else { return }
        try JSONEncoder().encode(self).write(to: url, options: [.atomic, .completeFileProtectionUntilFirstUserAuthentication])
    }

    // MARK: texty

    static func cislo(_ x: Double, _ mist: Int = 1) -> String {
        let m = pow(10.0, Double(mist))
        let z = (x * m).rounded() / m
        return (z == z.rounded() ? String(Int(z)) : String(z)).replacingOccurrences(of: ".", with: ",")
    }

    /// „14:05“, „včera 21:00“ nebo „21. 12. 21:00“.
    static func kdy(_ ms: Double, _ ted: Date) -> String {
        let d = Date(timeIntervalSince1970: ms / 1000), k = Calendar.current
        let c = k.dateComponents([.day, .month, .hour, .minute], from: d)
        let hm = "\(c.hour!):" + String(format: "%02d", c.minute!)
        let dni = k.dateComponents([.day], from: k.startOfDay(for: d), to: k.startOfDay(for: ted)).day ?? 0
        return dni == 0 ? hm : dni == 1 ? "včera \(hm)" : dni == -1 ? "zítra \(hm)" : "\(c.day!). \(c.month!). \(hm)"
    }

    static let ukazka = Snimek(
        od: Date().timeIntervalSince1970 * 1000, krok: 300_000,
        iob: (0...48).map { 2.8 * (1 - Double($0) / 48) }, podily: (0...48).map { 0.7 * (1 - Double($0) / 48) },
        konec: (Date().timeIntervalSince1970 + 4 * 3600) * 1000,
        bolus: .init(t: (Date().timeIntervalSince1970 - 3600) * 1000, u: 4),
        bazal: .init(t: (Date().timeIntervalSince1970 - 14 * 3600) * 1000, u: 20), bazalNazev: "Toujeo")
}
