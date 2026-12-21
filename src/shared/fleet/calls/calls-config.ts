// Calls settings: the Krisp folder and, per project, where call items go (fleet/plans/calls.md).
// Phase 1 saves the per-project choices; phase 2 (extract and apply) reads them.

export const CALL_TASK_TARGETS = ['tracker'] as const
export const CALL_OTHERS_TARGETS = ['notes', 'tasks'] as const
export const CALL_DECISION_TARGETS = ['knowledge-base', 'none'] as const
export const CALL_NOTE_TARGETS = ['calls-store', 'folder'] as const
export const CALL_REVIEW_MODES = ['always'] as const

export type CallProjectSettings = {
  /** Tasks go to the project's own tracker. Other trackers come with phase 2. */
  tasks: (typeof CALL_TASK_TARGETS)[number]
  /** Other people's action items: only in the notes, or as "waiting on" tasks. */
  othersItems: (typeof CALL_OTHERS_TARGETS)[number]
  decisions: (typeof CALL_DECISION_TARGETS)[number]
  notes: (typeof CALL_NOTE_TARGETS)[number]
  /** The folder for notes when `notes` is "folder". Never inside a repo. */
  notesFolder: string | null
  review: (typeof CALL_REVIEW_MODES)[number]
}

export const DEFAULT_CALL_PROJECT_SETTINGS: CallProjectSettings = {
  tasks: 'tracker',
  othersItems: 'notes',
  decisions: 'knowledge-base',
  notes: 'calls-store',
  notesFolder: null,
  review: 'always'
}

export type CallsConfig = {
  krisp: { enabled: boolean; folder: string }
  /** Whose notes these are, so the model knows which action items are "mine". */
  myName: string | null
  /** Keyed by Orca repo id. A project with no entry uses the defaults. */
  projects: Record<string, Partial<CallProjectSettings>>
}

export function defaultKrispFolder(home: string): string {
  return `${home}/Downloads/Krisp Meetings`
}

export function callProjectSettings(config: CallsConfig, repoId: string): CallProjectSettings {
  return { ...DEFAULT_CALL_PROJECT_SETTINGS, ...config.projects[repoId] }
}

/** Push-event channel: the calls list changed. */
export const FLEET_CALLS_CHANNELS = { changed: 'fleet:calls-changed' } as const

/** window.api.fleet.calls: news that the calls list changed. */
export type FleetCallsApi = {
  onChanged: (listener: () => void) => () => void
}
