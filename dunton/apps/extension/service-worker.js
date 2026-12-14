import {
  createRequest,
  evaluateCaptureUrl,
  MAX_CAPTURE_EXCERPT_CHARS,
  MAX_CAPTURE_TITLE_CHARS,
  NATIVE_HOST_NAME,
  retainCanonicalUrl,
  safeTabLabel
} from "./vendor/runtime-protocol.js";

chrome.runtime.onInstalled.addListener(() => {
  chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true }).catch(() => undefined);
});

chrome.runtime.onStartup.addListener(() => {
  // Architecture §3: bindings are browser-session-scoped because Chrome
  // window ids are reused across restarts. Clear them wholesale at startup.
  // A missed reset (extension reload/crash, unpaired Runtime) is an accepted
  // residual risk — the stale binding is a visible UX defect only, never a
  // silent wrong-Project write — so failure here is deliberately swallowed:
  // there is no user surface at startup, and §7's fail-fast contract governs
  // user-initiated mutations. Do NOT add window/tab lifecycle listeners or
  // retries to compensate.
  requestRuntime("views.reset_bindings").catch(() => undefined);
});

chrome.commands.onCommand.addListener(async (command, tab) => {
  if (command === "toggle-dunton-hud") {
    // The HUD exists only after this explicit hotkey. activeTab is granted
    // for this one tab by the command itself; no host permission is used.
    if (tab?.id && isHttpUrl(tab.url)) {
      await chrome.scripting.executeScript({ target: { tabId: tab.id }, files: ["hud-inject.js"] }).catch(() => undefined);
    }
    return;
  }
  if (command !== "open-dunton-panel") return;
  const window = await chrome.windows.getLastFocused();
  if (window.id) await chrome.sidePanel.open({ windowId: window.id });
});

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  handleSurfaceMessage(message, sender)
    .then((data) => sendResponse({ ok: true, data }))
    .catch((error) => sendResponse({ ok: false, error: toSurfaceError(error) }));
  return true;
});

async function handleSurfaceMessage(message, sender = {}) {
  if (!message || typeof message !== "object") throw new Error("Invalid Dunton request.");
  switch (message.type) {
    case "runtime.request":
      return requestRuntime(message.requestType, message.payload);
    case "browser.capture_current":
      return captureCurrentPage(message.projectId, sender.tab);
    case "browser.list_window_tabs":
      return listCurrentWindowTabs();
    case "browser.capture_tabs":
      return captureSelectedTabs(message.projectId, message.tabIds);
    case "browser.open_resources":
      return openResources(message.resources);
    case "browser.current_window":
      // A HUD frame lives in one tab: its window is that tab's, exactly.
      return { windowId: Number.isInteger(sender.tab?.windowId) ? sender.tab.windowId : await currentWindowId() };
    case "browser.page_metadata":
      return pageMetadata(sender.tab);
    case "browser.extract_current":
      return extractCurrentPage(sender.tab);
    default:
      throw new Error("This Dunton action is not available.");
  }
}

async function requestRuntime(type, payload = {}) {
  const response = await chrome.runtime.sendNativeMessage(NATIVE_HOST_NAME, createRequest(type, payload));
  if (!response?.ok) {
    const error = new Error(response?.error?.message || "The Dunton Runtime could not complete that request.");
    error.code = response?.error?.code;
    throw error;
  }
  return response.data;
}

async function captureCurrentPage(projectId, senderTab) {
  assertProjectId(projectId);
  const tab = senderTab?.id ? senderTab : await activeTab();
  if (!tab?.id) throw new Error("Open a normal web page before capturing it.");
  if (typeof tab.url === "string" && tab.url) {
    const evaluated = evaluateCaptureUrl(tab.url);
    if (!evaluated.ok) throw new Error(evaluated.message);
  }
  const source = await extractSource(tab.id);
  return requestRuntime("resources.capture", {
    projectId,
    method: "browser.capture.current_page",
    sources: [source]
  });
}

async function activeTab() {
  const windowId = await currentWindowId();
  const [tab] = await chrome.tabs.query({ active: true, windowId });
  return tab;
}

/**
 * Tab metadata only — title and a policy-sanitized URL — for an explicit
 * capture confirmation or a page chat's pending-capture chip. Reads no
 * document body.
 */
async function pageMetadata(senderTab) {
  const tab = senderTab?.id ? senderTab : await activeTab();
  const evaluated = typeof tab?.url === "string" ? evaluateCaptureUrl(tab.url) : { ok: false, message: "Dunton cannot read this tab's address." };
  return {
    title: safeTabLabel(tab?.title, tab?.url),
    url: evaluated.ok ? evaluated.url : null,
    capturable: evaluated.ok,
    ...(evaluated.ok ? {} : { reason: evaluated.message })
  };
}

/** The excerpt for a page chat's first send; nothing is stored here. */
async function extractCurrentPage(senderTab) {
  const tab = senderTab?.id ? senderTab : await activeTab();
  if (!tab?.id || typeof tab.url !== "string") throw new Error("Open a normal web page first.");
  const evaluated = evaluateCaptureUrl(tab.url);
  if (!evaluated.ok) throw new Error(evaluated.message);
  return { source: await extractSource(tab.id) };
}

async function listCurrentWindowTabs() {
  const windowId = await currentWindowId();
  const tabs = await chrome.tabs.query({ windowId });
  return {
    windowId,
    tabs: tabs
      .filter((tab) => tab.id && isHttpUrl(tab.url))
      .map((tab) => ({
        id: tab.id,
        title: safeTabLabel(tab.title, tab.url),
        url: tab.url,
        active: Boolean(tab.active),
        pinned: Boolean(tab.pinned)
      }))
  };
}

