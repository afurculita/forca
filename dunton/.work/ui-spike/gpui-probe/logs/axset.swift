import ApplicationServices
let pid = pid_t(CommandLine.arguments[1])!
let app = AXUIElementCreateApplication(pid)
for name in ["AXManualAccessibility", "AXEnhancedUserInterface"] {
  var s: DarwinBoolean = false
  AXUIElementIsAttributeSettable(app, name as CFString, &s)
  print(name, "settable=\(s.boolValue)")
}
