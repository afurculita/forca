/**
 * Project Thread surface for the side panel (ADR-0024).
 *
 * This module is a host, not an authority: it shows the tier a message will
 * use and collects the person's decisions, but the Runtime recomputes the tier,
 * checks consent, and rejects a mislabelled send. Opening or switching a
 * Thread reads only Runtime records — never a page, tab, or provider.
 */

const DEFAULT_MEMORY_TITLE_CHARS = 80;

export function createThreadsPanel({ element, runtime, setNotice, clearNotice }) {
  const state = {
    project: null,
    threads: [],
    threadId: null,
    detail: null,
    providers: [],
    providerId: null,
    consents: [],
    knowledge: [],
    selection: { resourceIds: new Set(), knowledgeIds: new Set() },
    pendingSend: null,
    change: null,
    busy: false
  };

  const card = element("thread-card");
  const threadSelect = element("thread-select");
  const providerSelect = element("thread-provider");
  const input = element("thread-input");
  const messageList = element("thread-messages");
  const consentConfirm = element("consent-confirm");
  const memoryPreview = element("memory-preview");

  element("thread-new-button").addEventListener("click", () => newThread());
  threadSelect.addEventListener("change", () => openThread(threadSelect.value));
  providerSelect.addEventListener("change", () => {
    state.providerId = providerSelect.value;
    renderTier();
  });
  element("thread-form").addEventListener("submit", (event) => {
    event.preventDefault();
    beginSend();
  });
  element("context-options").addEventListener("change", (event) => toggleContext(event.target));
  element("context-chips").addEventListener("click", (event) => removeChip(event.target));
  element("consent-once-button").addEventListener("click", () => confirmConsent({ decision: "allow", remember: "once" }));
  element("consent-remember-button").addEventListener("click", () => confirmConsent({ decision: "allow", remember: "7d" }));
  element("consent-deny-button").addEventListener("click", () => confirmConsent({ decision: "deny" }));
  element("consent-revoke-button").addEventListener("click", () => revokeConsent());
  messageList.addEventListener("click", (event) => {
    const button = event.target.closest?.("button[data-memory-from]");
    if (button) proposeMemory(button.dataset.memoryFrom);
  });
  element("memory-commit-button").addEventListener("click", () => commitMemory());
  element("memory-discard-button").addEventListener("click", () => discardMemory());

  async function load(project) {
    const projectChanged = state.project?.projectId !== project.projectId;
    state.project = project;
    if (projectChanged) {
      state.threadId = null;
      state.detail = null;
      state.selection = { resourceIds: new Set(), knowledgeIds: new Set() };
      state.pendingSend = null;
      state.change = null;
    }
    card.hidden = false;
    const projectId = project.projectId;
    let records;
    try {
      records = await Promise.all([
        runtime("threads.list", { projectId }),
        runtime("providers.list"),
        runtime("consents.list", { projectId }),
        runtime("knowledge.list", { projectId })
      ]);
    } catch (error) {
      // A Thread failure stays inside the Thread card; the Project surface
      // around it keeps working.
      element("thread-status").textContent = `Threads are unavailable: ${error.message}`;
      return;
    }
    if (state.project?.projectId !== projectId) return;
    const [{ threads }, { providers }, { consents }, { knowledge }] = records;
    element("thread-status").textContent = "";
    state.threads = threads;
    state.providers = providers;
    state.consents = consents;
    state.knowledge = knowledge;
    if (!providers.some((provider) => provider.providerId === state.providerId)) {
      state.providerId = (providers.find((provider) => provider.tier === 0) ?? providers[0])?.providerId ?? null;
    }
    const keep = threads.some((thread) => thread.threadId === state.threadId);
    state.threadId = keep ? state.threadId : threads[0]?.threadId ?? null;
    state.detail = state.threadId
      ? await runtime("threads.get", { projectId, threadId: state.threadId })
      : null;
    render();
  }

  function clear() {
    state.project = null;
    state.detail = null;
    card.hidden = true;
  }

  async function newThread() {
    if (!state.project || state.busy) return;
    await guarded(async () => {
      const { thread } = await runtime("threads.create", { projectId: state.project.projectId });
      state.threads = [thread, ...state.threads];
      state.threadId = thread.threadId;
      state.detail = await runtime("threads.get", { projectId: state.project.projectId, threadId: thread.threadId });
      render();
      input.focus();
    });
  }

  async function openThread(threadId) {
    if (!state.project || !threadId) return;
    await guarded(async () => {
      state.threadId = threadId;
      state.detail = await runtime("threads.get", { projectId: state.project.projectId, threadId });
      state.change = null;
      render();
    });
  }

  function beginSend() {
    const text = input.value.trim();
    const provider = activeProvider();
    if (!state.project || !text || state.busy) return;
    if (!provider) {
      setNotice("No model is connected to the Dunton Runtime.", "error");
      return;
    }
    if (!provider.available) {
      setNotice(provider.reason || `${provider.label} is not available.`, "error");
      return;
    }
    state.pendingSend = {
      clientMessageId: crypto.randomUUID(),
      text,
      providerId: provider.providerId,
      tier: provider.tier,
      context: selectedContext()
    };
    if (provider.tier === 1 && !rememberedConsent(provider.providerId)) {
      showConsentConfirm(provider);
      return;
    }
    send();
  }

  function confirmConsent(consent) {
    if (!state.pendingSend) return;
    state.pendingSend.consent = consent;
    consentConfirm.hidden = true;
    send();
  }

  async function send() {
    const pending = state.pendingSend;
    if (!pending) return;
    await guarded(async () => {
      const projectId = state.project.projectId;
      if (!state.threadId) {
        const { thread } = await runtime("threads.create", { projectId });
        state.threads = [thread, ...state.threads];
        state.threadId = thread.threadId;
      }
      element("thread-status").textContent = pending.tier === 0 ? "Answering on this device…" : `Waiting for ${activeProvider()?.label ?? "the provider"}…`;
      try {
        const result = await runtime("threads.send", { projectId, threadId: state.threadId, ...pending });
        state.detail = result;
        state.pendingSend = null;
        if (result.denied) {
          setNotice("Not sent. Your message is still in the composer.", "success");
        } else if (result.failed) {
          const failed = result.messages.at(-1);
          setNotice(`The model did not answer: ${failed?.error ?? "unknown error"}. Your message was kept in the Thread.`, "error");
          input.value = "";
        } else {
          input.value = "";
          clearNotice();
        }
      } catch (error) {
        if (error.code === "consent_required") {
          // A remembered consent expired or was revoked elsewhere.
          state.consents = [];
          showConsentConfirm(activeProvider());
          return;
        }
        state.pendingSend = null;
        throw error;
      } finally {
        element("thread-status").textContent = "";
      }
      await refreshSideRecords();
      render();
    });
  }

  function showConsentConfirm(provider) {
    const context = state.pendingSend?.context ?? { resourceIds: [], knowledgeIds: [] };
    const earlier = (state.detail?.messages ?? []).filter((message) => message.status === "complete" && (message.role === "user" || message.role === "assistant")).length;
    element("consent-confirm-heading").textContent = `Send to ${provider.label}?`;
    element("consent-confirm-detail").textContent =
      `This leaves your device. ${provider.label}${provider.model ? ` (${provider.model})` : ""} receives your message` +
      `${earlier ? `, ${Math.min(earlier, 20)} earlier message${earlier === 1 ? "" : "s"} in this Thread` : ""}` +
      `${context.resourceIds.length + context.knowledgeIds.length ? ", and only these sources:" : ", and no sources."}`;
    const list = element("consent-confirm-context");
    list.replaceChildren(...contextItems(context).map((item) => {
      const entry = document.createElement("li");
      entry.textContent = item.label;
      return entry;
    }));
    consentConfirm.hidden = false;
    element("consent-once-button").focus();
  }

  async function revokeConsent() {
    const consent = rememberedConsent(state.providerId);
    if (!consent) return;
    await guarded(async () => {
      await runtime("consents.revoke", { projectId: state.project.projectId, consentId: consent.consentId });
      await refreshSideRecords();
      setNotice(`${consent.providerLabel} will ask again before the next send.`, "success");
      render();
    });
  }

  async function proposeMemory(messageId) {
    const messages = state.detail?.messages ?? [];
    const answer = messages.find((message) => message.messageId === messageId);
    if (!answer) return;
    const question = messages.find((message) => message.messageId === answer.replyTo);
    await guarded(async () => {
      const { change } = await runtime("knowledge.propose", {
        projectId: state.project.projectId,
        threadId: state.threadId,
        messageId,
        title: memoryTitle(question?.text ?? answer.text),
        body: answer.text
      });
      state.change = change;
      render();
    });
  }

  async function commitMemory() {
    if (!state.change) return;
    await guarded(async () => {
      const projectId = state.project.projectId;
      const { knowledge } = await runtime("knowledge.commit", { projectId, changeId: state.change.changeId, grant: state.change.grant });
      state.change = null;
      state.detail = await runtime("threads.get", { projectId, threadId: state.threadId });
      await refreshSideRecords();
      setNotice(`Saved “${knowledge.title}” to this Project's memory.`, "success");
      render();
    });
  }

  async function discardMemory() {
    if (!state.change) return;
    await guarded(async () => {
      await runtime("knowledge.discard", { projectId: state.project.projectId, changeId: state.change.changeId });
      state.change = null;
      render();
    });
  }

  async function refreshSideRecords() {
    const projectId = state.project.projectId;
    const [{ threads }, { consents }, { knowledge }] = await Promise.all([
      runtime("threads.list", { projectId }),
      runtime("consents.list", { projectId }),
      runtime("knowledge.list", { projectId })
    ]);
    state.threads = threads;
    state.consents = consents;
    state.knowledge = knowledge;
  }

  function toggleContext(target) {
    if (!(target instanceof HTMLInputElement)) return;
    const set = target.name === "context-knowledge" ? state.selection.knowledgeIds : state.selection.resourceIds;
    if (target.checked) set.add(target.value);
    else set.delete(target.value);
    renderContext();
  }

  function removeChip(target) {
    const button = target.closest?.("button[data-chip-id]");
    if (!button) return;
    state.selection.resourceIds.delete(button.dataset.chipId);
    state.selection.knowledgeIds.delete(button.dataset.chipId);
    renderContext();
  }

  function render() {
    renderThreadSelect();
    renderMessages();
    renderContext();
    renderProviders();
    renderTier();
    renderMemoryPreview();
  }

  function renderThreadSelect() {
    threadSelect.replaceChildren(...state.threads.map((thread) => new Option(`${thread.title} · ${thread.messageCount}`, thread.threadId, false, thread.threadId === state.threadId)));
    threadSelect.hidden = state.threads.length === 0;
    element("thread-select-label").hidden = state.threads.length === 0;
    const reentry = state.detail?.reentry;
    element("thread-reentry").textContent = reentry?.lastQuestion
      ? `${reentry.messageCount} message${reentry.messageCount === 1 ? "" : "s"} · last asked: “${reentry.lastQuestion}”`
      : "";
  }

  function renderMessages() {
    const messages = state.detail?.messages ?? [];
    messageList.replaceChildren(...messages.map(renderMessage));
    element("thread-empty").hidden = messages.length > 0;
    messageList.scrollTop = messageList.scrollHeight;
  }

  function renderMessage(message) {
    const item = document.createElement("li");
    item.className = `thread-message ${message.role}`;
    item.dataset.status = message.status;
    if (message.role === "receipt") {
      item.dataset.tier = "2";
      const label = document.createElement("p");
      label.className = "thread-meta";
      label.textContent = `Receipt · Tier 2 · ${message.receipt.capability}`;
      const body = document.createElement("p");
      body.className = "thread-text";
      body.textContent = `${message.receipt.effect} in ${message.receipt.target}.`;
      item.append(label, body);
      return item;
    }
    const meta = document.createElement("p");
    meta.className = "thread-meta";
    const where = message.tier === 0 ? "Local" : `Sent to ${message.provider?.label ?? "provider"}`;
    meta.textContent = message.role === "user" ? `You · ${where}` : `${message.provider?.label ?? "Model"} · ${message.provider?.model ?? ""}`;
    const text = document.createElement("p");
    text.className = "thread-text";
    text.textContent = message.text;
    item.append(meta, text);
    if (message.role === "user") {
      const context = message.context ?? { resources: [], knowledge: [] };
      const chips = document.createElement("p");
      chips.className = "thread-sources";
      const names = [...context.resources.map((resource) => resource.title), ...context.knowledge.map((entry) => `Memory: ${entry.title}`)];
      chips.textContent = names.length ? `Sources: ${names.join(" · ")}` : "Sources: none";
      item.append(chips);
      if (message.status === "failed" || message.status === "interrupted" || message.status === "pending") {
        const status = document.createElement("p");
        status.className = "thread-state";
        status.textContent = message.status === "failed"
          ? `No answer: ${message.error ?? "the model failed"}.`
          : "No answer was recorded. Send again to ask.";
        item.append(status);
      }
    }
    if (message.role === "assistant" && message.status === "complete") {
      const save = document.createElement("button");
      save.type = "button";
      save.className = "quiet-action compact-action";
      save.dataset.memoryFrom = message.messageId;
      save.textContent = "Save as memory…";
      item.append(save);
    }
    return item;
  }

  function renderContext() {
    const items = contextItems(selectedContext());
    const chips = element("context-chips");
    chips.replaceChildren(...items.map((entry) => {
      const chip = document.createElement("span");
      chip.className = "context-chip";
      chip.textContent = entry.label;
      const remove = document.createElement("button");
      remove.type = "button";
      remove.className = "chip-remove";
      remove.dataset.chipId = entry.id;
      remove.setAttribute("aria-label", `Remove ${entry.label}`);
      remove.textContent = "×";
      chip.append(remove);
      return chip;
    }));
    element("context-empty").hidden = items.length > 0;
    element("context-count").textContent = items.length ? `${items.length} selected` : "";

    const options = element("context-options");
    const resources = state.project?.resources ?? [];
    options.replaceChildren(
      ...resources.map((resource) => contextOption("context-resource", resource.resource_id, resource.title, resource.locator?.url ?? "", state.selection.resourceIds)),
      ...state.knowledge.map((entry) => contextOption("context-knowledge", entry.knowledgeId, entry.title, "Project memory", state.selection.knowledgeIds))
    );
    element("context-none").hidden = resources.length + state.knowledge.length > 0;
  }

  function contextOption(name, id, title, detail, selected) {
    const label = document.createElement("label");
    label.className = "tab-choice";
    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.name = name;
    checkbox.value = id;
    checkbox.checked = selected.has(id);
    const text = document.createElement("span");
    const titleSpan = document.createElement("span");
    titleSpan.className = "tab-title";
    titleSpan.textContent = title;
    const detailSpan = document.createElement("span");
    detailSpan.className = "tab-url";
    detailSpan.textContent = detail;
    text.append(titleSpan, detailSpan);
    label.append(checkbox, text);
    return label;
  }

  function renderProviders() {
    providerSelect.replaceChildren(...state.providers.map((provider) => {
      const suffix = provider.tier === 0 ? "on this device" : "sends off device";
      return new Option(`${provider.label}${provider.model ? ` · ${provider.model}` : ""} — ${suffix}`, provider.providerId, false, provider.providerId === state.providerId);
    }));
  }

  /**
   * Named UI states (charter acceptance): local, local-unavailable, ask, and
   * remembered. A remembered consent must never render like Tier 0.
   */
  function renderTier() {
    const provider = activeProvider();
    const indicator = element("tier-indicator");
    const chip = element("consent-chip");
    const remembered = provider ? rememberedConsent(provider.providerId) : null;
    let tierState;
    if (!provider) {
      tierState = "unavailable";
      indicator.textContent = "No model connected to the Runtime.";
    } else if (!provider.available) {
      tierState = provider.tier === 0 ? "local-unavailable" : "unavailable";
      indicator.textContent = `${provider.label} is unavailable: ${provider.reason ?? "not ready"}. Nothing will be sent elsewhere instead.`;
    } else if (provider.tier === 0) {
      tierState = "local";
      indicator.textContent = "Local · this message stays on this device.";
    } else if (remembered) {
      tierState = "remembered";
      indicator.textContent = `Sends to ${provider.label} · allowed without asking until ${formatDate(remembered.expiresAt)}.`;
    } else {
      tierState = "ask";
      indicator.textContent = `Sends to ${provider.label} · Dunton asks before anything leaves this device.`;
    }
    indicator.dataset.state = tierState;
    chip.hidden = tierState !== "remembered";
    element("consent-chip-label").textContent = remembered
      ? `${remembered.providerLabel} allowed for this Project until ${formatDate(remembered.expiresAt)}`
      : "";
    element("thread-send-button").textContent = tierState === "local" ? "Ask locally" : tierState === "remembered" ? `Send to ${provider.label}` : tierState === "ask" ? "Review and send…" : "Send";
    element("thread-send-button").disabled = state.busy || !provider?.available;
  }

  function renderMemoryPreview() {
    memoryPreview.hidden = !state.change;
    if (!state.change) return;
    element("memory-preview-title").textContent = state.change.title;
    element("memory-preview-body").textContent = state.change.body;
    element("memory-grant").textContent =
      `Run Grant: ${state.change.grant.capability} → this Project's Knowledge. Effect: ${state.change.effectDescription} Nothing is saved until you grant it.`;
  }

  function activeProvider() {
    return state.providers.find((provider) => provider.providerId === state.providerId) ?? null;
  }

  function rememberedConsent(providerId) {
    return state.consents.find((consent) => consent.providerId === providerId) ?? null;
  }

  function selectedContext() {
    return { resourceIds: [...state.selection.resourceIds], knowledgeIds: [...state.selection.knowledgeIds] };
  }

  function contextItems(context) {
    const resources = state.project?.resources ?? [];
    return [
      ...context.resourceIds.map((id) => ({ id, label: resources.find((resource) => resource.resource_id === id)?.title ?? "Source" })),
      ...context.knowledgeIds.map((id) => ({ id, label: `Memory: ${state.knowledge.find((entry) => entry.knowledgeId === id)?.title ?? "memory"}` }))
    ];
  }

  async function guarded(action) {
    state.busy = true;
    card.setAttribute("aria-busy", "true");
    for (const control of card.querySelectorAll("button, select, textarea, input")) control.disabled = true;
    try {
      await action();
    } catch (error) {
      setNotice(error.message || "Dunton could not complete that Thread action.", "error");
    } finally {
      state.busy = false;
      card.removeAttribute("aria-busy");
      for (const control of card.querySelectorAll("button, select, textarea, input")) control.disabled = false;
      if (state.project) renderTier();
    }
  }

  return { load, clear };
}

function memoryTitle(text) {
  const oneLine = String(text).replace(/\s+/g, " ").trim();
  return oneLine.length > DEFAULT_MEMORY_TITLE_CHARS ? `${oneLine.slice(0, DEFAULT_MEMORY_TITLE_CHARS - 1)}…` : oneLine || "Thread memory";
}

function formatDate(value) {
  if (!value) return "it is revoked";
  return new Date(value).toLocaleString(undefined, { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });
}
