import { createPageChat } from "./page-chat.js";
import { createThreadsPanel } from "./threads.js";

/**
 * The Dunton HUD page (extension-hud charter). It runs inside an
 * extension-origin iframe mounted by hud-inject.js, and calls exactly the same
 * typed Runtime requests as the side panel. It shows only Runtime-confirmed
 * Project facts; the current page's identity appears only inside the explicit
 * capture confirmation. The action rail makes no model request and writes
 * nothing by itself.
 */

const element = (id) => document.getElementById(id);
const state = { windowId: null, project: null };
const embedded = window.parent !== window;
// "Open in a tab" (06b) mounts one promoted Thread directly; no page context.
const standalone = new URLSearchParams(location.search);

const notice = element("notice");
const threads = createThreadsPanel({ element, runtime, setNotice, clearNotice });
const pageChat = createPageChat({
  element,
  request,
  runtime,
  setNotice,
  onPromoted: async (projectId, threadId) => {
    await loadProject(projectId, { threadId });
    showTab("thread");
  }
});

guardAgainstObscuring();

element("hud-tab-thread").addEventListener("click", () => showTab("thread"));
element("hud-tab-page").addEventListener("click", () => showTab("page"));

element("hud-close").addEventListener("click", () => closeHud());
element("hud-mount").addEventListener("change", (event) => postToMount({ type: "dunton-hud:mount", mount: event.target.value }));
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") closeHud();
});
element("hud-capture-button").addEventListener("click", () => showCaptureConfirm());
element("hud-capture-confirm-button").addEventListener("click", () => captureThisPage());
element("hud-capture-cancel").addEventListener("click", () => {
  element("hud-capture-confirm").hidden = true;
});
for (const id of ["hud-tabs-button", "hud-restore-button", "hud-open-button", "hud-choose-button"]) {
  // Tab choice, restore, and binding are durable, reviewable decisions: the
  // HUD hands them to the side panel instead of re-implementing them.
  element(id).addEventListener("click", () => openSidePanel());
}

start();

async function start() {
  element("hud-mount").hidden = !embedded;
  if (standalone.has("projectId")) {
    element("hud-tabs").hidden = true;
    try {
      await loadProject(standalone.get("projectId"), { threadId: standalone.get("threadId") });
      element("hud-project").querySelector(".hud-rail").hidden = true;
    } catch (error) {
      element("hud-state").textContent = `This Thread is unavailable: ${error.message}`;
    }
    return;
  }
  try {
    const { windowId } = await request("browser.current_window");
    state.windowId = windowId;
    const { binding } = await runtime("views.get_binding", { windowRef: String(windowId) });
    if (!binding) {
      element("hud-unbound").hidden = false;
      element("thread-card").hidden = true;
      element("hud-state").textContent = "Nothing from this page has been read or saved.";
      return;
    }
    await loadProject(binding.projectId);
  } catch (error) {
    element("hud-state").textContent = `Dunton's local Runtime is not ready: ${error.message} Your Projects are unchanged.`;
  }
}

/**
 * Anti-clickjacking. The embedding page controls the HUD's host element, so
 * it could make the frame transparent, transform it, or cover it and bait a
 * click onto "Grant and run once". IntersectionObserver v2 reports whether the
 * frame is really visible; until it is, every control is inert.
 */
function guardAgainstObscuring() {
  if (!embedded) return;
  const shell = document.querySelector("main");
  const setVisible = (visible) => {
    shell.inert = !visible;
    document.body.dataset.obscured = String(!visible);
    element("hud-obscured").hidden = visible;
  };
  let supported = true;
  try {
    const observer = new IntersectionObserver(([entry]) => {
      if (typeof entry.isVisible !== "boolean") {
        supported = false;
        setVisible(true);
        return;
      }
      setVisible(entry.isIntersecting && entry.isVisible);
    }, { trackVisibility: true, delay: 100, threshold: [0, 1] });
    setVisible(false);
    observer.observe(shell);
  } catch {
    supported = false;
  }
  if (!supported) setVisible(true);
}

async function showTab(tab) {
  element("hud-tab-thread").setAttribute("aria-selected", String(tab === "thread"));
  element("hud-tab-page").setAttribute("aria-selected", String(tab === "page"));
  element("page-chat").hidden = tab !== "page";
  element("thread-card").hidden = tab !== "thread" || !state.project;
  if (tab === "page") {
    try {
      await pageChat.open({ boundProject: state.project ? { projectId: state.project.projectId, name: state.project.name } : null });
    } catch (error) {
      setNotice(`The page chat is unavailable: ${error.message}`, "error");
    }
  }
}

async function loadProject(projectId, { threadId } = {}) {
  const { project } = await runtime("projects.get", { projectId });
  state.project = project;
  element("hud-project").hidden = false;
  element("hud-project-name").textContent = project.name;
  element("hud-objective").textContent = project.objective;
  const { reentry } = project;
  element("hud-reentry").textContent =
    `${reentry.workingResourceCount} working of ${reentry.resourceCount} saved page${reentry.resourceCount === 1 ? "" : "s"}` +
    `${reentry.lastChangedAt ? ` · changed ${new Date(reentry.lastChangedAt).toLocaleString()}` : ""}`;
  element("hud-state").textContent = "";
  element("hud-unbound").hidden = true;
  await threads.load(project, { threadId });
}

async function showCaptureConfirm() {
  if (!state.project) return;
  try {
    const page = await request("browser.page_metadata");
    element("hud-capture-title").textContent = page.title;
    element("hud-capture-url").textContent = page.url ?? page.reason;
    element("hud-capture-confirm-button").disabled = !page.capturable;
    element("hud-capture-confirm").hidden = false;
  } catch (error) {
    setNotice(error.message, "error");
  }
}

async function captureThisPage() {
  element("hud-capture-confirm").hidden = true;
  try {
    const result = await request("browser.capture_current", { projectId: state.project.projectId });
    const refreshed = result?.captured?.[0]?.outcome === "refreshed";
    setNotice(refreshed ? "Refreshed this page, already in the Project." : "Captured this page into the Project.", "success");
    await loadProject(state.project.projectId);
  } catch (error) {
    setNotice(error.message, "error");
  }
}

async function openSidePanel() {
  if (state.windowId === null) return;
  try {
    await chrome.sidePanel.open({ windowId: state.windowId });
  } catch (error) {
    setNotice(`Open the side panel from the Dunton toolbar button: ${error.message}`, "error");
  }
}

function closeHud() {
  if (embedded) postToMount({ type: "dunton-hud:close" });
  else window.close();
}

function postToMount(message) {
  // The mount checks event.source and origin; the message carries no data.
  if (embedded) window.parent.postMessage(message, "*");
}

function setNotice(message, kind) {
  notice.textContent = message;
  notice.className = `notice ${kind}`;
}

function clearNotice() {
  notice.textContent = "";
  notice.className = "notice";
}

async function request(type, payload = {}) {
  const response = await chrome.runtime.sendMessage({ type, ...payload });
  if (!response?.ok) {
    const error = new Error(response?.error?.message || "Dunton could not complete that action.");
    error.code = response?.error?.code;
    throw error;
  }
  return response.data;
}

async function runtime(requestType, payload = {}) {
  return request("runtime.request", { requestType, payload });
}
