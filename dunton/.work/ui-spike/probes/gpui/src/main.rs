//! GPUI hosting probe for Dunton. A WKWebView stands in for Chromium's page NSView.
//! The app runs a scripted test, logs results to stdout, takes screenshots, then quits.

use std::{
    cell::{Cell, RefCell},
    io::Write,
    process::Command,
    rc::Rc,
    sync::OnceLock,
    time::{Duration, Instant},
};

use gpui::{
    canvas, div, prelude::*, px, rgb, size, App, Application, Bounds, Context, FocusHandle,
    KeyDownEvent, MouseButton, TitlebarOptions, Window, WindowBackgroundAppearance, WindowBounds,
    WindowKind, WindowOptions,
};
use objc2::rc::Retained;
use objc2::{MainThreadMarker, MainThreadOnly};
use objc2_app_kit::{
    NSApplication, NSAutoresizingMaskOptions, NSEvent, NSEventModifierFlags, NSEventType, NSScreen,
    NSView, NSWindow, NSWindowOcclusionState, NSWindowOrderingMode, NSWindowStyleMask,
};
use objc2_foundation::{NSPoint, NSProcessInfo, NSRect, NSSize, NSString, NSURL};
use objc2_web_kit::{WKWebView, WKWebViewConfiguration};
use raw_window_handle::{HasWindowHandle, RawWindowHandle};

const SIDEBAR_W: f64 = 260.0;

static START: OnceLock<Instant> = OnceLock::new();

fn log(msg: impl AsRef<str>) {
    let ms = START.get().map(|s| s.elapsed().as_millis()).unwrap_or(0);
    println!("[{ms:>7}ms] {}", msg.as_ref());
    let _ = std::io::stdout().flush();
}

fn out_dir() -> String {
    format!("{}/shots", env!("CARGO_MANIFEST_DIR"))
}

/// CPU time and RSS of this process, read with `ps` as the probe brief asks.
fn ps_self() -> String {
    let pid = std::process::id().to_string();
    let out = Command::new("ps").args(["-o", "time=,rss=", "-p", &pid]).output();
    match out {
        Ok(o) => String::from_utf8_lossy(&o.stdout).trim().to_string(),
        Err(e) => format!("ps failed: {e}"),
    }
}

fn ns_view_of(window: &Window) -> Retained<NSView> {
    let handle = HasWindowHandle::window_handle(window).expect("window handle");
    match handle.as_raw() {
        RawWindowHandle::AppKit(h) => unsafe {
            Retained::retain(h.ns_view.as_ptr().cast::<NSView>()).expect("ns_view")
        },
        _ => panic!("not an AppKit window"),
    }
}

/// The AppKit objects the probe drives.
struct Native {
    win: Retained<NSWindow>,
    gview: Retained<NSView>,
    web: Retained<WKWebView>,
}

impl Native {
    fn content_size(&self) -> NSSize {
        self.win.contentView().expect("content view").frame().size
    }

    fn send_mouse(&self, x: f64, y_from_top: f64) {
        let p = NSPoint::new(x, self.content_size().height - y_from_top);
        let ts = NSProcessInfo::processInfo().systemUptime();
        for kind in [NSEventType::LeftMouseDown, NSEventType::LeftMouseUp] {
            let ev = NSEvent::mouseEventWithType_location_modifierFlags_timestamp_windowNumber_context_eventNumber_clickCount_pressure(
                kind, p, NSEventModifierFlags::empty(), ts, self.win.windowNumber(), None, 0, 1, 1.0,
            )
            .expect("mouse event");
            self.win.sendEvent(&ev);
        }
    }

    fn send_key(&self, ch: &str, code: u16) {
        let s = NSString::from_str(ch);
        let ts = NSProcessInfo::processInfo().systemUptime();
        for kind in [NSEventType::KeyDown, NSEventType::KeyUp] {
            let ev = NSEvent::keyEventWithType_location_modifierFlags_timestamp_windowNumber_context_characters_charactersIgnoringModifiers_isARepeat_keyCode(
                kind, NSPoint::new(0.0, 0.0), NSEventModifierFlags::empty(), ts, self.win.windowNumber(), None, &s, &s, false, code,
            )
            .expect("key event");
            self.win.sendEvent(&ev);
        }
    }

