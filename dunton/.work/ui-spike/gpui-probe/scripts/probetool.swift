// Spike helper for the accessibility and real-input probe. One binary, many
// subcommands, so the live script needs no Python or pyobjc.
//
//   trusted                          is this process allowed to use AX? (never prompts)
//   dump <pid> [depth] [maxnodes]    print the AX tree of an app
//   find <pid> <role> <text>         print "x y" (centre) of the first match
//   press <pid> <role> <text>        AXPress the first match
//   focus <pid> <role> <text>        set AXFocused=true on the first match
//   focused <pid>                    print the app's focused AX element
//   activate <pid>                   bring an app to the front
//   click <x> <y>                    real mouse click through the window server
//   type <ascii>                     real key presses (key codes, not unicode strings)
//   key <combo>                      e.g. return, space, escape, ctrl+opt+right, cmd+f5
//   tis-current                      current keyboard input source id
//   tis-list [enabled|all] [filter]  input sources: id, enabled, selectable, selected
//   tis-enable <id> / tis-disable <id> / tis-select <id>
//
// <text> matches title, value, description or placeholder (substring, "" = any).
import AppKit
import ApplicationServices
import Carbon

// MARK: AX

func attr(_ el: AXUIElement, _ name: String) -> AnyObject? {
    var v: AnyObject?
    return AXUIElementCopyAttributeValue(el, name as CFString, &v) == .success ? v : nil
}

func str(_ el: AXUIElement, _ name: String) -> String? {
    guard let v = attr(el, name) else { return nil }
    if let s = v as? String { return s }
    if let n = v as? NSNumber { return n.stringValue }
    return nil
}

func frame(_ el: AXUIElement) -> CGRect? {
    guard let p = attr(el, kAXPositionAttribute), let s = attr(el, kAXSizeAttribute) else { return nil }
    var pt = CGPoint.zero, sz = CGSize.zero
    AXValueGetValue(p as! AXValue, .cgPoint, &pt)
    AXValueGetValue(s as! AXValue, .cgSize, &sz)
    return CGRect(origin: pt, size: sz)
}

func children(_ el: AXUIElement) -> [AXUIElement] {
    (attr(el, kAXChildrenAttribute) as? [AXUIElement]) ?? []
}

func actions(_ el: AXUIElement) -> [String] {
    var names: CFArray?
    AXUIElementCopyActionNames(el, &names)
    return (names as? [String]) ?? []
}

func settable(_ el: AXUIElement, _ name: String) -> Bool {
    var b: DarwinBoolean = false
    return AXUIElementIsAttributeSettable(el, name as CFString, &b) == .success && b.boolValue
}

func clip(_ s: String, _ n: Int = 60) -> String {
    let one = s.replacingOccurrences(of: "\n", with: "\\n")
    return one.count > n ? String(one.prefix(n)) + "…" : one
}

func describe(_ el: AXUIElement) -> String {
    var parts: [String] = []
    let role = str(el, kAXRoleAttribute) ?? "?"
    let sub = str(el, kAXSubroleAttribute)
    parts.append(sub.map { "\(role)/\($0)" } ?? role)
    for (k, name) in [("title", kAXTitleAttribute), ("value", kAXValueAttribute),
                      ("desc", kAXDescriptionAttribute), ("ph", "AXPlaceholderValue"),
                      ("id", "AXIdentifier"), ("dom", "AXDOMIdentifier")] {
        if let s = str(el, name), !s.isEmpty { parts.append("\(k)=\"\(clip(s))\"") }
    }
    if str(el, kAXFocusedAttribute) == "1" { parts.append("FOCUSED") }
    if settable(el, kAXFocusedAttribute) { parts.append("focusable") }
    if str(el, kAXEnabledAttribute) == "0" { parts.append("disabled") }
    let acts = actions(el)
    if !acts.isEmpty { parts.append("actions=[\(acts.joined(separator: ","))]") }
    if let f = frame(el) { parts.append(String(format: "frame=%.0f,%.0f,%.0f,%.0f", f.minX, f.minY, f.width, f.height)) }
    return parts.joined(separator: " ")
}

