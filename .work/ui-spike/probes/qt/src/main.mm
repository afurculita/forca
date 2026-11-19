// Dunton UI-stack spike, probe Q (Qt Quick). One file on purpose: throwaway probe.
// Stand-in: WKWebView (an NSView) plays the role of Chromium's RenderWidgetHostViewCocoa.
#import <AppKit/AppKit.h>
#import <WebKit/WebKit.h>
#include <QGuiApplication>
#include <QQmlApplicationEngine>
#include <QQmlContext>
#include <QQuickWindow>
#include <QQuickItem>
#include <QWindow>
#include <QTimer>
#include <QProcess>
#include <QImage>
#include <QFile>
#include <QDir>
#include <QEventLoop>
#include <QElapsedTimer>
#include <atomic>
#include <functional>
#include <vector>
#include <sys/resource.h>
#include <mach/mach.h>
#include <unistd.h>

static QFile *gLog = nullptr;
static void L(const QString &s) {
    QByteArray b = (s + "\n").toUtf8();
    gLog->write(b);
    gLog->flush();
    fputs(b.constData(), stderr);
}

struct ProbeState {
    QQuickWindow *root = nullptr;
    QWindow *pageWin = nullptr;
    WKWebView *web = nil;
    NSWindow *nsWin = nil;
    QQuickItem *field = nullptr;
    QObject *itemPopup = nullptr;
    QObject *windowPopup = nullptr;
    QWindow *floater = nullptr;
    QString runDir;
    std::atomic<long> frames{0};
};
static ProbeState S;

static double cpuSelfSeconds() {
    struct rusage r;
    getrusage(RUSAGE_SELF, &r);
    return r.ru_utime.tv_sec + r.ru_utime.tv_usec / 1e6 + r.ru_stime.tv_sec + r.ru_stime.tv_usec / 1e6;
}
static QString psField(const char *field) {
    QProcess p;
    p.start("ps", {"-o", QString(field) + "=", "-p", QString::number(getpid())});
    p.waitForFinished();
    return QString::fromUtf8(p.readAllStandardOutput()).trimmed();
}
static double footprintMB() {
    task_vm_info_data_t info;
    mach_msg_type_number_t count = TASK_VM_INFO_COUNT;
    if (task_info(mach_task_self(), TASK_VM_INFO, (task_info_t)&info, &count) != KERN_SUCCESS) return -1;
    return info.phys_footprint / 1048576.0;
}

// Content rect of the main window in screen points, top-left origin (what screencapture -R wants).
static NSRect contentRectTopLeft() {
    NSRect cr = [S.nsWin contentRectForFrameRect:S.nsWin.frame];
    CGFloat h = NSScreen.screens[0].frame.size.height;
    return NSMakeRect(cr.origin.x, h - cr.origin.y - cr.size.height, cr.size.width, cr.size.height);
}

static void waitForFile(const QString &path) {
    QElapsedTimer t;
    t.start();
    while (!QFile::exists(path) && t.elapsed() < 5000) {
        QEventLoop loop;
        QTimer::singleShot(100, &loop, &QEventLoop::quit);
        loop.exec();
    }
}
static QString shotRegion(const QString &name);
static QString shotWindow(const QString &name) {
    QString path = S.runDir + "/shots/" + name;
    QFile::remove(path);
    return shotRegion(name);
    return path;
}
static QString shotRegion(const QString &name) {
    QString path = S.runDir + "/shots/" + name;
    QFile::remove(path);
    NSRect r = contentRectTopLeft();
    QString rect = QString("%1,%2,%3,%4").arg(r.origin.x).arg(r.origin.y).arg(r.size.width).arg(r.size.height);
    L(QString("HOLD %1 %2").arg(path, rect));
    waitForFile(path);
    L(QString("SHOT -R %1 rect=%2 exists=%3").arg(path, rect).arg(QFile::exists(path)));
    return path;
}

