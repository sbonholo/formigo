import UIKit
import WebKit
import AVFoundation
// A bare copy of the apps' web view: same settings as Capacitor (no scrolling, no bounce, pinch switched off once a zoom begins).
@main class App: UIResponder, UIApplicationDelegate {
  var window: UIWindow?
  func application(_ a: UIApplication, didFinishLaunchingWithOptions o: [UIApplication.LaunchOptionsKey: Any]?) -> Bool {
    try? AVAudioSession.sharedInstance().setCategory(.playback, options: [.mixWithOthers]); try? AVAudioSession.sharedInstance().setActive(true)
    window = UIWindow(frame: UIScreen.main.bounds); window!.rootViewController = VC(); window!.makeKeyAndVisible(); return true
  }
}
class VC: UIViewController, WKScriptMessageHandler, UIScrollViewDelegate {
  let env = ProcessInfo.processInfo.environment
  override func viewDidLoad() {
    let c = WKWebViewConfiguration(); c.allowsInlineMediaPlayback = true; c.mediaTypesRequiringUserActionForPlayback = []
    c.userContentController.add(self, name: "zt")
    c.userContentController.addUserScript(WKUserScript(source: env["PROBE"] ?? "", injectionTime: .atDocumentStart, forMainFrameOnly: true))
    if env["PATCH"] == "1" { c.userContentController.addUserScript(WKUserScript(source: env["PATCH_JS"] ?? "", injectionTime: .atDocumentEnd, forMainFrameOnly: true)) }
    let w = WKWebView(frame: view.bounds, configuration: c); w.autoresizingMask = [.flexibleWidth, .flexibleHeight]
    w.scrollView.bounces = false; w.scrollView.isScrollEnabled = false; w.scrollView.contentInsetAdjustmentBehavior = .never; w.scrollView.delegate = self
    view.addSubview(w); w.load(URLRequest(url: URL(string: env["PAGE"]!)!))
  }
  func scrollViewWillBeginZooming(_ s: UIScrollView, with v: UIView?) { s.pinchGestureRecognizer?.isEnabled = false }
  func userContentController(_ u: WKUserContentController, didReceive m: WKScriptMessage) {
    var r = URLRequest(url: URL(string: "http://127.0.0.1:8123/log")!); r.httpMethod = "POST"; r.httpBody = "\(m.body)".data(using: .utf8); URLSession.shared.dataTask(with: r).resume()
  }
}
