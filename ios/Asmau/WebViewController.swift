import UIKit
import WebKit

final class WebViewController: UIViewController, WKNavigationDelegate, WKUIDelegate {
    // Never change: the address is where a family's things are kept (scripts/KEEPING.md).
    // ?app=ios puts the site in app mode: no donation links or wording (shared/gate.js). The site remembers it.
    static let startURL = URL(string: "https://asmau.org/index.html?app=ios")!
    static let host = "asmau.org"
    static let navy = UIColor(red: 0x0C / 255.0, green: 0x15 / 255.0, blue: 0x30 / 255.0, alpha: 1)

    private var web: WKWebView!

    override func loadView() {
        let config = WKWebViewConfiguration()
        config.websiteDataStore = .default()                 // kept across app updates; deleted with the app
        config.allowsInlineMediaPlayback = true
        config.mediaTypesRequiringUserActionForPlayback = []
        config.limitsNavigationsToAppBoundDomains = true    // with WKAppBoundDomains: the service worker runs (offline)
        let ver = Bundle.main.object(forInfoDictionaryKey: "CFBundleShortVersionString") as? String ?? ""
        config.applicationNameForUserAgent = "AsmauApp/ios/" + ver   // the site shows "App <version>"

        web = WKWebView(frame: .zero, configuration: config)
        web.navigationDelegate = self
        web.uiDelegate = self
        web.allowsBackForwardNavigationGestures = true      // swipe from the edge goes back a page
        web.allowsLinkPreview = false
        web.isOpaque = false
        web.backgroundColor = Self.navy
        web.scrollView.backgroundColor = Self.navy
        web.scrollView.contentInsetAdjustmentBehavior = .never
        view = web
    }

    override func viewDidLoad() {
        super.viewDidLoad()
        web.load(URLRequest(url: Self.startURL))
    }

    override var prefersStatusBarHidden: Bool { true }
    override var prefersHomeIndicatorAutoHidden: Bool { true }

    static func ours(_ url: URL?) -> Bool {
        guard let u = url, u.scheme == "https", let h = u.host else { return false }
        return h == host || h.hasSuffix("." + host)
    }

    // A link that leaves Asmau. The site has already asked a grown-up (shared/gate.js), so it opens outside the app,
    // in Safari or Mail. Never inside the app.
    private func leave(_ url: URL) {
        guard ["https", "http", "mailto"].contains(url.scheme ?? "") else { return }
        UIApplication.shared.open(url)
    }

    func webView(_ webView: WKWebView, decidePolicyFor action: WKNavigationAction,
                 decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        let url = action.request.url
        if url?.scheme == "about" || url?.scheme == "blob" || url?.scheme == "data" || Self.ours(url) {
            decisionHandler(.allow)
            return
        }
        if let u = url, action.targetFrame?.isMainFrame ?? true { leave(u) }
        decisionHandler(.cancel)
    }

    // target="_blank": our pages open here, others outside the app.
    func webView(_ webView: WKWebView, createWebViewWith configuration: WKWebViewConfiguration,
                 for action: WKNavigationAction, windowFeatures: WKWindowFeatures) -> WKWebView? {
        if let u = action.request.url {
            if Self.ours(u) { webView.load(action.request) } else { leave(u) }
        }
        return nil
    }

    // The microphone, only for our own pages: a parent recording the story in their own voice.
    // iOS itself then asks once, with the words in Info.plist.
    func webView(_ webView: WKWebView, requestMediaCapturePermissionFor origin: WKSecurityOrigin,
                 initiatedByFrame frame: WKFrameInfo, type: WKMediaCaptureType,
                 decisionHandler: @escaping (WKPermissionDecision) -> Void) {
        let mine = origin.protocol == "https" && (origin.host == Self.host || origin.host.hasSuffix("." + Self.host))
        decisionHandler(mine && type == .microphone ? .grant : .deny)
    }

    // Only when the page itself cannot load (first start without internet). Games already opened work offline.
    func webView(_ webView: WKWebView, didFailProvisionalNavigation navigation: WKNavigation!, withError error: Error) {
        let e = error as NSError
        if e.code == NSURLErrorCancelled { return }
        showOffline()
    }

    // If iOS ends the web view's process (low memory), start again rather than show a blank screen.
    func webViewWebContentProcessDidTerminate(_ webView: WKWebView) {
        webView.load(URLRequest(url: Self.startURL))
    }

    private func showOffline() {
        let html = """
        <html><head><meta name='viewport' content='width=device-width,initial-scale=1'></head>
        <body style='margin:0;background:#0c1530;color:#fdf6e8;font:22px -apple-system,sans-serif;
        display:flex;align-items:center;justify-content:center;height:100vh;text-align:center'>
        <div>Asmau needs the internet the first time.<br><br>
        <button style='font:700 22px -apple-system,sans-serif;padding:14px 30px;border:0;border-radius:16px;
        background:#f5a524;color:#2b1a05' onclick="location.href='\(Self.startURL.absoluteString)'">Try again</button>
        </div></body></html>
        """
        web.loadHTMLString(html, baseURL: URL(string: "https://\(Self.host)/"))
    }
}
