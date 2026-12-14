/**
 * Provisional page chat (ADR-0024-note, sitemap 06b). A page chat is a Thread
 * in its provisional state: View-local, no Project, nothing durable.
 *
 * - Opening it reads tab metadata only (title, policy-safe URL) for the
 *   pending-capture chip. The page excerpt is taken at the first send.
 * - Unbound: answers come from `threads.ask_provisional`, which writes
 *   nothing. "Keep in a project…" promotes explicitly.
 * - Bound: the first send promotes and answers in one `threads.promote`.
 * - Tier 1 is confirmed every send: there is no Project to remember it for.
 * - "Held": the chat lives in this frame's sessionStorage — tab- and
 *   site-partitioned, gone when the tab closes — and is offered on return.
 */

const HELD_PREFIX = "dunton.pageChat.v1:";

export function createPageChat({ element, request, runtime, setNotice, onPromoted }) {
  const state = {
    opened: false,
    boundProject: null,
    page: null,
    source: null,
    turns: [],
    providers: [],
    providerId: null,
    promotionKey: crypto.randomUUID(),
    pending: null,
    busy: false
  };

  element("page-chat-form").addEventListener("submit", (event) => {
    event.preventDefault();
    beginSend();
  });
  element("page-chat-provider").addEventListener("change", (event) => {
    state.providerId = event.target.value;
    render();
  });
  element("page-chat-confirm-send").addEventListener("click", () => {
    element("page-chat-confirm").hidden = true;
    if (state.pending) send({ ...state.pending, consent: { decision: "allow", remember: "once" } });
  });
  element("page-chat-confirm-cancel").addEventListener("click", () => {
    element("page-chat-confirm").hidden = true;
    state.pending = null;
    setNotice("Not sent. Your message is still in the composer.", "success");
  });
  element("page-chat-keep").addEventListener("click", () => keep());
  element("page-chat-open-tab").addEventListener("click", () => openInTab());
  element("page-chat-resume").addEventListener("click", () => resumeHeld());
  element("page-chat-dismiss").addEventListener("click", () => dismissHeld());

  async function open({ boundProject }) {
    state.boundProject = boundProject;
    if (state.opened) {
      render();
      return;
    }
    state.opened = true;
    const [page, { providers }] = await Promise.all([request("browser.page_metadata"), runtime("providers.list")]);
    state.page = page;
    state.providers = providers;
    state.providerId = (providers.find((provider) => provider.tier === 0) ?? providers[0])?.providerId ?? null;
    if (!boundProject) {
      const { projects } = await runtime("projects.list");
      element("page-chat-project").replaceChildren(...projects.map((project) => new Option(project.name, project.projectId)));
    }
    offerHeld();
    render();
  }

  function activeProvider() {
    return state.providers.find((provider) => provider.providerId === state.providerId) ?? null;
  }

  function beginSend() {
    const text = element("page-chat-input").value.trim();
    const provider = activeProvider();
    if (!text || state.busy || !state.page?.capturable) return;
    if (!provider?.available) {
      setNotice(provider?.reason || "No model is available for this page chat.", "error");
      return;
    }
    state.pending = { text, providerId: provider.providerId, tier: provider.tier, clientMessageId: crypto.randomUUID() };
    if (provider.tier === 1) {
      element("page-chat-confirm-detail").textContent =
        `This leaves your device. ${provider.label} receives your message, ${state.turns.length} earlier turn${state.turns.length === 1 ? "" : "s"}, and text from “${state.page.title}”. A page chat can't remember this choice.`;
      element("page-chat-confirm").hidden = false;
      return;
    }
    send(state.pending);
  }

  async function send(pending) {
    state.busy = true;
    render();
    try {
      // The excerpt is taken now — never when the chat opened — so the
      // message and the page state it was written against share one moment.
      if (!state.source) state.source = (await request("browser.extract_current")).source;
      if (state.boundProject) {
        const result = await runtime("threads.promote", {
          projectId: state.boundProject.projectId,
          promotionKey: state.promotionKey,
          page: state.source,
          turns: state.turns,
          send: pending
        });
        finishPromotion(state.boundProject, result);
        return;
      }
      const result = await runtime("threads.ask_provisional", {
        text: pending.text,
        history: state.turns,
        page: state.source,
        providerId: pending.providerId,
        tier: pending.tier,
        ...(pending.consent ? { consent: pending.consent } : {})
      });
      if (result.denied) return;
      state.turns.push({ role: "user", text: pending.text, tier: result.answer.tier }, { role: "assistant", text: result.answer.text, tier: result.answer.tier });
      element("page-chat-input").value = "";
      saveHeld();
    } catch (error) {
      setNotice(`${error.message} Your page chat is unchanged.`, "error");
    } finally {
      state.pending = null;
      state.busy = false;
      render();
    }
  }

  async function keep() {
    const projectId = element("page-chat-project").value;
    if (!projectId || state.busy || !state.turns.length) return;
    state.busy = true;
    render();
    try {
      const result = await runtime("threads.promote", { projectId, promotionKey: state.promotionKey, page: state.source, turns: state.turns });
      const name = element("page-chat-project").selectedOptions[0]?.textContent ?? "the Project";
      finishPromotion({ projectId, name }, result);
    } catch (error) {
      setNotice(`${error.message} Nothing was kept; the page chat is unchanged.`, "error");
    } finally {
      state.busy = false;
      render();
    }
  }

  async function openInTab() {
    // A tab is durable and a page chat is not, so opening in a tab keeps it
    // first — which needs a bound Project.
    if (!state.boundProject || state.busy) return;
    state.busy = true;
    try {
      if (!state.source) state.source = (await request("browser.extract_current")).source;
      const result = await runtime("threads.promote", { projectId: state.boundProject.projectId, promotionKey: state.promotionKey, page: state.source, turns: state.turns });
      clearHeld();
      await chrome.tabs.create({ url: chrome.runtime.getURL(`hud.html?projectId=${state.boundProject.projectId}&threadId=${result.thread.threadId}`) });
      reset();
    } catch (error) {
      setNotice(error.message, "error");
    } finally {
      state.busy = false;
      render();
    }
  }

  function finishPromotion(project, result) {
    clearHeld();
    element("page-chat-input").value = "";
    const receipt = result.messages.find((message) => message.role === "receipt" && message.receipt.kind === "promotion");
    setNotice(`Kept in ${project.name}: ${receipt?.receipt.effect ?? "captured this page"}.`, "success");
    reset();
    onPromoted(project.projectId, result.thread.threadId);
  }

  function reset() {
    state.turns = [];
    state.source = null;
    state.promotionKey = crypto.randomUUID();
  }

  function heldKey() {
    return state.page?.url ? `${HELD_PREFIX}${state.page.url}` : null;
  }

  function saveHeld() {
    const key = heldKey();
    if (!key) return;
    try {
      sessionStorage.setItem(key, JSON.stringify({ turns: state.turns, source: state.source, promotionKey: state.promotionKey }));
    } catch {
      // Storage full or blocked: the chat still works; it just is not held.
    }
  }

  function readHeld() {
    try {
      const raw = heldKey() && sessionStorage.getItem(heldKey());
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }

  function clearHeld() {
    try {
      if (heldKey()) sessionStorage.removeItem(heldKey());
    } catch {
      // Nothing held.
    }
  }

  function offerHeld() {
    const held = readHeld();
    const row = element("page-chat-held");
    row.hidden = !held?.turns?.length;
    if (held?.turns?.length) {
      element("page-chat-held-label").textContent = `A held page chat for this page · ${held.turns.length / 2} turn${held.turns.length === 2 ? "" : "s"} · nothing durable`;
    }
  }

  function resumeHeld() {
    const held = readHeld();
    if (held) {
      state.turns = held.turns;
      state.source = held.source;
      state.promotionKey = held.promotionKey;
    }
    element("page-chat-held").hidden = true;
    render();
  }

  function dismissHeld() {
    clearHeld();
    element("page-chat-held").hidden = true;
  }

  function render() {
    const page = state.page;
    const bound = state.boundProject;
    element("page-chat-marker").textContent = bound
      ? `page chat · nothing durable yet · ${bound.name} is bound, so sending files it there`
      : "page chat · nothing durable yet · keeping it is your choice";
    element("page-chat-chip").textContent = !page
      ? ""
      : page.capturable
        ? `${page.title} — pending capture · ${state.source ? "read at first send" : "not read yet"}`
        : `${page.title} — can't be captured: ${page.reason}`;
    element("page-chat-messages").replaceChildren(...state.turns.map((turn) => {
      const item = document.createElement("li");
      item.className = `thread-message ${turn.role}`;
      const meta = document.createElement("p");
      meta.className = "thread-meta";
      meta.textContent = turn.role === "user" ? `You · ${turn.tier === 0 ? "Local" : "Sent off device"}` : "Answer · not kept";
      const text = document.createElement("p");
      text.className = "thread-text";
      text.textContent = turn.text;
      item.append(meta, text);
      return item;
    }));
    element("page-chat-provider").replaceChildren(...state.providers.map((provider) =>
      new Option(`${provider.label}${provider.model ? ` · ${provider.model}` : ""} — ${provider.tier === 0 ? "on this device" : "sends off device"}`, provider.providerId, false, provider.providerId === state.providerId)));
    const provider = activeProvider();
    const tier = element("page-chat-tier");
    tier.dataset.state = !provider?.available ? "unavailable" : provider.tier === 0 ? "local" : "ask";
    tier.textContent = !provider?.available
      ? `${provider?.label ?? "No model"} is unavailable. Nothing will be sent elsewhere instead.`
      : provider.tier === 0 ? "Local · stays on this device." : `Sends to ${provider.label} · asks every time in a page chat.`;
    element("page-chat-consequence").textContent = bound
      ? `Sending captures the page and files this as a new thread in ${bound.name} · one receipt for both.`
      : "Answers stay on this page until you keep them in a Project.";
    element("page-chat-keep-row").hidden = Boolean(bound) || state.turns.length === 0;
    const openTab = element("page-chat-open-tab");
    openTab.textContent = bound ? "Open in a tab — keeps it first" : "Open in a tab — keep it in a Project first";
    openTab.disabled = !bound || state.busy || !page?.capturable;
    element("page-chat-send").disabled = state.busy || !page?.capturable || !provider?.available;
  }

  return { open };
}
