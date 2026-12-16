import SwiftUI
import WebKit
import UIKit

@main
struct TipaGribok: App {
    var body: some Scene {
        WindowGroup {
            GameSurface()
                .ignoresSafeArea()
                .statusBarHidden(true)
                .persistentSystemOverlays(.hidden)
        }
    }
}

struct GameSurface: UIViewRepresentable {
    func makeCoordinator() -> Bridge { Bridge() }

    func makeUIView(context: Context) -> WKWebView {
        let config = WKWebViewConfiguration()
        config.allowsInlineMediaPlayback = true
        config.userContentController.add(context.coordinator, name: "game")
        let view = WKWebView(frame: .zero, configuration: config)
        view.isOpaque = false
        view.backgroundColor = UIColor(red: 0.03, green: 0.28, blue: 0.31, alpha: 1)
        view.scrollView.contentInsetAdjustmentBehavior = .never
        view.scrollView.isScrollEnabled = false
        view.scrollView.bounces = false
        view.allowsLinkPreview = false
        view.navigationDelegate = context.coordinator
        context.coordinator.surface = view
        NotificationCenter.default.addObserver(context.coordinator, selector: #selector(Bridge.pauseGame), name: UIApplication.willResignActiveNotification, object: nil)
        context.coordinator.load()
        return view
    }

    func updateUIView(_ uiView: WKWebView, context: Context) {}

    static func dismantleUIView(_ uiView: WKWebView, coordinator: Bridge) {
        NotificationCenter.default.removeObserver(coordinator)
        uiView.configuration.userContentController.removeScriptMessageHandler(forName: "game")
        uiView.navigationDelegate = nil
    }

    @MainActor
    final class Bridge: NSObject, WKScriptMessageHandler, WKNavigationDelegate {
        weak var surface: WKWebView?

        func load() {
            guard let page = Bundle.main.url(forResource: "index", withExtension: "html", subdirectory: "Game") else {
                assertionFailure("Game/index.html missing in app bundle")
                return
            }
            surface?.loadFileURL(page, allowingReadAccessTo: page.deletingLastPathComponent())
        }

        @objc func pauseGame() {
            surface?.evaluateJavaScript("if(typeof pause === 'function') pause();", completionHandler: nil)
        }

        func webViewWebContentProcessDidTerminate(_ webView: WKWebView) { load() }

        func webView(_ webView: WKWebView, decidePolicyFor navigationAction: WKNavigationAction,
                     decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
            decisionHandler(navigationAction.request.url?.isFileURL == true ? .allow : .cancel)
        }

        func userContentController(_ userContentController: WKUserContentController, didReceive message: WKScriptMessage) {
            guard message.frameInfo.isMainFrame,
                  message.frameInfo.request.url?.isFileURL == true,
                  let body = message.body as? [String: String], let data = body["data"] else { return }
            switch body["cmd"] {
            case "impact":
                if data == "miss" {
                    UINotificationFeedbackGenerator().notificationOccurred(.warning)
                } else {
                    UIImpactFeedbackGenerator(style: data == "heavy" ? .heavy : .light).impactOccurred()
                }
            case "share":
                guard let host = surface?.window?.rootViewController, host.presentedViewController == nil else { return }
                let share = UIActivityViewController(activityItems: [String(data.prefix(300))], applicationActivities: nil)
                share.popoverPresentationController?.sourceView = host.view
                share.popoverPresentationController?.sourceRect = CGRect(x: host.view.bounds.midX, y: host.view.bounds.midY, width: 1, height: 1)
                host.present(share, animated: true)
            default: break
            }
        }
    }
}
