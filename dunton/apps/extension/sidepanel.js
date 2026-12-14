import { evaluateCaptureUrl } from "./vendor/runtime-protocol.js";
import { createThreadsPanel } from "./threads.js";

const state = {
  runtimeReady: false,
  runtimeError: null,
  windowId: null,
  projects: [],
  project: null,
  tabs: [],
  restore: {
    projectId: null,
    resources: []
  },
  workshop: {
    drafts: [],
    modules: [],
    tasks: []
  }
};

const element = (id) => document.getElementById(id);
const projectSelect = element("project-select");
const bindButton = element("bind-project-button");
const runtimeStatus = element("runtime-status");
const projectCard = element("project-card");
const tabPicker = element("tab-picker");
const restorePicker = element("restore-picker");
const notice = element("notice");
const runtimeDetails = element("runtime-details");
const runtimeDetailMessage = element("runtime-detail-message");
const threads = createThreadsPanel({ element, runtime, setNotice, clearNotice });

element("refresh-button").addEventListener("click", () => refresh());
bindButton.addEventListener("click", () => bindSelectedProject());
element("create-project-form").addEventListener("submit", (event) => createProject(event));
element("capture-current-button").addEventListener("click", () => captureCurrentPage());
element("toggle-tabs-button").addEventListener("click", () => showTabPicker());
element("close-tabs-button").addEventListener("click", () => closeTabPicker());
element("capture-selected-button").addEventListener("click", () => captureSelectedTabs());
element("restore-button").addEventListener("click", () => showRestorePicker());
element("close-restore-button").addEventListener("click", () => closeRestorePicker());
element("restore-selected-button").addEventListener("click", () => openSelectedResources());
element("workshop-form").addEventListener("submit", (event) => createWorkshopDraft(event));
element("workshop-install-button").addEventListener("click", () => installWorkshopDraft());
element("workshop-module-state-button").addEventListener("click", () => toggleWorkshopModule());
element("workshop-task-form").addEventListener("submit", (event) => createWorkshopTask(event));
element("workshop-task-list").addEventListener("click", (event) => updateWorkshopTask(event));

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
    state.workshop = emptyWorkshop();
    projectCard.hidden = true;
    element("workshop-card").hidden = true;
    closeRestorePicker();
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
    state.workshop = emptyWorkshop();
    projectCard.hidden = true;
    element("workshop-card").hidden = true;
    closeRestorePicker();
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
    let bound = null;
    if (state.windowId !== null) {
      bound = await runtime("views.bind_project", { windowRef: String(state.windowId), projectId: response.project.projectId });
    }
    event.currentTarget.reset();
    setNotice(
      state.windowId === null
        ? `Created “${response.project.name}” locally. Reopen Dunton from its toolbar button to bind it to this window.`
        : `Created “${response.project.name}” locally.${durabilityNote(bound)}`,
      bound?.durability ? "warning" : "success"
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
    const bound = await runtime("views.bind_project", { windowRef: String(state.windowId), projectId });
    setNotice(
      `This window now uses that Project.${durabilityNote(bound)}`,
      bound.durability ? "warning" : "success"
    );
    await refresh({ preserveNotice: true });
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
    setNotice(
      `${captureOutcomeSummary(result.captured)}.${projectSizeNote(result)}${durabilityNote(result)}`,
      result.projectSize || result.durability ? "warning" : "success"
    );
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
    const skippedNote = result.skipped?.length
      ? ` Skipped ${result.skipped.length}: ${result.skipped.map((entry) => `${entry.title} — ${entry.reason}`).join(" · ")}`
      : "";
    setNotice(
      `${captureOutcomeSummary(result.captured)}.${projectSizeNote(result)}${durabilityNote(result)}${skippedNote}`,
      result.projectSize || result.durability ? "warning" : "success"
    );
    await loadBoundProject(state.project.projectId);
  } catch (error) {
    setNotice(error.message, "error");
  } finally {
    await chrome.permissions.remove({ origins }).catch(() => undefined);
    closeTabPicker();
    setBusy(false);
  }
}

