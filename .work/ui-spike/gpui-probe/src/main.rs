//! Spike only: one-day hosting probe. Can a GPUI window host Chromium's live
//! page view (CEF), with keyboard focus working and a GPUI popup above it?
//!
//! Routes (env PROBE_ROUTE):
//! - `composition` (default): GPUI Fast window composition. CEF's NSView goes
//!   into a native composition surface; the popup is a GPUI `deferred` draw,
//!   which GPUI Fast paints on its overlay surface above native views.
//! - `child`: no composition. CEF's NSView sits in a plain container view
//!   added as a subview of the GPUI view; the popup is a separate GPUI
//!   window (WindowKind::PopUp) placed over the page.
//!
//! Env PROBE_FOCUS_FIX=1 turns on the focus hand-back fix: a GPUI mouse-down
//! in the top bar makes the GPUI view AppKit's first responder.
//! Env PROBE_URL overrides the page (Chromium's own `--url=` also works).

use std::{
    cell::Cell,
    ffi::{CString, c_char, c_void},
    rc::Rc,
};

use gpui_kit::component::{
    button::{Button, ButtonVariants as _},
    input::{Input, InputEvent, InputState},
};
use gpui_kit::*;
use raw_window_handle::RawWindowHandle;

// The one-line change the edit-loop measurement makes.
const TOP_BAR_LABEL: &str = "Dunton GPUI probe";

unsafe extern "C" {
    fn probe_patch_app_class() -> i32;
    fn probe_cef_init(argc: i32, argv: *mut *mut c_char) -> i32;
    fn probe_cef_create_browser(parent: *mut c_void, url: *const c_char);
    fn probe_cef_shutdown();
    fn probe_make_container(parent: *mut c_void) -> *mut c_void;
    fn probe_view_set_frame_top_left(view: *mut c_void, x: f64, y: f64, w: f64, h: f64);
    fn probe_make_first_responder(view: *mut c_void) -> i32;
    fn probe_log_first_responder(view: *mut c_void, tag: *const c_char);
    fn probe_add_child_window(parent_view: *mut c_void, child_view: *mut c_void);
    fn probe_drive(gpui_view: *mut c_void, script: *const c_char);
    fn probe_set_page_focus_callback(cb: extern "C" fn());
}

thread_local! {
    // Spike fix, part 2: the window whose GPUI focus is dropped when the page
    // takes keyboard focus.
    static PAGE_FOCUS_TARGET: std::cell::RefCell<Option<(AnyWindowHandle, AsyncApp)>> =
        const { std::cell::RefCell::new(None) };
}

extern "C" fn on_page_focus() {
    PAGE_FOCUS_TARGET.with(|target| {
        if let Some((handle, cx)) = &*target.borrow() {
            let mut cx = cx.clone();
            let _ = cx.update_window(*handle, |_, window, cx| {
                window.blur(cx);
                log("GPUI blurred: the page took keyboard focus");
            });
        }
    });
}

fn log(msg: impl AsRef<str>) {
    eprintln!("[probe-gpui] {}", msg.as_ref());
}

#[derive(Clone, Copy, PartialEq)]
enum Route {
    Composition,
    Child,
}

/// The native side of the page area: where CEF's view lives.
struct Host {
    route: Route,
    gpui_view: *mut c_void,
    surface: Option<WindowCompositionSurface>,
    container: *mut c_void,
    created: Cell<bool>,
    url: CString,
}

