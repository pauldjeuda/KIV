import SwiftUI
import WidgetKit

/// Widget de l'écran d'accueil : la date et « Noter ». Il n'a accès à aucune donnée de Kiva : n'importe qui peut voir cet écran.
struct Jour: TimelineEntry { let date: Date }

struct Jours: TimelineProvider {
    func placeholder(in context: Context) -> Jour { Jour(date: Date()) }
    func getSnapshot(in context: Context, completion: @escaping (Jour) -> Void) { completion(Jour(date: Date())) }
    func getTimeline(in context: Context, completion: @escaping (Timeline<Jour>) -> Void) {
        let c = Calendar.current
        let minuit = c.startOfDay(for: Date())
        let jours = (0..<7).compactMap { c.date(byAdding: .day, value: $0, to: minuit) }.map { Jour(date: $0) }
        completion(Timeline(entries: jours, policy: .atEnd))
    }
}

private let creme = Color(red: 0.996, green: 0.980, blue: 0.937)
private let rose = Color(red: 1.0, green: 0.855, blue: 0.851)
private let marine = Color(red: 0.071, green: 0.122, blue: 0.286)
private let sapin = Color(red: 0.212, green: 0.341, blue: 0.400)

struct Vue: View {
    let jour: Jour
    private var anglais: Bool { Locale.current.language.languageCode?.identifier == "en" }
    private var contenu: some View {
        VStack(alignment: .leading, spacing: 2) {
            Text(jour.date.formatted(.dateTime.weekday(.wide))).font(.system(size: 13, design: .rounded)).foregroundColor(sapin)
            Text(jour.date.formatted(.dateTime.day().month(.wide))).font(.system(size: 19, weight: .bold, design: .rounded)).foregroundColor(marine).minimumScaleFactor(0.7).lineLimit(1)
            Spacer(minLength: 8)
            Text(anglais ? "Log" : "Noter").font(.system(size: 16, weight: .bold, design: .rounded)).foregroundColor(marine)
                .frame(maxWidth: .infinity, minHeight: 40).background(rose).clipShape(Capsule())
        }
        .widgetURL(URL(string: "kiva://ouvrir/saisie"))
    }
    var body: some View {
        if #available(iOS 17.0, *) {
            contenu.containerBackground(creme, for: .widget)
        } else {
            contenu.padding().background(creme)
        }
    }
}

@main
struct KivaWidget: Widget {
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: "KivaWidget", provider: Jours()) { Vue(jour: $0) }
            .configurationDisplayName("Date et note")
            .description("La date du jour et un bouton pour noter. Aucune donnée n\u{2019}est affichée.")
            .supportedFamilies([.systemSmall])
    }
}
