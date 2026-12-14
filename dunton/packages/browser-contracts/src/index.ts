/**
 * Browser-core boundary for the future Dunton Browser. This package is
 * intentionally browser-neutral: an Electron prototype and a Chromium
 * embedder can both implement it. Shared Project UI uses its own host-neutral
 * ProjectSurfaceHost contract; it never receives raw tabs, pages, or Profiles.
 */

export type BrowserContextKind =
  | "profile-backed"
  | "disposable"
  | "restricted";

export type BrowserPlacement =
  | "normal"
  | "split"
  | "inline-glance"
  | "window-glance"
  | "scratch";

export type BrowserAuthority = "browser-core" | "runtime" | "both";
export type BrowserRouteState =
  | "resolving"
  | "resolved"
  | "suggested"
  | "conflict"
  | "deferred";
export type BrowserViewKind = "web" | "conversation";

export interface BrowserProfileSummary {
  /** Opaque browser-local identifier. */
  id: string;
  name: string;
  icon: string | null;
}

export type BrowserContextAvailability = "available" | "unavailable";

export type BrowserContextSummary =
  | { id: string; kind: "profile-backed"; profileId: string; projectId: string | null; leaseId: null; persistent: true; availability: BrowserContextAvailability }
  | { id: string; kind: "profile-backed"; profileId: string; projectId: string | null; leaseId: null; persistent: false; availability: BrowserContextAvailability }
  | { id: string; kind: "disposable"; profileId: null; projectId: string | null; leaseId: null; persistent: false; availability: BrowserContextAvailability }
  | { id: string; kind: "restricted"; profileId: string; projectId: string | null; leaseId: string; persistent: false; availability: BrowserContextAvailability };

export type NamedBrowsingSpace = Extract<BrowserContextSummary, { kind: "profile-backed"; persistent: true }>;
export type ProjectBrowsingSpace = NamedBrowsingSpace & { projectId: string };
export type GeneralBrowsingSpace = NamedBrowsingSpace & { projectId: null };
export type AvailableNamedBrowsingSpace = NamedBrowsingSpace & { availability: "available" };

export function isNamedBrowsingSpace(context: BrowserContextSummary): context is NamedBrowsingSpace {
  return context.kind === "profile-backed" && context.persistent === true;
}

export function isProjectBrowsingSpace(context: BrowserContextSummary): context is ProjectBrowsingSpace {
  return isNamedBrowsingSpace(context) && context.projectId !== null;
}

export function isAvailableNamedBrowsingSpace(context: BrowserContextSummary): context is AvailableNamedBrowsingSpace {
  return isNamedBrowsingSpace(context) && context.availability === "available";
}

export interface BrowserNamedSpaceSummary {
  contextId: string;
  name: string;
  projectId: string | null;
  /** Browser-chrome display data only; never Project or DPPS state. */
  profile: BrowserProfileSummary;
  sharesProfileStateWithContextIds: string[];
}

export interface BrowserWindowSummary {
  id: string;
  contextId: string;
  presentation: "normal" | "window-glance";
  activeTabId: string | null;
}

export interface BrowserTabSummary {
  id: string;
  windowId: string;
  contextId: string;
  kind: BrowserViewKind;
  resourceId: string | null;
  url: string;
  title: string;
}

/** Smallest split read model: two existing tab Views in one Window/Context. */
export interface BrowserSplitSummary {
  id: string;
  windowId: string;
  contextId: string;
  paneTabIds: readonly [string, string];
}

export interface BrowserRouteIntent {
  projectId?: string;
  targetContextId?: string;
  placement?: BrowserPlacement;
}

interface BrowserRoutePlanBase {
  id: string;
  placement: BrowserPlacement;
  resolutionTier: 1 | 2 | 3 | 4 | 5 | 6 | 7;
  rationale: string;
  authority: BrowserAuthority;
}

export interface BrowserResolvedRoutePlan extends BrowserRoutePlanBase {
  contextId: string;
  state: "resolved";
}

export interface BrowserUnresolvedRoutePlan extends BrowserRoutePlanBase {
  contextId: null;
  state: Exclude<BrowserRouteState, "resolved">;
}

export type BrowserRoutePlan = BrowserResolvedRoutePlan | BrowserUnresolvedRoutePlan;

export interface BrowserState {
  activeWindowId: string | null;
  profiles: BrowserProfileSummary[];
  contexts: BrowserContextSummary[];
  windows: BrowserWindowSummary[];
  tabs: BrowserTabSummary[];
  splits: BrowserSplitSummary[];
  routePlan: BrowserRoutePlan | null;
}

export type BrowserProjectActivationTarget =
  | { kind: "explicit-space"; contextId: string }
  | { kind: "resume-last-active-space" };