// Counts pixels of one colour class left and right of the sidebar edge (x = 260 logical points).
static void analyze(const QString &path, const QString &label, std::function<bool(int, int, int)> isClass) {
    QImage img(path);
    if (img.isNull()) { L("ANALYZE " + label + ": image missing"); return; }
    img = img.convertToFormat(QImage::Format_RGB32);
    double scale = img.width() / double(S.root->width());
    int split = int(260 * scale);
    long left = 0, right = 0;
    for (int y = 0; y < img.height(); ++y) {
        const QRgb *row = reinterpret_cast<const QRgb *>(img.constScanLine(y));
        for (int x = 0; x < img.width(); ++x)
            if (isClass(qRed(row[x]), qGreen(row[x]), qBlue(row[x]))) (x < split ? left : right)++;
    }
    L(QString("ANALYZE %1 %2: img=%3x%4 scale=%5 sidebarSide=%6 pageSide=%7")
          .arg(label, QFileInfo(path).fileName()).arg(img.width()).arg(img.height()).arg(scale).arg(left).arg(right));
}
static bool isGreen(int r, int g, int b) { return r < 90 && g > 100 && b < 110 && g - r > 50; }
static bool isMagenta(int r, int g, int b) { return r > 170 && g < 120 && b > 170; }
static bool isYellow(int r, int g, int b) { return r > 200 && g > 150 && b < 100; }
static bool isBlue(int r, int g, int b) { return r < 100 && g < 130 && b > 200; }

static QString rectStr(NSRect r) {
    return QString("(%1,%2 %3x%4)").arg(r.origin.x).arg(r.origin.y).arg(r.size.width).arg(r.size.height);
}
static void logGeometry(const QString &tag) {
    NSRect webInWin = [S.web convertRect:S.web.bounds toView:nil];
    L(QString("GEOM %1: qtWindow=%2x%3 webView(in window, bottom-left origin)=%4 webView.window==mainNSWindow=%5 pageWin=%6x%7")
          .arg(tag).arg(S.root->width()).arg(S.root->height()).arg(rectStr(webInWin))
          .arg(S.web.window == S.nsWin).arg(S.pageWin->width()).arg(S.pageWin->height()));
}
static void logWindows(const QString &tag) {
    QStringList list;
    for (NSWindow *w in NSApp.windows)
        if (w.isVisible) list << QString("%1#%2%3 level=%4 childOfMain=%5").arg(QString::fromNSString(NSStringFromClass(w.class))).arg((long)w.windowNumber).arg(rectStr(w.frame)).arg((long)w.level).arg(w.parentWindow == S.nsWin);
    L(QString("WINDOWS %1: visible NSWindows=%2 [%3]").arg(tag).arg(list.size()).arg(list.join(", ")));
}

