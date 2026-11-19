import QtQuick
import QtQuick.Controls
import QtQuick.Window

Window {
    id: root
    width: 1000; height: 700
    visible: true
    title: "Dunton Qt hosting probe"
    color: "#e8e8ec"

    property bool manual: false
    property var pField: field
    property var pItemPopup: itemPopup
    property var pWindowPopup: windowPopup
    property var pFloater: floater

    Rectangle {
        width: 260; height: root.height
        color: "#e8e8ec"
        Column {
            x: 16; y: 16; spacing: 10
            Text { text: "Sidebar (Qt Quick)" }
            TextField { id: field; width: 228; placeholderText: "command box" }
            // Manual-check controls (shown with --manual only).
            Button { visible: root.manual; text: "Toggle Popup.Item (magenta)"; onClicked: itemPopup.opened ? itemPopup.close() : itemPopup.open() }
            Button { visible: root.manual; text: "Toggle Popup.Window (yellow)"; onClicked: windowPopup.opened ? windowPopup.close() : windowPopup.open() }
            Button { visible: root.manual; text: "Toggle floating Window (blue)"; onClicked: floater.visible = !floater.visible }
        }
    }

    // Page view: WKWebView wrapped by QWindow::fromWinId, set from C++ as context property.
    WindowContainer {
        x: 260; y: 0
        width: root.width - 260; height: root.height
        window: pageWindow
    }

    // In-scene popup (default popupType: Item). Overlaps sidebar AND page.
    Popup {
        id: itemPopup
        x: 160; y: 120; width: 320; height: 220
        popupType: Popup.Item
        padding: 0
        closePolicy: Popup.NoAutoClose
        background: Rectangle { color: "#ff00ff" }
        contentItem: Text { text: "Popup.Item"; color: "white" }
    }

    // Qt 6.8+ popup hosted in its own top-level window.
    Popup {
        id: windowPopup
        x: 160; y: 120; width: 320; height: 220
        popupType: Popup.Window
        padding: 0
        closePolicy: Popup.NoAutoClose
        background: Rectangle { color: "#ffcc00" }
        contentItem: Text { text: "Popup.Window" }
    }

    // Manual workaround: a separate frameless tool window that follows the main window.
    Window {
        id: floater
        transientParent: root
        flags: Qt.Tool | Qt.FramelessWindowHint
        width: 320; height: 220
        x: root.x + 160; y: root.y + 120
        color: "#2050ff"
        visible: false
        Text { anchors.centerIn: parent; text: "floating Window"; color: "white" }
    }
}
