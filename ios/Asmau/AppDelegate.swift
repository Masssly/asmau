// Asmau for iPhone and iPad: the website in a WKWebView, like the Android app (android/).
// ios/README.md says why, and what may never change (the bundle id, the address).
import UIKit
import AVFoundation

@main
final class AppDelegate: UIResponder, UIApplicationDelegate {
    var window: UIWindow?

    func application(_ application: UIApplication,
                     didFinishLaunchingWithOptions launchOptions: [UIApplication.LaunchOptionsKey: Any]?) -> Bool {
        // Stories are heard even with the ring/silent switch on, like a video app.
        try? AVAudioSession.sharedInstance().setCategory(.playback, mode: .spokenAudio)
        // The screen stays on while a child listens.
        application.isIdleTimerDisabled = true

        let w = UIWindow(frame: UIScreen.main.bounds)
        w.rootViewController = WebViewController()
        w.makeKeyAndVisible()
        window = w
        return true
    }
}