static void logWindowOrder(const QString &tag) {
    CFArrayRef arr = CGWindowListCopyWindowInfo(kCGWindowListOptionOnScreenOnly | kCGWindowListExcludeDesktopElements, kCGNullWindowID);
    QStringList mine;
    int idx = 0;
    for (NSDictionary *d in (__bridge NSArray *)arr) {
        idx++;
        if ([d[(id)kCGWindowOwnerPID] intValue] != getpid()) continue;
        NSDictionary *b = d[(id)kCGWindowBounds];
        mine << QString("z#%1 win=%2 layer=%3 bounds=(%4,%5 %6x%7)").arg(idx).arg([d[(id)kCGWindowNumber] intValue]).arg([d[(id)kCGWindowLayer] intValue])
                    .arg([b[@"X"] intValue]).arg([b[@"Y"] intValue]).arg([b[@"Width"] intValue]).arg([b[@"Height"] intValue]);
    }
    CFRelease(arr);
    L(QString("ZORDER %1 (front-to-back, own windows, main=%2, onscreen windows listed=%3): %4").arg(tag).arg((long)S.nsWin.windowNumber).arg(idx).arg(mine.join(" ; ")));
}
static void logViewTree() {
    NSView *cv = S.nsWin.contentView;
    QStringList kids;
    for (NSView *v in cv.subviews) kids << QString::fromNSString(NSStringFromClass(v.class));
    L(QString("VIEWTREE contentView=%1 layer=%2 subviews(back-to-front)=[%3] web.superview=%4 web.superview==contentView=%5")
          .arg(QString::fromNSString(NSStringFromClass(cv.class)), QString::fromNSString(NSStringFromClass(cv.layer.class)), kids.join(", "),
               QString::fromNSString(NSStringFromClass(S.web.superview.class))).arg(S.web.superview == cv));
}
static void logHit(const QString &tag, double x, double y) {
    NSView *cv = S.nsWin.contentView;
    NSPoint p = [cv convertPoint:NSMakePoint(x, cv.frame.size.height - y) fromView:nil];
    NSView *hit = [cv hitTest:[cv.superview convertPoint:p fromView:cv]];
    bool inWeb = hit && [hit isDescendantOf:S.web];
    L(QString("HITTEST %1 at (%2,%3): %4 inWebView=%5").arg(tag).arg(x).arg(y).arg(QString::fromNSString(NSStringFromClass(hit.class))).arg(inWeb));
}
static void js(NSString *script, QString tag) {  // by value: blocks capture C++ references as dangling references
    [S.web evaluateJavaScript:script completionHandler:^(id result, NSError *error) {
      QString r = result ? QString::fromNSString([result description]) : QString("nil");
      QString e = error ? QString::fromNSString(error.localizedDescription) : QString();
      L(QString("JS %1: %2 %3").arg(tag, r, e));
    }];
}

static void focusSnap(QString tag) {
    id fr = S.nsWin.firstResponder;
    QString cls = QString::fromNSString(NSStringFromClass([fr class]));
    bool inWeb = [fr isKindOfClass:NSView.class] && [(NSView *)fr isDescendantOf:S.web];
    QWindow *fw = QGuiApplication::focusWindow();
    QString fwName = fw == S.root ? "mainQuickWindow" : fw == S.pageWin ? "pageWindow(foreign)" : fw ? QString(fw->metaObject()->className()) : "null";
    bool fieldFocus = S.field->hasActiveFocus();
    QString fieldText = S.field->property("text").toString();
    bool key = S.nsWin.isKeyWindow, active = NSApp.isActive;
    [S.web evaluateJavaScript:@"(document.activeElement?(document.activeElement.id||document.activeElement.tagName):'none')+' hasFocus='+document.hasFocus()+' in.value=\"'+document.getElementById('in').value+'\"'"
            completionHandler:^(id result, NSError *error) {
              QString page = result ? QString::fromNSString([result description]) : QString("err");
              L(QString("FOCUS %1 | AppKit firstResponder=%2 inWebView=%3 windowKey=%4 appActive=%5 | Qt focusWindow=%6 field.activeFocus=%7 field.text=\"%8\" | page activeElement=%9")
                    .arg(tag, cls).arg(inWeb).arg(key).arg(active).arg(fwName).arg(fieldFocus).arg(fieldText, page));
            }];
}

