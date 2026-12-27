import SwiftUI
import WidgetKit

/// Vzhled widgetů. Je tu zvlášť, aby se dal zkoušet i bez plochy telefonu.
struct WidgetData {
    var snimek: Snimek?
    var cas: Date

    var iob: Double { snimek?.aktivni(cas) ?? 0 }
    var pusobi: Bool { snimek?.pusobi(cas) ?? false }
    var podil: Double { pusobi ? snimek?.podil(cas) ?? 0 : 0 }
    var cislo: String { snimek == nil ? "–" : Snimek.cislo(pusobi ? iob : 0) }
    var konec: String? { pusobi ? snimek?.konec.map { Snimek.kdy($0, cas) } : nil }
    var bolus: String? { snimek?.bolus.map { "\(Snimek.cislo($0.u, 2)) j. · \(Snimek.kdy($0.t, cas))" } }
    var bazal: String? { snimek?.bazal.map { "\(Snimek.cislo($0.u, 2)) j. · \(Snimek.kdy($0.t, cas))" } }
}

struct Barvy {
    var hlavni: Color, druha: Color

    init(_ hex: String?, tmavy: Bool) {
        let zaklad = Self.rgb(hex)
        if let (r, g, b) = zaklad {
            // Stejné míchání jako v aplikaci: ve tmě světlejší, druhá barva do modra.
            let f = tmavy ? 0.6 : 1.0, m = { (x: Double, na: Double, k: Double) in x * k + na * (1 - k) }
            hlavni = Color(red: m(r, 1, f), green: m(g, 1, f), blue: m(b, 1, f))
            druha = Color(red: m(r, 0.416, 0.55), green: m(g, 0.663, 0.55), blue: m(b, 0.91, 0.55))
        } else {
            hlavni = tmavy ? Color(red: 0.373, green: 0.827, blue: 0.741) : Color(red: 0.067, green: 0.502, blue: 0.435)
            druha = tmavy ? Color(red: 0.486, green: 0.769, blue: 0.941) : Color(red: 0.373, green: 0.722, blue: 0.91)
        }
    }

    static func rgb(_ hex: String?) -> (Double, Double, Double)? {
        guard let h = hex?.trimmingCharacters(in: CharacterSet(charactersIn: "#")), h.count == 6, let n = Int(h, radix: 16) else { return nil }
        return (Double(n >> 16) / 255, Double(n >> 8 & 255) / 255, Double(n & 255) / 255)
    }
}

private struct Krouzek: View {
    var d: WidgetData, b: Barvy, sirka: CGFloat = 9, pismo: CGFloat = 30
    var body: some View {
        ZStack {
            Circle().stroke(.primary.opacity(0.1), lineWidth: sirka)
            Circle().trim(from: 0, to: d.podil)
                .stroke(LinearGradient(colors: [b.hlavni, b.druha], startPoint: .bottomLeading, endPoint: .topTrailing), style: .init(lineWidth: sirka, lineCap: .round))
                .rotationEffect(.degrees(-90))
                .widgetAccentable()
            VStack(spacing: -2) {
                Text(d.cislo).font(.system(size: pismo, weight: .bold, design: .rounded)).foregroundStyle(b.hlavni).minimumScaleFactor(0.6).lineLimit(1)
                Text("jednotek").font(.system(size: 10)).foregroundStyle(.secondary)
            }
            .padding(.horizontal, sirka)
            .privacySensitive()
        }
        .padding(sirka / 2)
        .accessibilityElement(children: .ignore)
        .accessibilityLabel("Aktivní bolus \(d.cislo) jednotek")
    }
}

/// Malý čtverec na plochu.
struct MalyWidget: View {
    @Environment(\.colorScheme) private var schema
    var d: WidgetData
    var body: some View {
        let b = Barvy(d.snimek?.barva, tmavy: schema == .dark)
        VStack(spacing: 6) {
            Krouzek(d: d, b: b).frame(maxWidth: .infinity, maxHeight: .infinity)
            Group {
                if d.snimek == nil { Text("Otevři kalkulátor") }
                else if let k = d.konec { Text("dozní \(Text(k).bold().foregroundStyle(.primary))") }
                else { Text("nic nepůsobí") }
            }
            .font(.system(size: 13)).foregroundStyle(.secondary).lineLimit(1).minimumScaleFactor(0.8).privacySensitive()
        }
    }
}

/// Širší widget: kolečko, poslední bolus a bazál.
struct StredniWidget: View {
    @Environment(\.colorScheme) private var schema
    var d: WidgetData
    var body: some View {
        let b = Barvy(d.snimek?.barva, tmavy: schema == .dark)
        HStack(spacing: 16) {
            Krouzek(d: d, b: b, sirka: 10, pismo: 34).frame(maxWidth: 118, maxHeight: 118)
            VStack(alignment: .leading, spacing: 9) {
                radek("Aktivní bolus", d.snimek == nil ? "Otevři kalkulátor" : d.konec.map { "dozní \($0)" } ?? "nic nepůsobí")
                radek("Poslední bolus", d.bolus ?? "zatím nezapsán")
                if d.snimek?.bazalNazev.isEmpty == false { radek(d.snimek!.bazalNazev, d.bazal ?? "zatím nezapsán") }
            }
            .frame(maxWidth: .infinity, alignment: .leading)
        }
    }

    private func radek(_ nadpis: String, _ text: String) -> some View {
        VStack(alignment: .leading, spacing: 0) {
            Text(nadpis).font(.system(size: 11.5)).foregroundStyle(.secondary)
            Text(text).font(.system(size: 15, weight: .semibold)).lineLimit(1).minimumScaleFactor(0.7).privacySensitive()
        }
    }
}

/// Zamčená obrazovka: kolečko.
struct ZamekKruh: View {
    var d: WidgetData
    var body: some View {
        Gauge(value: d.podil) { Text("j.") } currentValueLabel: { Text(d.cislo).privacySensitive() }
            .gaugeStyle(.accessoryCircular)
            .accessibilityLabel("Aktivní bolus \(d.cislo) jednotek")
    }
}

/// Zamčená obrazovka: obdélník.
struct ZamekObdelnik: View {
    var d: WidgetData
    var body: some View {
        VStack(alignment: .leading, spacing: 0) {
            Text(d.snimek == nil ? "Kalkulátor" : "Bolus \(d.cislo) j.").font(.headline).widgetAccentable()
            Text(d.snimek == nil ? "Otevři aplikaci" : d.konec.map { "dozní \($0)" } ?? "nic nepůsobí")
            if let p = d.bolus { Text("Posl. \(p)").foregroundStyle(.secondary) }
        }
        .font(.system(size: 13)).lineLimit(1).minimumScaleFactor(0.8).privacySensitive()
        .frame(maxWidth: .infinity, alignment: .leading)
    }
}

/// Zamčená obrazovka: řádek nad hodinami.
struct ZamekRadek: View {
    var d: WidgetData
    var body: some View {
        Text(d.snimek == nil ? "Otevři kalkulátor" : d.konec.map { "Bolus \(d.cislo) j. do \($0)" } ?? "Bolus nepůsobí").privacySensitive()
    }
}
