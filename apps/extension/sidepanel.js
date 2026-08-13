const state = {
  runtimeReady: false,
  runtimeError: null,
  windowId: null,
  projects: [],
  project: null,
  tabs: []
};

const element = (id) => document.getElementById(id);
const projectSelect = element("project-select");
const bindButton = element("bind-project-button");
const runtimeStatus = element("runtime-status");
const projectCard = element("project-card");
const tabPicker = element("tab-picker");
const notice = element("notice");
const runtimeDetails = element("runtime-details");
const runtimeDetailMessage = element("runtime-detail-message");

element("refresh-button").addEventListener("click", () => refresh());
bindButton.addEventListener("click", () => bindSelectedProject());
element("create-project-form").addEventListener("submit", (event) => createProject(event));
element("capture-current-button").addEventListener("click", () => captureCurrentPage());
element("toggle-tabs-button").addEventListener("click", () => showTabPicker());
element("close-tabs-button").addEventListener("click", () => closeTabPicker());
element("capture-selected-button").addEventListener("click", () => captureSelectedTabs());
element("restore-button").addEventListener("click", () => restoreWorkingSet());

await refresh();

async function refresh({ preserveNotice = false } = {}) {
  if (!preserveNotice) clearNotice();
  setBusy(true);
  try {
    const [health, projectsResponse] = await Promise.all([
      runtime("health.check"),
      runtime("projects.list")
    ]);
    state.runtimeReady = true;
    state.runtimeError = null;
    state.projects = projectsResponse.projects;
    runtimeStatus.textContent = `Local Runtime · ${health.projectCount} Project${health.projectCount === 1 ? "" : "s"}`;
    runtimeStatus.className = "status-chip ready";
    runtimeDetails.hidden = true;

    await refreshWindowBinding();
  } catch (error) {
    state.runtimeReady = false;
    state.runtimeError = error.message;
    state.windowId = null;
    state.projects = [];
    state.project = null;
    projectCard.hidden = true;
    renderProjectSelect("");
    runtimeStatus.textContent = "Runtime needs setup";
    runtimeStatus.className = "status-chip problem";
    runtimeDetailMessage.textContent = `${error.message} Extension ID: ${chrome.runtime.id}.`;
    runtimeDetails.hidden = false;
    setNotice(error.message, "error");
  } finally {
    setBusy(false);
  }
}

async function refreshWindowBinding() {
  try {
    const { windowId } = await request("browser.current_window");
    state.windowId = windowId;
    const bindingResponse = await runtime("views.get_binding", { windowRef: String(windowId) });
    renderProjectSelect(bindingResponse.binding?.projectId || "");
    await loadBoundProject(bindingResponse.binding?.projectId);
  } catch (error) {
    state.windowId = null;
    state.project = null;
    projectCard.hidden = true;
    renderProjectSelect("");
    element("window-binding").textContent = "The local Runtime is ready, but this browser window is not available yet. Reopen Dunton from its toolbar button, then press Refresh.";
    runtimeDetailMessage.textContent = `${error.message} Extension ID: ${chrome.runtime.id}.`;
    runtimeDetails.hidden = false;
  }
}

async function createProject(event) {
  event.preventDefault();
  if (!requireRuntime()) return;
  const form = new FormData(event.currentTarget);
  setBusy(true);
  try {
    const response = await runtime("projects.create", {
      name: form.get("name"),
      objective: form.get("objective"),
      mode: form.get("mode")
    });
    if (state.windowId !== null) {
      await runtime("views.bind_project", { windowRef: String(state.windowId), projectId: response.project.projectId });
    }
    event.currentTarget.reset();
    setNotice(
      state.windowId === null
        ? `Created “${response.project.name}” locally. Reopen Dunton from its toolbar button to bind it to this window.`
        : `Created “${response.project.name}” locally.`,
      "success"
    );
    await refresh({ preserveNotice: true });
  } catch (error) {
    setNotice(error.message, "error");
  } finally {
    setBusy(false);
  }
}

async function bindSelectedProject() {
  const projectId = projectSelect.value;
  if (!requireRuntime() || !requireWindow()) return;
  if (!projectId) {
    setNotice("Choose a Dunton Project first.", "error");
    return;
  }
  setBusy(true);
  try {
    await runtime("views.bind_project", { windowRef: String(state.windowId), projectId });
    setNotice("This window now uses that Project.", "success");
    await refresh();
  } catch (error) {
    setNotice(error.message, "error");
  } finally {
    setBusy(false);
  }
}

async function captureCurrentPage() {
  if (!requireRuntime() || !requireProject()) return;
  setBusy(true);
  try {
    const result = await request("browser.capture_current", { projectId: state.project.projectId });
    setNotice(`Captured ${result.captured.length} page into this Project.`, "success");
    await loadBoundProject(state.project.projectId);
  } catch (error) {
    setNotice(error.message, "error");
  } finally {
    setBusy(false);
  }
}

async function showTabPicker() {
  if (!requireRuntime() || !requireProject()) return;
  clearNotice();
  try {
    const granted = await chrome.permissions.request({ permissions: ["tabs"] });
    if (!granted) {
      setNotice("Chrome needs permission to show the other tab titles and URLs in this window.", "error");
      return;
    }
    const response = await request("browser.list_window_tabs");
    state.tabs = response.tabs;
    renderTabs();
    tabPicker.hidden = false;
  } catch (error) {
    setNotice(error.message, "error");
  }
}