// Synthesised AppKit events, delivered through NSWindow -sendEvent: (normal hit-testing and first-responder routing).
static void clickAt(double x, double y) {  // Qt logical content coords, top-left origin
    NSPoint p = NSMakePoint(x, S.nsWin.contentView.frame.size.height - y);
    for (NSEventType t : {NSEventTypeLeftMouseDown, NSEventTypeLeftMouseUp}) {
        NSEvent *e = [NSEvent mouseEventWithType:t location:p modifierFlags:0 timestamp:NSProcessInfo.processInfo.systemUptime
                                    windowNumber:S.nsWin.windowNumber context:nil eventNumber:0 clickCount:1
                                        pressure:(t == NSEventTypeLeftMouseDown ? 1.0 : 0.0)];
        [S.nsWin sendEvent:e];
    }
}
static unsigned short keyCodeFor(QChar c) {
    switch (c.unicode()) {
    case 'a': return 0; case 'b': return 11; case 'c': return 8; case 'd': return 2; case 'e': return 14;
    case 'f': return 3; case 't': return 17; case 'x': return 7; case '\t': return 48; default: return 0;
    }
}
static void typeKeys(const QString &text) {
    for (QChar c : text) {
        NSString *ch = QString(c).toNSString();
        for (NSEventType t : {NSEventTypeKeyDown, NSEventTypeKeyUp}) {
            NSEvent *e = [NSEvent keyEventWithType:t location:NSZeroPoint modifierFlags:0 timestamp:NSProcessInfo.processInfo.systemUptime
                                      windowNumber:S.nsWin.windowNumber context:nil characters:ch charactersIgnoringModifiers:ch
                                         isARepeat:NO keyCode:keyCodeFor(c)];
            [S.nsWin sendEvent:e];
        }
    }
}
static QPointF fieldCenter() { return S.field->mapToScene(QPointF(S.field->width() / 2, S.field->height() / 2)); }
static void clickPageInput() { clickAt(260 + 30 + 150, 40 + 16); }  // #in is at page (30,40) 300x32
static void activate() {
    [NSApp activateIgnoringOtherApps:YES];
    [S.nsWin makeKeyAndOrderFront:nil];
}

struct Idle { long frames0; double cpu0; QString ps0; };
static Idle gIdle;
static void idleStart(const QString &tag) {
    gIdle = {S.frames.load(), cpuSelfSeconds(), psField("time")};
    L(QString("IDLE %1 start: frames=%2 cpuSelf=%3s ps.time=%4").arg(tag).arg(gIdle.frames0).arg(gIdle.cpu0, 0, 'f', 3).arg(gIdle.ps0));
}
static void idleEnd(const QString &tag) {
    long df = S.frames.load() - gIdle.frames0;
    double dc = cpuSelfSeconds() - gIdle.cpu0;
    L(QString("IDLE %1 end (60 s): qtFramesSwapped=%2 cpuSelfDelta=%3s (%4%% of one core) ps.time %5 -> %6 rssKB=%7 physFootprintMB=%8")
          .arg(tag).arg(df).arg(dc, 0, 'f', 3).arg(dc / 60.0 * 100.0, 0, 'f', 3).arg(gIdle.ps0, psField("time"), psField("rss"))
          .arg(footprintMB(), 0, 'f', 1));
}
static void clearAllFocus() {
    js(@"document.activeElement && document.activeElement.blur(); 'blurred'", "blur");
    S.field->setFocus(false);
    [S.nsWin makeFirstResponder:S.nsWin.contentView];
}

