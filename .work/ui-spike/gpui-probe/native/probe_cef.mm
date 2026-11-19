// Spike only: one-day hosting probe. A tiny C API over CEF so a Rust GPUI app
// can put Chromium's live page view (an NSView) inside a GPUI window.
// Not production code: globals, one browser, minimal error handling.

#import <Cocoa/Cocoa.h>
#import <objc/runtime.h>
#import <objc/message.h>

#include <cstdio>
#include <cstdlib>
#include <string>

#include "include/cef_app.h"
#include "include/cef_application_mac.h"
#include "include/cef_browser.h"
#include "include/cef_client.h"
#include "include/cef_display_handler.h"
#include "include/cef_command_line.h"
#include "include/wrapper/cef_library_loader.h"

static void plog(const char* fmt, ...) {
  va_list args;
  va_start(args, fmt);
  fprintf(stderr, "[probe-cef] ");
  vfprintf(stderr, fmt, args);
  fprintf(stderr, "\n");
  va_end(args);
}

// ---------------------------------------------------------------------------
// SPIKE-ONLY WORKAROUND: CEF needs NSApp to implement CefAppProtocol
// (isHandlingSendEvent / setHandlingSendEvent: and a sendEvent: that wraps
// itself in CefScopedSendingEvent). GPUI registers its own NSApplication
// subclass, "GPUIApplication", which we do not own. We add the methods to that
// class at runtime. A real product would own the NSApplication subclass
// (fork GPUI's platform layer or upstream a hook).
// ---------------------------------------------------------------------------
static BOOL g_handling_send_event = NO;
static IMP g_super_send_event = nullptr;

static BOOL probe_isHandlingSendEvent(id, SEL) { return g_handling_send_event; }
static void probe_setHandlingSendEvent(id, SEL, BOOL value) { g_handling_send_event = value; }
static void probe_sendEvent(id self, SEL sel, NSEvent* event) {
  BOOL previous = g_handling_send_event;
  g_handling_send_event = YES;
  ((void (*)(id, SEL, NSEvent*))g_super_send_event)(self, sel, event);
  g_handling_send_event = previous;
}

extern "C" int probe_patch_app_class(void) {
  Class cls = objc_getClass("GPUIApplication");
  if (!cls) {
    plog("GPUIApplication class not found");
    return 0;
  }
  Protocol* cr_app = @protocol(CrAppProtocol);
  Protocol* cr_control = @protocol(CrAppControlProtocol);
  Protocol* cef_app = @protocol(CefAppProtocol);
  if (cr_app) class_addProtocol(cls, cr_app);
  if (cr_control) class_addProtocol(cls, cr_control);
  if (cef_app) class_addProtocol(cls, cef_app);
  class_addMethod(cls, @selector(isHandlingSendEvent), (IMP)probe_isHandlingSendEvent, "c@:");
  class_addMethod(cls, @selector(setHandlingSendEvent:), (IMP)probe_setHandlingSendEvent, "v@:c");
  // GPUIApplication does not override sendEvent:, so this adds an override
  // whose "super" is NSApplication's implementation.
  g_super_send_event = class_getMethodImplementation([NSApplication class], @selector(sendEvent:));
  BOOL added = class_addMethod(cls, @selector(sendEvent:), (IMP)probe_sendEvent, "v@:@");
  plog("patched GPUIApplication: protocols(cr=%d control=%d cef=%d) sendEvent added=%d",
       cr_app != nullptr, cr_control != nullptr, cef_app != nullptr, added);
  return added ? 1 : 0;
}

// ---------------------------------------------------------------------------
// External message pump, modelled on CEF's own cefclient
// (tests/shared/browser/main_message_loop_external_pump*.{cc,mm}): GPUI owns
// the NSApplication run loop, so CEF work is scheduled with NSTimers on it.
// cefclient caps every delay at 1000/30 ms. That cap is a 30 Hz heartbeat at
// rest; PROBE_PUMP_MAX_MS overrides it so its cost can be measured.
// ---------------------------------------------------------------------------
static int64_t g_max_delay_ms = 1000 / 30;
static NSTimer* g_timer = nil;
static bool g_pump_active = false;
static bool g_reentrancy = false;
static const int64_t kPlaceholder = INT32_MAX;

static void pump_schedule(int64_t delay_ms);

static void pump_kill_timer() {
  if (g_timer) {
    [g_timer invalidate];
    g_timer = nil;
  }
}

