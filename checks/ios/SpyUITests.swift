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

        func waitForControl(_ target: XCUIElement) {
            let enabled = XCTNSPredicateExpectation(
                predicate: NSPredicate(format: "enabled == true AND hittable == true"),
                object: target
            )
            wait(for: [enabled], timeout: 8)
        }

        func tap(_ name: String) {
            let target = button(name)
            waitForControl(target)
            target.tap()
        }

        func capture(_ name: String) {
            let item = XCTAttachment(screenshot: app.screenshot())
            item.name = name
            item.lifetime = .keepAlways
            add(item)
        }

        _ = button("Play Guess the Spy")
        let library = button("Topic library")
        // The home screen accounts for the safe area itself. A second native
        // content inset can otherwise push the library below the fold.
        if app.frame.height >= 812 {
            XCTAssertLessThanOrEqual(library.frame.maxY, app.frame.maxY - 16)
        }
        capture("Home")
        tap("Play Guess the Spy")
        tap("Add 3 guests")
        _ = button("Deal cards")
        capture("Setup")
        tap("Deal cards")
        waitForControl(button("Reveal my card"))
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
        tap("Vote")
        tap("Vote privately")
        for (voter, suspect) in [2, 1, 1].enumerated() {
            tap("Open my ballot")
            let options = app.descendants(matching: .any)
            let choice = options["suspect-\(suspect)"].firstMatch
            XCTAssertTrue(choice.waitForExistence(timeout: 8))
            XCTAssertFalse(options["suspect-\(voter + 1)"].firstMatch.exists)
            choice.tap()
            if voter == 0 {
                waitForControl(button("Cast vote"))
                capture("Private ballot")
            }
            tap("Cast vote")
        }
        tap("Reveal results")
        _ = button("Play again")
        capture("Range results")
        tap("Play again")
        tap("Reveal my card")
        _ = button("Hide & pass")
        app.terminate()
        app.launch()
        _ = button("Play Range Game")
        XCTAssertFalse(app.buttons["Hide & pass"].exists)
        tap("Play Range Game")
        _ = button("Edit Player 1")
        tap("Back")
        tap("Topic library")
        _ = button("Locations")
        capture("Topic library")
        tap("Back")
        tap("Settings")
        tap("Light")
        _ = button("Dark")
        capture("Light settings")
        tap("Dark")
        tap("Back")
        _ = button("Play Guess the Spy")
    }
}