async function showRestorePicker() {
  if (!requireRuntime() || !requireProject()) return;
  clearNotice();
  setBusy(true);
  const projectId = state.project.projectId;
  try {
    const { resources } = await runtime("projects.restore_working_set", { projectId });
    if (state.project?.projectId !== projectId) {
      // The bound Project changed while this fetch was in flight. These
      // resources belong to the Project that was bound when the request
      // started — never stamp them onto whatever is bound now. Abandon the
      // stale fetch instead of displaying it (TOCTOU re-gate 2026-08-21).
      closeRestorePicker();
      setNotice("This window's Project changed before the Working Set finished loading. Press Restore Working Set again.", "error");
      return;
    }
    // One shared URL policy (§5): rows pass through the same vendored
    // sanitizer capture uses. A row that passes renders AND opens the
    // sanitized URL — userinfo stripped per the recorded founder decision
    // (decisions.md 2026-08-21, applied at restore) — so the checklist
    // always displays exactly what confirming will open. A row that fails
    // is withheld, never opened; the Resource itself is untouched — and
    // withholding is never silent: when some rows survive, a warning
    // notice counts the withheld so a shorter list is always explained
    // (re-gate 2026-08-21).
    const restorable = resources
      .map((entry) => {
        if (typeof entry?.url !== "string") return null;
        const evaluated = evaluateCaptureUrl(entry.url);
        return evaluated.ok ? { ...entry, url: evaluated.url } : null;
      })
      .filter(Boolean);
    const withheld = resources.length - restorable.length;
    if (!resources.length) {
      closeRestorePicker();
      setNotice("There are no saved web resources in this Working Set yet.", "error");
      return;
    }
    if (!restorable.length) {
      closeRestorePicker();
      setNotice("None of this Working Set's saved pages can be reopened — their saved URLs are blocked by Dunton's URL policy. The Resources themselves are unchanged.", "error");
      return;
    }
    state.restore = { projectId, resources: restorable };
    renderRestoreChoices();
    restorePicker.hidden = false;
    if (withheld > 0) {
      setNotice(`${withheld} of this Working Set's saved pages can't be reopened — their saved URLs are blocked by Dunton's URL policy. The Resources themselves are unchanged.`, "warning");
    }
  } catch (error) {
    closeRestorePicker();
    setNotice(error.message, "error");
  } finally {
    setBusy(false);
  }
}

function renderRestoreChoices() {
  const list = element("restore-list");
  list.replaceChildren();
  state.restore.resources.forEach((entry, index) => {
    const label = document.createElement("label");
    label.className = "tab-choice";
    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.name = "restore-resource";
    checkbox.value = String(index);
    checkbox.checked = true;
    const text = document.createElement("span");
    const title = document.createElement("span");
    title.className = "tab-title";
    title.textContent = entry.title || entry.url;
    const url = document.createElement("span");
    url.className = "tab-url";
    url.textContent = entry.url;
    text.append(title, url);
    label.append(checkbox, text);
    list.append(label);
  });
}

function closeRestorePicker() {
  restorePicker.hidden = true;
  state.restore = { projectId: null, resources: [] };
  element("restore-list").replaceChildren();
}

async function openSelectedResources() {
  if (!requireRuntime() || !requireProject()) return;
  if (state.project.projectId !== state.restore.projectId) {
    closeRestorePicker();
    setNotice("This window's Project changed. Press Restore Working Set again.", "error");
    return;
  }
  const selected = [...document.querySelectorAll("input[name='restore-resource']:checked")]
    .map((input) => state.restore.resources[Number(input.value)])
    .filter(Boolean);
  if (!selected.length) {
    closeRestorePicker();
    setNotice("Opened no pages — none were selected.", "success");
    return;
  }
  setBusy(true);
  try {
    const result = await request("browser.open_resources", { resources: selected });
    closeRestorePicker();
    setNotice(`Opened ${result.opened} saved page${result.opened === 1 ? "" : "s"} in background tabs.`, "success");
  } catch (error) {
    setNotice(error.message, "error");
  } finally {
    setBusy(false);
  }
}

async function createWorkshopDraft(event) {
  event.preventDefault();
  if (!requireRuntime() || !requireProject()) return;
  const form = new FormData(event.currentTarget);
  setBusy(true);
  try {
    const response = await runtime("workshop.drafts.create", {
      projectId: state.project.projectId,
      request: form.get("request")
    });
    event.currentTarget.reset();
    setNotice(`“${response.draft.name}” is ready to review. It stays local until you add it.`, "success");
    await loadBoundProject(state.project.projectId);
  } catch (error) {
    setNotice(error.message, "error");
  } finally {
    setBusy(false);
  }
}