async function captureSelectedTabs(projectId, tabIds) {
  assertProjectId(projectId);
  if (!Array.isArray(tabIds) || tabIds.length === 0 || tabIds.length > 10) {
    throw new Error("Choose between one and ten tabs to capture.");
  }
  const uniqueTabIds = [...new Set(tabIds.filter(Number.isInteger))];
  if (uniqueTabIds.length !== tabIds.length) throw new Error("The selected tabs are invalid.");
  const tabs = await Promise.all(uniqueTabIds.map((tabId) => chrome.tabs.get(tabId)));
  const sources = [];
  const skipped = [];
  for (const tab of tabs) {
    const label = safeTabLabel(tab.title, tab.url);
    if (!tab.id || typeof tab.url !== "string" || !tab.url) {
      skipped.push({ title: label, reason: "Dunton cannot read this tab's address." });
      continue;
    }
    const evaluated = evaluateCaptureUrl(tab.url);
    if (!evaluated.ok) {
      skipped.push({ title: label, reason: evaluated.message });
      continue;
    }
    try {
      sources.push(await extractSource(tab.id));
    } catch {
      // Never pass Chrome's raw error text through: executeScript's
      // permission-denied message embeds the offending tab URL verbatim
      // (same secret-leak class as the label above), so this sink gets the
      // same non-echoing, fixed reason already used for extraction failure.
      skipped.push({ title: label, reason: "Dunton could not safely capture this page." });
    }
  }
  if (sources.length === 0) {
    throw new Error(skipped[0]?.reason || "None of the selected pages can be captured safely.");
  }
  const result = await requestRuntime("resources.capture", {
    projectId,
    method: "browser.capture.selected_tabs",
    sources
  });
  return { ...result, skipped };
}

async function openResources(resources) {
  if (!Array.isArray(resources)) throw new Error("The Working Set is unavailable.");
  const urls = resources
    .map((resource) => resource?.url)
    .filter((url) => isHttpUrl(url))
    .slice(0, 30);
  for (const url of urls) {
    await chrome.tabs.create({ url, active: false });
  }
  return { opened: urls.length };
}

async function extractSource(tabId) {
  const [result] = await chrome.scripting.executeScript({
    target: { tabId },
    func: extractReadablePage
  });
  const captured = result?.result;
  if (!captured?.ok) throw new Error(captured?.reason || "Dunton could not safely capture this page.");
  return normalizeCapturedSource(captured);
}

function normalizeCapturedSource(captured) {
  // Pre-flight courtesy check (§5): the vendored module is byte-identical to
  // the Runtime's authoritative policy, so a violation is refused here with
  // the same reason the Runtime would give.
  const evaluated = evaluateCaptureUrl(captured.url);
  if (!evaluated.ok) throw new Error(evaluated.message);
  const url = evaluated.url;
  const canonicalUrl = retainCanonicalUrl(captured.canonicalUrl, url);
  return {
    title: text(captured.title || url, MAX_CAPTURE_TITLE_CHARS),
    url,
    ...(canonicalUrl ? { canonicalUrl } : {}),
    excerpt: text(captured.excerpt || "", MAX_CAPTURE_EXCERPT_CHARS),
    ...(captured.language ? { language: text(captured.language, 64) } : {}),
    state: "working"
  };
}

function isHttpUrl(value) {
  try {
    const parsed = new URL(value);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

async function currentWindowId() {
  const window = await chrome.windows.getLastFocused();
  if (!Number.isInteger(window.id)) throw new Error("Dunton could not find the active browser window.");
  return window.id;
}

function assertProjectId(value) {
  if (typeof value !== "string" || !value) throw new Error("Choose a Dunton Project first.");
}

function text(value, maximum) {
  return String(value).replace(/\s+/g, " ").trim().slice(0, maximum);
}

function toSurfaceError(error) {
  const message = String(error?.message || error);
  if (/native messaging host|native host|host not found/i.test(message)) {
    return {
      code: "runtime_unavailable",
      message: "Dunton's local Runtime is not installed for this extension yet. Follow the extension README, then reload it."
    };
  }
  if (/cannot access contents of url|cannot access a chrome:|missing host permission|requires host permission/i.test(message)) {
    return {
      code: "capture_permission_required",
      message: "To capture this page, click Dunton's toolbar button while this normal web page is active, then use Capture current page. Chrome grants that page access only for this explicit action."
    };
  }
  return { code: error?.code || "request_failed", message };
}

/**
 * Runs in the untrusted page's renderer. It deliberately reads only selected
 * text or a bounded visible-text excerpt; no cookies, form values, storage,
 * private frames, screenshots, or hidden DOM are requested.
 */
function extractReadablePage() {
  const maximum = 12_000;
  const compact = (value) => String(value || "").replace(/\s+/g, " ").trim();
  const url = new URL(window.location.href);
  const inputs = [...document.querySelectorAll("input, textarea, select")];
  const passwordControl = inputs.some((input) => input instanceof HTMLInputElement && input.type === "password");
  if (passwordControl || inputs.length > 8) {
    return { ok: false, reason: "Dunton does not capture form-heavy pages." };
  }
  const selectedText = compact(window.getSelection()?.toString());
  const readingRoot = document.querySelector("article, main, [role='main']") || document.body;
  const excerpt = compact(selectedText || readingRoot?.innerText).slice(0, maximum);
  const canonical = document.querySelector("link[rel='canonical']")?.href;
  return {
    ok: true,
    title: compact(document.title || url.hostname).slice(0, 2_000),
    url: url.href,
    canonicalUrl: canonical || undefined,
    excerpt,
    language: document.documentElement.lang || undefined
  };
}
