import Foundation

struct WidgetState: Codable, Equatable {
    let from: String
    let title: String
    let body: String
    let count: Int
}

/// App 寫入、小工具讀取。內容由 src/data/plan.ts 產生。
enum WidgetStore {
    static let group = "group.tw.agriwire.quote"
    private static let key = "timeline"

    static func save(_ timeline: String) {
        UserDefaults(suiteName: group)?.set(timeline, forKey: key)
    }

    static func load() -> [WidgetState] {
        guard let text = UserDefaults(suiteName: group)?.string(forKey: key) else { return [] }
        return (try? JSONDecoder().decode([WidgetState].self, from: Data(text.utf8))) ?? []
    }

    static var taipei: Calendar {
        var calendar = Calendar(identifier: .gregorian)
        calendar.timeZone = TimeZone(identifier: "Asia/Taipei")!
        return calendar
    }

    /// 取某一天（臺北日期）適用的那一筆
    static func state(on date: Date, in timeline: [WidgetState]) -> WidgetState? {
        let day = taipei.dateComponents([.year, .month, .day], from: date)
        let iso = String(format: "%04d-%02d-%02d", day.year!, day.month!, day.day!)
        return timeline.last { $0.from <= iso }
    }
}
