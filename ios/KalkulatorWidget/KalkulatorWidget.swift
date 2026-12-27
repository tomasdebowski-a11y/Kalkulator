import SwiftUI
import WidgetKit

@main
struct KalkulatorWidgety: WidgetBundle {
    var body: some Widget { AktivniBolusWidget() }
}

struct Zaznam: TimelineEntry {
    let date: Date
    let snimek: Snimek?
}

struct Zdroj: TimelineProvider {
    func placeholder(in c: Context) -> Zaznam { .init(date: .now, snimek: .ukazka) }

    func getSnapshot(in c: Context, completion: @escaping (Zaznam) -> Void) {
        completion(.init(date: .now, snimek: c.isPreview ? Snimek.nacti() ?? .ukazka : Snimek.nacti()))
    }

    func getTimeline(in c: Context, completion: @escaping (Timeline<Zaznam>) -> Void) {
        let ted = Date.now, s = Snimek.nacti()
        // Po každém zápisu si aplikace řekne o překreslení sama, tohle pokrývá čas mezi tím.
        let casy = s?.casy(od: ted) ?? [ted]
        completion(Timeline(entries: casy.map { .init(date: $0, snimek: s) }, policy: s == nil ? .never : .atEnd))
    }
}

struct AktivniBolusWidget: Widget {
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: "AktivniBolus", provider: Zdroj()) { z in
            PodleVelikosti(d: .init(snimek: z.snimek, cas: z.date)).containerBackground(.background, for: .widget)
        }
        .configurationDisplayName("Aktivní bolus")
        .description("Kolik inzulínu ještě působí, do kdy a poslední zápisy.")
        .supportedFamilies([.systemSmall, .systemMedium, .accessoryCircular, .accessoryRectangular, .accessoryInline])
    }
}

private struct PodleVelikosti: View {
    @Environment(\.widgetFamily) private var velikost
    var d: WidgetData
    var body: some View {
        switch velikost {
        case .systemMedium: StredniWidget(d: d)
        case .accessoryCircular: ZamekKruh(d: d)
        case .accessoryRectangular: ZamekObdelnik(d: d)
        case .accessoryInline: ZamekRadek(d: d)
        default: MalyWidget(d: d)
        }
    }
}