async function installWorkshopDraft() {
  if (!requireRuntime() || !requireProject()) return;
  const draft = readyWorkshopDraft();
  if (!draft) {
    setNotice("Draft a tracker before adding it to this Project.", "error");
    return;
  }
  setBusy(true);
  try {
    const response = await runtime("workshop.modules.install", {
      projectId: state.project.projectId,
      draftId: draft.draftId
    });
    setNotice(`“${response.module.name}” is now available in this Project.`, "success");
    await loadBoundProject(state.project.projectId);
  } catch (error) {
    setNotice(error.message, "error");
  } finally {
    setBusy(false);
  }
}

async function toggleWorkshopModule() {
  if (!requireRuntime() || !requireProject()) return;
  const module = activeWorkshopModule();
  if (!module) return;
  const stateToSet = module.status === "enabled" ? "disabled" : "enabled";
  setBusy(true);
  try {
    await runtime("workshop.modules.set_state", {
      projectId: state.project.projectId,
      moduleId: module.moduleId,
      state: stateToSet
    });
    setNotice(stateToSet === "enabled" ? `“${module.name}” is available again.` : `“${module.name}” is disabled. Its tasks stay in this Project.`, "success");
    await loadBoundProject(state.project.projectId);
  } catch (error) {
    setNotice(error.message, "error");
  } finally {
    setBusy(false);
  }
}

async function createWorkshopTask(event) {
  event.preventDefault();
  if (!requireRuntime() || !requireProject()) return;
  const module = activeWorkshopModule();
  if (!module || module.status !== "enabled") {
    setNotice("Enable this tracker before adding an item.", "error");
    return;
  }
  const form = new FormData(event.currentTarget);
  setBusy(true);
  try {
    await runtime("workshop.tasks.create", {
      projectId: state.project.projectId,
      moduleId: module.moduleId,
      title: form.get("title")
    });
    event.currentTarget.reset();
    setNotice("Tracker item added locally.", "success");
    await loadBoundProject(state.project.projectId);
  } catch (error) {
    setNotice(error.message, "error");
  } finally {
    setBusy(false);
  }
}

async function updateWorkshopTask(event) {
  const button = event.target.closest("button[data-workshop-task-id]");
  if (!button || !requireRuntime() || !requireProject()) return;
  const module = activeWorkshopModule();
  if (!module || module.status !== "enabled") {
    setNotice("Enable this tracker before changing an item.", "error");
    return;
  }
  setBusy(true);
  try {
    await runtime("workshop.tasks.set_status", {
      projectId: state.project.projectId,
      moduleId: module.moduleId,
      taskId: button.dataset.workshopTaskId,
      status: button.dataset.workshopTaskStatus
    });
    setNotice(button.dataset.workshopTaskStatus === "done" ? "Tracker item marked done." : "Tracker item reopened.", "success");
    await loadBoundProject(state.project.projectId);
  } catch (error) {
    setNotice(error.message, "error");
  } finally {
    setBusy(false);
  }
}

async function loadBoundProject(projectId) {
  if (!projectId) {
    state.project = null;
    state.workshop = emptyWorkshop();
    projectCard.hidden = true;
    element("workshop-card").hidden = true;
    threads.clear();
    element("window-binding").textContent = "Choose a Project to make this window's work durable.";
    closeRestorePicker();
    return;
  }
  const [{ project }, workshop, { tasks }] = await Promise.all([
    runtime("projects.get", { projectId }),
    runtime("workshop.list", { projectId }),
    runtime("workshop.tasks.list", { projectId })
  ]);
  state.project = project;
  state.workshop = { ...workshop, tasks };
  projectCard.hidden = false;
  element("workshop-card").hidden = false;
  element("current-project-heading").textContent = project.name;
  element("project-objective-display").textContent = project.objective;
  element("project-reentry").textContent = `${project.reentry.workingResourceCount} working resource${project.reentry.workingResourceCount === 1 ? "" : "s"} · ${project.reentry.nextAction}`;
  element("window-binding").textContent = `This window is using “${project.name}” on this device.`;
  renderWorkshop();
  await threads.load(project);
}