func app(_ pidArg: String) -> AXUIElement {
    guard let pid = pid_t(pidArg) else { fail("bad pid \(pidArg)") }
    AXUIElementSetMessagingTimeout(AXUIElementCreateSystemWide(), 3)
    return AXUIElementCreateApplication(pid)
}

var printed = 0
func dump(_ el: AXUIElement, _ depth: Int, _ maxDepth: Int, _ maxNodes: Int) {
    if printed >= maxNodes { return }
    printed += 1
    print(String(repeating: "  ", count: depth) + describe(el))
    if depth >= maxDepth { return }
    for c in children(el) { dump(c, depth + 1, maxDepth, maxNodes) }
}

func matches(_ el: AXUIElement, _ role: String, _ text: String) -> Bool {
    guard str(el, kAXRoleAttribute) == role else { return false }
    if text.isEmpty { return true }
    for name in [kAXTitleAttribute, kAXValueAttribute, kAXDescriptionAttribute, "AXPlaceholderValue"] {
        if let s = str(el, name), s.contains(text) { return true }
    }
    return false
}

func search(_ el: AXUIElement, _ role: String, _ text: String, _ depth: Int = 0) -> AXUIElement? {
    if matches(el, role, text) { return el }
    if depth > 30 { return nil }
    var kids = children(el)
    if depth == 0 { kids = ((attr(el, kAXWindowsAttribute) as? [AXUIElement]) ?? []) + kids.filter { str($0, kAXRoleAttribute) != "AXMenuBar" } }
    for c in kids { if let hit = search(c, role, text, depth + 1) { return hit } }
    return nil
}

// MARK: real input (CGEvent at the HID tap = through the window server)

let keyCodes: [Character: CGKeyCode] = [
    "a": 0, "s": 1, "d": 2, "f": 3, "h": 4, "g": 5, "z": 6, "x": 7, "c": 8, "v": 9, "b": 11,
    "q": 12, "w": 13, "e": 14, "r": 15, "y": 16, "t": 17, "1": 18, "2": 19, "3": 20, "4": 21,
    "6": 22, "5": 23, "9": 25, "7": 26, "8": 28, "0": 29, "o": 31, "u": 32, "i": 34, "p": 35,
    "l": 37, "j": 38, "k": 40, "n": 45, "m": 46, " ": 49,
]
let named: [String: CGKeyCode] = [
    "return": 36, "tab": 48, "space": 49, "delete": 51, "escape": 53, "left": 123, "right": 124,
    "down": 125, "up": 126, "f5": 96, "home": 115, "end": 119,
]

func post(_ code: CGKeyCode, _ flags: CGEventFlags = []) {
    let src = CGEventSource(stateID: .hidSystemState)
    for down in [true, false] {
        let e = CGEvent(keyboardEventSource: src, virtualKey: code, keyDown: down)!
        e.flags = flags
        e.post(tap: .cghidEventTap)
        usleep(30_000)
    }
    usleep(60_000)
}

func click(_ x: Double, _ y: Double) {
    let p = CGPoint(x: x, y: y)
    let src = CGEventSource(stateID: .hidSystemState)
    CGEvent(mouseEventSource: src, mouseType: .mouseMoved, mouseCursorPosition: p, mouseButton: .left)!.post(tap: .cghidEventTap)
    usleep(80_000)
    CGEvent(mouseEventSource: src, mouseType: .leftMouseDown, mouseCursorPosition: p, mouseButton: .left)!.post(tap: .cghidEventTap)
    usleep(60_000)
    CGEvent(mouseEventSource: src, mouseType: .leftMouseUp, mouseCursorPosition: p, mouseButton: .left)!.post(tap: .cghidEventTap)
    usleep(150_000)
}