    fn type_str(&self, s: &str) {
        for c in s.chars() {
            let code = match c {
                'a' => 0, 'b' => 11, 'c' => 8, 'd' => 2, 'e' => 14, 'x' => 7, 'y' => 16, 'z' => 6,
                _ => 49,
            };
            self.send_key(&c.to_string(), code);
        }
    }

    fn first_responder(&self) -> String {
        match self.win.firstResponder() {
            Some(r) => r.class().name().to_string_lossy().into_owned(),
            None => "nil".into(),
        }
    }

    fn page(&self) -> String {
        unsafe { self.web.title() }.map(|s| s.to_string()).unwrap_or_default()
    }

    fn state(&self) -> String {
        let app = NSApplication::sharedApplication(MainThreadMarker::new().unwrap());
        format!(
            "firstResponder={} isKey={} appActive={} visible={} page=[{}]",
            self.first_responder(),
            self.win.isKeyWindow(),
            app.isActive(),
            self.win.occlusionState().contains(NSWindowOcclusionState::Visible),
            self.page()
        )
    }

    fn shot_window(&self, name: &str) {
        // run.sh sees this line and runs screencapture; the app waits for it.
        log(format!("SHOT {name} -o -l {}", self.win.windowNumber()));
    }

    fn shot_region(&self, name: &str) {
        // run.sh looks up this window's screen rect (CGWindowList) and captures that region,
        // so child windows floating over the page are included.
        log(format!("SHOT {name} -W {}", self.win.windowNumber()));
    }
}

fn fmt_rect(r: NSRect) -> String {
    format!("x={} y={} w={} h={}", r.origin.x, r.origin.y, r.size.width, r.size.height)
}

struct Probe {
    native: Option<Rc<Native>>,
    /// Workaround under test: on a GPUI click, take AppKit first responder back from the page.
    fix_focus: bool,
    focus: FocusHandle,
    typed: String,
    renders: Rc<Cell<u64>>,
    paints: Rc<Cell<u64>>,
}

impl Render for Probe {
    fn render(&mut self, window: &mut Window, cx: &mut Context<Self>) -> impl IntoElement {
        self.renders.set(self.renders.get() + 1);
        let focused = self.focus.is_focused(window);
        let paints = self.paints.clone();
        div()
            .size_full()
            .relative()
            .bg(rgb(0x1e1e1e))
            .text_color(rgb(0xffffff))
            .child(
                canvas(|_, _, _| {}, move |_, _, _, _| paints.set(paints.get() + 1))
                    .absolute()
                    .size_0(),
            )
            .child(
                div()
                    .absolute()
                    .left_0()
                    .top_0()
                    .w(px(SIDEBAR_W as f32))
                    .h_full()
                    .bg(rgb(0x2a2a2a))
                    .p_4()
                    .flex()
                    .flex_col()
                    .gap_2()
                    .child(
                        div()
                            .id("gpui-field")
                            .track_focus(&self.focus)
                            .h(px(40.))
                            .w_full()
                            .px_2()
                            .flex()
                            .items_center()
                            .bg(rgb(0x111111))
                            .border_2()
                            .border_color(if focused { rgb(0x4da3ff) } else { rgb(0x555555) })
                            .on_mouse_down(
                                MouseButton::Left,
                                cx.listener(|this, _, window, cx| {
                                    window.focus(&this.focus);
                                    if this.fix_focus {
                                        if let Some(n) = &this.native {
                                            n.win.makeFirstResponder(Some(&n.gview));
                                        }
                                    }
                                    log(format!("gpui: field mouse_down -> focus (fix_focus={})", this.fix_focus));
                                    cx.notify();
                                }),
                            )
                            .on_key_down(cx.listener(|this, ev: &KeyDownEvent, _, cx| {
                                if let Some(c) = &ev.keystroke.key_char {
                                    this.typed.push_str(c);
                                }
                                log(format!("gpui: key_down {:?}", ev.keystroke.key));
                                cx.notify();
                            }))
                            .child(format!("GPUI field: {}", self.typed)),
                    )
                    .child(format!("gpui focused: {focused}")),
            )
            .child(
                div()
                    .absolute()
                    .left(px(180.))
                    .top(px(120.))
                    .w(px(280.))
                    .h(px(140.))
                    .bg(rgb(0xff00ff))
                    .rounded_md()
                    .p_3()
                    .text_color(rgb(0x000000))
                    .child("GPUI overlay (same Metal layer)"),
            )
    }
}

