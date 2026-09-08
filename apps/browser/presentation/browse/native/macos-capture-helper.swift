import AppKit
import ApplicationServices
import Foundation

func fail(_ message: String) -> Never {
  FileHandle.standardError.write(Data((message + "\n").utf8))
  exit(1)
}

func emit(_ value: Any) {
  guard JSONSerialization.isValidJSONObject(value),
        let data = try? JSONSerialization.data(withJSONObject: value, options: [.sortedKeys]) else {
    fail("native helper could not encode JSON")
  }
  FileHandle.standardOutput.write(data)
  FileHandle.standardOutput.write(Data("\n".utf8))
}

func requireAccessibility() {
  guard AXIsProcessTrusted() else {
    fail("Accessibility authorization is required for the capture terminal in System Settings > Privacy & Security > Accessibility")
  }
}

// The browser's own child windows (download bubble, permission bubbles, menus) are layer-0 CGWindows owned by the same PID and
// sit in front of the browser window in CGWindowList order. The window under test is the focused Accessibility window; bind the
// CGWindow whose bounds equal it, exactly as finalization later cross-checks AXWindow against CGWindow.
func focusedWindowBounds(pid: pid_t) -> CGRect {
  let application = AXUIElementCreateApplication(pid)
  guard let value = attribute(application, kAXFocusedWindowAttribute as CFString), CFGetTypeID(value) == AXUIElementGetTypeID(),
        let bounds = rectangle(value as! AXUIElement), let x = bounds["x"], let y = bounds["y"], let width = bounds["width"], let height = bounds["height"], width > 0, height > 0 else {
    fail("focused Accessibility window unavailable for window binding of PID \(pid)")
  }
  return CGRect(x: x, y: y, width: width, height: height)
}

func cgBounds(_ row: [String: Any]) -> CGRect? {
  guard let raw = row[kCGWindowBounds as String] as? [String: Any], let x = raw["X"] as? Double, let y = raw["Y"] as? Double, let width = raw["Width"] as? Double, let height = raw["Height"] as? Double else { return nil }
  return CGRect(x: x, y: y, width: width, height: height)
}

func windowBinding(pid: pid_t) -> [String: Any] {
  guard let frontmost = NSWorkspace.shared.frontmostApplication else { fail("frontmost application unavailable") }
  let focused = focusedWindowBounds(pid: pid)
  let options: CGWindowListOption = [.optionOnScreenOnly, .excludeDesktopElements]
  guard let rows = CGWindowListCopyWindowInfo(options, kCGNullWindowID) as? [[String: Any]] else { fail("window list unavailable") }
  let candidates = rows.filter { ($0[kCGWindowOwnerPID as String] as? Int32) == pid && ($0[kCGWindowLayer as String] as? Int) == 0 && cgBounds($0) == focused }
  guard candidates.count == 1, let row = candidates.first,
        let number = row[kCGWindowNumber as String] as? Int,
        let ownerPID = row[kCGWindowOwnerPID as String] as? Int32,
        let windowBounds = cgBounds(row) else {
    fail("no visible layer-zero browser window belongs to PID \(pid) with the focused Accessibility window bounds \(Int(focused.minX)),\(Int(focused.minY)) \(Int(focused.width))x\(Int(focused.height)) (\(candidates.count) candidates)")
  }
  let x = windowBounds.minX, y = windowBounds.minY, width = windowBounds.width, height = windowBounds.height
  var displayCount: UInt32 = 0
  guard CGGetActiveDisplayList(0, nil, &displayCount) == .success, displayCount > 0 else { fail("active display list unavailable") }
  var displays = [CGDirectDisplayID](repeating: 0, count: Int(displayCount))
  guard CGGetActiveDisplayList(displayCount, &displays, &displayCount) == .success else { fail("active displays unavailable") }
  let intersectionArea = { (displayID: CGDirectDisplayID) -> CGFloat in
    let intersection = CGDisplayBounds(displayID).intersection(windowBounds)
    return intersection.isNull ? 0 : intersection.width * intersection.height
  }
  guard let displayID = displays.prefix(Int(displayCount)).max(by: { intersectionArea($0) < intersectionArea($1) }),
        intersectionArea(displayID) > 0,
        let screen = NSScreen.screens.first(where: { ($0.deviceDescription[NSDeviceDescriptionKey("NSScreenNumber")] as? NSNumber)?.uint32Value == displayID }) else {
    fail("display containing browser window unavailable")
  }
  let displayBounds = CGDisplayBounds(displayID)
  return ["frontmost_pid": Int(frontmost.processIdentifier), "window_id": number,
          "window_owner_pid": Int(ownerPID), "bounds": ["x": x, "y": y, "width": width, "height": height],
          "display": ["id": String(displayID), "backing_scale_factor": screen.backingScaleFactor,
                      "frame_points": ["x": displayBounds.origin.x, "y": displayBounds.origin.y,
                                       "width": displayBounds.width, "height": displayBounds.height]]]
}

