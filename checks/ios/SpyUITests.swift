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

        func role(_ number: Int) {
            tap("View role for Player \(number)")
            _ = button("Hide role")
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
        waitForControl(button("View role for Player 3"))
        capture("Player grid")
        role(3)
        XCUIDevice.shared.press(.home)
        app.activate()
        _ = button("View role for Player 3")
        XCTAssertFalse(app.buttons["Hide role"].exists)

        role(3)
        capture("Role")
        let hide = button("Hide role")
        waitForControl(hide)
        hide.doubleTap()
        _ = button("View role for Player 3")
        XCTAssertFalse(app.buttons["Hide role"].exists)
        role(3)
        tap("Close")
        _ = button("Start timer")
        for player in [1, 2] {
            role(player)
            tap("Hide role")
        }
        _ = button("Pause")
        role(3)
        tap("Hide role")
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
        for player in [2, 1, 3] {
            role(player)
            tap("Hide role")
        }
        role(1)
        tap("Hide role")
        _ = button("Pause")

        tap("Show question")
        _ = button("Hide question")
        capture("Range question")
        tap("Hide question")
        tap("Vote")
        tap("Vote privately")
        _ = button("Vote as Player 2")
        capture("Private vote")
        for (voter, suspect) in [(2, 1), (1, 2), (3, 1)] {
            tap("Vote as Player \(voter)")
            let options = app.descendants(matching: .any)
            let choice = options["suspect-\(suspect)"].firstMatch
            XCTAssertTrue(choice.waitForExistence(timeout: 8))
            XCTAssertFalse(options["suspect-\(voter)"].firstMatch.exists)
            choice.tap()
            if voter == 2 {
                waitForControl(button("Cast vote"))
                capture("Private ballot")
            }
            tap("Cast vote")
        }
        tap("Reveal results")
        _ = button("Play again")
        capture("Range results")
        tap("Play again")
        role(1)
        app.terminate()
        app.launch()
        _ = button("Play Range Game")
        XCTAssertFalse(app.buttons["Hide role"].exists)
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
