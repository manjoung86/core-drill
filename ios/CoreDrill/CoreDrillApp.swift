// 앱 시작점: 게임 화면 하나를 전체 화면으로 띄운다
import SwiftUI

@main
struct CoreDrillApp: App {
    var body: some Scene {
        WindowGroup {
            GameView()
                .ignoresSafeArea()
                .background(Color("Launch").ignoresSafeArea())
                .statusBarHidden()
                .persistentSystemOverlays(.hidden)          // 홈 막대를 흐리게
                .defersSystemGestures(on: .bottom)          // 라켓을 끌다가 홈으로 나가지 않게
                .preferredColorScheme(.dark)
        }
    }
}