func keyWindowState(pid: pid_t) -> [String: Any] {
  let application = AXUIElementCreateApplication(pid)
  let frontmostPid = NSWorkspace.shared.frontmostApplication?.processIdentifier ?? -1
  var windowFocused: Any = NSNull()
  var windowMain: Any = NSNull()
  var windowTitle: Any = NSNull()
  var windowPresent = false
  if let value = attribute(application, kAXFocusedWindowAttribute as CFString), CFGetTypeID(value) == AXUIElementGetTypeID() {
    let window = value as! AXUIElement
    windowPresent = true
    windowFocused = booleanAttribute(window, kAXFocusedAttribute as CFString)
    windowMain = booleanAttribute(window, kAXMainAttribute as CFString)
    windowTitle = stringAttribute(window, kAXTitleAttribute as CFString) ?? NSNull()
  }
  var focusedRole: Any = NSNull()
  var focusedPresent = false
  if let value = attribute(application, kAXFocusedUIElementAttribute as CFString), CFGetTypeID(value) == AXUIElementGetTypeID() {
    focusedPresent = true
    focusedRole = stringAttribute(value as! AXUIElement, kAXRoleAttribute as CFString) ?? NSNull()
  }
  return ["frontmost_pid": Int(frontmostPid), "app_is_frontmost": frontmostPid == pid,
          "focused_window_present": windowPresent, "focused_window_focused": windowFocused,
          "focused_window_main": windowMain, "focused_window_title": windowTitle,
          "focused_element_present": focusedPresent, "focused_element_role": focusedRole,
          "key": frontmostPid == pid && windowPresent && focusedPresent]
}

// Chromium drops a `postToPid` key-down about a third of the time when its key-up is posted
// with no gap (measured 2026-09-05: 6/10 Cmd-L and 7/10 text inserts landed at 0 ms, 10/10 at 20 ms).
let keyReleaseGapMicroseconds: UInt32 = 20_000
let keyCodes: [String: CGKeyCode] = ["l": 37, "r": 15, "t": 17, "w": 13, "[": 33, "]": 30, "tab": 48, "return": 36, ",": 43]

func dispatch(pid: pid_t, kind: String, input: [String: Any]) -> [String: Any] {
  requireAccessibility()
  _ = windowBinding(pid: pid)
  let keyState = keyWindowState(pid: pid)
  guard (keyState["app_is_frontmost"] as? Bool) == true else {
    return ["status": "not-dispatched", "reason": "target application is not frontmost at post time", "key_window": keyState]
  }
  let post = { (event: CGEvent) in event.postToPid(pid) }
  if kind == "insert-text" {
    guard let text = input["text"] as? String else { fail("insert-text requires text") }
    let units = Array(text.utf16)
    guard let down = CGEvent(keyboardEventSource: nil, virtualKey: 0, keyDown: true),
          let up = CGEvent(keyboardEventSource: nil, virtualKey: 0, keyDown: false) else { fail("cannot create text event") }
    down.keyboardSetUnicodeString(stringLength: units.count, unicodeString: units)
    up.keyboardSetUnicodeString(stringLength: units.count, unicodeString: units)
    post(down); usleep(keyReleaseGapMicroseconds); post(up)
    return ["status": "dispatched", "key_window": keyState]
  }
  guard let key = input["key"] as? String, let code = keyCodes[key] else { fail("unsupported key input") }
  var flags: CGEventFlags = []
  for modifier in input["modifiers"] as? [String] ?? [] {
    if modifier == "command" { flags.insert(.maskCommand) }
    else if modifier == "control" { flags.insert(.maskControl) }
    else { fail("unsupported key modifier") }
  }
  guard let down = CGEvent(keyboardEventSource: nil, virtualKey: code, keyDown: true),
        let up = CGEvent(keyboardEventSource: nil, virtualKey: code, keyDown: false) else { fail("cannot create key event") }
  down.flags = flags; up.flags = flags; post(down); usleep(keyReleaseGapMicroseconds); post(up)
  return ["status": "dispatched", "key_window": keyState]
}