static void pump_do_work() {
  bool reentrant = false;
  if (g_pump_active) {
    g_reentrancy = true;
  } else {
    g_reentrancy = false;
    g_pump_active = true;
    CefDoMessageLoopWork();
    g_pump_active = false;
    reentrant = g_reentrancy;
  }
  if (reentrant) {
    pump_schedule(0);
  } else if (!g_timer) {
    pump_schedule(kPlaceholder);
  }
}

static void pump_set_timer(int64_t delay_ms) {
  g_timer = [NSTimer timerWithTimeInterval:delay_ms / 1000.0
                                   repeats:NO
                                     block:^(NSTimer*) {
                                       pump_kill_timer();
                                       pump_do_work();
                                     }];
  [[NSRunLoop currentRunLoop] addTimer:g_timer forMode:NSRunLoopCommonModes];
}

static void pump_schedule(int64_t delay_ms) {
  if (delay_ms == kPlaceholder && g_timer) return;
  pump_kill_timer();
  if (delay_ms <= 0) {
    pump_do_work();
  } else {
    if (delay_ms > g_max_delay_ms) delay_ms = g_max_delay_ms;
    pump_set_timer(delay_ms);
  }
}

// ---------------------------------------------------------------------------
// CEF app + client.
// ---------------------------------------------------------------------------
static NSView* g_pending_parent = nil;
// Spike fix, part 2: tell GPUI when the page takes keyboard focus, so GPUI
// can blur its own field. Deferred to the top of the run loop so it never
// runs inside a GPUI event dispatch.
typedef void (*probe_focus_cb)(void);
static probe_focus_cb g_page_focus_cb = nullptr;
extern "C" void probe_set_page_focus_callback(probe_focus_cb cb) { g_page_focus_cb = cb; }
static std::string g_pending_url;
static CefRefPtr<CefBrowser> g_browser;
static bool g_context_ready = false;

class ProbeClient : public CefClient, public CefLifeSpanHandler, public CefFocusHandler, public CefDisplayHandler {
 public:
  CefRefPtr<CefDisplayHandler> GetDisplayHandler() override { return this; }
  // The test page logs its key, click and focus events with console.log.
  bool OnConsoleMessage(CefRefPtr<CefBrowser>, cef_log_severity_t, const CefString& message,
                        const CefString&, int) override {
    plog("PAGE %s", message.ToString().c_str());
    return true;
  }
  CefRefPtr<CefLifeSpanHandler> GetLifeSpanHandler() override { return this; }
  CefRefPtr<CefFocusHandler> GetFocusHandler() override { return this; }
  void OnAfterCreated(CefRefPtr<CefBrowser> browser) override {
    g_browser = browser;
    plog("browser created id=%d", browser->GetIdentifier());
  }
  void OnBeforeClose(CefRefPtr<CefBrowser> browser) override {
    g_browser = nullptr;
    plog("browser closed");
  }
  void OnGotFocus(CefRefPtr<CefBrowser>) override {
    plog("FOCUS page got focus");
    if (g_page_focus_cb) dispatch_async(dispatch_get_main_queue(), ^{ g_page_focus_cb(); });
  }
  void OnTakeFocus(CefRefPtr<CefBrowser>, bool next) override { plog("FOCUS page gives focus away next=%d", next); }

 private:
  IMPLEMENT_REFCOUNTING(ProbeClient);
};

static void create_browser_now() {
  NSView* parent = g_pending_parent;
  if (!parent) return;
  g_pending_parent = nil;
  NSRect b = parent.bounds;
  CefWindowInfo info;
  info.SetAsChild((__bridge CefWindowHandle)parent,
                  CefRect(0, 0, (int)b.size.width, (int)b.size.height));
  // Alloy style: the runtime style whose idle numbers are in
  // REPORT-open-items.md section 2 (0 frames, 0 display wakeups at rest).
  info.runtime_style = CEF_RUNTIME_STYLE_ALLOY;
  CefBrowserSettings settings;
  CefRefPtr<CefBrowser> browser =
      CefBrowserHost::CreateBrowserSync(info, new ProbeClient(), g_pending_url, settings, nullptr, nullptr);
  if (!browser) {
    plog("CreateBrowserSync failed");
    return;
  }
  g_browser = browser;
  NSView* view = (__bridge NSView*)browser->GetHost()->GetWindowHandle();
  view.autoresizingMask = NSViewWidthSizable | NSViewHeightSizable;
  view.frame = parent.bounds;
  plog("browser view %s %p in parent %s %p frame=%.0fx%.0f", object_getClassName(view), view,
       object_getClassName(parent), parent, b.size.width, b.size.height);
}

