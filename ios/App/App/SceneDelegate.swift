import UIKit
import Capacitor

class SceneDelegate: UIResponder, UIWindowSceneDelegate {
    var window: UIWindow?

    func scene(_ scene: UIScene, willConnectTo session: UISceneSession, options connectionOptions: UIScene.ConnectionOptions) {
        guard let windowScene = scene as? UIWindowScene else { return }

        window = UIWindow(windowScene: windowScene)
        window?.rootViewController = CAPBridgeViewController()
        window?.makeKeyAndVisible()

        SceneDelegateProxy.shared.scene(scene, willConnectTo: session, options: connectionOptions)
        if let r = connectionOptions.shortcutItem { ouvrir(r) }
    }

    /// Appui long sur l'icône (« Noter », « Aide ») : même chemin que le widget. Le code reste demandé.
    private func ouvrir(_ r: UIApplicationShortcutItem) {
        guard let url = URL(string: "kiva://ouvrir/" + r.type) else { return }
        _ = ApplicationDelegateProxy.shared.application(UIApplication.shared, open: url, options: [:])
    }
    func windowScene(_ windowScene: UIWindowScene, performActionFor shortcutItem: UIApplicationShortcutItem, completionHandler: @escaping (Bool) -> Void) {
        ouvrir(shortcutItem)
        completionHandler(true)
    }

    /// Dans la liste des applications récentes, un écran uni cache les données.
    private var cache: UIView?
    func sceneWillResignActive(_ scene: UIScene) {
        guard cache == nil, let w = window else { return }
        let v = UIView(frame: w.bounds)
        v.autoresizingMask = [.flexibleWidth, .flexibleHeight]
        v.backgroundColor = UIColor(red: 0.996, green: 0.980, blue: 0.937, alpha: 1)
        w.addSubview(v)
        cache = v
    }
    func sceneDidBecomeActive(_ scene: UIScene) {
        cache?.removeFromSuperview()
        cache = nil
    }

    func scene(_ scene: UIScene, openURLContexts URLContexts: Set<UIOpenURLContext>) {
        SceneDelegateProxy.shared.scene(scene, openURLContexts: URLContexts)
    }

    func scene(_ scene: UIScene, continue userActivity: NSUserActivity) {
        SceneDelegateProxy.shared.scene(scene, continue: userActivity)
    }
}
