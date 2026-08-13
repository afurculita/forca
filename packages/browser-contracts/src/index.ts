/**
 * The future browser UI/core boundary. This package is intentionally browser
 * neutral: an Electron prototype and a Chromium embedder can both implement it.
 */

export type BrowserContextKind = "profile" | "project" | "run";
export type TabDisposition = "current" | "new" | "split";

export interface BrowserContextSummary {
  id: string;
  kind: BrowserContextKind;
  profileId?: string;
  projectId?: string;
  runId?: string;
  persistent: boolean;
}

export interface BrowserTabSummary {
  id: string;
  contextId: string;
  url: string;
  title: string;
  active: boolean;
  projectId?: string;
}

export interface BrowserState {
  contexts: BrowserContextSummary[];
  tabs: BrowserTabSummary[];
}

export type BrowserCommand =
  | { type: "tab.open"; contextId: string; url: string; disposition: TabDisposition }
  | { type: "tab.close"; tabId: string }
  | { type: "tab.assign_project"; tabId: string; projectId: string }
  | { type: "download.open"; downloadId: string }
  | { type: "run.grant_browser_lease"; runId: string; targetIds: string[]; expiresAt: string };

export interface BrowserCommandResult {
  commandId: string;
  accepted: boolean;
  reason?: string;
}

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
