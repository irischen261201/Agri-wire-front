import UIKit

/// 長按圖示的選單。畫面和網址由 App.swift 處理，這裡不要實作 scene(_:openURLContexts:)，否則 .onOpenURL 收不到網址。
class SceneDelegate: UIResponder, UIWindowSceneDelegate {
    func scene(_ scene: UIScene, willConnectTo session: UISceneSession, options connectionOptions: UIScene.ConnectionOptions) {
        if let item = connectionOptions.shortcutItem { open(item) }
    }

    func windowScene(_ windowScene: UIWindowScene, performActionFor shortcutItem: UIApplicationShortcutItem, completionHandler: @escaping (Bool) -> Void) {
        open(shortcutItem)
        completionHandler(true)
    }

    /// 項目的 type 就是 agriwire:// 網址
    private func open(_ item: UIApplicationShortcutItem) {
        guard let url = URL(string: item.type) else { return }
        DispatchQueue.main.async { UIApplication.shared.open(url) }
    }
}
