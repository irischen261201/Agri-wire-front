import Capacitor
import WidgetKit

/// 網頁把未來一年的小工具內容交過來，存在 App 與小工具共用的空間。
@objc(QuoteWidgetPlugin)
public class QuoteWidgetPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "QuoteWidgetPlugin"
    public let jsName = "QuoteWidget"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "update", returnType: CAPPluginReturnPromise)
    ]

    @objc func update(_ call: CAPPluginCall) {
        guard let timeline = call.getString("timeline") else {
            call.reject("timeline is required")
            return
        }
        WidgetStore.save(timeline)
        WidgetCenter.shared.reloadAllTimelines()
        call.resolve()
    }
}
