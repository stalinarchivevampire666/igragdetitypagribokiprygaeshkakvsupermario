import XCTest

final class GameplayCaptureUITests: XCTestCase {
    @MainActor
    func testCaptureOpeningRun() {
        continueAfterFailure = false
        let app = XCUIApplication()
        XCUIDevice.shared.orientation = .portrait
        app.launch()
        XCTAssertTrue(app.wait(for: .runningForeground, timeout: 15))
        XCTAssertTrue(app.webViews.firstMatch.waitForExistence(timeout: 20), "Expected bundled WKWebView")
        Thread.sleep(forTimeInterval: 3)
        let menu = XCUIScreen.main.screenshot()
        attach(menu, named: "gribobas-menu")
        // The Play button in the real portrait canvas is centered at 77.2% of its safe-area height.
        app.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.76)).tap()
        Thread.sleep(forTimeInterval: 0.6)
        let run = XCUIScreen.main.screenshot()
        attach(run, named: "gribobas-opening-run")
        XCTAssertNotEqual(menu.pngRepresentation, run.pngRepresentation,
                          "The screen did not change after tapping Play.")
    }

    @MainActor
    private func attach(_ screenshot: XCUIScreenshot, named name: String) {
        let attachment = XCTAttachment(data: screenshot.pngRepresentation, uniformTypeIdentifier: "public.png")
        attachment.name = name
        attachment.lifetime = .keepAlways
        add(attachment)
    }
}
