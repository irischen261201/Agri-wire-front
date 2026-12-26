import SwiftUI
import WidgetKit

struct QuoteEntry: TimelineEntry {
    let date: Date
    let state: WidgetState?
}

struct QuoteProvider: TimelineProvider {
    func placeholder(in context: Context) -> QuoteEntry {
        QuoteEntry(date: Date(), state: nil)
    }

    func getSnapshot(in context: Context, completion: @escaping (QuoteEntry) -> Void) {
        completion(QuoteEntry(date: Date(), state: WidgetStore.state(on: Date(), in: WidgetStore.load())))
    }

    /// 現在一筆，之後每天臺北零點換一次
    func getTimeline(in context: Context, completion: @escaping (Timeline<QuoteEntry>) -> Void) {
        let timeline = WidgetStore.load()
        let now = Date()
        let midnight = WidgetStore.taipei.startOfDay(for: now)
        let dates = [now] + (1...14).compactMap { WidgetStore.taipei.date(byAdding: .day, value: $0, to: midnight) }
        completion(Timeline(entries: dates.map { QuoteEntry(date: $0, state: WidgetStore.state(on: $0, in: timeline)) }, policy: .atEnd))
    }
}

private let ink = Color(red: 0.18, green: 0.24, blue: 0.17)
private let forest = Color(red: 0.27, green: 0.41, blue: 0.24)
private let paper = Color(red: 0.97, green: 0.96, blue: 0.93)

struct QuoteWidgetView: View {
    @Environment(\.widgetFamily) private var family
    let entry: QuoteEntry

    private var title: String { entry.state?.title ?? "目前沒有新消息" }
    private var message: String { entry.state?.body ?? "打開 App 設定報價日" }
    private var count: Int { entry.state?.count ?? 0 }
    private var page: URL { URL(string: count > 0 ? "agriwire://notices" : "agriwire://reminder")! }

    var body: some View {
        Group {
            if family == .systemSmall {
                VStack(alignment: .leading, spacing: 4) {
                    HStack(alignment: .top) {
                        Image("Cabbage").resizable().scaledToFit().frame(width: 40, height: 40)
                        Spacer()
                        badge
                    }
                    Spacer(minLength: 0)
                    texts
                }
                .widgetURL(page)
            } else {
                VStack(spacing: 10) {
                    Link(destination: page) {
                        HStack(spacing: 10) {
                            Image("Cabbage").resizable().scaledToFit().frame(width: 44, height: 44)
                            texts
                            Spacer(minLength: 0)
                            badge
                        }
                        .frame(maxHeight: .infinity)
                    }
                    HStack(spacing: 8) {
                        button("報價檢查", page: "quote-check", filled: true)
                        button("設定推播", page: "reminder", filled: false)
                    }
                }
            }
        }
        .foregroundColor(ink)
        .paperBackground()
    }

    private var texts: some View {
        VStack(alignment: .leading, spacing: 2) {
            Text(title).font(.system(size: 16, weight: .bold)).lineLimit(family == .systemSmall ? 2 : 1)
            Text(message).font(.system(size: 13)).lineLimit(2)
        }
    }

    @ViewBuilder private var badge: some View {
        if count > 0 {
            Text("\(count)")
                .font(.system(size: 13, weight: .bold))
                .foregroundColor(.white)
                .frame(width: 24, height: 24)
                .background(Circle().fill(Color(red: 0.65, green: 0.27, blue: 0.18)))
        }
    }

    private func button(_ label: String, page: String, filled: Bool) -> some View {
        Link(destination: URL(string: "agriwire://\(page)")!) {
            Text(label)
                .font(.system(size: 15, weight: .bold))
                .foregroundColor(filled ? .white : forest)
                .frame(maxWidth: .infinity, minHeight: 40)
                .background(Capsule().fill(filled ? forest : .white))
                .overlay(Capsule().stroke(forest, lineWidth: 2))
        }
    }
}

private extension View {
    /// iOS 17 起由系統留邊並要求用 containerBackground
    @ViewBuilder func paperBackground() -> some View {
        if #available(iOS 17.0, *) {
            containerBackground(paper, for: .widget)
        } else {
            padding(14).frame(maxWidth: .infinity, maxHeight: .infinity).background(paper)
        }
    }
}

@main
struct QuoteWidget: Widget {
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: "QuoteWidget", provider: QuoteProvider()) { entry in
            QuoteWidgetView(entry: entry)
        }
        .configurationDisplayName("報價檢查")
        .description("報價前的提醒，一按就能檢查會不會賠。")
        .supportedFamilies([.systemSmall, .systemMedium])
    }
}
