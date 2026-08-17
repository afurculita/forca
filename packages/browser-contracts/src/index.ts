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

export interface BrowserContextSummary {
  /** Opaque browser-local identifier. */
  id: string;
  kind: BrowserContextKind;
  profileId: string | null;
  /** Project association only; it is never a storage partition. */
  projectId: string | null;
  /** Present only when the context is restricted by a Browser lease. */
  leaseId: string | null;
  persistent: boolean;
}

export interface BrowserTabSummary {
  /** Opaque browser-local View identifier. */
  id: string;
  contextId: string;
  kind: BrowserViewKind;
  /** A durable Resource association, when this View represents one. */
  resourceId: string | null;
  url: string;
  title: string;
  active: boolean;
  projectId: string | null;
}

export interface BrowserRouteIntent {
  projectId?: string;
  profileId?: string;
  contextId?: string;
  placement?: BrowserPlacement;
}

export interface BrowserRoutePlan {
  /** Opaque, short-lived browser-core identifier. */
  id: string;
  projectId: string | null;
  profileId: string | null;
  contextId: string | null;
  placement: BrowserPlacement;
  resolutionTier: 1 | 2 | 3 | 4 | 5 | 6 | 7;
  rationale: string;
  state: BrowserRouteState;
  authority: BrowserAuthority;
}

export interface BrowserState {
  activeProfile: BrowserProfileSummary | null;
  activeProjectId: string | null;
  activeContextId: string | null;
  contexts: BrowserContextSummary[];
  tabs: BrowserTabSummary[];
  routePlan: BrowserRoutePlan | null;
}

/**
 * BrowserHost owns navigation and browser effects. Opening a URL always
 * resolves a Profile-aware RoutePlan first; Project state changes are handled
 * through ProjectSurfaceHost and the Runtime, not by assigning a tab directly.
 */
export type BrowserCommand =
  | { type: "project.activate"; projectId: string; sourceTabId?: string }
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
