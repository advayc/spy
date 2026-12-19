import XCTest

final class SpyUITests: XCTestCase {
    @MainActor
    func testGameNight() throws {
        continueAfterFailure = false
        let app = XCUIApplication()
        app.launch()

        func button(_ name: String) -> XCUIElement {
            let control = app.buttons[name].firstMatch
            XCTAssertTrue(control.waitForExistence(timeout: 15), "Missing \(name)")
            return control
        }

        func tap(_ name: String) {
            let target = button(name)
            let enabled = XCTNSPredicateExpectation(
                predicate: NSPredicate(format: "enabled == true AND hittable == true"),
                object: target
            )
            wait(for: [enabled], timeout: 8)
            target.tap()
        }

        func capture(_ name: String) {
            let item = XCTAttachment(screenshot: app.screenshot())
            item.name = name
            item.lifetime = .keepAlways
            add(item)
        }

        _ = button("Play Guess the Spy")
        capture("Home")
        tap("Play Guess the Spy")
        tap("Add 3 guests")
        _ = button("Deal cards")
        capture("Setup")
        tap("Deal cards")
        _ = button("Reveal my card")
        capture("Pass the phone")
        tap("Reveal my card")
        _ = button("Hide & pass")
        XCUIDevice.shared.press(.home)
        app.activate()
        _ = button("Reveal my card")
        XCTAssertFalse(app.buttons["Hide & pass"].exists)

        for i in 0..<3 {
            tap("Reveal my card")
            tap(i == 2 ? "Hide & discuss" : "Hide & pass")
        }

        tap("Pause")
        _ = button("Add a minute")
        capture("Discussion")
        tap("Vote")
        _ = button("Vote privately")
        capture("Group vote")
        tap("Reveal without voting")
        app.alerts.buttons["Reveal"].tap()
        _ = button("Play again")
        capture("Results")
        tap("Home")
        tap("Play Range Game")
        tap("Deal cards")
        for i in 0..<3 {
            tap("Reveal my card")
            tap(i == 2 ? "Hide & discuss" : "Hide & pass")
        }

        tap("Show question")
        _ = button("Hide question")
        capture("Range question")
        tap("Hide question")
        app.terminate()
        app.launch()
        _ = button("Play Range Game")
        tap("Play Range Game")
        _ = button("Edit Player 1")
    }
}
