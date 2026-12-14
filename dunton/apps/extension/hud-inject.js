/**
 * Dunton HUD mount (extension-hud charter). Injected only by the explicit
 * toggle-dunton-hud command; running it again closes the HUD.
 *
 * This script holds no Project data. The HUD is an extension-origin iframe,
 * so a hostile page cannot read the Thread, its sources, or its answers —
 * which it could if the UI lived in the page's own DOM, even in a closed
 * shadow root. The page sees only an opaque frame.
 *
 * Close, Escape, and navigation remove the frame and every listener added
 * here. Nothing persists across navigation.
 */
(() => {
  const existing = globalThis.__duntonHud;
  if (existing) {
    existing.close();
    return;
  }

  const MOUNTS = {
    sidebar: "top: 0; right: 0; width: 360px; height: 100vh;",
    floating: "right: 16px; bottom: 16px; width: 380px; height: 480px; max-height: calc(100vh - 32px); border-radius: 14px;",
    drawer: "left: 0; right: 0; bottom: 0; width: 100vw; height: 40vh; min-height: 260px;"
  };
  const NARROW_PX = 600;
  const extensionOrigin = new URL(chrome.runtime.getURL("")).origin;

  const host = document.createElement("dunton-hud");
  const root = host.attachShadow({ mode: "closed" });
  const sheet = new CSSStyleSheet();
  root.adoptedStyleSheets = [sheet];
  const frame = document.createElement("iframe");
  frame.title = "Dunton";
  frame.src = chrome.runtime.getURL("hud.html");
  root.append(frame);

  let preferred = window.innerWidth < NARROW_PX ? "drawer" : "sidebar";

  function layout() {
    // A narrow viewport always gets the drawer; the frame is never reloaded,
    // so a pending selection or draft survives the change.
    const mount = window.innerWidth < NARROW_PX && preferred === "sidebar" ? "drawer" : preferred;
    sheet.replaceSync(`
      :host { all: initial; }
      iframe {
        position: fixed; z-index: 2147483647; border: 0; margin: 0; padding: 0;
        background: transparent; color-scheme: normal;
        box-shadow: 0 12px 40px rgba(0, 0, 0, .28);
        ${MOUNTS[mount]}
      }
    `);
    frame.dataset.mount = mount;
  }

  const listeners = [];
  const listen = (target, type, handler, options) => {
    if (!target) return;
    target.addEventListener(type, handler, options);
    listeners.push(() => target.removeEventListener(type, handler, options));
  };

  // The page owns the host element and could remove it directly; treat that
  // as a close so no listener outlives the frame.
  const detachWatch = new MutationObserver(() => {
    if (!host.isConnected) close();
  });

  function close() {
    detachWatch.disconnect();
    for (const remove of listeners.splice(0)) remove();
    host.remove();
    delete globalThis.__duntonHud;
  }

  listen(window, "keydown", (event) => {
    if (event.key === "Escape") close();
  }, true);
  listen(window, "message", (event) => {
    // Only the HUD frame itself may steer the mount; a page cannot forge
    // event.source, and the origin must be this extension's.
    if (event.source !== frame.contentWindow || event.origin !== extensionOrigin) return;
    const data = event.data;
    if (data?.type === "dunton-hud:close") close();
    if (data?.type === "dunton-hud:mount" && Object.hasOwn(MOUNTS, data.mount)) {
      preferred = data.mount;
      layout();
    }
  });
  listen(window, "resize", layout);
  listen(window, "pagehide", close);
  listen(window, "popstate", close);
  listen(globalThis.navigation, "navigate", close);

  layout();
  document.documentElement.append(host);
  detachWatch.observe(document, { childList: true, subtree: true });
  globalThis.__duntonHud = { close, listenerCount: () => listeners.length };
})();