func combo(_ spec: String) {
    var flags: CGEventFlags = []
    var key: CGKeyCode?
    for part in spec.lowercased().split(separator: "+").map(String.init) {
        switch part {
        case "ctrl": flags.insert(.maskControl)
        case "opt", "alt": flags.insert(.maskAlternate)
        case "cmd": flags.insert(.maskCommand)
        case "shift": flags.insert(.maskShift)
        default: key = named[part] ?? (part.count == 1 ? keyCodes[Character(part)] : nil)
        }
    }
    guard let k = key else { fail("unknown key in \(spec)") }
    post(k, flags)
}

// MARK: input sources

func sources(includeAll: Bool) -> [TISInputSource] {
    (TISCreateInputSourceList(nil, includeAll).takeRetainedValue() as? [TISInputSource]) ?? []
}

func prop(_ s: TISInputSource, _ key: CFString) -> AnyObject? {
    guard let p = TISGetInputSourceProperty(s, key) else { return nil }
    return Unmanaged<AnyObject>.fromOpaque(p).takeUnretainedValue()
}

func sid(_ s: TISInputSource) -> String { (prop(s, kTISPropertyInputSourceID) as? String) ?? "?" }
func flag(_ s: TISInputSource, _ k: CFString) -> Bool { (prop(s, k) as? Bool) ?? false }

func source(_ id: String) -> TISInputSource {
    let filter = [kTISPropertyInputSourceID as String: id] as CFDictionary
    let list = (TISCreateInputSourceList(filter, true).takeRetainedValue() as? [TISInputSource]) ?? []
    guard let s = list.first else { fail("no input source \(id)") }
    return s
}

func check(_ status: OSStatus, _ what: String) {
    if status != noErr { fail("\(what) failed: OSStatus \(status)") }
    print("ok \(what)")
}

// MARK: main

func fail(_ msg: String) -> Never {
    FileHandle.standardError.write((msg + "\n").data(using: .utf8)!)
    exit(1)
}