impl Host {
    fn place(&self, bounds: Bounds<Pixels>, window: &Window) {
        match self.route {
            Route::Composition => {
                let surface = self.surface.as_ref().expect("composition surface");
                if let Err(error) = surface
                    .platform_surface()
                    .and_then(|s| s.set_bounds(bounds.to_device_pixels(window.scale_factor())))
                {
                    log(format!("set_bounds failed: {error:#}"));
                }
            }
            Route::Child => unsafe {
                probe_view_set_frame_top_left(
                    self.container,
                    f64::from(bounds.origin.x),
                    f64::from(bounds.origin.y),
                    f64::from(bounds.size.width),
                    f64::from(bounds.size.height),
                );
            },
        }
        if !self.created.replace(true) {
            let parent = self.parent_view();
            log(format!(
                "creating CEF browser in {:?} parent={parent:?} bounds={bounds:?}",
                match self.route {
                    Route::Composition => "composition surface",
                    Route::Child => "child container",
                }
            ));
            unsafe { probe_cef_create_browser(parent, self.url.as_ptr()) };
        }
    }

    fn parent_view(&self) -> *mut c_void {
        match self.route {
            Route::Composition => {
                let handle = self
                    .surface
                    .as_ref()
                    .expect("composition surface")
                    .platform_surface()
                    .and_then(|s| s.platform_handle())
                    .expect("native surface handle");
                *handle
                    .downcast::<usize>()
                    .expect("native surface is an AppKit view") as *mut c_void
            }
            Route::Child => self.container,
        }
    }
}

struct Probe {
    host: Rc<Host>,
    input: Entity<InputState>,
    menu_open: bool,
    inline_open: bool,
    picked: SharedString,
    focus_fix: bool,
    popup: Option<AnyWindowHandle>,
    _subscription: Subscription,
}

const MENU_ITEMS: [&str; 4] = ["Open tab", "Bookmarks", "History", "Settings"];