int main(int argc, char *argv[]) {
    QGuiApplication app(argc, argv);
    S.runDir = QDir(RUN_DIR).absolutePath();
    QDir().mkpath(S.runDir + "/shots");
    gLog = new QFile(S.runDir + "/results.log");
    gLog->open(QIODevice::WriteOnly | QIODevice::Truncate);
    L(QString("START pid=%1 Qt runtime=%2 compiled=%3 macOS=%4").arg(getpid()).arg(qVersion(), QT_VERSION_STR,
          QString::fromNSString(NSProcessInfo.processInfo.operatingSystemVersionString)));

    S.web = [[WKWebView alloc] initWithFrame:NSMakeRect(0, 0, 740, 700) configuration:[WKWebViewConfiguration new]];
    NSURL *url = [NSURL fileURLWithPath:@PAGE_PATH];
    [S.web loadFileURL:url allowingReadAccessToURL:url.URLByDeletingLastPathComponent];
    S.pageWin = QWindow::fromWinId(reinterpret_cast<WId>((__bridge void *)S.web));
    S.pageWin->setObjectName("pageWindow");

    QQmlApplicationEngine engine;
    engine.rootContext()->setContextProperty("pageWindow", S.pageWin);
    engine.loadFromModule("Probe", "Main");
    if (engine.rootObjects().isEmpty()) { L("FATAL: QML failed to load"); return 1; }
    S.root = qobject_cast<QQuickWindow *>(engine.rootObjects().first());
    S.field = qvariant_cast<QQuickItem *>(S.root->property("pField"));
    S.itemPopup = qvariant_cast<QObject *>(S.root->property("pItemPopup"));
    S.windowPopup = qvariant_cast<QObject *>(S.root->property("pWindowPopup"));
    S.floater = qvariant_cast<QWindow *>(S.root->property("pFloater"));
    QObject::connect(S.root, &QQuickWindow::frameSwapped, S.root, [] { S.frames++; }, Qt::DirectConnection);
    S.root->setPosition(80, 80);
    NSScreen *ms = NSScreen.screens[0];
    L(QString("SCREEN main=%1x%2 points scale=%3").arg(ms.frame.size.width).arg(ms.frame.size.height).arg(ms.backingScaleFactor));
    S.nsWin = ((__bridge NSView *)reinterpret_cast<void *>(S.root->winId())).window;
    L(QString("Graphics API=%1 render loop frames counted via QQuickWindow::frameSwapped").arg(int(S.root->rendererInterface()->graphicsApi())));

    using Step = std::pair<int, std::function<void()>>;
    static std::vector<Step> steps;
    auto add = [](int delayMs, std::function<void()> f) { steps.push_back({delayMs, std::move(f)}); };

    static bool noIdle = QCoreApplication::arguments().contains("--no-idle");
    add(1500, [] { L("ACTIVATE"); });
    // 1. Hosting + resize
    add(3000, [] {
        activate();
        logGeometry("initial");
        logWindows("initial");
        logViewTree();
        js(@"'scrollHeight='+document.scrollingElement.scrollHeight+' innerHeight='+innerHeight", "page size");
        analyze(shotWindow("01-hosting.png"), "green(page banner)", isGreen);
    });
    add(500, [] { S.root->resize(1100, 720); });
    add(1200, [] {
        logGeometry("after resize to 1100x720");
        js(@"window.scrollTo(0, 2000); 'scrollTop='+document.scrollingElement.scrollTop", "scroll");
        analyze(shotWindow("02-resized-scrolled.png"), "green(page banner, scrolled away)", isGreen);
        js(@"window.scrollTo(0, 0); 'scrollTop='+document.scrollingElement.scrollTop", "scroll back");
    });
    // 2. Overlay: in-scene Popup.Item
    add(600, [] { QMetaObject::invokeMethod(S.itemPopup, "open"); });
    add(900, [] {
        logWindows("Popup.Item open");
        logWindowOrder("Popup.Item open");
        logHit("Popup.Item over sidebar", 200, 200);
        logHit("Popup.Item over page", 400, 200);
        analyze(shotWindow("03-popup-item.png"), "magenta(Popup.Item)", isMagenta);
    });
    // 3a. Workaround built into Qt 6.8+: Popup.Window
    add(300, [] { QMetaObject::invokeMethod(S.itemPopup, "close"); QMetaObject::invokeMethod(S.windowPopup, "open"); });
    add(900, [] {
        logWindows("Popup.Window open");
        logWindowOrder("Popup.Window open");
        logHit("Popup.Window over page (main window hitTest)", 400, 200);
        QString r = shotRegion("04b-popup-window-region.png");
        analyze(r, "yellow(Popup.Window) screen region", isYellow);
        analyze(r, "green(page banner) screen region sanity", isGreen);
    });
    add(300, [] { S.root->setPosition(S.root->x() + 150, S.root->y() + 80); });
    add(1000, [] {
        logWindows("Popup.Window after main window move");
        logWindowOrder("Popup.Window after main window move");
        analyze(shotRegion("04c-popup-window-after-move.png"), "yellow(Popup.Window) after move", isYellow);
    });
    // 3b. Manual workaround: separate frameless Window bound to main window position
    add(300, [] { QMetaObject::invokeMethod(S.windowPopup, "close"); S.floater->setVisible(true); });
    add(900, [] {
        logWindows("floater shown");
        logWindowOrder("floater shown");
        L(QString("FLOAT offset from main = (%1,%2)").arg(S.floater->x() - S.root->x()).arg(S.floater->y() - S.root->y()));
        analyze(shotRegion("05a-floater-region.png"), "blue(floater) screen region", isBlue);
    });
    add(300, [] { S.root->setPosition(S.root->x() - 150, S.root->y() - 80); });
    add(1000, [] {
        logWindows("floater after main window move");
        logWindowOrder("floater after main window move");
        L(QString("FLOAT offset after move = (%1,%2)").arg(S.floater->x() - S.root->x()).arg(S.floater->y() - S.root->y()));
        analyze(shotRegion("05b-floater-after-move.png"), "blue(floater) after move", isBlue);
    });
    // 4. Focus hand-off with synthesised AppKit events
    add(300, [] { S.floater->setVisible(false); L("ACTIVATE"); });
    add(2500, [] { activate(); });
    add(600, [] { focusSnap("F0 start"); });
    add(300, [] { clickPageInput(); });
    add(600, [] { typeKeys("ab"); });
    add(800, [] { focusSnap("F1 click page input, type 'ab' (expect page=ab)"); });
    add(300, [] { QPointF c = fieldCenter(); clickAt(c.x(), c.y()); });
    add(600, [] { typeKeys("cd"); });
    add(800, [] { focusSnap("F2 click QML field, type 'cd' (expect field=cd, page still ab)"); });
    add(300, [] { clickPageInput(); });
    add(600, [] { typeKeys("e"); });
    add(800, [] { focusSnap("F3 click page input again, type 'e' (expect page=abe)"); });
    add(300, [] { S.field->forceActiveFocus(); });
    add(500, [] { focusSnap("F4 programmatic field.forceActiveFocus() while page focused"); typeKeys("x"); });
    add(800, [] { focusSnap("F5 after typing 'x' (where did it go?)"); });
    add(300, [] {
        [S.nsWin makeFirstResponder:S.web];
        js(@"document.getElementById('in').focus(); 'focused'", "page focus()");
    });
    add(600, [] { typeKeys("f"); });
    add(800, [] { focusSnap("F6 programmatic makeFirstResponder(web)+focus(), type 'f'"); });
    add(300, [] { QPointF c = fieldCenter(); clickAt(c.x(), c.y()); });
    add(400, [] { typeKeys("\t"); });
    add(500, [] { typeKeys("t"); });
    add(800, [] { focusSnap("F7 click field, press Tab, type 't' (does Tab leave Qt?)"); });
    // 5. Idle
    if (noIdle) { add(300, [] { L("DONE (idle skipped)"); QGuiApplication::quit(); }); }
    add(300, [] { clearAllFocus(); });
    add(3000, [] { focusSnap("I-A nothing focused"); idleStart("A nothing focused"); });
    add(60000, [] { idleEnd("A nothing focused"); });
    add(100, [] { S.field->forceActiveFocus(); [S.nsWin makeFirstResponder:S.nsWin.contentView]; });
    add(2000, [] { focusSnap("I-B QML field focused"); idleStart("B QML field focused (caret)"); });
    add(60000, [] { idleEnd("B QML field focused (caret)"); });
    add(100, [] { [S.nsWin makeFirstResponder:S.web]; js(@"document.getElementById('in').focus(); 'focused'", "page focus()"); });
    add(2000, [] { focusSnap("I-C page input focused"); idleStart("C page input focused (WebKit caret)"); });
    add(60000, [] { idleEnd("C page input focused (WebKit caret)"); });
    add(500, [] { L("DONE"); QGuiApplication::quit(); });

    static size_t next = 0;
    static std::function<void()> runNext = [] {
        if (next >= steps.size()) return;
        Step &s = steps[next++];
        QTimer::singleShot(s.first, [f = s.second] { f(); runNext(); });
    };
    if (QCoreApplication::arguments().contains("--manual")) {
        L("MANUAL mode: use the sidebar buttons; quit with Cmd+Q");
        S.root->setProperty("manual", true);
        return app.exec();
    }
    runNext();
    return app.exec();
}