let a = CommandLine.arguments
guard a.count >= 2 else { fail("usage: probetool <command> ...") }
switch a[1] {
case "trusted":
    print(AXIsProcessTrusted() ? "trusted" : "not-trusted")
case "dump":
    guard a.count >= 3 else { fail("usage: dump <pid> [depth] [maxnodes]") }
    dump(app(a[2]), 0, a.count > 3 ? Int(a[3])! : 40, a.count > 4 ? Int(a[4])! : 600)
    print("# nodes printed: \(printed)")
case "windows":
    guard a.count >= 3 else { fail("usage: windows <pid> [depth] [maxnodes]") }
    let root = app(a[2])
    let wins = (attr(root, kAXWindowsAttribute) as? [AXUIElement]) ?? []
    print("# AXWindows: \(wins.count); app children: \(children(root).count); focused window: \(attr(root, kAXFocusedWindowAttribute) != nil)")
    for w in wins { dump(w, 0, a.count > 3 ? Int(a[3])! : 40, a.count > 4 ? Int(a[4])! : 600) }
    print("# nodes printed: \(printed)")
case "find", "press", "focus":
    guard a.count >= 4 else { fail("usage: \(a[1]) <pid> <role> [text]") }
    let text = a.count > 4 ? a[4] : ""
    guard let el = search(app(a[2]), a[3], text) else { fail("no match: role=\(a[3]) text=\(text)") }
    switch a[1] {
    case "find":
        guard let f = frame(el) else { fail("match has no frame") }
        print(String(format: "%.0f %.0f", f.midX, f.midY))
    case "press":
        let r = AXUIElementPerformAction(el, kAXPressAction as CFString)
        print("AXPress -> \(r.rawValue) on \(describe(el))")
        if r != .success { exit(2) }
    default:
        let r = AXUIElementSetAttributeValue(el, kAXFocusedAttribute as CFString, kCFBooleanTrue)
        print("set AXFocused -> \(r.rawValue) on \(describe(el))")
        if r != .success { exit(2) }
    }
case "at":
    // What an AT finds under a screen point (VoiceOver uses this for mouse tracking).
    guard a.count >= 5, let x = Float(a[3]), let y = Float(a[4]) else { fail("usage: at <pid> x y") }
    var hit: AXUIElement?
    let r = AXUIElementCopyElementAtPosition(app(a[2]), x, y, &hit)
    guard r == .success, var el = hit else { fail("hit test -> \(r.rawValue)") }
    print("hit: \(describe(el))")
    while let p = attr(el, kAXParentAttribute) {
        el = p as! AXUIElement
        print("  parent: \(describe(el))")
        if str(el, kAXRoleAttribute) == "AXApplication" { break }
    }
    if a.count > 5 { printed = 0; dump(hit!, 0, Int(a[5])!, 200) }
case "focused":
    guard a.count >= 3 else { fail("usage: focused <pid>") }
    // With a depth: also the focused element's subtree and its parent chain.
    if let v = attr(app(a[2]), kAXFocusedUIElementAttribute) {
        var el = v as! AXUIElement
        print(describe(el))
        if a.count > 3 {
            printed = 0; dump(el, 1, Int(a[3])!, a.count > 4 ? Int(a[4])! : 300)
            while let p = attr(el, kAXParentAttribute) {
                el = p as! AXUIElement
                print("  parent: \(describe(el)) [children: \(children(el).count)]")
                if str(el, kAXRoleAttribute) == "AXApplication" { break }
            }
        }
    } else { print("no focused element") }
case "frontmost":
    // Bring an app to the front through AX (AXFrontmost), then raise its first window.
    guard a.count >= 3 else { fail("usage: frontmost <pid>") }
    let root = app(a[2])
    let r = AXUIElementSetAttributeValue(root, kAXFrontmostAttribute as CFString, kCFBooleanTrue)
    if let w = (attr(root, kAXWindowsAttribute) as? [AXUIElement])?.first {
        AXUIElementPerformAction(w, kAXRaiseAction as CFString)
        AXUIElementSetAttributeValue(w, kAXMainAttribute as CFString, kCFBooleanTrue)
    }
    print("AXFrontmost -> \(r.rawValue); now frontmost=\(str(root, kAXFrontmostAttribute) ?? "?")")
case "activate":
    guard a.count >= 3, let pid = pid_t(a[2]), let ra = NSRunningApplication(processIdentifier: pid) else { fail("no app") }
    print(ra.activate(options: [.activateAllWindows]) ? "activated" : "activate-refused")
case "click":
    guard a.count >= 4, let x = Double(a[2]), let y = Double(a[3]) else { fail("usage: click x y") }
    click(x, y)
case "type":
    guard a.count >= 3 else { fail("usage: type <text>") }
    for ch in a[2] {
        let lower = Character(ch.lowercased())
        guard let k = keyCodes[lower] else { fail("no key code for \(ch)") }
        post(k, ch.isUppercase ? .maskShift : [])
    }
case "key":
    guard a.count >= 3 else { fail("usage: key <combo>") }
    combo(a[2])
case "tis-current":
    print(sid(TISCopyCurrentKeyboardInputSource().takeRetainedValue()))
case "tis-list":
    let all = a.count > 2 && a[2] == "all"
    let filter = a.count > 3 ? a[3] : ""
    for s in sources(includeAll: all) where filter.isEmpty || sid(s).contains(filter) {
        print("\(sid(s)) enabled=\(flag(s, kTISPropertyInputSourceIsEnabled)) selectable=\(flag(s, kTISPropertyInputSourceIsSelectCapable)) selected=\(flag(s, kTISPropertyInputSourceIsSelected)) category=\((prop(s, kTISPropertyInputSourceCategory) as? String) ?? "?")")
    }
case "tis-enable":
    guard a.count >= 3 else { fail("usage: tis-enable <id>") }
    check(TISEnableInputSource(source(a[2])), "enable \(a[2])")
case "tis-disable":
    guard a.count >= 3 else { fail("usage: tis-disable <id>") }
    check(TISDisableInputSource(source(a[2])), "disable \(a[2])")
case "tis-select":
    guard a.count >= 3 else { fail("usage: tis-select <id>") }
    check(TISSelectInputSource(source(a[2])), "select \(a[2])")
default:
    fail("unknown command \(a[1])")
}