func stringAttribute(_ element: AXUIElement, _ attribute: CFString) -> String? {
  var value: CFTypeRef?; guard AXUIElementCopyAttributeValue(element, attribute, &value) == .success else { return nil }
  return value as? String
}

func attribute(_ element: AXUIElement, _ name: CFString) -> CFTypeRef? {
  var value: CFTypeRef?
  return AXUIElementCopyAttributeValue(element, name, &value) == .success ? value : nil
}

func rectangle(_ element: AXUIElement) -> [String: CGFloat]? {
  guard let positionValue = attribute(element, kAXPositionAttribute as CFString), CFGetTypeID(positionValue) == AXValueGetTypeID(),
        let sizeValue = attribute(element, kAXSizeAttribute as CFString), CFGetTypeID(sizeValue) == AXValueGetTypeID() else { return nil }
  let position = positionValue as! AXValue; let size = sizeValue as! AXValue
  var point = CGPoint.zero; var dimensions = CGSize.zero
  guard AXValueGetType(position) == .cgPoint, AXValueGetValue(position, .cgPoint, &point),
        AXValueGetType(size) == .cgSize, AXValueGetValue(size, .cgSize, &dimensions) else { return nil }
  return ["x": point.x, "y": point.y, "width": dimensions.width, "height": dimensions.height]
}

func booleanAttribute(_ element: AXUIElement, _ name: CFString) -> Any {
  guard let value = attribute(element, name) else { return NSNull() }
  return (value as? NSNumber)?.boolValue ?? NSNull()
}

func scalarAttribute(_ element: AXUIElement, _ name: CFString) -> Any {
  guard let value = attribute(element, name) else { return NSNull() }
  if let string = value as? String { return string }
  if let number = value as? NSNumber { return number }
  return NSNull()
}

func children(_ element: AXUIElement) -> [AXUIElement] {
  guard let value = attribute(element, kAXChildrenAttribute as CFString) else { return [] }
  guard let children = value as? [AXUIElement] else { fail("Accessibility children authority malformed") }
  return children
}

func visibility(_ element: AXUIElement, clippedTo window: CGRect) -> Bool {
  if let hidden = attribute(element, kAXHiddenAttribute as CFString) {
    guard let number = hidden as? NSNumber else { fail("Accessibility hidden authority malformed") }
    return !number.boolValue
  }
  if let visible = attribute(element, "AXVisible" as CFString) {
    guard let number = visible as? NSNumber else { fail("Accessibility visible authority malformed") }
    return number.boolValue
  }
  guard let bounds = rectangle(element),
        let x = bounds["x"], let y = bounds["y"], let width = bounds["width"], let height = bounds["height"] else {
    fail("Accessibility visibility authority unavailable")
  }
  return width > 0 && height > 0 && window.intersects(CGRect(x: x, y: y, width: width, height: height))
}

func snapshot(_ element: AXUIElement, clippedTo window: CGRect, depth: Int = 0) -> [String: Any] {
  guard depth < 40, let role = stringAttribute(element, kAXRoleAttribute as CFString) else { fail("Accessibility role/depth authority unavailable") }
  let name = stringAttribute(element, kAXTitleAttribute as CFString) ?? stringAttribute(element, kAXDescriptionAttribute as CFString)
  return ["role": role,
          "identifier": stringAttribute(element, kAXIdentifierAttribute as CFString) ?? NSNull(),
          "name": name ?? NSNull(), "bounds_points": rectangle(element) ?? NSNull(), "visible": visibility(element, clippedTo: window),
          "enabled": booleanAttribute(element, kAXEnabledAttribute as CFString),
          "focused": booleanAttribute(element, kAXFocusedAttribute as CFString),
          "value": scalarAttribute(element, kAXValueAttribute as CFString),
          "children": children(element).map { snapshot($0, clippedTo: window, depth: depth + 1) }]
}

// Chromium builds the renderer accessibility tree (AXWebArea and below) only after an assistive-technology client announces
// itself; until then the content view has no AX children. Chrome listens for the app-level AXEnhancedUserInterface flag that
// VoiceOver sets. This is observer-side: the subject's launch arguments, processes, and network are untouched.
let rendererAccessibilityTimeoutSeconds: TimeInterval = 5
let rendererAccessibilityPollMicroseconds: UInt32 = 50_000