fn menu_list(
    on_pick: impl Fn(&'static str, &mut Window, &mut App) + 'static + Clone,
) -> impl IntoElement {
    div()
        .id("menu")
        // Accessibility probe: GPUI reports only elements with an id AND a role.
        .role(Role::Menu)
        .w(px(260.))
        .bg(rgb(0x2d1b69))
        .border_2()
        .border_color(rgb(0xff00aa))
        .rounded_md()
        .shadow_lg()
        .p_1()
        .children(MENU_ITEMS.iter().map(move |item| {
            let on_pick = on_pick.clone();
            div()
                .id(*item)
                .role(Role::MenuItem)
                .px_3()
                .py_3()
                .text_color(rgb(0xffffff))
                .text_size(px(20.))
                .hover(|s| s.bg(rgb(0xff00aa)))
                .child(text!(format!("GPUI menu: {item}")))
                .on_mouse_down(MouseButton::Left, move |_, window, cx| {
                    cx.stop_propagation();
                    on_pick(item, window, cx)
                })
        }))
}

impl Probe {
    fn new(host: Rc<Host>, focus_fix: bool, window: &mut Window, cx: &mut Context<Self>) -> Self {
        let input = cx.new(|cx| InputState::new(window, cx).placeholder("GPUI text field"));
        let subscription = cx.subscribe_in(&input, window, |_, input, event: &InputEvent, _, cx| {
            match event {
                InputEvent::Change => log(format!("GPUI_INPUT value={:?}", input.read(cx).value())),
                InputEvent::Focus => log("GPUI_INPUT focus"),
                InputEvent::Blur => log("GPUI_INPUT blur"),
                _ => {}
            }
        });
        Self {
            host,
            input,
            menu_open: false,
            inline_open: false,
            picked: "none".into(),
            focus_fix,
            popup: None,
            _subscription: subscription,
        }
    }

    fn pick(&mut self, item: &'static str, cx: &mut Context<Self>) {
        log(format!("GPUI_MENU picked {item:?}"));
        self.picked = item.into();
        self.menu_open = false;
        self.inline_open = false;
        cx.notify();
    }

    fn toggle_menu(&mut self, window: &mut Window, cx: &mut Context<Self>) {
        match self.host.route {
            Route::Composition => {
                self.menu_open = !self.menu_open;
                log(format!("GPUI_MENU inline (deferred) open={}", self.menu_open));
                cx.notify();
            }
            Route::Child => {
                if let Some(popup) = self.popup.take() {
                    let _ = popup.update(cx, |_, w, _| w.remove_window());
                    log("GPUI_MENU popup window closed");
                    return;
                }
                self.open_popup_window(window, cx);
            }
        }
    }

    /// Route 2: the menu as its own GPUI window over the page.
    fn open_popup_window(&mut self, window: &mut Window, cx: &mut Context<Self>) {
        let main = window.bounds();
        let origin = main.origin + point(px(20.), px(130.));
        let bounds = Bounds::new(origin, size(px(260.), px(4. * 52. + 12.)));
        let probe = cx.entity().downgrade();
        let parent_view = self.host.gpui_view;
        let options = WindowOptions {
            window_bounds: Some(WindowBounds::Windowed(bounds)),
            titlebar: None,
            focus: false,
            show: true,
            kind: WindowKind::PopUp,
            is_movable: false,
            ..Default::default()
        };
        let result = cx.open_window(options, move |popup_window, cx| {
            if let Some(view) = native_view(popup_window) {
                unsafe { probe_add_child_window(parent_view, view) };
            }
            cx.new(|_| PopupWindow { probe })
        });
        match result {
            Ok(handle) => {
                log(format!("GPUI_MENU popup window opened at {bounds:?}"));
                self.popup = Some(handle.into());
            }
            Err(error) => log(format!("GPUI_MENU popup window failed: {error:#}")),
        }
    }
}

struct PopupWindow {
    probe: WeakEntity<Probe>,
}

impl Render for PopupWindow {
    fn render(&mut self, _: &mut Window, _: &mut Context<Self>) -> impl IntoElement {
        let probe = self.probe.clone();
        div().size_full().child(menu_list(move |item, window, cx| {
            let _ = probe.update(cx, |probe, cx| {
                probe.pick(item, cx);
                probe.popup = None;
            });
            window.remove_window();
        }))
    }
}

impl Render for Probe {
    fn render(&mut self, _: &mut Window, cx: &mut Context<Self>) -> impl IntoElement {
        let host = self.host.clone();
        let gpui_view = self.host.gpui_view;
        let focus_fix = self.focus_fix;
        let me = cx.entity().downgrade();
        let show_inline = self.menu_open || self.inline_open;

        let top_bar = div()
            .id("top-bar")
            .flex()
            .items_center()
            .gap_3()
            .h(px(64.))
            .px_4()
            .bg(rgb(0x1e1e2e))
            .text_color(rgb(0xcdd6f4))
            .on_mouse_down(MouseButton::Left, move |_, _, _| unsafe {
                if focus_fix {
                    probe_make_first_responder(gpui_view);
                } else {
                    probe_log_first_responder(gpui_view, c"gpui top-bar mousedown".as_ptr());
                }
            })
            .child(div().text_size(px(16.)).child(text!(TOP_BAR_LABEL)))
            .child(div().w(px(380.)).child(Input::new(&self.input)))
            .child(Button::new("menu").primary().label("Menu").on_click(cx.listener(
                |this, _, window, cx| this.toggle_menu(window, cx),
            )))
            .child(Button::new("inline").label("Inline menu").on_click(cx.listener(
                |this, _, _, cx| {
                    this.inline_open = !this.inline_open;
                    log(format!("GPUI_MENU inline (deferred) open={}", this.inline_open));
                    cx.notify();
                },
            )))
            .child(div().text_size(px(16.)).child(text!(format!("picked: {}", self.picked))));

        let page = canvas(
            move |bounds, window, _| {
                host.place(bounds, window);
                window.insert_hitbox(bounds, HitboxBehavior::BlockMouse)
            },
            |_, _, _, _| {},
        )
        .flex_1()
        .w_full();

        let mut root = div()
            .size_full()
            .flex()
            .flex_col()
            .bg(rgb(0x313244))
            .child(top_bar)
            .child(page);

        if show_inline {
            let me = me.clone();
            root = root.child(deferred(
                anchored()
                    .position(point(px(20.), px(130.)))
                    .child(menu_list(move |item, _, cx| {
                        let _ = me.update(cx, |probe, cx| probe.pick(item, cx));
                    })),
            ));
        }
        root
    }
}

fn native_view(window: &Window) -> Option<*mut c_void> {
    match raw_window_handle::HasWindowHandle::window_handle(window).ok()?.as_raw() {
        RawWindowHandle::AppKit(handle) => Some(handle.ns_view.as_ptr()),
        _ => None,
    }
}

fn main() {
    let route = match std::env::var("PROBE_ROUTE").as_deref() {
        Ok("child") => Route::Child,
        _ => Route::Composition,
    };
    let focus_fix = std::env::var("PROBE_FOCUS_FIX").as_deref() == Ok("1");
    let args: Vec<String> = std::env::args().collect();
    let url = std::env::var("PROBE_URL")
        .ok()
        .or_else(|| {
            args.iter()
                .find_map(|a| a.strip_prefix("--url=").map(str::to_owned))
        })
        .unwrap_or_else(|| {
            let exe = std::env::current_exe().expect("exe path");
            let page = exe
                .parent()
                .and_then(|p| p.parent())
                .expect("bundle Contents")
                .join("Resources/probe.html");
            format!("file://{}", page.display())
        });
    log(format!(
        "pid={} route={} focus_fix={focus_fix} url={url}",
        std::process::id(),
        match route {
            Route::Composition => "composition",
            Route::Child => "child",
        }
    ));

    // SPIKE-ONLY WORKAROUND: give GPUI's NSApplication class CefAppProtocol.
    unsafe { probe_patch_app_class() };

    let c_args: Vec<CString> = args.iter().map(|a| CString::new(a.as_str()).unwrap()).collect();
    let mut argv: Vec<*mut c_char> = c_args.iter().map(|a| a.as_ptr() as *mut c_char).collect();
    let url = CString::new(url).unwrap();

    gpui_kit::application().run(move |cx| {
        gpui_kit::init(cx);
        // NSApp exists now and is GPUIApplication; CEF can start.
        if unsafe { probe_cef_init(argv.len() as i32, argv.as_mut_ptr()) } == 0 {
            log("CEF init failed; quitting");
            cx.quit();
            return;
        }
        let _keep_args = &c_args;
        cx.on_app_quit(|_| {
            unsafe { probe_cef_shutdown() };
            async {}
        })
        .detach();

        let bounds = Bounds::new(point(px(120.), px(80.)), size(px(1100.), px(780.)));
        let options = WindowOptions {
            window_bounds: Some(WindowBounds::Windowed(bounds)),
            ..Default::default()
        };
        let url = url.clone();
        let opened = gpui_kit::open_window(options, cx, move |window, cx| {
            let gpui_view = native_view(window).expect("AppKit view");
            // Env PROBE_SCRIPT: in-app input driver (see native/probe_cef.mm).
            if let Ok(script) = std::env::var("PROBE_SCRIPT") {
                let script = CString::new(script).unwrap();
                unsafe { probe_drive(gpui_view, script.as_ptr()) };
            }
            let (surface, container) = match route {
                Route::Composition => {
                    let surface = window
                        .enable_window_composition()
                        .and_then(|c| c.create_native_surface())
                        .expect("composition native surface");
                    (Some(surface), std::ptr::null_mut())
                }
                Route::Child => (None, unsafe { probe_make_container(gpui_view) }),
            };
            if focus_fix {
                PAGE_FOCUS_TARGET.with(|t| *t.borrow_mut() = Some((window.window_handle(), cx.to_async())));
                unsafe { probe_set_page_focus_callback(on_page_focus) };
            }
            let host = Rc::new(Host {
                route,
                gpui_view,
                surface,
                container,
                created: Cell::new(false),
                url,
            });
            cx.new(|cx| Probe::new(host, focus_fix, window, cx))
        });
        if let Err(error) = opened {
            log(format!("open_window failed: {error:#}"));
        }
        cx.activate(true);
    });
}