class ProbeApp : public CefApp, public CefBrowserProcessHandler {
 public:
  CefRefPtr<CefBrowserProcessHandler> GetBrowserProcessHandler() override { return this; }
  void OnContextInitialized() override {
    g_context_ready = true;
    plog("context initialized");
    create_browser_now();
  }
  void OnScheduleMessagePumpWork(int64_t delay_ms) override {
    // Called on any thread. Hop to the main thread.
    dispatch_async(dispatch_get_main_queue(), ^{
      pump_schedule(delay_ms);
    });
  }

 private:
  IMPLEMENT_REFCOUNTING(ProbeApp);
};

static CefScopedLibraryLoader* g_loader = nullptr;
static CefRefPtr<ProbeApp> g_app;

// argv is passed straight through to CEF, so Chromium switches work
// (frames.py and measure.py rely on that).
extern "C" int probe_cef_init(int argc, char** argv) {
  if (const char* max_ms = getenv("PROBE_PUMP_MAX_MS")) {
    g_max_delay_ms = atoll(max_ms);
  }
  g_loader = new CefScopedLibraryLoader();
  if (!g_loader->LoadInMain()) {
    plog("CEF framework load failed");
    return 0;
  }
  CefMainArgs main_args(argc, argv);
  CefRefPtr<CefCommandLine> command_line = CefCommandLine::CreateCommandLine();
  command_line->InitFromArgv(argc, argv);

  CefSettings settings;
  settings.external_message_pump = true;
  // Every run gets a fresh profile folder. Never the shared default
  // "~/Library/Application Support/CEF/User Data", which another app owns.
  // frames.py and measure.py pass --user-data-dir=<their temp folder>; honour it.
  std::string root;
  if (command_line->HasSwitch("user-data-dir")) {
    root = command_line->GetSwitchValue("user-data-dir").ToString();
  } else {
    char tmpl[] = "/tmp/gpui-probe-cef-XXXXXX";
    root = mkdtemp(tmpl);
  }
  char resolved[PATH_MAX];
  if (realpath(root.c_str(), resolved)) root = resolved;
  CefString(&settings.root_cache_path).FromString(root);
  CefString(&settings.cache_path).FromString(root + "/default");

  // Use the already-built cefsimple helper apps, copied into our bundle's
  // Contents/Frameworks by bundle.sh.
  NSString* helper = [[NSBundle mainBundle].bundlePath
      stringByAppendingPathComponent:@"Contents/Frameworks/cefsimple Helper.app/Contents/MacOS/cefsimple Helper"];
  CefString(&settings.browser_subprocess_path).FromString(helper.UTF8String);
  plog("root_cache_path=%s helper=%s pump_max_ms=%lld", root.c_str(), helper.UTF8String,
       (long long)g_max_delay_ms);

  g_app = new ProbeApp();
  if (!CefInitialize(main_args, settings, g_app.get(), nullptr)) {
    plog("CefInitialize failed exit=%d", CefGetExitCode());
    return 0;
  }
  plog("CefInitialize ok");
  return 1;
}

extern "C" void probe_cef_create_browser(void* parent_view, const char* url) {
  g_pending_parent = (__bridge NSView*)parent_view;
  g_pending_url = url;
  if (g_context_ready) create_browser_now();
}

extern "C" void probe_cef_shutdown(void) {
  if (g_browser) g_browser->GetHost()->CloseBrowser(true);
  pump_kill_timer();
  for (int i = 0; i < 20 && g_browser; i++) CefDoMessageLoopWork();
  CefShutdown();
  plog("CefShutdown done");
}

extern "C" void probe_cef_set_focus(int focus) {
  if (g_browser) g_browser->GetHost()->SetFocus(focus != 0);
}

// ---------------------------------------------------------------------------
// Small AppKit helpers so the Rust side stays short.
// ---------------------------------------------------------------------------

// A plain container view, added as a subview of `parent` (route 2).
extern "C" void* probe_make_container(void* parent) {
  NSView* p = (__bridge NSView*)parent;
  NSView* v = [[NSView alloc] initWithFrame:NSMakeRect(0, 0, 10, 10)];
  v.wantsLayer = YES;
  [p addSubview:v];
  return (__bridge_retained void*)v;
}