/**
 * BrowserHost owns navigation and browser effects. Opening a URL always
 * resolves a Profile-aware RoutePlan first; Project state changes are handled
 * through ProjectSurfaceHost and the Runtime, not by assigning a tab directly.
 */
export type BrowserCommand =
  | {
      type: "project.activate";
      projectId: string;
      target: BrowserProjectActivationTarget;
      sourceTabId?: string;
    }
  | {
      type: "navigation.resolve";
      url: string;
      sourceTabId?: string;
      requestedTarget?: BrowserRouteIntent;
    }
  | { type: "navigation.open"; routePlanId: string }
  | { type: "tab.close"; tabId: string }
  | { type: "download.open"; downloadId: string };

export type BrowserCommandResult =
  | {
      commandId: string;
      accepted: true;
      routePlan?: BrowserRoutePlan;
    }
  | {
      commandId: string;
      accepted: false;
      reason: string;
    };

export interface BrowserEvent {
  type: string;
  occurredAt: string;
  payload: Record<string, unknown>;
}

export interface BrowserHost {
  getState(): Promise<BrowserState>;
  execute(command: BrowserCommand): Promise<BrowserCommandResult>;
  subscribe(listener: (event: BrowserEvent) => void): () => void;
}

export class BrowserContractError extends Error {
  readonly code: string;

  constructor(code: string, message: string) {
    super(message);
    this.name = "BrowserContractError";
    this.code = code;
  }
}

function uniqueById<T extends { id: string }>(items: readonly T[], code: string): Map<string, T> {
  const result = new Map<string, T>();
  for (const item of items) {
    if (result.has(item.id)) throw new BrowserContractError(code, `Duplicate browser-local id ${item.id}.`);
    result.set(item.id, item);
  }
  return result;
}

export function summarizeNamedBrowsingSpaces(
  contexts: readonly BrowserContextSummary[],
  profiles: readonly BrowserProfileSummary[],
  namesByContextId: Readonly<Record<string, string>>,
): BrowserNamedSpaceSummary[] {
  const profileById = uniqueById(profiles, "duplicate_profile_id");
  const spaces = contexts.filter(isNamedBrowsingSpace);
  return spaces.map((space) => {
    const profile = profileById.get(space.profileId);
    if (!profile) throw new BrowserContractError("missing_space_profile", `Named space ${space.id} references missing Profile ${space.profileId}.`);
    const name = namesByContextId[space.id]?.trim();
    if (!name) throw new BrowserContractError("missing_space_name", `Named space ${space.id} needs a visible name.`);
    return {
      contextId: space.id,
      name,
      projectId: space.projectId,
      profile,
      sharesProfileStateWithContextIds: spaces.filter((candidate) => candidate.id !== space.id && candidate.profileId === space.profileId).map((candidate) => candidate.id),
    };
  });
}

export function assertBrowserState(state: BrowserState): void {
  const contextById = uniqueById(state.contexts, "duplicate_context_id");
  const windowById = uniqueById(state.windows, "duplicate_window_id");
  const tabById = uniqueById(state.tabs, "duplicate_tab_id");
  uniqueById(state.splits, "duplicate_split_id");
  if (state.activeWindowId !== null && !windowById.has(state.activeWindowId)) {
    throw new BrowserContractError("missing_active_window", `Active Window ${state.activeWindowId} does not exist.`);
  }
  for (const window of state.windows) {
    const context = contextById.get(window.contextId);
    if (!context) throw new BrowserContractError("missing_window_context", `Window ${window.id} references missing Context ${window.contextId}.`);
    if (!isAvailableNamedBrowsingSpace(context)) {
      throw new BrowserContractError("invalid_window_context", `Window ${window.id} must reference an available named browsing space.`);
    }
    if (window.activeTabId !== null) {
      const activeTab = tabById.get(window.activeTabId);
      if (!activeTab) throw new BrowserContractError("missing_active_tab", `Window ${window.id} references missing active tab ${window.activeTabId}.`);
      if (activeTab.windowId !== window.id || activeTab.contextId !== window.contextId) {
        throw new BrowserContractError("active_tab_context_mismatch", `Window ${window.id} active tab is not in that Window's named Context.`);
      }
    }
  }
  for (const tab of state.tabs) {
    const window = windowById.get(tab.windowId);
    if (!window) throw new BrowserContractError("missing_tab_window", `Tab ${tab.id} references missing Window ${tab.windowId}.`);
    if (tab.contextId !== window.contextId) throw new BrowserContractError("mixed_window_context", `Tab ${tab.id} Context differs from Window ${window.id} Context.`);
  }
  for (const split of state.splits) {
    const window = windowById.get(split.windowId);
    if (!window) throw new BrowserContractError("missing_split_window", `Split ${split.id} references missing Window ${split.windowId}.`);
    if (split.contextId !== window.contextId) throw new BrowserContractError("mixed_split_context", `Split ${split.id} Context differs from Window ${window.id} Context.`);
    if (split.paneTabIds[0] === split.paneTabIds[1]) {
      throw new BrowserContractError("duplicate_split_pane", `Split ${split.id} must reference two distinct pane tabs.`);
    }
    for (const tabId of split.paneTabIds) {
      const tab = tabById.get(tabId);
      if (!tab) throw new BrowserContractError("missing_split_tab", `Split ${split.id} references missing tab ${tabId}.`);
      if (tab.windowId !== split.windowId || tab.contextId !== split.contextId) {
        throw new BrowserContractError("mixed_split_context", `Split ${split.id} contains tab ${tab.id} from another Window or Context.`);
      }
    }
  }
  if (state.routePlan?.state === "resolved") {
    const routePlan = state.routePlan;
    const routePlanId = routePlan.id;
    if (!isExecutableRoutePlan(routePlan, state.contexts)) {
      throw new BrowserContractError("invalid_resolved_route_context", `Resolved RoutePlan ${routePlanId} does not target an available named Context.`);
    }
  }
}

