import ApplicationServices
let pid = pid_t(CommandLine.arguments[1])!
let on = CommandLine.arguments[2] == "1"
let app = AXUIElementCreateApplication(pid)
let r = AXUIElementSetAttributeValue(app, "AXEnhancedUserInterface" as CFString, (on ? kCFBooleanTrue : kCFBooleanFalse)!)
print("set AXEnhancedUserInterface=\(on) -> \(r.rawValue)")