function closeTabPicker() {
  tabPicker.hidden = true;
  state.tabs = [];
  chrome.permissions.remove({ permissions: ["tabs"] }).catch(() => undefined);
}

async function captureSelectedTabs() {
  if (!requireRuntime() || !requireProject()) return;
  const selected = [...document.querySelectorAll("input[name='capture-tab']:checked")]
    .map((input) => Number(input.value));
  if (!selected.length) {
    setNotice("Choose at least one page first.", "error");
    return;
  }
  const origins = [...new Set(state.tabs
    .filter((tab) => selected.includes(tab.id))
    .map((tab) => originPattern(tab.url))
    .filter(Boolean))];
  try {
    const granted = await chrome.permissions.request({ origins });
    if (!granted) {
      setNotice("Dunton needs access only to the selected page origins to capture them.", "error");
      return;
    }
    setBusy(true);
    const result = await request("browser.capture_tabs", { projectId: state.project.projectId, tabIds: selected });
    const skipped = result.skipped?.length ? ` ${result.skipped.length} page${result.skipped.length === 1 ? " was" : "s were"} skipped for safety.` : "";
    setNotice(`Captured ${result.captured.length} page${result.captured.length === 1 ? "" : "s"}.${skipped}`, "success");
    await loadBoundProject(state.project.projectId);
  } catch (error) {
    setNotice(error.message, "error");
  } finally {
    await chrome.permissions.remove({ origins }).catch(() => undefined);
    closeTabPicker();
    setBusy(false);
  }
}

async function restoreWorkingSet() {
  if (!requireRuntime() || !requireProject()) return;
  setBusy(true);
  try {
    const { resources } = await runtime("projects.restore_working_set", { projectId: state.project.projectId });
    if (!resources.length) {
      setNotice("There are no saved web resources in this Working Set yet.", "error");
      return;
    }
    const result = await request("browser.open_resources", { resources });
    setNotice(`Opened ${result.opened} saved page${result.opened === 1 ? "" : "s"} in background tabs.`, "success");
  } catch (error) {
    setNotice(error.message, "error");
  } finally {
    setBusy(false);
  }
}

async function loadBoundProject(projectId) {
  if (!projectId) {
    state.project = null;
    projectCard.hidden = true;
    element("window-binding").textContent = "Choose a Project to make this window's work durable.";
    return;
  }
  const { project } = await runtime("projects.get", { projectId });
  state.project = project;
  projectCard.hidden = false;
  element("current-project-heading").textContent = project.name;
  element("project-objective-display").textContent = project.objective;
  element("project-reentry").textContent = `${project.reentry.workingResourceCount} working resource${project.reentry.workingResourceCount === 1 ? "" : "s"} · ${project.reentry.nextAction}`;
  element("window-binding").textContent = `This window is using “${project.name}” on this device.`;
}

function renderProjectSelect(boundProjectId) {
  projectSelect.replaceChildren();
  const placeholder = new Option(state.projects.length ? "Choose a Project" : "No Projects yet", "");
  projectSelect.add(placeholder);
  for (const project of state.projects) {
    const option = new Option(project.name, project.projectId, false, project.projectId === boundProjectId);
    projectSelect.add(option);
  }
  projectSelect.disabled = !state.runtimeReady || state.projects.length === 0;
  bindButton.disabled = projectSelect.disabled || state.windowId === null;
  bindButton.title = state.windowId === null ? "Reopen Dunton from its toolbar button, then press Refresh." : "";
}

function renderTabs() {
  const list = element("tab-list");
  list.replaceChildren();
  for (const tab of state.tabs) {
    const label = document.createElement("label");
    label.className = "tab-choice";
    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.name = "capture-tab";
    checkbox.value = String(tab.id);
    checkbox.checked = tab.active;
    const text = document.createElement("span");
    const title = document.createElement("span");
    title.className = "tab-title";
    title.textContent = tab.title;
    const url = document.createElement("span");
    url.className = "tab-url";
    url.textContent = tab.url;
    text.append(title, url);
    label.append(checkbox, text);
    list.append(label);
  }
}

function setBusy(busy) {
  document.querySelectorAll("button, input, select, textarea").forEach((control) => {
    if (control.id === "project-select" || control.id === "bind-project-button") return;
    control.disabled = busy;
  });
  projectSelect.disabled = busy || !state.runtimeReady || state.projects.length === 0;
  bindButton.disabled = busy || !state.runtimeReady || state.projects.length === 0 || state.windowId === null;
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

function originPattern(value) {
  try {
    const url = new URL(value);
    return (url.protocol === "https:" || url.protocol === "http:") ? `${url.protocol}//${url.host}/*` : null;
  } catch {
    return null;
  }
}

function requireRuntime() {
  if (state.runtimeReady) return true;
  setNotice(state.runtimeError || "Dunton's local Runtime is not ready. Press Refresh after checking the Runtime connection details.", "error");
  return false;
}

function requireWindow() {
  if (state.windowId !== null) return true;
  setNotice("Reopen Dunton from its toolbar button on this browser window, then press Refresh.", "error");
  return false;
}

function requireProject() {
  if (state.project) return true;
  setNotice("Choose or create a Dunton Project for this window first.", "error");
  return false;
}