// Frame in top-left coordinates of the superview (logical points).
extern "C" void probe_view_set_frame_top_left(void* view, double x, double y, double w, double h) {
  NSView* v = (__bridge NSView*)view;
  NSView* s = v.superview;
  double top = s.isFlipped ? y : s.bounds.size.height - y - h;
  NSRect f = NSMakeRect(x, top, w, h);
  if (!NSEqualRects(v.frame, f)) v.frame = f;
}

static const char* responder_name(NSResponder* r) {
  return r ? object_getClassName(r) : "nil";
}

// Spike fix for focus hand-back: make the GPUI view first responder.
extern "C" int probe_make_first_responder(void* view) {
  NSView* v = (__bridge NSView*)view;
  NSResponder* before = v.window.firstResponder;
  BOOL ok = [v.window makeFirstResponder:v];
  plog("FOCUS makeFirstResponder(%s) ok=%d before=%s after=%s", object_getClassName(v), ok,
       responder_name(before), responder_name(v.window.firstResponder));
  return ok;
}

extern "C" void probe_log_first_responder(void* view, const char* tag) {
  NSView* v = (__bridge NSView*)view;
  plog("FOCUS [%s] window first responder = %s", tag, responder_name(v.window.firstResponder));
}

// The NSWindow of a view, for placing the route-2 popup window.
extern "C" void probe_add_child_window(void* parent_view, void* child_view) {
  NSWindow* parent = ((__bridge NSView*)parent_view).window;
  NSWindow* child = ((__bridge NSView*)child_view).window;
  if (parent && child && child.parentWindow != parent) {
    [parent addChildWindow:child ordered:NSWindowAbove];
    plog("popup window %p made child of %p", child, parent);
  }
}

// ---------------------------------------------------------------------------
// In-app input driver (spike only). macOS would not let any app come to the
// front while the founder was typing (even Calculator launched with `open`
// stayed behind), so real keystrokes from System Events would have gone into
// the founder's app. Instead the probe builds real NSEvents and hands them to
// [NSApp sendEvent:], the same entry point the window server's events take.
// From there AppKit's normal routing runs: GPUIApplication -> NSWindow
// sendEvent: (GPUI Fast's override) -> hitTest -> first responder.
// What this skips: the window server and app activation.
//
// Script: steps separated by ';'
//   wait MS | click X Y | type TEXT | shot NAME | resize W H | activate | front | fr TAG | quit
// X/Y are logical points from the main window content's top-left.
// ---------------------------------------------------------------------------
static NSWindow* g_main_window = nil;
static NSArray<NSString*>* g_steps = nil;
static NSUInteger g_step = 0;

// Front-to-back over all our windows, panels included (orderedWindows skips
// panels, and the route-2 popup is a GPUI PopUp panel).
static NSWindow* window_at_screen_point(NSPoint p) {
  for (NSNumber* number in [NSWindow windowNumbersWithOptions:0]) {
    NSWindow* w = [NSApp windowWithWindowNumber:number.integerValue];
    if (w && w.isVisible && NSPointInRect(p, w.frame)) return w;
  }
  return nil;
}

static int g_activate_tries = 0;

static void send_mouse(NSEventType type, NSWindow* w, NSPoint in_window) {
  NSEvent* e = [NSEvent mouseEventWithType:type location:in_window modifierFlags:0
                                 timestamp:[NSProcessInfo processInfo].systemUptime
                              windowNumber:w.windowNumber context:nil eventNumber:0
                                clickCount:1 pressure:(type == NSEventTypeLeftMouseDown ? 1.0 : 0.0)];
  [NSApp sendEvent:e];
}

static void do_click(double x, double y) {
  NSWindow* main = g_main_window;
  NSRect content = [main contentRectForFrameRect:main.frame];
  NSPoint screen = NSMakePoint(content.origin.x + x, content.origin.y + content.size.height - y);
  NSWindow* w = window_at_screen_point(screen);
  if (!w) { plog("DRIVE click %.0f,%.0f: no window of ours there", x, y); return; }
  NSPoint in_window = [w convertPointFromScreen:screen];
  NSView* hit = [w.contentView.superview hitTest:in_window];
  plog("DRIVE click %.0f,%.0f -> window %ld (%s) hit=%s", x, y, (long)w.windowNumber,
       w == main ? "main" : "other", hit ? object_getClassName(hit) : "nil");
  send_mouse(NSEventTypeLeftMouseDown, w, in_window);
  send_mouse(NSEventTypeLeftMouseUp, w, in_window);
}

