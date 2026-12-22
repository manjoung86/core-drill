// 웹 게임(index.html)을 담아 보여주고, 진동·화면 켜짐·기록 보관을 아이폰 기능으로 잇는 화면
import AVFoundation
import SwiftUI
import WebKit

struct GameView: UIViewRepresentable {
    func makeCoordinator() -> Bridge { Bridge() }

    func makeUIView(context: Context) -> WKWebView {
        // 무음 스위치를 따르고, 듣던 음악을 끊지 않는다
        try? AVAudioSession.sharedInstance().setCategory(.ambient)

        let config = WKWebViewConfiguration()
        config.mediaTypesRequiringUserActionForPlayback = []
        config.userContentController.add(context.coordinator, name: Bridge.name)
        config.userContentController.addUserScript(
            WKUserScript(source: Bridge.script(), injectionTime: .atDocumentStart, forMainFrameOnly: true))

        let view = WKWebView(frame: .zero, configuration: config)
        view.isOpaque = false
        view.backgroundColor = UIColor(named: "Launch")
        view.scrollView.isScrollEnabled = false
        view.scrollView.contentInsetAdjustmentBehavior = .never
        view.navigationDelegate = context.coordinator
        #if DEBUG
        view.isInspectable = true
        #endif
        Bridge.load(view)
        return view
    }

    func updateUIView(_ view: WKWebView, context: Context) {}
}

final class Bridge: NSObject, WKScriptMessageHandler, WKNavigationDelegate {
    static let name = "native"
    private static let savesKey = "saves"
    private let impact = UIImpactFeedbackGenerator(style: .medium)

    static func load(_ view: WKWebView) {
        guard let url = Bundle.main.url(forResource: "index", withExtension: "html") else {
            fatalError("index.html이 앱에 들어 있지 않다")
        }
        view.loadFileURL(url, allowingReadAccessTo: url.deletingLastPathComponent())
    }

    /// 게임이 뜨기 전에 심는 코드. 게임은 평소처럼 웹 기능을 부르고, 여기서 아이폰 기능으로 바꿔 준다.
    static func script() -> String {
        let saves = UserDefaults.standard.dictionary(forKey: savesKey) as? [String: String] ?? [:]
        let json = (try? JSONEncoder().encode(saves)).flatMap { String(data: $0, encoding: .utf8) } ?? "{}"
        return """
        (() => {
          const send = m => webkit.messageHandlers.\(name).postMessage(m);
          // 기록: 웹 저장소가 비워져도 앱에 보관한 값으로 되살린다
          const saves = \(json);
          for (const k in saves) if (localStorage.getItem(k) === null) localStorage.setItem(k, saves[k]);
          const set = Storage.prototype.setItem;
          Storage.prototype.setItem = function(k, v){ set.call(this, k, v); send({ save: String(k), value: String(v) }); };
          // 진동: 켜짐 구간의 수만큼 톡톡
          Object.defineProperty(navigator, "vibrate", { value: p => { send({ haptic: Math.ceil([].concat(p).length / 2) }); return true; } });
          // 화면 켜짐 유지
          Object.defineProperty(navigator, "wakeLock", { value: { request: async () => {
            send({ awake: true });
            return { addEventListener(){}, release: async () => send({ awake: false }) };
          } } });
        })();
        """
    }

    func userContentController(_ controller: WKUserContentController, didReceive message: WKScriptMessage) {
        guard let body = message.body as? [String: Any] else { return }
        if let key = body["save"] as? String, let value = body["value"] as? String {
            var saves = UserDefaults.standard.dictionary(forKey: Self.savesKey) ?? [:]
            saves[key] = value
            UserDefaults.standard.set(saves, forKey: Self.savesKey)
        } else if let count = body["haptic"] as? Int {
            for i in 0..<min(count, 5) {
                DispatchQueue.main.asyncAfter(deadline: .now() + Double(i) * 0.09) { self.impact.impactOccurred() }
            }
        } else if let awake = body["awake"] as? Bool {
            UIApplication.shared.isIdleTimerDisabled = awake
        }
    }

    /// 메모리가 모자라 웹 화면이 꺼지면 다시 띄운다. 기록은 저장돼 있어 이어서 할 수 있다.
    func webViewWebContentProcessDidTerminate(_ view: WKWebView) { Self.load(view) }
}
