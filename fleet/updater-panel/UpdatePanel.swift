// Forca update panel: a floating card in the top-left corner that shows what changed in a new fleet build and asks Restart or Later.
// fleet/mac-updater.sh compiles this once and runs it. It prints one word and exits:
//   Restart  the founder clicked Restart now (or pressed Return)
//   Later    the founder clicked Later or the close button (or pressed Escape)
//   Closed   Forca quit while the panel was open, so the update can install right away
//
// Usage: UpdatePanel --html panel.html --changes CHANGES.txt --version V --built TEXT --app /Applications/Forca.app
import AppKit
import WebKit

struct Options {
    var html = ""
    var changes = ""
    var version = ""
    var built = ""
    var app = "/Applications/Forca.app"
    var snapshot = ""  // Only for design checks: write a PNG of the panel, print nothing, exit.
}

func parseOptions() -> Options {
    var options = Options()
    var args = CommandLine.arguments.dropFirst().makeIterator()
    while let key = args.next() {
        let value = args.next() ?? ""
        switch key {
        case "--html": options.html = value
        case "--changes": options.changes = value
        case "--version": options.version = value
        case "--built": options.built = value
        case "--app": options.app = value
        case "--snapshot": options.snapshot = value
        default: break
        }
    }
    return options
}

final class Panel: NSPanel {
    override var canBecomeKey: Bool { true }
}

final class Controller: NSObject, WKScriptMessageHandler, WKNavigationDelegate {
    let options: Options
    let window: Panel
    let web: WKWebView
    var watch: Timer?
    let width: CGFloat = 392
    let margin: CGFloat = 14

    init(options: Options) {
        self.options = options
        let config = WKWebViewConfiguration()
        web = WKWebView(frame: .zero, configuration: config)
        window = Panel(
            contentRect: NSRect(x: 0, y: 0, width: width, height: 300),
            styleMask: [.borderless, .nonactivatingPanel],
            backing: .buffered, defer: false)
        super.init()
        config.userContentController.add(self, name: "panel")

        window.isOpaque = false
        window.backgroundColor = .clear
        window.hasShadow = true
        window.level = .floating
        window.collectionBehavior = [.canJoinAllSpaces, .fullScreenAuxiliary]
        window.isMovableByWindowBackground = true

        // Native blur behind the page, clipped to the card's rounded corners.
        let blur = NSVisualEffectView()
        blur.material = .popover
        blur.blendingMode = .behindWindow
        blur.state = .active
        blur.wantsLayer = true
        blur.layer?.cornerRadius = 20
        blur.layer?.masksToBounds = true
        blur.layer?.cornerCurve = .continuous
        window.contentView = blur

        web.setValue(false, forKey: "drawsBackground")
        web.navigationDelegate = self
        web.translatesAutoresizingMaskIntoConstraints = false
        blur.addSubview(web)
        NSLayoutConstraint.activate([
            web.leadingAnchor.constraint(equalTo: blur.leadingAnchor),
            web.trailingAnchor.constraint(equalTo: blur.trailingAnchor),
            web.topAnchor.constraint(equalTo: blur.topAnchor),
            web.bottomAnchor.constraint(equalTo: blur.bottomAnchor),
        ])
    }

    func start() {
        guard var page = try? String(contentsOfFile: options.html, encoding: .utf8) else {
            finish("Later")
            return
        }
        let changes = (try? String(contentsOfFile: options.changes, encoding: .utf8)) ?? ""
        let data: [String: String] = [
            "version": options.version,
            "built": options.built,
            "changes": changes,
            "icon": appIconDataURL(),
            "snapshot": options.snapshot.isEmpty ? "" : "1",
        ]
        let json = (try? JSONSerialization.data(withJSONObject: data))
            .flatMap { String(data: $0, encoding: .utf8) } ?? "{}"
        // Why `<\/`: the JSON sits inside a <script> tag.
        page = page.replacingOccurrences(of: "/*PANEL_DATA*/", with: json.replacingOccurrences(of: "</", with: "<\\/"))
        web.loadHTMLString(page, baseURL: nil)
        place(height: 300)
        // Why on screen but invisible: a hidden web view never runs the page's layout and timers.
        window.alphaValue = 0
        window.orderFrontRegardless()

        // When Forca quits while the panel is open, the update can go in now.
        watch = Timer.scheduledTimer(withTimeInterval: 3, repeats: true) { [weak self] _ in
            guard let self, self.options.snapshot.isEmpty else { return }
            if !self.forcaRunning() { self.finish("Closed") }
        }
    }

    func forcaRunning() -> Bool {
        let path = URL(fileURLWithPath: options.app).standardizedFileURL.path
        return NSWorkspace.shared.runningApplications.contains {
            $0.bundleURL?.standardizedFileURL.path == path
        }
    }

    func appIconDataURL() -> String {
        let icon = NSWorkspace.shared.icon(forFile: options.app)
        icon.size = NSSize(width: 128, height: 128)
        guard let tiff = icon.tiffRepresentation,
            let rep = NSBitmapImageRep(data: tiff),
            let png = rep.representation(using: .png, properties: [:])
        else { return "" }
        return "data:image/png;base64," + png.base64EncodedString()
    }

    // Top-left of the screen with the menu bar, anchored by its top edge, so expanding grows it down.
    func place(height: CGFloat, animate: Bool = false) {
        let screen = NSScreen.screens.first ?? NSScreen.main
        guard let area = screen?.visibleFrame else { return }
        let frame = NSRect(
            x: area.minX + margin, y: area.maxY - height - margin,
            width: width, height: height)
        window.setFrame(frame, display: true, animate: animate)
    }

    func userContentController(_ controller: WKUserContentController, didReceive message: WKScriptMessage) {
        guard let body = message.body as? [String: Any], let kind = body["kind"] as? String else { return }
        switch kind {
        case "height":
            let screenHeight = (NSScreen.screens.first?.visibleFrame.height ?? 800) - 2 * margin
            let height = min(CGFloat((body["value"] as? Double) ?? 300), screenHeight)
            place(height: height, animate: window.alphaValue > 0)
            if window.alphaValue == 0 {
                window.alphaValue = 1
                window.makeKey()
                if !options.snapshot.isEmpty {
                    DispatchQueue.main.asyncAfter(deadline: .now() + 1.2) { self.snapshot() }
                }
            }
        case "error":
            FileHandle.standardError.write("panel error: \(body["value"] ?? "")\n".data(using: .utf8)!)
        case "answer":
            finish((body["value"] as? String) ?? "Later")
        default: break
        }
    }

    func snapshot() {
        let config = WKSnapshotConfiguration()
        web.takeSnapshot(with: config) { image, _ in
            if let image, let tiff = image.tiffRepresentation,
                let png = NSBitmapImageRep(data: tiff)?.representation(using: .png, properties: [:])
            {
                try? png.write(to: URL(fileURLWithPath: self.options.snapshot))
            }
            exit(0)
        }
    }

    func finish(_ answer: String) {
        if options.snapshot.isEmpty { print(answer) }
        fflush(stdout)
        exit(0)
    }
}

let app = NSApplication.shared
app.setActivationPolicy(.accessory)
let controller = Controller(options: parseOptions())
controller.start()
app.run()