struct Popup;

impl Render for Popup {
    fn render(&mut self, _: &mut Window, _: &mut Context<Self>) -> impl IntoElement {
        div()
            .size_full()
            .bg(rgb(0x00b0ff))
            .rounded_lg()
            .p_3()
            .text_color(rgb(0x000000))
            .child("GPUI child-window popup")
    }
}

fn main() {
    START.get_or_init(Instant::now);
    let idle_secs: u64 = std::env::var("PROBE_IDLE_SECS").ok().and_then(|s| s.parse().ok()).unwrap_or(60);
    std::fs::create_dir_all(out_dir()).ok();
    log(format!("pid={}", std::process::id()));

    Application::new().run(move |cx: &mut App| {
        let bounds = Bounds::centered(None, size(px(1000.), px(700.)), cx);
        let opts = WindowOptions {
            window_bounds: Some(WindowBounds::Windowed(bounds)),
            titlebar: Some(TitlebarOptions {
                title: Some("GPUI host probe".into()),
                appears_transparent: false,
                traffic_light_position: None,
            }),
            focus: true,
            show: true,
            ..Default::default()
        };
        let renders = Rc::new(Cell::new(0u64));
        let paints = Rc::new(Cell::new(0u64));
        let native: Rc<RefCell<Option<Rc<Native>>>> = Rc::new(RefCell::new(None));

        let n2 = native.clone();
        let (r2, p2) = (renders.clone(), paints.clone());
        let handle = cx
            .open_window(opts, move |window, cx| {
                let mtm = MainThreadMarker::new().unwrap();
                let gview = ns_view_of(window);
                let win = gview.window().expect("NSWindow");
                let content = unsafe { gview.superview() }.expect("content view");
                let cs = content.frame().size;
                log(format!(
                    "gpui view class={} superview class={} contentView frame w={} h={}",
                    gview.class().name().to_string_lossy(),
                    content.class().name().to_string_lossy(),
                    cs.width,
                    cs.height
                ));

                // The stand-in page view: a sibling of GPUI's view, above it, right of the sidebar.
                let config = unsafe { WKWebViewConfiguration::new(mtm) };
                let frame = NSRect::new(
                    NSPoint::new(SIDEBAR_W, 0.0),
                    NSSize::new(cs.width - SIDEBAR_W, cs.height),
                );
                let web = unsafe {
                    WKWebView::initWithFrame_configuration(WKWebView::alloc(mtm), frame, &config)
                };
                web.setAutoresizingMask(
                    NSAutoresizingMaskOptions::ViewWidthSizable
                        | NSAutoresizingMaskOptions::ViewHeightSizable,
                );
                content.addSubview_positioned_relativeTo(&web, NSWindowOrderingMode::Above, Some(&gview));
                let page = format!("{}/page.html", env!("CARGO_MANIFEST_DIR"));
                let dir = format!("{}/", env!("CARGO_MANIFEST_DIR"));
                unsafe {
                    let url = NSURL::fileURLWithPath(&NSString::from_str(&page));
                    let dir_url = NSURL::fileURLWithPath(&NSString::from_str(&dir));
                    web.loadFileURL_allowingReadAccessToURL(&url, &dir_url);
                }
                let nat = Rc::new(Native { win, gview, web });
                *n2.borrow_mut() = Some(nat.clone());

                let focus = cx.focus_handle();
                window.focus(&focus);
                cx.new(|_| Probe { native: Some(nat), fix_focus: false, focus, typed: String::new(), renders: r2, paints: p2 })
            })
            .expect("open window");
        cx.activate(true);

        let native = native.borrow().clone().expect("native");
        handle
            .update(cx, |_, window, cx| {
                cx.spawn_in(window, async move |this, cx| {
                    let n = native;
                    macro_rules! wait {
                        ($ms:expr) => {
                            cx.background_executor().timer(Duration::from_millis($ms)).await
                        };
                    }
                    macro_rules! gpui_state {
                        () => {
                            this.update_in(cx, |p, window, _| {
                                format!("gpui typed={:?} gpui_focused={}", p.typed, p.focus.is_focused(window))
                            })
                            .unwrap_or_default()
                        };
                    }

                    // Wait until run.sh has taken the screenshot (it touches <name>.done).
                    macro_rules! ack {
                        ($name:expr) => {{
                            let done = format!("{}/{}.done", out_dir(), $name);
                            for _ in 0..150 {
                                if std::path::Path::new(&done).exists() { break; }
                                wait!(100);
                            }
                        }};
                    }

                    // 1. Hosting
                    wait!(2500);
                    log(format!("T1 content {:?} web frame {}", n.content_size(), fmt_rect(n.web.frame())));
                    log(format!("T1 {}", n.state()));
                    n.shot_window("01-hosting-window.png");
                    ack!("01-hosting-window.png");
                    n.shot_region("01b-hosting-region.png");
                    ack!("01b-hosting-region.png");

                    let f = n.win.frame();
                    let bigger = NSRect::new(f.origin, NSSize::new(f.size.width + 300.0, f.size.height + 150.0));
                    n.win.setFrame_display(bigger, true);
                    wait!(1000);
                    let cs = n.content_size();
                    let wf = n.web.frame();
                    log(format!(
                        "T1 after resize content w={} h={} web frame {} -> width_ok={} height_ok={}",
                        cs.width, cs.height, fmt_rect(wf),
                        (wf.size.width - (cs.width - SIDEBAR_W)).abs() < 0.5,
                        (wf.size.height - cs.height).abs() < 0.5
                    ));
                    n.shot_window("02-resized-window.png");
                    ack!("02-resized-window.png");

                    // 2. Overlay: who gets hit at a point inside the GPUI overlay but over the page?
                    let probe_pt = NSPoint::new(400.0, n.content_size().height - 190.0);
                    let content = n.win.contentView().unwrap();
                    let hit = content.hitTest(probe_pt).map(|v| v.class().name().to_string_lossy().into_owned());
                    log(format!("T2 hitTest at overlay-over-page point -> {hit:?}"));
                    n.shot_region("03-overlay-region.png");
                    ack!("03-overlay-region.png");

                    // 3. Workaround: a GPUI PopUp window made a child of the main NSWindow.
                    let child_slot: Rc<RefCell<Option<Retained<NSWindow>>>> = Rc::new(RefCell::new(None));
                    let cs2 = child_slot.clone();
                    let popup_opts = WindowOptions {
                        window_bounds: Some(WindowBounds::Windowed(Bounds::new(
                            gpui::point(px(0.), px(0.)),
                            size(px(280.), px(140.)),
                        ))),
                        titlebar: None,
                        focus: false,
                        show: true,
                        kind: WindowKind::PopUp,
                        window_background: WindowBackgroundAppearance::Transparent,
                        ..Default::default()
                    };
                    let opened = cx.update(|_, app| {
                        app.open_window(popup_opts, move |w, cx| {
                            let v = ns_view_of(w);
                            *cs2.borrow_mut() = v.window();
                            cx.new(|_| Popup)
                        })
                    });
                    log(format!("T3 popup open_window ok={}", matches!(opened, Ok(Ok(_)))));
                    wait!(300);
                    let child = child_slot.borrow().clone();
                    if let Some(child) = child {
                        child.setStyleMask(NSWindowStyleMask::Borderless | NSWindowStyleMask::NonactivatingPanel);
                        child.setHasShadow(true);
                        let ch = n.content_size().height;
                        let local = NSRect::new(NSPoint::new(SIDEBAR_W + 300.0, ch - 260.0 - 140.0), NSSize::new(280.0, 140.0));
                        let screen_rect = n.win.convertRectToScreen(local);
                        child.setFrame_display(screen_rect, true);
                        unsafe { n.win.addChildWindow_ordered(&child, NSWindowOrderingMode::Above) };
                        wait!(800);
                        log(format!("T3 child frame {} parent frame {} child level={} parent isKey={} child isKey={}",
                            fmt_rect(child.frame()), fmt_rect(n.win.frame()), child.level(), n.win.isKeyWindow(), child.isKeyWindow()));
                        n.shot_region("04-child-popup-region.png");
                        ack!("04-child-popup-region.png");

                        let pf = n.win.frame();
                        let cf0 = child.frame();
                        n.win.setFrameOrigin(NSPoint::new(pf.origin.x - 120.0, pf.origin.y - 80.0));
                        wait!(800);
                        let cf1 = child.frame();
                        let dx = cf1.origin.x - cf0.origin.x;
                        let dy = cf1.origin.y - cf0.origin.y;
                        log(format!("T3 after parent move by (-120,-80): child moved by ({dx},{dy}) tracks={}",
                            (dx + 120.0).abs() < 0.5 && (dy + 80.0).abs() < 0.5));
                        n.shot_region("05-child-popup-after-move.png");
                        ack!("05-child-popup-after-move.png");
                    } else {
                        log("T3 could not get child NSWindow");
                    }

                    // 4. Focus hand-off with synthesized NSEvents sent through NSWindow.sendEvent.
                    cx.update(|_, app| app.activate(true)).ok();
                    n.win.makeKeyAndOrderFront(None);
                    wait!(300);
                    log(format!("T4.0 {} | {}", n.state(), gpui_state!()));
                    n.send_mouse(130.0, 36.0);
                    wait!(200);
                    n.type_str("abc");
                    wait!(500);
                    log(format!("T4.a click GPUI field + type abc: {} | {}", n.state(), gpui_state!()));

                    n.send_mouse(SIDEBAR_W + 120.0, 35.0);
                    wait!(500);
                    n.type_str("xyz");
                    wait!(700);
                    log(format!("T4.b click page input + type xyz: {} | {}", n.state(), gpui_state!()));

                    n.send_mouse(130.0, 36.0);
                    wait!(300);
                    n.type_str("d");
                    wait!(700);
                    log(format!("T4.c click GPUI field again + type d: {} | {}", n.state(), gpui_state!()));

                    let ok = n.win.makeFirstResponder(Some(&n.web));
                    wait!(300);
                    log(format!("T4.d makeFirstResponder(web)={ok}: {} | {}", n.state(), gpui_state!()));
                    let ok = n.win.makeFirstResponder(Some(&n.gview));
                    wait!(300);
                    log(format!("T4.e makeFirstResponder(gpui view)={ok}: {} | {}", n.state(), gpui_state!()));
                    // 4b. Same hand-off with the workaround switched on.
                    this.update(cx, |p, _| p.fix_focus = true).ok();
                    n.send_mouse(SIDEBAR_W + 120.0, 35.0);
                    wait!(500);
                    n.type_str("e");
                    wait!(500);
                    log(format!("T4.f [fix on] click page input + type e: {} | {}", n.state(), gpui_state!()));
                    n.send_mouse(130.0, 36.0);
                    wait!(300);
                    n.type_str("e");
                    wait!(700);
                    log(format!("T4.g [fix on] click GPUI field + type e: {} | {}", n.state(), gpui_state!()));
                    n.shot_region("06-after-focus-tests.png");
                    ack!("06-after-focus-tests.png");

                    // 5. Idle: nothing changes for idle_secs.
                    wait!(1500);
                    let (r0, p0) = this.update(cx, |p, _| (p.renders.get(), p.paints.get())).unwrap_or_default();
                    log(format!("IDLE_START ps(time,rss_kb)=[{}] renders={r0} paints={p0}", ps_self()));
                    wait!(5000);
                    let (r5, p5) = this.update(cx, |p, _| (p.renders.get(), p.paints.get())).unwrap_or_default();
                    log(format!("IDLE_T5 ps(time,rss_kb)=[{}] renders={r5} paints={p5}", ps_self()));
                    wait!(idle_secs * 1000);
                    let (r1, p1) = this.update(cx, |p, _| (p.renders.get(), p.paints.get())).unwrap_or_default();
                    log(format!("IDLE_END ps(time,rss_kb)=[{}] renders={r1} paints={p1} (+{} renders, +{} paints in {idle_secs}s)", ps_self(), r1 - r0, p1 - p0));

                    log("DONE quitting");
                    cx.update(|_, app| app.quit()).ok();
                })
                .detach();
            })
            .expect("update window");
    });
}