static void do_type(NSString* text) {
  NSWindow* key = NSApp.keyWindow ?: g_main_window;
  plog("DRIVE type \"%s\" into window %ld first responder=%s", text.UTF8String, (long)key.windowNumber,
       responder_name(key.firstResponder));
  for (NSUInteger i = 0; i < text.length; i++) {
    NSString* ch = [text substringWithRange:NSMakeRange(i, 1)];
    for (NSEventType type : {NSEventTypeKeyDown, NSEventTypeKeyUp}) {
      NSEvent* e = [NSEvent keyEventWithType:type location:NSZeroPoint modifierFlags:0
                                   timestamp:[NSProcessInfo processInfo].systemUptime
                                windowNumber:key.windowNumber context:nil characters:ch
                 charactersIgnoringModifiers:ch isARepeat:NO keyCode:0];
      [NSApp sendEvent:e];
    }
  }
}

static void run_next_step();

static void schedule_next(double delay_s) {
  dispatch_after(dispatch_time(DISPATCH_TIME_NOW, (int64_t)(delay_s * NSEC_PER_SEC)),
                 dispatch_get_main_queue(), ^{ run_next_step(); });
}

static void run_next_step() {
  if (g_step >= g_steps.count) { plog("DRIVE done"); return; }
  NSString* step = [g_steps[g_step++] stringByTrimmingCharactersInSet:NSCharacterSet.whitespaceCharacterSet];
  NSArray<NSString*>* parts = [step componentsSeparatedByString:@" "];
  NSString* cmd = parts.firstObject;
  double delay = 0.4;
  if ([cmd isEqualToString:@"wait"]) {
    delay = parts[1].doubleValue / 1000.0;
  } else if ([cmd isEqualToString:@"click"]) {
    do_click(parts[1].doubleValue, parts[2].doubleValue);
  } else if ([cmd isEqualToString:@"type"]) {
    do_type([step substringFromIndex:5]);
  } else if ([cmd isEqualToString:@"shot"]) {
    // The harness watches for this line and captures the window.
    plog("SHOT %s window=%ld", parts[1].UTF8String, (long)g_main_window.windowNumber);
    delay = 2.0;
  } else if ([cmd isEqualToString:@"resize"]) {
    NSRect f = g_main_window.frame;
    double w = parts[1].doubleValue, h = parts[2].doubleValue;
    [g_main_window setFrame:NSMakeRect(f.origin.x, f.origin.y + f.size.height - h, w, h) display:YES];
    plog("DRIVE resize to %.0fx%.0f", w, h);
    delay = 1.0;
  } else if ([cmd isEqualToString:@"activate"]) {
    // macOS refuses activation while the person types in another app; retry.
    [NSApp activateIgnoringOtherApps:YES];
    [g_main_window makeKeyAndOrderFront:nil];
    bool ok = NSApp.isActive && g_main_window.isKeyWindow;
    if (!ok && ++g_activate_tries < 40) {
      g_step--;  // run this step again
      delay = 0.5;
    } else {
      plog("DRIVE activate: app active=%d main key=%d after %d tries", NSApp.isActive,
           g_main_window.isKeyWindow, g_activate_tries + 1);
      g_activate_tries = 0;
    }
  } else if ([cmd isEqualToString:@"front"]) {
    // Puts our window above other apps' windows without activating the app,
    // so a plain screen capture shows exactly what the window server stacks.
    [g_main_window orderFrontRegardless];
    for (NSWindow* child in g_main_window.childWindows) [child orderFrontRegardless];
    plog("DRIVE front (orderFrontRegardless)");
  } else if ([cmd isEqualToString:@"fr"]) {
    plog("FOCUS [%s] first responder=%s app active=%d main key=%d", parts[1].UTF8String,
         responder_name(g_main_window.firstResponder), NSApp.isActive, g_main_window.isKeyWindow);
  } else if ([cmd isEqualToString:@"quit"]) {
    [NSApp terminate:nil];
    return;
  }
  schedule_next(delay);
}

extern "C" void probe_drive(void* gpui_view, const char* script) {
  g_main_window = ((__bridge NSView*)gpui_view).window;
  g_steps = [[NSString stringWithUTF8String:script] componentsSeparatedByString:@";"];
  g_step = 0;
  plog("DRIVE start: %lu steps", (unsigned long)g_steps.count);
  schedule_next(0.1);
}