func enableRendererAccessibility(_ application: AXUIElement) -> [String: Any] {
  let name = "AXEnhancedUserInterface" as CFString
  let setStatus = AXUIElementSetAttributeValue(application, name, kCFBooleanTrue)
  var value: CFTypeRef?
  let readStatus = AXUIElementCopyAttributeValue(application, name, &value)
  return ["attribute": "AXEnhancedUserInterface", "set_status": Int(setStatus.rawValue), "read_status": Int(readStatus.rawValue), "value": (value as? NSNumber)?.boolValue ?? NSNull()]
}

func containsWebArea(_ node: [String: Any]) -> Bool {
  if node["role"] as? String == "AXWebArea" { return true }
  return ((node["children"] as? [[String: Any]]) ?? []).contains(where: containsWebArea)
}

func focusedWindowSnapshot(_ application: AXUIElement) -> [String: Any] {
  guard let value = attribute(application, kAXFocusedWindowAttribute as CFString), CFGetTypeID(value) == AXUIElementGetTypeID() else { fail("focused Accessibility window unavailable") }
  let window = value as! AXUIElement
  guard let bounds = rectangle(window), let x = bounds["x"], let y = bounds["y"], let width = bounds["width"], let height = bounds["height"], width > 0, height > 0 else { fail("focused Accessibility window bounds unavailable") }
  return snapshot(window, clippedTo: CGRect(x: x, y: y, width: width, height: height))
}

func accessibilitySnapshot(pid: pid_t) -> [String: Any] {
  let application = AXUIElementCreateApplication(pid)
  var renderer = enableRendererAccessibility(application)
  let started = Date(); let deadline = started.addingTimeInterval(rendererAccessibilityTimeoutSeconds)
  while true {
    let tree = focusedWindowSnapshot(application)
    if containsWebArea(tree) || Date() >= deadline {
      renderer["web_area_present"] = containsWebArea(tree); renderer["waited_ms"] = Int(Date().timeIntervalSince(started) * 1000)
      return ["pid": Int(pid), "renderer_accessibility": renderer, "tree": tree]
    }
    usleep(rendererAccessibilityPollMicroseconds)
  }
}

func imageMetadata(path: String) -> [String: Any] {
  guard let data = try? Data(contentsOf: URL(fileURLWithPath: path)), let image = NSBitmapImageRep(data: data), image.pixelsWide > 0, image.pixelsHigh > 0 else { fail("screenshot image metadata unavailable") }
  return ["pixel_width": image.pixelsWide, "pixel_height": image.pixelsHigh]
}

let arguments = CommandLine.arguments
guard arguments.count >= 2 else { fail("usage: macos-capture-helper <binding|key-state|action|accessibility> <pid> [kind input-json] | image-metadata <path>") }
if arguments[1] == "preflight" {
  guard arguments.count == 2 else { fail("preflight does not accept arguments") }
  emit(["accessibility": AXIsProcessTrusted(), "screen_recording": CGPreflightScreenCaptureAccess()]); exit(0)
}
if arguments[1] == "image-metadata" {
  guard arguments.count == 3 else { fail("image-metadata requires one path") }
  emit(imageMetadata(path: arguments[2])); exit(0)
}
guard arguments.count >= 3, let pid = pid_t(arguments[2]), pid > 0 else { fail("binding/key-state/action/accessibility/process-session requires a PID") }
switch arguments[1] {
case "process-session":
  let sessionID = getsid(pid)
  guard sessionID > 0 else { fail("process session authority unavailable") }
  emit(["sid": Int(sessionID)])
case "activate":
  guard let application = NSRunningApplication(processIdentifier: pid),
        application.activate(options: [.activateAllWindows]) else { fail("browser activation failed") }
  emit(["status": "activated"])
case "binding": requireAccessibility(); emit(windowBinding(pid: pid))
case "key-state": requireAccessibility(); emit(keyWindowState(pid: pid))
case "action":
  guard arguments.count == 5, let data = arguments[4].data(using: .utf8),
        let input = try? JSONSerialization.jsonObject(with: data) as? [String: Any] else { fail("invalid action arguments") }
  emit(dispatch(pid: pid, kind: arguments[3], input: input))
case "accessibility": requireAccessibility(); emit(accessibilitySnapshot(pid: pid))
default: fail("unknown native helper command")
}