function renderWorkshop() {
  const draft = readyWorkshopDraft();
  const module = activeWorkshopModule();
  const form = element("workshop-form");
  const draftSection = element("workshop-draft");
  const moduleSection = element("workshop-module");

  element("workshop-mode").textContent = "Local recipe";
  form.hidden = Boolean(module);
  draftSection.hidden = !draft;
  moduleSection.hidden = !module;

  if (draft) renderWorkshopDraft(draft);
  if (module) renderWorkshopModule(module);
}

function renderWorkshopDraft(draft) {
  element("workshop-draft-heading").textContent = draft.name;
  element("workshop-draft-source").textContent = draft.source.label;
  element("workshop-draft-request").textContent = `Requested: ${draft.request}`;
  element("workshop-surface-copy").textContent = "This Project’s Dunton side panel";
  element("workshop-data-copy").textContent = "Tasks with a title and status";
  element("workshop-automation-copy").textContent = draft.blueprint.automation.summary;

  const capabilityList = element("workshop-capability-list");
  capabilityList.replaceChildren();
  for (const capability of draft.blueprint.capabilities) {
    const item = document.createElement("li");
    item.textContent = capability.label;
    capabilityList.append(item);
  }
}

function renderWorkshopModule(module) {
  element("workshop-module-heading").textContent = module.name;
  const enabled = module.status === "enabled";
  element("workshop-module-status").textContent = enabled
    ? "Project-local tracker · no schedule or external connection"
    : "Disabled · tasks are retained locally and can be enabled again";
  const stateButton = element("workshop-module-state-button");
  stateButton.textContent = enabled ? "Disable" : "Enable";
  stateButton.setAttribute("aria-label", `${enabled ? "Disable" : "Enable"} ${module.name}`);
  element("workshop-task-form").hidden = !enabled;

  const tasks = state.workshop.tasks.filter((task) => task.moduleId === module.moduleId);
  const taskList = element("workshop-task-list");
  taskList.replaceChildren();
  for (const task of tasks) {
    taskList.append(renderWorkshopTask(task));
  }
  element("workshop-empty-tasks").hidden = tasks.length !== 0 || !enabled;
}

function renderWorkshopTask(task) {
  const row = document.createElement("div");
  row.className = `workshop-task ${task.status === "done" ? "is-done" : ""}`;
  const details = document.createElement("div");
  const title = document.createElement("span");
  title.className = "workshop-task-title";
  title.textContent = task.title;
  const status = document.createElement("span");
  status.className = "workshop-task-status";
  status.textContent = task.status.replaceAll("_", " ");
  details.append(title, status);

  const action = document.createElement("button");
  action.type = "button";
  action.className = "quiet-action compact-action";
  action.dataset.workshopTaskId = task.taskId;
  action.dataset.workshopTaskStatus = task.status === "done" ? "todo" : "done";
  action.textContent = task.status === "done" ? "Reopen" : "Done";
  row.append(details, action);
  return row;
}

function readyWorkshopDraft() {
  return [...state.workshop.drafts].reverse().find((draft) => draft.status === "ready") || null;
}

function activeWorkshopModule() {
  return state.workshop.modules[0] || null;
}

function emptyWorkshop() {
  return { drafts: [], modules: [], tasks: [] };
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

function captureOutcomeSummary(captured) {
  const entries = Array.isArray(captured) ? captured : [];
  const created = entries.filter((entry) => entry.outcome !== "refreshed").length;
  const refreshed = entries.length - created;
  const parts = [];
  if (created > 0) parts.push(`Captured ${created} new page${created === 1 ? "" : "s"}`);
  if (refreshed > 0) {
    parts.push(`${parts.length > 0 ? "refreshed" : "Refreshed"} ${refreshed} page${refreshed === 1 ? "" : "s"} already in this Project`);
  }
  return parts.join(", ") || "Capture complete";
}

function projectSizeNote(result) {
  return result?.projectSize
    ? ` This Project now holds ${result.projectSize.resources} captured pages — consider splitting or archiving it.`
    : "";
}

function durabilityNote(result) {
  // Q16 (architecture §6 / Q7): a committed write whose post-commit fsync
  // failed must warn — calmly, never as an error. The store guarantees
  // `durability` only ever appears on a write that committed.
  return result?.durability
    ? " Saved, but this device could not confirm it will survive a sudden power loss right now."
    : "";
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
