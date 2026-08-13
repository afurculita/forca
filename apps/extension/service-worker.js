import { createRequest, NATIVE_HOST_NAME } from "./vendor/runtime-protocol.js";

const SENSITIVE_QUERY_KEYS = new Set([
  "access_token", "auth", "authorization", "code", "credential", "id_token",
  "key", "password", "session", "sig", "signature", "state", "token"
]);
const SENSITIVE_HOSTS = new Set([
  "accounts.google.com",
  "login.microsoftonline.com",
  "login.live.com",
  "appleid.apple.com",
  "paypal.com",
  "www.paypal.com"
]);

chrome.runtime.onInstalled.addListener(() => {
  chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true }).catch(() => undefined);
});

chrome.commands.onCommand.addListener(async (command) => {
  if (command !== "open-dunton-panel") return;
  const window = await chrome.windows.getLastFocused();
  if (window.id) await chrome.sidePanel.open({ windowId: window.id });
});

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  handleSurfaceMessage(message)
    .then((data) => sendResponse({ ok: true, data }))
    .catch((error) => sendResponse({ ok: false, error: toSurfaceError(error) }));
  return true;
});

async function handleSurfaceMessage(message) {
  if (!message || typeof message !== "object") throw new Error("Invalid Dunton request.");
  switch (message.type) {
    case "runtime.request":
      return requestRuntime(message.requestType, message.payload);
    case "browser.capture_current":
      return captureCurrentPage(message.projectId);
    case "browser.list_window_tabs":
      return listCurrentWindowTabs();
    case "browser.capture_tabs":
      return captureSelectedTabs(message.projectId, message.tabIds);
    case "browser.open_resources":
      return openResources(message.resources);
    case "browser.current_window":
      return { windowId: await currentWindowId() };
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

async function captureCurrentPage(projectId) {
  assertProjectId(projectId);
  const windowId = await currentWindowId();
  const [tab] = await chrome.tabs.query({ active: true, windowId });
  if (!tab?.id) throw new Error("Open a normal web page before capturing it.");
  const source = await extractSource(tab.id);
  return requestRuntime("resources.capture", {
    projectId,
    method: "browser.capture.current_page",
    sources: [source]
  });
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
        title: tab.title || tab.url,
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
  const capturable = tabs.filter((tab) => tab.id && isHttpUrl(tab.url));
  if (capturable.length !== uniqueTabIds.length) {
    throw new Error("Dunton can capture only normal http or https pages.");
  }
  const sources = [];
  const skipped = [];
  for (const tab of capturable) {
    try {
      sources.push(await extractSource(tab.id));
    } catch (error) {
      skipped.push({ title: tab.title || tab.url, reason: error.message });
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
  const url = sanitizeCaptureUrl(captured.url);
  let canonicalUrl;
  if (captured.canonicalUrl) {
    try {
      const candidate = sanitizeCaptureUrl(captured.canonicalUrl);
      if (new URL(candidate).origin === new URL(url).origin) canonicalUrl = candidate;
    } catch {
      // A malformed or credential-bearing canonical URL is simply not retained.
    }
  }
  return {
    title: text(captured.title || url, 2_000),
    url,
    ...(canonicalUrl ? { canonicalUrl } : {}),
    excerpt: text(captured.excerpt || "", 12_000),
    ...(captured.language ? { language: text(captured.language, 64) } : {}),
    state: "working"
  };
}

function sanitizeCaptureUrl(rawUrl) {
  const parsed = new URL(rawUrl);
  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
    throw new Error("Dunton captures only normal web pages.");
  }
  if (SENSITIVE_HOSTS.has(parsed.hostname.toLowerCase())) {
    throw new Error("Dunton does not capture sign-in or payment pages.");
  }
  for (const key of parsed.searchParams.keys()) {
    if (SENSITIVE_QUERY_KEYS.has(key.toLowerCase())) {
      throw new Error("Dunton does not store URLs that appear to contain a credential or sign-in token.");
    }
  }
  parsed.hash = "";
  return parsed.toString();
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
  const prohibitedPath = /(?:^|\/)(?:login|log-in|signin|sign-in|signup|sign-up|account|billing|checkout|payment|admin)(?:\/|$)/i;
  const sensitiveHost = new Set([
    "accounts.google.com",
    "login.microsoftonline.com",
    "login.live.com",
    "appleid.apple.com",
    "paypal.com",
    "www.paypal.com"
  ]);
  const compact = (value) => String(value || "").replace(/\s+/g, " ").trim();
  const url = new URL(window.location.href);
  if (url.protocol !== "https:" && url.protocol !== "http:") {
    return { ok: false, reason: "Dunton captures only normal web pages." };
  }
  if (sensitiveHost.has(url.hostname.toLowerCase()) || prohibitedPath.test(url.pathname)) {
    return { ok: false, reason: "Dunton does not capture sign-in, payment, or admin pages." };
  }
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
