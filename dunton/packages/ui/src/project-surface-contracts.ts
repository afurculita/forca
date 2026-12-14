/**
 * Host-neutral boundary consumed by shared Dunton Project UI. The Chrome
 * adapter may use the MV3 service worker and Native Messaging behind this
 * interface; the Browser adapter uses BrowserHost plus direct typed Runtime
 * IPC. Neither adapter exposes raw tabs, pages, Profiles, credentials, or
 * browser storage to UI code.
 */

export type RuntimeAvailability =
  | "ready"
  | "unavailable"
  | "incompatible"
  | "recovering"
  | "unpaired";

export type ProjectMode = "area" | "project" | "scratch";

export interface ProjectSummary {
  projectId: string;
  name: string;
  objective: string;
  mode: ProjectMode;
  lifecycle: string;
  updatedAt: string;
}

export interface ProjectDetail extends ProjectSummary {
  reentry: {
    workingResourceCount: number;
    resourceCount: number;
    lastChangedAt: string | null;
    nextAction: string | null;
  };
}

export interface ViewBindingSummary {
  projectId: string;
  boundAt: string;
}

export interface CaptureTargetSummary {
  /** Opaque, host-owned reference; never a raw tab/page object. */
  id: string;
  title: string;
  displayUrl: string;
  active: boolean;
  safety: "eligible" | "held";
  reason?: string;
}

export interface WorkshopSnapshot {
  drafts: readonly {
    draftId: string;
    status: string;
    name: string;
    request: string;
  }[];
  modules: readonly {
    moduleId: string;
    draftId: string;
    kind: string;
    name: string;
    status: "enabled" | "disabled";
  }[];
  tasks: readonly {
    taskId: string;
    moduleId: string;
    title: string;
    status: string;
  }[];
}

export interface ProjectSurfaceState {
  availability: RuntimeAvailability;
  projects: readonly ProjectSummary[];
  binding: ViewBindingSummary | null;
  project: ProjectDetail | null;
  workshop: WorkshopSnapshot | null;
}

export type ProjectSurfaceCommand =
  | {
      type: "project.create";
      name: string;
      objective: string;
      mode: ProjectMode;
    }
  | { type: "view.bind_project"; projectId: string }
  | { type: "capture.list_candidates" }
  | { type: "capture.current"; projectId: string }
  | {
      type: "capture.selected";
      projectId: string;
      targetIds: readonly string[];
    }
  | {
      type: "working_set.restore";
      projectId: string;
      disposition?: "background" | "foreground" | "split";
    }
  | { type: "workshop.draft.create"; projectId: string; request: string }
  | { type: "workshop.module.install"; projectId: string; draftId: string }
  | {
      type: "workshop.module.set_state";
      projectId: string;
      moduleId: string;
      state: "enabled" | "disabled";
    }
  | {
      type: "workshop.task.create";
      projectId: string;
      moduleId: string;
      title: string;
    }
  | {
      type: "workshop.task.set_status";
      projectId: string;
      moduleId: string;
      taskId: string;
      status: string;
    };

export interface ProjectSurfaceReceipt {
  receiptId?: string;
  durability: "not-written" | "confirmed";
  authority: "runtime" | "browser-core" | "both";
  capturedCount?: number;
  openedCount?: number;
}

export interface ProjectSurfaceCommandResult {
  commandId: string;
  accepted: boolean;
  state: ProjectSurfaceState;
  message?: string;
  code?: string;
  captureTargets?: readonly CaptureTargetSummary[];
  receipt?: ProjectSurfaceReceipt;
}

export interface ProjectSurfaceHost {
  getState(options?: { projectId?: string }): Promise<ProjectSurfaceState>;
  execute(command: ProjectSurfaceCommand): Promise<ProjectSurfaceCommandResult>;
  subscribe(listener: (state: ProjectSurfaceState) => void): () => void;
}