export function assertBrowserStateTransition(previous: BrowserState, next: BrowserState): void {
  assertBrowserState(previous);
  assertBrowserState(next);
  const nextWindowById = new Map(next.windows.map((window) => [window.id, window]));
  for (const previousWindow of previous.windows) {
    const nextWindow = nextWindowById.get(previousWindow.id);
    if (nextWindow && nextWindow.contextId !== previousWindow.contextId) {
      throw new BrowserContractError("window_context_changed", `Window ${previousWindow.id} changed Context.`);
    }
  }
}

export interface BrowserRouteResolutionInput {
  planId: string;
  placement?: BrowserPlacement;
  explicitTargetContextId?: string;
  originRuleTargetContextId?: string;
  sourceContextId?: string;
  projectResumeContextId?: string;
  generalContextId?: string;
  semanticSuggestionContextId?: string;
}

export function resolveBrowserRoute(contexts: readonly BrowserContextSummary[], input: BrowserRouteResolutionInput): BrowserRoutePlan {
  const base = { id: input.planId, placement: input.placement ?? "normal", authority: "browser-core" as const };
  if (input.explicitTargetContextId && input.originRuleTargetContextId && input.explicitTargetContextId !== input.originRuleTargetContextId) {
    return { ...base, contextId: null, resolutionTier: 7, rationale: "The explicit destination conflicts with the saved origin-to-space rule.", state: "conflict" };
  }
  const candidates = [
    [input.explicitTargetContextId, 1, "Explicit named-space selection chose the destination space."],
    [input.originRuleTargetContextId, 2, "Saved origin-to-space rule selected the destination space."],
    [input.sourceContextId, 3, "The navigation inherited its source View's space."],
    [input.projectResumeContextId, 4, "The visible Project resume/default selected the destination space."],
    [input.generalContextId, 5, "Unruled external navigation selected the Profile's General space."],
  ] as const;
  const candidate = candidates.find(([contextId]) => contextId !== undefined);
  if (candidate) {
    const [contextId, resolutionTier, rationale] = candidate;
    if (contextId === undefined) throw new Error("Route candidate invariant failed.");
    const context = contexts.find((item) => item.id === contextId);
    if (!context || !isAvailableNamedBrowsingSpace(context)) {
      return { ...base, contextId: null, resolutionTier: 7, rationale: "The highest-priority destination is not an available named space; ask before navigation.", state: "deferred" };
    }
    return { ...base, contextId, resolutionTier, rationale, state: "resolved" };
  }
  const suggestion = contexts.find((context) => context.id === input.semanticSuggestionContextId);
  if (suggestion && isAvailableNamedBrowsingSpace(suggestion)) {
    return { ...base, contextId: null, resolutionTier: 6, rationale: "A semantic signal suggested a named space; person selection is required.", state: "suggested" };
  }
  return { ...base, contextId: null, resolutionTier: 7, rationale: "No deterministic named-space destination is available; ask before navigation.", state: "deferred" };
}

export function isExecutableRoutePlan(
  plan: BrowserRoutePlan,
  contexts: readonly BrowserContextSummary[],
): plan is BrowserResolvedRoutePlan {
  if (plan.state !== "resolved" || plan.contextId === null || plan.authority !== "browser-core") return false;
  const destination = contexts.find((context) => context.id === plan.contextId);
  return destination !== undefined && isAvailableNamedBrowsingSpace(destination);
}
