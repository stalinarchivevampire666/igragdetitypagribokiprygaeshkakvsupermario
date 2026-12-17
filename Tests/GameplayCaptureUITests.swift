import UIKit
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
        guard let menu = waitForRenderedScreen() else {
            return XCTFail("The menu did not render before capture.")
        }
        attach(menu, named: "gribobas-menu")
        // The Play button in the real portrait canvas is centered at 77.2% of its safe-area height.
        app.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.76)).tap()
        Thread.sleep(forTimeInterval: 0.6)
        guard let run = waitForRenderedScreen() else {
            return XCTFail("The screen stayed blank after tapping Play.")
        }
        attach(run, named: "gribobas-opening-run")
        XCTAssertNotEqual(menu.pngRepresentation, run.pngRepresentation,
                          "The screen did not change after tapping Play.")
    }

    @MainActor
    private func waitForRenderedScreen() -> XCUIScreenshot? {
        let deadline = Date().addingTimeInterval(20)
        repeat {
            let frame = XCUIScreen.main.screenshot()
            if let image = UIImage(data: frame.pngRepresentation)?.cgImage,
               hasVisibleArtwork(image) {
                return frame
            }
            Thread.sleep(forTimeInterval: 0.6)
        } while Date() < deadline
        return nil
    }

    // Reject the solid-color WKWebView loading frame before saving the original PNG.
    // The tiny sample is only a readiness check; it is never exported.
    private func hasVisibleArtwork(_ image: CGImage) -> Bool {
        let width = 16, height = 28
        var sample = [UInt8](repeating: 0, count: width * height * 4)
        return sample.withUnsafeMutableBytes { rawBuffer in
            guard let context = CGContext(data: rawBuffer.baseAddress,
                                          width: width, height: height,
                                          bitsPerComponent: 8, bytesPerRow: width * 4,
                                          space: CGColorSpaceCreateDeviceRGB(),
                                          bitmapInfo: CGImageAlphaInfo.noneSkipLast.rawValue) else {
                return false
            }
            context.interpolationQuality = .low
            context.draw(image, in: CGRect(x: 0, y: 0, width: CGFloat(width), height: CGFloat(height)))
            let bytes = rawBuffer.bindMemory(to: UInt8.self)
            var colors = Set<Int>()
            for i in stride(from: 0, to: bytes.count, by: 4) {
                let red = Int(bytes[i]) >> 5
                let green = Int(bytes[i + 1]) >> 5
                let blue = Int(bytes[i + 2]) >> 5
                colors.insert((red << 6) | (green << 3) | blue)
            }
            return colors.count >= 24
        }
    }

    @MainActor
    private func attach(_ screenshot: XCUIScreenshot, named name: String) {
        let attachment = XCTAttachment(data: screenshot.pngRepresentation, uniformTypeIdentifier: "public.png")
        attachment.name = name
        attachment.lifetime = .keepAlways
        add(attachment)
    }
}
