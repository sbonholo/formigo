import XCTest
final class T: XCTestCase {
  let env = ProcessInfo.processInfo.environment
  func say(_ s: String) { var r = URLRequest(url: URL(string: "http://127.0.0.1:8123/log")!); r.httpMethod = "POST"; r.httpBody = ("STEP " + s).data(using: .utf8); let e = expectation(description: "l"); URLSession.shared.dataTask(with: r) { _, _, _ in e.fulfill() }.resume(); wait(for: [e], timeout: 10) }
  func shot(_ n: String) { try? XCUIScreen.main.screenshot().pngRepresentation.write(to: URL(fileURLWithPath: env["SHOTS"]! + "/" + env["NAME"]! + "-" + n + ".png")) }
  func testTouch() {
    let app = XCUIApplication(); for k in ["PAGE", "PROBE", "PATCH", "PATCH_JS"] { app.launchEnvironment[k] = env[k] ?? "" }
    app.launch(); sleep(14); say("start"); shot("1-start")
    func at(_ x: Double, _ y: Double) -> XCUICoordinate { app.coordinate(withNormalizedOffset: CGVector(dx: x, dy: y)) }
    at(0.5, 0.03).tap(); sleep(6); say("playing"); shot("2-play")
    for (x, y) in [(0.5, 0.12), (0.5, 0.3), (0.3, 0.45), (0.5, 0.6), (0.12, 0.85), (0.6, 0.9)] { say("doubletap \(x) \(y)"); at(x, y).doubleTap(); sleep(2) }
    shot("3-doubletap"); say("pinch"); app.pinch(withScale: 2.2, velocity: 2); sleep(2); shot("4-pinch"); say("pinch-back"); app.pinch(withScale: 0.4, velocity: -2); sleep(2)
    say("home"); XCUIDevice.shared.press(.home); sleep(5); say("back"); app.activate(); sleep(5); say("tap-after-back"); at(0.5, 0.03).tap(); sleep(5); shot("5-back")
    let f = app.webViews.textFields.firstMatch; if env["FIELD"] == "1", f.waitForExistence(timeout: 5) { say("field"); f.tap(); sleep(3); shot("6-field") }
    say("end")
  }
}
