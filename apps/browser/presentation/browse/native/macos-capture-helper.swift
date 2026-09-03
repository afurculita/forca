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

func windowBinding(pid: pid_t) -> [String: Any] {
  guard let frontmost = NSWorkspace.shared.frontmostApplication else { fail("frontmost application unavailable") }
  let options: CGWindowListOption = [.optionOnScreenOnly, .excludeDesktopElements]
  guard let rows = CGWindowListCopyWindowInfo(options, kCGNullWindowID) as? [[String: Any]],
        let row = rows.first(where: { ($0[kCGWindowOwnerPID as String] as? Int32) == pid && ($0[kCGWindowLayer as String] as? Int) == 0 }),
        let number = row[kCGWindowNumber as String] as? Int,
        let ownerPID = row[kCGWindowOwnerPID as String] as? Int32,
        let rawBounds = row[kCGWindowBounds as String] as? [String: Any],
        let x = rawBounds["X"] as? Double, let y = rawBounds["Y"] as? Double,
        let width = rawBounds["Width"] as? Double, let height = rawBounds["Height"] as? Double else {
    fail("no visible layer-zero browser window belongs to PID \(pid)")
  }
  let windowBounds = CGRect(x: x, y: y, width: width, height: height)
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

let keyCodes: [String: CGKeyCode] = ["l": 37, "r": 15, "t": 17, "w": 13, "[": 33, "]": 30, "tab": 48, "return": 36, ",": 43]

func dispatch(pid: pid_t, kind: String, input: [String: Any]) {
  requireAccessibility()
  _ = windowBinding(pid: pid)
  if kind == "insert-text" {
    guard let text = input["text"] as? String else { fail("insert-text requires text") }
    let units = Array(text.utf16)
    guard let down = CGEvent(keyboardEventSource: nil, virtualKey: 0, keyDown: true),
          let up = CGEvent(keyboardEventSource: nil, virtualKey: 0, keyDown: false) else { fail("cannot create text event") }
    down.keyboardSetUnicodeString(stringLength: units.count, unicodeString: units)
    up.keyboardSetUnicodeString(stringLength: units.count, unicodeString: units)
    down.postToPid(pid); up.postToPid(pid); return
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
  down.flags = flags; up.flags = flags; down.postToPid(pid); up.postToPid(pid)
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

func accessibilitySnapshot(pid: pid_t) -> [String: Any] {
  let application = AXUIElementCreateApplication(pid)
  guard let value = attribute(application, kAXFocusedWindowAttribute as CFString), CFGetTypeID(value) == AXUIElementGetTypeID() else { fail("focused Accessibility window unavailable") }
  let window = value as! AXUIElement
  guard let bounds = rectangle(window), let x = bounds["x"], let y = bounds["y"], let width = bounds["width"], let height = bounds["height"], width > 0, height > 0 else { fail("focused Accessibility window bounds unavailable") }
  return ["pid": Int(pid), "tree": snapshot(window, clippedTo: CGRect(x: x, y: y, width: width, height: height))]
}

func imageMetadata(path: String) -> [String: Any] {
  guard let data = try? Data(contentsOf: URL(fileURLWithPath: path)), let image = NSBitmapImageRep(data: data), image.pixelsWide > 0, image.pixelsHigh > 0 else { fail("screenshot image metadata unavailable") }
  return ["pixel_width": image.pixelsWide, "pixel_height": image.pixelsHigh]
}

let arguments = CommandLine.arguments
guard arguments.count >= 2 else { fail("usage: macos-capture-helper <binding|action|accessibility> <pid> [kind input-json] | image-metadata <path>") }
if arguments[1] == "preflight" {
  guard arguments.count == 2 else { fail("preflight does not accept arguments") }
  emit(["accessibility": AXIsProcessTrusted(), "screen_recording": CGPreflightScreenCaptureAccess()]); exit(0)
}
if arguments[1] == "image-metadata" {
  guard arguments.count == 3 else { fail("image-metadata requires one path") }
  emit(imageMetadata(path: arguments[2])); exit(0)
}
guard arguments.count >= 3, let pid = pid_t(arguments[2]), pid > 0 else { fail("binding/action/accessibility/process-session requires a PID") }
switch arguments[1] {
case "process-session":
  let sessionID = getsid(pid)
  guard sessionID > 0 else { fail("process session authority unavailable") }
  emit(["sid": Int(sessionID)])
case "activate":
  guard let application = NSRunningApplication(processIdentifier: pid),
        application.activate(options: [.activateAllWindows]) else { fail("browser activation failed") }
  emit(["status": "activated"])
case "binding": emit(windowBinding(pid: pid))
case "action":
  guard arguments.count == 5, let data = arguments[4].data(using: .utf8),
        let input = try? JSONSerialization.jsonObject(with: data) as? [String: Any] else { fail("invalid action arguments") }
  dispatch(pid: pid, kind: arguments[3], input: input); emit(["status": "dispatched"])
case "accessibility": requireAccessibility(); emit(accessibilitySnapshot(pid: pid))
default: fail("unknown native helper command")
}
